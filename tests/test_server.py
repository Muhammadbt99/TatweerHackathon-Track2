"""Tests for serve.py and visits.py. Run them with:  python -m unittest discover tests"""
import http.client
import io
import json
import sqlite3
import sys
import tempfile
import threading
import unittest
from contextlib import closing, redirect_stdout
from datetime import datetime, timezone
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import serve
import visits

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
        for path in ["/", "/index.html", "/?demo=1", "/board.html", "/stage.html?demo=1", "/js/app.js?x=1", "/data/places.json", "/docs/sources.md", "/sw.js"]:
            self.assertEqual(self.ask("GET", path)[0], 200, path)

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
        self.assertEqual(self.api("GET", f"visits/{GOOD['id']}")[1], {"ok": True, "came": False})
        self.time = AFTER
        self.mark(self.board()[0]["key"], True)
        self.assertEqual(self.api("GET", f"visits/{GOOD['id']}")[1], {"ok": True, "came": True})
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
        self.server.RequestHandlerClass.keywords["patience"].most = 3
        door = self.audience()["door"]  # showing the code is a write too
        self.assertEqual([self.send(f"{i:032x}", demo=True, door=door) for i in range(3)], [200, 200, 429])


if __name__ == "__main__":
    unittest.main()
