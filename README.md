# 75ocial

A public board for developers and hackers. Research, tooling and field notes.

The forum runs on GitHub itself: every thread is an issue, every reply is a
comment. This repository holds the site that renders them, plus the build
script. The site is read-only: you read here, you write on GitHub.

- Board: <https://75ocial.github.io/>
- Threads: <https://github.com/75ocial/75ocial.github.io/issues>
- Org: <https://github.com/75ocial>

## How it works

```
issue opened ──▶ label needs-review
                      │
        maintainer labels: published
                      ▼
        publish.yml ──▶ scripts/build.py
            ├─ GET /repos/75ocial/75ocial.github.io/issues?labels=published
            ├─ parse the issue form (Section, Tags, Post)
            ├─ render markdown with a strict allowlist
            ├─ write docs/t/<slug>/, docs/s/<section>/, docs/u/<login>/
            ├─ write docs/data/threads.json, feed.xml, sitemap.xml
            └─ commit docs/ ──▶ GitHub Pages
```

Reading needs no account. Writing needs a GitHub account, because GitHub is
the identity layer. There are no passwords, no OAuth secrets and no database
in this repository.

## Layout

```
.github/ISSUE_TEMPLATE/thread.yml   the composer
.github/workflows/publish.yml       issue -> site
.github/workflows/validate.yml      static checks on every push
docs/                              the site (GitHub Pages, branch main, /docs)
scripts/build.py                   renders published issues
scripts/check_site.py              no external assets, ids, data, XML
```

## Build locally

```sh
python -m pip install markdown-it-py==3.0.0
export GITHUB_TOKEN=$(gh auth token)
python scripts/build.py
python scripts/check_site.py
```

The build reads the live issues, so it needs network access and a token with
read access to issues. `docs/` is the only output directory.

## House rules

Original work only. No leaks, credential dumps, piracy, doxxing, live
malware or unauthorised access. The full list is in [MODERATION.md](MODERATION.md)
and on <https://75ocial.github.io/about/>.

## Licence

Site code and written content: MIT, see [LICENSE](LICENSE). Threads remain the
property of their authors.
