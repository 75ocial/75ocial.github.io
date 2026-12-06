#!/usr/bin/env python3
"""Static checks for the 75ocial board.

Verifies the required files, that no page loads an external asset, that no
inline script or event handler slipped in, that every DOM id site.js reads
exists, that threads.json matches the generated pages, and that the feed and
sitemap are well-formed.

    python3 scripts/check_site.py
"""

from __future__ import annotations

import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"

REQUIRED = [
    "index.html", "threads/index.html", "about/index.html", "404.html",
    "assets/site.css", "assets/site.js", "assets/mark.svg",
    "data/threads.json", "feed.xml", "sitemap.xml", "robots.txt",
]

problems: list[str] = []


def fail(message: str) -> None:
    problems.append(message)


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


# ------------------------------------------------------------------ structure
for relative in REQUIRED:
    if not (DOCS / relative).is_file():
        fail(f"missing docs/{relative}")

html_files = sorted(DOCS.rglob("*.html"))
if len(html_files) < 10:
    fail(f"only {len(html_files)} html pages - the board looks empty")

# ------------------------------------------------- external assets, inline code
for path in html_files:
    text = read(path)
    where = path.relative_to(DOCS)
    for tag in re.findall(r"<(?:script|img|link|iframe|source|video|audio)\b[^>]*>", text, flags=re.I):
        if tag.lower().startswith("<link") and "stylesheet" not in tag.lower() and "icon" not in tag.lower():
            continue
        found = re.search(r'\b(?:src|href)\s*=\s*"([^"]*)"', tag, flags=re.I)
        if found and re.match(r"(?:https?:)?//", found.group(1)):
            fail(f"{where}: external asset {found.group(1)}")
    if re.search(r"<script(?![^>]*\bsrc=)[^>]*>", text, flags=re.I):
        fail(f"{where}: inline script")
    if re.search(r"\son(?:click|load|error|submit|change)\s*=", text, flags=re.I):
        fail(f"{where}: inline event handler")
    if 'http-equiv="Content-Security-Policy"' not in text and where.name != "404.html":
        fail(f"{where}: missing CSP meta")

    ids = re.findall(r'\bid="([^"]+)"', text)
    duplicates = {i for i in ids if ids.count(i) > 1}
    if duplicates:
        fail(f"{where}: duplicate ids {sorted(duplicates)}")

css = read(DOCS / "assets/site.css")
if "@import" in css:
    fail("site.css: @import")
for url in re.findall(r"url\(\s*['\"]?([^'\")]+)", css):
    if re.match(r"(?:https?:)?//", url):
        fail(f"site.css: external url({url})")

# ----------------------------------------------------------- ids used by JS
js = read(DOCS / "assets" / "site.js")
used = set(re.findall(r"getElementById\(\s*[\"']([^\"']+)[\"']", js))
present: set[str] = set()
for page in ("index.html", "threads/index.html"):
    present |= set(re.findall(r'\bid="([^"]+)"', read(DOCS / page)))
missing = used - present
if missing:
    fail(f"site.js reads missing ids: {sorted(missing)}")

# --------------------------------------------------------------------- data
try:
    data = json.loads(read(DOCS / "data" / "threads.json"))
except json.JSONDecodeError as error:
    fail(f"threads.json: {error}")
    data = {"threads": [], "sections": [], "counts": {}}

if data.get("counts", {}).get("threads") != len(data.get("threads", [])):
    fail("threads.json: counts.threads does not match the list")
if len(data.get("sections", [])) != 7:
    fail("threads.json: expected 7 sections")
for thread in data.get("threads", []):
    if not thread.get("url", "").startswith("/t/"):
        fail(f"thread {thread.get('n')}: bad url {thread.get('url')}")
    elif not (DOCS / thread["url"].strip("/") / "index.html").is_file():
        fail(f"thread {thread.get('n')}: page missing for {thread['url']}")
    if not thread.get("title") or not thread.get("author"):
        fail(f"thread {thread.get('n')}: empty title or author")

for name in ("feed.xml", "sitemap.xml"):
    try:
        ET.parse(DOCS / name)
    except ET.ParseError as error:
        fail(f"{name}: {error}")

# -------------------------------------------------------------------- report
if problems:
    print(f"{len(problems)} problem(s):")
    for problem in problems:
        print(f"  - {problem}")
    sys.exit(1)
print(f"ok - {len(html_files)} pages, {len(data.get('threads', []))} threads, no external assets")
