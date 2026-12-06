# 75ocial board

A staff-posted forum and Bitcoin shop, as a static site. Hand-written HTML,
CSS and JavaScript. No framework, no webfonts, no third-party requests.

Live: <https://75ocial.github.io/>

## Pages

| File | Purpose |
|---|---|
| `index.html` | The whole public board: forum, categories, thread view, blog, shop (hash routing) |
| `admin.html` | Staff panel: GitHub-token sign-in, owner check, CRUD for threads, blog, shop, categories and settings |
| `login.html` | Redirect to the admin panel; there is no password login |
| `404.html` | Not found |
| `data/board.json` | All content: settings, categories, threads, blog, shop |
| `css/style.css` | The design system |
| `js/board.js` | Public rendering, search, Bitcoin payment dialog |
| `js/admin.js` | Admin auth and commits to GitHub |

## Admin panel

1. Create a **fine-grained GitHub token** at
   <https://github.com/settings/tokens?type=beta> with access to
   `75ocial/75ocial.github.io` and **Contents: Read and write**.
2. Open <https://75ocial.github.io/admin.html>.
3. Paste the token. It is kept in `sessionStorage` for that tab only, verified
   against `api.github.com/user`, and must belong to `ownerLogin` in
   `data/board.json` (currently `ovulndeveloper`). Signing out clears it.

Saving writes `data/board.json` through the GitHub Contents API. Every change
is a commit, with history and rollback. Pages redeploys in about a minute.

**Staff:** the owner can add GitHub usernames under Settings → Staff access.
That unlocks the admin panel for them, nothing more - GitHub still decides who
can write, so invite the person as a collaborator with write access on the
repository as well. Removing the username only revokes the panel.

The token is a real credential: use a fine-grained token limited to this one
repository, never a classic token with account-wide scope, and never paste it
into a machine you do not control.

## Shop

- Prices are in USD, paid in **Bitcoin**. The site displays the address from
  `settings.bitcoinAddress` and a `bitcoin:` wallet link. It never receives a
  card, an email or a payment.
- Set the Bitcoin address in the admin panel under **Settings**. Until it is
  set, the shop says so and refuses to show a fake checkout.
- Digital delivery and VIP access are manual or through a private repository.
  Static HTML cannot enforce paid access - do not try to hide content in
  JavaScript.
- `js/board.js` is the only public script. It makes no network requests beyond
  loading `data/board.json` from this origin.

## Privacy model

- No cookies, no analytics, no third-party scripts or fonts.
- No account, password, email or member database on this site.
- The public pages use no browser storage at all.
- The admin panel **never stores the token**: it lives in memory, is sent only to `api.github.com`, and dies on reload or sign-out. Only the public GitHub username is kept, in `sessionStorage`, for the tab's header.
- Anyone with a GitHub token can view the panel read-only; only `ownerLogin` can commit changes.
- The only identity is GitHub's, and the only payment data is what your wallet sends - neither reaches this site.

## Local preview

```sh
python -m http.server 8000
# http://localhost:8000/
```

## Checks

```sh
python scripts/check_site.py
```

## Content policy

This board is for original research, tooling and field notes. It does not host
stolen data, credentials, pirated or "nulled" software, doxxing or live
malware. The shop sells the owner's own tools, data and services.

## Licence

MIT.
