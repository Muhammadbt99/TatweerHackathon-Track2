"""Run the app on this computer:  python serve.py   then open http://localhost:8000
Make a cafe's board:             python serve.py --new-board <place-id>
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
import json
import re
import sqlite3
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

from visits import Book, Patience, Problem, counts_csv

HERE = Path(__file__).resolve().parent
BIGGEST = 1000  # bytes. A visit is about 170.

# What the pages may load: only our own files. Inline styles are allowed because the screens set small style
# values (a stop's place in the slide-in, for example). The only inline scripts are our own small ones
# (each page's "Something didn't load" fallback, and any one-line handler); each is allowed by its exact hash,
# worked out when the server starts, so changing one can never quietly let other code run.
def safety_headers(folder, files):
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
    return (set(re.findall(r"'([^']+)'", listed)) - {"./"}) | {"sw.js"}


# ---------- the Visitor Board: what each address does ----------

def api(book, method, path, headers, read):
    key = headers.get("X-Board-Key", "")
    if (method, path) == ("GET", "boards"):
        return {"boards": book.receiving()}
    if (method, path) == ("GET", "says"):  # what owners said about today: public, no key
        return {"says": book.says(), "now": int(book.clock() * 1000)}
    if (method, path) == ("POST", "feedback"):  # "Did this plan help?": yes or no, and a few words
        book.feedback(read())
        return {}

    if found := re.fullmatch(r"visits/([0-9a-f]{32})", path):
        if method == "GET":
            return book.status(found[1])
        if method == "PUT":
            book.send({**read(), "id": found[1]}, door=headers.get("X-Join-Door"))  # the door: only for audience taps
            return {}
        if method == "DELETE":
            book.cancel(found[1])
            return {}

    if found := re.fullmatch(r"boards/([a-z0-9-]{1,60})(/came|/counts|/audience|/status)?", path):
        place, what = found.groups()
        if (method, what) == ("GET", None):
            return {"visits": book.look(place, key), "say": book.own_say(place), "now": int(book.clock() * 1000)}
        if (method, what) == ("GET", "/counts"):
            return {"counts": book.counts(place, key)}
        if (method, what) == ("POST", "/came"):
            body = read()
            book.mark(place, key, body.get("key"), body.get("came"))
            return {}
        if (method, what) == ("POST", "/audience"):
            return {"audience": book.audience(place, key, read().get("open"))}
        if (method, what) == ("POST", "/status"):  # open, busy or closed today, and a short line
            return {"say": book.tell(place, key, read())}

    raise Problem(404)


class Server(ThreadingHTTPServer):
    request_queue_size = 100
    allowed_hosts = ()  # names from --allow-host, besides addresses and localhost
    allow_reuse_address = sys.platform != "win32"  # or Windows lets two servers share one port, and you never know which one answers


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}  # some Windows PCs get this wrong
    version_string = staticmethod(lambda: "Qadimoon")  # never tell the world which Python we run
    timeout = 20  # nobody can hold a line open and say nothing

    def __init__(self, *args, files, book, patience, safety, **kwargs):
        self.files, self.book, self.patience, self.safety = files, book, patience, safety
        super().__init__(*args, **kwargs)

    # ---------- files ----------

    # Both GET and HEAD come through here. Only an exact name on the list gets a file.
    def send_head(self):
        address = urlsplit(self.path)
        name = unquote(address.path).removeprefix("/")
        if name and f"{name}/" in self.files:  # a folder on the list, asked for without its last slash: /demo
            self.send_response(301)
            self.send_header("Location", f"/{name}/" + (f"?{address.query}" if address.query else ""))
            self.send_header("Content-Length", "0")
            self.end_headers()
            return None
        if name and name not in self.files:
            self.send_error(404)
            return None
        self.path = f"/{name or 'index.html'}"
        return super().send_head()

    def end_headers(self):
        for name, value in self.safety.items():
            self.send_header(name, value)
        super().end_headers()

    # ---------- the Visitor Board ----------

    def do_GET(self):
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

    def answer_api(self, method):
        try:
            path = urlsplit(self.path).path
            if not path.startswith("/api/"):
                raise Problem(404)
            if not host_allowed(self.headers.get("Host", ""), self.server.server_address[1], self.server.allowed_hosts):
                raise Problem(403)
            if method != "GET":
                self.check_writing()
            status, answer = 200, {"ok": True, **api(self.book, method, path.removeprefix("/api/"), self.headers, self.read_json)}
        except Problem as problem:
            status, answer = problem.status, {"ok": False}
        except sqlite3.Error as error:
            print("The visits file has a problem:", error, file=sys.stderr)
            status, answer = 503, {"ok": False}
        except Exception as error:  # anything we did not expect: a plain "no", and the server keeps going
            print("Something went wrong:", type(error).__name__, file=sys.stderr)
            status, answer = 500, {"ok": False}
        body = json.dumps(answer).encode()
        self.close_connection = True
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def check_writing(self):
        origin = self.headers.get("Origin")  # another website must not be able to send visits from your browser
        if origin and urlsplit(origin).netloc != self.headers.get("Host"):
            raise Problem(403)
        if not self.patience.allows(self.client_address[0]):
            raise Problem(429)

    def read_json(self):
        length = self.headers.get("Content-Length", "")
        if not re.fullmatch(r"\d{1,9}", length, re.ASCII):
            raise Problem(411)
        if int(length) > BIGGEST:
            self.rfile.read(min(int(length), 50 * BIGGEST))  # hear them out a little, so they can hear our "no"
            raise Problem(413)
        text = self.rfile.read(int(length))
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
        if not self.path.startswith("/api/"):  # the boards ask every two seconds: too much to read
            print(text % args)  # like the usual message, but without the visitor's address


def make_server(port, folder=HERE, book=None, host="127.0.0.1", allow_hosts=()):
    book = book or Book(folder / "private" / "visits.db", folder / "data" / "places.json")
    files = public_files(folder)
    handler = partial(Handler, directory=folder, files=files, book=book, patience=Patience(), safety=safety_headers(folder, files))
    server = Server((host, port), handler)
    server.allowed_hosts = tuple(name.lower() for name in allow_hosts)
    return server


def new_board(place, port, book):
    try:
        key = book.new_board(place)
    except Problem:
        sys.exit(f"We have no place called {place}. The names are the ids in data/places.json.")
    print(f"The board for {place}. Anyone with this link can see and mark its visitors, so only give it to the owner:\n")
    print(f"  http://localhost:{port}/board.html#place={place}&key={key}\n")
    print("Any older link for this place has stopped working.")
    if book.places()[place].get("ownerAgreed") is not True:
        print("\nVisitors cannot send anything to it yet: in data/places.json, its ownerAgreed is false.\n"
              "Only change that to true when the owner has really said yes.")


def main():
    options = argparse.ArgumentParser(description="Run Liwa by Train on this computer.")
    options.add_argument("port", nargs="?", type=int, default=8000)
    options.add_argument("--new-board", metavar="PLACE", help="print a new secret link for this place's Visitor Board")
    options.add_argument("--counts", action="store_true", help="print every place's daily totals as CSV, for evidence/visits-days.csv")
    options.add_argument("--feedback", action="store_true", help="print every visitor's \"Did this plan help?\" answer as CSV")
    options.add_argument("--host", default="127.0.0.1", help="who can reach it: 0.0.0.0 lets phones on the same Wi-Fi in")
    options.add_argument("--allow-host", action="append", default=[], metavar="NAME",
                         help="a web address name the Visitor Board answers to, such as qadimoon.example (any number of times)")
    options.add_argument("--db", type=Path, default=HERE / "private" / "visits.db", help="where the visits file is kept")
    chosen = options.parse_args()
    book = Book(chosen.db, HERE / "data" / "places.json")
    if chosen.new_board:
        new_board(chosen.new_board, chosen.port, book)
        return
    if chosen.counts:
        sys.stdout.write(counts_csv(book.all_counts()))  # scripts/csv.js reads Windows line endings too
        return
    if chosen.feedback:
        out = csv.writer(sys.stdout)
        out.writerow(["date", "station", "helped", "words"])
        out.writerows([row["date"], row["station"], "yes" if row["helped"] else "no", row["words"]] for row in book.all_feedback())
        return
    server = make_server(chosen.port, book=book, host=chosen.host, allow_hosts=chosen.allow_host)
    if chosen.host != "127.0.0.1":
        print(f"Phones on this network can reach it, at this computer's address on port {chosen.port}. "
              "Anyone there can send visits too, so only do this for a demo.", flush=True)
    print(f"Open http://localhost:{chosen.port}   (Ctrl+C to stop)", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
