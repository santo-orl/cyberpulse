import sys
import unittest
from datetime import datetime, timezone
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from update_news import parse_feed, collect, SOURCES, parse_csirt_telegram, CSIRT_TELEGRAM

def sample(host):
    return f"""<rss><channel><item><title>Fixture: security &amp; alerts</title><link>https://{host}/advisory</link><pubDate>Mon, 07 Dec 2026 12:00:00 +0000</pubDate></item><item><title>Unsafe</title><link>javascript:alert(1)</link></item><item><title>Duplicate</title><link>https://{host}/advisory</link></item></channel></rss>""".encode()

class NewsTests(unittest.TestCase):
    def test_rss(self):
        rows=parse_feed(sample("isc.sans.edu"),"https://isc.sans.edu/rssfeed.xml",{"isc.sans.edu"})
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0]["title"],"Fixture: security & alerts")
        self.assertEqual(rows[0]["published"],"2026-12-07T12:00:00+00:00")
    def test_atom(self):
        b=b'<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Example</title><link href="https://isc.sans.edu/diary"/><updated>2026-12-07T12:00:00Z</updated></entry></feed>'
        self.assertEqual(len(parse_feed(b,"https://isc.sans.edu",{"isc.sans.edu"})),1)
    def test_failure_preserves(self):
        prior={"sources":{"csirt":{"fetchedAt":"old","items":[{"title":"old bulletin"}]}}}
        def fetch(url):
            if "acn.gov.it" in url or url == CSIRT_TELEGRAM:
                raise OSError("blocked fixture")
            return sample("isc.sans.edu" if "sans" in url else "www.bleepingcomputer.com")
        out=collect(prior,fetch,datetime(2026,12,7,tzinfo=timezone.utc))["sources"]
        self.assertEqual(out["csirt"]["status"],"error")
        self.assertEqual(out["csirt"]["items"],prior["sources"]["csirt"]["items"])
        self.assertEqual(out["bleeping"]["status"],"ok")

    def test_official_channel_fallback(self):
        html = b"""<div class="tgme_widget_message" data-post="CSIRT_italia/1">
<div class="tgme_widget_message_text"><a href="?q=Test">Test</a>: security alert<br/>Details<br/><a href="https://www.acn.gov.it/portale/w/test-alert">Bulletin</a></div>
<time class="time" datetime="2026-12-07T15:40:19+00:00"></time></div>"""
        def fetch(url):
            if url == CSIRT_TELEGRAM:
                return html
            if "acn.gov.it" in url:
                raise OSError("blocked RSS")
            return sample("isc.sans.edu" if "sans" in url else "www.bleepingcomputer.com")
        out = collect({}, fetch)["sources"]["csirt"]
        self.assertEqual(out["method"], "telegram")
        self.assertEqual(out["items"][0]["title"], "Test: security alert")
        self.assertEqual(out["items"][0]["url"], "https://www.acn.gov.it/portale/w/test-alert")
        self.assertEqual(out["items"][0]["published"], "2026-12-07T15:40:19+00:00")

if __name__=="__main__":
    unittest.main()
