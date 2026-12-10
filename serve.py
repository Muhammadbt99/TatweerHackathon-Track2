"""Run the app on this computer:  python serve.py   then open http://localhost:8000

Python's built-in server only lets 5 requests wait in line, and Windows refuses the rest.
The app asks for about 30 files at once, so we make the line longer.
"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Server(ThreadingHTTPServer):
    request_queue_size = 100


SimpleHTTPRequestHandler.extensions_map[".js"] = "text/javascript"  # some Windows PCs get this wrong
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
handler = partial(SimpleHTTPRequestHandler, directory=Path(__file__).parent)
print(f"Open http://localhost:{port}   (Ctrl+C to stop)")
Server(("127.0.0.1", port), handler).serve_forever()
