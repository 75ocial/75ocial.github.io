# Security policy

## Reporting

Email <75ocial@nevermailme.com> with a description, the affected URL or file,
and reproduction steps. Please do not open a public issue for a vulnerability.

We aim to acknowledge within 72 hours. Please give us 90 days before public
disclosure, or less if the issue is already public.

## Scope

- The site at <https://75ocial.github.io/> and the code in this repository.
- Out of scope: GitHub itself (report to GitHub), and content posted in
  threads by third parties.

## Design notes

- The site is static. There is no server, no database and no login here.
- No third-party scripts, fonts, analytics or embeds.
- Post content is rendered with HTML disabled and links forced to
  `rel="nofollow ugc noopener"`.
- The build runs in GitHub Actions with a short-lived `GITHUB_TOKEN`.
