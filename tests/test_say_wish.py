"""What a visitor couldn't find, in their own words (reader.py Reader.wish, visits.py Book.wish_things): an AI names the
things, the server checks and counts them, owners see one sorted list. Claude is played by a stand-in: no key, no network."""
import json
import re
import unittest
from contextlib import closing
from pathlib import Path
from unittest import mock

import test_server as base
from test_reader import WithReader

import reader
import serve
import visits

ROOT = Path(__file__).resolve().parent.parent
OAT = {"id": None, "en": "Oat milk", "ar": "حليب شوفان", "kind": "food"}
FIX = {"id": None, "en": "Phone repair", "ar": "إصلاح الهواتف", "kind": "service"}
SAID = "no oat milk anywhere!! and nobody could fix my phone, Ahmed 0501234567 me@home.ae"


class SaidInTheirOwnWords(WithReader):
    def say(self, *things, text=SAID, station="liwa", **claude):
        self.reader({"things": list(things)}, **claude)
        return self.api("POST", "wishes/say", {"station": station, "text": text})

    def wishes(self):
        return self.api("GET", "wishes")[1]

    def test_without_a_key_it_is_not_there_and_the_buttons_still_work(self):
        with mock.patch.dict("os.environ", {"ANTHROPIC_API_KEY": ""}):
            self.assertEqual(self.api("POST", "wishes/say", {"station": "liwa", "text": SAID})[0], 503)
        self.assertEqual(self.api("POST", "wishes", {"station": "liwa", "what": "coffee"})[0], 200)

    def test_a_sentence_becomes_things_and_the_sentence_is_not_kept(self):
        status, answer = self.say(OAT, FIX)
        self.assertEqual(status, 200)
        self.assertEqual([(a["name"], a["kind"]) for a in answer["added"]],
                         [({"en": "Oat milk", "ar": "حليب شوفان"}, "food"), ({"en": "Phone repair", "ar": "إصلاح الهواتف"}, "service")])
        [request] = self.claude.calls
        sent = request["messages"][0]["content"][0]["text"]
        self.assertIn("oat milk", sent)
        self.assertNotIn("1234567", sent)  # a phone number or an email never leaves us
        self.assertNotIn("@", sent)
        self.assertEqual(request["output_config"]["format"]["schema"], reader.WANTED)
        with closing(self.book.open()) as db:
            db.execute("PRAGMA wal_checkpoint(TRUNCATE)")
        kept = b"".join(f.read_bytes() for f in self.book.file.parent.glob(self.book.file.name + "*"))
        for words in (b"anywhere", b"Ahmed", b"0501234567"):
            self.assertNotIn(words, kept)

    def test_the_same_thing_is_counted_once_under_one_name_most_asked_first(self):
        first = self.say(FIX)[1]["added"][0]["what"]
        id = self.say(OAT)[1]["added"][0]["what"]
        self.assertEqual(self.say({**OAT, "id": id, "en": "Milk made of oats"})[1]["added"][0]["name"]["en"], "Oat milk")  # known by its id
        self.assertEqual(self.say({**OAT, "en": "oat MILK"})[1]["added"][0]["what"], id)  # or by its name
        self.assertEqual(self.say({**OAT, "en": "Oats drink"}, OAT)[1]["added"][0]["what"], id)  # or its Arabic name; twice in one sentence is once
        self.assertIn(id, self.claude.calls[0]["system"])  # Claude is told what is on the list
        self.assertEqual([(w["what"], w["n"]) for w in self.wishes()["wishes"]], [(id, 4), (first, 1)])

    def test_one_of_the_buttons_is_counted_with_the_taps(self):
        self.api("POST", "wishes", {"station": "liwa", "what": "coffee"})
        self.assertEqual(self.say({"id": "coffee", "en": "Karak", "ar": "كرك", "kind": "food"})[1]["added"], [{"what": "coffee"}])
        [wish] = self.wishes()["wishes"]
        self.assertEqual((wish["what"], wish["n"], "name" in wish), ("coffee", 2, False))

    def test_only_a_plain_short_thing_gets_on_the_list(self):
        bad = [{**OAT, "en": en} for en in ("Call 0501234567", "www.bad.example", "<b>Milk</b>", "One two three four five six", "x" * 41, "", "حليب", 7, None)]
        bad += [{**OAT, "ar": "Oat milk"}, {**OAT, "ar": ""}, {**OAT, "kind": "rude"}, {**OAT, "id": "t-nothere", "en": "!"}, "milk", None]
        for one in bad:
            with self.subTest(one=one):
                self.assertEqual(self.say(one), (200, {"ok": True, "added": []}))
        self.assertEqual(self.wishes()["wishes"], [])
        self.assertEqual(len(self.say(*[{**OAT, "en": f"Milk {c}", "ar": f"حليب {a}"} for c, a in zip("abcdefg", "ابتثجحخ")])[1]["added"]), 5)

    def test_a_bad_question_and_no_whole_answer(self):
        for body in ({}, {"station": "liwa"}, {"station": "liwa", "text": ""}, {"station": "mars", "text": "milk"}, {"station": ["liwa"], "text": "milk"},
                     {"station": "liwa", "text": 5}, {"station": "liwa", "text": "x" * 500}, {"station": "liwa", "text": "milk", "name": "Ali"}, ["milk"]):
            with self.subTest(body=body):
                self.reader({"things": [OAT]})
                self.assertEqual(self.api("POST", "wishes/say", body)[0], 400)
                self.assertEqual(self.claude.calls, [])
        self.assertEqual(self.say(OAT, stop="max_tokens")[0], 503)
        self.assertEqual(self.say(OAT, stop="refusal")[0], 503)
        self.assertEqual(self.say(OAT, error=TimeoutError())[0], 503)
        for answer in ([], {"things": "milk"}, "milk"):
            self.reader(answer)
            self.assertEqual(self.api("POST", "wishes/say", {"station": "liwa", "text": "milk"})[0], 503)
        self.assertEqual(self.wishes()["wishes"], [])

    def test_a_day_has_limits(self):
        with mock.patch.object(reader, "WISHES_READ_A_DAY", 1):
            self.reader({"things": [OAT]})
            self.assertEqual([self.api("POST", "wishes/say", {"station": "liwa", "text": "milk"})[0] for _ in range(2)], [200, 429])
        with mock.patch.object(visits, "THINGS_A_DAY", 1):
            self.assertEqual(self.say(FIX)[0], 429)  # nothing new today
            self.assertEqual([a["name"]["en"] for a in self.say(FIX, OAT)[1]["added"]], ["Oat milk"])  # what is known still counts
        with mock.patch.object(visits, "WISHES_ALIKE", 2):
            self.assertEqual(self.say(OAT)[0], 429)
        with mock.patch.object(visits, "WISHES_A_DAY", 2):
            self.assertEqual(self.say(FIX)[0], 429)

    def test_whoever_runs_the_server_can_take_one_off_for_good(self):
        self.say(OAT)
        self.assertEqual(self.book.hide_thing("oat milk"), 1)
        self.assertEqual(self.wishes()["wishes"], [])
        self.assertEqual(self.say(OAT)[1]["added"], [])  # it does not come back
        self.assertEqual(self.api("GET", "numbers")[1]["wishes"], 0)
        self.assertEqual(self.book.hide_thing("Oat milk", hidden=False), 1)
        self.assertEqual(self.wishes()["wishes"][0]["n"], 1)
        self.assertEqual(self.book.hide_thing("beer"), 0)

    def test_an_owner_says_i_have_this_to_a_typed_thing(self):
        id, key = base.LocalBusinesses.add(self, base.SHOP)
        serve.listings_of(self.book).set_shown(id, True)
        what = self.say(OAT)[1]["added"][0]["what"]
        put = lambda what: self.api("PUT", f"listings/{id}/wish", {"what": what, "answer": "have"}, **{"X-Listing-Key": key})[0]
        self.assertEqual((put(what), put("t-000000000000")), (200, 400))
        name = {"en": "Oat milk", "ar": "حليب شوفان"}
        self.assertEqual(self.wishes()["have"], [{"station": "liwa", "what": what, "id": id, "name": "Umm Saeed Kitchen", "thing": name}])
        self.assertEqual(self.wishes()["wishes"][0]["answers"], 1)
        own = self.api("GET", f"listings/{id}", **{"X-Listing-Key": key})[1]
        self.assertEqual((own["wishes"], own["things"]), ({what: "have"}, {what: name}))
        self.book.hide_thing("Oat milk")
        own = self.api("GET", f"listings/{id}", **{"X-Listing-Key": key})[1]
        self.assertEqual((self.wishes()["have"], own["wishes"], put(what)), ([], {}, 400))

    def test_the_lists_here_and_on_the_page_agree(self):
        self.assertEqual(tuple(reader.WISH_MEANS), visits.WISHES)
        page = (ROOT / "js" / "say-wish.js").read_text("utf-8")
        self.assertIn(f"TEXT_MOST = {reader.WISH_TEXT_MOST};", page)
        self.assertEqual(tuple(re.findall(r"^  (\w+): /", page, re.M)), visits.WISHES)
        groups = re.search(r"GROUPS = \[([^\]]*)\]", (ROOT / "js" / "wishes.js").read_text("utf-8"))[1]
        self.assertEqual(tuple(re.findall(r"'(\w+)'", groups)), visits.WISH_GROUPS)


if __name__ == "__main__":
    unittest.main()
