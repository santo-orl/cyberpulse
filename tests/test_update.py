import gzip
import sys
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from update_data import combine, epss_records, write_snapshot
class SnapshotTests(unittest.TestCase):
    def test_merge_and_missing_values(self):
        cve = {"id":"CVE-2099-0001","descriptions":[{"lang":"en","value":"Fixture only <script>"}],"published":"2099-01-01T00:00:00","metrics":{"cvssMetricV31":[{"type":"Primary","cvssData":{"baseScore":9.8,"version":"3.1"}}]}}
        kev = {"catalogVersion":"fixture","vulnerabilities":[{"cveID":"CVE-2099-0001","vulnerabilityName":"Fixture","vendorProject":"Example"},{"cveID":"CVE-2099-0002","shortDescription":"Old record"}]}
        scores,date=epss_records(gzip.compress(b"#model_version:v1,score_date:2099-01-01\ncve,epss,percentile\nCVE-2099-0001,0.7,0.9\n"))
        d=combine([{"cve":cve}],kev,scores,date,datetime(2099,1,2,tzinfo=timezone.utc))
        a,b=d["vulnerabilities"]
        self.assertEqual(a["severity"],"Critica")
        self.assertEqual(a["epss"],.7)
        self.assertIsNone(b["epss"])
        self.assertIsNone(b["cvss"])
        self.assertEqual(date,"2099-01-01")
        self.assertTrue(a["kev"])
        with tempfile.TemporaryDirectory() as root:
            path=Path(root)/"snapshot.js"
            write_snapshot(d,path)
            self.assertNotIn("<script>",path.read_text())
    def test_empty_kev_rejected(self):
        with self.assertRaises(ValueError):
            combine([],{"vulnerabilities":[]},{},None,datetime.now(timezone.utc))
if __name__=="__main__":
    unittest.main()
