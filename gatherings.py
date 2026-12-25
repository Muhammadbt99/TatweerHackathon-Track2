"""Gatherings: anybody who expects people can have an arrivals screen. A school, a farm morning, an iftar, a clean-up.

A host makes one with no account: the server answers with a public number for the guests' link, and a secret key
that opens the host's screen. Guests say how many they are, how they come and what they need or bring. No names and
no phone numbers. Needs ("no steps") are only ever shown as totals, never beside one group. A lift is a total for
each train, so a host knows which train to meet and with how many cars; the guest is told that before they send.

A gathering is reached by its link. It is listed for everybody only if the host asked for that and whoever runs the
server has looked at it (python serve.py --gatherings, --show-gathering ID, --remove-gathering ID).
A week after the day, all of it is deleted.
"""
import json
import re
import secrets
import time
from contextlib import closing
from datetime import date, datetime, timedelta, timezone

from checks import LINK, gathering_reasons
from visits import LONG_NUMBER, Problem, anybody, clean_note, scramble

KINDS = ("learn", "help", "food", "farm", "faith", "sport", "culture", "family", "stay", "other")
NEEDS = ("lift", "steps", "pram", "arabic", "english", "veg")   # js/together.js has the same lists
STATUSES = ("on", "full", "moved", "off")
TITLE_MOST, PLACE_MOST, NOTE_MOST, WANT_MOST = 60, 80, 160, 40
WANTS_MOST = 8
PARTY_MOST = 60             # one answer can be a whole school bus
PEOPLE_MOST = 5000
GROUPS_MOST = 1000          # answers for one gathering
NEW_A_DAY = 150             # from everybody
FURTHEST = 120              # days ahead
KEPT_AFTER = 7              # days
UAE = timezone(timedelta(hours=4))

TABLES = """
CREATE TABLE IF NOT EXISTS gatherings (
  id TEXT PRIMARY KEY, key TEXT NOT NULL, made TEXT NOT NULL, date TEXT NOT NULL, body TEXT NOT NULL,
  open INTEGER NOT NULL, shown INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'on', say TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS guests (
  n INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT UNIQUE NOT NULL, gathering TEXT NOT NULL, people INTEGER NOT NULL,
  train INTEGER, needs TEXT NOT NULL, brings TEXT NOT NULL, came INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS guests_of ON guests (gathering);
"""


def words(text, most, needed=False):
    """Plain text with phone numbers taken out. None if it is wrong, too long, or holds a web address."""
    text = clean_note(text, most) if type(text) is str and len(text) <= most * 2 else None
    if text is None or LINK.search(text):
        return None
    text = LONG_NUMBER.sub("…", text)
    return text if text or not needed else None


def whole(n, low, high):
    return type(n) is int and low <= n <= high


def details(body):
    """What a host sends, checked. None if anything is wrong or extra. js/together.js checks the same."""
    fields = {"title", "kind", "place", "date", "begin", "station", "seats", "note", "wants", "open"}
    if type(body) is not dict or set(body) != fields:
        return None
    title, place, note = words(body["title"], TITLE_MOST, True), words(body["place"], PLACE_MOST, True), words(body["note"], NOTE_MOST)
    if title is None or place is None or note is None or type(body["kind"]) is not str or body["kind"] not in KINDS:
        return None
    if type(body["date"]) is not str or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", body["date"]):
        return None
    try:
        date.fromisoformat(body["date"])
    except ValueError:
        return None
    if not whole(body["begin"], 0, 1439) or not whole(body["seats"], 0, PEOPLE_MOST) or type(body["open"]) is not bool:
        return None
    if type(body["station"]) is not str or not re.fullmatch(r"[a-z0-9-]{0,40}", body["station"]):
        return None
    if type(body["wants"]) is not list or len(body["wants"]) > WANTS_MOST:
        return None
    wants = []
    for want in body["wants"]:
        if type(want) is not dict or set(want) != {"what", "many"} or not whole(want["many"], 1, 500):
            return None
        what = words(want["what"], WANT_MOST, True)
        if what is None:
            return None
        wants.append({"what": what, "many": want["many"]})
    return {**body, "title": title, "place": place, "note": note, "wants": wants}


class Gatherings:
    def __init__(self, open_db, clock=time.time):
        self.open, self.clock = open_db, clock
        self.tidied = None  # the last day we tidied up
        with closing(self.open()) as db, db:
            db.executescript(TABLES)

    def today(self):
        return datetime.fromtimestamp(self.clock(), UAE).date()

    def tidy(self, db):
        old = (self.today() - timedelta(days=KEPT_AFTER)).isoformat()
        db.execute("DELETE FROM guests WHERE gathering IN (SELECT id FROM gatherings WHERE date < ?)", (old,))
        db.execute("DELETE FROM gatherings WHERE date < ?", (old,))

    def tidy_once(self):
        """The first look of a new day deletes what is a week old, so it goes even if nobody makes a new one."""
        today = self.today()
        if self.tidied != today:
            with closing(self.open()) as db, db:
                self.tidy(db)
            self.tidied = today

    def row(self, db, id, key=None):
        found = db.execute("SELECT * FROM gatherings WHERE id = ?", (id,)).fetchone()
        if not found:
            raise Problem(404)
        if key is not None and not secrets.compare_digest(found["key"], scramble(key)):
            raise Problem(403)
        return found

    def day_ok(self, day):
        return self.today() <= date.fromisoformat(day) <= self.today() + timedelta(days=FURTHEST)

    def add(self, body, fresh=anybody):
        body = details(body)
        if body is None or not self.day_ok(body["date"]):
            raise Problem(400)
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            self.tidy(db)
            made = self.today().isoformat()
            if db.execute("SELECT COUNT(*) FROM gatherings WHERE made = ?", (made,)).fetchone()[0] >= NEW_A_DAY:
                raise Problem(429)
            fresh("gatherings")
            id, key = secrets.token_hex(8), secrets.token_hex(16)
            db.execute("INSERT INTO gatherings (id, key, made, date, body, open) VALUES (?, ?, ?, ?, ?, ?)",
                       (id, scramble(key), made, body["date"], json.dumps(body), body["open"]))
        return {"id": id, "key": key}

    def change(self, id, key, body):
        body = details(body)
        if body is None or not self.day_ok(body["date"]):
            raise Problem(400)
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            old = json.loads(self.row(db, id, key)["body"])
            # What guests promised to bring points at this list, so it only changes while nobody has answered.
            if old["wants"] != body["wants"] and db.execute("SELECT 1 FROM guests WHERE gathering = ?", (id,)).fetchone():
                raise Problem(409)
            db.execute("UPDATE gatherings SET date = ?, body = ?, open = ?, shown = 0 WHERE id = ?",
                       (body["date"], json.dumps(body), body["open"], id))  # changed words are looked at again

    def remove(self, id, key):
        with closing(self.open()) as db, db:
            self.row(db, id, key)
            db.execute("DELETE FROM guests WHERE gathering = ?", (id,))
            db.execute("DELETE FROM gatherings WHERE id = ?", (id,))

    def tell(self, id, key, body):
        """The host's news for everyone coming: on, full, moved or off, and a short line."""
        if type(body) is not dict or set(body) != {"status", "say"} or type(body["status"]) is not str or body["status"] not in STATUSES:
            raise Problem(400)
        say = words(body["say"], NOTE_MOST)
        if say is None:
            raise Problem(400)
        with closing(self.open()) as db, db:
            self.row(db, id, key)
            db.execute("UPDATE gatherings SET status = ?, say = ? WHERE id = ?", (body["status"], say, id))

    def public(self, db, row):
        body = json.loads(row["body"])
        groups = db.execute("SELECT people, brings FROM guests WHERE gathering = ?", (row["id"],)).fetchall()
        brought = [0] * len(body["wants"])
        for group in groups:
            for i, many in enumerate(json.loads(group["brings"])):
                if i < len(brought):
                    brought[i] += many
        return {**body, "id": row["id"], "status": row["status"], "say": row["say"], "coming": sum(g["people"] for g in groups), "brought": brought}

    def look(self, id):
        self.tidy_once()
        with closing(self.open()) as db:
            return self.public(db, self.row(db, id))

    def shown(self):
        self.tidy_once()
        with closing(self.open()) as db:
            rows = db.execute("SELECT * FROM gatherings WHERE shown = 1 AND open = 1 AND date >= ? ORDER BY date LIMIT 100", (self.today().isoformat(),))
            return sorted((self.public(db, row) for row in rows.fetchall()), key=lambda g: (g["date"], g["begin"]))

    def screen(self, id, key):
        """The host's screen: every group by its number, and the needs added up."""
        with closing(self.open()) as db:
            row = self.row(db, id, key)
            groups, needs, lifts = [], {}, {}
            for g in db.execute("SELECT * FROM guests WHERE gathering = ? ORDER BY train IS NULL, train, n", (id,)):
                groups.append({"n": g["n"], "people": g["people"], "train": g["train"], "came": bool(g["came"])})
                for need in json.loads(g["needs"]):
                    needs[need] = needs.get(need, 0) + 1
                    if need == "lift" and g["train"] is not None:
                        lifts[g["train"]] = lifts.get(g["train"], 0) + g["people"]
            return {**self.public(db, row), "listed": bool(row["shown"]), "groups": groups, "needs": needs,
                    "lifts": [{"train": train, "people": people} for train, people in sorted(lifts.items())]}

    def come(self, id, guest, body, fresh=anybody):
        """A group's answer, new or changed: {"people", "train": minutes or null (by road), "needs": [...], "brings": [...]}."""
        if type(body) is not dict or set(body) != {"people", "train", "needs", "brings"} or not whole(body["people"], 1, PARTY_MOST):
            raise Problem(400)
        needs, brings = body["needs"], body["brings"]
        if body["train"] is not None and not whole(body["train"], 0, 1439):
            raise Problem(400)
        if type(needs) is not list or any(type(n) is not str or n not in NEEDS for n in needs) or len(set(needs)) != len(needs):
            raise Problem(400)
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            row = self.row(db, id)
            info = json.loads(row["body"])
            if type(brings) is not list or len(brings) != len(info["wants"]) or any(not whole(n, 0, 500) for n in brings):
                raise Problem(400)
            old = db.execute("SELECT * FROM guests WHERE id = ?", (guest,)).fetchone()
            if old and old["gathering"] != id:
                raise Problem(400)
            if row["date"] < self.today().isoformat() or row["status"] == "off" or (row["status"] == "full" and not old):
                raise Problem(409)
            total, groups = db.execute("SELECT COALESCE(SUM(people), 0), COUNT(*) FROM guests WHERE gathering = ? AND id != ?", (id, guest)).fetchone()
            if groups >= GROUPS_MOST or total + body["people"] > (info["seats"] or PEOPLE_MOST):
                raise Problem(409)
            if not old:
                fresh(f"guests/{id}")
            db.execute("""INSERT INTO guests (id, gathering, people, train, needs, brings) VALUES (?, ?, ?, ?, ?, ?)
                          ON CONFLICT (id) DO UPDATE SET people = excluded.people, train = excluded.train, needs = excluded.needs, brings = excluded.brings""",
                       (guest, id, body["people"], body["train"], json.dumps(needs), json.dumps(brings)))

    def leave(self, id, guest):
        with closing(self.open()) as db, db:
            db.execute("DELETE FROM guests WHERE id = ? AND gathering = ?", (guest, id))

    def came(self, id, key, body):
        if type(body) is not dict or set(body) != {"n", "came"} or not whole(body["n"], 1, 2 ** 53) or type(body["came"]) is not bool:
            raise Problem(400)
        with closing(self.open()) as db, db:
            self.row(db, id, key)
            if db.execute("UPDATE guests SET came = ? WHERE n = ? AND gathering = ?", (body["came"], body["n"], id)).rowcount == 0:
                raise Problem(404)

    # ---------- for whoever runs the server ----------

    def waiting(self):
        """Every gathering. "reasons" (checks.py) is for the ones that asked to be public."""
        with closing(self.open()) as db:
            every = [{**self.public(db, row), "shown": bool(row["shown"])} for row in db.execute("SELECT * FROM gatherings ORDER BY shown, date").fetchall()]
        return [{**one, "reasons": gathering_reasons(one, [o for o in every if o is not one], self.today().isoformat()) if one["open"] else []} for one in every]

    def set_shown(self, id, anyway=False):
        """Only ever a person's choice. 409 while our checks find too little in it, unless they say `anyway`."""
        if not anyway and any(r["holds"] for one in self.waiting() if one["id"] == id for r in one["reasons"]):
            raise Problem(409)
        with closing(self.open()) as db, db:
            if db.execute("UPDATE gatherings SET shown = 1 WHERE id = ? AND open = 1", (id,)).rowcount == 0:
                raise Problem(404)

    def take_down(self, id):
        with closing(self.open()) as db, db:
            self.row(db, id)
            db.execute("DELETE FROM guests WHERE gathering = ?", (id,))
            db.execute("DELETE FROM gatherings WHERE id = ?", (id,))


def gatherings_api(them, method, path, key, read, fresh=anybody):
    if path == "gatherings":
        if method == "GET":
            return {"gatherings": them.shown()}
        if method == "POST":
            return them.add(read(6000), fresh)
    if found := re.fullmatch(r"gatherings/([0-9a-f]{16})(/screen|/say|/came)?", path):
        id, what = found.groups()
        if (method, what) == ("GET", None):
            return {"gathering": them.look(id)}
        if (method, what) == ("GET", "/screen"):
            return {"gathering": them.screen(id, key)}
        if (method, what) == ("PUT", None):
            them.change(id, key, read(6000))
            return {}
        if (method, what) == ("DELETE", None):
            them.remove(id, key)
            return {}
        if (method, what) == ("PUT", "/say"):
            them.tell(id, key, read())
            return {}
        if (method, what) == ("POST", "/came"):
            them.came(id, key, read())
            return {}
    if found := re.fullmatch(r"gatherings/([0-9a-f]{16})/guests/([0-9a-f]{32})", path):
        id, guest = found.groups()
        if method == "PUT":
            them.come(id, guest, read(), fresh)
            return {}
        if method == "DELETE":
            them.leave(id, guest)
            return {}
    raise Problem(404)
