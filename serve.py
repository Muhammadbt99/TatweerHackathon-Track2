"""Run the app on this computer:  python serve.py   then open http://localhost:8000
An owner said yes:               python serve.py --owner-yes <place-id>   (and --owner-no to take it back)
A new link for a cafe's board:   python serve.py --new-board <place-id>
Made-up groups on a board:       python serve.py --visits <place-id>   (then --remove-visits <place-id> 12-40)
The totals, for evidence/:       python serve.py --counts > evidence/visits-days.csv
Let phones on this Wi-Fi in:     python serve.py --host 0.0.0.0   (for audience mode in a live demo)
Behind a public web address:     python serve.py --allow-host qadimoon.example   (the name people type)

Python's built-in server only lets 5 requests wait in line, and Windows refuses the rest.
The app asks for about 30 files at once, so we make the line longer.

It would also hand out everything in this folder, even our git history. So we only serve
the files the app needs: the list in sw.js, which a test keeps complete.

Addresses that start with /api/ are the Visitor Board. The rules behind them are in visits.py.
"""
import argparse
import base64
import hashlib
import html
import ipaddress
import csv
import gzip
import io
import json
import re
import secrets
import signal
import socket
import sqlite3
import sys
import threading
import time
from functools import lru_cache, partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from types import SimpleNamespace
from urllib.parse import parse_qs, unquote, urlsplit

from visits import WISH_DAYS, WRITES_A_MINUTE, Book, Patience, Problem, Rooms, anybody, counts_csv
from listings import PHOTO_MOST, Listings
from guide import Guide
from reader import TEXT_MOST, WISH_TEXT_MOST, Reader
from maps import LINK_MOST, maps_api
from gatherings import Gatherings, gatherings_api

HERE = Path(__file__).resolve().parent
BIGGEST = 1000  # bytes. A visit is about 170.
SITE_WRITES_A_MINUTE = 600  # behind a proxy, for everyone together, for each kind of write
# A hall of people shares one Wi-Fi address, so one address may do what 60 people do, and not much more.
ADDRESS_WRITES_A_MINUTE = 300  # of one kind
FROM_ONE_ADDRESS = 70  # new things of one kind (taps for one cafe, listings, answers) in NEW_SECONDS. Less than any cap for everybody.
NEW_SECONDS = 6 * 3600
QUESTIONS_FROM_ONE_ADDRESS = 200
READ_MOST = 120  # seconds to send us one whole request, photo and all, however busily it drips in
LINES_MOST = 500  # lines still waiting to say what they want. Past that, the one silent longest makes way...
LINE_YOUNG = 5  # ...if it has had this many seconds: a real phone needs far less
SAME_AGAIN = 20  # times a minute one phone may change the same tap
LISTING_MOST = 12000  # bytes: a business with a 20-line menu
ASK_MOST = 8000  # bytes: a question and two earlier questions with their answers

# The only pages that may ask for something: an owner pins their business and may say it aloud; a visitor may ask Liwa aloud.
MAY_ASK = {"/": ("geolocation",), "/index.html": ("geolocation",),  # "Send where I am" goes in the visitor's own message (js/where-am-i.js)
           "/mine.html": ("geolocation", "microphone"), "/ask.html": ("microphone",)}

# What the pages may load: only our own files. Inline styles are allowed because the screens set small style
# values (a stop's place in the slide-in, for example). The only inline scripts are our own small ones
# (each page's "Something didn't load" fallback, and any one-line handler); each is allowed by its exact hash,
# worked out when the server starts, so changing one can never quietly let other code run.
def safety_headers(folder, files, https=False):
    handlers = {html.unescape(m) for name in sorted(files) if name.endswith(".html")
                for m in re.findall(r'\son[a-z]+="([^"]*)"', (folder / name).read_text("utf-8"))}
    # and the small inline <script> blocks that show "Something didn't load" when a page cannot start
    blocks = {m for name in sorted(files) if name.endswith(".html")
              for m in re.findall(r"<script>(.*?)</script>", (folder / name).read_text("utf-8"), re.S)}
    hashes = "".join(f" 'sha256-{base64.b64encode(hashlib.sha256(h.encode()).digest()).decode()}'" for h in sorted(handlers | blocks))
    script = f"'self' 'unsafe-hashes'{hashes}" if hashes else "'self'"
    return {
        # the cafe's board asks Open-Meteo for Liwa's weather (js/busy.js): no key, and nothing about anyone is sent
        "Content-Security-Policy": f"default-src 'self'; script-src {script}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
                                   "font-src 'self'; connect-src 'self' https://api.open-meteo.com; frame-src 'self'; frame-ancestors 'self'; object-src 'none'; "
                                   "base-uri 'none'; form-action 'self'",
        "X-Frame-Options": "SAMEORIGIN",  # stage.html shows the phone and the board in frames from this same server
        "Referrer-Policy": "no-referrer",
        "X-Content-Type-Options": "nosniff",
        # no page may ask where anyone is, listen or watch (except the pages in MAY_ASK, each for its own button)
        "Permissions-Policy": "geolocation=(), camera=(), microphone=(), payment=(), usb=()",
        **({"Strict-Transport-Security": "max-age=2592000"} if https else {}),  # our public address is always https
    }


def host_allowed(host, port, names=()):
    """Another website can point its own name at this computer (DNS rebinding) and then talk to the Visitor Board
    as if it were us. Its name is in the Host header, so we only answer to an address (127.0.0.1, a Wi-Fi address,
    [::1]) or localhost on our port, or a name the person running the server allowed with --allow-host."""
    try:
        parts = urlsplit(f"//{host}")
        name, asked = (parts.hostname or "").lower(), parts.port or 80
    except ValueError:
        return False
    if name in names:
        return True
    if name != "localhost":
        try:
            ipaddress.ip_address(name)
        except ValueError:
            return False
    return asked == port


def public_files(folder):
    listed = re.search(r"const FILES = \[(.*?)\];", (folder / "sw.js").read_text("utf-8"), re.S).group(1)
    return (set(re.findall(r"'([^']+)'", listed)) - {"./"}) | {"sw.js", "icons/share.jpg",  # the picture in a link's preview: no phone needs to keep it
            "app/Qadimoon.apk", ".well-known/assetlinks.json"}  # the Android app, and the note that says it is ours


@lru_cache(maxsize=2)
def place_names(file, changed):  # `changed`: the file's own time, so new places are read again
    return {p["id"]: p["name"] for p in json.loads(Path(file).read_text("utf-8"))["places"]}


def for_place(page, names, arabic=False):
    """The app's first page with a place's name in its preview, for the link a cafe posts: ./?go=almaha-cafe"""
    name = html.escape(names["ar" if arabic else "en"], quote=True)
    title = f"هل تزور {name}؟" if arabic else f"Going to {name}?"
    line = (f"خطّط يومك بالقطار أو السيارة أو الحافلة، مع وقت لزيارة {name}." if arabic
            else f"Plan your day by car, bus or train, with time for {name}.")
    page = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m[1] + title, page, count=1)
    return re.sub(r'(<meta property="og:description" content=")[^"]*', lambda m: m[1] + line, page, count=1)


# ---------- the Visitor Board: what each address does ----------

MAKING = threading.RLock()  # the first phones after a restart arrive together: they must all get the same one


def one_of(book, name, make):
    if getattr(book, name, None) is None:
        with MAKING:
            if getattr(book, name, None) is None:
                setattr(book, name, make())
    return getattr(book, name)


def listings_of(book):
    """Local businesses live in the same file as the visits, their photos in a folder beside it."""
    return one_of(book, "listings", lambda: Listings(book.open, book.file.parent / "photos", book.clock, book.places_file.with_name("stations.json")))


def guide_of(book):
    """Ask about Liwa: answers from our data files and the shown listings."""
    return one_of(book, "guide", lambda: Guide(HERE / "data", listings_of(book), book.clock))


def reader_of(book):
    """An owner's sentence into the form's fields, and a photo of a label into places on our list (reader.py)."""
    return one_of(book, "reader", lambda: Reader(HERE / "data", listings_of(book), book.clock))


def gatherings_of(book):
    """Everybody else who expects people: gatherings.py, in the same file as the visits."""
    return one_of(book, "gatherings", lambda: Gatherings(book.open, book.clock))


def rooms_of(book):
    """The live demos open right now. In memory only: a restart closes them."""
    return one_of(book, "rooms", lambda: Rooms(book.clock))


class Calendars:
    """Calendar files on their way to an iPhone, which only offers "Add to Calendar" for a file from a website.
    Held in memory for a few minutes, never written down."""

    MOST, KEEP, SIZE = 300, 300, 64 * 1024  # files, seconds, bytes

    def __init__(self, clock=time.monotonic):
        self.clock, self.lock, self.files = clock, threading.Lock(), {}

    def _tidy(self):
        old = self.clock() - self.KEEP
        self.files = {id: kept for id, kept in self.files.items() if kept[0] > old}

    def hold(self, body):
        text = body.get("text")
        if type(text) is not str or not text.startswith("BEGIN:VCALENDAR\r\n") or not text.endswith("END:VCALENDAR\r\n"):
            raise Problem(400)
        try:
            data = text.encode("utf-8")
        except UnicodeEncodeError:
            raise Problem(400) from None
        with self.lock:
            self._tidy()
            while len(self.files) >= self.MOST:
                del self.files[next(iter(self.files))]  # the oldest: a phone fetches its own within seconds
            id = secrets.token_hex(16)
            self.files[id] = (self.clock(), data)
        return {"id": id}

    def get(self, id):
        with self.lock:
            self._tidy()
            return self.files.get(id, (0, None))[1]


CALENDARS = Calendars()


def api(book, method, path, headers, read, read_photo=None, fresh=anybody):
    key = headers.get("X-Board-Key", "")
    if (method, path) == ("GET", "boards"):
        return {"boards": book.receiving()}
    if (method, path) == ("GET", "says"):  # what owners said about today: public, no key
        return {"says": book.says(), "now": int(book.clock() * 1000)}
    if path == "listings" or path.startswith("listings/"):
        return listings_api(listings_of(book), method, path, headers, read, read_photo, fresh)
    if path == "gatherings" or path.startswith("gatherings/"):
        return gatherings_api(gatherings_of(book), method, path, key, read, fresh)
    if (method, path) == ("GET", "ask"):  # can this server answer questions?
        return {"available": guide_of(book).available()}
    if (method, path) == ("POST", "ask"):  # a question and up to two earlier ones: nothing is kept
        if not guide_of(book).available():
            raise Problem(503)
        body = read(ASK_MOST)
        fresh("ask", QUESTIONS_FROM_ONE_ADDRESS)
        return guide_of(book).ask(body)
    if (method, path) == ("POST", "read-listing"):  # an owner's own words, into the form: nothing is kept or published
        return reader_of(book).read(read(TEXT_MOST * 8), fresh)
    if (method, path) == ("POST", "find-photo") and read_photo:  # "where did I buy this?": the photo is not kept
        return reader_of(book).find(read_photo(), fresh)
    if (method, path) == ("POST", "maps-link"):  # where is the place in this Google Maps link? nothing is kept
        return maps_api(read(LINK_MOST * 4), fresh)
    if (method, path) == ("POST", "calendar"):  # a calendar file an iPhone will open in a moment
        return CALENDARS.hold(read(Calendars.SIZE))
    if (method, path) == ("POST", "feedback"):  # "Did this plan help?": yes or no, and a few words
        book.feedback(read(), fresh)
        return {}
    if (method, path) == ("POST", "wishes"):  # "I couldn't find...": a station and one thing from a short list
        book.wish(read())
        return {}
    if (method, path) == ("GET", "reviews"):  # what guests who really came thought: public, as counts
        return {"reviews": book.reviews()}
    if found := re.fullmatch(r"reviews/([0-9a-f]{32})", path):  # one guest's review, for the visit with this number
        if method == "POST":
            book.review(found[1], read())
            return {}
    if (method, path) == ("POST", "wishes/say"):  # the same in the visitor's own words: only the things in them are counted
        return reader_of(book).wish(read(WISH_TEXT_MOST * 8), book, fresh)
    if (method, path) == ("GET", "wishes"):  # what visitors could not find, as counts: public, no key
        return {**listings_of(book).with_answers(book.wishes()), "days": WISH_DAYS}

    if (method, path) == ("GET", "numbers"):  # the public totals: no names, never one cafe's numbers
        return {**book.numbers(), "listed": len(listings_of(book).shown())}
    if found := re.fullmatch(r"rooms/([a-z0-9]{8,40})/step", path):  # the big screen sends the train off, or answers it
        if method == "POST":
            rooms_of(book).step(found[1], key, read())
            return {}
    if found := re.fullmatch(r"rooms/([a-z0-9]{8,40})(?:/([0-9a-f]{32}))?", path):  # a live demo: stage.html and the phones around it
        name, id = found.groups()
        if method in ("GET", "POST") and not id:  # POST opens it, GET asks again
            return rooms_of(book).open(name, key, read()) if method == "POST" else rooms_of(book).look(name, key)
        if method == "GET":  # a phone: has the train left, and is the cafe ready?
            return rooms_of(book).follow(name, id)
        if method == "PUT" and id:
            rooms_of(book).send(name, {**read(), "id": id})
            return {}
        if method == "DELETE" and id:
            rooms_of(book).cancel(name, id)
            return {}

    if found := re.fullmatch(r"visits/([0-9a-f]{32})", path):
        if method == "GET":
            return book.status(found[1])
        if method == "PUT":
            book.send({**read(), "id": found[1]}, door=headers.get("X-Join-Door"), fresh=fresh)  # the door: only for audience taps
            return {}
        if method == "DELETE":
            book.cancel(found[1])
            return {}

    if (found := re.fullmatch(r"here/([0-9a-f]{32})", path)) and method == "POST":  # a guest scanned the cafe's changing code
        book.here(found[1], read(), fresh)
        return {}

    if found := re.fullmatch(r"boards/([a-z0-9-]{1,60})(/came|/code|/counts|/audience|/status|/ready)?", path):
        place, what = found.groups()
        if (method, what) == ("GET", None):
            return {"visits": book.look(place, key), "say": book.own_say(place), "ready": book.ready_trains(place), "reviews": book.reviews(place), "now": int(book.clock() * 1000)}
        if (method, what) == ("GET", "/code"):  # the changing code guests scan (proof.py)
            return book.live_code(place, key)
        if (method, what) == ("GET", "/counts"):
            return {"counts": book.counts(place, key)}
        if (method, what) == ("POST", "/came"):
            body = read()
            book.mark(place, key, body.get("key"), body.get("came"))
            return {}
        if (method, what) == ("POST", "/ready"):  # "We're ready", for everyone off one train
            book.set_ready(place, key, read())
            return {}
        if (method, what) == ("POST", "/audience"):
            return {"audience": book.audience(place, key, read().get("open"))}
        if (method, what) == ("POST", "/status"):  # open, busy or closed today, and a short line
            return {"say": book.tell(place, key, read())}

    raise Problem(404)


def listings_api(listings, method, path, headers, read, read_photo, fresh=anybody):
    """Local businesses: anyone sees the shown ones; the owner's key edits one; visitors' taps are counted."""
    key = headers.get("X-Listing-Key", "")
    if path == "listings":
        if method == "GET":
            return {"listings": listings.shown()}
        if method == "POST":
            return listings.add(read(LISTING_MOST), fresh)
    if found := re.fullmatch(r"listings/([0-9a-f]{16})(/photos|/seen|/today|/left|/report|/wish)?", path):
        id, what = found.groups()
        if (method, what) == ("GET", None):
            return listings.own(id, key)
        if (method, what) == ("PUT", None):
            listings.change(id, key, read(LISTING_MOST))
            return {}
        if (method, what) == ("DELETE", None):
            listings.remove(id, key)
            return {}
        if (method, what) == ("POST", "/photos") and read_photo:
            return {"photo": listings.add_photo(id, key, read_photo(), fresh)}
        if (method, what) == ("PUT", "/today"):
            listings.set_today(id, key, read())
            return {}
        if (method, what) == ("PUT", "/left"):  # food left before closing
            return {"left": listings.set_left(id, key, read())}
        if (method, what) == ("DELETE", "/left"):
            listings.clear_left(id, key)
            return {}
        if (method, what) == ("PUT", "/wish"):  # "I have this" or "I could start", for something visitors could not find
            listings.answer_wish(id, key, read())
            return {}
        if (method, what) == ("POST", "/report"):
            listings.report(id)
            return {}
        if (method, what) == ("POST", "/seen"):
            listings.count(id, read().get("what"))
            return {}
    raise Problem(404)


# Text files travel compressed: about a quarter of the size, which is what a phone on a weak signal feels most.
TAKES_GZIP = r"\bgzip\b(?!\s*;\s*q=0(\.0*)?\s*(,|$))"
PACKED = {".html", ".css", ".js", ".json", ".svg", ".webmanifest"}


@lru_cache(maxsize=256)
def packed(file, changed):  # `changed`: the file's own time, so a new version is packed again
    return gzip.compress(Path(file).read_bytes(), 6, mtime=0)


class Patient(io.RawIOBase):
    """Reads one request from a line, and gives up when all of it has taken READ_MOST seconds."""

    def __init__(self, line, quiet):
        self.line, self.quiet, self.ends = line, quiet, time.monotonic() + READ_MOST

    def readable(self):
        return True

    def readinto(self, into):
        left = self.ends - time.monotonic()
        if left <= 0:
            raise TimeoutError
        self.line.settimeout(min(self.quiet, left))
        try:
            return self.line.recv_into(into)
        finally:
            self.line.settimeout(self.quiet)


class Server(ThreadingHTTPServer):
    request_queue_size = 1024  # a hall opening the app at once: past this, phones wait a second and try again
    allowed_hosts = ()  # names from --allow-host, besides addresses and localhost
    allow_reuse_address = sys.platform != "win32"  # or Windows lets two servers share one port, and you never know which one answers

    def __init__(self, *args, **kwargs):
        self.lines, self.waiting, self.lock = set(), {}, threading.Lock()  # every open line; those we have not heard out yet
        super().__init__(*args, **kwargs)

    def process_request(self, line, address):
        now, late = time.monotonic(), None
        with self.lock:
            if len(self.waiting) >= LINES_MOST:
                first = next(iter(self.waiting))
                if now - self.waiting[first] > LINE_YOUNG:
                    late = first
                    del self.waiting[first]
            self.lines.add(line)
            self.waiting[line] = now
        if late:
            try:
                late.shutdown(socket.SHUT_RDWR)  # its own thread sees the end and tidies up
            except OSError:
                pass
        super().process_request(line, address)

    def heard(self, line):
        with self.lock:
            self.waiting.pop(line, None)

    def shutdown_request(self, line):
        with self.lock:
            self.waiting.pop(line, None)
            self.lines.discard(line)
        super().shutdown_request(line)

    def handle_error(self, line, address):
        """Python's own message shows the visitor's address and what they sent: ours says only what kind of problem."""
        error = sys.exception() if hasattr(sys, "exception") else sys.exc_info()[1]
        if not isinstance(error, (ConnectionError, TimeoutError)):  # a phone that hung up is not a problem
            print("Something went wrong:", type(error).__name__, file=sys.stderr)

    def finish(self, seconds=5):
        """A restart: nobody new, and those already here get their answer."""
        self.server_close()
        ends = time.monotonic() + seconds
        while self.lines and time.monotonic() < ends:
            time.sleep(0.05)


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript",  # some Windows PCs get this wrong
                      ".apk": "application/vnd.android.package-archive"}
    version_string = staticmethod(lambda: "Qadimoon")  # never tell the world which Python we run
    timeout = 60  # nobody can hold a line open and say nothing for longer. Browsers open spare lines early, so a slow phone needs some time

    def __init__(self, *args, files, book, patience, counting, limits, safety, behind_proxy=False, **kwargs):
        self.files, self.book, self.patience, self.counting, self.safety = files, book, patience, counting, safety
        self.limits, self.behind_proxy = limits, behind_proxy
        self.unread = 0  # bytes of a message we have not read yet
        super().__init__(*args, **kwargs)

    def setup(self):
        super().setup()
        self.rfile = io.BufferedReader(Patient(self.connection, self.timeout))

    def send_response(self, *args):
        self.server.heard(self.connection)
        super().send_response(*args)

    # ---------- files ----------

    # Both GET and HEAD come through here. Only an exact name on the list gets a file.
    def send_head(self):
        try:
            address = urlsplit(self.path)
        except ValueError:  # an address that is not one, like http://[
            self.send_error(400)
            return None
        name = unquote(address.path).removeprefix("/")
        if name == "drivers.html":  # its old name, still on paper and in messages
            self.send_response(301)
            self.send_header("Location", "/taxi.html" + (f"?{address.query}" if address.query else ""))
            self.send_header("Content-Length", "0")
            self.end_headers()
            return None
        if name and f"{name}/" in self.files:  # a folder on the list, asked for without its last slash: /demo
            self.send_response(301)
            self.send_header("Location", f"/{name}/" + (f"?{address.query}" if address.query else ""))
            self.send_header("Content-Length", "0")
            self.end_headers()
            return None
        if name and name not in self.files:
            self.send_error(404)
            return None
        if name in ("", "index.html") and (go := (asked := parse_qs(address.query)).get("go")) and (page := self.place_page(go[0], asked.get("lang") == ["ar"])):
            return page
        self.path = f"/{name or 'index.html'}"
        file = Path(self.translate_path(self.path))
        if file.is_dir():
            file /= "index.html"
        if file.suffix not in PACKED or not re.search(TAKES_GZIP, self.headers.get("Accept-Encoding", "")):
            return super().send_head()
        try:
            about = file.stat()
            changed = self.date_time_string(about.st_mtime)
            if self.headers.get("If-Modified-Since") == changed:
                return super().send_head()  # "you have the newest one"
            data = packed(str(file), about.st_mtime_ns)
        except OSError:
            self.send_error(404)
            return None
        self.send_response(200)
        self.send_header("Content-Type", self.guess_type(str(file)))
        self.send_header("Content-Encoding", "gzip")
        self.send_header("Vary", "Accept-Encoding")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Last-Modified", changed)
        self.end_headers()
        return io.BytesIO(data)

    def place_page(self, id, arabic=False):
        """The first page for a place's own link, or None: then it is served as always."""
        try:
            places = Path(self.translate_path("/data/places.json"))
            name = place_names(str(places), places.stat().st_mtime_ns).get(id)
            if name is None:
                return None
            data = for_place(Path(self.translate_path("/index.html")).read_text("utf-8"), name, arabic).encode()
        except (OSError, ValueError, KeyError):
            return None
        small = re.search(TAKES_GZIP, self.headers.get("Accept-Encoding", ""))
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        if small:
            data = gzip.compress(data, 6, mtime=0)
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Vary", "Accept-Encoding")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        return io.BytesIO(data)

    def end_headers(self):
        may = MAY_ASK.get(getattr(self, "path", "").split("?")[0], ())  # a request that made no sense has no path
        for name, value in self.safety.items():
            if name == "Permissions-Policy":
                for what in may:
                    value = value.replace(f"{what}=()", f"{what}=(self)")
            self.send_header(name, value)
        super().end_headers()

    # ---------- the Visitor Board ----------

    def do_GET(self):
        try:
            urlsplit(self.path)
        except ValueError:  # an address that is not one, like http://[
            return self.send_error(400)
        try:
            if found := re.fullmatch(r"/l/([0-9a-f]{16})", urlsplit(self.path).path):
                return self.send_preview(found[1], urlsplit(self.path).query)
            if found := re.fullmatch(r"/api/photos/([0-9a-f]{24}\.jpg)", urlsplit(self.path).path):
                return self.send_photo(found[1])
        except sqlite3.Error as error:  # both read the file before they say anything
            print("The visits file has a problem:", error, file=sys.stderr)
            return self.send_error(503)
        if found := re.fullmatch(r"/api/calendar/([0-9a-f]{32})\.ics", urlsplit(self.path).path):
            return self.send_calendar(found[1])
        if self.path.startswith("/api/"):
            self.answer_api("GET")
        else:
            super().do_GET()

    def do_PUT(self):
        self.answer_api("PUT")

    def do_POST(self):
        self.answer_api("POST")

    def do_DELETE(self):
        self.answer_api("DELETE")

    def address(self):
        """Whose turn it is, for the limits only: never saved or printed. Behind a proxy it is the address the proxy
        saw (Traefik writes X-Real-Ip itself), or None when that says nothing about who is asking."""
        if not self.behind_proxy:
            return self.client_address[0]
        try:
            seen = ipaddress.ip_address(self.headers.get("X-Real-Ip", "").strip())
        except ValueError:
            return None
        if not seen.is_global:
            return None  # the proxy's own network
        return str(seen) if seen.version == 4 else str(ipaddress.ip_network((seen, 64), strict=False))  # one home has a whole /64

    def fresh(self, kind, most=FROM_ONE_ADDRESS):
        """Something new is about to be kept: does this address still have room for it?"""
        address = self.address()
        if address and not self.limits.new.allows((address, kind), most):
            raise Problem(429)

    def answer_api(self, method):
        length = self.headers.get("Content-Length", "")
        self.unread = int(length) if re.fullmatch(r"\d{1,9}", length, re.ASCII) else 0
        try:
            path = urlsplit(self.path).path
            if not path.startswith("/api/"):
                raise Problem(404)
            if not host_allowed(self.headers.get("Host", ""), self.server.server_address[1], self.server.allowed_hosts):
                raise Problem(403)
            path, who = path.removeprefix("/api/"), self.client_address[0]
            # A live demo has its own limits (Rooms), so nobody can stop it by keeping the rest of the site busy.
            counted = method != "GET" and not path.startswith("rooms/")
            if method != "GET":
                self.check_origin()
            # Counting who saw a listing has its own limit: a hall scrolling the food page must not use up what an "I'm coming" needs.
            patience = self.counting if re.fullmatch(r"listings/[^/]+/seen", path) else self.patience
            # Each kind of write has its own room, and so has each cafe's board (only its key gets that far): a flood of one never stops another.
            kind = re.match(r"boards/[^/]*|[^/]*", path)[0] + (" DELETE" if method == "DELETE" else "")
            turns = [(patience, (who, kind))]
            if patience is self.patience:
                if address := self.address():
                    turns.append((self.limits.steady, (address, kind)))
                if re.fullmatch(r"(visits|here|gatherings/[^/]+/guests)/[^/]+", path):  # one phone, changing its mind
                    turns.append((self.limits.same, path))
            if counted and not all(limit.has_room(key) for limit, key in turns):
                raise Problem(429)
            report = (self.address(), path) if re.fullmatch(r"listings/[0-9a-f]{16}/report", path) else None
            # One person must not be able to put "check first" on a business by tapping three times: the same report from
            # the same address counts once a day, and they are thanked all the same.
            told = report and not self.limits.reports.has_room(report)
            answer = {} if told else api(self.book, method, path, self.headers, self.read_json, self.read_photo, self.fresh)
            status, answer = 200, {"ok": True, **answer}
            if report and not told:
                self.limits.reports.count(report)
            if counted:  # only what we took: junk must not use up what real visitors need
                for limit, key in turns:
                    limit.count(key)
        except Problem as problem:
            status, answer = problem.status, {"ok": False}
        except TimeoutError:  # they stopped in the middle
            status, answer, self.unread = 408, {"ok": False}, 0
        except sqlite3.Error as error:
            print("The visits file has a problem:", error, file=sys.stderr)
            status, answer = 503, {"ok": False}
        except Exception as error:  # anything we did not expect: a plain "no", and the server keeps going
            print("Something went wrong:", type(error).__name__, file=sys.stderr)
            status, answer = 500, {"ok": False}
        if self.unread:  # hear them out a little, or the line breaks before they can hear our "no"
            try:
                self.rfile.read(min(self.unread, 64 * 1024))
            except OSError:
                pass
        body = json.dumps(answer).encode()
        self.close_connection = True
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def check_origin(self):
        origin = self.headers.get("Origin")  # another website must not be able to send visits from your browser
        if origin and urlsplit(origin).netloc != self.headers.get("Host"):
            raise Problem(403)

    def send_preview(self, id, query):
        """A business's link, as shared or printed in a QR code: a page that apps like WhatsApp read for the
        preview (name, a line, the photo), and that sends people on to its menu at once."""
        listing = listings_of(self.book).preview(id)
        src = "?src=qr" if query == "src=qr" else "?src=share"  # links from before the mark were all shared ones
        to = f"../food.html{src}#{id}"
        host = self.headers.get("Host", "")
        if listing is None or not host_allowed(host, self.server.server_address[1], self.server.allowed_hosts):
            title, line, image = "Qadimoon", "", None
        else:
            title = listing["name"]
            line = listing["about"] or ", ".join(i["name"] for i in listing["menu"][:4])
            image = f"https://{host}/api/photos/{listing['cover']}" if listing["cover"] else None
        e = lambda text: html.escape(text, quote=True)
        page = f"""<!doctype html><html><head><meta charset="utf-8"><title>{e(title)}</title>
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(line)}">
<meta property="og:site_name" content="Qadimoon"><meta property="og:type" content="website">
{f'<meta property="og:image" content="{e(image)}"><meta name="twitter:card" content="summary_large_image">' if image else ''}
<meta http-equiv="refresh" content="0; url={e(to)}"></head><body><a href="{e(to)}">{e(title)}</a></body></html>""".encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(page)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(page)

    def send_photo(self, name):
        data = listings_of(self.book).photo(name)
        if data is None:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", "image/jpeg")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "public, max-age=31536000, immutable")  # a photo's name never changes
        self.end_headers()
        self.wfile.write(data)

    def send_calendar(self, id):
        data = CALENDARS.get(id)
        if data is None:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", "text/calendar; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Content-Disposition", 'inline; filename="qadimoon.ics"')
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def read_photo(self):
        """A JPEG sent as it is (Content-Type: image/jpeg), at most PHOTO_MOST bytes."""
        length = self.headers.get("Content-Length", "")
        if not re.fullmatch(r"\d{1,9}", length, re.ASCII):
            raise Problem(411)
        self.unread = 0
        if int(length) > PHOTO_MOST:
            self.rfile.read(min(int(length), 2 * PHOTO_MOST))
            raise Problem(413)
        data = self.rfile.read(int(length))
        self.server.heard(self.connection)  # all here: an answer that takes a while is not a silent line
        if self.headers.get_content_type() != "image/jpeg":
            raise Problem(415)
        return data

    def read_json(self, most=BIGGEST):
        length = self.headers.get("Content-Length", "")
        if not re.fullmatch(r"\d{1,9}", length, re.ASCII):
            raise Problem(411)
        self.unread = 0
        if int(length) > most:
            self.rfile.read(min(int(length), 50 * most))  # hear them out a little, so they can hear our "no"
            raise Problem(413)
        text = self.rfile.read(int(length))
        self.server.heard(self.connection)  # all here: an answer that takes a while is not a silent line
        if self.headers.get_content_type() != "application/json":
            raise Problem(415)
        try:
            body = json.loads(text)
        except (ValueError, RecursionError):
            raise Problem(400) from None
        if type(body) is not dict:
            raise Problem(400)
        return body

    # ---------- what we print ----------

    def log_message(self, text, *args):
        if not getattr(self, "path", "").startswith("/api/"):  # the boards ask every two seconds: too much to read
            try:
                # like the usual message, but without the visitor's address, or anything that moves the cursor or changes colours
                print(re.sub(r"[^ -~]", "?", text % args))
            except (OSError, ValueError):
                pass  # the window or file we print to has gone: the visitor still gets an answer


def make_server(port, folder=HERE, book=None, host="127.0.0.1", allow_hosts=(), behind_proxy=False):
    book = book or Book(folder / "private" / "visits.db", folder / "data" / "places.json")
    files = public_files(folder)
    # Behind Traefik on Swarm every request comes from one address, and any header saying who is really asking
    # could be made up. So there the limit is for the whole site: far more, with the per-day caps still in place.
    patience = Patience(most=SITE_WRITES_A_MINUTE if behind_proxy else WRITES_A_MINUTE)
    limits = SimpleNamespace(steady=Patience(ADDRESS_WRITES_A_MINUTE), same=Patience(SAME_AGAIN), new=Patience(FROM_ONE_ADDRESS, seconds=NEW_SECONDS),
                             reports=Patience(1, seconds=24 * 3600))
    handler = partial(Handler, directory=folder, files=files, book=book, patience=patience, counting=Patience(most=patience.most),
                      limits=limits, safety=safety_headers(folder, files, https=behind_proxy), behind_proxy=behind_proxy)
    server = Server((host, port), handler)
    server.allowed_hosts = tuple(name.lower() for name in allow_hosts)
    return server


NOT_YET = "There is too little in it to show anyone: see its reasons in the list. To show it all the same, add --anyway."


def print_reasons(one):
    for reason in one["reasons"]:
        print(f"    {'HOLD' if reason['holds'] else 'look'}  {reason['code']}: {reason['why']}")


def safe_cell(words):
    """A visitor's words that start like a formula stay words when the file is opened in a spreadsheet."""
    return f"'{words}" if words.startswith(("=", "+", "-", "@")) else words


def new_board(place, address, book, said_yes=False):
    try:
        key = book.owner_yes(place) if said_yes else book.new_board(place)
    except Problem:
        sys.exit(f"We have no place called {place}. The names are the ids in data/places.json.")
    print(f"The board for {place}. Anyone with this link can see and mark its visitors, so only give it to the owner:\n")
    print(f"  {address}/board.html#place={place}&key={key}\n")
    print("Any older link for this place has stopped working.")
    if place in book.receiving():
        print("\nVisitors can tap \"I'm coming\" for it now.")
    else:
        print("\nVisitors cannot send anything to it yet. When the owner has really said yes, run this again\n"
              "with --owner-yes instead of --new-board.")


def keep_tidy(book, every=600):
    """Yesterday's visits are deleted within ten minutes of the day's end, whether or not anybody opens a board."""
    while True:
        try:
            book.tidy()
        except Exception as error:  # a busy file: the next round does it
            print("Could not tidy up:", type(error).__name__, file=sys.stderr, flush=True)
        time.sleep(every)


def main():
    options = argparse.ArgumentParser(description="Run Liwa by Train on this computer.")
    options.add_argument("port", nargs="?", type=int, default=8000)
    options.add_argument("--new-board", metavar="PLACE", help="print a new secret link for this place's Visitor Board")
    options.add_argument("--owner-yes", metavar="PLACE", help="the owner has really said yes: let visitors send to this place, and print its board's link")
    options.add_argument("--owner-no", metavar="PLACE", help="the owner changed their mind: stop visitors sending, and stop the board's link")
    options.add_argument("--counts", action="store_true", help="print every place's daily totals as CSV, for evidence/visits-days.csv")
    options.add_argument("--listings", action="store_true", help="list the businesses waiting to be looked at")
    options.add_argument("--show", metavar="ID", help="show a business's listing to visitors")
    options.add_argument("--anyway", action="store_true", help="with --show or --show-gathering: show it even though our checks say there is too little in it")
    options.add_argument("--hide", metavar="ID", help="hide a business's listing from visitors")
    options.add_argument("--gatherings", action="store_true", help="list the gatherings, the ones that asked to be public first")
    options.add_argument("--show-gathering", metavar="ID", help="show a gathering to everybody, after looking at it")
    options.add_argument("--remove-gathering", metavar="ID", help="delete a gathering and its guests")
    options.add_argument("--hide-wish", metavar="THING", help="take one typed thing (\"Oat milk\") off the list of what visitors couldn't find")
    options.add_argument("--unhide-wish", metavar="THING", help="put it back")
    options.add_argument("--visits", metavar="PLACE", help="list the groups on a place's board by number, to find made-up ones")
    options.add_argument("--remove-visits", nargs=2, metavar=("PLACE", "FIRST-LAST"), help="take the groups with these numbers off a place's board, uncounted")
    options.add_argument("--feedback", action="store_true", help="print every visitor's \"Did this plan help?\" answer as CSV")
    options.add_argument("--host", default="127.0.0.1", help="who can reach it: 0.0.0.0 lets phones on the same Wi-Fi in")
    options.add_argument("--allow-host", action="append", default=[], metavar="NAME",
                         help="a web address name the Visitor Board answers to, such as qadimoon.example (any number of times)")
    options.add_argument("--behind-proxy", action="store_true", help="behind a proxy (Traefik on Swarm): every request looks alike, so the write limit is for the whole site")
    options.add_argument("--db", type=Path, default=HERE / "private" / "visits.db", help="where the visits file is kept")
    chosen = options.parse_args()
    book = Book(chosen.db, HERE / "data" / "places.json")
    if chosen.owner_yes or chosen.new_board:
        address = f"https://{chosen.allow_host[0]}" if chosen.allow_host else f"http://localhost:{chosen.port}"
        new_board(chosen.owner_yes or chosen.new_board, address, book, said_yes=bool(chosen.owner_yes))
        return
    if chosen.owner_no:
        try:
            book.owner_no(chosen.owner_no)
        except Problem:
            sys.exit(f"We have no place called {chosen.owner_no}. The names are the ids in data/places.json.")
        print("Visitors can no longer send to it, and its board's link has stopped working.")
        return
    if chosen.counts:
        sys.stdout.write(counts_csv(book.all_counts()))  # scripts/csv.js reads Windows line endings too
        return
    if chosen.visits:
        for v in book.visits_of(chosen.visits):
            print(f"{v['key']}  {v['date']}  {v['people']} people  expected {v['expected'] // 60 % 24:02}:{v['expected'] % 60:02}"
                  f"{'  CAME' if v['came'] else ''}{'  CANCELLED' if v['cancelled'] else ''}")
        return
    if chosen.remove_visits:
        place, numbers = chosen.remove_visits
        if not re.fullmatch(r"[0-9]{1,15}-[0-9]{1,15}", numbers):
            sys.exit("Which numbers? For example 12-40, as --visits lists them.")
        print(f"{book.remove_visits(place, *map(int, numbers.split('-')))} taken off.")
        return
    if chosen.listings:
        for listing in listings_of(book).waiting():
            photos = ", ".join(f"/api/photos/{n}" for n in listing["photos"]) or "no photos"
            print(f"{listing['id']}  {listing['name']} ({listing['kind']}){'  WANTS THE SCREEN ' + str(listing['whatsapp'] or listing['phone']) if listing['screen'] else ''}{'  SHOWN NOW' if listing['shown'] else ''}{'  REPORTED ' + str(listing['reports']) + ' times' if listing['reports'] else ''}  {listing['lat']},{listing['lon']}  "
                  f"{len(listing['menu'])} on the menu  {photos}")
            print_reasons(listing)
        return
    if chosen.show or chosen.hide:
        try:
            listings_of(book).set_shown(chosen.show or chosen.hide, bool(chosen.show), chosen.anyway)
        except Problem as problem:
            sys.exit(NOT_YET if problem.status == 409 else "There is no such business.")
        print("Shown to visitors." if chosen.show else "Hidden from visitors.")
        return
    if chosen.gatherings:
        for g in gatherings_of(book).waiting():
            print(f"{g['id']}  {g['date']}  {g['title']} ({g['kind']}) at {g['place']}  {g['coming']} coming  "
                  f"{'SHOWN NOW' if g['shown'] else 'ASKS TO BE PUBLIC' if g['open'] else 'link only'}  {g['note']}")
            print_reasons(g)
        return
    if chosen.hide_wish or chosen.unhide_wish:
        changed = book.hide_thing(chosen.hide_wish or chosen.unhide_wish, hidden=bool(chosen.hide_wish))
        print(("Hidden." if chosen.hide_wish else "Shown again.") if changed else "Nothing on the list has that name.")
        return
    if chosen.show_gathering or chosen.remove_gathering:
        try:
            if chosen.show_gathering:
                gatherings_of(book).set_shown(chosen.show_gathering, chosen.anyway)
            else:
                gatherings_of(book).take_down(chosen.remove_gathering)
        except Problem as problem:
            sys.exit(NOT_YET if problem.status == 409 else "There is no such gathering, or its host did not ask for it to be public.")
        print("Everybody can see it." if chosen.show_gathering else "Deleted.")
        return
    if chosen.feedback:
        out = csv.writer(sys.stdout)
        out.writerow(["date", "station", "helped", "words"])
        out.writerows([row["date"], row["station"], "yes" if row["helped"] else "no", safe_cell(row["words"])] for row in book.all_feedback())
        return
    server = make_server(chosen.port, book=book, host=chosen.host, allow_hosts=chosen.allow_host, behind_proxy=chosen.behind_proxy)
    if chosen.host != "127.0.0.1":
        print(f"Phones on this network can reach it, at this computer's address on port {chosen.port}. "
              "Anyone there can send visits too, so only do this for a demo.", flush=True)
    print(f"Open http://localhost:{chosen.port}   (Ctrl+C to stop)", flush=True)
    try:  # as many open lines as this computer allows, not the 1024 a program usually starts with
        import resource
        most = resource.getrlimit(resource.RLIMIT_NOFILE)[1]
        resource.setrlimit(resource.RLIMIT_NOFILE, (65536 if most == resource.RLIM_INFINITY else min(65536, most), most))
    except (ImportError, ValueError, OSError):
        pass
    # Docker stops us with SIGTERM, and for the first process in a container Python would not even notice.
    signal.signal(signal.SIGTERM, lambda *_: threading.Thread(target=server.shutdown).start())
    threading.Thread(target=keep_tidy, args=(book,), daemon=True).start()
    server.serve_forever()
    server.finish()


if __name__ == "__main__":
    main()
