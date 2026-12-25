"""Tests for serve.py and visits.py. Run them with:  python -m unittest discover tests"""
import base64
import hashlib
import gzip
import http.client
import io
import json
import re
import socket
import sqlite3
import sys
import tempfile
import threading
import unittest
from contextlib import closing, redirect_stderr, redirect_stdout
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import guide
import listings
import serve
import visits

LOG_MESSAGE = serve.Handler.__dict__.get("real_log_message", serve.Handler.log_message)  # this file can be loaded twice in one run
serve.Handler.real_log_message = LOG_MESSAGE
serve.Handler.log_message = lambda *args: None  # keep the test results easy to read

SAMPLES = json.loads((ROOT / "tests" / "fixtures" / "visits.json").read_text("utf-8"))
GOOD = SAMPLES["good"]
NOON = datetime(2026, 12, 19, 8, 0, tzinfo=timezone.utc).timestamp()  # 12:00 in the UAE, on the day of GOOD
HOUR = 3600
AFTER = NOON + 4 * HOUR  # 16:00 in the UAE: GOOD's 15:30 train has arrived
ID2 = "f" * 32


class Running(unittest.TestCase):
    """Starts a real server on a spare port, with pretend places and a pretend clock."""

    def setUp(self):
        spare = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        self.addCleanup(spare.cleanup)
        self.folder = Path(spare.name)
        places = self.folder / "places.json"
        places.write_text(json.dumps({"places": [
            {"id": "palm-cafe", "ownerAgreed": True}, {"id": "other-cafe", "ownerAgreed": True},
            {"id": "no-board", "ownerAgreed": True}, {"id": "said-nothing", "ownerAgreed": False}, {"id": "odd", "ownerAgreed": "yes"},
        ]}), "utf-8")
        for name in ("stations.json", "pickups.json"):
            (self.folder / name).write_bytes((ROOT / "data" / name).read_bytes())
        self.time = NOON
        self.book = visits.Book(self.folder / "private" / "visits.db", places, clock=lambda: self.time)
        self.keys = {p: self.book.new_board(p) for p in ["palm-cafe", "other-cafe", "said-nothing", "odd"]}
        self.server = serve.make_server(0, book=self.book)
        self.server.RequestHandlerClass.keywords["patience"].most = 1000
        threading.Thread(target=self.server.serve_forever, args=(0.05,), daemon=True).start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)

    def ask(self, method, path, body=None, headers={}):
        line = http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=5)
        self.addCleanup(line.close)
        line.request(method, path, body, headers)
        answer = line.getresponse()
        return answer.status, answer.read()

    def api(self, method, path, body=None, **headers):
        text = None if body is None else json.dumps(body)
        status, answer = self.ask(method, f"/api/{path}", text, {"Content-Type": "application/json", **headers})
        return status, json.loads(answer)

    def send(self, id=GOOD["id"], door=None, **changes):
        visit = {**GOOD, **changes}
        del visit["id"]
        return self.api("PUT", f"visits/{id}", visit, **({"X-Join-Door": door} if door else {}))[0]

    def audience(self, open=True, place="palm-cafe", key=None):
        status, answer = self.api("POST", f"boards/{place}/audience", {"open": open}, **{"X-Board-Key": key or self.keys[place]})
        return answer["audience"] if status == 200 else status

    def board(self, place="palm-cafe", key=None):
        status, answer = self.api("GET", f"boards/{place}", **{"X-Board-Key": key or self.keys[place]})
        return answer["visits"] if status == 200 else status

    def mark(self, number, came, place="palm-cafe", key=None):
        return self.api("POST", f"boards/{place}/came", {"key": number, "came": came}, **{"X-Board-Key": key or self.keys[place]})[0]

    def counts(self, place="palm-cafe"):
        return self.api("GET", f"boards/{place}/counts", **{"X-Board-Key": self.keys[place]})[1]["counts"]


class OnlyWhatTheAppNeeds(Running):
    def test_it_serves_the_app(self):
        for path in ["/", "/index.html", "/?demo=1", "/board.html", "/stage.html?demo=1", "/js/app.js?x=1", "/data/places.json", "/sw.js", "/demo/", "/demo/?lang=ar"]:
            self.assertEqual(self.ask("GET", path)[0], 200, path)

    def test_a_folder_without_its_slash_moves_to_the_slash(self):
        for path, where in [("/demo", "/demo/"), ("/demo?lang=ar", "/demo/?lang=ar")]:
            line = http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=5)
            self.addCleanup(line.close)
            line.request("GET", path)
            answer = line.getresponse()
            answer.read()
            self.assertEqual((answer.status, answer.getheader("Location")), (301, where), path)

    def test_every_file_on_the_list_is_there(self):
        for name in serve.public_files(ROOT):
            self.assertEqual(self.ask("HEAD", f"/{name}")[0], 200, name)

    def test_it_never_serves_anything_else(self):
        for path in ["/.git", "/.git/HEAD", "/.gitignore", "/serve.py", "/visits.py", "/README.md", "/evidence/results.csv", "/private/visits.db", "/private/",
                     "/js/", "/js", "/data/../serve.py", "/%2e%2e/serve.py", "/js/..%2fserve.py", "/js\\app.js", "/JS/app.js", "/index.html.", "/index.html::$DATA",
                     "/sw.js/", "/tests/test_server.py", "/data/places.json%00", "/api", "/api/"]:
            for method in ["GET", "HEAD"]:
                self.assertEqual(self.ask(method, path)[0], 404, path)

    def test_only_this_computer_can_reach_it(self):
        self.assertEqual(self.server.server_address[0], "127.0.0.1")

    def test_the_private_folder_is_not_in_git(self):
        self.assertIn("private/", (ROOT / ".gitignore").read_text("utf-8").splitlines())


class APlacesOwnLink(Running):
    def page(self, path):
        line = http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=5)
        self.addCleanup(line.close)
        line.request("GET", path, headers={"Accept-Encoding": "gzip"})
        answer = line.getresponse()
        body = answer.read()
        self.assertEqual(answer.status, 200)
        return (gzip.decompress(body) if answer.getheader("Content-Encoding") == "gzip" else body).decode()

    def test_the_preview_names_the_place_and_the_rest_is_the_same_page(self):
        plain, named = self.page("/"), self.page("/?go=mezairaa-fort&fbclid=x")
        self.assertIn('og:title" content="Going to Mezaira&#x27;a Fort?"', named)
        self.assertIn("icons/share.jpg", named)
        self.assertNotIn("day in Liwa", self.page("/?go=latte-cafe").split('og:type')[0].split('og:description')[1])  # that one is in Madinat Zayed
        self.assertEqual([a for a, b in zip(plain.splitlines(), named.splitlines()) if a != b and "og:" not in a], [])

    def test_an_arabic_link_has_an_arabic_preview(self):
        page = self.page("/?go=sables-cafe-liwa&lang=ar&igsh=x")
        self.assertIn('og:title" content="هل تزور سابلز كافيه ليوا؟"', page)
        self.assertIn("Going to Sables Cafe Liwa?", self.page("/?go=sables-cafe-liwa&lang=en"))

    def test_an_unknown_place_gets_the_usual_page(self):
        for go in ["nowhere", "%3Cscript%3E", "", "../serve.py"]:
            self.assertEqual(self.page(f"/?go={go}"), self.page("/"))


class FilesTravelCompressed(Running):
    def fetch(self, path, **headers):
        line = http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=5)
        self.addCleanup(line.close)
        line.request("GET", path, headers=headers)
        answer = line.getresponse()
        return answer, answer.read()

    def test_a_browser_gets_the_same_file_much_smaller(self):
        for path, name in [("/js/words.js", "js/words.js"), ("/", "index.html"), ("/demo/", "demo/index.html"), ("/data/places.json", "data/places.json")]:
            real = (Path(serve.HERE) / name).read_bytes()
            answer, body = self.fetch(path, **{"Accept-Encoding": "gzip, deflate, br"})
            self.assertEqual((answer.status, answer.getheader("Content-Encoding"), answer.getheader("Vary")), (200, "gzip", "Accept-Encoding"))
            self.assertEqual(int(answer.getheader("Content-Length")), len(body))
            self.assertEqual(gzip.decompress(body), real)
            self.assertLess(len(body), len(real) / 2)
            self.assertIn("default-src 'self'", answer.getheader("Content-Security-Policy"))

    def test_who_cannot_read_it_gets_the_plain_file(self):
        real = (Path(serve.HERE) / "js/words.js").read_bytes()
        for wanted in ["", "br", "gzip;q=0"]:
            answer, body = self.fetch("/js/words.js", **{"Accept-Encoding": wanted})
            self.assertIsNone(answer.getheader("Content-Encoding"))
            self.assertEqual(body, real)

    def test_a_photo_stays_as_it_is_and_nothing_new_is_served(self):
        self.assertIsNone(self.fetch("/icons/icon-180.png", **{"Accept-Encoding": "gzip"})[0].getheader("Content-Encoding"))
        self.assertEqual(self.fetch("/serve.py", **{"Accept-Encoding": "gzip"})[0].status, 404)

    def test_an_unchanged_file_is_not_sent_again(self):
        first, _ = self.fetch("/js/words.js", **{"Accept-Encoding": "gzip"})
        again, body = self.fetch("/js/words.js", **{"Accept-Encoding": "gzip", "If-Modified-Since": first.getheader("Last-Modified")})
        self.assertEqual((again.status, body), (304, b""))


class WhatCountsAsAVisit(unittest.TestCase):
    def test_the_server_agrees_with_the_phone(self):
        self.assertTrue(visits.is_visit(GOOD))
        for extra in SAMPLES["alsoGood"]:
            self.assertTrue(visits.is_visit({**GOOD, **extra}), extra)
        for extra in SAMPLES["bad"]:
            self.assertFalse(visits.is_visit({**GOOD, **extra}), extra)
        for key in GOOD:
            self.assertFalse(visits.is_visit({k: v for k, v in GOOD.items() if k != key}), key)
        for odd in [None, [], "", 5, {}]:
            self.assertFalse(visits.is_visit(odd))


class SendingAVisit(Running):
    def test_it_appears_on_that_board_only(self):
        self.assertEqual(self.send(), 200)
        line, = self.board()
        self.assertEqual({k: line[k] for k in ["people", "expected", "trainIn", "trainHome", "date", "came"]},
                         {"people": 4, "expected": 955, "trainIn": 930, "trainHome": 1160, "date": "2026-12-19", "came": False})
        self.assertEqual(self.board("other-cafe"), [])

    def test_the_board_is_never_told_the_secret_number(self):
        self.send()
        status, answer = self.ask("GET", "/api/boards/palm-cafe", headers={"X-Board-Key": self.keys["palm-cafe"]})
        self.assertEqual(status, 200)
        self.assertNotIn(GOOD["id"].encode(), answer)

    def test_sending_again_replaces_it(self):
        self.send()
        number = self.board()[0]["key"]
        self.assertEqual(self.send(expected=970, people=5), 200)
        line, = self.board()
        self.assertEqual((line["expected"], line["people"], line["key"]), (970, 5, number))

    def test_cancel_removes_it_and_can_be_pressed_twice(self):
        self.send()
        self.send(ID2)
        for _ in range(2):
            self.assertEqual(self.api("DELETE", f"visits/{GOOD['id']}")[0], 200)
        self.assertEqual(len(self.board()), 1)

    def test_twenty_phones_at_once(self):
        ids = [f"{i:032x}" for i in range(20)]
        crowd = [threading.Thread(target=self.send, args=(id,)) for id in ids]
        for t in crowd: t.start()
        for t in crowd: t.join()
        self.assertEqual(len(self.board()), 20)

    def test_only_a_place_whose_owner_agreed_and_has_a_board(self):
        self.assertEqual(self.api("GET", "boards")[1], {"ok": True, "boards": ["other-cafe", "palm-cafe"]})
        for place in ["said-nothing", "no-board", "odd", "nowhere"]:
            self.assertEqual(self.send(place=place), 404, place)

    def test_a_demo_visit_is_refused_without_the_audience_code(self):
        self.assertEqual(self.send(demo=True), 403)
        self.assertEqual(self.send(demo=True, door="made-up"), 403)
        self.assertEqual(self.board(), [])

    def test_strange_visits_are_refused(self):
        for extra in SAMPLES["bad"]:
            if "id" not in extra:
                self.assertEqual(self.send(**extra), 400, extra)
        for id in ["short", "F" * 32, "..", GOOD["id"] + "0"]:
            self.assertEqual(self.api("PUT", f"visits/{id}", {k: v for k, v in GOOD.items() if k != "id"})[0], 404, id)

    def test_only_from_today_until_a_month_ahead(self):
        for day, status in [("2026-12-18", 400), ("2026-12-19", 200), ("2027-01-19", 200), ("2027-01-20", 400), ("9999-12-31", 400)]:
            self.assertEqual(self.send(date=day), status, day)

    def test_big_broken_or_foreign_messages_are_refused(self):
        path, json_type = f"/api/visits/{GOOD['id']}", {"Content-Type": "application/json"}
        body = json.dumps({k: v for k, v in GOOD.items() if k != "id"})
        for status, text, headers in [
            (413, "x" * 1001, json_type), (413, "x" * 2_000_000, json_type), (400, "{", json_type), (400, "[]", json_type), (400, "5", json_type), (400, "\xff", json_type),
            (400, "[" * 900, json_type), (415, body, {"Content-Type": "text/plain"}), (415, body, {}), (403, body, {**json_type, "Origin": "http://somewhere.else"}),
            (200, body, {**json_type, "Origin": f"http://127.0.0.1:{self.server.server_port}"}),
        ]:
            try:
                got = self.ask("PUT", path, text, headers)[0]
            except (ConnectionError, OSError):
                got = 413 if len(text) > 100_000 else None  # for a huge message, hanging up is an answer too
            self.assertEqual(got, status, (text[:20], headers))

    def test_too_many_in_a_minute(self):
        self.server.RequestHandlerClass.keywords["patience"].most = 3
        self.assertEqual([self.send(f"{i:032x}") for i in range(5)], [200, 200, 200, 429, 429])
        self.assertEqual(len(self.board()), 3)  # looking at a board is always allowed

    def test_too_many_for_one_day(self):
        visits.MOST_A_DAY, usual = 2, visits.MOST_A_DAY
        try:
            self.assertEqual([self.send(f"{i:032x}") for i in range(3)], [200, 200, 429])
            self.assertEqual(self.send(f"{0:032x}", people=5), 200)  # a change is not a new one
        finally:
            visits.MOST_A_DAY = usual

    def test_somebody_who_drives_can_be_marked_a_little_before_their_time(self):
        self.assertEqual(self.send(expected=960, trainIn=960, trainHome=960), 200)
        visit = {**GOOD, "expected": 960, "trainIn": 960, "trainHome": 960}
        now = lambda minute: datetime.fromisoformat(GOOD["date"]).replace(tzinfo=timezone(timedelta(hours=4))).timestamp() + minute * 60
        self.assertEqual([visits.train_arrived(visit, now(m)) for m in (930, 940, 960)], [False, True, True])

    def test_cars_and_a_train_at_the_same_minute_stay_apart(self):
        self.assertNotEqual(visits.by_car(GOOD), True)
        at = GOOD["trainIn"]
        car = {**GOOD, "expected": at, "trainHome": at}
        self.assertTrue(visits.by_car(car))
        with closing(sqlite3.connect(":memory:")) as db:
            db.execute("CREATE TABLE visits (expected INTEGER, trainIn INTEGER, trainHome INTEGER)")
            for v in (GOOD, car):
                db.execute("INSERT INTO visits VALUES (:expected, :trainIn, :trainHome)", v)
            self.assertEqual([r[0] for r in db.execute(f"SELECT {visits.READY_KEY} FROM visits")], [at, at + 1440])

    def test_one_train_cannot_fill_the_day(self):
        visits.MOST_A_TRAIN, usual = 2, visits.MOST_A_TRAIN
        try:
            self.assertEqual([self.send(f"{i:032x}") for i in range(3)], [200, 200, 429])
            self.assertEqual(self.send(f"{0:032x}", people=5), 200)  # a change is not a new one
            self.assertEqual(self.send(f"{9:032x}", trainIn=561), 200)  # another train is still open
            self.assertEqual(self.send(f"{8:032x}", trainIn=562), 200)
            with closing(self.server.RequestHandlerClass.keywords["book"].open()) as db, db:
                db.execute("UPDATE visits SET date = '2026-12-13' WHERE id = ?", (f"{8:032x}",))
            self.assertEqual(self.send(f"{8:032x}", trainIn=562), 200)
            with closing(self.server.RequestHandlerClass.keywords["book"].open()) as db, db:
                db.execute("UPDATE visits SET date = '2026-12-13', trainIn = ? WHERE id = ?", (GOOD["trainIn"], f"{8:032x}"))
            self.assertEqual(self.send(f"{8:032x}"), 429)  # moved here from another day: the limit still holds
        finally:
            visits.MOST_A_TRAIN = usual


class TheCafesBoard(Running):
    def test_nobody_can_look_without_the_key(self):
        self.send()
        for key in ["wrong", " ", self.keys["other-cafe"]]:
            self.assertEqual(self.board(key=key), 403)
            self.assertEqual(self.mark(1, True, key=key), 403)
        for path in ["boards/palm-cafe", "boards/palm-cafe/counts", "boards/nowhere"]:
            self.assertEqual(self.api("GET", path)[0], 403, path)
        for path in ["visits", "", "boards/"]:
            self.assertEqual(self.api("GET", path)[0], 404, path)

    def test_the_keys_are_not_in_the_file(self):
        for file in (self.folder / "private").iterdir():
            self.assertNotIn(self.keys["palm-cafe"].encode(), file.read_bytes())

    def test_a_new_link_stops_the_old_one(self):
        old, new = self.keys["palm-cafe"], self.book.new_board("palm-cafe")
        self.assertEqual(self.board(key=old), 403)
        self.assertEqual(self.board(key=new), [])

    def test_they_came_and_undo(self):
        self.send()
        number = self.board()[0]["key"]
        self.time = AFTER
        for came in [True, True, False, True]:
            self.assertEqual(self.mark(number, came), 200)
            self.assertIs(self.board()[0]["came"], came)

    def test_they_cannot_come_before_their_train(self):
        self.send()
        number = self.board()[0]["key"]
        self.assertEqual(self.mark(number, True), 425)
        self.assertIs(self.board()[0]["came"], False)
        self.time = AFTER
        self.assertEqual(self.mark(number, True), 200)
        self.assertIs(self.board()[0]["came"], True)

    def test_the_phone_can_ask_whether_they_are_here(self):
        self.send()
        self.assertEqual(self.api("GET", f"visits/{GOOD['id']}")[1], {"ok": True, "came": False, "ready": False})
        self.time = AFTER
        self.mark(self.board()[0]["key"], True)
        self.assertEqual(self.api("GET", f"visits/{GOOD['id']}")[1], {"ok": True, "came": True, "ready": False})
        self.assertEqual(self.api("GET", f"visits/{ID2}")[0], 404)

    def test_once_they_came_the_phone_cannot_change_it(self):
        self.send()
        number = self.board()[0]["key"]
        self.time = AFTER
        self.mark(number, True)
        self.assertEqual(self.send(people=12), 409)
        self.assertEqual(self.api("DELETE", f"visits/{GOOD['id']}")[0], 409)
        self.mark(number, False)
        self.assertEqual(self.send(people=12), 200)

    def test_a_cafe_can_only_mark_its_own_visitors(self):
        self.send()
        number = self.board()[0]["key"]
        self.assertEqual(self.mark(number, True, place="other-cafe"), 404)
        for number, came in [(999, True), ("1", True), (1, "yes"), (None, None), (True, True), (-1, True), (2 ** 70, True)]:
            self.assertIn(self.mark(number, came), [400, 404], (number, came))


class TheOwnerSaysYes(Running):
    """serve.py --owner-yes: a cafe can start the day it agrees, with no new version of the app."""

    def test_visitors_can_send_from_that_moment_and_stop_when_the_owner_changes_their_mind(self):
        self.assertEqual(self.send(place="said-nothing"), 404)
        key = self.book.owner_yes("said-nothing")
        self.assertIn("said-nothing", self.api("GET", "boards")[1]["boards"])
        self.assertEqual(self.send(place="said-nothing"), 200)
        status, answer = self.api("GET", "boards/said-nothing", **{"X-Board-Key": key})
        self.assertEqual((status, len(answer["visits"])), (200, 1))
        self.book.owner_no("said-nothing")
        self.assertNotIn("said-nothing", self.api("GET", "boards")[1]["boards"])
        self.assertEqual(self.send(id=ID2, place="said-nothing"), 404)
        self.assertEqual(self.api("GET", "boards/said-nothing", **{"X-Board-Key": key})[0], 403)

    def test_a_new_link_keeps_the_yes_and_a_link_alone_is_not_a_yes(self):
        self.book.owner_yes("said-nothing")
        self.book.new_board("said-nothing")
        self.assertIn("said-nothing", self.book.receiving())
        self.assertNotIn("odd", self.book.receiving())
        for place in ("nowhere", "../x"):
            with self.assertRaises(visits.Problem):
                self.book.owner_yes(place)

    def test_the_command_prints_the_public_link(self):
        out = io.StringIO()
        with redirect_stdout(out):
            serve.new_board("said-nothing", "https://track2.technebula.org", self.book, said_yes=True)
        self.assertRegex(out.getvalue(), r"https://track2\.technebula\.org/board\.html#place=said-nothing&key=[\w-]{32}")
        self.assertIn("for it now", out.getvalue())


class PhonesAroundTheStage(Running):
    """stage.html on a big screen: people scan its code, and their made-up taps reach that screen only."""
    ROOM, KEY = "0123456789abcdef", {"X-Board-Key": "screen"}
    TRIP = {"place": "example", "date": GOOD["date"], "train": GOOD["trainIn"]}

    def tap(self, id=GOOD["id"], room=ROOM, **changes):
        visit = {**GOOD, "demo": True, "place": "example", "people": 4, **changes}
        del visit["id"]
        return self.api("PUT", f"rooms/{room}/{id}", visit)[0]

    def get_on(self, id=GOOD["id"], room=ROOM, **changes):
        """What a real phone does: it taps, and asks how far the train is."""
        self.tap(id, room, **changes)
        return self.api("GET", f"rooms/{room}/{id}")[0]

    def show(self, room=ROOM, key="screen", trip=None):
        return self.api("POST", f"rooms/{room}", trip or self.TRIP, **{"X-Board-Key": key})

    def on(self, room=ROOM, key="screen"):
        return self.api("GET", f"rooms/{room}", **{"X-Board-Key": key})

    def step(self, to, key="screen"):
        return self.api("POST", f"rooms/{self.ROOM}/step", {"step": to}, **{"X-Board-Key": key})[0]

    def phone(self, id=GOOD["id"]):
        return self.api("GET", f"rooms/{self.ROOM}/{id}")

    def test_a_tap_reaches_the_screen_that_showed_the_code_and_no_other(self):
        self.assertEqual(self.tap(), 404)  # nobody is showing this code
        self.assertEqual(self.show(), (200, {"ok": True, "visits": [], "step": "boarding"}))
        self.show("fedcba9876543210")
        self.assertEqual(self.get_on(), 200)
        self.assertEqual([v["people"] for v in self.on()[1]["visits"]], [4])
        self.assertEqual(self.on("fedcba9876543210")[1]["visits"], [])
        self.assertEqual(self.api("DELETE", f"rooms/{self.ROOM}/{GOOD['id']}")[0], 200)
        self.assertEqual(self.on()[1]["visits"], [])

    def test_the_code_on_the_wall_does_not_show_the_taps_or_let_anyone_remove_them(self):
        self.show()
        self.get_on()
        self.assertEqual(self.api("GET", f"rooms/{self.ROOM}")[0], 403)
        self.assertEqual(self.show(key="somebody else")[0], 403)
        shown = self.on()[1]["visits"][0]["id"]
        self.assertRegex(shown, r"^[0-9a-f]{32}$")
        self.assertNotEqual(shown, GOOD["id"])
        self.api("DELETE", f"rooms/{self.ROOM}/{shown}")
        self.assertEqual(len(self.on()[1]["visits"]), 1)

    def test_it_is_only_for_pretend_visits_on_the_demos_own_train_and_is_never_counted(self):
        self.show()
        for wrong in ({"demo": False}, {"people": 0}, {"people": visits.ROOM_PEOPLE + 1}, {"place": "palm-cafe"},
                      {"date": "2026-12-28"}, {"trainIn": GOOD["trainIn"] - 5}):
            self.assertEqual(self.tap(**wrong), 400, wrong)
        self.assertEqual(self.tap(), 200)
        self.assertEqual(self.board(), [])
        self.assertEqual(self.counts(), [])
        for wrong in ({}, {**self.TRIP, "train": "930"}, {**self.TRIP, "more": 1}):
            self.assertEqual(self.api("POST", "rooms/aaaaaaaaaaaaaaaa", wrong, **self.KEY)[0], 400, wrong)

    def test_junk_taps_are_never_seen_and_never_push_out_a_real_phone(self):
        self.show()
        self.get_on()
        with mock.patch.object(visits, "ROOM_NEW", 5):
            for n in range(20):
                self.assertEqual(self.tap(f"{n:032x}", people=6), 200)
            self.assertEqual(self.get_on("f" * 32), 200)  # the next real phone still gets on
        self.assertEqual([v["people"] for v in self.on()[1]["visits"]], [4, 4])
        self.assertEqual(self.phone()[1]["people"], 8)

    def test_in_a_full_demo_a_silent_phone_makes_way_and_can_come_back(self):
        self.show()
        with mock.patch.object(visits, "ROOM_MOST", 2):
            for id in ("a" * 32, "b" * 32, "c" * 32):
                self.get_on(id)
            self.assertEqual(len(self.on()[1]["visits"]), 2)  # both are still asking, so nobody is dropped
            self.time += visits.ROOM_SILENT + 1
            self.phone("b" * 32)
            self.assertEqual(self.phone("c" * 32)[0], 200)
            self.assertEqual(self.phone("a" * 32)[0], 404)
            self.assertEqual(self.phone("b" * 32)[0], 200)
            self.assertEqual(self.tap("a" * 32), 200)

    def test_a_closed_screen_closes_the_room(self):
        self.show()
        self.time += visits.ROOM_KEPT + 1
        self.assertEqual(self.on()[0], 404)
        self.assertEqual(self.tap(), 404)

    def test_the_screen_sends_the_train_off_and_every_phone_hears_the_answer(self):
        self.show()
        self.get_on(people=4)
        self.get_on(ID2, people=3)
        self.assertEqual(self.phone(), (200, {"ok": True, "step": "boarding", "people": 7}))
        self.assertEqual(self.step("ready", "somebody else"), 403)
        self.assertEqual(self.step("home"), 400)
        self.assertEqual(self.step("left"), 200)
        self.assertEqual(self.phone()[1]["step"], "left")
        self.assertEqual(self.on()[1]["step"], "left")
        self.assertEqual(self.step("ready"), 200)
        self.assertEqual(self.phone(ID2)[1]["step"], "ready")
        self.assertEqual(self.phone("e" * 32)[0], 404)
        self.assertEqual(self.step("boarding"), 200)  # "Start again": the train is empty
        self.assertEqual(self.phone()[0], 410)
        self.assertEqual(self.tap(), 410)  # a tap from before never comes back
        self.assertEqual(self.tap("c" * 32), 200)

    def test_nobody_can_stop_the_demo_by_keeping_the_site_or_the_room_busy(self):
        self.show()
        for _ in range(visits.WRITES_A_MINUTE + 5):  # junk is refused, and does not use up what real visitors need
            self.assertEqual(self.api("POST", "nothing", {"x": 1})[0], 404)
        self.assertEqual(self.send(), 200)
        answers = [self.api("POST", "wishes", {"station": "liwa", "what": "coffee"})[0] for _ in range(visits.WRITES_A_MINUTE)]
        self.assertEqual(answers[-1], 429)
        self.assertEqual(self.tap(), 200)
        self.assertEqual(self.step("left"), 200)
        self.assertEqual(self.step("ready"), 200)

    def test_a_code_on_the_wall_is_not_pushed_out_while_it_is_empty(self):
        self.show()
        for _ in range(visits.ROOM_WATCHED):
            self.on()
        for n in range(visits.ROOMS_MOST + 5):  # each new room has a made-up phone in it
            self.show(f"{n:016x}", "junk")
            self.get_on(room=f"{n:016x}")
        self.assertEqual(self.on()[0], 200)
        self.assertEqual(self.show(key="junk")[0], 403)

    def test_a_real_screen_always_gets_a_room(self):
        with mock.patch.object(visits, "ROOMS_MOST", 3):
            self.show()
            self.get_on()
            self.show("bbbbbbbbbbbbbbbb")
            self.on("bbbbbbbbbbbbbbbb")  # a real screen keeps asking
            for n in range(6):
                self.assertEqual(self.show(f"{n:016x}", key="stranger")[0], 200)
            self.assertEqual(len(self.on()[1]["visits"]), 1)
            self.assertEqual(self.on("bbbbbbbbbbbbbbbb")[0], 200)


class ADamagedFile(unittest.TestCase):
    """The visits file is spoiled: the site still opens, and the spoiled file is kept."""

    def test_it_is_put_aside_and_a_new_one_starts(self):
        for spoil in ("all", "middle"):
            file, places = Path(tempfile.mkdtemp()) / "v.db", ROOT / "data" / "places.json"
            book = visits.Book(file, places)
            for n in range(150):
                with mock.patch.object(visits, "WISHES_ALIKE", 999):
                    book.wish({"station": "liwa", "what": "coffee"})
            good = file.read_bytes()
            bad = b"not a database at all" * 500 if spoil == "all" else good[:4096] + b"\xff" * (len(good) - 4096)
            file.write_bytes(bad)
            with mock.patch("builtins.print") as said:
                again = visits.Book(file, places)
            self.assertEqual(again.wishes(), [])
            self.assertIn("damaged", said.call_args[0][0])
            self.assertEqual([p.read_bytes() for p in file.parent.glob("v.db.damaged-*")], [bad])

    def test_a_good_file_is_left_alone(self):
        file, places = Path(tempfile.mkdtemp()) / "v.db", ROOT / "data" / "places.json"
        visits.Book(file, places).wish({"station": "liwa", "what": "coffee"})
        self.assertEqual(visits.Book(file, places).wishes()[0]["n"], 1)
        self.assertEqual(list(file.parent.glob("*damaged*")), [])


class TheCafeIsReady(Running):
    """One tap on the board answers everybody coming off one train."""

    def ready(self, train=GOOD["trainIn"], ready=True, key=None):
        return self.api("POST", "boards/palm-cafe/ready", {"train": train, "ready": ready}, **{"X-Board-Key": key or self.keys["palm-cafe"]})[0]

    def trains(self):
        return self.api("GET", "boards/palm-cafe", **{"X-Board-Key": self.keys["palm-cafe"]})[1]["ready"]

    def phone(self, id=GOOD["id"]):
        return self.api("GET", f"visits/{id}")[1]

    def test_only_the_people_on_that_train_are_told(self):
        self.send()
        self.send(ID2, trainIn=GOOD["trainIn"] - 80)
        self.assertEqual(self.phone(), {"ok": True, "came": False, "ready": False})
        self.assertEqual(self.ready(), 200)
        self.assertEqual(self.ready(), 200)  # pressed twice
        self.assertTrue(self.phone()["ready"])
        self.assertFalse(self.phone(ID2)["ready"])
        self.assertEqual(self.trains(), [GOOD["trainIn"]])
        self.assertEqual(self.ready(ready=False), 200)
        self.assertFalse(self.phone()["ready"])

    def test_it_needs_the_key_and_somebody_on_the_train(self):
        self.assertEqual(self.ready(), 404)
        self.send()
        self.assertEqual(self.ready(key="wrong"), 403)
        self.assertEqual(self.ready(train="930"), 400)
        self.assertEqual(self.ready(ready=1), 400)

    def test_the_answer_goes_with_the_last_group_it_was_said_to(self):
        self.send()
        self.send(ID2)
        self.ready()
        self.api("DELETE", f"visits/{ID2}")
        self.assertEqual(self.trains(), [GOOD["trainIn"]])  # somebody is still coming off it
        self.api("DELETE", f"visits/{GOOD['id']}")
        self.assertEqual(self.trains(), [])
        self.send("c" * 32)
        self.assertFalse(self.phone("c" * 32)["ready"])  # a new group waits for its own answer

    def test_tomorrow_starts_with_no_answers(self):
        self.send()
        self.ready()
        self.time = AFTER + 24 * HOUR
        self.assertEqual(self.trains(), [])


class AfterTheDay(Running):
    def test_visits_are_deleted_and_only_the_totals_stay(self):
        self.send(people=3)
        self.send(ID2, people=2)
        self.time = AFTER
        self.mark(next(v["key"] for v in self.board() if v["people"] == 2), True)
        self.time = NOON
        expected = [{"date": "2026-12-19", "place": "palm-cafe", "expected": 2, "people": 5, "came": 2, "arrived": 1, "onTime": 1, "onTimeFirst": 1,
                     "cancelled": 0}]  # came at 16:00 for 15:55
        self.assertEqual(self.counts(), expected)
        self.time += 16 * HOUR - 60  # 03:59 at night: still the same evening
        self.assertEqual(len(self.board()), 2)
        self.time += 120             # 04:01: a new day
        self.assertEqual(self.board(), [])
        with closing(sqlite3.connect(self.book.file)) as db:
            self.assertEqual(db.execute("SELECT COUNT(*) FROM visits").fetchone(), (0,))
        self.assertEqual(self.counts(), expected)  # counting twice does not double it

    def test_a_cancelled_visit_leaves_the_board_but_still_counts_as_a_tap(self):
        # evidence/test-plan.md: "A tap that was later cancelled still counts, as a tap that did not come."
        self.send()
        self.api("DELETE", f"visits/{GOOD['id']}")
        self.assertEqual(self.board(), [])
        self.assertEqual(self.api("GET", f"visits/{GOOD['id']}")[0], 404)
        total = {"date": "2026-12-19", "place": "palm-cafe", "expected": 0, "people": 0, "came": 0, "arrived": 0, "onTime": 0, "onTimeFirst": 0, "cancelled": 1}
        self.assertEqual(self.counts(), [total])
        self.time += 24 * HOUR
        self.assertEqual(self.counts(), [total])

    def test_sending_a_cancelled_visit_again_brings_it_back_as_one_tap(self):
        self.send()
        self.api("DELETE", f"visits/{GOOD['id']}")
        self.assertEqual(self.send(), 200)
        self.assertEqual(len(self.board()), 1)
        self.assertEqual((self.counts()[0]["expected"], self.counts()[0]["cancelled"]), (1, 0))

    def test_cancelling_cannot_make_room_for_more(self):
        visits.MOST_A_DAY, usual = 2, visits.MOST_A_DAY
        try:
            for i in range(2):
                self.send(f"{i:032x}")
                self.api("DELETE", f"visits/{i:032x}")
            self.assertEqual(self.send(ID2), 429)
        finally:
            visits.MOST_A_DAY = usual

    def test_a_cancelled_visit_cannot_be_marked(self):
        self.send()
        number = self.board()[0]["key"]
        self.api("DELETE", f"visits/{GOOD['id']}")
        self.time = AFTER
        self.assertEqual(self.mark(number, True), 404)

    def test_the_totals_have_no_secrets(self):
        self.send()
        self.assertEqual(set(self.counts()[0]), {"date", "place", "expected", "people", "came", "arrived", "onTime", "onTimeFirst", "cancelled"})


class Reviews(Running):
    """Only a guest the cafe marked as here can review it, once, by tapping."""

    def came(self, n, place="palm-cafe"):
        id = f"{n:032x}"
        self.time = NOON
        self.assertEqual(self.send(id=id, place=place), 200)
        self.time = AFTER
        self.assertEqual(self.mark(max(v["key"] for v in self.board(place)), True, place=place), 200)
        return id

    def review(self, id, liked=True, about=("food",)):
        return self.api("POST", f"reviews/{id}", {"liked": liked, "about": list(about)})[0]

    def test_only_after_the_cafe_marks_them_and_only_once(self):
        self.send()
        self.assertEqual(self.review(GOOD["id"]), 404)
        self.time = AFTER
        self.mark(self.board()[0]["key"], True)
        self.assertEqual(self.review(GOOD["id"]), 200)
        self.assertEqual(self.review(GOOD["id"]), 409)
        self.assertEqual(self.review("f" * 32), 404)

    def test_they_show_from_three_and_only_the_cafe_sees_what_could_be_better(self):
        for n, (liked, about) in enumerate([(True, ["food", "welcome"]), (True, ["food"]), (False, ["speed"])], 1):
            self.assertEqual(self.api("GET", "reviews")[1]["reviews"], {})
            self.assertEqual(self.review(self.came(n), liked, about), 200)
        public = {"n": 3, "liked": 2, "good": {"food": 2, "welcome": 1}}
        self.assertEqual(self.api("GET", "reviews")[1]["reviews"], {"palm-cafe": public})
        own = self.api("GET", "boards/palm-cafe", **{"X-Board-Key": self.keys["palm-cafe"]})[1]["reviews"]
        self.assertEqual(own, {**public, "better": {"speed": 1}})
        self.assertIsNone(self.api("GET", "boards/other-cafe", **{"X-Board-Key": self.keys["other-cafe"]})[1]["reviews"])
        for n in [4, 5]:  # one at a time, a cafe could match a review to the guest it has just marked
            self.assertEqual(self.review(self.came(n), False, ["welcome"]), 200)
            self.assertEqual(self.api("GET", "reviews")[1]["reviews"], {"palm-cafe": public})
        self.review(self.came(6))
        self.assertEqual(self.api("GET", "reviews")[1]["reviews"]["palm-cafe"]["n"], 6)
        with closing(sqlite3.connect(self.book.file)) as db:  # nothing that says who it was
            self.assertEqual([row[1] for row in db.execute("PRAGMA table_info(reviews)")], ["date", "place", "liked", "about"])

    def test_not_after_its_day(self):
        id = self.came(1)
        self.time = NOON + 86400
        self.assertEqual(self.review(id), 404)

    def test_nothing_else_gets_in(self):
        id = self.came(1)
        for body in [None, [], {}, {"liked": True}, {"liked": 1, "about": []}, {"liked": True, "about": "food"}, {"liked": True, "about": ["rude"]},
                     {"liked": True, "about": ["food", "food"]}, {"liked": True, "about": [[]]}, {"liked": True, "about": [], "words": "hello"}]:
            self.assertEqual(self.api("POST", f"reviews/{id}", body)[0], 400, body)
        self.assertEqual(self.review(id, about=[]), 200)


class ClaimOne(Running):
    """Claim 1: at least 40% of taps become "They came", and at least 70% of those within 20 minutes of the board's time."""

    def at(self, hhmm):  # a time on GOOD's day in the UAE
        h, m = map(int, hhmm.split(":"))
        return NOON + (h - 12) * HOUR + m * 60

    def test_the_minute_they_came_is_kept_and_undo_forgets_it(self):
        self.send()  # expected 15:55
        number = self.board()[0]["key"]
        self.assertIsNone(self.board()[0]["cameAt"])
        self.time = self.at("16:05")
        self.mark(number, True)
        self.assertEqual(self.board()[0]["cameAt"], 965)
        self.time = self.at("16:30")
        self.mark(number, True)  # pressed again later: the first press keeps its time
        self.assertEqual(self.board()[0]["cameAt"], 965)
        self.mark(number, False)
        self.assertIsNone(self.board()[0]["cameAt"])
        self.mark(number, True)
        self.assertEqual(self.board()[0]["cameAt"], 990)

    def test_a_visit_moved_to_another_day_is_a_new_promise(self):
        def first():
            with closing(sqlite3.connect(self.folder / "private" / "visits.db")) as db:
                return db.execute("SELECT firstExpected FROM visits").fetchone()[0]
        self.send(date="2026-12-20")
        self.send(expected=GOOD["expected"] + 30, date="2026-12-20")
        self.assertEqual(first(), GOOD["expected"])  # running late on the same day: the first time stays
        self.send(expected=GOOD["expected"] + 30)
        self.assertEqual(first(), GOOD["expected"] + 30)

    def test_after_midnight_it_is_still_the_same_evening(self):
        self.send(expected=1470, trainIn=1410, trainHome=55)  # 00:30, after the 23:30 train
        self.time = self.at("00:40") + 24 * HOUR
        self.mark(self.board()[0]["key"], True)
        self.assertEqual(self.board()[0]["cameAt"], 1480)

    def test_on_time_means_within_twenty_minutes_either_side(self):
        for expected, came_at, on_time in SAMPLES["onTime"]:
            self.assertIs(visits.is_on_time(came_at, expected), on_time, (expected, came_at))

    def test_the_totals_count_taps_arrivals_and_on_time(self):
        # four taps, for 1 + 2 + 3 + 4 people, all expected at 15:55
        ids = [f"{i:032x}" for i in range(1, 5)]
        for n, id in enumerate(ids, 1):
            self.send(id, people=n)
        self.send(ids[3], expected=1000)  # the last group says it is running late: now 16:40
        number = {v["people"]: v["key"] for v in self.board()}
        for people, hhmm in [(1, "16:10"), (2, "16:20"), (4, "16:45")]:  # 15 and 25 minutes after 15:55, 5 after 16:40
            self.time = self.at(hhmm)
            self.mark(number[people], True)
        self.assertEqual(self.counts(), [{"date": "2026-12-19", "place": "palm-cafe", "expected": 4, "people": 10, "came": 7,
                                          "arrived": 3, "onTime": 2, "onTimeFirst": 1, "cancelled": 0}])
        self.time += 24 * HOUR  # the next day: the visits are gone and the same totals stay
        self.assertEqual(self.board(), [])
        self.assertEqual(self.counts()[0]["onTimeFirst"], 1)

    def test_the_spreadsheet_matches_the_evidence_header(self):
        header = (ROOT / "evidence" / "visits-days.csv").read_text("utf-8")
        self.assertEqual(visits.counts_csv([]), header)
        self.assertEqual(visits.counts_csv([{"date": "2026-12-19", "place": "palm-cafe", "expected": 3, "people": 9, "came": 4,
                                             "arrived": 2, "onTime": 1, "onTimeFirst": None, "cancelled": 0}]), header + "2026-12-19,palm-cafe,3,9,4,2,1,,0\n")

    def test_whoever_runs_the_server_can_print_every_place(self):
        self.send()
        self.send(ID2, place="other-cafe")
        printed = io.StringIO()
        with mock.patch.object(serve, "Book", lambda *args: self.book), mock.patch.object(sys, "argv", ["serve.py", "--counts"]), redirect_stdout(printed):
            serve.main()
        self.assertEqual(printed.getvalue().splitlines(), [visits.COUNTS_HEADER, "2026-12-19,other-cafe,1,4,0,0,0,0,0", "2026-12-19,palm-cafe,1,4,0,0,0,0,0"])


class AnOldVisitsFile(unittest.TestCase):
    def test_a_file_from_before_claim_one_is_brought_up_to_date(self):
        spare = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        self.addCleanup(spare.cleanup)
        folder = Path(spare.name)
        places = folder / "places.json"
        places.write_text(json.dumps({"places": [{"id": "palm-cafe", "ownerAgreed": True}]}), "utf-8")
        file = folder / "visits.db"
        with closing(sqlite3.connect(file)) as db, db:
            db.executescript(visits.TABLES)
            db.execute("INSERT INTO days VALUES ('2026-12-01', 'palm-cafe', 5, 12, 6)")
            db.execute("INSERT INTO visits (id, place, date, people, expected, trainIn, trainHome, came) VALUES (?, 'palm-cafe', '2026-12-18', 2, 955, 930, 1160, 1)", (ID2,))
            db.execute("INSERT INTO boards VALUES ('palm-cafe', ?)", (visits.scramble("old-key"),))
        book = visits.Book(file, places, clock=lambda: NOON)
        visits.Book(file, places, clock=lambda: NOON)  # opening it twice changes nothing
        self.assertEqual(book.counts("palm-cafe", "old-key"), [
            # a day closed before: we never knew its arrivals, so they stay blank, not 0
            {"date": "2026-12-01", "place": "palm-cafe", "expected": 5, "people": 12, "came": 6, "arrived": None, "onTime": None, "onTimeFirst": None,
             "cancelled": None},
            # a visit marked "came" before we kept the minute: it came, but we cannot say it was on time
            {"date": "2026-12-18", "place": "palm-cafe", "expected": 1, "people": 2, "came": 2, "arrived": 1, "onTime": 0, "onTimeFirst": 0,
             "cancelled": 0},
        ])


class AudienceMode(Running):
    """A live demo: the owner shows a QR code, and the audience taps "I'm coming". Shown, never counted."""

    def test_only_the_owner_can_show_the_code(self):
        self.assertEqual(self.audience(key="wrong"), 403)
        self.assertEqual(self.api("POST", "boards/palm-cafe/audience", {"open": "yes"}, **{"X-Board-Key": self.keys["palm-cafe"]})[0], 400)
        door = self.audience()
        self.assertRegex(door["door"], r"^[A-Za-z0-9_-]{12}$")
        self.assertEqual(door["until"], int((NOON + visits.STAGE_MINUTES * 60) * 1000))

    def test_an_audience_tap_shows_on_the_board_and_never_in_the_totals(self):
        door = self.audience()["door"]
        self.assertEqual(self.send(demo=True, door=door), 200)
        line, = self.board()
        self.assertIs(line["demo"], True)
        self.time = AFTER
        self.assertEqual(self.mark(line["key"], True), 200)  # the presenter can press "They came" on stage
        self.assertEqual(self.counts(), [])
        self.time += 24 * HOUR
        self.assertEqual(self.board(), [])
        self.assertEqual(self.counts(), [])
        with closing(sqlite3.connect(self.book.file)) as db:
            self.assertEqual(db.execute("SELECT COUNT(*) FROM visits").fetchone(), (0,))

    def test_the_code_works_for_one_place_for_half_an_hour(self):
        door = self.audience()["door"]
        self.assertEqual(self.send(place="other-cafe", demo=True, door=door), 403)
        self.assertEqual(self.audience()["door"], door)  # shown again: the same code, so a QR code on screen keeps working
        self.time += visits.STAGE_MINUTES * 60 + 1
        self.assertEqual(self.send(demo=True, door=door), 403)
        self.assertNotEqual(self.audience()["door"], door)  # an old code never comes back

    def test_hiding_the_code_or_a_new_board_link_closes_it(self):
        door = self.audience()["door"]
        self.assertIsNone(self.audience(open=False))
        self.assertEqual(self.send(demo=True, door=door), 403)
        door = self.audience()["door"]
        self.keys["palm-cafe"] = self.book.new_board("palm-cafe")
        self.assertEqual(self.send(demo=True, door=door), 403)

    def test_audience_taps_are_for_today_only_and_stay_what_they_are(self):
        door = self.audience()["door"]
        self.assertEqual(self.send(demo=True, door=door, date="2026-12-20"), 400)
        self.assertEqual(self.send(demo=True, door=door), 200)
        self.assertEqual(self.send(demo=False), 400)  # the same secret number cannot turn into a real visit
        self.assertEqual(self.send(ID2), 200)
        self.assertEqual(self.send(ID2, demo=True, door=door), 400)

    def test_an_audience_cannot_crowd_out_real_visitors(self):
        usual = visits.MOST_A_DAY, visits.MOST_ON_STAGE
        visits.MOST_A_DAY, visits.MOST_ON_STAGE = 2, 3
        try:
            door = self.audience()["door"]
            self.assertEqual([self.send(f"{i:032x}", demo=True, door=door) for i in range(4)], [200, 200, 200, 429])
            self.assertEqual([self.send(f"{i:032x}") for i in range(10, 13)], [200, 200, 429])
        finally:
            visits.MOST_A_DAY, visits.MOST_ON_STAGE = usual

    def test_one_crowd_on_one_wifi_still_has_the_usual_limit(self):
        self.server.RequestHandlerClass.keywords["patience"].most = 2
        door = self.audience()["door"]  # the board has its own room: the crowd's taps never use it up
        self.assertEqual([self.send(f"{i:032x}", demo=True, door=door) for i in range(3)], [200, 200, 429])


class SafeFromOtherWebsites(Running):
    """Found by a server attack test: strange headers, other websites' names, and the headers every page gets."""

    def raw(self, method, path, body=b"", headers=()):
        line = http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=5)
        self.addCleanup(line.close)
        line.putrequest(method, path, skip_host=True, skip_accept_encoding=True)
        for name, value in headers:
            line.putheader(name, value)
        line.putheader("Content-Length", str(len(body)))
        line.endheaders(body)
        answer = line.getresponse()
        return answer.status, answer.read()

    def test_a_door_code_with_strange_letters_is_refused_and_the_server_lives_on(self):
        self.audience()
        visit = {**GOOD, "demo": True}
        del visit["id"]
        host = ("Host", f"127.0.0.1:{self.server.server_port}")
        status, body = self.raw("PUT", f"/api/visits/{GOOD['id']}", json.dumps(visit).encode(),
                                [host, ("Content-Type", "application/json"), ("X-Join-Door", "caf\xe9".encode("latin-1"))])
        self.assertEqual((status, json.loads(body)), (403, {"ok": False}))
        self.assertEqual(self.api("GET", "boards")[0], 200)

    def test_anything_unexpected_is_a_plain_500_without_details(self):
        with mock.patch.object(self.book, "receiving", side_effect=RuntimeError("secret detail")), redirect_stderr(io.StringIO()):
            status, body = self.ask("GET", "/api/boards")
        self.assertEqual((status, json.loads(body)), (500, {"ok": False}))
        self.assertEqual(self.api("GET", "boards")[0], 200)

    def test_another_websites_name_is_refused(self):
        port = self.server.server_port
        visit = {**GOOD}
        del visit["id"]
        for host in ["evil.example", f"evil.example:{port}", f"127.0.0.1.evil.example:{port}", f"127.0.0.1:{port + 1}", "", "[bad"]:
            for method, path, body in [("GET", "/api/boards", b""), ("PUT", f"/api/visits/{GOOD['id']}", json.dumps(visit).encode())]:
                status, _ = self.raw(method, path, body, [("Host", host), ("Origin", f"http://{host}"), ("Content-Type", "application/json")])
                self.assertEqual(status, 403, (host, method))
        self.assertEqual(self.board(), [])
        for host in [f"127.0.0.1:{port}", f"localhost:{port}", f"[::1]:{port}", f"192.168.1.20:{port}"]:
            self.assertEqual(self.raw("GET", "/api/boards", headers=[("Host", host)])[0], 200, host)

    def test_a_public_name_works_when_it_is_allowed(self):
        self.assertTrue(serve.host_allowed("Qadimoon.example", 8000, ("qadimoon.example",)))
        self.assertTrue(serve.host_allowed("qadimoon.example:443", 8000, ("qadimoon.example",)))
        self.assertFalse(serve.host_allowed("qadimoon.example", 8000))
        self.assertTrue(serve.host_allowed("127.0.0.1", 80))

    def test_every_answer_has_the_safety_headers_and_no_python_version(self):
        for path in ["/", "/board.html", "/js/app.js", "/api/boards", "/nothing-here"]:
            line = http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=5)
            self.addCleanup(line.close)
            line.request("GET", path)
            answer = line.getresponse()
            answer.read()
            self.assertIn("default-src 'self'", answer.getheader("Content-Security-Policy"), path)
            self.assertIn("frame-ancestors 'self'", answer.getheader("Content-Security-Policy"), path)
            self.assertEqual(answer.getheader("X-Frame-Options"), "SAMEORIGIN", path)
            self.assertEqual(answer.getheader("Referrer-Policy"), "no-referrer", path)
            self.assertEqual(answer.getheader("X-Content-Type-Options"), "nosniff", path)
            self.assertEqual(answer.getheader("Server"), "Qadimoon", path)

    def test_the_only_inline_scripts_allowed_are_our_own_handlers_by_hash(self):
        policy = serve.safety_headers(ROOT, serve.public_files(ROOT))["Content-Security-Policy"]
        script = next(part for part in policy.split("; ") if part.startswith("script-src"))
        self.assertNotIn("'unsafe-inline'", script)
        # index.html's "Something didn't load" fallback, and its Try again button, are allowed by their exact hashes
        page = (ROOT / "index.html").read_text("utf-8")
        for inline in [*re.findall(r"<script>(.*?)</script>", page, re.S), "location.reload()"]:
            digest = base64.b64encode(hashlib.sha256(inline.encode()).digest()).decode()
            self.assertIn(f"'sha256-{digest}'", script)


class AVisitAndItsTrain(Running):
    def test_a_visit_must_fall_between_its_train_in_and_its_train_home(self):
        self.assertEqual(self.send(expected=500, trainIn=1300, trainHome=1400), 400)  # "here at 08:20" from the 21:40, home at 23:20
        self.assertEqual(self.send(expected=1470, trainIn=30), 200)   # the 00:30 train, the same cafe night
        self.assertEqual(self.send(ID2, expected=300, trainIn=135), 200)  # the 02:15 train, then somewhere at 05:00
        self.assertEqual(self.send("e" * 32, date="2026-12-20", expected=480, trainIn=1360, trainHome=600), 200)  # an overnight stay


OWNER = json.loads((ROOT / "tests" / "fixtures" / "owner-says.json").read_text("utf-8"))


class WhatAnOwnerMaySay(unittest.TestCase):
    def test_the_server_agrees_with_the_phone(self):
        for body in OWNER["good"]:
            self.assertIsNotNone(visits.owner_say(body), body)
        for body in OWNER["bad"]:
            self.assertIsNone(visits.owner_say(body), body)
        for typed, shown in OWNER["notes"]:
            self.assertEqual(visits.clean_note(typed), shown, repr(typed))
        for odd in [None, [], "", 5, "open"]:
            self.assertIsNone(visits.owner_say(odd))


class OwnersSayHowTodayIs(Running):
    """Open, busy or closed today, and a short line: from the owner, with the key; read by anyone."""

    def tell(self, body, place="palm-cafe", key=None):
        status, answer = self.api("POST", f"boards/{place}/status", body, **{"X-Board-Key": key or self.keys[place]})
        return answer["say"] if status == 200 else status

    def says(self):
        status, answer = self.api("GET", "says")
        self.assertEqual(status, 200)
        return answer["says"]

    def test_only_the_owner_can_say_it_and_anyone_can_read_it(self):
        self.assertEqual(self.says(), {})
        self.assertEqual(self.tell({"status": "closed"}, key="wrong"), 403)
        self.assertEqual(self.tell({"status": "closed"}, place="no-board", key="x"), 403)
        said = self.tell({"status": "closed", "note": "  Back\ntomorrow \u202e"})
        self.assertEqual(said, {"status": "closed", "note": "Back tomorrow", "at": int(NOON * 1000)})
        status, answer = self.ask("GET", "/api/says")  # no key, no special header
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(answer)["says"], {"palm-cafe": said})
        self.assertEqual(self.api("GET", "boards/palm-cafe", **{"X-Board-Key": self.keys["palm-cafe"]})[1]["say"], said)
        self.assertIsNone(self.api("GET", "boards/other-cafe", **{"X-Board-Key": self.keys["other-cafe"]})[1]["say"])

    def test_a_new_word_replaces_the_old_one(self):
        self.tell({"status": "busy", "note": "Fresh rutab today"})
        self.time += 600
        self.tell({"status": "open"})
        self.assertEqual(self.says(), {"palm-cafe": {"status": "open", "note": "", "at": int((NOON + 600) * 1000)}})

    def test_strange_words_are_refused_and_nothing_changes(self):
        self.tell({"status": "open", "note": "Hello"})
        for body in [*OWNER["bad"], {"status": "open", "note": "half an emoji \ud83d"}]:
            self.assertEqual(self.tell(body), 400, body)
        self.assertEqual(self.says()["palm-cafe"]["note"], "Hello")

    def test_it_is_gone_when_the_cafe_day_ends_at_four(self):
        self.tell({"status": "closed"})
        midnight = datetime(2026, 12, 19, 20, 0, tzinfo=timezone.utc).timestamp()  # 00:00 in the UAE on the 20th
        self.time = midnight + 3 * HOUR + 59 * 60  # 03:59: still the 19th's night
        self.assertIn("palm-cafe", self.says())
        self.time = midnight + 4 * HOUR  # 04:00: a new day
        self.assertEqual(self.says(), {})
        self.assertIsNone(self.api("GET", "boards/palm-cafe", **{"X-Board-Key": self.keys["palm-cafe"]})[1]["say"])
        self.tell({"status": "open"}, place="other-cafe")  # the next word tidies yesterday away
        with closing(sqlite3.connect(self.book.file)) as db:
            self.assertEqual(db.execute("SELECT place FROM says").fetchall(), [("other-cafe",)])

    def test_the_day_is_deleted_at_its_end_even_if_nobody_opens_the_app(self):
        self.tell({"status": "closed"})
        with closing(sqlite3.connect(self.book.file)) as db, db:
            db.execute("INSERT INTO visits (id, place, date, people, expected, firstExpected, trainIn, trainHome) VALUES ('a', 'palm-cafe', '2026-12-19', 3, 960, 960, 930, 1160)")
        rows = lambda table: sqlite3.connect(self.book.file).execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
        four = datetime(2026, 12, 20, 0, 0, tzinfo=timezone.utc).timestamp()  # 04:00 in the UAE
        self.time = four - 60
        self.book.tidy()
        self.assertEqual((rows("visits"), rows("says"), rows("days")), (1, 1, 0))
        self.time = four
        self.book.tidy()
        self.book.tidy()
        self.assertEqual((rows("visits"), rows("says"), rows("days")), (0, 0, 1))
        self.assertEqual(self.book.all_counts()[0]["people"], 3)

    def test_only_places_visitors_can_send_to_are_public(self):
        self.tell({"status": "open"}, place="said-nothing")  # it has a board, but its owner has not agreed in places.json
        self.assertEqual(self.says(), {})

    def test_no_personal_data_and_the_usual_limits(self):
        self.assertEqual(self.tell({"status": "open", "name": "Aisha"}), 400)
        self.assertEqual(self.api("POST", "boards/palm-cafe/status", {"status": "open"},
                                  **{"X-Board-Key": self.keys["palm-cafe"], "Origin": "https://evil.example"})[0], 403)
        self.server.RequestHandlerClass.keywords["patience"].most = 2
        self.assertEqual([self.tell({"status": "open"}) if i < 2 else self.tell({"status": "busy"}) for i in range(3)][2], 429)
        with closing(sqlite3.connect(self.book.file)) as db:
            columns = [row[1] for row in db.execute("PRAGMA table_info(says)")]
        self.assertEqual(columns, ["place", "date", "status", "note", "at"])


class OneCrowdedHall(Running):
    """Everybody at demo day shares one Wi-Fi address, and one of them may be playing with it."""

    def id(self, n):
        return f"{n:032x}"

    def test_sixty_people_can_choose_the_same_cafe_and_train_and_need_a_ride(self):
        self.assertEqual({self.send(self.id(n)) for n in range(60)}, {200})
        ride = {"date": "2026-12-19", "station": "liwa", "train": 930, "people": 2}
        self.assertEqual({self.api("PUT", f"rides/{self.id(n)}", ride)[0] for n in range(60)}, {200})

    def test_one_address_cannot_fill_a_train_or_a_day(self):
        got = [self.send(self.id(n)) for n in range(100)]
        self.assertEqual((got.count(200), got[-1]), (serve.FROM_ONE_ADDRESS, 429))
        self.assertLess(serve.FROM_ONE_ADDRESS, visits.MOST_A_TRAIN)
        self.assertEqual(self.send(self.id(0), people=5), 200)  # "running late" still works
        self.assertEqual(self.send(self.id(200), place="other-cafe"), 200)

    def test_behind_a_proxy_the_address_is_the_one_the_proxy_saw(self):
        self.server.RequestHandlerClass.keywords["behind_proxy"] = True
        visit = {k: v for k, v in GOOD.items() if k != "id"}
        def fill(start, **headers):
            return [self.api("PUT", f"visits/{self.id(start + n)}", visit, **headers)[0] for n in range(75)].count(200)
        with mock.patch.object(visits, "MOST_A_TRAIN", 1000):
            self.assertEqual(fill(0, **{"X-Real-Ip": "20.1.1.1"}), serve.FROM_ONE_ADDRESS)
            self.assertEqual(self.api("PUT", f"visits/{self.id(900)}", visit, **{"X-Real-Ip": "8.8.8.8"})[0], 200)
            self.assertEqual(fill(100, **{"X-Real-Ip": "10.0.0.2"}), 75)  # the proxy's own network says nothing about who

    def test_one_phone_cannot_use_up_everybodys_taps(self):
        self.server.RequestHandlerClass.keywords["patience"].most = 30
        self.assertEqual(self.send(), 200)
        again = [self.send(people=1 + n % 3) for n in range(40)]
        self.assertIn(429, again)
        for n in range(40):
            self.api("DELETE", f"visits/{self.id(500 + n)}")  # nothing there to cancel
        self.assertEqual(self.send(ID2), 200)
        said = self.api("POST", "boards/palm-cafe/status", {"status": "busy"}, **{"X-Board-Key": self.keys["palm-cafe"]})
        self.assertEqual(said[0], 200)  # and the cafe can always speak

    def test_a_flood_of_calendar_files_does_not_stop_the_next_phone(self):
        text = "BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n"
        with mock.patch.object(serve, "CALENDARS", serve.Calendars()):
            for _ in range(serve.Calendars.MOST):
                serve.CALENDARS.hold({"text": text})
            status, answer = self.api("POST", "calendar", {"text": text})
            self.assertEqual(status, 200)
            self.assertEqual(self.ask("GET", f"/api/calendar/{answer['id']}.ics")[0], 200)
            self.assertEqual(len(serve.CALENDARS.files), serve.Calendars.MOST)

    def test_sixty_people_can_try_adding_a_business_or_a_gathering(self):
        self.assertEqual({self.api("POST", "listings", SHOP)[0] for _ in range(60)}, {200})
        event = {"title": "Farm morning", "kind": "farm", "place": "The gate", "date": "2026-12-26", "begin": 600, "station": "liwa",
                 "seats": 0, "note": "", "wants": [], "open": False}
        self.assertEqual({self.api("POST", "gatherings", event)[0] for _ in range(60)}, {200})
        self.assertEqual([self.api("POST", "listings", SHOP)[0] for _ in range(20)][-1], 429)  # and somebody elsewhere still can
        self.assertLess(serve.FROM_ONE_ADDRESS, listings.LISTINGS_A_DAY)

    def test_one_person_cannot_put_a_warning_on_a_business(self):
        id = self.api("POST", "listings", SHOP)[1]["id"]
        serve.listings_of(self.book).set_shown(id, True)
        self.assertEqual([self.api("POST", f"listings/{id}/report", {})[0] for _ in range(5)], [200] * 5)
        self.assertIs(self.api("GET", "listings")[1]["listings"][0]["checkFirst"], False)
        self.assertEqual([w["reports"] for w in serve.listings_of(self.book).waiting()], [1])  # we still hear of it

    def test_photos_never_fill_the_disk(self):
        made = self.api("POST", "listings", SHOP)[1]
        with mock.patch.object(listings.shutil, "disk_usage", return_value=mock.Mock(free=listings.DISK_KEPT_FREE - 1)):
            status, _ = self.ask("POST", f"/api/listings/{made['id']}/photos", JPEG, {"Content-Type": "image/jpeg", "X-Listing-Key": made["key"]})
        self.assertEqual(status, 507)
        self.assertEqual(list((self.book.file.parent / "photos").iterdir()), [])

    def test_a_demo_started_again_and_again_does_not_grow(self):
        rooms = visits.Rooms(lambda: self.time)
        trip = {"place": GOOD["place"], "date": GOOD["date"], "train": GOOD["trainIn"]}
        with mock.patch.object(visits, "ROOM_OFF", 10, create=True):
            rooms.open("a" * 8, "k", trip)
            for n in range(50):
                rooms.send("a" * 8, {**GOOD, "id": self.id(n), "demo": True})
                rooms.step("a" * 8, "k", {"step": "boarding"})
        self.assertEqual(len(rooms.rooms["a" * 8]["off"]), 10)
        with self.assertRaises(visits.Problem) as late:
            rooms.follow("a" * 8, self.id(49))  # the last ones still hear that it began again
        self.assertEqual(late.exception.status, 410)

    def test_made_up_taps_in_many_demos_stay_few(self):
        rooms = visits.Rooms(lambda: self.time)
        trip = {"place": GOOD["place"], "date": GOOD["date"], "train": GOOD["trainIn"]}
        with mock.patch.object(visits, "ROOMS_NEW", 20, create=True):
            for name in ("aaaaaaaa", "bbbbbbbb"):
                rooms.open(name, "k", trip)
            rooms.send("bbbbbbbb", {**GOOD, "id": ID2, "demo": True})
            for n in range(100):
                rooms.send("aaaaaaaa", {**GOOD, "id": self.id(n), "demo": True})
        self.assertEqual(sum(len(r["new"]) for r in rooms.rooms.values()), 20)
        self.assertIn(ID2, rooms.rooms["bbbbbbbb"]["new"])  # another screen's phone keeps its place

    def test_the_first_phones_after_a_restart_share_one_of_everything(self):
        def slow(clock, real=visits.Rooms):
            threading.Event().wait(0.05)
            return real(clock)
        got = []
        with mock.patch.object(serve, "Rooms", slow):
            first = [threading.Thread(target=lambda: got.append(serve.rooms_of(self.book))) for _ in range(8)]
            for t in first: t.start()
            for t in first: t.join()
        self.assertEqual(len({id(r) for r in got}), 1)

    def test_made_up_groups_can_be_taken_off_a_board(self):
        for n in range(4):
            self.send(self.id(n))
        numbers = [v["key"] for v in self.board()]
        out = io.StringIO()
        def run(*args):
            with mock.patch.object(sys, "argv", ["serve.py", *args, "--db", str(self.book.file)]), \
                    mock.patch.object(serve, "Book", lambda *a: self.book), redirect_stdout(out):
                serve.main()
        run("--visits", "palm-cafe")
        self.assertIn("2026-12-19", out.getvalue())
        self.assertNotIn(self.id(1), out.getvalue())
        run("--remove-visits", "palm-cafe", f"{numbers[1]}-{numbers[2]}")
        self.assertEqual([v["key"] for v in self.board()], [numbers[0], numbers[3]])


class SlowAndBrokenLines(Running):
    def line(self, *words):
        line = socket.create_connection(("127.0.0.1", self.server.server_port), timeout=5)
        self.addCleanup(line.close)
        for word in words:
            line.sendall(word)
        return line

    def closed(self, line, seconds):
        line.settimeout(seconds)
        try:
            return line.recv(10) == b""
        except TimeoutError:
            return False
        except ConnectionError:
            return True

    def test_a_request_that_drips_in_is_not_waited_for_for_ever(self):
        with mock.patch.object(serve, "READ_MOST", 0.6, create=True):
            line = self.line(b"GET / HTTP/1.0\r\n")
            for _ in range(10):  # always saying something, never finishing
                threading.Event().wait(0.1)
                try:
                    line.sendall(b"X-A: b\r\n")
                except OSError:
                    break
            self.assertTrue(self.closed(line, 1))

    def test_the_longest_silent_line_makes_way(self):
        with mock.patch.object(serve, "LINES_MOST", 5, create=True), mock.patch.object(serve, "LINE_YOUNG", 0.2, create=True):
            lines = [self.line(b"GET / HTTP/1.0\r\n") for _ in range(5)]
            threading.Event().wait(0.4)
            self.assertEqual(self.ask("GET", "/index.html")[0], 200)
            self.assertTrue(self.closed(lines[0], 1))
            self.assertFalse(self.closed(lines[4], 0.2))

    def test_nothing_in_the_log_says_who_asked(self):
        said = io.StringIO()
        with redirect_stderr(said):
            self.assertIn(b" 400 ", self.line(b"HEAD http://[ HTTP/1.0\r\n\r\n").recv(200))
            line = self.line(b"GET / HT")
            line.setsockopt(socket.SOL_SOCKET, socket.SO_LINGER, b"\x01\0\0\0\0\0\0\0")
            line.close()  # hung up in the middle
            with mock.patch.object(serve.Handler, "send_head", side_effect=KeyError("secret")):
                self.closed(self.line(b"GET / HTTP/1.0\r\n\r\n"), 1)
            threading.Event().wait(0.2)
        self.assertNotIn("127.0.0.1", said.getvalue())
        self.assertNotIn("secret", said.getvalue())
        self.assertIn("KeyError", said.getvalue())

    def test_nobody_can_write_colours_or_new_lines_in_the_log(self):
        out = io.StringIO()
        handler = serve.Handler.__new__(serve.Handler)
        handler.path = "/x"
        with redirect_stdout(out):
            LOG_MESSAGE(handler, '"%s"', "GET /\x1b[31m\x9b\r HTTP/1.0")
        self.assertRegex(out.getvalue(), r"\A[ -~]+\n\Z")

    def test_a_busy_file_is_a_plain_no_for_previews_and_photos(self):
        with redirect_stderr(io.StringIO()), mock.patch.object(self.book, "open", side_effect=sqlite3.OperationalError("locked")), \
                mock.patch.object(serve, "listings_of", side_effect=sqlite3.OperationalError("locked")):
            self.assertEqual(self.ask("GET", "/l/" + "a" * 16)[0], 503)
            self.assertEqual(self.ask("GET", "/api/photos/" + "a" * 24 + ".jpg")[0], 503)

    def test_an_early_no_is_heard_before_the_line_closes(self):
        self.server.RequestHandlerClass.keywords["patience"].most = 0
        line = self.line(b"PUT /api/visits/" + ID2.encode() + b" HTTP/1.0\r\nHost: 127.0.0.1:%d\r\nContent-Length: 200\r\n\r\n" % self.server.server_port)
        threading.Event().wait(0.2)
        line.sendall(b"x" * 100)
        threading.Event().wait(0.2)
        line.sendall(b"x" * 100)
        self.assertIn(b" 429 ", line.recv(200))

    @unittest.skipIf(sys.platform == "win32", "Windows has no such limit")
    def test_more_open_lines_than_the_system_first_allows(self):
        import subprocess
        with tempfile.TemporaryDirectory() as spare:
            with socket.create_server(("127.0.0.1", 0)) as free:
                port = free.getsockname()[1]
            run = subprocess.Popen(["sh", "-c", 'ulimit -Sn 40; exec "$@"', "sh", sys.executable, "-u", str(ROOT / "serve.py"), str(port), "--db", f"{spare}/v.db"],
                                   stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
            self.addCleanup(run.stdout.close)
            self.addCleanup(run.wait)
            self.addCleanup(run.kill)
            run.stdout.readline()
            for _ in range(60):
                self.addCleanup(socket.create_connection(("127.0.0.1", port), timeout=5).close)
            with socket.create_connection(("127.0.0.1", port), timeout=2) as line:
                line.sendall(b"GET /index.html HTTP/1.0\r\n\r\n")
                self.assertIn(b" 200 ", line.recv(200))

    def test_a_restart_lets_the_last_answer_finish(self):
        import signal, subprocess
        with tempfile.TemporaryDirectory() as spare:
            with socket.create_server(("127.0.0.1", 0)) as free:
                port = free.getsockname()[1]
            run = subprocess.Popen([sys.executable, "-u", str(ROOT / "serve.py"), str(port), "--db", f"{spare}/v.db"], stdout=subprocess.PIPE)
            self.addCleanup(run.stdout.close)
            self.addCleanup(run.kill)
            run.stdout.readline()
            line = socket.create_connection(("127.0.0.1", port), timeout=5)
            self.addCleanup(line.close)
            line.sendall(b"GET /api/boards HTTP/1.0\r\nHost: localhost:%d\r\n" % port)
            threading.Event().wait(0.3)
            run.send_signal(signal.SIGTERM)
            threading.Event().wait(0.3)
            line.sendall(b"\r\n")
            self.assertIn(b" 200 ", line.recv(200))
            self.assertEqual(run.wait(5), 0)


class StrangeWords(Running):
    def test_an_answer_needs_a_real_day(self):
        for day in ["9999-99-99", "2026-02-30", "٢٠٢٦-12-19", "1999-01-01", "2031-01-01"]:
            self.assertEqual(self.api("POST", "feedback", {"helped": True, "date": day, "station": "liwa"})[0], 400, day)

    def test_words_never_become_a_formula_in_the_spreadsheet(self):
        for words in ["=HYPERLINK(1)", "+1", "-1", "@a", "good"]:
            self.api("POST", "feedback", {"helped": True, "date": "2026-12-19", "station": "liwa", "words": words})
        out = io.StringIO()
        with mock.patch.object(sys, "argv", ["serve.py", "--feedback", "--db", str(self.book.file)]), redirect_stdout(out):
            serve.main()
        self.assertEqual([row.split(",")[-1] for row in out.getvalue().split()[1:]], ["'=HYPERLINK(1)", "'+1", "'-1", "'@a", "good"])

    def test_the_browser_is_told_what_the_site_never_uses(self):
        line = http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=5)
        self.addCleanup(line.close)
        for page, where in [("/", "()"), ("/food.html", "()"), ("/mine.html?lang=en", "(self)")]:  # only an owner may pin their business
            line.request("GET", page)
            answer = line.getresponse()
            answer.read()
            self.assertEqual(answer.getheader("Permissions-Policy"), f"geolocation={where}, camera=(), microphone=(), payment=(), usb=()", page)
        self.assertNotIn("Strict-Transport-Security", serve.safety_headers(ROOT, set()))
        self.assertIn("Strict-Transport-Security", serve.safety_headers(ROOT, set(), https=True))


class RidesFromAnywhere(Running):
    A, B = "a" * 32, "b" * 32
    ASK = {"from": "liwa-station", "to": "tal-moreeb", "at": 970, "date": "2026-12-19", "people": 5}
    TRAIN = {"date": "2026-12-19", "station": "liwa", "train": 930, "people": 3}

    def need(self, id=None, **change):
        return self.api("PUT", f"rides/{id or self.A}", {**self.ASK, **change})

    def rides(self):
        answer = self.api("GET", "rides")[1]
        return answer["rides"], answer["trips"]

    def test_groups_add_up_by_the_half_hour_both_ways(self):
        self.assertEqual(self.need(), (200, {"ok": True, "ride": {**self.ASK, "at": 960}}))
        self.need(self.B, at=950, people=4)
        self.need("c" * 32, **{"from": "tal-moreeb", "to": "liwa-station", "at": 1439, "people": 1})
        self.assertEqual(self.rides(), ([], [
            {"date": "2026-12-19", "at": 960, "from": "liwa-station", "to": "tal-moreeb", "people": 9, "cars": 3, "groups": 2},
            {"date": "2026-12-19", "at": 1410, "from": "tal-moreeb", "to": "liwa-station", "people": 1, "cars": 1, "groups": 1}]))
        self.assertEqual(self.api("GET", "numbers")[1]["ridePeople"], 10)

    def test_the_old_shape_still_works_and_one_number_is_one_ask(self):
        self.assertEqual(self.api("PUT", f"rides/{self.A}", self.TRAIN), (200, {"ok": True}))
        old = [{"date": "2026-12-19", "station": "liwa", "train": 930, "people": 3, "cars": 1}]
        self.assertEqual(self.rides(), (old, []))
        self.need()
        self.assertEqual([len(part) for part in self.rides()], [0, 1])
        self.api("PUT", f"rides/{self.A}", self.TRAIN)
        self.assertEqual(self.rides(), (old, []))
        self.need(self.B)
        self.assertEqual(self.api("DELETE", f"rides/{self.B}")[0], 200)
        self.assertEqual(self.rides(), (old, []))

    def test_anything_else_is_refused(self):
        for change in [{"from": "my house"}, {"to": "liwa-station"}, {"to": None}, {"to": ["tal-moreeb"]}, {"at": 1440}, {"at": -1}, {"at": True}, {"at": "16:00"},
                       {"people": 0}, {"people": 13}, {"date": "2026-12-18"}, {"date": "2026-02-30"}, {"date": "2027-01-20"}, {"date": 5}, {"phone": "0501234567"}]:
            with self.subTest(change=change):
                self.assertEqual(self.need(**change)[0], 400)
        self.assertEqual(self.rides(), ([], []))

    def test_the_caps_and_the_end_of_the_day(self):
        with mock.patch.object(visits, "ASKS_A_TRAIN", 1):
            self.assertEqual([self.need()[0], self.need(self.B)[0], self.need(people=2)[0], self.need(self.B, at=1000)[0]], [200, 429, 200, 200])
        with mock.patch.object(visits, "TRIPS_MOST", 2):
            self.assertEqual([self.need("c" * 32, at=600)[0], self.need(people=1)[0]], [429, 200])
        there = [self.need(f"{n:032x}", at=30 * (n % 40), date="2026-12-20")[0] for n in range(75)]
        self.assertEqual((there.count(200), there[-1]), (serve.FROM_ONE_ADDRESS - 2, 429))
        self.assertEqual(self.need("d" * 32, **{"from": "tal-moreeb", "to": "liwa-station"})[0], 200)  # the way back has its own room
        self.time = NOON + 3 * 86400
        self.assertEqual(self.rides(), ([], []))

    def test_a_server_from_before_shares_the_file_during_a_deploy(self):
        self.need()
        self.need(self.B)
        with closing(sqlite3.connect(self.book.file)) as db, db:  # word for word what the older server runs
            db.execute("DELETE FROM rideAsks WHERE id = ?", (self.B,))
            db.execute("""INSERT INTO rideAsks (id, date, station, train, people) VALUES (:id, :date, :station, :train, :people)
                          ON CONFLICT (id) DO UPDATE SET date = :date, station = :station, train = :train, people = :people""", {**self.TRAIN, "id": self.A})
        self.assertEqual(self.rides(), ([{**self.TRAIN, "cars": 1}], []))

    def test_the_list_has_public_places_with_sources_and_drives(self):
        listed = json.loads((ROOT / "data" / "pickups.json").read_text("utf-8"))["places"]
        sources, drives = (ROOT / "docs" / "sources.md").read_text("utf-8"), (ROOT / "data" / "drive-times.json").read_text("utf-8")
        for place in listed:
            self.assertTrue(place["name"]["en"] and place["name"]["ar"])
            self.assertTrue(all(f"| `{s}` |" in sources for s in place["sourceIds"]), place["id"])
            self.assertTrue(place["drive"] is None or re.search(rf'["|]{place["drive"]}["|]', drives), place["id"])
        self.assertEqual(self.ask("GET", "/data/pickups.json")[0], 200)


class GoodToKnow(Running):
    def test_facts_are_optional_fixed_words(self):
        id, key = (made := self.api("POST", "listings", SHOP)[1])["id"], {"X-Listing-Key": made["key"]}
        facts = lambda: self.api("GET", f"listings/{id}", **key)[1]["listing"]["facts"]
        self.assertEqual(facts(), [])
        self.assertEqual(self.api("PUT", f"listings/{id}", {**SHOP, "facts": ["lang-ar", "no-steps"]}, **key)[0], 200)
        self.assertEqual(facts(), ["no-steps", "lang-ar"])
        self.api("PUT", f"listings/{id}", SHOP, **key)  # an older page does not know about them: they stay
        self.assertEqual(facts(), ["no-steps", "lang-ar"])
        serve.listings_of(self.book).set_shown(id, True)
        self.assertEqual(self.api("GET", "listings")[1]["listings"][0]["facts"], ["no-steps", "lang-ar"])
        self.api("PUT", f"listings/{id}", {**SHOP, "facts": []}, **key)
        self.assertEqual(facts(), [])
        for bad in ["toilet", ["pool"], ["toilet", "toilet"], [["toilet"]], [1], {"toilet": True}]:
            self.assertEqual(self.api("POST", "listings", {**SHOP, "facts": bad})[0], 400, bad)
        self.assertEqual(self.api("POST", "listings", {**SHOP, "facts": list(listings.FACTS)})[0], 200)

    def test_an_owner_can_ask_for_the_screen_and_only_we_see_it(self):
        made = self.api("POST", "listings", {**SHOP, "screen": True})[1]
        id, key = made["id"], {"X-Listing-Key": made["key"]}
        them = serve.listings_of(self.book)
        self.assertTrue([w for w in them.waiting() if w["id"] == id][0]["screen"])
        self.api("PUT", f"listings/{id}", SHOP, **key)  # an older page does not know about it: it stays
        self.assertIs(self.api("GET", f"listings/{id}", **key)[1]["listing"]["screen"], True)
        them.set_shown(id, True)
        self.assertNotIn("screen", self.api("GET", "listings")[1]["listings"][0])
        self.api("PUT", f"listings/{id}", {**SHOP, "screen": False}, **key)
        self.assertIs(self.api("GET", f"listings/{id}", **key)[1]["listing"]["screen"], False)
        for bad in [1, "yes", None, []]:
            self.assertEqual(self.api("POST", "listings", {**SHOP, "screen": bad})[0], 400, bad)

    def test_a_listing_from_an_older_server_opens(self):
        them = serve.listings_of(self.book)
        with closing(self.book.open()) as db, db:
            db.execute("""INSERT INTO listings (id, key, shown, made, changed, name, kind, about, lat, lon, station, cover, menu, phone, whatsapp)
                          VALUES ('aaaaaaaaaaaaaaaa', 'k', 1, 1, 1, 'Old', 'shop', 'x', 23.1, 53.7, 'liwa', NULL, '[]', NULL, NULL)""")
        self.assertEqual(them.shown()[0]["facts"], [])


class FirstLook(Running):
    EVENT = {"title": "Farm morning", "kind": "farm", "place": "The farm gate", "date": "2026-12-26", "begin": 600, "station": "liwa",
             "seats": 0, "note": "Bring a hat.", "wants": [], "open": True}

    def codes(self, **change):
        id = self.api("POST", "listings", {**SHOP, **change})[1]["id"]
        [one] = [w for w in serve.listings_of(self.book).waiting() if w["id"] == id]
        with closing(self.book.open()) as db, db:
            db.execute("DELETE FROM listings WHERE id = ?", (id,))
        return [r["code"] for r in one["reasons"]]

    def test_a_good_listing_has_no_reasons(self):
        self.assertEqual(self.codes(), [])
        self.assertEqual(self.codes(name="مطبخ أم سعيد", about="لقيمات وكرك طــــــازج"), [])

    def test_what_is_worth_a_look(self):
        for change, code in [({"name": "Test"}, "vague-name"), ({"name": "مطعم"}, "vague-name"), ({"name": "7 !"}, "vague-name"), ({"about": "", "menu": []}, "nothing-offered"),
                             ({"about": "aaaaaaaa"}, "gibberish"), ({"name": "sdfghjkl"}, "gibberish"), ({"phone": "", "whatsapp": ""}, "no-contact"),
                             ({"about": "see www.shop.com"}, "link"), ({"about": "call 050 123 4567"}, "number"), ({"about": "The official police shop"}, "official"),
                             ({"about": "Crypto and dates"}, "money"), ({"lat": 24.4, "lon": 51.6}, "far"), ({"station": "nowhere"}, "no-station"),
                             ({"menu": [{"name": "Tea", "price": 5000}]}, "dear")]:
            with self.subTest(change=change):
                self.assertEqual(self.codes(**change), [code])
        self.api("POST", "listings", SHOP)
        self.assertEqual(self.codes(name="umm saeed  KITCHEN!"), ["same-again", "same-phone"])

    def test_an_empty_one_stays_hidden_until_a_person_insists_and_nothing_shows_itself(self):
        good, empty = (self.api("POST", "listings", {**SHOP, **more})[1]["id"] for more in ({}, {"name": "Test", "about": "", "menu": []}))
        them = serve.listings_of(self.book)
        self.assertEqual([r["holds"] for r in them.waiting()[1]["reasons"]][:2], [True, True])
        self.assertEqual(them.shown(), [])  # not even the good one
        def run(*args):
            out = io.StringIO()
            with mock.patch.object(sys, "argv", ["serve.py", *args, "--db", str(self.book.file)]), redirect_stdout(out):
                serve.main()
            return out.getvalue()
        self.assertIn("HOLD  vague-name", run("--listings"))
        with self.assertRaises(SystemExit):
            run("--show", empty)
        self.assertEqual(them.shown(), [])
        run("--show", good)
        run("--show", empty, "--anyway")
        self.assertEqual(len(them.shown()), 2)

    def test_a_public_gathering_is_looked_at_too(self):
        them = serve.gatherings_of(self.book)
        def add(**change):
            return self.api("POST", "gatherings", {**self.EVENT, **change})[1]["id"]
        fine, vague, home, link_only = add(), add(title="Event", place="TBD"), add(title="Iftar", place="My villa", note=""), add(title="Test", open=False)
        found = {g["id"]: [r["code"] for r in g["reasons"]] for g in them.waiting()}
        self.assertEqual(found, {fine: [], vague: ["vague-name", "vague-place"], home: ["home", "no-note"], link_only: []})
        self.assertEqual(them.shown(), [])
        for id, anyway, ok in [(vague, False, False), (link_only, True, False), (fine, False, True), (home, False, True), (vague, True, True)]:
            try:
                them.set_shown(id, anyway)
                self.assertTrue(ok, id)
            except visits.Problem as problem:
                self.assertFalse(ok, problem.status)
        self.assertEqual(len(them.shown()), 3)
        self.assertNotIn("reasons", str(self.api("GET", "gatherings")))  # for us, not for visitors


if __name__ == "__main__":
    unittest.main()


class DidThisPlanHelp(Running):
    """A visitor's yes or no after a trip, with a few words: no name, no id, and no phone numbers kept."""

    def test_an_answer_is_kept_and_printed(self):
        status, answer = self.api("POST", "feedback", {"helped": True, "words": "  Very  useful, call 050 123 4567 ", "date": "2026-12-19", "station": "liwa"})
        self.assertEqual((status, answer), (200, {"ok": True}))
        self.assertEqual(self.book.all_feedback(), [{"date": "2026-12-19", "station": "liwa", "helped": 1, "words": "Very useful, call …"}])
        out = io.StringIO()
        with mock.patch.object(sys, "argv", ["serve.py", "--feedback", "--db", str(self.book.file)]), redirect_stdout(out):
            serve.main()
        self.assertEqual(out.getvalue().splitlines(), ["date,station,helped,words", "2026-12-19,liwa,yes,\"Very useful, call …\""])

    def test_no_words_is_fine(self):
        self.assertEqual(self.api("POST", "feedback", {"helped": False, "date": "2026-12-19", "station": "liwa"})[0], 200)
        self.assertEqual(self.book.all_feedback()[0]["words"], "")
        for n, status in [(81, 200), (200, 200), (201, 400)]:  # as long as the box on the page allows
            self.assertEqual(self.api("POST", "feedback", {"helped": True, "words": "a" * n, "date": "2026-12-19", "station": "liwa"})[0], status, n)

    def test_anything_else_is_refused(self):
        bad = [
            {"helped": "yes", "date": "2026-12-19", "station": "liwa"},
            {"helped": True, "date": "19/12/2026", "station": "liwa"},
            {"helped": True, "date": "2026-12-19", "station": "Liwa Station"},
            {"helped": True, "date": "2026-12-19", "station": "liwa", "name": "Sara"},
            {"helped": True, "date": "2026-12-19", "station": "liwa", "words": "x" * 201},
            {"helped": True, "station": "liwa"},
        ]
        for body in bad:
            with self.subTest(body=body):
                self.assertEqual(self.api("POST", "feedback", body)[0], 400)
        self.assertEqual(self.book.all_feedback(), [])


JPEG = b"\xff\xd8\xff\xe0" + b"\x00" * 200 + b"\xff\xd9"
SHOP = {"name": "Umm Saeed Kitchen", "kind": "stall", "about": "Fresh luqaimat and karak", "lat": 23.14, "lon": 53.79,
        "station": "liwa", "phone": "050 123 4567", "whatsapp": "+971 50 123 4567",
        "menu": [{"name": "Luqaimat", "price": 10}, {"name": "Karak", "price": 2}]}


class LocalBusinesses(Running):
    """An owner lists a business with no account; it waits to be looked at; visitors see it and are counted, never followed."""

    def add(self, body=SHOP):
        status, answer = self.api("POST", "listings", body)
        self.assertEqual(status, 200)
        return answer["id"], answer["key"]

    def photo(self, id, key, data=JPEG):
        status, answer = self.ask("POST", f"/api/listings/{id}/photos", data, {"Content-Type": "image/jpeg", "X-Listing-Key": key})
        return status, json.loads(answer)

    def test_a_listing_waits_then_is_shown_with_its_menu_numbers_and_photos(self):
        id, key = self.add()
        self.assertEqual(self.api("GET", "listings")[1]["listings"], [])  # nothing unchecked is shown
        status, answer = self.photo(id, key)
        self.assertEqual(status, 200)
        cover = answer["photo"]
        self.assertEqual(self.api("PUT", f"listings/{id}", {**SHOP, "cover": cover}, **{"X-Listing-Key": key})[0], 200)
        serve.listings_of(self.book).set_shown(id, True)
        [shown] = self.api("GET", "listings")[1]["listings"]
        self.assertEqual((shown["name"], shown["phone"], shown["whatsapp"], shown["cover"]), ("Umm Saeed Kitchen", "+971501234567", "+971501234567", cover))
        self.assertEqual(shown["menu"], [{"name": "Luqaimat", "nameAr": None, "price": 10, "photo": None}, {"name": "Karak", "nameAr": None, "price": 2, "photo": None}])
        self.assertEqual(shown["today"], {"status": None, "soldOut": []})
        self.assertNotIn("key", shown)
        status, data = self.ask("GET", f"/api/photos/{cover}")
        self.assertEqual((status, data), (200, JPEG))

    def test_a_change_waits_to_be_looked_at_again(self):
        id, key = self.add()
        serve.listings_of(self.book).set_shown(id, True)
        self.api("PUT", f"listings/{id}", {**SHOP, "about": "Now with tea"}, **{"X-Listing-Key": key})
        self.assertEqual(self.api("GET", "listings")[1]["listings"], [])

    def test_only_the_key_edits_and_counts_are_totals_for_the_owner(self):
        id, key = self.add()
        self.assertEqual(self.api("PUT", f"listings/{id}", SHOP, **{"X-Listing-Key": "wrong"})[0], 403)
        self.assertEqual(self.api("GET", f"listings/{id}", **{"X-Listing-Key": "wrong"})[0], 403)
        self.assertEqual(self.api("POST", f"listings/{id}/seen", {"what": "view"})[0], 404)  # not shown yet: not counted
        serve.listings_of(self.book).set_shown(id, True)
        for what in ["view", "view", "menu", "directions", "share"]:
            self.assertEqual(self.api("POST", f"listings/{id}/seen", {"what": what})[0], 200)
        self.assertEqual(self.api("POST", f"listings/{id}/seen", {"what": "who"})[0], 400)
        own = self.api("GET", f"listings/{id}", **{"X-Listing-Key": key})[1]
        self.assertTrue(own["shown"])
        self.assertEqual(own["counts"]["view"], {"today": 2, "days14": 2})
        self.assertEqual(own["counts"]["directions"], {"today": 1, "days14": 1})
        self.time += 20 * 24 * HOUR  # three weeks later: only the last 14 days count
        self.assertEqual(self.api("GET", f"listings/{id}", **{"X-Listing-Key": key})[1]["counts"]["view"], {"today": 0, "days14": 0})

    def test_bad_listings_and_photos_are_refused(self):
        bad = [
            {**SHOP, "name": ""}, {**SHOP, "kind": "casino"}, {**SHOP, "lat": 25.2, "lon": 55.3},  # Dubai is not Al Dhafra
            {**SHOP, "phone": "12345"}, {**SHOP, "owner": "Sara"}, {**SHOP, "menu": [{"name": "x", "price": -1}]},
            {**SHOP, "menu": [{"name": "x"}] * 21}, {**SHOP, "cover": "aaaaaaaaaaaaaaaaaaaaaaaa.jpg"},
        ]
        for body in bad:
            with self.subTest(body=body):
                self.assertEqual(self.api("POST", "listings", body)[0], 400)
        id, key = self.add()
        self.assertEqual(self.photo(id, key, b"GIF89a" + b"\x00" * 200)[0], 400)
        self.assertEqual(self.photo(id, "wrong")[0], 403)
        self.assertEqual(self.photo(id, key, b"\xff\xd8\xff" + b"\x00" * 400_000 + b"\xff\xd9")[0], 413)
        # another listing's photo cannot be borrowed
        other, other_key = self.add()
        name = self.photo(other, other_key)[1]["photo"]
        self.assertEqual(self.api("PUT", f"listings/{id}", {**SHOP, "cover": name}, **{"X-Listing-Key": key})[0], 400)

    def test_a_calendar_file_waits_five_minutes_for_an_iphone(self):
        now = [100.0]
        with mock.patch.object(serve, "CALENDARS", serve.Calendars(clock=lambda: now[0])):
            text = "BEGIN:VCALENDAR\r\nSUMMARY:مقهى\r\nEND:VCALENDAR\r\n"
            send = lambda body, headers={}: self.ask("POST", "/api/calendar", json.dumps(body), {"Content-Type": "application/json", **headers})
            status, answer = send({"text": text})
            self.assertEqual(status, 200)
            line = http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=5)
            self.addCleanup(line.close)
            path = f"/api/calendar/{json.loads(answer)['id']}.ics"
            line.request("GET", path)
            got = line.getresponse()
            self.assertEqual((got.status, got.read().decode()), (200, text))
            self.assertEqual(got.headers.get_content_type(), "text/calendar")
            self.assertEqual(got.headers["Cache-Control"], "no-store")
            now[0] += 301
            self.assertEqual(self.ask("GET", path)[0], 404)
            for bad in ["<script>", 5, None, "BEGIN:VCALENDAR\r\n", text + "x"]:
                self.assertEqual(send({"text": bad})[0], 400)
            self.assertEqual(send({"text": text}, {"Origin": "https://elsewhere.example"})[0], 403)

    def test_the_owner_can_delete_it_and_its_photos_go_too(self):
        id, key = self.add()
        name = self.photo(id, key)[1]["photo"]
        self.assertEqual(self.api("DELETE", f"listings/{id}", **{"X-Listing-Key": key})[0], 200)
        self.assertEqual(self.ask("GET", f"/api/photos/{name}")[0], 404)
        self.assertEqual(self.api("GET", f"listings/{id}", **{"X-Listing-Key": key})[0], 404)

    def test_today_shows_at_once_and_ends_with_the_day(self):
        id, key = self.add()
        serve.listings_of(self.book).set_shown(id, True)
        own = {"X-Listing-Key": key}
        self.assertEqual(self.api("PUT", f"listings/{id}/today", {"status": "busy", "soldOut": [1]}, **own)[0], 200)
        [shown] = self.api("GET", "listings")[1]["listings"]  # no check needed: still shown
        self.assertEqual(shown["today"], {"status": "busy", "soldOut": [1]})
        for bad in [{"status": "party"}, {"soldOut": [5]}, {"soldOut": ["1"]}, {"who": 1}]:
            self.assertEqual(self.api("PUT", f"listings/{id}/today", bad, **own)[0], 400)
        self.assertEqual(self.api("PUT", f"listings/{id}/today", {"status": "open"}, **{"X-Listing-Key": "wrong"})[0], 403)
        self.time += 24 * HOUR
        self.assertEqual(self.api("GET", "listings")[1]["listings"][0]["today"], {"status": None, "soldOut": []})

    def test_food_left_today_shows_until_its_time_and_the_owner_can_change_it(self):
        id, key = self.add()
        own, path = {"X-Listing-Key": key}, f"listings/{id}/left"
        self.time = datetime(2026, 12, 19, 18, 0, tzinfo=listings.UAE).timestamp()
        food = {"what": " Chicken\n machboos ", "n": 5, "price": 12.5, "until": "21:00"}
        said = {"date": "2026-12-19", "what": "Chicken machboos", "n": 5, "price": 12.5, "until": "21:00"}
        status, answer = self.api("PUT", path, food, **own)
        self.assertEqual((status, answer["left"]), (200, said))
        self.assertEqual(self.api("GET", "listings")[1]["listings"], [])  # nobody has looked at the listing yet
        serve.listings_of(self.book).set_shown(id, True)
        left = lambda: self.api("GET", "listings")[1]["listings"][0]["left"]
        self.assertEqual(left(), said)
        self.assertEqual(self.api("PUT", path, {**food, "n": 4, "price": 0}, **own)[0], 200)  # one gone, and now free
        self.assertEqual((left()["n"], left()["price"]), (4, 0))
        self.assertEqual(self.api("DELETE", path, **own)[0], 200)
        self.assertIsNone(left())
        self.api("PUT", path, food, **own)
        self.time += 3 * HOUR - 1
        self.assertEqual(left(), said)
        self.time += 1  # 21:00
        self.assertIsNone(left())
        self.assertIsNone(self.api("GET", f"listings/{id}", **own)[1]["listing"]["left"])
        self.time += 12 * HOUR  # 09:00 the next day: yesterday's food does not come back
        self.assertIsNone(left())

    def test_food_left_of_the_wrong_shape_or_from_someone_else_is_refused(self):
        id, key = self.add()
        own, path = {"X-Listing-Key": key}, f"listings/{id}/left"
        self.time = datetime(2026, 12, 19, 18, 0, tzinfo=listings.UAE).timestamp()
        food = {"what": "Machboos", "n": 5, "price": 10, "until": "21:00"}
        bad = [{**food, **change} for change in (
            {"what": ""}, {"what": "x" * 61}, {"what": 5}, {"n": 0}, {"n": 100}, {"n": 2.5}, {"n": True}, {"n": "5"},
            {"price": -1}, {"price": 10001}, {"price": None}, {"price": True}, {"price": "10"}, {"price": float("nan")},
            {"until": "18:00"}, {"until": "09:00"}, {"until": "24:00"}, {"until": "9pm"}, {"until": "21:00\n"}, {"until": None}, {"who": "Sara"})]
        for body in [*bad, {"what": "Machboos"}, {}]:
            with self.subTest(body=body):
                self.assertEqual(self.api("PUT", path, body, **own)[0], 400)
        for method, body in [("PUT", food), ("DELETE", None)]:
            self.assertEqual(self.api(method, path, body, **{"X-Listing-Key": "wrong"})[0], 403)
        self.assertEqual(self.api("PUT", path, {**food, "what": "x" * 60}, **own)[0], 200)

    def test_a_listings_table_from_before_food_left_keeps_its_listings(self):
        id, key = self.add()
        with closing(self.book.open()) as db, db:
            db.execute("ALTER TABLE listings DROP COLUMN food_left")
        self.book.listings = None  # the server starts again on the old file
        own = {"X-Listing-Key": key}
        self.assertIsNone(self.api("GET", f"listings/{id}", **own)[1]["listing"]["left"])
        self.time = datetime(2026, 12, 19, 18, 0, tzinfo=listings.UAE).timestamp()
        self.assertEqual(self.api("PUT", f"listings/{id}/left", {"what": "Karak", "n": 1, "price": 0, "until": "23:59"}, **own)[0], 200)

    def test_sold_out_follows_its_item_through_a_menu_edit(self):
        id, key = self.add()
        own = {"X-Listing-Key": key}
        self.api("PUT", f"listings/{id}/today", {"status": "open", "soldOut": [1]}, **own)  # no more karak
        menu = SHOP["menu"]
        self.api("PUT", f"listings/{id}", {**SHOP, "menu": [{"name": "Dates"}, *menu]}, **own)
        self.assertEqual(self.api("GET", f"listings/{id}", **own)[1]["listing"]["today"], {"status": "open", "soldOut": [2]})
        self.api("PUT", f"listings/{id}", {**SHOP, "menu": menu[:1]}, **own)  # karak is gone: nothing else is sold out
        self.assertEqual(self.api("GET", f"listings/{id}", **own)[1]["listing"]["today"], {"status": "open", "soldOut": []})

    def test_the_line_about_it_may_be_as_long_as_the_page_allows(self):
        for n, status in [(81, 200), (140, 200), (141, 400)]:
            self.assertEqual(self.api("POST", "listings", {**SHOP, "about": "a" * n})[0], status, n)

    def test_arabic_item_names_are_kept(self):
        id, key = self.add({**SHOP, "menu": [{"name": "Karak", "nameAr": "كرك", "price": 2}]})
        self.assertEqual(self.api("GET", f"listings/{id}", **{"X-Listing-Key": key})[1]["listing"]["menu"][0]["nameAr"], "كرك")

    def test_reports_never_hide_it_but_ask_for_another_look(self):
        id, _ = self.add()
        listings = serve.listings_of(self.book)
        self.assertEqual(self.api("POST", f"listings/{id}/report", {})[0], 404)  # not shown: nothing to report
        listings.set_shown(id, True)
        self.assertEqual(listings.waiting(), [])
        for n in range(1, 4):
            self.server.RequestHandlerClass.keywords["limits"].reports.seen.clear()  # somebody else each time
            self.assertEqual(self.api("POST", f"listings/{id}/report", {})[0], 200)
            [seen] = self.api("GET", "listings")[1]["listings"]  # still there
            self.assertIs(seen["checkFirst"], n >= 3)
            self.assertNotIn("reports", seen)  # the number is for us, not for visitors
            self.assertEqual([(w["reports"], w["shown"]) for w in listings.waiting()], [(n, True)])
        listings.set_shown(id, True)  # looked at again: all clear
        self.assertEqual(listings.waiting(), [])
        self.assertIs(self.api("GET", "listings")[1]["listings"][0]["checkFirst"], False)

    def test_orders_are_counted(self):
        id, key = self.add()
        serve.listings_of(self.book).set_shown(id, True)
        self.api("POST", f"listings/{id}/seen", {"what": "order"})
        self.assertEqual(self.api("GET", f"listings/{id}", **{"X-Listing-Key": key})[1]["counts"]["order"]["today"], 1)

    def test_a_shared_link_shows_a_preview_and_opens_the_menu(self):
        id, key = self.add({**SHOP, "name": "Umm <Saeed>"})
        cover = self.photo(id, key)[1]["photo"]
        self.api("PUT", f"listings/{id}", {**SHOP, "name": "Umm <Saeed>", "cover": cover}, **{"X-Listing-Key": key})
        status, page = self.ask("GET", f"/l/{id}")
        self.assertNotIn(b"Umm", page)  # not shown yet: no name in the preview
        serve.listings_of(self.book).set_shown(id, True)
        status, page = self.ask("GET", f"/l/{id}?src=qr")
        self.assertEqual(status, 200)
        self.assertIn(b'property="og:title" content="Umm &lt;Saeed&gt;"', page)
        self.assertIn(f"/api/photos/{cover}".encode(), page)
        self.assertIn(f'url=../food.html?src=qr#{id}'.encode(), page)
        self.assertEqual(self.ask("GET", "/l/nothere")[0], 404)

    def test_whoever_runs_the_server_lists_shows_and_hides(self):
        id, _ = self.add()
        out = io.StringIO()
        with mock.patch.object(sys, "argv", ["serve.py", "--listings", "--db", str(self.book.file)]), redirect_stdout(out):
            serve.main()
        self.assertIn(f"{id}  Umm Saeed Kitchen (stall)", out.getvalue())
        with mock.patch.object(sys, "argv", ["serve.py", "--show", id, "--db", str(self.book.file)]), redirect_stdout(io.StringIO()):
            serve.main()
        self.assertEqual(len(self.api("GET", "listings")[1]["listings"]), 1)


class WhenTheLogIsGone(Running):
    """The window it prints to may be closed: people still get their pages."""

    def test_a_broken_log_does_not_stop_the_answer(self):
        with mock.patch("builtins.print", side_effect=BrokenPipeError):
            status, page = self.ask("GET", "/index.html")
        self.assertEqual(status, 200)
        self.assertIn(b"<html", page)

    def test_an_address_that_is_not_one_gets_a_plain_no(self):
        with socket.create_connection(("127.0.0.1", self.server.server_port), timeout=5) as line:
            line.sendall(b"GET http://[ HTTP/1.0\r\n\r\n")
            self.assertIn(b" 400 ", line.recv(200))


class BehindAProxy(unittest.TestCase):
    """Behind Traefik on Swarm every request comes from one address: the write limit becomes the whole site's."""

    def test_the_limit_is_for_the_whole_site_behind_a_proxy(self):
        for proxy, most in [(False, visits.WRITES_A_MINUTE), (True, serve.SITE_WRITES_A_MINUTE)]:
            server = serve.make_server(0, behind_proxy=proxy, book=visits.Book(Path(tempfile.mkdtemp()) / "v.db", Path(serve.__file__).parent / "data" / "places.json"))
            self.addCleanup(server.server_close)
            self.assertEqual(server.RequestHandlerClass.keywords["patience"].most, most)
            self.assertIsNot(server.RequestHandlerClass.keywords["counting"], server.RequestHandlerClass.keywords["patience"])


class StandInClaude:
    """Takes the place of anthropic's client: keeps what it was asked, says what it is told to."""

    def __init__(self, text="The 14:10 train reaches Liwa at 15:30. Trust the time on your ticket.", stop="end_turn", error=None):
        self.text, self.stop, self.error, self.calls = text, stop, error, []
        self.beta = self
        self.messages = self

    def create(self, **request):
        self.calls.append(request)
        if self.error:
            raise self.error
        return type("Reply", (), {"stop_reason": self.stop, "content": [type("Block", (), {"type": "text", "text": self.text})()]})()


class AskAboutLiwa(Running):
    """A visitor's question goes to Claude with our data and the shown listings; nothing is kept."""

    def guide(self, **claude):
        self.claude = StandInClaude(**claude)
        self.book.guide = guide.Guide(ROOT / "data", serve.listings_of(self.book), self.book.clock, client=self.claude)
        return self.book.guide

    def test_without_a_key_it_says_it_is_not_available(self):
        with mock.patch.dict("os.environ", {"ANTHROPIC_API_KEY": ""}):
            self.assertEqual(self.api("GET", "ask")[1], {"ok": True, "available": False})
            self.assertEqual(self.api("POST", "ask", {"question": "When is the next train?"})[0], 503)

    def test_it_answers_from_our_data_and_the_shown_listings(self):
        self.guide()
        id, key = LocalBusinesses.add(self, SHOP)
        serve.listings_of(self.book).set_shown(id, True)
        self.assertEqual(self.api("GET", "ask")[1]["available"], True)
        status, answer = self.api("POST", "ask", {"question": "When does the afternoon train arrive?", "lang": "ar"})
        self.assertEqual((status, answer["answer"]), (200, self.claude.text))
        [request] = self.claude.calls
        system = "\n".join(block["text"] for block in request["system"])
        self.assertEqual(request["model"], guide.MODEL)
        self.assertIn("Answer in the visitor's language: Arabic", system)
        self.assertIn('"departs":"14:10"', system)  # the train times
        self.assertIn("Tal Moreeb", system)  # the places
        self.assertIn("Umm Saeed Kitchen", system)  # a shown listing, with its menu
        self.assertIn("Luqaimat", system)
        self.assertNotIn("sourceIds", system)
        self.assertIn("Saturday 19 December 2026, 12:00", system)  # the time in the UAE
        self.assertEqual(request["messages"], [{"role": "user", "content": "When does the afternoon train arrive?"}])
        self.assertIn("cache_control", request["system"][1])  # the data is cached between questions
        self.assertEqual(request["fallbacks"], "default")

    def test_a_follow_up_carries_two_earlier_questions_at_most(self):
        self.guide()
        before = [{"question": "Where can I eat?", "answer": "Try the dates shop."}]
        self.assertEqual(self.api("POST", "ask", {"question": "How far is it?", "before": before})[0], 200)
        self.assertEqual([m["role"] for m in self.claude.calls[0]["messages"]], ["user", "assistant", "user"])
        self.assertEqual(self.api("POST", "ask", {"question": "And?", "before": before * 3})[0], 400)

    def test_it_refuses_odd_questions(self):
        self.guide()
        for body in [{}, {"question": ""}, {"question": "   "}, {"question": 5}, {"question": "x" * 301}, ["When?"],
                     {"question": "Hi", "before": "no"}, {"question": "Hi", "before": [{"question": "a"}]}]:
            self.assertEqual(self.api("POST", "ask", body)[0], 400, body)
        self.assertEqual(self.claude.calls, [])

    def test_a_declined_question_comes_back_empty_and_errors_say_not_now(self):
        self.guide(stop="refusal")
        self.assertEqual(self.api("POST", "ask", {"question": "Hello"})[1]["answer"], None)
        self.guide(error=ConnectionError("no line"))
        with redirect_stderr(io.StringIO()):
            self.assertEqual(self.api("POST", "ask", {"question": "Hello"})[0], 503)

    def test_a_day_has_a_ceiling(self):
        self.guide()
        with mock.patch.object(guide, "ASKS_A_DAY", 2):
            codes = [self.api("POST", "ask", {"question": "Hello"})[0] for _ in range(3)]
            self.assertEqual(codes, [200, 200, 429])
            self.time += 24 * HOUR  # a new day in the UAE
            self.assertEqual(self.api("POST", "ask", {"question": "Hello"})[0], 200)


class PublicNumbers(Running):
    """numbers.html: totals only. One or two cafes' taps stay private."""

    def numbers(self):
        status, answer = self.api("GET", "numbers")
        self.assertEqual(status, 200)
        return answer

    def test_zeros_are_zeros_and_nothing_else_is_told(self):
        self.assertEqual(self.numbers(), {"ok": True, "cafes": 2, "visits": None, "visitsFrom": 3, "ridePeople": 0, "wishes": 0,
                                          "days": 14, "answers": 0, "helped": 0, "listed": 0})

    def test_counts_add_up_but_a_few_cafes_stay_private(self):
        self.api("POST", "wishes", {"station": "liwa", "what": "coffee"})
        self.api("POST", "feedback", {"helped": True, "date": GOOD["date"], "station": "liwa"})
        self.api("POST", "feedback", {"helped": False, "date": GOOD["date"], "station": "liwa"})
        self.assertEqual(self.send(), 200)
        n = self.numbers()
        self.assertEqual((n["wishes"], n["answers"], n["helped"], n["visits"]), (1, 2, 1, None))
        with mock.patch.object(visits, "CAFES_FOR_TOTALS", 1):
            self.assertEqual(self.numbers()["visits"], {"taps": 1, "came": 0})


class WeNeedARide(Running):
    """"We need a ride off this train": drivers see people and cars for each train, never who asked."""
    A, B = "a" * 32, "b" * 32

    def setUp(self):
        super().setUp()
        for name in ("stations.json", "pickups.json"):
            (self.folder / name).write_bytes((ROOT / "data" / name).read_bytes())

    def need(self, id=None, **change):
        body = {"date": datetime.fromtimestamp(NOON, timezone.utc).date().isoformat(), "station": "liwa", "train": 930, "people": 5, **change}
        return self.api("PUT", f"rides/{id or self.A}", body)[0]

    def rows(self):
        status, answer = self.api("GET", "rides")
        self.assertEqual(status, 200)
        return [(r["train"], r["people"], r["cars"]) for r in answer["rides"]]

    def test_drivers_see_people_and_cars_for_each_train(self):
        self.assertEqual([self.need(), self.need(self.B, people=2), self.need("c" * 32, train=1005, people=4)], [200] * 3)
        self.assertEqual(self.rows(), [(930, 7, 3), (1005, 4, 1)])  # 5 people need two cars, and the 2 others their own
        self.assertNotIn(self.A, str(self.api("GET", "rides")[1]), "the secret number is never shown")

    def test_asking_again_replaces_and_taking_it_back_removes(self):
        self.need()
        self.need(train=1120, people=1)
        self.assertEqual(self.rows(), [(1120, 1, 1)])
        self.assertEqual(self.api("DELETE", f"rides/{self.A}")[0], 200)
        self.assertEqual(self.rows(), [])

    def test_anything_else_is_refused(self):
        for change in [{"people": 0}, {"people": 13}, {"people": True}, {"train": 1440}, {"train": "15:30"}, {"station": "Liwa Station"},
                       {"date": "2020-01-01"}, {"date": "2026-02-30"}, {"date": "2099-01-01"}, {"station": "nowhere"}, {"train": 931}, {"date": "2026-12-21", "train": 560}, {"name": "Sara"}]:
            with self.subTest(change=change):
                self.assertEqual(self.need(**change), 400)
        self.assertEqual(self.rows(), [])

    def test_old_asks_go_and_a_flood_stops(self):
        with mock.patch.object(visits, "ASKS_A_TRAIN", 1):
            self.assertEqual([self.need(), self.need(self.B), self.need(people=3)], [200, 429, 200], "changing your own ask still works")
            self.assertEqual(self.need(self.B, train=1005), 200, "another train has its own room")
        self.time = NOON + 2 * 86400
        self.assertEqual(self.rows(), [])


class ICouldNotFind(Running):
    """"I couldn't find...": a station and one thing from a short list. The time comes from our clock; nothing about the visitor."""

    def test_a_wish_is_counted_by_station_what_and_hour(self):
        for what in ["coffee", "coffee", "toilet"]:
            self.assertEqual(self.api("POST", "wishes", {"station": "liwa", "what": what}), (200, {"ok": True}))
        status, answer = self.api("GET", "wishes")
        self.assertEqual(status, 200)
        self.assertEqual(answer["days"], 14)
        hour = str((datetime.fromtimestamp(NOON, timezone.utc) + timedelta(hours=4)).hour)
        self.assertEqual(answer["wishes"], [{"station": "liwa", "what": "coffee", "n": 2, "hours": {hour: 2}},
                                            {"station": "liwa", "what": "toilet", "n": 1, "hours": {hour: 1}}])
        with closing(sqlite3.connect(self.book.file)) as db:
            self.assertEqual([row[1] for row in db.execute("PRAGMA table_info(wishes)")], ["date", "hour", "station", "what"])

    def test_only_the_last_two_weeks_show(self):
        self.api("POST", "wishes", {"station": "liwa", "what": "dates"})
        self.time = NOON + 14 * 86400
        self.assertEqual(self.api("GET", "wishes")[1]["wishes"], [])

    def test_anything_else_is_refused(self):
        bad = [{"station": "liwa", "what": "a cold beer"}, {"station": "Liwa Station", "what": "coffee"},
               {"station": "liwa", "what": "coffee", "name": "Sara"}, {"station": "liwa"}, ["coffee"]]
        for body in bad:
            with self.subTest(body=body):
                self.assertEqual(self.api("POST", "wishes", body)[0], 400)
        self.assertEqual(self.api("GET", "wishes")[1]["wishes"], [])

    def test_a_flood_stops_at_the_daily_cap(self):
        with mock.patch.object(visits, "WISHES_A_DAY", 2):
            codes = [self.api("POST", "wishes", {"station": "liwa", "what": "meal"})[0] for _ in range(3)]
        self.assertEqual(codes, [200, 200, 429])
