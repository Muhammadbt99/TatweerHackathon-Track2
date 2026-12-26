"""Ask about Liwa: a visitor's question, answered by Claude from our own data only.

The answer may use only what this app already shows: the stations and train times, the places, where to eat,
the rides, the drive times, and the local businesses visitors can see. Nothing is kept: not the question, not
the answer, not who asked. Without the anthropic package or an ANTHROPIC_API_KEY it says it is not available.
"""

import json
import os
import sys
import threading
from datetime import datetime, timedelta, timezone

from visits import Problem

try:
    import anthropic
except ImportError:  # the app works without it: Ask about Liwa just says it is not available
    anthropic = None

MODEL = os.environ.get("QADIMOON_AI_MODEL", "claude-opus-5-6")
# models that can hand a declined question to another model on Anthropic's side; others just decline
FALLBACK_MODELS = {"claude-opus-5-6", "claude-sonnet-5-6", "claude-opus-5-5", "claude-opus-5", "claude-sonnet-5-5", "claude-fable-5-2", "claude-fable-5-1"}
QUESTION_MOST = 300
ANSWER_MOST = 1500  # an earlier answer sent back for a follow-up question
BEFORE_MOST = 2  # earlier questions and answers kept for a follow-up
ASKS_A_DAY = int(os.environ.get("QADIMOON_ASKS_A_DAY", "500"))  # a ceiling on what one day can cost
DATA_FILES = ("stations", "places", "eat", "rides", "drive-times", "calendar")
DUBAI = timezone(timedelta(hours=4))

RULES = """You are the guide inside Qadimoon, a free app for people visiting Liwa and Madinat Zayed in Al Dhafra, \
UAE, by the Etihad Rail passenger train.

Answer the visitor's question using ONLY the facts below: our checked data and the local businesses that listed \
themselves. If the facts do not answer it, say plainly that you do not know, and say where to ask instead (the \
railway help line for trains, the place itself for opening times). Never guess a train time, a price, an opening \
time, a phone number or a distance. Train times can change: when you give one, add that the time on the ticket is \
the one to trust. Each local business wrote its own menu and prices; say so if you quote them.

Write for someone reading on a phone: at most about 100 words, plain sentences, no markdown, no headings, no \
tables. Answer in the visitor's language: {language}. Do not ask for or repeat names, phone numbers or other \
personal details. Stay on visiting Liwa and Madinat Zayed: politely decline anything else."""


def _plain(value):
    """The facts without the source lists: the visitor cannot open them, and they cost space."""
    if isinstance(value, dict):
        return {k: _plain(v) for k, v in value.items() if k not in ("sourceIds", "sources")}
    if isinstance(value, list):
        return [_plain(v) for v in value]
    return value


def _client():
    """Claude, or None when this server has no anthropic package or no key."""
    if anthropic is None or not os.environ.get("ANTHROPIC_API_KEY"):
        return None
    return anthropic.Anthropic(max_retries=1, timeout=40.0)


class Guide:
    def __init__(self, folder, listings, clock, client=None):
        self.folder, self.listings, self.clock = folder, listings, clock
        self.client = client if client is not None else _client()
        self.lock = threading.Lock()
        self.day, self.asked = None, 0
        self._facts = None

    def available(self):
        return self.client is not None

    def facts(self):
        """Our data files, read again only when one changes (deploy/start.sh brings the train times up to date daily)."""
        files = [self.folder / f"{name}.json" for name in DATA_FILES]
        stamp = tuple(f.stat().st_mtime_ns for f in files)
        if self._facts is None or self._facts[0] != stamp:
            data = {f.stem: _plain(json.loads(f.read_text("utf-8"))) for f in files}
            self._facts = (stamp, json.dumps(data, ensure_ascii=False, separators=(",", ":")))
        return self._facts[1]

    def businesses(self):
        keep = ("name", "kind", "about", "station", "lat", "lon", "menu", "today", "phone", "whatsapp")
        shown = []
        for listing in self.listings.shown():
            listing = {**listing, "menu": [{k: v for k, v in item.items() if k != "photo"} for item in listing["menu"]]}
            shown.append({k: v for k, v in listing.items() if k in keep and v not in (None, "", [])})
        return json.dumps(shown, ensure_ascii=False, separators=(",", ":"))

    def count(self):
        """At most ASKS_A_DAY questions a day for the whole site, so one busy day cannot run up a big bill."""
        today = datetime.fromtimestamp(self.clock(), DUBAI).date()
        with self.lock:
            if self.day != today:
                self.day, self.asked = today, 0
            if self.asked >= ASKS_A_DAY:
                raise Problem(429)
            self.asked += 1

    def ask(self, body):
        if not self.available():
            raise Problem(503)
        question = body.get("question") if isinstance(body, dict) else None
        if not isinstance(question, str) or not question.strip() or len(question) > QUESTION_MOST:
            raise Problem(400)
        language = "Arabic" if body.get("lang") == "ar" else "English"
        before = body.get("before") or []
        if not isinstance(before, list) or len(before) > BEFORE_MOST:
            raise Problem(400)
        messages = []
        for turn in before:
            q, a = (turn.get("question"), turn.get("answer")) if isinstance(turn, dict) else (None, None)
            if not isinstance(q, str) or not isinstance(a, str) or not q or not a or len(q) > QUESTION_MOST or len(a) > ANSWER_MOST:
                raise Problem(400)
            messages += [{"role": "user", "content": q}, {"role": "assistant", "content": a}]
        messages.append({"role": "user", "content": question.strip()})
        self.count()

        now = datetime.fromtimestamp(self.clock(), DUBAI)
        system = [
            # the rules and our data stay the same from question to question: cached, so each question costs little
            {"type": "text", "text": RULES.format(language=language)},
            {"type": "text", "text": f"Our checked data (JSON):\n{self.facts()}", "cache_control": {"type": "ephemeral"}},
            {"type": "text", "text": f"Local businesses visitors can see now, in their own words (JSON):\n{self.businesses()}\n\n"
                                     f"Now in the UAE: {now:%A %d %B %Y, %H:%M}."},
        ]
        return {"answer": self.reply(system, messages)}

    def reply(self, system, messages):
        try:
            fallback = {"betas": ["server-side-fallback-2026-07-01"], "fallbacks": "default"} if MODEL in FALLBACK_MODELS else {}
            response = self.client.beta.messages.create(
                model=MODEL,
                max_tokens=4096,  # the thinking counts too, and an answer cut in half helps nobody
                output_config={"effort": "low"},  # short answers from facts in front of it: little thinking needed
                system=system,
                messages=messages,
                **fallback,  # if the model declines, another tries the same question
            )
        except Exception as error:  # anthropic's errors: busy is a 429, anything else "not now"
            if anthropic is not None and isinstance(error, anthropic.RateLimitError):
                raise Problem(429) from None
            print("Ask about Liwa could not reach Claude:", type(error).__name__, file=sys.stderr)
            raise Problem(503) from None
        if response.stop_reason == "refusal":
            return None  # the page says it cannot answer that one
        text = "".join(block.text for block in response.content if block.type == "text").strip()
        return text or None
