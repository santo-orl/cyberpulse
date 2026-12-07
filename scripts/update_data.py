"""Fetch a dated snapshot; never replace a previous snapshot on partial failure."""
import csv
import gzip
import io
import json
import os
import re
import time
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

NVD = "https://services.nvd.nist.gov/rest/json/cves/2.0"
KEV = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json"
EPSS = "https://epss.empiricalsecurity.com/epss_scores-current.csv.gz"
OUTPUT = Path(__file__).resolve().parents[1] / "public" / "snapshot.js"
ID_RE = re.compile(r"^CVE-\d{4}-\d{4,}$")

def fetch(url, headers=None):
    req = urllib.request.Request(url, headers={"User-Agent": "CyberPulse/0.2 research dashboard", **(headers or {})})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=75) as resp:
                data = resp.read(100_000_001)
                if len(data) > 100_000_000:
                    raise ValueError("Response too large")
                return data
        except (OSError, TimeoutError) as exc:
            if attempt == 2:
                raise
            print(f"Retry {attempt + 1}: {type(exc).__name__}", flush=True)
            time.sleep(10 * (attempt + 1))

def nvd_records(now, days=14):
    fmt = lambda d: d.isoformat(timespec="milliseconds").replace("+00:00", "Z")
    params = {"pubStartDate": fmt(now - timedelta(days=days)), "pubEndDate": fmt(now), "startIndex": 0}
    key = os.getenv("NVD_API_KEY")
    headers = {"apiKey": key} if key else {}
    result = []
    while True:
        data = json.loads(fetch(NVD + "?" + urllib.parse.urlencode(params) + "&noRejected", headers))
        chunk = data["vulnerabilities"]
        result.extend(chunk)
        params["startIndex"] += len(chunk)
        if params["startIndex"] >= data["totalResults"]:
            return result
        if not chunk:
            raise ValueError("Incomplete NVD pagination")
        time.sleep(6 if not key else 1)

def epss_records(payload):
    lines = gzip.decompress(payload).decode("utf-8-sig").splitlines()
    metadata = [line for line in lines if line.startswith("#")]
    match = re.search(r"score_date\s*:\s*(\d{4}-\d{2}-\d{2})", " ".join(metadata))
    rows = {}
    for row in csv.DictReader(line for line in lines if not line.startswith("#")):
        value = float(row["epss"])
        if not 0 <= value <= 1:
            raise ValueError("Invalid EPSS probability")
        rows[row["cve"]] = value
    if not rows:
        raise ValueError("Empty EPSS feed")
    return rows, match.group(1) if match else None

def metrics(cve):
    scores = cve.get("metrics", {})
    for version in ("cvssMetricV40", "cvssMetricV31", "cvssMetricV30", "cvssMetricV2"):
        entries = scores.get(version, [])
        if entries:
            metric = next((m for m in entries if m.get("type") == "Primary"), entries[0])
            score = metric["cvssData"]["baseScore"]
            if 0 <= score <= 10:
                return score, metric["cvssData"].get("version", version)
    return None, None

def severity(score):
    return "N/D" if score is None else "Critica" if score >= 9 else "Alta" if score >= 7 else "Media" if score >= 4 else "Bassa" if score > 0 else "Nessuna"

def combine(nvd, kev, epss, score_date, now, days=14):
    kev_map = {v["cveID"]: v for v in kev["vulnerabilities"]}
    if not kev_map:
        raise ValueError("KEV empty")
    nvd_map = {r["cve"]["id"]: r["cve"] for r in nvd if r["cve"].get("vulnStatus") != "Rejected"}
    records = []
    for cid in sorted(nvd_map.keys() | kev_map.keys()):
        if not ID_RE.fullmatch(cid):
            continue
        n = nvd_map.get(cid, {})
        k = kev_map.get(cid, {})
        description = next((d["value"] for d in n.get("descriptions", []) if d.get("lang") == "en"), k.get("shortDescription", ""))
        score, version = metrics(n)
        records.append({"id": cid, "title": k.get("vulnerabilityName") or description[:180] or cid, "vendor": k.get("vendorProject"), "product": k.get("product"), "description": description, "published": n.get("published"), "cvss": score, "cvssVersion": version, "severity": severity(score), "epss": epss.get(cid), "kev": cid in kev_map, "dateAdded": k.get("dateAdded"), "dueDate": k.get("dueDate"), "requiredAction": k.get("requiredAction")})
    return {"updatedAt": now.isoformat(), "windowDays": days, "vulnerabilities": records,
            "sources": {"nvd": {"count": len(nvd_map)}, "kev": {"catalogVersion": kev.get("catalogVersion"), "count": len(kev_map)}, "epss": {"scoreDate": score_date}}}

def write_snapshot(data, output=OUTPUT):
    payload = json.dumps(data, ensure_ascii=True, allow_nan=False, separators=(",", ":")).replace("<", "\\u003c")
    tmp = output.with_suffix(".tmp")
    tmp.write_text("// Generated from NVD, CISA KEV and FIRST EPSS.\nwindow.CYBERPULSE_DATA = " + payload + ";\n", encoding="utf-8")
    tmp.replace(output)

def main():
    now = datetime.now(timezone.utc)
    print("NVD: downloading recent records", flush=True)
    nvd = nvd_records(now)
    print("CISA: downloading KEV", flush=True)
    kev = json.loads(fetch(KEV))
    print("FIRST: downloading daily EPSS data", flush=True)
    epss, date = epss_records(fetch(EPSS))
    data = combine(nvd, kev, epss, date, now)
    write_snapshot(data)
    print(f"Snapshot saved: {len(data['vulnerabilities'])} CVEs")

if __name__ == "__main__":
    main()
