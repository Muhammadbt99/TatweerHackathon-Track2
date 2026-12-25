"""The Visitor Board's memory: who is expected at which cafe, kept in one small file.

We keep no names, no phone numbers and no addresses. When a cafe's day is over (4 in the morning)
its visits are deleted, and only the day's totals stay.

Those totals are our proof for claim 1: how many "I'm coming" taps became "They came", and how many
of those came within ON_TIME minutes of the time on the board. Demo taps from an audience (audience
mode, join.html) are shown on the board but never reach the totals.
"""
import hashlib
import hmac
import json
import re
import secrets
import sqlite3
import sys
import threading
import unicodedata
import time
from collections import Counter, deque
from contextlib import closing
from datetime import date, datetime, timedelta, timezone

import proof

DAY = 24 * 60
DAY_ENDS = 4 * 60       # the same rule as js/visits.js
MOST_PEOPLE = 12
FURTHEST = 31           # days ahead
MOST_A_DAY = 200        # visits for one place on one day
WRITES_A_MINUTE = 40    # from one computer
ON_TIME = 20            # minutes either side of the expected time that count as "on time". js/visits.js checks the same.
MOST_A_TRAIN = 80       # of those, off one train: more than one address may send (serve.py FROM_ONE_ADDRESS), so nobody fills it alone
MOST_ON_STAGE = 60      # demo visits from an audience, for one place on one day. They never use up MOST_A_DAY.
STAGE_MINUTES = 30      # how long an audience QR code keeps working after the owner shows it
ROOMS_MOST = 200        # live demos (stage.html) that can be open to phones at the same time
ROOM_WATCHED = 20  # looks: a real screen gets there in about 20 seconds
ROOM_MOST = 600         # phones in one live demo: far more than a full hall
ROOM_NEW = 3000         # taps in one live demo that have not asked how far it is yet
ROOMS_NEW = 20000       # ...and in all of them together
ROOM_OFF = 5000         # phones a demo remembers from before it began again: more than ROOM_NEW and ROOM_MOST together
ROOM_SILENT = 10        # seconds: in a full demo, a phone that has not asked for this long makes way
ROOM_PEOPLE = 6         # people in one tap at a live demo. js/join.js has the same buttons.
ROOM_KEPT = 90          # seconds a demo's room stays open after its big screen last asked
STATUSES = ("open", "busy", "closed")  # what an owner can say about today. js/visits.js checks the same.
NOTE_MOST = 80          # characters in the owner's short line for visitors
WORDS_MOST = 200        # characters in a visitor's "Did this plan help?" words
# "I couldn't find...": what a visitor looked for near a station and did not find. js/wishes.js has the same list.
WISHES = ("coffee", "meal", "sweets", "dates", "drinks", "gifts", "toilet", "shade", "charging", "taxi", "meat")
# What each of them is, for sorting the owners' list. js/wishes.js GROUP_OF has the same.
WISH_GROUPS = ("food", "buy", "service")
WISH_EN = re.compile(r"[A-Za-z][A-Za-z'’&-]*(?: [A-Za-z'’&-]+){0,4}")  # a thing in at most five words: no numbers, no links
WISH_AR = re.compile(r"[\u0621-\u064a\u064b-\u0652\u0671-\u06d3]+(?: [\u0621-\u064a\u064b-\u0652\u0671-\u06d3]+){0,5}")
WISH_THING_MOST = 40    # letters in one
WISHES_AT_ONCE = 5      # things from one sentence
THINGS_A_DAY = 60       # new things in one day, for the whole site
WISHES_A_DAY = 200      # for the whole site, so a flood cannot bury the real ones
WISHES_ALIKE = 30       # for the same thing at the same station on one day
ANSWERS_A_DAY = 100     # "Did this plan help?" answers for the whole site
WISH_DAYS = 14          # how far back the public counts go
# A guest's review: what they tapped, from this list. js/reviews.js ABOUT and FROM are the same.
REVIEW_ABOUT = ("food", "welcome", "speed", "price", "finding", "children")
REVIEWS_FROM = 3        # a place's reviews show in complete groups of this many, so nobody can tell whose is whose
REVIEW_DAYS = 90        # how far back they go
CAFES_FOR_TOTALS = 3    # taps and visits are public only as a total of this many cafes: one cafe's numbers are its own

# The first shape of the file. Newer columns are added by ADDED, so an old file and a new one end up the same.
TABLES = """
CREATE TABLE IF NOT EXISTS visits (
  key INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT UNIQUE NOT NULL, place TEXT NOT NULL, date TEXT NOT NULL,
  people INTEGER NOT NULL, expected INTEGER NOT NULL, trainIn INTEGER NOT NULL, trainHome INTEGER NOT NULL,
  came INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS days (
  date TEXT NOT NULL, place TEXT NOT NULL, expected INTEGER NOT NULL, people INTEGER NOT NULL, came INTEGER NOT NULL,
  PRIMARY KEY (date, place));
CREATE TABLE IF NOT EXISTS boards (place TEXT PRIMARY KEY, key TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS says (
  place TEXT PRIMARY KEY, date TEXT NOT NULL, status TEXT NOT NULL, note TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS ready (
  place TEXT NOT NULL, date TEXT NOT NULL, train INTEGER NOT NULL, PRIMARY KEY (place, date, train));
CREATE TABLE IF NOT EXISTS feedback (
  date TEXT NOT NULL, station TEXT NOT NULL, helped INTEGER NOT NULL, words TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS wishes (
  date TEXT NOT NULL, hour INTEGER NOT NULL, station TEXT NOT NULL, what TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS wish_things (
  id TEXT PRIMARY KEY, date TEXT NOT NULL, en TEXT NOT NULL, ar TEXT NOT NULL, kind TEXT NOT NULL, hidden INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS reviews (
  date TEXT NOT NULL, place TEXT NOT NULL, liked INTEGER NOT NULL, about TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS rideAsks (
  id TEXT PRIMARY KEY, date TEXT NOT NULL, station TEXT NOT NULL, train INTEGER NOT NULL, people INTEGER NOT NULL);
"""

# Added on 13 Dec 2026, for claim 1 and audience mode. A day closed before then gets NULL ("we don't know"), never 0.
ADDED = {
    "visits": ["cameAt INTEGER",          # cafe minutes when "They came" was pressed, on the same scale as expected
               "firstExpected INTEGER",   # the first time the visitor sent, before any "running late"
               "demo INTEGER NOT NULL DEFAULT 0",   # an audience tap: shown, never counted
               "reviewed INTEGER NOT NULL DEFAULT 0",    # this visit has given its one review
               "cancelled INTEGER NOT NULL DEFAULT 0",  # the visitor cancelled: off the board, but still a tap
               "scanned INTEGER"],       # 1: the guest's own phone scanned the cafe's live code (proof.py). Added on 25 Dec 2026.
    "days": ["arrived INTEGER",           # taps marked "They came"
             "onTime INTEGER",            # ...of those, within ON_TIME minutes of the time on the board
             "onTimeFirst INTEGER",       # ...of those, within ON_TIME minutes of the first time sent
             "cancelled INTEGER",         # taps the visitor cancelled. evidence/test-plan.md counts them as taps that did not come.
             "scanned INTEGER"],          # of the arrived ones: confirmed by the guest's scan. The rest were only tapped by the cafe.
    # Added on 24 Dec 2026: a ride from any place on the list (data/pickups.json) to another. Such a row has station '' and its
    # time in `train`: a server from before that day can still take it back, and its drivers' page shows no such train.
    "rideAsks": ["fromPlace TEXT", "toPlace TEXT"],
    "boards": ["agreed TEXT",  # the date the owner said yes (serve.py --owner-yes), so a yes needs no new version of the app
               "door TEXT", "doorUntil REAL",  # the audience QR code's short code, and when it stops working
               "proofSecret TEXT"],  # what this cafe's changing code is made from (proof.py). It never leaves this file.
}

# One day's totals from the visits themselves. `expected`, `arrived`, `onTime` and `cancelled` count taps (visits);
# `people` and `came` count people. `expected` and `people` leave out cancelled taps, as they always have.
TOTALS = """SELECT date, place, SUM(NOT cancelled) AS expected, SUM(people * NOT cancelled) AS people, SUM(people * came) AS came,
  SUM(came) AS arrived,
  SUM(came AND cameAt IS NOT NULL AND ABS(cameAt - expected) <= :near) AS onTime,
  SUM(came AND cameAt IS NOT NULL AND firstExpected IS NOT NULL AND ABS(cameAt - firstExpected) <= :near) AS onTimeFirst,
  SUM(cancelled) AS cancelled,
  SUM(came AND COALESCE(scanned, 0)) AS scanned
  FROM visits WHERE NOT demo"""
COLUMNS = ["date", "place", "expected", "people", "came", "arrived", "onTime", "onTimeFirst", "cancelled", "scanned"]
# The same columns in the spreadsheet, as js/visits.js writes them. evidence/visits-days.csv starts with this line.
COUNTS_HEADER = "date,place,expected,people,came,arrived,on_time,on_time_first,cancelled,scanned"


class Problem(Exception):
    """Something we refuse to do, with the number a web server would say."""

    def __init__(self, status):
        super().__init__(status)
        self.status = status


def anybody(kind, most=None):
    """Takes something new from whoever sends it. serve.py gives its own, which counts by address."""


def cafe_today(now):
    """Today in the UAE, for a cafe whose day ends at 4 in the morning."""
    return (datetime.fromtimestamp(now, timezone.utc) + timedelta(minutes=4 * 60 - DAY_ENDS)).date()


def cafe_minutes(now):
    """Minutes since midnight in the UAE; after midnight but before 4am, still the same cafe day."""
    local = datetime.fromtimestamp(now, timezone.utc) + timedelta(hours=4)
    minutes = local.hour * 60 + local.minute
    return minutes + DAY if minutes < DAY_ENDS else minutes


def by_car(visit):
    """Somebody who drives: one time stands in all three places. js/visits.js byCar is the same."""
    return visit["trainIn"] == visit["trainHome"] and visit["expected"] % DAY == visit["trainIn"]


# In SQL: the train's minute, or a day more for the cars of that minute, so neither gets the other's "We're ready"
# or fills the other's places. js/visits.js readyKey is the same.
READY_KEY = f"(trainIn + (trainIn = trainHome AND expected % {DAY} = trainIn) * {DAY})"


def train_arrived(visit, now):
    """A cafe can say "they came" only after the visit's train has got in. js/visits.js checks the same."""
    today, day = cafe_today(now), date.fromisoformat(visit["date"])
    if day != today:
        return day < today
    if by_car(visit):  # by car: no train to wait for
        return cafe_minutes(now) >= visit["expected"] - ON_TIME
    # trainIn is a clock time, expected is cafe minutes; a 00:30 train on a 15:30 day is 1470.
    train = visit["trainIn"] + DAY * ((visit["expected"] - visit["trainIn"]) // DAY)
    return cafe_minutes(now) >= train


def came_minute(day, now):
    """When they came, in cafe minutes from the start of the visit's own day, like `expected`."""
    return cafe_minutes(now) + DAY * (cafe_today(now) - date.fromisoformat(day)).days


def is_on_time(came_at, expected):
    """Did they come within ON_TIME minutes of the time on the board? js/visits.js checks the same."""
    return type(came_at) is int and abs(came_at - expected) <= ON_TIME


def counts_csv(rows):
    """Counts only, for a spreadsheet. A blank cell means a day closed before we kept that number."""
    cell = lambda v: "" if v is None else str(v)
    return "\n".join([COUNTS_HEADER, *(",".join(cell(row[c]) for c in COLUMNS) for row in rows)]) + "\n"


def between_trains(v):
    """A visit happens after its train gets in and before its train home. The train in is the last one before the
    expected time, as train_arrived() counts it (00:30 belongs to that cafe night, an overnight stay's 22:40 to the
    evening before), and the train home is the first one after that. "Here at 08:20" from a 21:40 train with a
    23:20 train home is refused: the cafe could say "they came" before any train got in. js/visits.js agrees."""
    train = v["expected"] - (v["expected"] - v["trainIn"]) % DAY
    return train + (v["trainHome"] - v["trainIn"]) % DAY >= v["expected"]


def is_visit(v):
    """Is this really a visit, with nothing missing and nothing extra? js/visits.js checks the same."""
    def whole(n, low, high):
        return type(n) is int and low <= n <= high  # in Python, True would also count as 1

    def looks(text, pattern):
        return type(text) is str and re.fullmatch(pattern, text, re.ASCII) is not None

    if type(v) is not dict or set(v) != {"id", "place", "date", "people", "expected", "trainIn", "trainHome", "demo"}:
        return False
    if all(type(v.get(k)) is int for k in ("expected", "trainIn", "trainHome")) and not between_trains(v):
        return False
    if not (looks(v["id"], r"[0-9a-f]{32}") and looks(v["place"], r"[a-z0-9-]{1,60}") and looks(v["date"], r"\d{4}-\d{2}-\d{2}")):
        return False
    try:
        date.fromisoformat(v["date"])
    except ValueError:
        return False
    return (whole(v["people"], 1, MOST_PEOPLE) and whole(v["expected"], DAY_ENDS, DAY_ENDS + DAY - 1)
            and whole(v["trainIn"], 0, DAY - 1) and whole(v["trainHome"], 0, DAY - 1) and type(v["demo"]) is bool)


# Invisible characters that could hide text or turn it round: removed. (Arabic needs the joiners, U+200C and U+200D, so they stay.)
HIDDEN = re.compile("[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]")
SPACES = re.compile("[\\s\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+")


def clean_note(text, most=NOTE_MOST):
    """What somebody typed as plain text: no control characters, one space between words, at most `most`
    characters (the owner's short line: NOTE_MOST). None if it is not text or is too long. js/visits.js does the same."""
    if type(text) is not str or any(0xD800 <= ord(c) <= 0xDFFF for c in text):  # half an emoji is not text
        return None
    text = "".join(" " if unicodedata.category(c) == "Cc" else c for c in HIDDEN.sub("", text))
    text = SPACES.sub(" ", text).strip(" ")
    return text if len(text) <= most else None


def owner_say(body):
    """What an owner sends: {"status": "open" | "busy" | "closed", "note": "..."}, the note optional.
    (status, note), or None if anything is wrong or extra. js/visits.js checks the same."""
    if type(body) is not dict or not {"status"} <= set(body) <= {"status", "note"}:
        return None
    note = clean_note(body.get("note", ""))
    if body["status"] not in STATUSES or type(body["status"]) is not str or note is None:
        return None
    return body["status"], note


LONG_NUMBER = re.compile(r"[0-9٠-٩][0-9٠-٩ +()-]{4,}[0-9٠-٩]")  # what looks like a phone number


def visitor_feedback(body):
    """A visitor's "Did this plan help?": {"helped": true | false, "words": "...", "date": "YYYY-MM-DD", "station": "id"},
    the words optional. No name, no id, no time of day. Anything that looks like a phone number is taken out of the
    words. (date, station, helped, words), or None if anything is wrong or extra. js/feedback.js checks the same."""
    if type(body) is not dict or not {"helped", "date", "station"} <= set(body) <= {"helped", "words", "date", "station"}:
        return None
    words = body.get("words", "")
    if type(words) is not str or len(words) > WORDS_MOST:
        return None
    words = clean_note(LONG_NUMBER.sub("…", words), WORDS_MOST)
    if type(body["helped"]) is not bool or words is None:
        return None
    if type(body["date"]) is not str or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", body["date"], re.ASCII):
        return None
    try:
        date.fromisoformat(body["date"])
    except ValueError:
        return None
    if type(body["station"]) is not str or not re.fullmatch(r"[a-z0-9-]{1,40}", body["station"]):
        return None
    return body["date"], body["station"], int(body["helped"]), words


class Book:
    """All the visits. `clock` can be swapped in the tests."""

    def __init__(self, file, places_file, clock=time.time):
        self.file, self.places_file, self.clock = file, places_file, clock
        self.tidied = None  # the last day we tidied up
        self.scans = Patience(proof.TRIES)
        self.answers_today = [None, 0]  # "Did this plan help?": the day, and how many answers it has had
        file.parent.mkdir(parents=True, exist_ok=True)
        self.put_aside_if_damaged()
        with closing(self.open()) as db, db:
            db.executescript(TABLES)
            for table, columns in ADDED.items():
                have = {row["name"] for row in db.execute(f"PRAGMA table_info({table})")}
                for column in columns:
                    if column.split()[0] not in have:
                        db.execute(f"ALTER TABLE {table} ADD COLUMN {column}")

    def put_aside_if_damaged(self):
        """A damaged file must not take the whole site down: it is kept under another name, and we start a new one."""
        if not self.file.exists():
            return
        try:
            with closing(self.open()) as db:
                damage = db.execute("PRAGMA quick_check(1)").fetchone()[0]
        except sqlite3.OperationalError:
            return  # busy, or a full disk: that is not damage
        except sqlite3.DatabaseError as error:
            damage = str(error)
        if damage == "ok":
            return
        mark = datetime.fromtimestamp(self.clock(), timezone.utc).strftime("damaged-%Y%m%d-%H%M%S")
        for end in ("", "-wal", "-shm", "-journal"):
            part = self.file.with_name(self.file.name + end)
            if part.exists():
                part.rename(self.file.with_name(f"{self.file.name}.{mark}{end}"))
        print(f"The visits file is damaged ({damage}). It is kept as {self.file.name}.{mark}, and a new one was started.", file=sys.stderr, flush=True)

    def open(self):
        db = sqlite3.connect(self.file, timeout=10)
        db.row_factory = sqlite3.Row
        return db

    def places(self):
        return {p["id"]: p for p in json.loads(self.places_file.read_text("utf-8"))["places"]}

    def stations(self):
        return {s["id"] for s in json.loads(self.places_file.with_name("stations.json").read_text("utf-8"))["stations"]}

    def close_old_days(self, db):
        """Turn finished days into totals, and delete the visits themselves."""
        today = cafe_today(self.clock()).isoformat()
        # A NULL (a day closed before we kept arrivals) stays NULL: half a count would be worse than none.
        db.execute(f"""INSERT INTO days ({", ".join(COLUMNS)}) {TOTALS} AND date < :today GROUP BY date, place
                       ON CONFLICT (date, place) DO UPDATE SET {", ".join(f"{c} = {c} + excluded.{c}" for c in COLUMNS[2:])}""",
                   {"today": today, "near": ON_TIME})
        db.execute("DELETE FROM visits WHERE date < ?", (today,))  # demo visits too

    def tidy(self):
        """Everything that was only for a day goes when that day ends, even if nobody opens the app (serve.py, every ten minutes)."""
        today = cafe_today(self.clock()).isoformat()
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            self.close_old_days(db)
            for table in ("says", "ready", "rideAsks"):
                db.execute(f"DELETE FROM {table} WHERE date < ?", (today,))

    # ---------- boards and their keys ----------

    def new_board(self, place):
        """Makes the secret key for a place's board. An older key, and any audience QR code, stop working."""
        if place not in self.places():
            raise Problem(404)
        key = secrets.token_urlsafe(24)
        with closing(self.open()) as db, db:
            db.execute("""INSERT INTO boards (place, key) VALUES (?, ?)
                          ON CONFLICT (place) DO UPDATE SET key = excluded.key, door = NULL, doorUntil = NULL, proofSecret = NULL""", (place, scramble(key)))
        return key

    def owner_yes(self, place):
        """The owner has really said yes: visitors can send to this place from now on. Gives the new key for its board."""
        key = self.new_board(place)
        with closing(self.open()) as db, db:
            db.execute("UPDATE boards SET agreed = ? WHERE place = ?", (cafe_today(self.clock()).isoformat(), place))
        return key

    def owner_no(self, place):
        """The owner changed their mind: nothing more can be sent, and the board's link stops working."""
        if place not in self.places():
            raise Problem(404)
        with closing(self.open()) as db, db:
            db.execute("DELETE FROM boards WHERE place = ?", (place,))
            db.execute("DELETE FROM says WHERE place = ?", (place,))
            db.execute("DELETE FROM ready WHERE place = ?", (place,))

    def check_key(self, db, place, key):
        row = db.execute("SELECT key FROM boards WHERE place = ?", (place,)).fetchone()
        if not row or not hmac.compare_digest(row["key"], scramble(key)):
            raise Problem(403)

    def boards(self, db):
        """The places that can receive a visit: the owner agreed, and their board has been made."""
        made = {row["place"]: row["agreed"] for row in db.execute("SELECT place, agreed FROM boards")}
        return sorted(id for id, p in self.places().items() if id in made and (p.get("ownerAgreed") is True or made[id]))

    def receiving(self):
        with closing(self.open()) as db:
            return self.boards(db)

    def check_door(self, db, place, door):
        """An audience tap needs the short code from the QR code the owner is showing, while it still works."""
        row = db.execute("SELECT door, doorUntil FROM boards WHERE place = ?", (place,)).fetchone()
        # compared as bytes: a header can hold any character, and compare_digest refuses non-ASCII text
        if not row or not row["door"] or row["doorUntil"] < self.clock() or not hmac.compare_digest(row["door"].encode(), str(door).encode()):
            raise Problem(403)

    # ---------- audience mode, for a live demo ----------

    def audience(self, place, key, open):
        """The owner shows (or hides) a QR code that lets an audience send demo taps for STAGE_MINUTES.
        Showing it again keeps the same code, so a QR code already on a screen keeps working."""
        if type(open) is not bool:
            raise Problem(400)
        now = self.clock()
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            self.check_key(db, place, key)
            if not open:
                db.execute("UPDATE boards SET door = NULL, doorUntil = NULL WHERE place = ?", (place,))
                return None
            row = db.execute("SELECT door, doorUntil FROM boards WHERE place = ?", (place,)).fetchone()
            # A short code that only works for half an hour, for one place, and only for demo taps; so it is kept as it is.
            door = row["door"] if row["door"] and row["doorUntil"] >= now else secrets.token_urlsafe(9)
            until = now + STAGE_MINUTES * 60
            db.execute("UPDATE boards SET door = ?, doorUntil = ? WHERE place = ?", (door, until, place))
            return {"door": door, "until": int(until * 1000)}

    # ---------- what owners say about today: open, busy or closed ----------

    def tell(self, place, key, body):
        """The owner says how today is. It is for this cafe day only: at 4 in the morning it is gone."""
        said = owner_say(body)
        if said is None:
            raise Problem(400)
        today, at = cafe_today(self.clock()).isoformat(), int(self.clock() * 1000)
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            self.check_key(db, place, key)
            db.execute("DELETE FROM says WHERE date < ?", (today,))
            db.execute("""INSERT INTO says (place, date, status, note, at) VALUES (?, ?, ?, ?, ?)
                          ON CONFLICT (place) DO UPDATE SET date = excluded.date, status = excluded.status,
                            note = excluded.note, at = excluded.at""", (place, today, *said, at))
        return {"status": said[0], "note": said[1], "at": at}

    def said_today(self, db, place=None):
        today = cafe_today(self.clock()).isoformat()
        rows = db.execute("SELECT place, status, note, at FROM says WHERE date = ? AND (? IS NULL OR place = ?)", (today, place, place))
        return {row["place"]: {"status": row["status"], "note": row["note"], "at": row["at"]} for row in rows}

    def says(self):
        """Today's word from every place visitors can send to. Public: the owner chose to publish it."""
        with closing(self.open()) as db:
            boards = set(self.boards(db))
            return {place: said for place, said in self.said_today(db).items() if place in boards}

    def own_say(self, place):
        """What this board itself said today, or None. Only after check_key."""
        with closing(self.open()) as db:
            return self.said_today(db, place).get(place)

    # ---------- "We're ready": one answer for everybody on a train ----------

    def set_ready(self, place, key, body):
        """The cafe tells everyone coming off one of today's trains that it is ready for them (or takes it back):
        {"train": minutes, "ready": true | false}. Only for a train that somebody has said they are coming on."""
        if type(body) is not dict or set(body) != {"train", "ready"} or type(body["train"]) is not int or type(body["ready"]) is not bool:
            raise Problem(400)
        today, train = cafe_today(self.clock()).isoformat(), body["train"]
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            self.check_key(db, place, key)
            db.execute("DELETE FROM ready WHERE date < ?", (today,))
            if not body["ready"]:
                db.execute("DELETE FROM ready WHERE place = ? AND date = ? AND train = ?", (place, today, train))
                return
            if not db.execute(f"SELECT 1 FROM visits WHERE place = ? AND date = ? AND {READY_KEY} = ? AND NOT cancelled",
                              (place, today, train)).fetchone():
                raise Problem(404)
            db.execute("INSERT OR IGNORE INTO ready (place, date, train) VALUES (?, ?, ?)", (place, today, train))

    def ready_trains(self, place):
        """Today's trains this board has answered. Only after check_key."""
        today = cafe_today(self.clock()).isoformat()
        with closing(self.open()) as db:
            return [row["train"] for row in db.execute("SELECT train FROM ready WHERE place = ? AND date = ? ORDER BY train", (place, today))]

    # ---------- for visitors ----------

    def send(self, visit, door=None, fresh=anybody):
        """Adds a visit, or replaces the one with the same secret number.
        A demo visit (demo: true) is an audience tap: only for today, and only with the code from the owner's QR code.
        `fresh` is asked about every tap that is new to this board, and may refuse it."""
        if not is_visit(visit):
            raise Problem(400)
        today = cafe_today(self.clock())
        day = date.fromisoformat(visit["date"])
        if not today <= day <= today + timedelta(days=FURTHEST) or (visit["demo"] and day != today):
            raise Problem(400)
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            self.close_old_days(db)
            if visit["place"] not in self.boards(db):
                raise Problem(404)
            if visit["demo"]:
                self.check_door(db, visit["place"], door)
            old = db.execute("SELECT * FROM visits WHERE id = ?", (visit["id"],)).fetchone()  # perhaps cancelled: then it is back
            if old and old["came"]:
                raise Problem(409)  # too late to change it: they are here
            if old and bool(old["demo"]) != visit["demo"]:
                raise Problem(400)  # a demo tap never turns into a real one, or back
            most = MOST_ON_STAGE if visit["demo"] else MOST_A_DAY  # cancelled taps count too, so cancelling cannot make room
            moved = not old or (old["place"], old["date"]) != (visit["place"], visit["date"])  # new to this board on this day
            if moved and db.execute("SELECT COUNT(*) FROM visits WHERE place = ? AND date = ? AND demo = ?",
                                      (visit["place"], visit["date"], visit["demo"])).fetchone()[0] >= most:
                raise Problem(429)
            if not visit["demo"] and (moved or (old["trainIn"], by_car(old)) != (visit["trainIn"], by_car(visit))) and db.execute(
                    f"SELECT COUNT(*) FROM visits WHERE place = ? AND date = ? AND {READY_KEY} = ? AND demo = 0",
                    (visit["place"], visit["date"], visit["trainIn"] + (DAY if by_car(visit) else 0))).fetchone()[0] >= MOST_A_TRAIN:
                raise Problem(429)
            if moved and not visit["demo"]:
                fresh(f"visits/{visit['place']}")
            db.execute("""INSERT INTO visits (id, place, date, people, expected, trainIn, trainHome, firstExpected, demo)
                          VALUES (:id, :place, :date, :people, :expected, :trainIn, :trainHome, :expected, :demo)
                          ON CONFLICT (id) DO UPDATE SET place = :place, date = :date, people = :people,
                            expected = :expected, trainIn = :trainIn, trainHome = :trainHome, cancelled = 0,
                            firstExpected = CASE WHEN place = :place AND date = :date THEN firstExpected ELSE :expected END""", visit)
            if old:
                self.nobody_left(db, old)

    def nobody_left(self, db, old):
        """The last group for a "We're ready" has cancelled or moved: the answer goes too, so the next group waits for its own."""
        key = old["trainIn"] + (DAY if by_car(old) else 0)
        db.execute(f"""DELETE FROM ready WHERE place = ? AND date = ? AND train = ? AND NOT EXISTS
                       (SELECT 1 FROM visits WHERE place = ? AND date = ? AND {READY_KEY} = ? AND NOT cancelled)""",
                   (old["place"], old["date"], key) * 2)

    def cancel(self, id):
        """Off the board at once. The tap itself stays until the day's totals are made, because
        evidence/test-plan.md counts a cancelled tap as a tap that did not come."""
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute("SELECT * FROM visits WHERE id = ?", (id,)).fetchone()
            if row and row["came"]:
                raise Problem(409)
            db.execute("UPDATE visits SET cancelled = 1 WHERE id = ?", (id,))
            if row:
                self.nobody_left(db, row)

    def status(self, id):
        """The phone asks whether the cafe has marked it as here, and whether the cafe is ready for its train.
        Its secret number is enough."""
        with closing(self.open()) as db:
            row = db.execute(f"""SELECT came, EXISTS (SELECT 1 FROM ready r WHERE r.place = v.place AND r.date = v.date AND r.train = {READY_KEY}) AS ready
                                FROM visits v WHERE id = ? AND NOT cancelled""", (id,)).fetchone()
            if not row:
                raise Problem(404)
            return {"came": bool(row["came"]), "ready": bool(row["ready"])}

    # ---------- for the cafe, with its key ----------

    def look(self, place, key):
        """What the board shows. The visitor's secret number is never in it."""
        today = cafe_today(self.clock()).isoformat()
        with closing(self.open()) as db, db:
            self.check_key(db, place, key)
            if self.tidied != today:  # the first look of a new day
                self.close_old_days(db)
                self.tidied = today
            rows = db.execute("""SELECT key, date, people, expected, trainIn, trainHome, came, cameAt, demo, scanned FROM visits
                                 WHERE place = ? AND date >= ? AND NOT cancelled ORDER BY date, expected, key""", (place, today))
            return [{**row, "came": bool(row["came"]), "demo": bool(row["demo"]), "scanned": bool(row["scanned"])} for row in map(dict, rows)]

    def mark(self, place, key, number, came):
        if type(number) is not int or type(came) is not bool or not 0 < number < 2 ** 53:
            raise Problem(400)
        with closing(self.open()) as db, db:
            self.check_key(db, place, key)
            row = db.execute("SELECT date, expected, trainIn, trainHome, came FROM visits WHERE key = ? AND place = ? AND NOT cancelled",
                             (number, place)).fetchone()
            if not row:
                raise Problem(404)
            if came == bool(row["came"]):
                return  # pressed twice: the first press keeps its time
            now = self.clock()
            # The cafe cannot welcome someone whose train has not arrived yet. Undoing a mistake is always allowed.
            if came and not train_arrived(dict(row), now):
                raise Problem(425)
            # Taken back: the guest's scan goes too, so what the cafe taps after that is only the cafe's word.
            # A tap in the same moment as a scan must not lose the scan, so only taking it back clears it.
            db.execute("UPDATE visits SET came = ?, cameAt = ?, scanned = CASE WHEN ? THEN scanned END WHERE key = ? AND place = ?", (came, came_minute(row["date"], now) if came else None, came, number, place))

    # ---------- the guest's own scan (proof.py) ----------

    def live_code(self, place, key):
        """The code on the cafe's screen for the next half minute. Only for the board's key."""
        with closing(self.open()) as db, db:
            self.check_key(db, place, key)
            made = db.execute("SELECT proofSecret FROM boards WHERE place = ?", (place,)).fetchone()[0]
            if not made:  # two screens may ask at once: whoever is first, both get the same one
                db.execute("UPDATE boards SET proofSecret = ? WHERE place = ? AND proofSecret IS NULL", (secrets.token_hex(32), place))
                made = db.execute("SELECT proofSecret FROM boards WHERE place = ?", (place,)).fetchone()[0]
        return proof.code_now(made, place, self.clock())

    def here(self, id, body, fresh=anybody):
        """A guest's phone scanned the code on the cafe's screen: the visit with this secret number, and no other, is
        marked as here. The same rules as mark(). Scanning again changes nothing. If the cafe tapped first, its minute stays."""
        if type(body) is not dict or set(body) != {"code"} or not proof.is_code(body["code"]):
            raise Problem(400)
        fresh("here", proof.FROM_ONE_ADDRESS)
        if not self.scans.allows(id):  # right or wrong, so nobody can try codes
            raise Problem(429)
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute("""SELECT v.place, v.date, v.expected, v.trainIn, v.trainHome, v.came, v.scanned, b.proofSecret
                                FROM visits v LEFT JOIN boards b ON b.place = v.place WHERE v.id = ? AND NOT v.cancelled""", (id,)).fetchone()
            if not row:
                raise Problem(404)
            now = self.clock()
            if not row["proofSecret"] or not proof.is_live(row["proofSecret"], row["place"], body["code"], now):
                raise Problem(403)
            if row["date"] < cafe_today(now).isoformat():
                raise Problem(404)  # its day is over
            if row["came"] and row["scanned"]:
                return
            if not row["came"] and not train_arrived(dict(row), now):
                raise Problem(425)
            db.execute("UPDATE visits SET scanned = 1, cameAt = CASE WHEN came THEN cameAt ELSE ? END, came = 1 WHERE id = ?",
                       (came_minute(row["date"], now), id))

    def counts(self, place, key):
        """One line for each day: how many taps, how many people that is, how many came, and how many came on time."""
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            self.check_key(db, place, key)
            return self.totals(db, place)

    def feedback(self, body, fresh=anybody):
        """Keeps one visitor's answer to "Did this plan help?"."""
        answer = visitor_feedback(body)
        if answer is None:
            raise Problem(400)
        if answer[1] not in self.stations():
            raise Problem(400)
        if abs((date.fromisoformat(answer[0]) - cafe_today(self.clock())).days) > 366:
            raise Problem(400)
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            today = cafe_today(self.clock()).isoformat()
            if self.answers_today[0] != today:
                self.answers_today = [today, 0]
            if self.answers_today[1] >= ANSWERS_A_DAY:
                raise Problem(429)
            fresh("feedback")
            db.execute("INSERT INTO feedback (date, station, helped, words) VALUES (?, ?, ?, ?)", answer)
            self.answers_today[1] += 1

    def review(self, id, body):
        """Keeps one guest's review: {"liked": true, "about": ["food"]}. Only for a visit the cafe marked as here, once,
        until its day ends. The review does not say which visit it came from."""
        if type(body) is not dict or set(body) != {"liked", "about"} or type(body["liked"]) is not bool or type(body["about"]) is not list:
            raise Problem(400)
        about = body["about"]
        if any(type(a) is not str or a not in REVIEW_ABOUT for a in about) or len(set(about)) != len(about):
            raise Problem(400)
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute("SELECT place, date, came, reviewed FROM visits WHERE id = ? AND date = ? AND NOT cancelled AND NOT demo",
                             (id, cafe_today(self.clock()).isoformat())).fetchone()
            if not row or not row["came"]:
                raise Problem(404)
            if row["reviewed"]:
                raise Problem(409)
            db.execute("UPDATE visits SET reviewed = 1 WHERE id = ?", (id,))
            db.execute("INSERT INTO reviews (date, place, liked, about) VALUES (?, ?, ?, ?)", (row["date"], row["place"], body["liked"], ",".join(about)))

    def reviews(self, place=None):
        """{place: {"n", "liked", "good": {"food": 2}}} for every place visitors can send to, once it has REVIEWS_FROM.
        New ones wait for a complete group: shown one by one, a cafe could match each to the guest it has just marked.
        For one place's own board (only after check_key) also "better": what guests who were not happy tapped."""
        since = (cafe_today(self.clock()) - timedelta(days=REVIEW_DAYS)).isoformat()
        found = {}
        with closing(self.open()) as db:
            shown = {place} if place else set(self.boards(db))
            rows = [r for r in db.execute("SELECT place, liked, about FROM reviews WHERE date >= ? ORDER BY rowid", (since,)) if r["place"] in shown]
            room = {p: n - n % REVIEWS_FROM for p, n in Counter(r["place"] for r in rows).items()}
            for row in rows:
                if not room[row["place"]]:
                    continue  # waits for its group
                room[row["place"]] -= 1
                one = found.setdefault(row["place"], {"n": 0, "liked": 0, "good": {}, "better": {}})
                one["n"] += 1
                one["liked"] += row["liked"]
                tally = one["good" if row["liked"] else "better"]
                for what in filter(None, row["about"].split(",")):
                    tally[what] = tally.get(what, 0) + 1
        if place:
            return found.get(place)
        return {p: {k: v for k, v in r.items() if k != "better"} for p, r in found.items()}

    def things(self, db):
        """What visitors typed that is not on our short list, as the AI named it (reader.py): {id: row}. Hidden ones too."""
        return {row["id"]: dict(row) for row in db.execute("SELECT id, en, ar, kind, hidden FROM wish_things ORDER BY date DESC, id")}

    def known_things(self):
        """{id: English name} of what is already on the list, so the same thing is counted once, not under two names."""
        with closing(self.open()) as db:
            return {id: t["en"] for id, t in list(self.things(db).items())[:300]}

    def wish_things(self, station, found):
        """Counts what one typed sentence was about. `found`: [{"id": known or None, "en", "ar", "kind"}] from reader.py. The
        sentence itself is never here. Answers with what was counted: [{"what"}] or [{"what", "name", "kind"}]."""
        if type(station) is not str or station not in self.stations():
            raise Problem(400)
        local = datetime.fromtimestamp(self.clock(), timezone.utc) + timedelta(hours=4)
        day, added, full = local.date().isoformat(), [], False
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            things = self.things(db)
            by_name = {t["en"].casefold(): id for id, t in things.items()} | {t["ar"]: id for id, t in things.items()}
            for one in found[:WISHES_AT_ONCE]:
                what = one["id"] if one["id"] in WISHES or one["id"] in things else by_name.get(one["en"].casefold()) or by_name.get(one["ar"])
                if any(a["what"] == what for a in added) or (what in things and things[what]["hidden"]):
                    continue
                if db.execute("SELECT COUNT(*) FROM wishes WHERE date = ?", (day,)).fetchone()[0] >= WISHES_A_DAY:
                    full = True
                    break
                if what is None:
                    if db.execute("SELECT COUNT(*) FROM wish_things WHERE date = ?", (day,)).fetchone()[0] >= THINGS_A_DAY:
                        full = True
                        continue
                    what = "t-" + secrets.token_hex(6)
                    things[what] = {"en": one["en"], "ar": one["ar"], "kind": one["kind"], "hidden": 0}
                    by_name[one["en"].casefold()] = by_name[one["ar"]] = what
                    db.execute("INSERT INTO wish_things (id, date, en, ar, kind) VALUES (?, ?, ?, ?, ?)", (what, day, one["en"], one["ar"], one["kind"]))
                elif db.execute("SELECT COUNT(*) FROM wishes WHERE date = ? AND station = ? AND what = ?", (day, station, what)).fetchone()[0] >= WISHES_ALIKE:
                    full = True
                    continue
                db.execute("INSERT INTO wishes (date, hour, station, what) VALUES (?, ?, ?, ?)", (day, local.hour, station, what))
                added.append({"what": what, **self.thing(things.get(what))})
        if full and not added:
            raise Problem(429)
        return added

    @staticmethod
    def thing(row):
        return {"name": {"en": row["en"], "ar": row["ar"]}, "kind": row["kind"]} if row else {}

    def hide_thing(self, name, hidden=True):
        """Takes one typed thing off every list, or puts it back. For whoever runs the server. Answers how many it was."""
        with closing(self.open()) as db, db:
            return db.execute("UPDATE wish_things SET hidden = ? WHERE id = ? OR lower(en) = lower(?) OR ar = ?", (int(hidden), name, name, name)).rowcount

    def wish(self, body):
        """Keeps one "I couldn't find...": {"station": "liwa", "what": "coffee"}, nothing else. The day and the hour
        come from our own clock (UAE time), so a visitor sends no time, and nothing about who they are."""
        if type(body) is not dict or set(body) != {"station", "what"} or body["what"] not in WISHES:
            raise Problem(400)
        if type(body["station"]) is not str or body["station"] not in self.stations():
            raise Problem(400)
        local = datetime.fromtimestamp(self.clock(), timezone.utc) + timedelta(hours=4)
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            if db.execute("SELECT COUNT(*) FROM wishes WHERE date = ?", (local.date().isoformat(),)).fetchone()[0] >= WISHES_A_DAY:
                raise Problem(429)
            if db.execute("SELECT COUNT(*) FROM wishes WHERE date = ? AND station = ? AND what = ?",
                          (local.date().isoformat(), body["station"], body["what"])).fetchone()[0] >= WISHES_ALIKE:
                raise Problem(429)
            db.execute("INSERT INTO wishes (date, hour, station, what) VALUES (?, ?, ?, ?)",
                       (local.date().isoformat(), local.hour, body["station"], body["what"]))

    def wishes(self):
        """What visitors could not find in the last WISH_DAYS days, as counts: public, for owners and young sellers.
        Something typed also has its `name` in both languages and its `kind`.
        [{"station", "what", "n", "days", "hours": {"13": 2, ...}}], most asked first. `days`: on how many days somebody tapped it.
        These are taps, not people: we cannot tell one visitor from another."""
        local = datetime.fromtimestamp(self.clock(), timezone.utc) + timedelta(hours=4)
        since = (local.date() - timedelta(days=WISH_DAYS - 1)).isoformat()
        found, stations = {}, self.stations()
        with closing(self.open()) as db:
            things = {id: t for id, t in self.things(db).items() if not t["hidden"]}
            for row in db.execute("SELECT station, what, hour, COUNT(*) AS n FROM wishes WHERE date >= ? GROUP BY station, what, hour", (since,)):
                if row["station"] not in stations or (row["what"] not in WISHES and row["what"] not in things):
                    continue  # kept in the file, never shown: these words are on a public page
                one = found.setdefault((row["station"], row["what"]), {"station": row["station"], "what": row["what"], "n": 0, "days": 1, "hours": {},
                                                                          **self.thing(things.get(row["what"]))})
                one["n"] += row["n"]
                one["hours"][str(row["hour"])] = row["n"]
            for row in db.execute("SELECT station, what, COUNT(DISTINCT date) AS days FROM wishes WHERE date >= ? GROUP BY station, what", (since,)):
                if (row["station"], row["what"]) in found:
                    found[(row["station"], row["what"])]["days"] = row["days"]
        return sorted(found.values(), key=lambda w: (-w["n"], w["station"], w["what"]))

    def numbers(self):
        """The public counts (numbers.html): only totals, never one cafe's."""
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            cafes = len(self.boards(db))
            days = self.totals(db)
            answers, helped = db.execute("SELECT COUNT(*), COALESCE(SUM(helped), 0) FROM feedback").fetchone()
        with_taps = {row["place"] for row in days}
        visits = {"taps": sum(r["expected"] + (r["cancelled"] or 0) for r in days), "came": sum(r["arrived"] or 0 for r in days)}
        return {"cafes": cafes, "visits": visits if len(with_taps) >= CAFES_FOR_TOTALS else None, "visitsFrom": CAFES_FOR_TOTALS,
                "wishes": sum(w["n"] for w in self.wishes()), "days": WISH_DAYS,
                "answers": answers, "helped": helped}

    def visits_of(self, place):
        """A board's groups in the order they came in, for whoever runs the server: made-up ones stand together."""
        with closing(self.open()) as db:
            return [dict(row) for row in db.execute("""SELECT key, date, people, expected, trainIn, came, cancelled FROM visits
                                                       WHERE place = ? ORDER BY key""", (place,))]

    def remove_visits(self, place, first, last):
        """Takes made-up groups off a board, by their numbers. They are not counted as taps. Nobody the cafe marked as here goes."""
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            gone = db.execute("SELECT * FROM visits WHERE place = ? AND key BETWEEN ? AND ? AND NOT came", (place, first, last)).fetchall()
            db.executemany("DELETE FROM visits WHERE key = ?", [(row["key"],) for row in gone])
            for row in gone:
                self.nobody_left(db, row)
            return len(gone)

    def all_feedback(self):
        """Every answer, for whoever runs the server (python serve.py --feedback)."""
        with closing(self.open()) as db:
            return [dict(row) for row in db.execute("SELECT date, station, helped, words FROM feedback ORDER BY date")]

    def all_counts(self):
        """Every place's lines, for whoever runs the server (python serve.py --counts)."""
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            return self.totals(db)

    def totals(self, db, place=None):
        self.close_old_days(db)
        which = "place = :place" if place else "1"
        rows = db.execute(f"""SELECT {", ".join(COLUMNS)} FROM days WHERE {which} UNION ALL
                              {TOTALS} AND {which} GROUP BY date, place ORDER BY date, place""", {"place": place, "near": ON_TIME})
        return [dict(row) for row in rows]


# If somebody ever got hold of the file, they would still not have the keys.
class Rooms:
    """A live demo in front of people: they scan the code on stage.html, and their taps reach that one screen.
    It is all made up (the example cafe), kept in memory only while the screen is open, and never counted.
    The screen that opens a room gives it a key of its own. Only that screen can see the taps, send the train off,
    answer the phones or empty the room, and it is never told to wait. The code on the wall is public, so what a
    phone may do is small: one tap for up to ROOM_PEOPLE, on the demo's own train, and only for itself.

    Nobody is counted by where they come from: a hall shares one Wi-Fi, and behind our proxy an address can be made
    up. A real phone goes on asking how far the train is, and junk does not. So a tap is `new` until its phone has
    asked once, and only then is it `on` the train, where the screen sees it. Junk only ever pushes out junk."""

    STEPS = ("boarding", "left", "ready")  # what the phones are told: on the train, on the cafe's board, the cafe is ready

    def __init__(self, clock):
        self.clock, self.rooms, self.lock = clock, {}, threading.Lock()

    def tidy(self):
        now = self.clock()
        for name in [n for n, r in self.rooms.items() if now - r["asked"] > ROOM_KEPT]:
            del self.rooms[name]

    def mine(self, name, key):
        """The room, for the screen that opened it."""
        self.tidy()
        room = self.rooms.get(name)
        if not room:
            raise Problem(404)
        if not hmac.compare_digest(room["key"], scramble(key)):
            raise Problem(403)
        return room

    def open(self, name, key, trip):
        """A big screen shows its code: {"place", "date", "train"} is the one train its phones can get on."""
        whole = type(trip) is dict and set(trip) == {"place", "date", "train"}
        if not whole or type(trip["place"]) is not str or type(trip["date"]) is not str or type(trip["train"]) is not int or len(trip["place"]) > 60:
            raise Problem(400)
        with self.lock:
            self.tidy()
            if name not in self.rooms:
                # Never full for a real screen: a room nobody is in, that no screen keeps asking about, makes way first.
                while len(self.rooms) >= ROOMS_MOST:
                    # A screen that has been up for a while (it asks about once a second) goes last, even while nobody is on:
                    # the code on a wall must not be pushed out by new rooms with a made-up phone in each.
                    del self.rooms[min(self.rooms, key=lambda n: (self.rooms[n]["looks"] >= ROOM_WATCHED, len(self.rooms[n]["on"]), self.rooms[n]["looks"]))]
                self.rooms[name] = {"new": {}, "on": {}, "heard": {}, "off": {}, "step": "boarding", "key": scramble(key), "trip": trip, "looks": 0}
                self.rooms[name]["asked"] = self.clock()
            return self.seen(self.mine(name, key))

    def look(self, name, key):
        """The big screen asks who has tapped. Asking keeps the room open."""
        with self.lock:
            return self.seen(self.mine(name, key))

    def seen(self, room):
        room["asked"] = self.clock()
        room["looks"] += 1
        # never a phone's own secret number: only a name for it that cannot be turned back
        return {"visits": [{**v, "id": scramble(v["id"])[:32]} for v in room["on"].values()], "step": room["step"]}

    def send(self, name, visit):
        if not is_visit(visit) or not visit["demo"] or visit["people"] > ROOM_PEOPLE:
            raise Problem(400)
        with self.lock:
            self.tidy()
            room = self.rooms.get(name)
            if not room:
                raise Problem(404)
            if {"place": visit["place"], "date": visit["date"], "train": visit["trainIn"]} != room["trip"]:
                raise Problem(400)
            if visit["id"] in room["off"]:
                raise Problem(410)
            if visit["id"] in room["on"]:
                room["on"][visit["id"]] = visit
                return
            if visit["id"] not in room["new"] and len(room["new"]) >= ROOM_NEW:
                del room["new"][next(iter(room["new"]))]  # the oldest
            room["new"][visit["id"]] = visit
            if sum(len(r["new"]) for r in self.rooms.values()) > ROOMS_NEW:
                fullest = max(self.rooms.values(), key=lambda r: len(r["new"]))["new"]
                del fullest[next(iter(fullest))]

    def get_on(self, room, id):
        """The phone asked, so it is a real one. In a full demo the one that has been silent longest makes way: if it
        was only in a pocket, it gets back on by itself."""
        now = self.clock()
        if id in room["new"]:
            if len(room["on"]) >= ROOM_MOST:
                silent = min(room["on"], key=room["heard"].get)
                if now - room["heard"][silent] <= ROOM_SILENT:
                    return
                del room["on"][silent], room["heard"][silent]
            room["on"][id] = room["new"].pop(id)
        room["heard"][id] = now

    def step(self, name, key, body):
        """The big screen moves everybody on: {"step": "boarding" | "left" | "ready"}. Back to boarding empties the room."""
        if type(body) is not dict or set(body) != {"step"} or body["step"] not in self.STEPS:
            raise Problem(400)
        with self.lock:
            room = self.mine(name, key)
            room["step"] = body["step"]
            if body["step"] == "boarding":
                room["off"].update(dict.fromkeys([*room["new"], *room["on"]]))
                for id in list(room["off"])[:-ROOM_OFF]:
                    del room["off"][id]  # the oldest
                room["new"], room["on"], room["heard"] = {}, {}, {}

    def follow(self, name, id):
        """A phone asks how far the demo is, and how many people are on the train with it. 410: the demo started
        again. 404: we don't know it, so our server started again, and the phone gets back on by itself."""
        with self.lock:
            self.tidy()
            room = self.rooms.get(name)
            if room and id in room["off"]:
                raise Problem(410)
            if not room or (id not in room["new"] and id not in room["on"]):
                raise Problem(404)
            self.get_on(room, id)
            return {"step": room["step"], "people": sum(v["people"] for v in room["on"].values())}

    def cancel(self, name, id):
        with self.lock:
            if name in self.rooms:
                for part in ("new", "on", "heard"):
                    self.rooms[name][part].pop(id, None)


def scramble(key):
    return hashlib.sha256(str(key).encode()).hexdigest()


class Patience:
    """Lets one computer write only so many times a minute (or in `seconds`). It lives in memory and is never saved."""

    KEPT = 5000  # how many we remember at once

    def __init__(self, most=WRITES_A_MINUTE, clock=time.monotonic, seconds=60):
        self.most, self.clock, self.seconds = most, clock, seconds
        self.seen, self.lock = {}, threading.Lock()  # the one who wrote last is at the end

    def times(self, who):
        times, old = self.seen.get(who, ()), self.clock() - self.seconds
        while times and times[0] < old:
            times.popleft()
        return times

    def has_room(self, who, most=None):
        with self.lock:
            return len(self.times(who)) < (self.most if most is None else most)

    def count(self, who):
        with self.lock:
            times = self.times(who) or deque()
            self.seen.pop(who, None)
            while len(self.seen) >= self.KEPT:
                del self.seen[next(iter(self.seen))]  # silent the longest
            self.seen[who] = times
            times.append(self.clock())

    def allows(self, who, most=None):
        if not self.has_room(who, most):
            return False
        self.count(who)
        return True
