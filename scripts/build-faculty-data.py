#!/usr/bin/env python3
"""
Build src/data/faculty.json from each member's "* Data.pdf".

    python3 scripts/build-faculty-data.py          (npm run data)

Reads src/data/media.json (written by prepare-assets.mjs) to know which photo / CV
exists for each member. Never invents content: a field the PDF marks "(Empty)" is
written as empty and the UI hides that block. Corrections that are purely formatting
(missing spaces from the PDF export) live in scripts/faculty.overrides.json.
"""
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src" / "data"
MEDIA = json.loads((DATA / "media.json").read_text())
OVERRIDES_FILE = ROOT / "scripts" / "faculty.overrides.json"
OVERRIDES = json.loads(OVERRIDES_FILE.read_text()) if OVERRIDES_FILE.exists() else {}
CV_FILE = ROOT / "scripts" / "faculty.cv.json"
CV = json.loads(CV_FILE.read_text()) if CV_FILE.exists() else {}
LIST_FIELDS = ("roles", "courses", "interests", "theses", "projects", "events", "certifications", "skills", "languages", "metrics", "links")

# member config lives in a JS module; read the few fields we need with a regex
CFG_SRC = (ROOT / "scripts" / "members.config.mjs").read_text()

ZW = "​"
HEADERS = [
    ("summary", r"Introduction\s*/\s*Summary"),
    ("name", r"Name"),
    ("post", r"Post"),
    ("email", r"Email"),
    ("phone", r"Contact Number"),
    ("qualification", r"Qualification"),
    ("academic", r"Academic Background"),
    ("experience", r"Experience"),
    ("research", r"Research"),
    ("publications", r"Publications"),
    ("honours", r"Honou?rs\s*&\s*Awards"),
]
HEADER_RE = re.compile(r"^\s*(?:%s)\s*:" % "|".join(f"(?P<{k}>{v})" for k, v in HEADERS), re.I)
URL_RE = re.compile(r"https?://\S+")
DOI_RE = re.compile(r"\b(10\.\d{4,9}/[^\s,;]+[^\s,;.)])")
MONTHS = r"jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december"


def pdf_text(pdf: Path) -> str:
    if shutil.which("pdftotext"):
        return subprocess.run(["pdftotext", "-layout", str(pdf), "-"], capture_output=True, text=True, check=True).stdout
    from pypdf import PdfReader  # fallback

    return "\n".join(p.extract_text() or "" for p in PdfReader(str(pdf)).pages)


class Line:
    """One non-empty line. `marked` = the PDF paragraph started here (ZWSP or bullet)."""

    def __init__(self, raw: str):
        s = raw.replace(" ", " ")
        self.marked = ZW in s
        s = s.replace(ZW, " ").strip()
        self.bullet = bool(re.match(r"^([●•▪◦]|o\s)", s))
        if self.bullet:
            s = re.sub(r"^([●•▪◦]|o)\s*", "", s)
            self.marked = True
        self.text = re.sub(r"\s+", " ", s).strip()

    def __repr__(self):
        return f"{'*' if self.marked else ' '}{self.text}"


def split_sections(text: str):
    sections, cur = {}, None
    for raw in text.splitlines():
        m = HEADER_RE.match(raw.replace(ZW, " "))
        if m:
            cur = next(k for k, _ in HEADERS if m.group(k))
            rest = raw.replace(ZW, " ")[m.end():].strip()
            sections[cur] = {"inline": rest, "lines": []}
            continue
        if cur:
            ln = Line(raw)
            if ln.text:
                sections[cur]["lines"].append(ln)
    return sections


def is_empty(v: str) -> bool:
    return not v or v.strip().lower() in {"(empty)", "empty", "-", "n/a"}


def join_lines(parts):
    """Join wrapped lines; a line ending in '-' or '/' continues without a space (URLs, hyphen breaks)."""
    out = ""
    for p in parts:
        if not out:
            out = p
        elif out.endswith(("-", "/")) and not out.endswith(" -"):
            out += p
        else:
            out += " " + p
    return re.sub(r"\s+", " ", out).strip()


def scalar(sec):
    if not sec:
        return ""
    v = sec["inline"]
    if is_empty(v) and not sec["lines"]:
        return ""
    if is_empty(v):
        v = ""
    return join_lines(([v] if v else []) + [l.text for l in sec["lines"]])


def block_lines(sec):
    """Lines of a multi-line block; '(Empty)' inline is ignored when content follows."""
    if not sec:
        return []
    lines = list(sec["lines"])
    if sec["inline"] and not is_empty(sec["inline"]) and not re.fullmatch(r"\d+", sec["inline"]):
        lines.insert(0, Line(sec["inline"]))
    return lines


# ---------------------------------------------------------------- academic
def parse_academic(sec):
    recs, buf = [], []
    for ln in block_lines(sec):
        if ln.text.startswith("-"):
            recs.append((buf, ln.text.lstrip("- ").strip()))
            buf = []
        else:
            buf.append(ln.text)
    if buf:
        recs.append((buf, ""))
    out = []
    for parts, year in recs:
        if not parts:
            continue
        degree, level, inst = parts[0], "", ""
        if len(parts) == 2:
            inst = parts[1]
        elif len(parts) >= 3:
            level, inst = parts[1], join_lines(parts[2:])
        out.append({"degree": degree, "level": level, "institution": inst, "year": year})
    return out


# ---------------------------------------------------------------- experience
DURATION_RE = re.compile(
    r"\b(19|20)\d{2}\b|\b\d+\s*(year|yr|month)s?\b|till\s*date|to the date|continue|present|^date\s*:", re.I
)


def parse_experience(sec):
    out, buf = [], []
    for ln in block_lines(sec):
        t = ln.text
        if DURATION_RE.search(t) and len(t) < 60:
            dur = "" if re.match(r"^date\s*:\s*\(?empty\)?", t, re.I) else t
            if buf:
                out.append({"org": buf[0], "role": join_lines(buf[1:]), "duration": dur})
            buf = []
        else:
            buf.append(t)
    if buf:
        out.append({"org": buf[0], "role": join_lines(buf[1:]), "duration": ""})
    return out


# ---------------------------------------------------------------- research
def parse_research(sec):
    out = []
    for ln in block_lines(sec):
        if out and DURATION_RE.search(ln.text) and len(ln.text) < 20:
            out[-1]["duration"] = ln.text
        else:
            out.append({"text": ln.text, "duration": ""})
    return out


# ---------------------------------------------------------------- publications
def pub_item(text, group=""):
    text = re.sub(r"\s+", " ", text).strip(" ;")
    urls = URL_RE.findall(text)
    doi = DOI_RE.search(text)
    item = {"text": text, "url": urls[0].rstrip(".,") if urls else "", "doi": doi.group(1).rstrip(".") if doi else ""}
    if group:
        item["group"] = group
    return item


def split_numbered(blob):
    """Split '1. … 2. … 10.A. …' by finding 1, 2, 3 … in sequence."""
    starts, n, pos = [], 1, 0
    while True:
        m = re.compile(rf"(?:^|(?<=\s)|(?<=\.)){n}\s*[.:]\s*(?=[A-Z\"“])").search(blob, pos)
        if not m:
            break
        starts.append((m.start(), m.end()))
        pos, n = m.end(), n + 1
    if len(starts) < 2:
        return None
    return [blob[s[1]: (starts[i + 1][0] if i + 1 < len(starts) else len(blob))].strip() for i, s in enumerate(starts)]


def parse_publications(sec):
    lines = block_lines(sec)
    if not lines:
        return [], ""
    blob = join_lines([l.text for l in lines])
    note = ""

    numbered = split_numbered(blob)
    if numbered:
        return [pub_item(re.sub(r"^Co-Author:\s*", "", t)) for t in numbered], note

    # "Paper: n / Title:" blocks with optional group headings
    if re.search(r"\bPaper\s*:?\s*\d", blob):
        items, group, cur = [], "", None
        for ln in lines:
            t = ln.text
            if re.match(r"^Paper\s*:?\s*\d+\s*:?$", t):
                cur = []
                items.append((group, cur))
            elif re.match(r"^(Two|One|Three)\b.*(submitted|review)", t, re.I):
                note = t
            elif cur is None or (not ln.marked and not URL_RE.match(t) and cur is None):
                group = t
            elif re.match(r"^[A-Z][\w &]+\([^)]*\)$", t) and not t.startswith("Title"):
                group, cur = t, None
            else:
                cur.append(re.sub(r"^Title:\s*", "", t))
        out = []
        for g, parts in items:
            title = join_lines([p for p in parts if not URL_RE.match(p)])
            urls = [p for p in parts if URL_RE.match(p)]
            it = pub_item(title, g)
            it["url"] = urls[0] if urls else ""
            if len(urls) > 1:
                it["links"] = urls
            out.append(it)
        return out, note

    if any(l.bullet for l in lines):
        items, cur = [], []
        for ln in lines:
            if ln.bullet and cur:
                items.append(join_lines(cur))
                cur = []
            cur.append(ln.text)
        if cur:
            items.append(join_lines(cur))
        return [pub_item(t) for t in items], note

    # title / venue / URL sequences
    items = []
    for ln in lines:
        t = ln.text
        is_link = URL_RE.match(t) or DOI_RE.match(t)
        cur = items[-1] if items else None
        if is_link:
            if cur is not None and cur.get("link") and cur["link"].endswith(("-", "/")):
                cur["link"] += t
            elif cur is not None and not cur.get("link"):
                cur["link"] = t
            continue
        if cur is not None and cur.get("link") and cur["link"].endswith(("-", "/")) and " " not in t:
            cur["link"] += t
            continue
        if cur is not None and not cur.get("link") and not cur.get("venue") and re.search(r"journal|transactions|proceedings|conference", t, re.I) and len(t) < 90 and cur["parts"]:
            cur["venue"] = t
            continue
        if cur is None or cur.get("link") or cur.get("venue") or ln.marked:
            items.append({"parts": [t]})
        else:
            cur["parts"].append(t)
    out = []
    for it in items:
        title = join_lines(it["parts"])
        text = title + (f". {it['venue']}" if it.get("venue") else "")
        p = pub_item(text)
        link = it.get("link", "")
        if link.startswith("http"):
            p["url"] = link
        elif link:
            p["doi"] = link
        out.append(p)
    return out, note


# ---------------------------------------------------------------- honours
def is_dateish(t):
    if len(t) > 48 or not re.search(r"\b(19|20)\d{2}\b", t):
        return False
    rest = re.sub(rf"\b({MONTHS})\b|\b\d+(st|nd|rd|th)\b|\d", "", t, flags=re.I)
    return len(re.sub(r"[^A-Za-z]", "", rest)) < 4


def parse_honours(sec):
    lines = block_lines(sec)
    bullets = any(l.bullet for l in lines)
    items = []
    for ln in lines:
        t = ln.text
        if items and is_dateish(t):
            items[-1]["dates"] = (items[-1]["dates"] + ", " if items[-1]["dates"] else "") + t.strip("()")
            continue
        new = not items or (ln.bullet if bullets else (ln.marked or bool(items[-1]["dates"])))
        if new:
            items.append({"parts": [t], "dates": ""})
        else:
            items[-1]["parts"].append(t)
    return [{"text": join_lines(i["parts"]), "dates": i["dates"]} for i in items]


# ---------------------------------------------------------------- helpers
def nice_name(n):
    n = re.sub(r"^(Dr|Ms|Mrs|Mr|Prof)\.?\s*", lambda m: m.group(1).capitalize() + ". ", n.strip(), flags=re.I)
    words = n.split(" ")
    return " ".join(w if not w.isupper() or len(w) <= 2 else w.capitalize() for w in words)


def slugify(s):
    s = re.sub(r"\b(dr|ms|mrs|mr|prof)\b\.?", "", s, flags=re.I).lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def cfg_for(slug):
    m = re.search(rf"'{re.escape(slug)}'\s*:\s*\{{([^}}]*)\}}", CFG_SRC)
    body = m.group(1) if m else ""
    order = re.search(r"order:\s*(\d+)", body)
    return {"order": int(order.group(1)) if order else 100, "isHod": "isHod: true" in body}


def apply_overrides(rec):
    o = OVERRIDES.get(rec["slug"], {})
    for field, fixes in o.get("replace", {}).items():
        val = json.dumps(rec[field])
        for a, b in fixes:
            val = val.replace(json.dumps(a)[1:-1], json.dumps(b)[1:-1])
        rec[field] = json.loads(val)
    for k, v in o.get("set", {}).items():
        rec[k] = v
    return rec


def apply_cv(rec):
    """Merge the details from the member's own CV (scripts/faculty.cv.json)."""
    c = CV.get(rec["slug"], {})
    for k in ("academic", "experience", "publications", "research"):
        if k in c:
            rec[k] = c[k]
    if "academicPrepend" in c:
        rec["academic"] = c["academicPrepend"] + rec["academic"]
    if "publicationsAppend" in c:
        extra = c["publicationsAppend"]
        if any(p.get("group") for p in extra):
            for p in rec["publications"]:
                p.setdefault("group", "Journal articles")
        rec["publications"] = rec["publications"] + extra
    rec["honours"] = rec["honours"] + c.get("honoursAdd", [])
    for k in LIST_FIELDS:
        rec[k] = c.get(k, [])
    rec["certificationsNote"] = c.get("certificationsNote", "")
    for k, v in c.get("set", {}).items():
        rec[k] = v
    return rec


def build():
    records = []
    for slug, media in MEDIA["members"].items():
        pdf = Path(media["dataPdf"])
        secs = split_sections(pdf_text(pdf))
        cfg = cfg_for(slug)
        pubs, pub_note = parse_publications(secs.get("publications"))
        declared = (secs.get("publications") or {}).get("inline", "")
        rec = {
            "slug": slug,
            "order": cfg["order"],
            "isHod": cfg["isHod"],
            "name": nice_name(scalar(secs.get("name"))),
            "post": scalar(secs.get("post")),
            "qualification": scalar(secs.get("qualification")),
            "email": scalar(secs.get("email")).lower(),
            "phone": scalar(secs.get("phone")),
            "summary": scalar(secs.get("summary")),
            "academic": parse_academic(secs.get("academic")),
            "experience": parse_experience(secs.get("experience")),
            "research": parse_research(secs.get("research")),
            "publications": pubs,
            "publicationsNote": pub_note,
            "publicationsDeclared": int(declared) if declared.isdigit() else None,
            "honours": parse_honours(secs.get("honours")),
            "photo": None,
            "cv": media.get("cv"),
            "source": pdf.name,
        }
        if media.get("photo"):
            p = media["photo"]
            rec["photo"] = {
                "card": p["card"],
                "full": p["full"],
                "cardWidths": p["cardWidths"],
                "fullWidths": p["fullWidths"],
                "lowRes": p["lowRes"],
                "aspect": p["aspect"],
                "cutout": media.get("cutout"),
            }
        records.append(apply_cv(apply_overrides(rec)))
    # HOD first, then members with a photo, then the rest (alphabetical inside each group)
    records.sort(key=lambda r: (r["order"], 0 if r["photo"] else 1, r["name"].split(". ", 1)[-1]))
    for i, r in enumerate(records, 1):
        r["order"] = i
    (DATA / "faculty.json").write_text(json.dumps(records, indent=2, ensure_ascii=False) + "\n")
    print(f"wrote {len(records)} members → src/data/faculty.json")
    for r in records:
        print(
            f"  {r['order']:>2} {r['name']:<28} acad={len(r['academic'])} exp={len(r['experience'])} "
            f"pubs={len(r['publications'])} hon={len(r['honours'])} photo={'y' if r['photo'] else '-'} cv={'y' if r['cv'] else '-'}"
        )


if __name__ == "__main__":
    sys.exit(build())
