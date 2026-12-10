"""Tests for serve.py. Run them with:  python -m unittest discover tests"""
import http.client
import sys
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import serve

serve.Handler.log_message = lambda *args: None  # keep the test results easy to read


class Running(unittest.TestCase):
    """Starts a real server on a spare port."""

    def setUp(self):
        self.server = serve.make_server(0)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)

    def ask(self, method, path, body=None, headers={}):
        line = http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=5)
        self.addCleanup(line.close)
        line.request(method, path, body, headers)
        answer = line.getresponse()
        return answer.status, answer.read()


class OnlyWhatTheAppNeeds(Running):
    def test_it_serves_the_app(self):
        for path in ["/", "/index.html", "/?demo=1", "/js/app.js?x=1", "/data/places.json", "/docs/sources.md", "/sw.js"]:
            self.assertEqual(self.ask("GET", path)[0], 200, path)

    def test_every_file_on_the_list_is_there(self):
        for name in serve.public_files(ROOT):
            self.assertEqual(self.ask("HEAD", f"/{name}")[0], 200, name)

    def test_it_never_serves_anything_else(self):
        for path in ["/.git", "/.git/HEAD", "/.gitignore", "/serve.py", "/README.md", "/evidence/results.csv", "/private/visits.db",
                     "/js/", "/js", "/data/../serve.py", "/%2e%2e/serve.py", "/js/..%2fserve.py", "/js\\app.js", "/JS/app.js", "/index.html.", "/index.html::$DATA",
                     "/sw.js/", "/tests/test_server.py"]:
            for method in ["GET", "HEAD"]:
                self.assertEqual(self.ask(method, path)[0], 404, path)

    def test_only_this_computer_can_reach_it(self):
        self.assertEqual(self.server.server_address[0], "127.0.0.1")


if __name__ == "__main__":
    unittest.main()
