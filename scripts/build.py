#!/usr/bin/env python3
"""Build the 75ocial board from published GitHub issues.

Issues in 75ocial/75ocial.github.io are the threads. Only issues labelled
`published` are rendered. The output is static HTML, JSON, RSS and a sitemap
under docs/, which GitHub Pages serves.

    GITHUB_TOKEN=... python scripts/build.py
"""

from __future__ import annotations

import datetime as dt
import html
import json
import os
import re
import sys
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

from markdown_it import MarkdownIt

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
REPO = os.environ.get("GITHUB_REPOSITORY", "75ocial/75ocial.github.io")
TOKEN = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
API = "https://api.github.com"
SITE = os.environ.get("SITE_URL", "https://75ocial.github.io").rstrip("/")

SECTIONS = [
    ("announcements", "Announcements", "What changed on the board, and why."),
    ("research", "Research", "Findings, teardowns and sources worth keeping."),
    ("toolbox", "Toolbox", "Tools and scripts, with the caveats that matter."),
    ("field-notes", "Field notes", "Short observations from real work."),
    ("opsec", "OPSEC", "Hygiene, compartmenting and threat models."),
    ("requests", "Requests", "Ask for a tool, a dataset or a second pair of eyes."),
    ("meta", "Meta", "How this board runs, and what it refuses."),
]
SECTION_BY_NAME = {
    "announcements": "announcements",
    "announcement": "announcements",
    "research": "research",
    "toolbox": "toolbox",
    "tools": "toolbox",
    "field notes": "field-notes",
    "field-notes": "field-notes",
    "opsec": "opsec",
    "requests": "requests",
    "request": "requests",
    "meta": "meta",
}
SECTION_META = {slug: (name, desc) for slug, name, desc in SECTIONS}

MD = MarkdownIt("commonmark", {"html": False, "typographer": True})
MD.enable(["table", "strikethrough"])


# --------------------------------------------------------------------- helpers
def api(path: str, params: dict | None = None):
    url = path if path.startswith("http") else API + path
    if params:
        url += ("&" if "?" in url else "?") + urllib.parse.urlencode(params)
    request = urllib.request.Request(url, headers={
        "Accept": "application/vnd.github+json",
        "User-Agent": "75ocial-build",
        "X-GitHub-Api-Version": "2022-11-28",
        **({"Authorization": f"Bearer {TOKEN}"} if TOKEN else {}),
    })
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.load(response)


def all_pages(path: str, params: dict | None = None):
    page = 1
    while True:
        query = dict(params or {}, per_page=100, page=page)
        batch = api(path, query)
        if not batch:
            return
        yield from batch
        if len(batch) < 100:
            return
        page += 1


def esc(value) -> str:
    return html.escape("" if value is None else str(value), quote=True)


def slugify(value: str) -> str:
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode()
    value = re.sub(r"[^a-zA-Z0-9]+", "-", value).strip("-").lower()
    return value or "thread"


def plain(markdown_text: str) -> str:
    text = re.sub(r"```.*?```", " ", markdown_text, flags=re.S)
    text = re.sub(r"`[^`]*`", " ", text)
    text = re.sub(r"!\[[^\]]*\]\([^)]*\)", " ", text)
    text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"[*_>#~|-]+", " ", text)
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def excerpt(markdown_text: str, limit: int = 190) -> str:
    text = plain(markdown_text)
    if len(text) <= limit:
        return text
    cut = text[:limit].rsplit(" ", 1)[0]
    return cut.rstrip(".,;:") + "..."


def human_date(iso: str) -> str:
    try:
        moment = dt.datetime.fromisoformat(iso.replace("Z", "+00:00"))
    except ValueError:
        return iso[:10]
    return f"{moment.day} {moment:%b %Y}"


def render(markdown_text: str) -> str:
    out = MD.render(markdown_text or "")
    out = re.sub(r"<img\b[^>]*>", "", out, flags=re.I)

    def link(match: re.Match) -> str:
        href = match.group(1)
        if re.match(r"https?://", href, re.I):
            return f'<a href="{href}" rel="nofollow ugc noopener" target="_blank">'
        return f'<a href="{href}">'

    return re.sub(r'<a href="([^"]*)"[^>]*>', lambda m: link(m), out)


def parse_fields(body: str) -> dict:
    fields = {}

    def grab(name: str, stop: str) -> None:
        pattern = rf"^### {re.escape(name)}\s*$\n(.*?)(?=^{stop}|\Z)"
        found = re.search(pattern, body, flags=re.M | re.S)
        if found:
            fields[name.lower()] = found.group(1).strip()

    grab("Section", r"### ")
    grab("Tags", r"### ")
    grab("Post", r"### House rules\s*$")
    if "post" not in fields:
        grab("Post", r"### ")
    return fields


def initials(login: str) -> str:
    return login[:2].upper()


def section_of(raw: str) -> str:
    return SECTION_BY_NAME.get((raw or "").strip().lower(), "field-notes")


def prefix_of(title: str) -> tuple[str, str]:
    match = re.match(r"^\s*\[([A-Za-z ]+)\]\s*(.+)$", title)
    if match:
        return match.group(1).strip().title(), match.group(2).strip()
    return "", title.strip()


# ---------------------------------------------------------------------- layout
def head(title: str, description: str, canonical: str) -> str:
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(description)}">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#12100f">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'self'; form-action 'self'; object-src 'none'">
<meta property="og:type" content="website">
<meta property="og:site_name" content="75ocial">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(description)}">
<meta property="og:url" content="{esc(canonical)}">
<meta name="twitter:card" content="summary">
<link rel="canonical" href="{esc(canonical)}">
<link rel="icon" href="/assets/mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/site.css">
</head>"""


def header(active: str = "") -> str:
    def item(href: str, label: str, key: str) -> str:
        current = ' aria-current="page"' if key == active else ""
        return f'<a href="{href}"{current}>{label}</a>'

    return f"""<body>
<a class="skip" href="#main">Skip to content</a>
<div class="topbar">
  <div class="wrap topbar-inner">
    <span class="topbar-left">public board<span class="sep">/</span>read-only</span>
    <span class="topbar-mid"><span class="dot" aria-hidden="true"></span>GitHub-native forum</span>
    <a class="topbar-right" href="https://github.com/75ocial">github.com/75ocial <span aria-hidden="true">&#8599;</span></a>
  </div>
</div>
<header class="masthead">
  <div class="wrap masthead-inner">
    <a class="brand" href="/" aria-label="75ocial home">
      <img class="brand-mark" src="/assets/mark.svg" width="36" height="36" alt="">
      <span class="wordmark">75ocial</span>
      <span class="brand-sep" aria-hidden="true">/</span>
      <span class="brand-tag">made for hackers</span>
    </a>
    <button class="nav-toggle" id="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
    <nav class="nav" id="site-nav" aria-label="Sections">
      {item("/", "Forum", "forum")}
      {item("/threads/", "Threads", "threads")}
      {item("/about/", "About", "about")}
      <a href="https://github.com/75ocial/75ocial.github.io" target="_blank" rel="noopener">GitHub <span aria-hidden="true">&#8599;</span></a>
      <a class="btn btn-red btn-sm" href="https://github.com/75ocial/75ocial.github.io/issues/new?template=thread.yml">New thread</a>
    </nav>
  </div>
</header>"""


def footer() -> str:
    return f"""<footer class="footer">
  <div class="wrap footer-inner">
    <div class="footer-about">
      <p><strong>75ocial</strong> is a public board for developers and hackers. Threads are GitHub issues; the site is a read-only rendering of the ones marked <code>published</code>.</p>
      <p class="muted">Nothing here is an endorsement. Research responsibly and within the law.</p>
    </div>
    <div class="footer-links">
      <a href="/about/">About &amp; rules</a>
      <a href="/threads/">All threads</a>
      <a href="https://github.com/75ocial/75ocial.github.io">Source</a>
      <a href="/feed.xml">RSS</a>
    </div>
  </div>
  <div class="wrap footer-bottom">
    <span>&copy; <span id="year">2026</span> 75ocial</span>
    <span class="footer-note">set in the system serif and monospace &middot; no webfonts &middot; no analytics &middot; no trackers</span>
  </div>
</footer>
<div class="mobile-bar" aria-label="Quick actions">
  <a class="mb-primary" href="https://github.com/75ocial/75ocial.github.io/issues/new?template=thread.yml">New thread</a>
  <a href="/threads/">Search threads</a>
</div>
<script src="/assets/site.js" defer></script>
</body>
</html>"""


def page(title: str, description: str, canonical: str, body: str, active: str = "") -> str:
    return f"{head(title, description, canonical)}\n{header(active)}\n<main id=\"main\">\n{body}\n</main>\n{footer()}"


def thread_rows(items: list[dict], limit: int | None = None) -> str:
    rows = []
    for thread in items[:limit] if limit else items:
        prefix = f'<span class="prefix">{esc(thread["prefix"])}</span> ' if thread["prefix"] else ""
        rows.append(f"""<li class="thread-row">
  <div class="thread-main">
    <a class="thread-title" href="{thread["url"]}">{prefix}{esc(thread["title"])}</a>
    <p class="thread-meta">by <a href="{thread["author_url"]}">{esc(thread["author"])}</a> <span class="sep">&middot;</span> {esc(thread["section_name"])} <span class="sep">&middot;</span> {esc(thread["date_human"])}</p>
  </div>
  <span class="thread-replies" title="replies">{thread["replies"]}<span class="sr"> replies</span></span>
</li>""")
    return "\n".join(rows)


def section_block(thread: dict, all_threads: list[dict]) -> str:
    slug = thread["section"]
    name, desc = SECTION_META.get(slug, (thread["section_name"], ""))
    items = [t for t in all_threads if t["section"] == slug]
    count = len(items)
    latest = items[0] if items else None
    latest_line = (
        f'<p class="section-latest">latest: <a href="{latest["url"]}">{esc(latest["title"])}</a> '
        f'<span class="sep">&middot;</span> {esc(latest["date_human"])}</p>'
        if latest else '<p class="section-latest">no threads yet</p>'
    )
    rows = thread_rows(items, 3) if items else '<li class="thread-row empty">Nothing published here yet. Be the first.</li>'
    return f"""<section class="section" id="s-{slug}">
  <div class="section-head">
    <div>
      <h2 class="section-name"><a href="/s/{slug}/">{esc(name)}</a></h2>
      <p class="section-desc">{esc(desc)}</p>
    </div>
    <span class="section-count">{count}<span class="sr"> threads</span></span>
  </div>
  {latest_line}
  <ul class="thread-list">{rows}</ul>
  <a class="section-more" href="/s/{slug}/">All {esc(name.lower())} threads <span aria-hidden="true">&rarr;</span></a>
</section>"""


# ----------------------------------------------------------------------- build
def collect() -> list[dict]:
    threads = []
    for issue in all_pages(f"/repos/{REPO}/issues", {"state": "all", "labels": "published"}):
        if "pull_request" in issue:
            continue
        fields = parse_fields(issue.get("body") or "")
        if "post" not in fields:
            continue
        prefix, title = prefix_of(issue["title"])
        section = section_of(fields.get("section", ""))
        slug = f'{issue["number"]}-{slugify(title)[:60]}'
        author = issue["user"]["login"]
        tags = [t.strip().lower() for t in fields.get("tags", "").split(",") if t.strip()][:5]
        comments = list(api(issue["comments_url"], {"per_page": 100})) if issue["comments"] else []
        replies = []
        for comment in comments:
            if "pull_request" in comment:
                continue
            replies.append({
                "author": comment["user"]["login"],
                "initials": initials(comment["user"]["login"]),
                "date": comment["created_at"],
                "date_human": human_date(comment["created_at"]),
                "html": render(comment.get("body") or ""),
            })
        last_date = max([issue["updated_at"]] + [r["date"] for r in replies])
        threads.append({
            "n": issue["number"],
            "title": title,
            "prefix": prefix,
            "slug": slug,
            "url": f"/t/{slug}/",
            "section": section,
            "section_name": SECTION_META.get(section, (section, ""))[0],
            "author": author,
            "initials": initials(author),
            "author_url": f"/u/{author}/",
            "date": issue["created_at"],
            "date_human": human_date(issue["created_at"]),
            "last_date": last_date,
            "last_human": human_date(last_date),
            "excerpt": excerpt(fields["post"]),
            "tags": tags,
            "replies": len(replies),
            "reactions": issue.get("reactions", {}).get("total_count", 0),
            "body": render(fields["post"]),
            "replies_html": replies,
            "issue_url": issue["html_url"],
        })
    threads.sort(key=lambda t: t["date"], reverse=True)
    return threads


def write(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8", newline="\n")


def build_archive(threads: list[dict], sections: list[tuple]) -> None:
    options = "".join(
        f'<option value="{slug}">{esc(name)}</option>'
        for slug, name, _ in sections
        if any(t["section"] == slug for t in threads)
    )
    body = f"""<div class="wrap page-head">
  <p class="kicker">The archive</p>
  <h1>Every thread, one page.</h1>
  <p class="lede">Search the board, filter by section, or read the lot. The list is rendered from <code>data/threads.json</code>; nothing leaves this origin.</p>
</div>
<div class="wrap archive">
  <div class="archive-controls">
    <label class="field search-field">
      <span class="sr">Search threads</span>
      <input id="q" type="search" placeholder="Search titles, authors, tags&hellip;" autocomplete="off" spellcheck="false">
    </label>
    <label class="field">
      <span class="sr">Filter by section</span>
      <select id="section-filter"><option value="">All sections</option>{options}</select>
    </label>
    <label class="field">
      <span class="sr">Sort threads</span>
      <select id="sort">
        <option value="new">Newest first</option>
        <option value="old">Oldest first</option>
        <option value="replies">Most replies</option>
      </select>
    </label>
  </div>
  <p class="archive-count" id="archive-count">{len(threads)} threads</p>
  <ul class="thread-list thread-list-wide" id="archive-list">{thread_rows(threads)}</ul>
  <p class="archive-empty" id="archive-empty" hidden>Nothing matches. Try a shorter query, or ask for it in <a href="/s/requests/">Requests</a>.</p>
</div>"""
    write(DOCS / "threads" / "index.html", page(
        "Threads - 75ocial", "Every published thread on 75ocial.", f"{SITE}/threads/", body, "threads"))


def build_sections(threads: list[dict]) -> None:
    for slug, name, desc in SECTIONS:
        items = [t for t in threads if t["section"] == slug]
        body = f"""<div class="wrap page-head">
  <p class="kicker"><a href="/">Forum</a> / section</p>
  <h1>{esc(name)}</h1>
  <p class="lede">{esc(desc)}</p>
</div>
<div class="wrap">
  <p class="archive-count">{len(items)} threads</p>
  <ul class="thread-list thread-list-wide">{"".join(thread_rows(items)) or '<li class="thread-row empty">Nothing published here yet.</li>'}</ul>
  <p class="back-link"><a href="/">&larr; Back to the forum</a></p>
</div>"""
        write(DOCS / "s" / slug / "index.html", page(
            f"{name} - 75ocial", desc, f"{SITE}/s/{slug}/", body))


def build_authors(threads: list[dict]) -> None:
    authors: dict[str, list[dict]] = {}
    for thread in threads:
        authors.setdefault(thread["author"], []).append(thread)
    for login, items in authors.items():
        body = f"""<div class="wrap page-head">
  <p class="kicker"><a href="/">Forum</a> / member</p>
  <div class="author-head">
    <span class="avatar avatar-lg" aria-hidden="true">{esc(initials(login))}</span>
    <div>
      <h1>{esc(login)}</h1>
      <p class="lede">{len(items)} published thread{"s" if len(items) != 1 else ""} on the board. <a href="https://github.com/{esc(login)}" target="_blank" rel="noopener">Profile on GitHub <span aria-hidden="true">&#8599;</span></a></p>
    </div>
  </div>
</div>
<div class="wrap">
  <ul class="thread-list thread-list-wide">{thread_rows(items)}</ul>
</div>"""
        write(DOCS / "u" / login / "index.html", page(
            f"{login} - 75ocial", f"Threads published by {login}.", f"{SITE}/u/{login}/", body))


def build_threads(threads: list[dict]) -> None:
    authors: dict[str, int] = {}
    for thread in threads:
        authors[thread["author"]] = authors.get(thread["author"], 0) + 1
    for thread in threads:
        tags = "".join(f'<span class="tag">{esc(tag)}</span>' for tag in thread["tags"])
        replies = "".join(f"""<article class="reply">
  <header class="reply-head">
    <span class="avatar" aria-hidden="true">{esc(r["initials"])}</span>
    <span class="reply-author"><a href="/u/{esc(r["author"])}/">{esc(r["author"])}</a></span>
    <time datetime="{esc(r["date"])}">{esc(r["date_human"])}</time>
  </header>
  <div class="prose">{r["html"]}</div>
</article>""" for r in thread["replies_html"])
        replies_block = f"""<section class="replies" aria-label="Replies">
  <h2 class="replies-title">{thread["replies"]} repl{"y" if thread["replies"] == 1 else "ies"}</h2>
  {replies}
</section>""" if thread["replies"] else ""
        related = [t for t in threads if t["section"] == thread["section"] and t["n"] != thread["n"]][:4]
        related_block = f"""<aside class="related">
  <h2>More in {esc(thread["section_name"])}</h2>
  <ul class="thread-list">{thread_rows(related)}</ul>
</aside>""" if related else ""
        body = f"""<div class="wrap thread-wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Forum</a> <span aria-hidden="true">/</span> <a href="/s/{thread["section"]}/">{esc(thread["section_name"])}</a> <span aria-hidden="true">/</span> <span>#{thread["n"]}</span></nav>

  <article class="thread">
    <header class="thread-head">
      <p class="kicker">{f'<span class="prefix">{esc(thread["prefix"])}</span>' if thread["prefix"] else ""} thread #{thread["n"]}</p>
      <h1>{esc(thread["title"])}</h1>
      <div class="thread-byline">
        <span class="avatar" aria-hidden="true">{esc(thread["initials"])}</span>
        <span><a href="{thread["author_url"]}">{esc(thread["author"])}</a> <span class="sep">&middot;</span> {esc(authors.get(thread["author"], 1))} thread{"s" if authors.get(thread["author"], 1) != 1 else ""}</span>
        <time datetime="{esc(thread["date"])}">{esc(thread["date_human"])}</time>
      </div>
      {f'<div class="tags">{tags}</div>' if tags else ""}
    </header>
    <div class="prose">{thread["body"]}</div>
    <footer class="thread-foot">
      <a class="btn btn-ghost" href="{thread["issue_url"]}" target="_blank" rel="noopener">Permalink on GitHub <span aria-hidden="true">&#8599;</span></a>
      <a class="btn btn-red" href="{thread["issue_url"]}#new_comment_field" target="_blank" rel="noopener">Reply on GitHub</a>
    </footer>
  </article>

  {replies_block}

  <div class="reply-cta">
    <div>
      <h2>Add to the thread</h2>
      <p>Replies happen on GitHub so the record stays public and attributable. You need a GitHub account; reading does not.</p>
    </div>
    <a class="btn btn-red" href="{thread["issue_url"]}#new_comment_field" target="_blank" rel="noopener">Open the reply box <span aria-hidden="true">&#8599;</span></a>
  </div>

  {related_block}
</div>"""
        write(DOCS / "t" / thread["slug"] / "index.html", page(
            f'{thread["title"]} - 75ocial', thread["excerpt"], f'{SITE}{thread["url"]}', body))


def build_data(threads: list[dict]) -> None:
    sections = []
    for slug, name, desc in SECTIONS:
        items = [t for t in threads if t["section"] == slug]
        sections.append({"slug": slug, "name": name, "desc": desc, "count": len(items)})
    slim = [{k: t[k] for k in (
        "n", "title", "prefix", "slug", "url", "section", "section_name", "author",
        "initials", "author_url", "date", "date_human", "last_human", "excerpt",
        "tags", "replies", "reactions")} for t in threads]
    authors = sorted({t["author"] for t in threads})
    payload = {
        "generated": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "site": SITE,
        "repo": REPO,
        "counts": {
            "threads": len(threads),
            "replies": sum(t["replies"] for t in threads),
            "authors": len(authors),
            "sections": len([s for s in sections if s["count"]]),
        },
        "sections": sections,
        "threads": slim,
    }
    write(DOCS / "data" / "threads.json", json.dumps(payload, indent=2, ensure_ascii=False) + "\n")


def build_feed(threads: list[dict]) -> None:
    items = []
    for thread in threads[:30]:
        moment = dt.datetime.fromisoformat(thread["date"].replace("Z", "+00:00"))
        items.append(f"""  <item>
    <title>{esc(thread["title"])}</title>
    <link>{SITE}{thread["url"]}</link>
    <guid isPermaLink="true">{SITE}{thread["url"]}</guid>
    <pubDate>{moment.strftime("%a, %d %b %Y %H:%M:%S %z")}</pubDate>
    <author>noreply@github.com ({esc(thread["author"])})</author>
    <category>{esc(thread["section_name"])}</category>
    <description>{esc(thread["excerpt"])}</description>
  </item>""")
    feed = f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>75ocial</title>
  <link>{SITE}/</link>
  <description>A public board for developers and hackers - research, tooling and field notes.</description>
  <language>en</language>
  <lastBuildDate>{dt.datetime.now(dt.timezone.utc).strftime("%a, %d %b %Y %H:%M:%S +0000")}</lastBuildDate>
{chr(10).join(items)}
</channel>
</rss>
"""
    write(DOCS / "feed.xml", feed)


def build_sitemap(threads: list[dict]) -> None:
    urls = ["/", "/threads/", "/about/"] + [f"/s/{slug}/" for slug, _, _ in SECTIONS]
    urls += [t["url"] for t in threads]
    urls += [f"/u/{login}/" for login in sorted({t["author"] for t in threads})]
    entries = "\n".join(f"  <url><loc>{SITE}{url}</loc></url>" for url in urls)
    write(DOCS / "sitemap.xml", f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{entries}\n</urlset>\n')


def main() -> int:
    threads = collect()
    build_data(threads)
    build_threads(threads)
    build_sections(threads)
    build_authors(threads)
    build_archive(threads, SECTIONS)
    build_feed(threads)
    build_sitemap(threads)
    print(f"built {len(threads)} threads from {REPO}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
