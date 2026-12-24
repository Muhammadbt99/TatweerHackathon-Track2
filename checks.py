"""A first look at what a business or a host wrote, for whoever approves it (serve.py --listings and --gatherings).

Plain rules on this computer: nothing is sent anywhere, and nothing here can show anything to visitors. A reason that
holds means there is too little to show anyone, so --show refuses until a person adds --anyway. Every other reason is
something to look at first. The reasons are worked out each time from what is stored, and never kept.
"""
import re
import unicodedata
from math import asin, cos, radians, sin, sqrt

LINK = re.compile(r"https?:|www\.|\.(com|net|org|ae|io|me|co)\b", re.I)
NUMBER = re.compile(r"[0-9٠-٩][0-9٠-٩ +()-]{4,}[0-9٠-٩]")
FAR = 100          # km from the station it names
DEAR = 1000        # dirhams for one thing on a menu
# A whole name or place that says nothing. Compared after plain() below.
VAGUE = {"test", "testing", "test test", "example", "sample", "name", "my name", "asdf", "asd", "asdfgh", "asdfghjkl", "qwerty", "abc", "xxx", "none", "nothing", "hello", "hi", "event", "my event",
         "gathering", "business", "my business", "shop", "my shop", "store", "restaurant", "my restaurant", "cafe", "my cafe", "food", "farm", "hotel",
         "tour", "other", "stall", "تجربة", "تجريب", "اختبار", "مثال", "اسم", "محل", "مطعم", "مقهى", "كافيه", "متجر", "مزرعة", "فعالية", "طعام", "مرحبا"}
NOWHERE = VAGUE | {"here", "there", "somewhere", "anywhere", "tbd", "tba", "to be decided", "unknown", "later", "liwa", "al dhafra", "abu dhabi", "uae",
                   "outside", "desert", "the desert", "هنا", "هناك", "لاحقا", "ليوا", "الظفرة", "أبوظبي", "ابوظبي", "الإمارات", "الصحراء"}
HOME = re.compile(r"\b(my|our) (home|house|villa|flat|apartment|place)\b|بيتي|بيتنا|منزلي|منزلنا|شقتي", re.I)
OFFICIAL = re.compile(r"\b(official|government|ministry|municipality|police|etihad rail)\b|رسمي|حكومي|وزارة|بلدية|شرطة|قطارات الاتحاد", re.I)
MONEY = re.compile(r"\b(casino|betting|crypto|bitcoin|forex|loans?|investment|escorts?|bank transfer|prize|lottery)\b|كازينو|مراهنات|قروض|استثمار|يانصيب|تحويل بنكي", re.I)

# code: (does it hold, what the person who approves reads)
WHY = {
    "vague-name": (True, "the name says nothing"),
    "vague-place": (True, "the place says nothing"),
    "gibberish": (True, "it looks like keys pressed at random"),
    "nothing-offered": (True, "no line about it and nothing on the menu"),
    "past": (True, "its day is over"),
    "same-again": (False, "another one has the same name"),
    "same-phone": (False, "another business has the same number"),
    "no-contact": (False, "no phone or WhatsApp"),
    "no-note": (False, "no line about what it is"),
    "link": (False, "a web address in the words"),
    "number": (False, "what looks like a phone number in the words"),
    "home": (False, "it may be somebody's home"),
    "official": (False, "it sounds official: is it really them?"),
    "money": (False, "words about money or betting"),
    "far": (False, f"more than {FAR} km from its station"),
    "no-station": (False, "a station we do not know"),
    "dear": (False, f"a price above {DEAR} dirhams"),
}


def plain(text):
    """For comparing: small letters, no accents or vowel marks, no punctuation, one space."""
    text = "".join(c for c in unicodedata.normalize("NFKD", text.casefold()) if unicodedata.category(c) not in ("Mn", "Cf"))
    return " ".join(re.sub(r"[\W_]+", " ", text).split())


SAYS_NOTHING, IS_NOWHERE = {plain(w) for w in VAGUE}, {plain(w) for w in NOWHERE}


def vague(text, words=SAYS_NOTHING):
    text = plain(text)
    return sum(c.isalpha() for c in text) < 2 or text in words


def gibberish(text):
    """The same letter five times running (a stretched Arabic word is fine), or seven Latin letters and no vowel."""
    return bool(re.search(r"([^\W\d_])\1{4}", text.replace("\u0640", ""), re.I) or re.search(r"\b[b-df-hj-np-tv-xz]{7,}\b", text, re.I))


def km(a, b):
    lat1, lon1, lat2, lon2 = map(radians, (*a, *b))
    return 12742 * asin(sqrt(sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin((lon2 - lon1) / 2) ** 2))


def in_words(text):
    """What is worth a look in any words a stranger wrote."""
    return [code for code, found in (("gibberish", gibberish(text)), ("link", LINK.search(text)), ("number", NUMBER.search(text) or "…" in text),
                                     ("official", OFFICIAL.search(text)), ("money", MONEY.search(text))) if found]


def reasons(codes):
    """[{"code", "holds", "why"}], the ones that hold first."""
    return sorted(({"code": c, "holds": WHY[c][0], "why": WHY[c][1]} for c in dict.fromkeys(codes)), key=lambda r: not r["holds"])


def listing_reasons(one, others, stations):
    """`others`: every other listing; `stations`: {id: (lat, lon) or None}, or None if we could not read them."""
    codes = []
    if vague(one["name"]):
        codes.append("vague-name")
    if not one["about"] and not one["menu"]:
        codes.append("nothing-offered")
    codes += in_words("\n".join([one["name"], one["about"], *(f"{i['name']}\n{i.get('nameAr') or ''}" for i in one["menu"])]))
    if any(plain(o["name"]) == plain(one["name"]) for o in others):
        codes.append("same-again")
    numbers = {one["phone"], one["whatsapp"]} - {None}
    if not numbers:
        codes.append("no-contact")
    if any(numbers & {o["phone"], o["whatsapp"]} for o in others):
        codes.append("same-phone")
    if stations is not None:
        if one["station"] not in stations:
            codes.append("no-station")
        elif stations[one["station"]] and km((one["lat"], one["lon"]), stations[one["station"]]) > FAR:
            codes.append("far")
    if any((i.get("price") or 0) > DEAR for i in one["menu"]):
        codes.append("dear")
    return reasons(codes)


def gathering_reasons(one, others, today):
    """For a gathering whose host asked for everybody to see it."""
    codes = []
    if vague(one["title"]):
        codes.append("vague-name")
    if vague(one["place"], IS_NOWHERE):
        codes.append("vague-place")
    if one["date"] < today:
        codes.append("past")
    codes += in_words("\n".join([one["title"], one["place"], one["note"], one["say"], *(w["what"] for w in one["wants"])]))
    if HOME.search(f"{one['title']}\n{one['place']}\n{one['note']}"):
        codes.append("home")
    if not one["note"]:
        codes.append("no-note")
    if any((plain(o["title"]), o["date"]) == (plain(one["title"]), one["date"]) for o in others):
        codes.append("same-again")
    return reasons(codes)
