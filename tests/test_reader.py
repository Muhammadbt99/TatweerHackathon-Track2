"""reader.py and the answers to wishes: an owner's sentence into the form, a photo into places on our list, "I have this",
and where visitors came from. Claude is played by a stand-in: no key, no network."""
import json
import sys
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(ROOT), str(ROOT / "tests")]
import guide
import reader
import serve
import test_server as base

SAID = "Palm Cafe, coffee twelve dirhams, karak five, open eight to eleven at night"
FIELDS = {"name": "Palm Cafe", "kind": "cafe", "about": None, "opens": "20:00", "closes": "23:00",
          "menu": [{"name": "Coffee", "nameAr": None, "price": 12}, {"name": "Karak", "nameAr": None, "price": 5}]}


class WithReader(base.Running):
    def reader(self, answer=None, **claude):
        self.claude = base.StandInClaude(json.dumps(answer) if answer is not None else "", **claude)
        self.book.reader = reader.Reader(ROOT / "data", serve.listings_of(self.book), self.book.clock, client=self.claude)

    def read(self, text=SAID):
        return self.api("POST", "read-listing", {"text": text})

    def find(self, photo=base.JPEG):
        status, answer = self.ask("POST", "/api/find-photo", photo, {"Content-Type": "image/jpeg"})
        return status, json.loads(answer)


class SaidAloud(WithReader):
    def test_without_a_key_it_is_not_there(self):
        with mock.patch.dict("os.environ", {"ANTHROPIC_API_KEY": ""}):
            self.assertEqual(self.read()[0], 503)
            self.assertEqual(self.find()[0], 503)

    def test_a_sentence_becomes_fields_and_nothing_is_kept(self):
        self.reader(FIELDS)
        self.assertEqual(self.read(), (200, {"ok": True, "fields": FIELDS}))
        [request] = self.claude.calls
        self.assertEqual(request["model"], guide.MODEL)
        self.assertEqual(request["messages"], [{"role": "user", "content": [{"type": "text", "text": SAID}]}])
        self.assertEqual(request["output_config"]["format"]["schema"], reader.LISTING)
        self.assertEqual(self.api("GET", "listings")[1]["listings"], [])
        self.assertNotIn(b"Palm Cafe", self.book.file.read_bytes())

    def test_pasted_lines_are_read_and_a_phone_number_never_goes_out(self):
        self.reader(FIELDS)
        self.assertEqual(self.read("Palm Cafe\nCoffee 12\n050 123 4567")[0], 200)
        text = self.claude.calls[0]["messages"][0]["content"][0]["text"]
        self.assertIn("Coffee 12", text)
        self.assertNotIn("123 4567", text)

    def test_what_does_not_fit_the_form_is_left_out(self):
        self.reader({"name": "x" * 200, "kind": "casino", "about": 5, "opens": "25:00", "closes": "23:00", "menu": [
            {"name": "Tea", "nameAr": "شاي", "price": -3}, {"name": "", "nameAr": None, "price": 2}, "tea", {"name": "Cake", "nameAr": 7, "price": True}, *[{"name": "Bun", "nameAr": None, "price": 1.234}] * 40]})
        fields = self.read()[1]["fields"]
        self.assertEqual([fields[k] for k in ("name", "kind", "about", "opens", "closes")], [None] * 5)
        self.assertEqual(fields["menu"][:3], [{"name": "Tea", "nameAr": "شاي", "price": None}, {"name": "Cake", "nameAr": None, "price": None}, {"name": "Bun", "nameAr": None, "price": 1.23}])
        self.assertEqual(len(fields["menu"]), 20)

    def test_no_whole_answer_is_no_answer(self):
        for stop in ("refusal", "max_tokens", "schema_enforcement_failed"):
            self.reader(FIELDS, stop=stop)
            self.assertEqual(self.read()[0], 503, stop)
        self.reader(["not", "fields"])
        self.assertEqual(self.read()[0], 503)
        self.reader(FIELDS, error=RuntimeError("no network"))
        with mock.patch("sys.stderr"):
            self.assertEqual(self.read()[0], 503)

    def test_bad_requests_and_the_ceilings(self):
        self.reader(FIELDS)
        for body in ({"text": ""}, {"text": 5}, {"text": "x" * 601}, {"text": "a", "phone": "b"}, ["a"]):
            self.assertEqual(self.api("POST", "read-listing", body)[0], 400)
        self.assertEqual(self.claude.calls, [])
        with mock.patch.object(reader, "READS_A_DAY", 2):
            self.assertEqual([self.read()[0] for _ in range(3)], [200, 200, 429])
            self.time += 86400
            self.assertEqual(self.read()[0], 200)
        with mock.patch.object(reader, "FROM_ONE_ADDRESS", 2):
            self.assertEqual(self.read()[0], 429)

    def test_the_schema_is_strict(self):
        def objects(schema):
            if type(schema) is dict:
                if schema.get("type") == "object":
                    yield schema
                for v in schema.values():
                    yield from objects(v)
            if type(schema) is list:
                for v in schema:
                    yield from objects(v)
        for one in [*objects(reader.LISTING), *objects(reader.FOUND)]:
            self.assertFalse(one["additionalProperties"])
            self.assertEqual(one["required"], list(one["properties"]))


class PhotoOfALabel(WithReader):
    def test_only_places_on_our_list_come_back(self):
        id, _ = base.LocalBusinesses.add(self, base.SHOP)
        hidden, _ = base.LocalBusinesses.add(self, {**base.SHOP, "name": "Not Yet Shown", "phone": "0501112222"})
        serve.listings_of(self.book).set_shown(id, True)
        self.reader({"ids": [id, "made-up", id, hidden, 5, "liwa-dates-store", "almaha-cafe", "latte-cafe"]})
        self.assertEqual(self.find(), (200, {"ok": True, "ids": [id, "liwa-dates-store", "almaha-cafe"]}))
        [request] = self.claude.calls
        self.assertEqual([c["type"] for c in request["messages"][0]["content"]], ["image", "text"])
        self.assertIn("Umm Saeed Kitchen", request["system"])
        self.assertNotIn("Not Yet Shown", request["system"])
        self.assertNotIn("+971", request["system"])  # no phone numbers: names and what they sell are enough

    def test_nothing_that_fits_is_a_good_answer(self):
        self.reader({"ids": []})
        self.assertEqual(self.find(), (200, {"ok": True, "ids": []}))

    def test_only_a_jpeg_and_only_so_many_a_day(self):
        self.reader({"ids": []})
        self.assertIn(self.find(b"GIF89a")[0], (400, 415))
        self.assertEqual(self.claude.calls, [])
        with mock.patch.object(reader, "PHOTOS_A_DAY", 1):
            self.assertEqual([self.find()[0] for _ in range(2)], [200, 429])


class AnswersToWishes(base.Running):
    def setUp(self):
        super().setUp()
        self.id, self.key = base.LocalBusinesses.add(self, base.SHOP)
        serve.listings_of(self.book).set_shown(self.id, True)
        for _ in range(2):
            self.api("POST", "wishes", {"station": "liwa", "what": "coffee"})

    def answer(self, answer, what="coffee", key=None):
        return self.api("PUT", f"listings/{self.id}/wish", {"what": what, "answer": answer}, **{"X-Listing-Key": key or self.key})[0]

    def wishes(self):
        return self.api("GET", "wishes")[1]

    def test_i_have_this_is_shown_and_i_could_start_is_only_counted(self):
        self.assertEqual(self.answer("have"), 200)
        self.assertEqual(self.wishes()["have"], [{"station": "liwa", "what": "coffee", "id": self.id, "name": "Umm Saeed Kitchen"}])
        self.assertEqual(self.wishes()["wishes"][0]["answers"], 1)
        self.assertEqual(self.answer("could"), 200)  # changed their mind: one answer, not two
        self.assertEqual((self.wishes()["have"], self.wishes()["wishes"][0]["answers"]), ([], 1))
        self.assertEqual(self.api("GET", f"listings/{self.id}", **{"X-Listing-Key": self.key})[1]["wishes"], {"coffee": "could"})
        self.assertEqual(self.answer(None), 200)
        self.assertEqual(self.wishes()["wishes"][0]["answers"], 0)

    def test_days_are_days_with_a_tap(self):
        self.time += 3 * 86400
        self.api("POST", "wishes", {"station": "liwa", "what": "coffee"})
        [wish] = self.wishes()["wishes"]
        self.assertEqual((wish["n"], wish["days"]), (3, 2))

    def test_only_the_owner_of_a_shown_listing(self):
        self.assertEqual(self.answer("have", key="wrong"), 403)
        self.answer("have")
        serve.listings_of(self.book).set_shown(self.id, False)
        self.assertEqual(self.answer("have"), 409)
        self.assertEqual((self.wishes()["have"], self.wishes()["wishes"][0]["answers"]), ([], 0))  # hidden: neither named nor counted

    def test_anything_else_is_refused_and_removing_the_listing_removes_it(self):
        for what, answer in (("a cold beer", "have"), ("coffee", "maybe"), (["coffee"], "have"), ("coffee", ["have"])):
            self.assertEqual(self.answer(answer, what), 400)
        self.answer("have")
        self.api("DELETE", f"listings/{self.id}", **{"X-Listing-Key": self.key})
        self.assertEqual(self.wishes()["have"], [])


class WhereTheyCameFrom(base.Running):
    def test_three_ways_in_are_counted_apart(self):
        id, key = base.LocalBusinesses.add(self, base.SHOP)
        serve.listings_of(self.book).set_shown(id, True)
        for what in ("scan", "link", "link", "app"):
            self.assertEqual(self.api("POST", f"listings/{id}/seen", {"what": what})[0], 200)
        counts = self.api("GET", f"listings/{id}", **{"X-Listing-Key": key})[1]["counts"]
        self.assertEqual([counts[k]["days14"] for k in ("scan", "link", "app")], [1, 2, 1])


if __name__ == "__main__":
    unittest.main()
