"""An owner pastes the link Google Maps gives them ("Share"), and we find where the business is.

A link copied on a computer has the place's position in it, and the page reads it by itself (js/listing.js). A phone's
link is a short one with no position, so the server asks Google: where does the short link go, and where is that place?
Only Google's own two addresses are ever asked, redirects are read and never followed, and nothing is kept.
"""
import re
import urllib.error
import urllib.request
from functools import lru_cache
from urllib.parse import unquote, urlsplit

from visits import Problem

SHORT = re.compile(r"https://(?:maps\.app\.goo\.gl|goo\.gl/maps)/[A-Za-z0-9_-]{4,40}")
PLACE = re.compile(r"0x[0-9a-f]{1,16}:0x([0-9a-f]{1,16})")  # Google's own number for a place
NUMBER = r"(-?\d{1,3}\.\d+)"
LINK_MOST = 3000   # letters
PAGE_MOST = 300_000  # bytes
WAIT = 3.5  # seconds for each of the two questions: the page waits 8


class Stay(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None  # we read where it points, and do not go there


BROWSER = urllib.request.build_opener(Stay)


def get(address):
    """(where it points or None, the page's text). Google's answer, or Problem(502)."""
    ask = urllib.request.Request(address, headers={"User-Agent": "Mozilla/5.0", "Accept-Language": "en"})
    try:
        with BROWSER.open(ask, timeout=WAIT) as answer:
            return None, answer.read(PAGE_MOST).decode("utf-8", "replace")
    except urllib.error.HTTPError as answer:
        with answer:
            if answer.code in (301, 302, 303, 307, 308):
                return answer.headers.get("Location", ""), ""
            raise Problem(404 if answer.code == 404 else 502) from None
    except (OSError, ValueError):
        raise Problem(502) from None


def spot(link):
    """The position written in a long link, the place's own pin before the middle of the map; or None."""
    link = unquote(link)
    found = (re.search(rf"!3d{NUMBER}!4d{NUMBER}", link) or re.search(rf"[?&](?:q|ll|query|destination)={NUMBER},[\s+]*{NUMBER}", link)
             or re.search(rf"/maps/(?:search|place)/{NUMBER},[\s+]*{NUMBER}", link))
    if not found and not PLACE.search(link):
        found = re.search(rf"@{NUMBER},{NUMBER}", link)
    return (float(found[1]), float(found[2])) if found else None


@lru_cache(maxsize=256)
def find(link, get=get):
    if SHORT.fullmatch(link):
        link = get(link)[0] or ""
    to = urlsplit(link)
    if to.scheme != "https" or to.netloc not in ("www.google.com", "maps.google.com", "google.com"):
        raise Problem(404)
    if got := spot(link):
        return got
    place = PLACE.search(unquote(link))
    if not place:
        raise Problem(404)
    number = int(place[1], 16)
    page = get(f"https://www.google.com/maps/embed?origin=mfe&pb=!1m3!3m2!1m1!4s{number}")[1]
    found = re.search(rf'\[{NUMBER},{NUMBER}\],"{number}"', page)  # the position beside this very place's number, no other
    if not found:
        raise Problem(404)
    return float(found[1]), float(found[2])


def maps_api(body, fresh):
    link = body.get("link") if type(body) is dict and set(body) == {"link"} else None
    if type(link) is not str or len(link) > LINK_MOST:
        raise Problem(400)
    found = re.search(r"https://\S+", link)  # a phone often shares the name and the link together
    if not found:
        raise Problem(400)
    try:
        short = SHORT.match(found[0])
        urlsplit(found[0])
    except ValueError:
        raise Problem(400) from None
    fresh("maps", 60)
    lat, lon = find(short[0] if short else found[0])
    return {"lat": lat, "lon": lon}
