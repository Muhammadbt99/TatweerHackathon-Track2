"""The cafe's changing code (proof.py, visits.py here): a guest's own scan marks their visit, and nothing else does."""
import sqlite3
import unittest
from contextlib import closing

import proof
import visits
from test_server import AFTER, GOOD, HOUR, ID2, NOON, Running

START = AFTER - AFTER % proof.STEP  # the first second of a code


class TheChangingCode(unittest.TestCase):
    def test_it_changes_every_half_minute_and_differs_for_each_cafe_and_secret(self):
        now = proof.code_now("s", "palm-cafe", START + 10)
        self.assertEqual(now["left"], 20000)
        self.assertTrue(proof.is_code(now["code"]))
        self.assertEqual(proof.code_now("s", "palm-cafe", START + 29)["code"], now["code"])
        others = {proof.code_now(*other)["code"] for other in [("s", "palm-cafe", START + 30), ("s", "other-cafe", START), ("t", "palm-cafe", START)]}
        self.assertEqual(len(others | {now["code"]}), 4)

    def test_this_window_and_one_either_side(self):
        code = proof.code_now("s", "palm-cafe", START)["code"]
        for seconds, live in [(-31, False), (-30, True), (0, True), (59, True), (60, False)]:
            self.assertIs(proof.is_live("s", "palm-cafe", code, START + seconds), live, seconds)


class AGuestScans(Running):
    def setUp(self):
        super().setUp()
        self.send()
        self.time = START

    def code(self, place="palm-cafe"):
        status, answer = self.api("GET", f"boards/{place}/code", **{"X-Board-Key": self.keys[place]})
        self.assertEqual(status, 200)
        return answer["code"]

    def here(self, code, id=GOOD["id"]):
        return self.api("POST", f"here/{id}", {"code": code})[0]

    def test_a_scan_marks_that_visit_only_and_is_safe_to_repeat(self):
        self.time = NOON
        self.send(ID2)
        self.time = START
        self.assertEqual(self.here(self.code()), 200)
        self.assertEqual([(v["came"], v["scanned"]) for v in self.board()], [(True, True), (False, False)])
        came_at = self.board()[0]["cameAt"]
        self.assertEqual(came_at, 960)
        self.time += 600
        self.assertEqual(self.here(self.code()), 200)
        self.assertEqual(self.board()[0]["cameAt"], came_at)
        self.assertIs(self.api("GET", f"visits/{GOOD['id']}")[1]["came"], True)
        self.assertEqual((self.counts()[0]["arrived"], self.counts()[0]["scanned"]), (1, 1))
        self.time += 24 * HOUR
        self.assertEqual(self.counts()[0]["scanned"], 1)  # it stays in the day's totals

    def test_the_cafes_tap_alone_is_not_a_scan_and_a_later_scan_keeps_its_minute(self):
        number = self.board()[0]["key"]
        self.mark(number, True)
        self.assertEqual((self.counts()[0]["arrived"], self.counts()[0]["scanned"]), (1, 0))
        self.time += 600
        self.assertEqual(self.here(self.code()), 200)
        self.assertEqual((self.board()[0]["cameAt"], self.board()[0]["scanned"]), (960, True))
        self.mark(number, True)  # a tap that crossed the scan on its way
        self.assertIs(self.board()[0]["scanned"], True)
        self.mark(number, False)  # taken back: what the cafe taps next is its own word
        self.mark(number, True)
        self.assertEqual((self.counts()[0]["arrived"], self.counts()[0]["scanned"]), (1, 0))

    def test_only_a_live_code_of_that_cafe(self):
        old = self.code()
        self.assertEqual(self.here(self.code("other-cafe")), 403)
        self.assertEqual(self.here("A" * 16), 403)
        for bad in [None, 5, "", "é" * 16, "A" * 17]:
            self.assertEqual(self.here(bad), 400, bad)
        self.assertEqual(self.api("POST", f"here/{GOOD['id']}", {"code": old, "place": "palm-cafe"})[0], 400)
        self.time += 60
        self.assertEqual(self.here(old), 403)
        self.assertIs(self.board()[0]["came"], False)

    def test_a_cafe_that_never_showed_a_code_accepts_none(self):
        self.assertEqual(self.here(proof.code_now("", "palm-cafe", self.time)["code"]), 403)

    def test_the_same_rules_as_they_came(self):
        self.time = NOON  # their train is not in
        self.assertEqual(self.here(self.code()), 425)
        self.send(ID2, date="2026-12-20")
        self.time = START
        self.assertEqual(self.here(self.code(), ID2), 425)  # tomorrow's visit
        self.assertEqual(self.here(self.code(), "0" * 32), 404)
        self.api("DELETE", f"visits/{GOOD['id']}")
        self.assertEqual(self.here(self.code()), 404)
        self.time += 24 * HOUR  # nobody has tidied up yet, but that day is over
        self.assertEqual(self.here(self.code()), 404)

    def test_an_audience_tap_shows_and_never_counts(self):
        self.time = NOON
        self.send(ID2, demo=True, door=self.audience()["door"])
        self.time = START
        self.assertEqual(self.here(self.code(), ID2), 200)
        self.assertEqual([v["scanned"] for v in self.board() if v["demo"]], [True])
        self.assertEqual((self.counts()[0]["arrived"], self.counts()[0]["scanned"]), (0, 0))

    def test_only_the_boards_key_gets_a_code_and_the_secret_never_leaves(self):
        self.assertEqual(self.api("GET", "boards/palm-cafe/code", **{"X-Board-Key": "wrong"})[0], 403)
        first = self.code()
        self.assertEqual(self.code(), first)  # two screens show the same one
        status, answer = self.api("GET", "boards/palm-cafe/code", **{"X-Board-Key": self.keys["palm-cafe"]})
        self.assertEqual(set(answer), {"ok", "code", "left", "every"})
        self.keys["palm-cafe"] = self.book.new_board("palm-cafe")  # a new link, a new secret
        self.assertNotEqual(self.code(), first)

    def test_nobody_can_go_on_trying_codes(self):
        self.assertEqual([self.here("A" * 16) for _ in range(proof.TRIES + 2)].count(429), 2)
        self.assertEqual(self.here(self.code()), 429)
        self.time = NOON
        self.assertEqual(self.send(ID2), 200)  # another guest is not held up
        self.time = START
        self.assertEqual(self.here(self.code(), ID2), 200)

    def test_an_older_server_on_the_same_file_does_no_harm(self):
        self.here(self.code())
        with closing(sqlite3.connect(self.book.file)) as db, db:  # how it closes a day: it knows no `scanned`
            db.execute("INSERT INTO days (date, place, expected, people, came) VALUES ('2026-12-18', 'palm-cafe', 1, 2, 2)")
        self.assertIsNone(self.counts()[0]["scanned"])
        visits.Book(self.book.file, self.book.places_file)
        self.assertIs(self.board()[0]["scanned"], True)


del Running  # or unittest runs its tests here again
