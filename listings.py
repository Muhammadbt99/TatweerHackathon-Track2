"""Local businesses on Qadimoon: a name, what they sell, where exactly they are, and their menu with photos.

An owner adds a listing from the page for businesses with no account: the server answers with a secret
key, kept on the owner's phone, that edits it later. A new or changed listing waits until whoever runs the
server has looked at it (python serve.py --listings, --show ID, --hide ID), so nothing unchecked is shown.

A listing may show the business's own phone and WhatsApp numbers, which the owner chooses to publish. We keep
no names or numbers of visitors. Visitors are counted, never followed: each view, menu
opened, directions tapped or share adds one to that listing's total for the day, and nothing about who.
"""
import json
import re
import secrets
import shutil
import time
from contextlib import closing
from datetime import datetime, timedelta, timezone

from checks import listing_reasons
from visits import WISHES, Problem, anybody, clean_note, scramble

KINDS = ("restaurant", "cafe", "stall", "shop", "farm", "hotel", "tour", "other")
# "scan", "link" and "app" say how a listing was opened: its printed QR code, a shared link, or from inside the app
COUNTED = ("view", "scan", "link", "app", "menu", "directions", "share", "order")
WISH_ANSWERS = ("have", "could")  # an owner's answer to what visitors could not find (visits.py WISHES)
STATUSES = ("open", "busy", "closed")
# What an owner may tick. One that is missing means "not told us", never "no".
FACTS = ("no-steps", "family-seating", "toilet", "prayer-room", "takes-cards", "big-groups", "lang-ar", "lang-en", "lang-hi", "lang-ur")
REPORTS_ASK = 3             # visitors' reports that ask people to check first, until we look at the listing again
NAME_MOST = 60
ABOUT_MOST = 140
ITEM_MOST = 40
MENU_MOST = 20
PRICE_MOST = 10000          # dirhams
LEFT_MOST = 60              # letters: what food is left today
PORTIONS_MOST = 99
PHOTO_MOST = 300_000        # bytes, after the phone has made it small
PHOTOS_EACH = 40            # photos one listing may keep
PHOTOS_FROM_ONE_ADDRESS = 400  # in serve.py NEW_SECONDS
DISK_KEPT_FREE = 500_000_000  # bytes: photos stop before the disk is full, so the visits can always be written
LISTINGS_A_DAY = 150        # new listings, from everyone, in one day
# Al Dhafra, roughly: a listing must be somewhere a visitor by train could reach
SOUTH, NORTH, WEST, EAST = 22.5, 24.5, 51.5, 55.0
UAE = timezone(timedelta(hours=4))

TABLES = """
CREATE TABLE IF NOT EXISTS listings (
  id TEXT PRIMARY KEY, key TEXT NOT NULL, shown INTEGER NOT NULL DEFAULT 0, changed REAL NOT NULL,
  name TEXT NOT NULL, kind TEXT NOT NULL, about TEXT NOT NULL, lat REAL NOT NULL, lon REAL NOT NULL,
  station TEXT NOT NULL, cover TEXT, menu TEXT NOT NULL, phone TEXT, whatsapp TEXT);
CREATE TABLE IF NOT EXISTS listing_photos (name TEXT PRIMARY KEY, listing TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS listing_counts (
  listing TEXT NOT NULL, date TEXT NOT NULL, what TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (listing, date, what));
CREATE TABLE IF NOT EXISTS wish_answers (
  listing TEXT NOT NULL, what TEXT NOT NULL, answer TEXT NOT NULL, date TEXT NOT NULL, PRIMARY KEY (listing, what));
"""

ARABIC_DIGITS = {**{0x660 + i: str(i) for i in range(10)}, **{0x6F0 + i: str(i) for i in range(10)}}
PHOTO_NAME = re.compile(r"[0-9a-f]{24}\.jpg")
TIME = re.compile(r"(?:[01][0-9]|2[0-3]):[0-5][0-9]")


def short_text(text, most, needed=False):
    """Plain text of at most `most` characters, or None. Empty is allowed unless `needed`."""
    if type(text) is not str or len(text) > most * 2:
        return None
    text = clean_note(text, most)
    if text is None or (needed and not text):
        return None
    return text


def uae_number(text):
    """A UAE phone number as +971..., from what an owner types (050 123 4567, +971 50 123 4567, 971501234567).
    "" for none; None if it is not a UAE number."""
    if text in (None, ""):
        return ""
    if type(text) is not str or len(text) > 30:
        return None
    digits = re.sub(r"[\s()-]", "", text.translate(ARABIC_DIGITS))
    if not re.fullmatch(r"\+?[0-9]{7,15}", digits):
        return None
    digits = digits.lstrip("+")
    if digits.startswith("00971"):
        digits = digits[2:]
    if digits.startswith("0"):
        digits = "971" + digits[1:]
    return f"+{digits}" if re.fullmatch(r"971[0-9]{7,9}", digits) else None


def is_photo(name):
    return name is None or (type(name) is str and PHOTO_NAME.fullmatch(name) is not None)


def listing_body(body):
    """What an owner sends, checked: name, kind, about, lat, lon, station, cover, menu. None if anything is wrong
    or extra. js/listing.js checks the same before sending."""
    if type(body) is not dict or not {"name", "kind", "lat", "lon", "station"} <= set(body) <= {
            "name", "kind", "about", "lat", "lon", "station", "cover", "menu", "phone", "whatsapp", "facts", "screen"}:
        return None
    name, about = short_text(body["name"], NAME_MOST, needed=True), short_text(body.get("about", ""), ABOUT_MOST)
    lat, lon = body["lat"], body["lon"]
    if name is None or about is None or body["kind"] not in KINDS or type(body["kind"]) is not str:
        return None
    if type(lat) not in (int, float) or type(lon) not in (int, float) or not (SOUTH <= lat <= NORTH and WEST <= lon <= EAST):
        return None
    if type(body["station"]) is not str or not re.fullmatch(r"[a-z0-9-]{1,40}", body["station"]):
        return None
    if not is_photo(body.get("cover")):
        return None
    phone, whatsapp = uae_number(body.get("phone", "")), uae_number(body.get("whatsapp", ""))
    if phone is None or whatsapp is None:
        return None
    facts = body.get("facts")
    if facts is not None and (type(facts) is not list or any(type(f) is not str or f not in FACTS for f in facts) or len(set(facts)) != len(facts)):
        return None
    if type(body.get("screen", False)) is not bool:
        return None
    menu = body.get("menu", [])
    if type(menu) is not list or len(menu) > MENU_MOST:
        return None
    items = []
    for item in menu:
        if type(item) is not dict or not {"name"} <= set(item) <= {"name", "nameAr", "price", "photo"}:
            return None
        item_name, price = short_text(item["name"], ITEM_MOST, needed=True), item.get("price")
        name_ar = short_text(item.get("nameAr") or "", ITEM_MOST)
        if item_name is None or name_ar is None or not is_photo(item.get("photo")):
            return None
        if price is not None and (type(price) not in (int, float) or not 0 <= price <= PRICE_MOST):
            return None
        items.append({"name": item_name, "nameAr": name_ar or None, "price": price, "photo": item.get("photo")})
    return {"name": name, "kind": body["kind"], "about": about, "lat": round(lat, 6), "lon": round(lon, 6),
            "station": body["station"], "cover": body.get("cover"), "menu": items, "phone": phone or None, "whatsapp": whatsapp or None,
            "facts": None if facts is None else [f for f in FACTS if f in facts],  # None: not sent, by a page from before we asked
            "screen": body.get("screen")}  # the owner would like the arrivals screen too: only for us, never shown to visitors


def left_body(body):
    """Food left before closing, checked: {"what", "n", "price", "until"}, with price 0 for free and until "HH:MM".
    None if anything is wrong, missing or extra. js/left.js checks the same before sending."""
    if type(body) is not dict or set(body) != {"what", "n", "price", "until"}:
        return None
    what, n, price, until = short_text(body["what"], LEFT_MOST, needed=True), body["n"], body["price"], body["until"]
    if what is None or type(n) is not int or not 1 <= n <= PORTIONS_MOST:
        return None
    if type(price) not in (int, float) or not 0 <= price <= PRICE_MOST:
        return None
    if type(until) is not str or not TIME.fullmatch(until):
        return None
    return {"what": what, "n": n, "price": round(price, 2), "until": until}


def is_jpeg(data):
    return type(data) is bytes and 100 < len(data) <= PHOTO_MOST and data[:3] == b"\xff\xd8\xff" and data[-2:] == b"\xff\xd9"


class Listings:
    def __init__(self, open_db, photos, clock=time.time, stations_file=None):
        """`open_db` opens the visits file (the same one the board uses); `photos` is the folder for pictures."""
        self.json = json
        self.open, self.photos, self.clock, self.stations_file = open_db, photos, clock, stations_file
        photos.mkdir(parents=True, exist_ok=True)
        with closing(self.open()) as db, db:
            db.executescript(TABLES)
            have = {r[1] for r in db.execute("PRAGMA table_info(listings)")}
            for column, kind in (("today", "TEXT"), ("reports", "INTEGER NOT NULL DEFAULT 0"), ("food_left", "TEXT"), ("made", "REAL"), ("facts", "TEXT"), ("screen", "INTEGER NOT NULL DEFAULT 0")):  # added later
                if column not in have:
                    db.execute(f"ALTER TABLE listings ADD COLUMN {column} {kind}")

    def today(self):
        return datetime.fromtimestamp(self.clock(), UAE).date().isoformat()

    def minute(self):
        """The time in the UAE as "HH:MM", which sorts the same as the time itself."""
        return datetime.fromtimestamp(self.clock(), UAE).strftime("%H:%M")

    def row(self, db, id, key=None):
        found = db.execute("SELECT * FROM listings WHERE id = ?", (id,)).fetchone()
        if not found:
            raise Problem(404)
        if key is not None and not secrets.compare_digest(found["key"], scramble(key)):
            raise Problem(403)
        return found

    def public(self, row):
        return {"id": row["id"], "name": row["name"], "kind": row["kind"], "about": row["about"], "lat": row["lat"],
                "lon": row["lon"], "station": row["station"], "cover": row["cover"], "menu": self.json.loads(row["menu"]),
                "phone": row["phone"], "whatsapp": row["whatsapp"], "today": self.today_of(row), "left": self.left_of(row),
                "facts": [f for f in json.loads(row["facts"] or "[]") if f in FACTS],
                "checkFirst": bool(row["shown"]) and row["reports"] >= REPORTS_ASK}

    def today_of(self, row):
        """The owner's Open, Busy or Closed and the items sold out, for today only: tomorrow starts fresh."""
        said = json.loads(row["today"]) if row["today"] else {}
        if said.get("date") != self.today():
            return {"status": None, "soldOut": []}
        return {"status": said.get("status"), "soldOut": said.get("soldOut", [])}

    def set_today(self, id, key, body):
        """Today's status and sold-out items. Not a change to the listing, so it shows at once, without a check."""
        if type(body) is not dict or not set(body) <= {"status", "soldOut"}:
            raise Problem(400)
        status, sold = body.get("status"), body.get("soldOut", [])
        if status is not None and (type(status) is not str or status not in STATUSES):
            raise Problem(400)
        with closing(self.open()) as db, db:
            row = self.row(db, id, key)
            size = len(json.loads(row["menu"]))
            if type(sold) is not list or len(sold) > size or any(type(i) is not int or not 0 <= i < size for i in sold):
                raise Problem(400)
            db.execute("UPDATE listings SET today = ? WHERE id = ?",
                       (json.dumps({"date": self.today(), "status": status, "soldOut": sorted(set(sold))}), id))

    def left_of(self, row):
        """The food left today, until the time the owner gave; None after it, and on any other day."""
        said = json.loads(row["food_left"]) if row["food_left"] else None
        return said if said and said["date"] == self.today() and self.minute() < said["until"] else None

    def set_left(self, id, key, body):
        """Food left before closing. Like today's status it shows at once, but only while the listing itself is shown."""
        left = left_body(body)
        if left is None or left["until"] <= self.minute():  # a time that has passed would show nothing
            raise Problem(400)
        left = {"date": self.today(), **left}
        with closing(self.open()) as db, db:
            self.row(db, id, key)
            db.execute("UPDATE listings SET food_left = ? WHERE id = ?", (json.dumps(left), id))
        return left

    def clear_left(self, id, key):
        """All gone, or the owner takes it down."""
        with closing(self.open()) as db, db:
            self.row(db, id, key)
            db.execute("UPDATE listings SET food_left = NULL WHERE id = ?", (id,))

    def sold_after(self, row, menu):
        """Sold-out items are kept as places in the menu, so after an edit each one is found again by its name."""
        if not row["today"]:
            return None
        said, old = json.loads(row["today"]), json.loads(row["menu"])
        names = {old[i]["name"] for i in said.get("soldOut", []) if i < len(old)}
        return json.dumps({**said, "soldOut": [i for i, item in enumerate(menu) if item["name"] in names]})

    def report(self, id):
        """A visitor says something is wrong. A person looked at every shown listing and we cannot tell one
        visitor from another, so reports never hide it: they put it on our list again, with a note for visitors."""
        with closing(self.open()) as db, db:
            if not db.execute("SELECT 1 FROM listings WHERE id = ? AND shown = 1", (id,)).fetchone():
                raise Problem(404)
            db.execute("UPDATE listings SET reports = reports + 1 WHERE id = ?", (id,))

    def preview(self, id):
        """A shown listing, for the link preview at /l/<id>; None if it is not shown."""
        with closing(self.open()) as db:
            row = db.execute("SELECT * FROM listings WHERE id = ? AND shown = 1", (id,)).fetchone()
            return self.public(row) if row else None

    def check_photos(self, db, id, listing):
        used = [listing["cover"], *(i["photo"] for i in listing["menu"])]
        for name in filter(None, used):
            if not db.execute("SELECT 1 FROM listing_photos WHERE name = ? AND listing = ?", (name, id)).fetchone():
                raise Problem(400)  # only this listing's own photos

    def add(self, body, fresh=anybody):
        """A new listing, waiting to be looked at. Answers its id and the owner's secret key."""
        listing = listing_body(body)
        if listing is None or listing["cover"] or any(i["photo"] for i in listing["menu"]):
            raise Problem(400)  # photos come after, with the key
        id, key = secrets.token_hex(8), secrets.token_urlsafe(24)
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            since = self.clock() - 24 * 3600
            if db.execute("SELECT COUNT(*) FROM listings WHERE made > ?", (since,)).fetchone()[0] >= LISTINGS_A_DAY:
                raise Problem(429)
            fresh("listings")
            db.execute("""INSERT INTO listings (id, key, shown, made, changed, name, kind, about, lat, lon, station, cover, menu, phone, whatsapp, facts, screen)
                          VALUES (?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?)""",
                       (id, scramble(key), self.clock(), self.clock(), listing["name"], listing["kind"], listing["about"], listing["lat"],
                        listing["lon"], listing["station"], self.json.dumps(listing["menu"]), listing["phone"], listing["whatsapp"],
                        json.dumps(listing["facts"] or []), int(listing["screen"] or False)))
        return {"id": id, "key": key}

    def change(self, id, key, body):
        """The owner's new version. It waits to be looked at again; photos no longer used are deleted."""
        listing = listing_body(body)
        if listing is None:
            raise Problem(400)
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            before = self.row(db, id, key)
            self.check_photos(db, id, listing)
            today = self.sold_after(before, listing["menu"])
            db.execute("""UPDATE listings SET shown = 0, changed = ?, name = ?, kind = ?, about = ?, lat = ?, lon = ?,
                          station = ?, cover = ?, menu = ?, phone = ?, whatsapp = ?, today = ?,
                          facts = COALESCE(?, facts), screen = COALESCE(?, screen) WHERE id = ?""",
                       (self.clock(), listing["name"], listing["kind"], listing["about"], listing["lat"], listing["lon"],
                        listing["station"], listing["cover"], self.json.dumps(listing["menu"]), listing["phone"], listing["whatsapp"], today,
                        None if listing["facts"] is None else json.dumps(listing["facts"]),
                        None if listing["screen"] is None else int(listing["screen"]), id))
            used = {listing["cover"], *(i["photo"] for i in listing["menu"])}
            for (name,) in db.execute("SELECT name FROM listing_photos WHERE listing = ?", (id,)).fetchall():
                if name not in used:
                    db.execute("DELETE FROM listing_photos WHERE name = ?", (name,))
                    (self.photos / name).unlink(missing_ok=True)

    def add_photo(self, id, key, data, fresh=anybody):
        """A JPEG the owner's phone has made small. Answers its name."""
        if not is_jpeg(data):
            raise Problem(400)
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            self.row(db, id, key)
            if db.execute("SELECT COUNT(*) FROM listing_photos WHERE listing = ?", (id,)).fetchone()[0] >= PHOTOS_EACH:
                raise Problem(429)
            if shutil.disk_usage(self.photos).free < DISK_KEPT_FREE:
                raise Problem(507)
            fresh("photos", PHOTOS_FROM_ONE_ADDRESS)
            name = f"{secrets.token_hex(12)}.jpg"
            (self.photos / name).write_bytes(data)
            db.execute("INSERT INTO listing_photos (name, listing) VALUES (?, ?)", (name, id))
        return name

    def photo(self, name):
        """A photo of a listing that is shown, or of any listing for its owner's preview: the bytes, or None."""
        if not PHOTO_NAME.fullmatch(name):
            return None
        with closing(self.open()) as db:
            if not db.execute("SELECT 1 FROM listing_photos WHERE name = ?", (name,)).fetchone():
                return None
        file = self.photos / name
        return file.read_bytes() if file.is_file() else None

    def remove(self, id, key):
        with closing(self.open()) as db, db:
            self.row(db, id, key)
            for (name,) in db.execute("SELECT name FROM listing_photos WHERE listing = ?", (id,)).fetchall():
                (self.photos / name).unlink(missing_ok=True)
            for table, column in (("listing_photos", "listing"), ("listing_counts", "listing"), ("wish_answers", "listing"), ("listings", "id")):
                db.execute(f"DELETE FROM {table} WHERE {column} = ?", (id,))

    def shown(self):
        """Every listing that has been looked at and is shown to visitors."""
        with closing(self.open()) as db:
            return [self.public(row) for row in db.execute("SELECT * FROM listings WHERE shown = 1 ORDER BY name")]

    def own(self, id, key):
        """The owner's view: their listing, whether it is shown, and the last 14 days' counts."""
        with closing(self.open()) as db:
            row = self.row(db, id, key)
            since = (datetime.fromtimestamp(self.clock(), UAE).date() - timedelta(days=13)).isoformat()
            counts = {what: {"today": 0, "days14": 0} for what in COUNTED}
            for r in db.execute("SELECT date, what, n FROM listing_counts WHERE listing = ? AND date >= ?", (id, since)):
                counts[r["what"]]["days14"] += r["n"]
                if r["date"] == self.today():
                    counts[r["what"]]["today"] += r["n"]
            answers = {r["what"]: r["answer"] for r in db.execute("SELECT what, answer FROM wish_answers WHERE listing = ?", (id,))}
            things = self.things(db)
            answers = {what: answer for what, answer in answers.items() if what in WISHES or what in things}
            return {"listing": {**self.public(row), "screen": bool(row["screen"])}, "shown": bool(row["shown"]), "counts": counts, "wishes": answers,
                    "things": {what: things[what] for what in answers if what in things}}

    @staticmethod
    def things(db):
        """The names of what visitors typed (visits.py Book.things): {id: {"en", "ar"}}, without the hidden ones."""
        return {r["id"]: {"en": r["en"], "ar": r["ar"]} for r in db.execute("SELECT id, en, ar FROM wish_things WHERE NOT hidden")}

    # ---------- what visitors could not find, and who has it ----------

    def answer_wish(self, id, key, body):
        """An owner answers one wish at their own station: {"what": "coffee", "answer": "have" | "could" | null}; null takes
        it back. Only for a listing that visitors can see, so nobody unchecked is ever named beside a wish."""
        if type(body) is not dict or set(body) != {"what", "answer"} or type(body["what"]) is not str:
            raise Problem(400)
        if body["answer"] is not None and (type(body["answer"]) is not str or body["answer"] not in WISH_ANSWERS):
            raise Problem(400)
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            if body["what"] not in WISHES and not db.execute("SELECT 1 FROM wish_things WHERE id = ? AND NOT hidden", (body["what"],)).fetchone():
                raise Problem(400)
            if not self.row(db, id, key)["shown"]:
                raise Problem(409)
            if body["answer"] is None:
                db.execute("DELETE FROM wish_answers WHERE listing = ? AND what = ?", (id, body["what"]))
            else:
                db.execute("""INSERT INTO wish_answers (listing, what, answer, date) VALUES (?, ?, ?, ?)
                              ON CONFLICT (listing, what) DO UPDATE SET answer = excluded.answer, date = excluded.date""",
                           (id, body["what"], body["answer"], self.today()))

    def with_answers(self, wishes):
        """The wishes, each with how many shown businesses at that station answered it; and who has what ("could" is a plan,
        so it is only ever counted, never shown to visitors as a place to go)."""
        with closing(self.open()) as db:
            rows = db.execute("""SELECT l.id, l.name, l.station, a.what, a.answer FROM wish_answers a JOIN listings l ON l.id = a.listing
                                 WHERE l.shown = 1 ORDER BY l.name""").fetchall()
            things = self.things(db)
        rows = [r for r in rows if r["what"] in WISHES or r["what"] in things]
        answered = {}
        for r in rows:
            answered[(r["station"], r["what"])] = answered.get((r["station"], r["what"]), 0) + 1
        return {"wishes": [{**w, "answers": answered.get((w["station"], w["what"]), 0)} for w in wishes],
                "have": [{"station": r["station"], "what": r["what"], "id": r["id"], "name": r["name"],
                          **({"thing": things[r["what"]]} if r["what"] in things else {})} for r in rows if r["answer"] == "have"]}

    def count(self, id, what):
        """One more view, menu opened, directions tapped or share, for a listing that is shown."""
        if what not in COUNTED or type(what) is not str:
            raise Problem(400)
        with closing(self.open()) as db, db:
            if not db.execute("SELECT 1 FROM listings WHERE id = ? AND shown = 1", (id,)).fetchone():
                raise Problem(404)
            db.execute("""INSERT INTO listing_counts (listing, date, what, n) VALUES (?, ?, ?, 1)
                          ON CONFLICT (listing, date, what) DO UPDATE SET n = n + 1""", (id, self.today(), what))

    # ---------- for whoever runs the server ----------

    def stations(self):
        """{id: (lat, lon), or None for one we have no place for}; None if we have no list."""
        try:
            return {s["id"]: (s["lat"], s["lon"]) if type(s.get("lat")) in (int, float) and type(s.get("lon")) in (int, float) else None
                    for s in json.loads(self.stations_file.read_text("utf-8"))["stations"]}
        except (AttributeError, OSError, ValueError, KeyError):
            return None

    def reasons(self, db, row, every=None):
        """What our own checks (checks.py) say about a listing, for the person who approves it."""
        every = every or db.execute("SELECT id, name, phone, whatsapp FROM listings").fetchall()
        return listing_reasons(self.public(row), [o for o in every if o["id"] != row["id"]], self.stations())

    def waiting(self):
        """New and changed listings, and shown ones that visitors reported, each with our checks' reasons."""
        with closing(self.open()) as db:
            every = db.execute("SELECT id, name, phone, whatsapp FROM listings").fetchall()
            return [{**self.public(row), "screen": bool(row["screen"]), "reports": row["reports"], "shown": bool(row["shown"]), "reasons": self.reasons(db, row, every),
                     "photos": [n for n in [row["cover"]] + [i["photo"] for i in self.json.loads(row["menu"])] if n]}
                    for row in db.execute("SELECT * FROM listings WHERE shown = 0 OR reports > 0 ORDER BY shown, changed").fetchall()]

    def set_shown(self, id, shown, anyway=False):
        """Only ever a person's choice. 409 while our checks find too little in it, unless they say `anyway`."""
        with closing(self.open()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            row = self.row(db, id)
            if shown and not anyway and any(r["holds"] for r in self.reasons(db, row)):
                raise Problem(409)
            db.execute("UPDATE listings SET shown = ?, reports = 0 WHERE id = ?", (int(shown), id))
