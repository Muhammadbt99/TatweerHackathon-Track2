"""The cafe's changing code: a guest's phone that has just scanned it was, within a minute or so, in front of the cafe's screen.

The code is an HMAC of the cafe's name and a 30-second window, made with a random secret that each
cafe has and that never leaves our server. It shows that somebody holding that visit scanned a live code. It is not
absolute proof: a photo of the screen, sent on within a minute, works too.
"""
import base64
import hashlib
import hmac
import re

STEP = 30        # seconds one code is on the screen
TRIES = 10       # scans a minute for one visit, right or wrong
FROM_ONE_ADDRESS = 400  # ...and in six hours from one address: everybody in the cafe may be on its Wi-Fi
CODE = re.compile(r"[A-Za-z0-9_-]{16}")


def code_for(secret, place, window):
    made = hmac.new(secret.encode(), f"{place}|{window}".encode(), hashlib.sha256).digest()
    return base64.urlsafe_b64encode(made[:12]).decode()  # 96 bits: nobody guesses it, and the square stays easy to scan


def code_now(secret, place, now):
    """What the screen shows, and how many milliseconds it has left."""
    window = int(now // STEP)
    return {"code": code_for(secret, place, window), "left": int(((window + 1) * STEP - now) * 1000), "every": STEP * 1000}


def is_code(text):
    return type(text) is str and CODE.fullmatch(text) is not None


def is_live(secret, place, code, now):
    """This window's code, or its neighbour's on either side: a slow phone, or a screen a moment behind. Every one is
    compared, in constant time, so how long the answer takes says nothing."""
    window = int(now // STEP)
    return sum([hmac.compare_digest(code_for(secret, place, w), code) for w in (window - 1, window, window + 1)]) > 0
