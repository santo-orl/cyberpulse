"""Public RSS titles, links and dates only; preserve each source on temporary failure."""
import json
import os
import re
import urllib.request
import urllib.parse
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from html import unescape
from html.parser import HTMLParser
from pathlib import Path

OUTPUT = Path(__file__).resolve().parents[1] / "public" / "news.js"
PREFIX = "window.CYBERPULSE_NEWS = "
SOURCES = {
    "bleeping": ("https://www.bleepingcomputer.com/feed/", {"bleepingcomputer.com", "www.bleepingcomputer.com"}),
    "sans": ("https://isc.sans.edu/rssfeed.xml", {"isc.sans.edu"}),
    "csirt": ("https://www.acn.gov.it/portale/feedrss/-/journal/rss/20119/723192", {"acn.gov.it", "www.acn.gov.it", "csirt.gov.it", "www.csirt.gov.it"}),
}
def local(tag):
    return tag.split("}")[-1]
def child(node, names):
    for name in names:
        for c in node:
            if local(c.tag) == name and (c.text or "").strip():
                return c.text.strip()
    return ""
def normalized_date(value):
    if not value:
        return None
    try:
        d = parsedate_to_datetime(value)
    except (ValueError, TypeError):
        try:
            d = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            return None
    if d.tzinfo is None:
        return None
    return d.astimezone(timezone.utc).isoformat()
def safe_url(value, base, hosts):
    try:
        u = urllib.parse.urlsplit(urllib.parse.urljoin(base, value))
        if u.scheme not in ("http", "https") or u.hostname not in hosts or u.username or u.password or u.port not in (None,80,443):
            return None
        return urllib.parse.urlunsplit(("https",u.hostname,u.path,u.query,""))
    except ValueError:
        return None
def parse_feed(payload, base, hosts):
    root = ET.fromstring(payload)
    if local(root.tag) not in ("rss", "feed", "RDF"):
        raise ValueError("Not an RSS/Atom feed")
    seen, rows = set(), []
    for node in root.iter():
        if local(node.tag) not in ("item", "entry"):
            continue
        title = " ".join(unescape(child(node, ("title",))).split())
        href = child(node, ("link",))
        if not href:
            href = next((c.get("href", "") for c in node if local(c.tag) == "link" and c.get("rel", "alternate") == "alternate"), "")
        url = safe_url(href, base, hosts) if href else None
        if not title or not url or url in seen:
            continue
        seen.add(url)
        rows.append({"title":title[:400],"url":url,"published":normalized_date(child(node, ("pubDate","published","date","updated")))})
    if not rows:
        raise ValueError("No usable entries")
    return sorted(rows,key=lambda n:n["published"] or "",reverse=True)[:30]
CSIRT_TELEGRAM = "https://telegram.me/s/CSIRT_italia"

class CsirtMessages(HTMLParser):
    """Read only public official-channel alert headlines, dates and ACN links."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.messages = []
        self.current = None
        self.in_text = False
        self.first_line = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        classes = a.get("class", "").split()
        if tag == "div" and "tgme_widget_message" in classes and re.fullmatch(r"CSIRT_italia/\d+", a.get("data-post", ""), re.I):
            self.current = {"title": [], "url": None, "published": None}
            self.messages.append(self.current)
            self.in_text = self.first_line = False
        if self.current is None:
            return
        if tag == "div" and "tgme_widget_message_text" in classes:
            self.in_text = self.first_line = True
        if self.in_text and tag == "br":
            self.first_line = False
        if self.in_text and tag == "a" and not self.current["url"]:
            href = a.get("href", "")
            url = safe_url(href, CSIRT_TELEGRAM, SOURCES["csirt"][1])
            if url and urllib.parse.urlsplit(url).path.startswith("/portale/w/"):
                self.current["url"] = url
        if tag == "time" and "time" in classes:
            self.current["published"] = normalized_date(a.get("datetime", ""))

    def handle_endtag(self, tag):
        if tag == "div" and self.in_text:
            self.in_text = self.first_line = False

    def handle_data(self, data):
        if self.in_text and self.first_line and self.current is not None:
            self.current["title"].append(data)

def parse_csirt_telegram(payload):
    parser = CsirtMessages()
    parser.feed(payload.decode("utf-8"))
    rows = {}
    for m in parser.messages:
        title = " ".join("".join(m["title"]).split())
        if title and m["url"] and m["published"]:
            rows[m["url"]] = {"title": title[:400], "url": m["url"], "published": m["published"]}
    if not rows:
        raise ValueError("No usable official-channel alerts")
    return sorted(rows.values(), key=lambda n:n["published"], reverse=True)[:30]

def download(url):
    req=urllib.request.Request(url,headers={"User-Agent":"CyberPulse/0.3 RSS reader","Accept":"application/rss+xml, application/atom+xml, application/xml, text/xml, */*"})
    with urllib.request.urlopen(req,timeout=30) as resp:
        payload=resp.read(4_000_001)
    if len(payload)>4_000_000:
        raise ValueError("Feed exceeds size limit")
    return payload
def load_prior(path):
    try:
        s = path.read_text(encoding="utf-8")
        return json.loads(s.split(PREFIX,1)[1].strip().removesuffix(";"))
    except (OSError, ValueError, IndexError):
        return {"sources":{}}
def collect(prior, fetch=download, now=None):
    now=(now or datetime.now(timezone.utc)).isoformat()
    results={}
    for key,(url,hosts) in SOURCES.items():
        try:
            method = "rss"
            try:
                items = parse_feed(fetch(url), url, hosts)
            except Exception as rss_error:
                if key != "csirt":
                    raise
                print(f"::warning::csirt RSS: {rss_error}; using official Telegram channel")
                items = parse_csirt_telegram(fetch(CSIRT_TELEGRAM))
                method = "telegram"
            results[key]={"status":"ok","fetchedAt":now,"checkedAt":now,"items":items,"method":method}
            print(f"{key}: {len(items)} entries")
        except Exception as exc:
            old=prior.get("sources",{}).get(key,{})
            results[key]={"status":"error","fetchedAt":old.get("fetchedAt"),"checkedAt":now,"items":old.get("items",[]),"method":old.get("method")}
            print(f"::warning::{key}: {exc}; previous data kept")
    return {"sources":results}
def write(data,path):
    tmp=path.with_suffix(".tmp")
    tmp.write_text("// Generated by update_news.py; original headlines and links only.\n"+PREFIX+json.dumps(data,ensure_ascii=True,allow_nan=False,separators=(",",":")).replace("<","\\u003c")+";\n",encoding="utf-8")
    os.replace(tmp,path)
if __name__=="__main__":
    write(collect(load_prior(OUTPUT)),OUTPUT)
