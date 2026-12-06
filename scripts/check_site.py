#!/usr/bin/env python3
"""Static checks for the 75ocial board.

Verifies the data file, unique ids, category references, that VIP threads carry
no body, that public pages load no external asset and use no browser storage,
and that every page has a CSP.

    python scripts/check_site.py
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "board.json"
REQUIRED = [
    "index.html", "admin.html", "login.html", "404.html",
    "css/style.css", "js/board.js", "js/admin.js", "data/board.json",
]
problems: list[str] = []


def fail(message: str) -> None:
    problems.append(message)


for name in REQUIRED:
    if not (ROOT / name).is_file():
        fail(f"missing {name}")

try:
    board = json.loads(DATA.read_text(encoding="utf-8"))
except json.JSONDecodeError as error:
    fail(f"board.json: {error}")
    board = {}

settings = board.get("settings", {})
for key in ("boardName", "ownerLogin", "repo", "branch", "email"):
    if not settings.get(key):
        fail(f"settings.{key} is empty")

categories = board.get("categories", [])
threads = board.get("threads", [])
shop = board.get("shop", [])
blog = board.get("blog", [])

if len(settings.get("rules", [])) < 3:
    fail("settings.rules should have at least 3 entries")

for name, items in (("categories", categories), ("threads", threads), ("shop", shop), ("blog", blog)):
    ids = [item.get("id") for item in items]
    if len(ids) != len(set(ids)):
        fail(f"{name}: duplicate ids")
    if any(not item for item in ids):
        fail(f"{name}: an item has no id")

cat_ids = {category.get("id") for category in categories}
for thread in threads:
    if thread.get("category") not in cat_ids:
        fail(f"thread {thread.get('id')}: unknown category {thread.get('category')}")
    if thread.get("vip") and thread.get("body"):
        fail(f"thread {thread.get('id')}: VIP thread must not carry its body in public data")

for product in shop:
    if not isinstance(product.get("price"), (int, float)):
        fail(f"shop {product.get('id')}: price is not a number")

# --------------------------------------------------------------- pages and assets
for page in ROOT.glob("*.html"):
    text = page.read_text(encoding="utf-8")
    if "Content-Security-Policy" not in text:
        fail(f"{page.name}: no CSP meta")
    for tag in re.findall(r"<(?:script|img|link)\b[^>]*>", text, flags=re.I):
        if tag.lower().startswith("<link") and "stylesheet" not in tag.lower() and "icon" not in tag.lower():
            continue
        found = re.search(r'\b(?:src|href)\s*=\s*"([^"]*)"', tag, flags=re.I)
        if found and re.match(r"(?:https?:)?//", found.group(1)):
            fail(f"{page.name}: external asset {found.group(1)}")
    if re.search(r"<script(?![^>]*\bsrc=)[^>]*>", text, flags=re.I):
        fail(f"{page.name}: inline script")
    if re.search(r"\son(?:click|load|error|submit|change|input)\s*=", text, flags=re.I):
        fail(f"{page.name}: inline event handler")
    if 'style="' in text:
        fail(f"{page.name}: inline style attribute")

for script in ("js/board.js", "js/board.js"):
    pass
public_js = (ROOT / "js" / "board.js").read_text(encoding="utf-8")
for api in ("localStorage", "sessionStorage", "document.cookie", "fetch(", "XMLHttpRequest"):
    if api in public_js and not (api == "fetch(" and public_js.count("fetch(") == 1):
        fail(f"js/board.js uses {api}")
if "fetch(" not in public_js:
    fail("js/board.js should load data/board.json")
if re.search(r"style\s*[:=]", public_js):
    fail("js/board.js sets inline styles (blocked by CSP)")

admin_js = (ROOT / "js" / "admin.js").read_text(encoding="utf-8")
if "api.github.com" not in admin_js:
    fail("js/admin.js should talk to api.github.com")
if re.search(r"localStorage\s*[.\[]", admin_js):
    fail("js/admin.js must not use localStorage")
stored = re.findall(r"sessionStorage\.setItem\(\s*([^,]+)", admin_js)
if stored != ["USER_KEY"]:
    fail(f"js/admin.js must store only the username (found {stored})")
if "sessionStorage.getItem(USER_KEY)" not in admin_js:
    fail("js/admin.js should read only the saved username")
if "LEGACY_TOKEN_KEY" not in admin_js or "removeItem(LEGACY_TOKEN_KEY)" not in admin_js:
    fail("js/admin.js should delete the legacy stored token")

if problems:
    print(f"{len(problems)} problem(s):")
    for problem in problems:
        print(f"  - {problem}")
    sys.exit(1)
print(f"ok - {len(threads)} threads, {len(categories)} categories, {len(shop)} shop items, {len(blog)} posts")
