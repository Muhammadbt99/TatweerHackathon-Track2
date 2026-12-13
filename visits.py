"""The Visitor Board's memory: who is expected at which cafe, kept in one small file.

We keep no names, no phone numbers and no addresses. When a cafe's day is over (4 in the morning)
its visits are deleted, and only the day's totals stay.
"""
import hashlib
import hmac
import json
import re
import secrets
import sqlite3
import time
from collections import defaultdict, deque
from contextlib import closing
from datetime import date, datetime, timedelta, timezone

DAY = 24 * 60
DAY_ENDS = 4 * 60       # the same rule as js/visits.js
MOST_PEOPLE = 12
FURTHEST = 31           # days ahead
MOST_A_DAY = 200        # visits for one place on one day
WRITES_A_MINUTE = 40    # from one computer

TABLES = """
CREATE TABLE IF NOT EXISTS visits (
  key INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT UNIQUE NOT NULL, place TEXT NOT NULL, date TEXT NOT NULL,
  people INTEGER NOT NULL, expected INTEGER NOT NULL, trainIn INTEGER NOT NULL, trainHome INTEGER NOT NULL,
  came INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS days (
  date TEXT NOT NULL, place TEXT NOT NULL, expected INTEGER NOT NULL, people INTEGER NOT NULL, came INTEGER NOT NULL,
  PRIMARY KEY (date, place));
CREATE TABLE IF NOT EXISTS boards (place TEXT PRIMARY KEY, key TEXT NOT NULL);
"""


class Problem(Exception):
    """Something we refuse to do, with the number a web server would say."""

    def __init__(self, status):
        super().__init__(status)
        self.status = status


def cafe_today(now):
    """Today in the UAE, for a cafe whose day ends at 4 in the morning."""
    return (datetime.fromtimestamp(now, timezone.utc) + timedelta(minutes=4 * 60 - DAY_ENDS)).date()


def cafe_minutes(now):
    """Minutes since midnight in the UAE; after midnight but before 4am, still the same cafe day."""
    local = datetime.fromtimestamp(now, timezone.utc) + timedelta(hours=4)
    minutes = local.hour * 60 + local.minute
    return minutes + DAY if minutes < DAY_ENDS else minutes


def train_arrived(visit, now):
    """A cafe can say "they came" only after the visit's train has got in. js/visits.js checks the same."""
    today, day = cafe_today(now), date.fromisoformat(visit["date"])
    if day != today:
        return day < today
    # trainIn is a clock time, expected is cafe minutes; a 00:30 train on a 15:30 day is 1470.
    train = visit["trainIn"] + DAY * ((visit["expected"] - visit["trainIn"]) // DAY)
    return cafe_minutes(now) >= train


def is_visit(v):
    """Is this really a visit, with nothing missing and nothing extra? js/visits.js checks the same."""
    def whole(n, low, high):
        return type(n) is int and low <= n <= high  # in Python, True would also count as 1

    def looks(text, pattern):
        return type(text) is str and re.fullmatch(pattern, text, re.ASCII) is not None

    if type(v) is not dict or set(v) != {"id", "place", "date", "people", "expected", "trainIn", "trainHome", "demo"}:
        return False
    if not (looks(v["id"], r"[0-9a-f]{32}") and looks(v["place"], r"[a-z0-9-]{1,60}") and looks(v["date"], r"\d{4}-\d{2}-\d{2}")):
        return False
    try:
        date.fromisoformat(v["date"])
    except ValueError:
        return False
    return (whole(v["people"], 1, MOST_PEOPLE) and whole(v["expected"], DAY_ENDS, DAY_ENDS + DAY - 1)
            and whole(v["trainIn"], 0, DAY - 1) and whole(v["trainHome"], 0, DAY - 1) and type(v["demo"]) is bool)


class Book:
    """All the visits. `clock` can be swapped in the tests."""

    def __init__(self, file, places_file, clock=time.time):
        self.file, self.places_file, self.clock = file, places_file, clock
        self.tidied = None  # the last day we tidied up
        file.parent.mkdir(parents=True, exist_ok=True)
        with closing(self.open()) as db:
            db.executescript(TABLES)

    def open(self):
        db = sqlite3.connect(self.file, timeout=10)
        db.row_factory = sqlite3.Row
        return db

    def places(self):
        return {p["id"]: p for p in json.loads(self.places_file.read_text("utf-8"))["places"]}

    def close_old_days(self, db):
        """Turn finished days into totals, and delete the visits themselves."""
        today = cafe_today(self.clock()).isoformat()
        db.execute("""INSERT INTO days SELECT date, place, COUNT(*), SUM(people), SUM(people * came) FROM visits WHERE date < ? GROUP BY date, place
                      ON CONFLICT (date, place) DO UPDATE SET expected = expected + excluded.expected,
                        people = people + excluded.people, came = came + excluded.came""", (today,))
        db.execute("DELETE FROM visits WHERE date < ?", (today,))

    # ---------- boards and their keys ----------

    def new_board(self, place):
        """Makes the secret key for a place's board. An older key stops working."""
        if place not in self.places():
            raise Problem(404)
        key = secrets.token_urlsafe(24)
        with closing(self.open()) as db, db:
            db.execute("INSERT INTO boards VALUES (?, ?) ON CONFLICT (place) DO UPDATE SET key = excluded.key", (place, scramble(key)))
        return key

    def check_key(self, db, place, key):
        row = db.execute("SELECT key FROM boards WHERE place = ?", (place,)).fetchone()
        if not row or not hmac.compare_digest(row["key"], scramble(key)):
            raise Problem(403)

    def boards(self, db):
        """The places that can receive a visit: the owner agreed, and their board has been made."""
        made = {row["place"] for row in db.execute("SELECT place FROM boards")}
        return sorted(id for id, p in self.places().items() if p.get("ownerAgreed") is True and id in made)

    def receiving(self):
        with closing(self.open()) as db:
            return self.boards(db)

    # ---------- for visitors ----------

    def send(self, visit):
        """Adds a visit, or replaces the one with the same secret number."""
        if not is_visit(visit) or visit["demo"]:
            raise Problem(400)
        today = cafe_today(self.clock())
        if not today <= date.fromisoformat(visit["date"]) <= today + timedelta(days=FURTHEST):
            raise Problem(400)
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            self.close_old_days(db)
            if visit["place"] not in self.boards(db):
                raise Problem(404)
            old = db.execute("SELECT * FROM visits WHERE id = ?", (visit["id"],)).fetchone()
            if old and old["came"]:
                raise Problem(409)  # too late to change it: they are here
            if not old and db.execute("SELECT COUNT(*) FROM visits WHERE place = ? AND date = ?", (visit["place"], visit["date"])).fetchone()[0] >= MOST_A_DAY:
                raise Problem(429)
            db.execute("""INSERT INTO visits (id, place, date, people, expected, trainIn, trainHome)
                          VALUES (:id, :place, :date, :people, :expected, :trainIn, :trainHome)
                          ON CONFLICT (id) DO UPDATE SET place = :place, date = :date, people = :people,
                            expected = :expected, trainIn = :trainIn, trainHome = :trainHome""", visit)

    def cancel(self, id):
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute("SELECT came FROM visits WHERE id = ?", (id,)).fetchone()
            if row and row["came"]:
                raise Problem(409)
            db.execute("DELETE FROM visits WHERE id = ?", (id,))

    def status(self, id):
        """The phone asks whether the cafe has marked it as here. Its secret number is enough."""
        with closing(self.open()) as db:
            row = db.execute("SELECT came FROM visits WHERE id = ?", (id,)).fetchone()
            if not row:
                raise Problem(404)
            return {"came": bool(row["came"])}

    # ---------- for the cafe, with its key ----------

    def look(self, place, key):
        """What the board shows. The visitor's secret number is never in it."""
        today = cafe_today(self.clock()).isoformat()
        with closing(self.open()) as db, db:
            self.check_key(db, place, key)
            if self.tidied != today:  # the first look of a new day
                self.close_old_days(db)
                self.tidied = today
            rows = db.execute("""SELECT key, date, people, expected, trainIn, trainHome, came FROM visits
                                 WHERE place = ? AND date >= ? ORDER BY date, expected, key""", (place, today))
            return [{**row, "came": bool(row["came"])} for row in map(dict, rows)]

    def mark(self, place, key, number, came):
        if type(number) is not int or type(came) is not bool or not 0 < number < 2 ** 53:
            raise Problem(400)
        with closing(self.open()) as db, db:
            self.check_key(db, place, key)
            row = db.execute("SELECT date, expected, trainIn, came FROM visits WHERE key = ? AND place = ?", (number, place)).fetchone()
            if not row:
                raise Problem(404)
            # The cafe cannot welcome someone whose train has not arrived yet. Undoing a mistake is always allowed.
            if came and not row["came"] and not train_arrived(dict(row), self.clock()):
                raise Problem(425)
            db.execute("UPDATE visits SET came = ? WHERE key = ? AND place = ?", (came, number, place))

    def counts(self, place, key):
        """One line for each day: how many taps, how many people that is, and how many of them came."""
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            self.check_key(db, place, key)
            self.close_old_days(db)
            rows = db.execute("""SELECT date, place, expected, people, came FROM days WHERE place = :place UNION ALL
                                 SELECT date, place, COUNT(*), SUM(people), SUM(people * came) FROM visits WHERE place = :place GROUP BY date
                                 ORDER BY date""", {"place": place})
            return [dict(row) for row in rows]


# If somebody ever got hold of the file, they would still not have the keys.
def scramble(key):
    return hashlib.sha256(str(key).encode()).hexdigest()


class Patience:
    """Lets one computer write only so many times a minute. It lives in memory and is never saved."""

    def __init__(self, most=WRITES_A_MINUTE, clock=time.monotonic):
        self.most, self.clock, self.seen = most, clock, defaultdict(deque)

    def allows(self, who):
        now = self.clock()
        if len(self.seen) > 1000:
            self.seen.clear()
        times = self.seen[who]
        while times and times[0] < now - 60:
            times.popleft()
        if len(times) >= self.most:
            return False
        times.append(now)
        return True
