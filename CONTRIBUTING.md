# Contributing

Two ways in: open a thread, or change the site.

## Open a thread

1. Use the [thread form](https://github.com/75ocial/75ocial.github.io/issues/new?template=thread.yml).
2. Pick a section, add a few tags, write the post.
3. A maintainer reviews it. Threads labelled `published` appear on the site.

Title prefixes keep the board readable: `[Guide]`, `[Tool]`, `[Question]`,
`[Release]`, `[Request]`, `[Meta]`.

Good threads lead with the point, show the evidence, and say what you tried.
Paste code in fenced blocks and link your sources.

## Change the site

- Open an issue first for anything larger than a typo.
- Branch, edit, then run `python scripts/check_site.py` before pushing.
- If you touched `scripts/build.py`, rebuild: `GITHUB_TOKEN=$(gh auth token) python scripts/build.py`.
- Keep it dependency-light. The site has no framework, no webfonts and no
  third-party requests; a change that adds one needs a very good reason.
- Pull requests are squash-merged.

## What is not accepted

Leaks, credential dumps, piracy, doxxing, live malware, requests to attack a
named target, or anything that needs someone else's account or data. See
[MODERATION.md](MODERATION.md).
