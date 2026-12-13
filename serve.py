"""Run the app on this computer:  python serve.py   then open http://localhost:8000
Make a cafe's board:             python serve.py --new-board <place-id>

Python's built-in server only lets 5 requests wait in line, and Windows refuses the rest.
The app asks for about 30 files at once, so we make the line longer.

It would also hand out everything in this folder, even our git history. So we only serve
the files the app needs: the list in sw.js, which a test keeps complete.

Addresses that start with /api/ are the Visitor Board. The rules behind them are in visits.py.
"""
import argparse
import json
import re
import sqlite3
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

from visits import Book, Patience, Problem

HERE = Path(__file__).resolve().parent
BIGGEST = 1000  # bytes. A visit is about 170.


def public_files(folder):
    listed = re.search(r"const FILES = \[(.*?)\];", (folder / "sw.js").read_text("utf-8"), re.S).group(1)
    return (set(re.findall(r"'([^']+)'", listed)) - {"./"}) | {"sw.js"}


# ---------- the Visitor Board: what each address does ----------

def api(book, method, path, key, read):
    if (method, path) == ("GET", "boards"):
        return {"boards": book.receiving()}

    if found := re.fullmatch(r"visits/([0-9a-f]{32})", path):
        if method == "GET":
            return book.status(found[1])
        if method == "PUT":
            book.send({**read(), "id": found[1]})
            return {}
        if method == "DELETE":
            book.cancel(found[1])
            return {}

    if found := re.fullmatch(r"boards/([a-z0-9-]{1,60})(/came|/counts)?", path):
        place, what = found.groups()
        if (method, what) == ("GET", None):
            return {"visits": book.look(place, key), "now": int(book.clock() * 1000)}
        if (method, what) == ("GET", "/counts"):
            return {"counts": book.counts(place, key)}
        if (method, what) == ("POST", "/came"):
            body = read()
            book.mark(place, key, body.get("key"), body.get("came"))
            return {}

    raise Problem(404)


class Server(ThreadingHTTPServer):
    request_queue_size = 100
    allow_reuse_address = sys.platform != "win32"  # or Windows lets two servers share one port, and you never know which one answers


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}  # some Windows PCs get this wrong
    timeout = 20  # nobody can hold a line open and say nothing

    def __init__(self, *args, files, book, patience, **kwargs):
        self.files, self.book, self.patience = files, book, patience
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
            if method != "GET":
                self.check_writing()
            status, answer = 200, {"ok": True, **api(self.book, method, path.removeprefix("/api/"), self.headers.get("X-Board-Key", ""), self.read_json)}
        except Problem as problem:
            status, answer = problem.status, {"ok": False}
        except sqlite3.Error as error:
            print("The visits file has a problem:", error, file=sys.stderr)
            status, answer = 503, {"ok": False}
        body = json.dumps(answer).encode()
        self.close_connection = True
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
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


def make_server(port, folder=HERE, book=None):
    book = book or Book(folder / "private" / "visits.db", folder / "data" / "places.json")
    handler = partial(Handler, directory=folder, files=public_files(folder), book=book, patience=Patience())
    return Server(("127.0.0.1", port), handler)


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
    chosen = options.parse_args()
    if chosen.new_board:
        new_board(chosen.new_board, chosen.port, Book(HERE / "private" / "visits.db", HERE / "data" / "places.json"))
        return
    server = make_server(chosen.port)
    print(f"Open http://localhost:{chosen.port}   (Ctrl+C to stop)", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
