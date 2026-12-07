/* 75ocial board - public site.
   Reads data/board.json once. No cookies, no storage, no third-party calls. */
(() => {
  "use strict";

  const DATA_URL = "data/board.json";
  const state = { data: null, query: "" };
  const view = document.getElementById("view");

  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
  const initials = (name) => String(name || "75").slice(0, 2).toUpperCase();
  const date = (iso) => {
    const d = new Date(String(iso) + "T00:00:00Z");
    return isNaN(d) ? String(iso || "") : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  };
  const cat = (id) => (state.data.categories || []).find((c) => c.id === id) || { name: id, desc: "" };
  const prefixClass = (prefix) => "p-" + String(prefix || "").toLowerCase().replace(/[^a-z]+/g, "-");
  const CAT_COLORS = {
    announcements: ["#e05a48", "#8f2b21", "#b3261e"],
    releases: ["#7fd18b", "#2f6f46", "#4f9e5a"],
    tools: ["#e6c765", "#8a6a1c", "#c9a227"],
    tutorials: ["#7fa7c9", "#2f4f6f", "#4f7ea0"],
    research: ["#b58ad0", "#5a3a70", "#7a4e8c"],
    vip: ["#f0cc86", "#7a5a22", "#c9a227"],
    meta: ["#9aa0a6", "#4a4f54", "#6b7075"],
  };
  const categoryTile = (category) => {
    const count = (state.data.threads || []).filter((thread) => thread.category === category.id).length;
    return `<a class="cat-card" href="#/category/${encodeURIComponent(category.id)}">
      <span class="cat-icon">${catIcon(category.id)}</span>
      <span class="cat-info"><span class="cat-name">${esc(category.name)}</span><span class="cat-desc">${esc(category.desc)}</span></span>
      <span class="cat-count">${count}<span class="sr"> threads</span></span>
    </a>`;
  };

  const CAT_GLYPHS = {
    announcements: ["..1111..", ".1....1.", "1..11..1", "1.1..1.1", "1..11..1", ".1....1.", "..1111..", "....11.."],
    releases: ["..1111..", ".1....1.", "1......1", "1.1..1.1", "1......1", ".1....1.", "..1111..", "........"],
    tools: ["......11", ".....1.1", "....1.1.", "...1.1..", "..1.1...", ".111....", "1.1.....", "11......"],
    tutorials: ["1111111.", "1.....1.", "1.111.1.", "1.1...1.", "1.111.1.", "1.....1.", "1111111.", "........"],
    research: ["..111...", ".1...1..", "1.....1.", "1.....1.", "1.....1.", ".1...1..", "..111.1.", "......11"],
    vip: ["...11...", "..1111..", ".111111.", "11111111", "11111111", ".111111.", "..1111..", "...11..."],
    meta: ["..1111..", ".1....1.", "1..11..1", "1.1..1.1", "1.1..1.1", "1..11..1", ".1....1.", "..1111.."],
  };
  function catIcon(slug) {
    const palette = CAT_COLORS[slug] || CAT_COLORS.meta;
    const rows = CAT_GLYPHS[slug] || CAT_GLYPHS.meta;
    const rects = [];
    rows.forEach((row, y) => [...row].forEach((char, x) => {
      if (char !== "1") return;
      rects.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${y < 3 ? palette[0] : palette[2]}"/>`);
    }));
    return `<svg class="cat-block" width="28" height="28" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">${rects.join("")}</svg>`;
  }
  const PIXEL_BOY = {
    palette: { h: "#241c17", s: "#e0b48a", e: "#14100e", m: "#7a2c24", b: "#c96a5a", r: "#b3261e", t: "#2a2320" },
    rows: [
      "....hhhhhh....",
      "..hhhhhhhhhh..",
      ".hhhhhhhhhhhh.",
      ".hhhhhhhhhhhh.",
      ".hhhhsssshhhh.",
      ".hhsssssssshh.",
      ".hssssssssssh.",
      ".hsseesseessh.",
      ".hsseesseessh.",
      ".hssssssssssh.",
      ".hbbssssssbbh.",
      ".hssssmmssssh.",
      "..hssssssssh..",
      "..rrrrrrrrrr..",
      "rrrrrrrrrrrrrr",
      "rrrrrrrrrrrrrr",
      "rrrrrrRRrrrrrr",
      "rrrrrrRRrrrrrr",
      "rrrrrrRRrrrrrr",
      "rrrrrrrrrrrrrr",
      ".rrrrrrrrrrrr.",
      "..rrrrrrrrrr..",
      "...tttttttt...",
      "...ttt..ttt...",
      "...ttt..ttt...",
      "..hhhh..hhhh..",
    ],
  };

  function pixelSprite(sprite, label, extra = "") {
    const rects = [];
    sprite.rows.forEach((row, y) => {
      [...row].forEach((char, x) => {
        const fill = sprite.palette[char];
        if (!fill) return;
        const cls = char === "e" ? ' class="px-eye"' : char === "m" ? ' class="px-smile"' : "";
        rects.push(`<rect${cls} x="${x}" y="${y}" width="1" height="1" fill="${fill}"/>`);
      });
    });
    return `<svg class="mascot-boy px-boy ${extra}" viewBox="0 0 14 ${sprite.rows.length}" role="img" aria-label="${label}" shape-rendering="crispEdges">${rects.join("")}</svg>`;
  }

  const PIXEL_GIRL = {
    palette: { ...PIXEL_BOY.palette, r: "#7a4e8c", h: "#3a2a1e", p: "#e0a0b8" },
    rows: PIXEL_BOY.rows.map((row, y) => {
      if (y < 4 || y > 17) return row;
      const chars = row.split("");
      if (chars[0] === ".") { chars[0] = "h"; chars[1] = "h"; }
      if (chars[13] === ".") { chars[13] = "h"; chars[12] = "h"; }
      return chars.join("");
    }),
  };
  PIXEL_GIRL.rows[2] = "..hhhhpphhhh..";

  function pixelBoy() { return pixelSprite(PIXEL_BOY, "Rook, the board mascot"); }
  function pixelGirl() { return pixelSprite(PIXEL_GIRL, "Mei, Rook's companion", "px-girl"); }

  const staffRole = (login) => {
    const settings = state.data.settings;
    const name = String(login || "").toLowerCase();
    if (name && name === String(settings.ownerLogin || "").toLowerCase()) return "Owner";
    if (name && name === String(settings.boardName || "").toLowerCase()) return "Staff";
    if ((settings.admins || []).some((admin) => String(admin).toLowerCase() === name)) return "Staff";
    return "";
  };
  const staffBadge = (login) => {
    const role = staffRole(login);
    return role ? ` <span class="badge badge-staff">${role}</span>` : "";
  };
  const staffAvatar = (login) => {
    const settings = state.data.settings;
    const map = settings.staffAvatars || {};
    const key = Object.keys(map).find((entry) => entry.toLowerCase() === String(login || "").toLowerCase());
    if (key) return map[key];
    if (staffRole(login) && settings.staffAvatar) return settings.staffAvatar;
    return "";
  };

  const staffProfile = (login) => {
    const map = state.data.settings.staffProfiles || {};
    const key = Object.keys(map).find((entry) => entry.toLowerCase() === String(login || "").toLowerCase());
    return key ? map[key] : {};
  };

  function achievements(login) {
    const role = staffRole(login);
    const profile = staffProfile(login);
    const posts = state.data.threads.filter((thread) => String(thread.author).toLowerCase() === String(login).toLowerCase()).length
      + state.data.blog.filter((post) => String(post.author).toLowerCase() === String(login).toLowerCase()).length;
    const list = [];
    if (role) list.push({ name: role, note: "runs the board" });
    if (profile.created_at) list.push({ name: "GitHub " + new Date(profile.created_at).getUTCFullYear(), note: "member since" });
    if (Number(profile.public_repos) >= 10) list.push({ name: "Builder", note: `${profile.public_repos} public repos` });
    if (Number(profile.followers) >= 100) list.push({ name: "Followed", note: `${profile.followers} followers` });
    if (posts >= 3) list.push({ name: "Writer", note: `${posts} posts` });
    return list;
  }

  const avatarMarkup = (login, cls = "thread-avatar") => {
    const stored = staffAvatar(login);
    return stored
      ? `<img class="${cls}" src="${esc(stored)}" alt="" width="30" height="30" loading="lazy" decoding="async">`
      : `<span class="${cls}" aria-hidden="true">${esc(initials(login))}</span>`;
  };

  const threadUrl = (thread) => `#/thread/${encodeURIComponent(thread.id)}`;
  const pinnedFirst = (list) => list.slice().sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || String(b.date).localeCompare(String(a.date)));

  /* ------------------------------------------------------------ markdown-lite */
  function fmt(text) {
    const codes = [];
    let out = text.replace(/`([^`]+)`/g, (_, code) => {
      codes.push(code);
      return `\u0000${codes.length - 1}\u0000`;
    });
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" rel="noopener">$1</a>');
    out = out.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" rel="noopener">$2</a>');
    out = out.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[Number(i)]}</code>`);
    return out;
  }

  function md(text) {
    const chunks = esc(text || "").split(/```/);
    return chunks.map((chunk, index) => {
      if (index % 2) return `<pre><code>${chunk.replace(/^\n+|\n+$/g, "")}</code></pre>`;
      return chunk.split(/\n{2,}/).filter((block) => block.trim()).map((block) => {
        const lines = block.split("\n").filter((line) => line.trim() !== "");
        if (lines.every((line) => /^[-*]\s+/.test(line))) {
          return `<ul>${lines.map((line) => `<li>${fmt(line.replace(/^[-*]\s+/, ""))}</li>`).join("")}</ul>`;
        }
        if (lines.every((line) => /^\d+\.\s+/.test(line))) {
          return `<ol>${lines.map((line) => `<li>${fmt(line.replace(/^\d+\.\s+/, ""))}</li>`).join("")}</ol>`;
        }
        return lines.map((line) => /^###\s+/.test(line)
          ? `<h3>${fmt(line.replace(/^###\s+/, ""))}</h3>`
          : `<p>${fmt(line)}</p>`).join("");
      }).join("");
    }).join("");
  }

  /* ------------------------------------------------------------------ chrome */
  const toggle = document.getElementById("nav-toggle");
  const nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const masthead = toggle.closest(".masthead");
      const open = masthead.dataset.open !== "true";
      masthead.dataset.open = String(open);
      toggle.setAttribute("aria-expanded", String(open));
    });
  }
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* -------------------------------------------------------------------- boot */
  fetch(DATA_URL, { cache: "no-store" })
    .then((response) => {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    })
    .then((data) => {
      state.data = {
        settings: data.settings || {},
        categories: data.categories || [],
        threads: data.threads || [],
        blog: data.blog || [],
        shop: data.shop || [],
        pages: data.pages || [],
        apks: data.apks || [],
      };
      const name = state.data.settings.boardName;
      if (name) {
        document.querySelectorAll("[data-board-name]").forEach((node) => { node.textContent = name; });
      }
      window.addEventListener("hashchange", route);
      route();
    })
    .catch((error) => {
      if (view) view.innerHTML = `<div class="wrap page-body"><div class="panel"><div class="panel-body"><p class="panel-note">Could not load the board data. Try again, or read the raw file on GitHub.</p></div></div></div>`;
      console.error(error);
    });

  function route() {
    if (!view) return;
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    const page = parts[0] || "home";
    if (page === "thread") return renderThread(parts[1] ? decodeURIComponent(parts[1]) : "");
    if (page === "threads") return renderThreads();
    if (page === "pages") return renderPages();
    if (page === "page" && parts[1]) return renderPage(decodeURIComponent(parts[1]));
    if (page === "members") return renderMembers();
    if (page === "profile" && parts[1]) return renderProfile(decodeURIComponent(parts[1]));
    if (page === "category" && parts[1]) return renderCategory(decodeURIComponent(parts[1]));
    if (page === "categories") return renderCategories();
    if (page === "blog" && parts[1]) return renderPost(decodeURIComponent(parts[1]));
    if (page === "blog") return renderBlog();
    if (page === "shop") return renderShop();
    if (page === "home" || page === "") return renderHome();
    view.innerHTML = `<div class="wrap page-body"><div class="panel"><div class="panel-body"><h1>Not found</h1><p class="panel-note">That page is not on the board. <a href="#/">Back to the forum</a>.</p></div></div></div>`;
  }

  /* -------------------------------------------------------------------- home */
  function statBlock() {
    const { threads, categories, shop } = state.data;
    return `<dl class="board-stats" aria-label="Board statistics">
      <div><dt>Threads</dt><dd>${threads.length}</dd></div>
      <div><dt>Categories</dt><dd>${categories.length}</dd></div>
      <div><dt>Market items</dt><dd>${shop.length}</dd></div>
      <div><dt>Access</dt><dd>Open</dd></div>
    </dl>
    <p class="board-updated">Public read-only &middot; staff-posted &middot; no accounts</p>`;
  }

  function threadRow(thread) {
    const category = cat(thread.category);
    const badges = [
      thread.vip ? '<span class="badge badge-vip">VIP</span>' : "",
      thread.locked ? '<span class="badge badge-locked">Locked</span>' : "",
      thread.pinned ? '<span class="badge">Pinned</span>' : "",
    ].join("");
    return `<li class="thread-item">
      <div class="thread-main">
        ${avatarMarkup(thread.author)}
        <div>
          <a class="thread-title" href="${threadUrl(thread)}">${thread.prefix ? `<span class="prefix ${prefixClass(thread.prefix)}">${esc(thread.prefix)}</span>` : ""}${esc(thread.title)}</a>
          <p class="thread-sub">${badges}${staffBadge(thread.author)}${(thread.tags || []).slice(0, 3).map((tag) => `<span class="tag">${esc(tag)}</span>`).join("")}<a href="#/categories">${esc(category.name)}</a></p>
        </div>
      </div>
      <div class="thread-author"><b>${esc(thread.author)}</b>staff</div>
      <div class="thread-replies"><span>0</span></div>
      <div class="thread-last"><b>${esc(date(thread.date))}</b>posted</div>
    </li>`;
  }

  function renderHome() {
    const { threads, categories, shop, blog, settings } = state.data;
    const pinned = threads.filter((thread) => thread.pinned);
    const rest = threads.filter((thread) => !thread.pinned);
    view.innerHTML = `<section class="hero" aria-label="75ocial banner">
      <img class="hero-art banner-${esc(settings.bannerStyle || "crimson")}" src="assets/gate-banner.svg" alt="" aria-hidden="true">
      <div class="wrap hero-inner">
        <div class="hero-copy">
          <p class="kicker">Public board <span class="sep">/</span> read-only</p>
          <h1><span class="hero-name">${esc(settings.boardName || "75ocial")}</span> <span class="accent">tools, research and field notes.</span></h1>
          <p class="hero-tagline"><span class="tag-mark" aria-hidden="true"></span>Made for hackers<span class="tag-rule" aria-hidden="true"></span></p>
          <div class="mascot-pair">
            <div class="mascot">
              ${pixelBoy()}
              <div class="mascot-id"><b>Rook</b><span>board operator &middot; always smiling</span></div>
            </div>
            <div class="mascot">
              ${pixelGirl()}
              <div class="mascot-id"><b>Mei</b><span>rook's better half</span></div>
            </div>
          </div>
        </div>
        <div class="hero-side">
          ${statBlock()}
          <div class="hero-actions hero-actions-right">
            <a class="btn btn-red" href="#/shop">Open the shop</a>
            <a class="btn btn-ghost" href="#/categories">Browse categories</a>
          </div>
        </div>
      </div>
    </section>
    <div class="wrap layout">
      <div class="main-col">
        <div class="search-bar">
          <input id="thread-search" type="search" placeholder="Search titles, tags, authors..." autocomplete="off" aria-label="Search threads">
          <a class="btn btn-ghost" href="#/categories">Sections</a>
        </div>
        <div class="table-box">
          <div class="table-title"><h2>Latest threads</h2><span class="table-count">${threads.length} total</span></div>
          <div class="thread-cols"><span>Topic</span><span>Author</span><span>Replies</span><span>Last post</span></div>
          <ul class="thread-list" id="home-threads">${pinnedFirst([...pinned, ...rest]).slice(0, 5).map(threadRow).join("") || '<li class="thread-item"><span class="panel-note">No threads yet.</span></li>'}</ul>
          <a class="table-more" href="#/threads">Show all ${threads.length} threads <span aria-hidden="true">&rarr;</span></a>
        </div>

        <h2 class="pane-title">Sections</h2>
        <div class="cat-grid">${categories.slice().sort((a, b) => (a.order || 0) - (b.order || 0)).map(categoryTile).join("")}</div>

        <div class="panel">
          <div class="panel-head">Recent from the blog</div>
          <div class="panel-body">
            <ul class="mini-list">${blog.slice(0, 3).map((post) => `<li><a href="#/blog">${esc(post.title)}</a><span>${esc(date(post.date))} &middot; ${esc(post.author)}</span></li>`).join("") || '<li class="panel-note">Nothing yet.</li>'}</ul>
          </div>
        </div>
      </div>
      <aside class="rail">
        <section class="panel">
          <h2 class="panel-head">Board <span class="live"><span class="dot" aria-hidden="true"></span>facts</span></h2>
          <div class="panel-body"><dl class="stat-list">
            <div><dt>Reading</dt><dd>Open</dd></div>
            <div><dt>Posting</dt><dd>Staff</dd></div>
            <div><dt>Accounts here</dt><dd>None</dd></div>
            <div><dt>Trackers</dt><dd>None</dd></div>
            <div><dt>Payments</dt><dd>${payMethods().map((item) => item.label).join(" + ") || "Soon"}</dd></div>
          </dl></div>
        </section>
        <section class="panel">
          <h2 class="panel-head">House rules</h2>
          <div class="panel-body"><ol class="rules">${(settings.rules || []).map((rule) => `<li>${esc(rule)}</li>`).join("")}</ol></div>
        </section>
        <section class="panel panel-cta">
          <h2 class="panel-head">Marketplace</h2>
          <div class="panel-body">
            <p class="panel-note">${shop.length} items. ${payMethods().length ? "Paid with " + payMethods().map((item) => item.label).join(" or ") + "; no cart and no account." : "No payment method is live yet; no cart and no account."}</p>
            <a class="btn btn-gold" href="#/shop">Visit the shop</a>
          </div>
        </section>
        <section class="panel">
          <h2 class="panel-head">Lounge</h2>
          <div class="panel-body">
            <p class="panel-note">Chat and questions live on GitHub Discussions. No account here, no token to paste.</p>
            <a class="btn btn-sm btn-ghost btn-block" href="https://github.com/75ocial/75ocial.github.io/discussions" target="_blank" rel="noopener">Open discussions <span aria-hidden="true">&#8599;</span></a>
          </div>
        </section>
        <section class="panel">
          <h2 class="panel-head">Staff</h2>
          <div class="panel-body">
            <p class="panel-note">Posts are written and published by staff. Replies are closed; questions go by email or GitHub.</p>
            <a class="btn btn-sm btn-ghost btn-block" href="#/members">Meet the staff</a>
            <a class="btn btn-sm btn-ghost btn-block" href="admin.html">Admin panel</a>
          </div>
        </section>
      </aside>
    </div>`;

    const search = document.getElementById("thread-search");
    const list = document.getElementById("home-threads");
    if (search && list) {
      search.addEventListener("input", () => {
        const query = search.value.trim().toLowerCase();
        const filtered = threads.filter((thread) => [thread.title, thread.author, thread.excerpt, thread.category, (thread.tags || []).join(" ")].join(" ").toLowerCase().includes(query));
        list.innerHTML = pinnedFirst(filtered).map(threadRow).join("") || '<li class="thread-item"><span class="panel-note">Nothing matches that.</span></li>';
      });
    }
  }

  /* -------------------------------------------------------------- all threads */
  function renderThreads() {
    const { threads, categories } = state.data;
    view.innerHTML = `<div class="wrap page-head">
      <p class="kicker">The board</p>
      <h1>All threads</h1>
      <p class="lede">Every thread on the board, newest first. Filter by section or search the titles.</p>
    </div>
    <div class="wrap page-body">
      <div class="threads-filter">
        <input id="threads-search" type="search" placeholder="Search threads, tags, authors..." autocomplete="off" aria-label="Search threads">
        <select id="threads-category" aria-label="Filter by category">
          <option value="">All categories</option>
          ${categories.map((category) => `<option value="${esc(category.id)}">${esc(category.name)}</option>`).join("")}
        </select>
      </div>
      <div class="table-box">
        <div class="table-title"><h2>Threads</h2><span class="table-count" id="threads-count">${threads.length} shown</span></div>
        <div class="thread-cols"><span>Topic</span><span>Author</span><span>Replies</span><span>Last post</span></div>
        <ul class="thread-list" id="threads-list"></ul>
      </div>
    </div>`;
    const search = document.getElementById("threads-search");
    const filter = document.getElementById("threads-category");
    const list = document.getElementById("threads-list");
    const count = document.getElementById("threads-count");
    const paint = () => {
      const query = search.value.trim().toLowerCase();
      const category = filter.value;
      const filtered = pinnedFirst(threads).filter((thread) => {
        if (category && thread.category !== category) return false;
        if (!query) return true;
        return [thread.title, thread.author, thread.excerpt, thread.category, (thread.tags || []).join(" ")].join(" ").toLowerCase().includes(query);
      });
      list.innerHTML = filtered.map(threadRow).join("") || '<li class="thread-item"><span class="panel-note">Nothing matches that.</span></li>';
      count.textContent = `${filtered.length} of ${threads.length}`;
    };
    search.addEventListener("input", paint);
    filter.addEventListener("change", paint);
    paint();
  }

  /* -------------------------------------------------------------- categories */
  function renderCategories() {
    const { categories } = state.data;
    view.innerHTML = `<div class="wrap page-head">
      <p class="kicker">The index</p>
      <h1>Categories</h1>
      <p class="lede">Pick a room. Each tile is one section; the threads are one click away.</p>
    </div>
    <div class="wrap page-body">
      <div class="cat-grid">${categories.slice().sort((a, b) => (a.order || 0) - (b.order || 0)).map(categoryTile).join("")}</div>
      <p class="back-link"><a href="#/">← Back to the forum</a></p>
    </div>`;
  }

  function renderCategory(id) {
    const category = state.data.categories.find((item) => item.id === id);
    if (!category) {
      view.innerHTML = `<div class="wrap page-body"><div class="notice"><h1>Category not found</h1><p><a href="#/categories">All categories</a></p></div></div>`;
      return;
    }
    const items = pinnedFirst(state.data.threads.filter((thread) => thread.category === id));
    view.innerHTML = `<div class="wrap page-head">
      <p class="kicker"><a href="#/categories">Categories</a> <span aria-hidden="true">/</span> section</p>
      <div class="cat-view-head">
        <span class="cat-icon">${catIcon(id)}</span>
        <h1>${esc(category.name)}</h1>
      </div>
      <p class="lede">${esc(category.desc)}</p>
    </div>
    <div class="wrap page-body">
      <div class="table-box">
        <div class="table-title"><h2>Threads in this section</h2><span class="table-count">${items.length} threads</span></div>
        <div class="thread-cols"><span>Topic</span><span>Author</span><span>Replies</span><span>Last post</span></div>
        <ul class="thread-list">${items.map(threadRow).join("") || '<li class="thread-item"><span class="panel-note">No threads in this section yet.</span></li>'}</ul>
      </div>
      <p class="back-link"><a href="#/categories">← All categories</a></p>
    </div>`;
  }

  /* ------------------------------------------------------------------ thread */
  function renderThread(id) {
    const thread = state.data.threads.find((item) => item.id === id);
    if (!thread) {
      view.innerHTML = `<div class="wrap page-body"><div class="panel"><div class="panel-body"><h1>Thread not found</h1><p class="panel-note"><a href="#/">Back to the forum</a>.</p></div></div></div>`;
      return;
    }
    document.title = `${thread.title} - ${state.data.settings.boardName || "75ocial"}`;
    const category = cat(thread.category);
    const related = state.data.threads.filter((item) => item.category === thread.category && item.id !== thread.id).slice(0, 3);
    const tags = (thread.tags || []).map((tag) => `<span class="tag">${esc(tag)}</span>`).join("");
    const badges = `${thread.vip ? '<span class="badge badge-vip">VIP</span>' : '<span class="badge badge-free">Public</span>'} ${thread.locked ? '<span class="badge badge-locked">Locked</span>' : ""}`;
    view.innerHTML = `<div class="wrap thread-wrap">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Forum</a> <span class="sep">/</span> <a href="#/categories">${esc(category.name)}</a> <span class="sep">/</span> <span>${esc(thread.id)}</span></nav>
      <article class="postbit">
        <div class="postbit-user">
          ${avatarMarkup(thread.author, "avatar")}
          <span class="user-name">${esc(thread.author)}</span>
          <span class="user-rank">${esc(staffRole(thread.author) || "Member")}</span>
          <dl><div><dt>Posts</dt><dd>${state.data.threads.filter((item) => item.author === thread.author).length}</dd></div><div><dt>Joined</dt><dd>2026</dd></div></dl>
        </div>
        <div class="postbit-body">
          <div class="postbit-head">
            <h1>${thread.prefix ? `<span class="prefix ${prefixClass(thread.prefix)}">${esc(thread.prefix)}</span>` : ""}${esc(thread.title)}</h1>
            <time datetime="${esc(thread.date)}">${esc(date(thread.date))}</time>
          </div>
          <div class="postbit-tags">${badges} ${tags}</div>
          ${thread.vip ? `<div class="post-body"><div class="gate"><h2>This thread is in the VIP archive.</h2>
            <p>Paid threads are not hidden with JavaScript on this page - that would be theatre. They live in a private GitHub repository, and access is granted after payment.</p>
            <a class="btn btn-gold" href="#/shop">See the shop</a></div></div>`
          : `<div class="post-body">${md(thread.body || thread.excerpt)}</div>`}
          <div class="postbit-foot">
            <span class="locked-note">&#9679; ${thread.locked ? "Locked: staff posts only" : "No replies"}</span>
            <a class="btn btn-sm btn-ghost" href="mailto:${esc(state.data.settings.email || "")}?subject=${encodeURIComponent("[75ocial] " + thread.title)}">Write to staff</a>
          </div>
        </div>
      </article>
      ${related.length ? `<aside class="related table-box"><div class="table-title"><h2>More in ${esc(category.name)}</h2></div><ul class="thread-list">${related.map(threadRow).join("")}</ul></aside>` : ""}
    </div>`;
  }

  /* -------------------------------------------------------------------- blog */
  function renderBlog() {
    const { blog } = state.data;
    const perPage = 10;
    const pages = Math.max(1, Math.ceil(blog.length / perPage));
    const page = Math.min(Math.max(1, state.blogPage || 1), pages);
    const items = blog.slice((page - 1) * perPage, page * perPage);
    const numbers = Array.from({ length: pages }, (_, index) => index + 1)
      .map((number) => `<button class="page-btn ${number === page ? "is-active" : ""}" type="button" data-page="${number}" ${number === page ? 'aria-current="page"' : ""}>${number}</button>`).join("");
    view.innerHTML = `<div class="wrap page-head">
      <p class="kicker">Writing</p>
      <h1>The blog</h1>
      <p class="lede">Longer notes on the board, the shop and the tradecraft behind both. Ten posts a page.</p>
    </div>
    <div class="wrap page-body">
      <div class="blog-rook" aria-hidden="true">
        <span class="rook-ring"></span>
        <span class="rook-ring rook-ring-2"></span>
        ${pixelBoy()}
      </div>
      <p class="blog-rook-note">Rook reads every post twice.</p>
      <div class="blog-list">${items.map((post) => `<article class="blog-post" id="b-${esc(post.id)}">
        ${post.image ? `<figure class="blog-figure"><img src="${esc(post.image)}" alt="" loading="lazy" decoding="async"></figure>` : ""}
        <div class="blog-copy">
          <h2><a href="#/blog/${encodeURIComponent(post.id)}">${esc(post.title)}</a></h2>
          <p class="blog-meta">${esc(date(post.date))} &middot; ${esc(post.author)}${staffBadge(post.author)}</p>
          <div class="blog-body">${md(post.body)}</div>
        </div>
      </article>`).join("") || '<p class="panel-note">Nothing published yet.</p>'}</div>
      ${pages > 1 ? `<nav class="blog-pagination" aria-label="Blog pages">
        <button class="page-btn" type="button" data-page="${page - 1}" ${page === 1 ? "disabled" : ""} aria-label="Previous page">&larr;</button>
        ${numbers}
        <button class="page-btn" type="button" data-page="${page + 1}" ${page === pages ? "disabled" : ""} aria-label="Next page">&rarr;</button>
      </nav>` : ""}
    </div>`;
    view.querySelectorAll("[data-page]").forEach((button) => {
      button.addEventListener("click", () => {
        state.blogPage = Number(button.dataset.page);
        renderBlog();
        window.scrollTo({ top: 0 });
      });
    });
  }

  /* ------------------------------------------------------------------ members */
  function renderMembers() {
    const settings = state.data.settings;
    const people = [{ login: settings.ownerLogin, role: "Owner" }, ...(settings.admins || []).map((login) => ({ login, role: "Staff" }))];
    view.innerHTML = `<div class="wrap page-head">
      <p class="kicker">The people</p>
      <h1>Members</h1>
      <p class="lede">Everyone who runs the board. Reading needs no account; writing happens on GitHub, where the identity already lives.</p>
    </div>
    <div class="wrap page-body">
      <div class="card-city"><div class="card-grid">${people.map((person) => `<article class="card staff-card">
        <div class="staff-head">
          ${staffAvatar(person.login) ? `<img class="staff-avatar" src="${esc(staffAvatar(person.login))}" alt="" loading="lazy" decoding="async">` : `<span class="staff-avatar" aria-hidden="true">${esc(initials(person.login))}</span>`}
          <div><h2>${esc(person.login)}</h2><span class="badge badge-staff">${esc(person.role)}</span></div>
        </div>
        <p>${person.role === "Owner" ? "Runs the board, the shop and the admin panel." : "Writes threads, blog posts, shop items and categories."}</p>
        <div class="card-actions"><a class="btn btn-sm btn-ghost" href="#/profile/${encodeURIComponent(person.login)}">View profile</a><a class="btn btn-sm btn-ghost" href="https://github.com/${esc(person.login)}" target="_blank" rel="noopener">GitHub <span aria-hidden="true">&#8599;</span></a></div>
      </article>`).join("")}</div><span class="city-mei" aria-hidden="true">${pixelGirl()}</span></div>

      <h2 class="pane-title">The mascots</h2>
      <div class="mascot-row">
        <div class="mascot">${pixelBoy()}<div class="mascot-id"><b>Rook</b><span>board operator</span></div></div>
        <div class="mascot">${pixelGirl()}<div class="mascot-id"><b>Mei</b><span>rook's better half</span></div></div>
      </div>

      <div class="privacy-note">
        <h2>Why there is no live "users online" counter</h2>
        <p>A login counter needs somewhere to write who logged in - a server or a tracker - and this site has neither. Asking visitors to paste GitHub tokens so we could count them would be a phishing pattern, so it is not built. GitHub is the only place activity is recorded: <a href="https://github.com/75ocial/75ocial.github.io/issues">issues</a> and <a href="https://github.com/75ocial/75ocial.github.io/discussions">discussions</a> show exactly who took part, with their own avatars. Repository traffic (owner only) shows visitor counts in GitHub Insights.</p>
      </div>

      <div class="privacy-note">
        <h2>Chat, without a chat backend</h2>
        <p>GitHub Discussions is the lounge: it has threads, mentions, notifications and mobile apps, and needs no token on this site. <a href="https://github.com/75ocial/75ocial.github.io/discussions" target="_blank" rel="noopener">Open the discussions <span aria-hidden="true">&#8599;</span></a>.</p>
      </div>
    </div>`;
  }

  function renderPages() {
    const pages = state.data.pages || [];
    view.innerHTML = `<div class="wrap page-head">
      <p class="kicker">Library</p>
      <h1>VIP area</h1>
      <p class="lede">The staff library: guides, notes and the paid archive.</p>
    </div>
    <div class="wrap page-body"><div class="blog-list page-library">${pages.map((item) => `<article class="blog-post">
      <div class="blog-copy">
        <h2><a href="#/page/${encodeURIComponent(item.id)}">${esc(item.title)}</a></h2>
        <p class="blog-meta">${esc(item.id)}</p>
        <div class="blog-body">${md(item.body || "")}</div>
      </div>
    </article>`).join("") || '<p class="panel-note">No pages yet. Staff add them in the admin panel.</p>'}</div></div>`;
  }

  function renderApkList(id) {
    const item = (state.data.pages || []).find((entry) => entry.id === id) || { title: "APK Modifier", body: "" };
    const apks = state.data.apks || [];
    const categories = [...new Set(apks.map((apk) => apk.category).filter(Boolean))];
    const filter = state.apkCategory || "";
    const filtered = filter ? apks.filter((apk) => apk.category === filter) : apks;
    const perPage = 20;
    const pages = Math.max(1, Math.ceil(filtered.length / perPage));
    const page = Math.min(Math.max(1, state.apkPage || 1), pages);
    const shown = filtered.slice((page - 1) * perPage, page * perPage);
    view.innerHTML = `<div class="wrap page-head">
      <p class="kicker">VIP area <span class="sep">/</span> APK</p>
      <h1>${esc(item.title)}</h1>
      <p class="lede">${esc(String(item.body || "").split("\n")[0])}</p>
    </div>
    <div class="wrap page-body">
      <div class="threads-filter">${["", ...categories].map((cat) => `<button class="page-btn ${filter === cat ? "is-active" : ""}" type="button" data-apk-cat="${esc(cat)}">${cat ? esc(cat) : "All"}</button>`).join("")}</div>
      <div class="apk-grid">${shown.map((apk) => `<article class="apk-card">
        ${apk.image ? `<img src="${esc(apk.image)}" alt="" loading="lazy" decoding="async">` : `<span class="apk-mono" aria-hidden="true">${esc(String(apk.name || "APK").slice(0, 3).toUpperCase())}</span>`}
        <h2>${esc(apk.name)}</h2>
        <p class="thread-meta">${esc(apk.category || "")}${apk.version ? " &middot; v" + esc(apk.version) : ""}</p>
        <p>${esc(apk.desc || "")}</p>
        ${apk.url ? `<a class="btn btn-sm btn-ghost" href="${esc(apk.url)}" target="_blank" rel="noopener">Open <span aria-hidden="true">&#8599;</span></a>` : ""}
      </article>`).join("") || '<p class="panel-note">Nothing here yet.</p>'}</div>
      ${pages > 1 ? `<nav class="blog-pagination" aria-label="APK pages">${Array.from({ length: pages }, (_, i) => `<button class="page-btn ${i + 1 === page ? "is-active" : ""}" type="button" data-apk-page="${i + 1}">${i + 1}</button>`).join("")}</nav>` : ""}
      <p class="back-link"><a href="#/pages">&larr; All pages</a></p>
    </div>`;
    view.querySelectorAll("[data-apk-cat]").forEach((button) => button.addEventListener("click", () => { state.apkCategory = button.dataset.apkCat; state.apkPage = 1; renderApkList(id); }));
    view.querySelectorAll("[data-apk-page]").forEach((button) => button.addEventListener("click", () => { state.apkPage = Number(button.dataset.apkPage); renderApkList(id); }));
  }
  function renderPage(id) {
    const apks = state.data.apks || [];
    if (id === "apk-modifier" && apks.length) return renderApkList(id);
    const item = (state.data.pages || []).find((entry) => entry.id === id);
    if (!item) {
      view.innerHTML = `<div class="wrap page-body"><div class="panel"><div class="panel-body"><h1>Page not found</h1><p class="panel-note"><a href="#/pages">All pages</a></p></div></div></div>`;
      return;
    }
    view.innerHTML = `<div class="wrap thread-wrap">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Forum</a> <span class="sep">/</span> <a href="#/pages">VIP area</a> <span class="sep">/</span> <span>${esc(item.id)}</span></nav>
      <article class="blog-full">
        <h1>${esc(item.title)}</h1>
        <div class="blog-body blog-body-full">${md(item.body || "")}</div>
        <p class="back-link"><a href="#/pages">&larr; All pages</a></p>
      </article>
    </div>`;
  }
  /* ------------------------------------------------------------------ profile */
  function renderProfile(login) {
    const name = String(login || "");
    const role = staffRole(name);
    const profile = staffProfile(name);
    const threads = state.data.threads.filter((thread) => String(thread.author).toLowerCase() === name.toLowerCase());
    const posts = state.data.blog.filter((post) => String(post.author).toLowerCase() === name.toLowerCase());
    const badges = achievements(name);
    view.innerHTML = `<div class="wrap thread-wrap">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Forum</a> <span class="sep">/</span> <a href="#/members">Members</a> <span class="sep">/</span> <span>@${esc(name)}</span></nav>
      <section class="profile-card">
        <div class="profile-head">
          ${staffAvatar(name) ? `<img class="staff-avatar profile-avatar" src="${esc(staffAvatar(name))}" alt="">` : `<span class="staff-avatar profile-avatar" aria-hidden="true">${esc(initials(name))}</span>`}
          <div>
            <h1>${esc(name)}</h1>
            <p class="profile-role">${role ? `<span class="badge badge-staff">${esc(role)}</span>` : ""} <span class="badge">GitHub</span></p>
            <p class="profile-bio">${esc(profile.bio || "No bio fetched yet.")}</p>
          </div>
        </div>
        <dl class="profile-stats">
          <div><dt>Public repos</dt><dd>${profile.public_repos ?? "-"}</dd></div>
          <div><dt>Followers</dt><dd>${profile.followers ?? "-"}</dd></div>
          <div><dt>Threads</dt><dd>${threads.length}</dd></div>
          <div><dt>Blog posts</dt><dd>${posts.length}</dd></div>
        </dl>
      </section>
      <h2 class="pane-title">Achievements</h2>
      <div class="achievement-grid">${badges.map((badge) => `<div class="achievement"><b>${esc(badge.name)}</b><span>${esc(badge.note)}</span></div>`).join("") || '<p class="panel-note">No achievements yet. The owner can sync the GitHub profile from the admin panel.</p>'}</div>
      <h2 class="pane-title">Threads</h2>
      <ul class="thread-list">${threads.map(threadRow).join("") || '<li class="thread-item"><span class="panel-note">No threads.</span></li>'}</ul>
      <h2 class="pane-title">Blog</h2>
      <ul class="mini-list">${posts.map((post) => `<li><a href="#/blog">${esc(post.title)}</a><span>${esc(date(post.date))}</span></li>`).join("") || '<li class="panel-note">No posts.</li>'}</ul>
    </div>`;
  }

  function renderPost(id) {
    const post = state.data.blog.find((item) => item.id === id);
    if (!post) {
      view.innerHTML = `<div class="wrap page-body"><div class="panel"><div class="panel-body"><h1>Post not found</h1><p class="panel-note"><a href="#/blog">Back to the blog</a></p></div></div></div>`;
      return;
    }
    view.innerHTML = `<div class="wrap thread-wrap">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Forum</a> <span class="sep">/</span> <a href="#/blog">Blog</a> <span class="sep">/</span> <span>${esc(post.id)}</span></nav>
      <article class="blog-full">
        ${post.image ? `<figure class="blog-figure blog-full-figure"><img src="${esc(post.image)}" alt="" loading="lazy" decoding="async"></figure>` : ""}
        <h1>${esc(post.title)}</h1>
        <p class="blog-meta">${esc(date(post.date))} &middot; ${esc(post.author)}${staffBadge(post.author)}</p>
        <div class="blog-body blog-body-full">${md(post.body)}</div>
        <p class="back-link"><a href="#/blog">&larr; All posts</a></p>
      </article>
    </div>`;
  }
    function payMethods() {
    const settings = state.data.settings || {};
    const methods = [];
    const btc = String(settings.bitcoinAddress || "").trim();
    const upi = String(settings.upiId || "").trim();
    if (btc) methods.push({ id: "btc", label: "Bitcoin", value: btc });
    if (upi) methods.push({ id: "upi", label: "UPI", value: upi });
    return methods;
  }

  function payIcon(id) {
    if (id === "btc") {
      return `<svg class="pay-icon" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#f7931a"/><text x="10" y="14.2" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="700" fill="#fff">B</text><rect x="8.6" y="4.2" width="1.3" height="1.8" fill="#fff"/><rect x="11" y="4.2" width="1.3" height="1.8" fill="#fff"/><rect x="8.6" y="14" width="1.3" height="1.8" fill="#fff"/><rect x="11" y="14" width="1.3" height="1.8" fill="#fff"/></svg>`;
    }
    return `<svg class="pay-icon" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><rect x="1" y="2.5" width="18" height="15" rx="2" fill="#fff"/><path d="M5.5 5.5l4 4.5-4 4.5h2.6l4-4.5-4-4.5z" fill="#e76f26"/><path d="M10 5.5l4 4.5-4 4.5h2.6l4-4.5-4-4.5z" fill="#2b8a3e"/></svg>`;
  }
  function money(usd) {
    const rate = Number(state.data.settings.inrPerUsd) || 0;
    const inr = rate > 0 ? Math.round((Number(usd) || 0) * rate) : 0;
    return `$${esc(usd)}${inr ? ` <small>&middot; &#8377;${inr.toLocaleString("en-IN")}</small>` : ""}`;
  }
/* -------------------------------------------------------------------- shop */
  function renderShop() {
    const { shop, settings } = state.data;
    const methods = payMethods();
    const accepted = methods.map((item) => item.label).join(" + ");
    view.innerHTML = `<div class="wrap">
      <h1 class="sr">75ocial shop</h1>
      <div class="shop-gate">
        <div class="gate-roof" aria-hidden="true"></div>
        <div class="gate-plaque" aria-hidden="true">75</div>
        <div class="gate-frame">
          <span class="gate-post" aria-hidden="true"></span>
          <div class="gate-center">
            <div class="blog-rook gate-rook" id="gate-rook" data-mood="sad" aria-hidden="true">
              <span class="rook-ring"></span><span class="rook-ring rook-ring-2"></span>
              ${pixelBoy()}
              <svg class="rook-bag" viewBox="0 0 20 18" width="26" height="24" aria-hidden="true">
                <rect x="2" y="6" width="16" height="11" fill="#8a6a1c" stroke="#241c17"/>
                <rect x="2" y="6" width="16" height="3" fill="#c9a227"/>
                <path d="M7 6V4a3 3 0 0 1 6 0v2" fill="none" stroke="#c9a227" stroke-width="1.6"/>
                <rect x="9" y="10" width="2" height="4" fill="#e6c765"/>
              </svg>
            </div>
            <p class="gate-title">75ocial <span>shop</span></p>
            <p class="gate-sub">${accepted ? accepted + " accepted" : "Checkout soon"} &middot; no cart &middot; no account</p>
          </div>
          <span class="gate-post" aria-hidden="true"></span>
        </div>
      </div>
    </div>
    <div class="wrap page-body">
      <div class="panel shop-status"><div class="panel-body">
        <p class="panel-note flush">${methods.length ? methods.map((item) => `${payIcon(item.id)}<span class="badge badge-free">${item.label} accepted</span> <code>${esc(item.value)}</code>`).join(" &middot; ") : '<span class="badge badge-vip">Checkout soon</span> The owner has not added a payment method yet. Free items still work.'}</p>
      </div></div>
      <div class="shop-tools">
        <input id="shop-search" type="search" placeholder="Search the shop..." aria-label="Search the shop">
        <select id="shop-group" aria-label="Filter by type"><option value="">All types</option></select>
      </div>
      <div class="shop-grid">${shop.map((product) => `<article class="product${product.featured ? " is-featured" : ""}" id="p-${esc(product.id)}">
        <div class="product-banner" aria-hidden="true">${product.image ? `<img src="${esc(product.image)}" alt="" loading="lazy" decoding="async">` : `<span>${esc(String(product.kind || "item").slice(0, 1).toUpperCase())}</span>`}</div>
        <div class="product-head"><h2>${esc(product.name)}</h2><span class="product-kind">${esc(product.kind)}</span></div>
        <div class="product-body">
          <p class="product-desc">${esc(product.desc)}</p>
          <ul class="product-list">${(product.includes || []).map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
          <div class="product-foot">
            <span class="price">${product.price > 0 ? money(product.price) + (product.period ? ` <small>/ ${esc(product.period)}</small>` : "") : "Free"}</span>
            ${product.status === "soon"
              ? '<span class="btn btn-sm" aria-disabled="true">Soon</span>'
              : product.price > 0
                ? `<button class="btn btn-sm btn-gold" type="button" data-buy="${esc(product.id)}">Buy</button>`
                : `<a class="btn btn-sm btn-red" href="${esc(product.download || "#")}" target="_blank" rel="noopener">Get it</a>`}
          </div>
        </div>
      </article>`).join("")}</div>
    </div>`;

    view.querySelectorAll("[data-buy]").forEach((button) => {
      button.addEventListener("click", () => openPay(button.dataset.buy));
    });
    const shopSearch = document.getElementById("shop-search");
    const shopGroup = document.getElementById("shop-group");
    if (shopSearch && shopGroup) {
      const kinds = [...new Set([...view.querySelectorAll(".product-kind")].map((node) => node.textContent.trim()))];
      shopGroup.insertAdjacentHTML("beforeend", kinds.map((kind) => `<option value="${esc(kind)}">${esc(kind)}</option>`).join(""));
      const paint = () => {
        const query = shopSearch.value.trim().toLowerCase();
        const kind = shopGroup.value;
        view.querySelectorAll(".product").forEach((card) => {
          const matchesKind = !kind || card.querySelector(".product-kind")?.textContent.trim() === kind;
          const matchesQuery = !query || card.textContent.toLowerCase().includes(query);
          card.hidden = !(matchesKind && matchesQuery);
        });
      };
      shopSearch.addEventListener("input", paint);
      shopGroup.addEventListener("change", paint);
    }
    const rook = document.getElementById("gate-rook");
    if (rook) {
      view.querySelectorAll(".product").forEach((card) => {
        const happy = () => rook.setAttribute("data-mood", "happy");
        const sad = () => rook.setAttribute("data-mood", "sad");
        card.addEventListener("mouseenter", happy);
        card.addEventListener("mouseleave", sad);
        card.addEventListener("focusin", happy);
        card.addEventListener("focusout", sad);
      });
    }
  }

  function openPay(id) {
    const product = state.data.shop.find((item) => item.id === id);
    const dialog = document.getElementById("pay-dialog");
    const body = document.getElementById("pay-body");
    if (!product || !dialog || !body) return;
    const settings = state.data.settings;
    const methods = payMethods();
    const rate = Number(settings.inrPerUsd) || 0;
    const inr = rate > 0 ? Math.round((Number(product.price) || 0) * rate) : 0;
    const mail = (subject) => `mailto:${esc(settings.email)}?subject=${encodeURIComponent(subject)}`;

    const paint = (active) => {
      const method = methods.find((item) => item.id === active) || methods[0];
      const total = `$${esc(product.price)}${inr ? ` / &#8377;${inr.toLocaleString("en-IN")}` : ""}${product.period ? ` / ${esc(product.period)}` : ""}`;
      let pane = "";
      if (!methods.length) {
        pane = `<p class="pay-warn mt-10">No payment method is configured yet, so this cannot be bought. Sign in to the admin panel and add a Bitcoin address or a UPI ID under Settings. Do not send money anywhere else.</p>
          <div class="hero-actions mt-12"><a class="btn btn-sm btn-ghost" href="${mail("[75ocial] I want: " + product.name)}">Ask staff</a></div>`;
      } else if (method.id === "btc") {
        const uri = `bitcoin:${method.value}?label=${encodeURIComponent(settings.boardName || "75ocial")}`;
        pane = `<p class="pay-note mt-10">Send $${esc(product.price)}${inr ? ` (about &#8377;${inr.toLocaleString("en-IN")})` : ""} in BTC, then email the transaction id. Network: ${esc(settings.bitcoinNetwork || "Bitcoin")}.</p>
          <div class="addr"><input type="text" readonly value="${esc(method.value)}" aria-label="Bitcoin address"><button class="btn btn-sm" type="button" data-copy="${esc(method.value)}">Copy</button></div>
          <p class="pay-note">Verify the address character by character before sending. There is no refund once a transaction is broadcast.</p>
          <div class="hero-actions mt-12">
            <a class="btn btn-sm btn-gold" href="${esc(uri)}">Open wallet</a>
            <a class="btn btn-sm btn-ghost" href="${mail("[75ocial] payment: " + product.name)}">Email the txid</a>
          </div>`;
      } else {
        const payee = String(settings.upiName || settings.boardName || "75ocial").trim();
        const uri = `upi://pay?pa=${encodeURIComponent(method.value)}&pn=${encodeURIComponent(payee)}${inr ? `&am=${inr}&cu=INR` : ""}`;
        pane = `<p class="pay-note mt-10">Pay ${inr ? `&#8377;${inr.toLocaleString("en-IN")}` : "the INR amount confirmed by staff"} with any UPI app, then email the transaction reference.</p>
          <div class="addr"><input type="text" readonly value="${esc(method.value)}" aria-label="UPI ID"><button class="btn btn-sm" type="button" data-copy="${esc(method.value)}">Copy</button></div>
          <p class="pay-note">UPI is for Indian bank accounts. Check the payee name <b>${esc(payee)}</b> in your app before confirming.</p>
          <div class="hero-actions mt-12">
            <a class="btn btn-sm btn-gold" href="${esc(uri)}">Open UPI app</a>
            <a class="btn btn-sm btn-ghost" href="${mail("[75ocial] UPI payment: " + product.name)}">Email the reference</a>
          </div>`;
      }
      body.innerHTML = `<div class="pay-item"><b>${esc(product.name)}</b><span class="pay-total">${total}</span></div>
        ${methods.length > 1 ? `<div class="pay-methods">${methods.map((item) => `<button class="${item.id === (method && method.id) ? "is-active" : ""}" type="button" data-pay-method="${item.id}">${payIcon(item.id)}${item.label}</button>`).join("")}</div>` : ""}
        ${pane}`;
      body.querySelectorAll("[data-pay-method]").forEach((button) => button.addEventListener("click", () => paint(button.dataset.payMethod)));
      body.querySelectorAll("[data-copy]").forEach((button) => button.addEventListener("click", async () => {
        const value = button.dataset.copy;
        try {
          await navigator.clipboard.writeText(value);
        } catch {
          const input = button.closest(".addr")?.querySelector("input");
          if (input) { input.select(); document.execCommand("copy"); }
        }
        button.textContent = "Copied";
      }));
    };

    paint(methods[0] ? methods[0].id : "");
    dialog.showModal();
  }
  document.addEventListener("click", (event) => {
    const close = event.target.closest("[data-close-pay]");
    if (close) {
      const dialog = document.getElementById("pay-dialog");
      if (dialog) dialog.close();
    }
  });
})();
