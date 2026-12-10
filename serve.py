"""Run the app on this computer:  python serve.py   then open http://localhost:8000

Python's built-in server only lets 5 requests wait in line, and Windows refuses the rest.
The app asks for about 30 files at once, so we make the line longer.

It would also hand out everything in this folder, even our git history. So we only serve
the files the app needs: the list in sw.js, which a test keeps complete.
"""
import argparse
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

HERE = Path(__file__).resolve().parent


def public_files(folder):
    listed = re.search(r"const FILES = \[(.*?)\];", (folder / "sw.js").read_text("utf-8"), re.S).group(1)
    return (set(re.findall(r"'([^']+)'", listed)) - {"./"}) | {"sw.js"}


class Server(ThreadingHTTPServer):
    request_queue_size = 100


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}  # some Windows PCs get this wrong
    timeout = 20  # nobody can hold a line open and say nothing

    def __init__(self, *args, files=(), **kwargs):
        self.files = files
        super().__init__(*args, **kwargs)

    # Both GET and HEAD come through here. Only an exact name on the list gets a file.
    def send_head(self):
        name = unquote(urlsplit(self.path).path).removeprefix("/")
        if name and name not in self.files:
            self.send_error(404)
            return None
        self.path = f"/{name or 'index.html'}"
        return super().send_head()

    def log_message(self, text, *args):
        print(text % args)  # like the usual message, but without the visitor's address


def make_server(port, folder=HERE):
    handler = partial(Handler, directory=folder, files=public_files(folder))
    return Server(("127.0.0.1", port), handler)


def main():
    options = argparse.ArgumentParser(description="Run Liwa by Train on this computer.")
    options.add_argument("port", nargs="?", type=int, default=8000)
    port = options.parse_args().port
    print(f"Open http://localhost:{port}   (Ctrl+C to stop)", flush=True)
    make_server(port).serve_forever()


if __name__ == "__main__":
    main()
