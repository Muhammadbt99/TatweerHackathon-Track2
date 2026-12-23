"""Tests for gatherings.py, through the real server. Run them with:  python -m unittest tests.test_gatherings"""
import unittest

import gatherings
from tests import test_server
from tests.test_server import HOUR, NOON

EVENT = {"title": "Farm morning", "kind": "farm", "place": "The farm gate", "date": "2026-12-26", "begin": 600, "station": "liwa",
         "seats": 0, "note": "Bring a hat.", "wants": [{"what": "Chairs", "many": 20}], "open": True}
GROUP = {"people": 4, "train": 560, "needs": ["lift"], "brings": [6]}
ME, YOU = "a" * 32, "b" * 32


class Gathering(test_server.Running):
    def setUp(self):
        super().setUp()
        status, made = self.api("POST", "gatherings", EVENT)
        self.assertEqual(status, 200)
        self.id, self.key = made["id"], {"X-Board-Key": made["key"]}

    def come(self, who=ME, **more):
        return self.api("PUT", f"gatherings/{self.id}/guests/{who}", {**GROUP, **more})[0]

    def look(self):
        return self.api("GET", f"gatherings/{self.id}")[1]["gathering"]

    def screen(self):
        return self.api("GET", f"gatherings/{self.id}/screen", **self.key)[1]["gathering"]

    def test_guests_answer_and_the_host_sees_how_many_on_which_train(self):
        self.assertEqual(self.come(), 200)
        self.assertEqual(self.come(YOU, people=30, train=None, needs=["lift", "steps"], brings=[0]), 200)
        self.assertEqual((self.look()["coming"], self.look()["brought"]), (34, [6]))
        seen = self.screen()
        self.assertEqual([(g["people"], g["train"], g["came"]) for g in seen["groups"]], [(4, 560, False), (30, None, False)])
        self.assertEqual(seen["needs"], {"lift": 2, "steps": 1})
        self.assertEqual(self.come(people=2), 200)  # changed, not counted twice
        self.assertEqual(self.look()["coming"], 32)
        self.assertEqual(self.api("DELETE", f"gatherings/{self.id}/guests/{ME}")[0], 200)
        self.assertEqual(self.look()["coming"], 30)

    def test_needs_never_stand_beside_a_group_and_guests_numbers_never_leave(self):
        self.come()
        self.assertEqual(set(self.screen()["groups"][0]), {"n", "people", "train", "came"})
        for private in ("needs", "groups", "listed"):
            self.assertNotIn(private, self.look())
        self.assertNotIn(ME, str(self.screen()))

    def test_only_the_host_opens_the_screen_marks_and_tells(self):
        self.come()
        n = self.screen()["groups"][0]["n"]
        for method, path, body in (("GET", "/screen", None), ("POST", "/came", {"n": n, "came": True}), ("PUT", "/say", {"status": "off", "say": ""}), ("PUT", "", EVENT), ("DELETE", "", None)):
            self.assertEqual(self.api(method, f"gatherings/{self.id}{path}", body, **{"X-Board-Key": "wrong"})[0], 403, path)
        self.assertEqual(self.api("POST", f"gatherings/{self.id}/came", {"n": n, "came": True}, **self.key)[0], 200)
        self.assertTrue(self.screen()["groups"][0]["came"])

    def test_full_and_off_and_the_number_of_seats_are_kept(self):
        say = lambda status: self.api("PUT", f"gatherings/{self.id}/say", {"status": status, "say": "See you soon"}, **self.key)[0]
        self.assertEqual(say("full"), 200)
        self.assertEqual(self.come(), 409)
        self.assertEqual(say("on"), 200)
        self.assertEqual(self.api("PUT", f"gatherings/{self.id}", {**EVENT, "seats": 5}, **self.key)[0], 200)
        self.assertEqual((self.come(), self.come(YOU, people=2), self.come(YOU, people=1)), (200, 409, 200))
        self.assertEqual(say("off"), 200)
        self.assertEqual((self.come(people=3), self.look()["say"]), (409, "See you soon"))

    def test_it_is_public_only_after_somebody_looked_and_again_after_a_change(self):
        public = lambda: self.api("GET", "gatherings")[1]["gatherings"]
        them = test_server.serve.gatherings_of(self.book)
        self.assertEqual(public(), [])
        them.set_shown(self.id)
        self.assertEqual([g["title"] for g in public()], ["Farm morning"])
        self.api("PUT", f"gatherings/{self.id}", {**EVENT, "title": "Another name"}, **self.key)
        self.assertEqual(public(), [])
        hidden = self.api("POST", "gatherings", {**EVENT, "open": False})[1]["id"]
        with self.assertRaises(gatherings.Problem):
            them.set_shown(hidden)

    def test_the_list_of_things_to_bring_does_not_change_under_a_promise(self):
        self.come()
        self.assertEqual(self.api("PUT", f"gatherings/{self.id}", {**EVENT, "wants": []}, **self.key)[0], 409)

    def test_strange_gatherings_are_refused_and_phone_numbers_taken_out(self):
        for wrong in ({"title": ""}, {"title": "x" * 61}, {"title": "See www.example.com"}, {"kind": "party"}, {"kind": []}, {"date": "2026-02-31"},
                      {"date": "2026-12-01"}, {"date": "2028-01-01"}, {"begin": 1440}, {"begin": True}, {"seats": -1}, {"station": "../x"},
                      {"wants": [{"what": "Chairs"}]}, {"wants": [{"what": "a", "many": 1}] * 9}, {"open": 1}, {"extra": 1}):
            self.assertEqual(self.api("POST", "gatherings", {**EVENT, **wrong})[0], 400, wrong)
        id = self.api("POST", "gatherings", {**EVENT, "note": "Call 050 123 4567"})[1]["id"]
        self.assertEqual(self.api("GET", f"gatherings/{id}")[1]["gathering"]["note"], "Call …")

    def test_strange_answers_are_refused(self):
        for wrong in ({"people": 0}, {"people": 61}, {"train": "560"}, {"train": 1440}, {"needs": ["wine"]}, {"needs": ["lift", "lift"]}, {"needs": [[]]}, {"brings": []}, {"brings": [-1]}, {"name": "x"}):
            self.assertEqual(self.come(**wrong), 400, wrong)
        other = self.api("POST", "gatherings", EVENT)[1]["id"]
        self.come()
        self.assertEqual(self.api("PUT", f"gatherings/{other}/guests/{ME}", GROUP)[0], 400)  # one number, one gathering

    def test_a_week_after_the_day_everything_is_gone(self):
        self.come()
        self.time = NOON + 15 * 24 * HOUR
        self.api("POST", "gatherings", {**EVENT, "date": "2027-01-10"})
        self.assertEqual(self.api("GET", f"gatherings/{self.id}")[0], 404)

    def test_only_so_many_new_ones_in_a_day(self):
        with test_server.mock.patch.object(gatherings, "NEW_A_DAY", 2):
            self.assertEqual([self.api("POST", "gatherings", EVENT)[0] for _ in range(2)], [200, 429])


if __name__ == "__main__":
    unittest.main()
