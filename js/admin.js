/* 75ocial admin - staff only.
   Signs in with a GitHub token, verifies the owner, edits data/board.json and
   commits it through the GitHub API. The token lives in sessionStorage for this
   tab only; it is never written to the repo, a cookie or disk. */
(() => {
  "use strict";

  const API = "https://api.github.com";
  const REPO = "75ocial/75ocial.github.io";
  const BRANCH = "main";
  const FILE = "data/board.json";
  const USER_KEY = "75ocial-admin-user";
  const LEGACY_TOKEN_KEY = "75ocial-admin-token";
  const SOURCE = "https://github.com/75ocial/75ocial.github.io/blob/main/js/admin.js";
  const app = document.getElementById("admin-app");
  const state = { token: null, user: null, isOwner: false, isStaff: false, data: null, sha: null, tab: "threads", editing: null, saving: false, filter: "" };

  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
  const slug = (value) => String(value || "item").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "item";
  const today = () => new Date().toISOString().slice(0, 10);

  const SCHEMA = {
    threads: {
      label: "Threads", singular: "thread", title: (item) => item.title,
      meta: (item) => `${item.category || "?"} · ${item.date || "?"}`,
      blank: () => ({ id: "", title: "", prefix: "Guide", category: "tutorials", author: "ovulndeveloper", date: today(), tags: [], excerpt: "", body: "", pinned: false, locked: true, vip: false }),
      fields: [
        { k: "title", label: "Title", type: "text", required: true },
        { k: "prefix", label: "Prefix", type: "select", options: ["Notice", "Release", "Tool", "Guide", "Field notes", "OPSEC", "VIP"] },
        { k: "category", label: "Category", type: "category" },
        { k: "author", label: "Author", type: "text" },
        { k: "date", label: "Date", type: "date" },
        { k: "tags", label: "Tags (comma separated)", type: "tags" },
        { k: "excerpt", label: "Excerpt", type: "textarea" },
        { k: "body", label: "Post (markdown-lite)", type: "textarea", tall: true },
        { k: "pinned", label: "Pinned", type: "check" },
        { k: "locked", label: "Locked", type: "check" },
        { k: "vip", label: "VIP / paid", type: "check" },
      ],
    },
    blog: {
      label: "Blog", singular: "post", title: (item) => item.title,
      meta: (item) => `${item.date || "?"} · ${item.author || "?"}`,
      blank: () => ({ id: "", title: "", date: today(), author: "ovulndeveloper", excerpt: "", body: "" }),
      fields: [
        { k: "title", label: "Title", type: "text", required: true },
        { k: "date", label: "Date", type: "date" },
        { k: "author", label: "Author", type: "text" },
        { k: "image", label: "Cover image", type: "image" },
        { k: "excerpt", label: "Excerpt", type: "textarea" },
        { k: "body", label: "Post (markdown-lite)", type: "textarea", tall: true },
      ],
    },
    shop: {
      label: "Shop", singular: "item", title: (item) => item.name,
      meta: (item) => `$${item.price || 0} · ${item.status || "available"}`,
      blank: () => ({ id: "", name: "", kind: "Tool", price: 0, currency: "USD", period: "", status: "available", featured: false, desc: "", includes: [], download: "" }),
      fields: [
        { k: "name", label: "Name", type: "text", required: true },
        { k: "kind", label: "Kind", type: "text" },
        { k: "image", label: "Product image", type: "image" },
        { k: "price", label: "Price (USD, 0 = free)", type: "number" },
        { k: "period", label: "Period (month, year, blank)", type: "text" },
        { k: "status", label: "Status", type: "select", options: ["available", "soon", "free"] },
        { k: "featured", label: "Featured", type: "check" },
        { k: "desc", label: "Description", type: "textarea" },
        { k: "includes", label: "Includes (one per line)", type: "lines" },
        { k: "download", label: "Download URL (free items)", type: "text" },
      ],
    },
    categories: {
      label: "Categories", singular: "category", title: (item) => item.name,
      meta: (item) => `${item.access || "public"} · order ${item.order || 0}`,
      blank: () => ({ id: "", name: "", desc: "", access: "public", order: 99 }),
      fields: [
        { k: "name", label: "Name", type: "text", required: true },
        { k: "id", label: "Slug (lowercase)", type: "text" },
        { k: "desc", label: "Description", type: "textarea" },
        { k: "access", label: "Access", type: "select", options: ["public", "paid"] },
        { k: "order", label: "Order", type: "number" },
      ],
    },
    apks: {
      label: "APKs", singular: "APK",
      title: (item) => item.name,
      meta: (item) => `${item.category || "?"} · ${item.version || ""}`,
      blank: () => ({ id: "", name: "", category: "Tools", version: "", url: "", image: "", desc: "" }),
      fields: [
        { k: "name", label: "Name", type: "text", required: true },
        { k: "category", label: "Category", type: "text" },
        { k: "version", label: "Version", type: "text" },
        { k: "url", label: "Download link", type: "text" },
        { k: "image", label: "Icon image", type: "image" },
        { k: "desc", label: "Description", type: "textarea" },
      ],
    },    pages: {
      label: "Pages", singular: "page",
      title: (item) => item.title,
      meta: (item) => item.id,
      blank: () => ({ id: "", title: "", body: "" }),
      fields: [
        { k: "title", label: "Title", type: "text", required: true },
        { k: "id", label: "Slug (lowercase)", type: "text" },
        { k: "body", label: "Body (markdown-lite)", type: "textarea", tall: true },
      ],
    },    settings: {
      label: "Settings", singular: "settings", title: () => "Board settings",
      meta: () => REPO,
      blank: () => state.data.settings,
      fields: [
        { k: "boardName", label: "Board name", type: "text" },
        { k: "bannerStyle", label: "Banner style", type: "select", options: ["crimson", "jade", "gold", "mono"] },
        { k: "tagline", label: "Tagline", type: "text" },
        { k: "ownerLogin", label: "Owner GitHub login", type: "text" },
        { k: "email", label: "Contact email", type: "text" },
        { k: "bitcoinAddress", label: "Bitcoin address", type: "text" },
        { k: "bitcoinNetwork", label: "Bitcoin network", type: "text" },
        { k: "upiId", label: "UPI ID (VPA)", type: "text" },
        { k: "upiName", label: "UPI payee name", type: "text" },
        { k: "inrPerUsd", label: "INR per USD rate", type: "text" },
        { k: "rules", label: "House rules (one per line)", type: "lines" },
      ],
    },
  };

  /* ------------------------------------------------------------------- api */
  async function gh(path, options = {}) {
    const response = await fetch(API + path, {
      ...options,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: "Bearer " + state.token,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
      },
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      const thrown = new Error(error.message || "HTTP " + response.status);
      thrown.status = response.status;
      throw thrown;
    }
    return response.json();
  }

  const fromB64 = (value) => new TextDecoder().decode(Uint8Array.from(atob(value.replace(/\s/g, "")), (c) => c.charCodeAt(0)));
  const toB64 = (value) => {
    const bytes = new TextEncoder().encode(value);
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
  };

  /* ----------------------------------------------------------------- login */
  function renderLogin(message = "") {
    const lastUser = (() => { try { return sessionStorage.getItem(USER_KEY) || ""; } catch { return ""; } })();
    app.innerHTML = `<div class="admin-login">
      <div class="panel-head">Staff access</div>
      <div class="panel-body">
        <div class="gate-mascots" aria-hidden="true">${window.mascotBoy ? window.mascotBoy() : ""}${window.mascotGirl ? window.mascotGirl() : ""}</div>
        <h1>Staff gate</h1>
        <p>${lastUser ? `Last session: <b>@${esc(lastUser)}</b>. The key was discarded.` : "Staff only."} There is no password account and no member database.</p>
        <div class="login-talk" aria-label="Rook and Mei">
          <p><b>Rook</b> This is not your place. Go back to the board.</p>
          <p class="mei"><b>Mei</b> Staff only. Whatever you type here is never saved.</p>
        </div>
        <div class="field">
          <label for="admin-token">Access key</label>
          <input id="admin-token" type="password" autocomplete="off" spellcheck="false" placeholder="&#8226;&#8226;&#8226;&#8226;&#8226;&#8226;&#8226;&#8226;">
        </div>
        <div class="admin-actions">
          <button class="btn btn-red" id="admin-signin" type="button">Sign in</button>
          <button class="btn btn-ghost" id="admin-paste" type="button">Paste</button>
          <button class="btn btn-ghost" id="admin-reveal" type="button">Show</button>
        </div>
        <p class="status-line ${message ? "err" : ""}" id="admin-message">${esc(message)}</p>
</div>
    </div>`;
    const input = document.getElementById("admin-token");
    input.focus();
    const go = () => {
      const token = input.value.trim();
      if (!token) return;
      state.token = token;
      input.value = "";
      boot();
    };
    document.getElementById("admin-signin").addEventListener("click", go);
    document.getElementById("admin-paste").addEventListener("click", async () => {
      try {
        const text = (await navigator.clipboard.readText()).trim();
        if (!text) { document.getElementById("admin-message").textContent = "The clipboard is empty."; return; }
        input.value = text;
        input.focus();
      } catch {
        document.getElementById("admin-message").textContent = "The browser blocked clipboard access - paste with Ctrl+V instead.";
      }
    });
    document.getElementById("admin-reveal").addEventListener("click", (event) => {
      const shown = input.type === "text";
      input.type = shown ? "password" : "text";
      event.target.textContent = shown ? "Show" : "Hide";
    });
    input.addEventListener("keydown", (event) => { if (event.key === "Enter") go(); });
  }

  async function boot() {
    app.innerHTML = '<div class="admin-login"><div class="panel-body"><p class="panel-note">Checking the token and loading the board...</p></div></div>';
    try {
      const user = await gh("/user");
      const file = await gh(`/repos/${REPO}/contents/${FILE}?ref=${BRANCH}`);
      const data = JSON.parse(fromB64(file.content));
      const owner = String(data.settings?.ownerLogin || "").toLowerCase();
      const admins = (data.settings?.admins || []).map((name) => String(name).toLowerCase());
      state.user = user;
      state.isOwner = Boolean(owner) && user.login.toLowerCase() === owner;
      state.isStaff = state.isOwner || admins.includes(user.login.toLowerCase());
      state.data = data;
      Object.keys(SCHEMA).forEach((key) => { if (key !== "settings" && !Array.isArray(state.data[key])) state.data[key] = []; });
      state.sha = file.sha;
      try { sessionStorage.setItem(USER_KEY, user.login); } catch { /* private mode */ }
      renderPanel();
    } catch (error) {
      state.token = null;
      renderLogin(error.status === 404
        ? "This token cannot see 75ocial/75ocial.github.io. For a fine-grained token: select that repository and give it Contents: Read and write."
        : error.message || "Sign-in failed.");
    }
  }

  /* ----------------------------------------------------------------- panel */
  function renderPanel() {
    app.innerHTML = `<div class="admin-bar">
      <span class="admin-who">${state.data.settings.staffAvatar ? `<img class="admin-avatar" src="${state.data.settings.staffAvatar}" alt="">` : ""}Signed in as <b>@${esc(state.user.login)}</b> &middot; ${state.isOwner ? "owner" : state.isStaff ? "staff" : "read-only"} &middot; ${esc(REPO)} &middot; ${esc(BRANCH)}</span>
      <span class="admin-actions">
        <button class="btn btn-sm btn-ghost" id="admin-rebuild" type="button" title="Ask GitHub Pages to rebuild the site">Rebuild site</button>
        <button class="btn btn-sm btn-ghost" id="admin-reload" type="button" title="Fetch the latest board from GitHub">Reload board</button>
        <button class="btn btn-sm btn-ghost" id="admin-logout" type="button">Sign out</button>
      </span>
    </div>
    ${state.isStaff ? "" : `<div class="trust-box mt-10"><p class="flush">Read-only account. Only <b>@${esc(state.data.settings.ownerLogin)}</b>${(state.data.settings.admins || []).length ? ` and ${state.data.settings.admins.map((name) => `<b>@${esc(name)}</b>`).join(", ")}` : ""} can change the board. Your username is kept for this tab; your token is not.</p></div>`}
    <div class="admin-tabs" role="tablist">${Object.entries(SCHEMA).map(([key, schema]) => `<button class="admin-tab" role="tab" data-tab="${key}" aria-selected="${key === state.tab}" type="button">${esc(schema.label)}</button>`).join("")}</div>
    <div class="admin-grid"><div class="admin-list" id="admin-list"></div><div class="admin-form" id="admin-form"></div></div>
    <p class="status-line" id="admin-status" aria-live="polite"></p>`;
    document.getElementById("admin-logout").addEventListener("click", () => {
      try { sessionStorage.removeItem(USER_KEY); } catch { /* ignore */ }
      state.token = null; state.user = null; state.isOwner = false; state.isStaff = false; state.data = null; state.sha = null;
      renderLogin();
    });
    document.getElementById("admin-reload").addEventListener("click", () => boot());
    document.getElementById("admin-rebuild").addEventListener("click", async (event) => {
      const button = event.target;
      button.disabled = true;
      try {
        await gh(`/repos/${REPO}/pages/builds`, { method: "POST" });
        status("Rebuild requested. The site redeploys in about a minute.");
      } catch (error) {
        status(error.status === 403
          ? 'Rebuild needs the "Pages: Read and write" permission on your token. Edit it at github.com/settings/tokens, or simply save any board edit - a commit also triggers a build.'
          : error.message, true);
      } finally {
        button.disabled = false;
      }
    });
    app.querySelectorAll("[data-tab]").forEach((button) => {
      button.addEventListener("click", () => {
        state.tab = button.dataset.tab;
        state.editing = null;
        app.querySelectorAll("[data-tab]").forEach((node) => node.setAttribute("aria-selected", String(node === button)));
        renderList();
        renderForm();
      });
    });
    renderList();
    renderForm();
  }

  const items = () => state.tab === "settings" ? [state.data.settings] : (state.data[state.tab] || []);

  function renderList() {
    const schema = SCHEMA[state.tab];
    const list = document.getElementById("admin-list");
    if (state.tab === "settings") {
      list.innerHTML = `<div class="admin-row is-active"><button type="button">Board settings</button><span class="row-meta">${esc(REPO)}</span></div>`;
      return;
    }
    const rows = items();
    list.innerHTML = `<div class="admin-row"><button type="button" id="admin-new"><b>+ New ${esc(schema.singular)}</b></button><span class="row-meta">${rows.length}</span></div>
      <div class="admin-filter-row"><input id="admin-filter" type="search" placeholder="Filter ${esc(schema.label.toLowerCase())}..." value="${esc(state.filter)}" autocomplete="off" aria-label="Filter ${esc(schema.label.toLowerCase())}"></div>` +
      rows.map((item) => `<div class="admin-row ${state.editing === item.id ? "is-active" : ""}" data-row data-search="${esc(`${schema.title(item)} ${item.id} ${schema.meta(item)}`.toLowerCase())}">
        <button type="button" data-edit="${esc(item.id)}">${esc(schema.title(item) || "(untitled)")}</button>
        <span class="row-meta">${esc(schema.meta(item))}</span>
      </div>`).join("") + (rows.length ? "" : '<div class="admin-empty">Nothing matches.</div>');
    const filter = document.getElementById("admin-filter");
    const applyFilter = () => {
      const query = filter.value.trim().toLowerCase();
      state.filter = filter.value;
      list.querySelectorAll("[data-row]").forEach((row) => {
        row.hidden = Boolean(query) && !row.dataset.search.includes(query);
      });
    };
    if (filter) {
      filter.addEventListener("input", applyFilter);
      if (state.filter) applyFilter();
    }
    document.getElementById("admin-new").addEventListener("click", () => {
      state.editing = null;
      renderForm(schema.blank());
    });
    list.querySelectorAll("[data-edit]").forEach((button) => {
      button.addEventListener("click", () => {
        const item = items().find((entry) => entry.id === button.dataset.edit);
        state.editing = item.id;
        renderList();
        renderForm(item);
      });
    });
  }

  function fieldHtml(field, item) {
    const value = item[field.k];
    const id = "af-" + field.k;
    if (field.type === "check") {
      return `<div class="field-check"><input id="${id}" type="checkbox" data-key="${field.k}" ${value ? "checked" : ""}><label for="${id}">${esc(field.label)}</label></div>`;
    }
    if (field.type === "select") {
      return `<div class="field"><label for="${id}">${esc(field.label)}</label><select id="${id}" data-key="${field.k}">${field.options.map((option) => `<option ${String(value) === option ? "selected" : ""}>${esc(option)}</option>`).join("")}</select></div>`;
    }
    if (field.type === "category") {
      const options = (state.data.categories || []).map((category) => `<option value="${esc(category.id)}" ${value === category.id ? "selected" : ""}>${esc(category.name)}</option>`).join("");
      return `<div class="field"><label for="${id}">${esc(field.label)}</label><select id="${id}" data-key="${field.k}">${options}</select></div>`;
    }
    if (field.type === "image") {
      return `<div class="field"><label>${esc(field.label)}</label>
        <div class="avatar-setting">
          <span class="avatar-preview avatar-wide" id="preview-${field.k}">${value ? `<img src="${esc(value)}" alt="">` : ""}</span>
          <input type="file" accept="image/*" data-image-target="${field.k}" aria-label="${esc(field.label)}">
        </div>
        <input type="hidden" data-key="${field.k}" value="${esc(value)}">
      </div>`;
    }
    if (field.type === "textarea") {
      return `<div class="field"><label for="${id}">${esc(field.label)}</label><textarea id="${id}" class="${field.tall ? "tall" : ""}" data-key="${field.k}">${esc(value)}</textarea></div>`;
    }
    if (field.type === "tags") {
      return `<div class="field"><label for="${id}">${esc(field.label)}</label><input id="${id}" type="text" data-key="${field.k}" data-array="comma" value="${esc((value || []).join(", "))}"></div>`;
    }
    if (field.type === "lines") {
      return `<div class="field"><label for="${id}">${esc(field.label)}</label><textarea id="${id}" data-key="${field.k}" data-array="lines">${esc((value || []).join("\n"))}</textarea></div>`;
    }
    return `<div class="field"><label for="${id}">${esc(field.label)}</label><input id="${id}" type="${field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}" data-key="${field.k}" value="${esc(value)}"></div>`;
  }

  function shrink(blob, size = 96) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const image = new Image();
        image.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const context = canvas.getContext("2d");
          const side = Math.min(image.width, image.height);
          context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, size, size);
          resolve(canvas.toDataURL("image/webp", 0.82));
        };
        image.onerror = () => reject(new Error("Could not read that avatar."));
        image.src = String(reader.result);
      };
      reader.onerror = () => reject(new Error("Could not read that avatar."));
      reader.readAsDataURL(blob);
    });
  }

  function shrinkImage(blob, maxWidth, maxHeight) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const image = new Image();
        image.onload = () => {
          const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height);
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.width * scale));
          canvas.height = Math.max(1, Math.round(image.height * scale));
          canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/webp", 0.82));
        };
        image.onerror = () => reject(new Error("Could not read that image."));
        image.src = String(reader.result);
      };
      reader.onerror = () => reject(new Error("Could not read that image."));
      reader.readAsDataURL(blob);
    });
  }

  async function setAvatarFromGitHub() {
    const button = document.getElementById("avatar-fetch");
    if (button) { button.disabled = true; button.textContent = "Fetching..."; }
    try {
      const response = await fetch(state.user.avatar_url, { cache: "no-store" });
      if (!response.ok) throw new Error("Avatar request failed: HTTP " + response.status);
      const dataUrl = await shrink(await response.blob());
      state.data.settings.staffAvatar = dataUrl;
      await commit("settings: set the staff icon from the GitHub avatar");
    } catch (error) {
      status(error.message, true);
      if (button) { button.disabled = false; button.textContent = "Use my GitHub avatar"; }
    }
  }

  async function addAdmin() {
    const input = document.getElementById("admin-name");
    const name = (input?.value || "").trim().replace(/^@/, "");
    if (!name) { status("Type a GitHub username first.", true); return; }
    const button = document.getElementById("admin-add");
    if (button) button.disabled = true;
    try {
      const person = await gh(`/users/${encodeURIComponent(name)}`);
      const login = person.login;
      const owner = String(state.data.settings.ownerLogin || "").toLowerCase();
      const admins = state.data.settings.admins || [];
      if (login.toLowerCase() === owner) throw new Error("That is the owner.");
      if (admins.some((entry) => entry.toLowerCase() === login.toLowerCase())) throw new Error(`@${login} is already staff.`);
      state.data.settings.admins = [...admins, login];
      await commit(`settings: add admin @${login}`);
    } catch (error) {
      status(error.message, true);
      if (button) button.disabled = false;
    }
  }

  async function fetchStaffAvatars() {
    const button = document.getElementById("staff-avatars");
    if (button) { button.disabled = true; button.textContent = "Fetching..."; }
    try {
      const settings = state.data.settings;
      const people = [...new Set([settings.ownerLogin, ...(settings.admins || [])].filter(Boolean))];
      const map = { ...(settings.staffAvatars || {}) };
      const profiles = { ...(settings.staffProfiles || {}) };
      const failedAvatars = [];
      for (const login of people) {
        const person = await gh(`/users/${encodeURIComponent(login)}`);
        profiles[person.login] = {
          public_repos: person.public_repos,
          followers: person.followers,
          created_at: person.created_at,
          bio: person.bio,
          html_url: person.html_url,
        };
        try {
          const response = await fetch(person.avatar_url, { cache: "no-store" });
          if (!response.ok) throw new Error("HTTP " + response.status);
          map[person.login] = await shrink(await response.blob());
        } catch {
          failedAvatars.push(person.login);
        }
      }
      settings.staffAvatars = map;
      settings.staffProfiles = profiles;
      await commit("settings: sync the staff GitHub profiles");
      if (failedAvatars.length) status("Profiles saved. Avatar failed for: " + failedAvatars.join(", "), true);
    } catch (error) {
      status(error.message, true);
      if (button) { button.disabled = false; button.textContent = "Sync GitHub profiles"; }
    }
  }

  function renderForm(item) {
    const schema = SCHEMA[state.tab];
    const form = document.getElementById("admin-form");
    if (state.tab === "settings") {
      const settings = state.data.settings;
      const preview = settings.staffAvatar
        ? `<img src="${settings.staffAvatar}" alt="Staff icon preview">`
        : `<span>${esc(String(state.user?.login || "75").slice(0, 2).toUpperCase())}</span>`;
      form.innerHTML = `<h2>Board settings</h2>${schema.fields.map((field) => fieldHtml(field, settings)).join("")}
        <div class="field">
          <label>Staff icon</label>
          <div class="avatar-setting">
            <span class="avatar-preview" id="avatar-preview">${preview}</span>
            <div class="admin-actions">
              ${state.isOwner ? '<button class="btn btn-sm" id="avatar-fetch" type="button">Use my GitHub avatar</button>' : ""}
              ${state.isOwner && settings.staffAvatar ? '<button class="btn btn-sm btn-ghost" id="avatar-clear" type="button">Remove</button>' : ""}
            </div>
          </div>
          <p class="form-hint">Fetched from GitHub once, resized to 96 px and stored in board.json. Visitors load it from this site, never from GitHub.</p>
        </div>
        <div class="field">
          <label>Staff access (GitHub usernames)</label>
          <ul class="staff-list">${(settings.admins || []).map((name) => `<li>${(settings.staffAvatars || {})[name] ? `<img class="staff-mini" src="${settings.staffAvatars[name]}" alt="">` : ""}<code>@${esc(name)}</code><button class="btn btn-sm btn-ghost" type="button" data-remove-admin="${esc(name)}">Remove</button></li>`).join("") || '<li class="panel-note">Only the owner.</li>'}</ul>
          <div class="admin-actions">
            <input id="admin-name" type="text" placeholder="github-username" autocomplete="off" spellcheck="false" aria-label="GitHub username">
            <button class="btn btn-sm" id="admin-add" type="button">Add admin</button>
            <button class="btn btn-sm btn-ghost" id="staff-avatars" type="button">Sync GitHub profiles</button>
          </div>
          <p class="form-hint">This grants the admin panel. GitHub still decides who can write: invite them as a collaborator with write access in the repository settings.</p>
        </div>
        <div class="admin-actions"><button class="btn btn-red" id="admin-save" type="button" ${state.isOwner ? "" : "disabled"}>Commit settings</button></div>`;
      if (state.isOwner) {
        document.getElementById("avatar-fetch").addEventListener("click", setAvatarFromGitHub);
        const clear = document.getElementById("avatar-clear");
        if (clear) clear.addEventListener("click", () => {
          delete state.data.settings.staffAvatar;
          commit("settings: remove the staff icon");
        });
        document.getElementById("admin-add").addEventListener("click", addAdmin);
        document.getElementById("staff-avatars").addEventListener("click", fetchStaffAvatars);
        document.querySelectorAll("[data-remove-admin]").forEach((button) => {
          button.addEventListener("click", () => {
            const name = button.dataset.removeAdmin;
            state.data.settings.admins = (state.data.settings.admins || []).filter((entry) => entry !== name);
            commit(`settings: remove admin @${name}`);
          });
        });
      }
    } else {
      const current = item || (state.editing ? items().find((entry) => entry.id === state.editing) : null);
      if (!current) {
        form.innerHTML = '<h2>Nothing selected</h2><p class="panel-note">Pick an item on the left, or create a new one.</p>';
        return;
      }
      form.innerHTML = `<h2>${state.editing ? "Edit" : "New"} ${esc(schema.singular)}${current.title || current.name ? ": " + esc(current.title || current.name) : ""}</h2>
        ${schema.fields.map((field) => fieldHtml(field, current)).join("")}
        <div class="admin-actions">
          <button class="btn btn-red" id="admin-save" type="button" ${state.isStaff ? "" : "disabled"}>${state.editing ? "Save &amp; commit" : "Publish"}</button>
          ${state.editing && state.isStaff ? '<button class="btn btn-ghost" id="admin-delete" type="button">Delete</button>' : ""}
          <button class="btn btn-ghost" id="admin-cancel" type="button">Cancel</button>
        </div>`;
      document.getElementById("admin-delete").addEventListener("click", () => remove(state.editing));
      document.getElementById("admin-cancel").addEventListener("click", () => { state.editing = null; renderList(); renderForm(); });
    }
    document.getElementById("admin-save").addEventListener("click", () => saveForm());
    form.querySelectorAll("[data-image-target]").forEach((input) => {
      input.addEventListener("change", async () => {
        const file = input.files && input.files[0];
        if (!file) return;
        try {
          const dataUrl = await shrinkImage(file, 720, 480);
          const key = input.dataset.imageTarget;
          const hidden = form.querySelector(`input[type="hidden"][data-key="${key}"]`);
          if (hidden) hidden.value = dataUrl;
          const preview = document.getElementById(`preview-${key}`);
          if (preview) preview.innerHTML = `<img src="${dataUrl}" alt="">`;
          status("Image ready - press Save to commit.");
        } catch (error) {
          status(error.message, true);
        }
      });
    });
    form.addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        const save = document.getElementById("admin-save");
        if (save && !save.disabled) saveForm();
      }
    });
  }

  function readForm() {
    const values = {};
    document.querySelectorAll("#admin-form [data-key]").forEach((input) => {
      const key = input.dataset.key;
      let value;
      if (input.type === "checkbox") value = input.checked;
      else if (input.type === "number") value = Number(input.value) || 0;
      else if (input.dataset.array === "comma") value = input.value.split(",").map((part) => part.trim()).filter(Boolean);
      else if (input.dataset.array === "lines") value = input.value.split("\n").map((part) => part.trim()).filter(Boolean);
      else value = input.value;
      values[key] = value;
    });
    return values;
  }

  async function saveForm() {
    if (state.saving) return;
    if (!state.isStaff) { status("Read-only account: only the owner or staff can save.", true); return; }
    const values = readForm();
    if (state.tab === "settings") {
      state.data.settings = { ...state.data.settings, ...values };
      return commit("settings: update board settings");
    }
    const schema = SCHEMA[state.tab];
    const required = schema.fields.find((field) => field.required && !String(values[field.k] || "").trim());
    if (required) {
      status(required.label + " is required.", true);
      return;
    }
    if (state.editing) {
      const index = state.data[state.tab].findIndex((entry) => entry.id === state.editing);
      state.data[state.tab][index] = { ...state.data[state.tab][index], ...values };
    } else {
      const base = values.id || slug(values.title || values.name);
      values.id = state.data[state.tab].some((entry) => entry.id === base) ? base + "-" + Date.now().toString(36) : base;
      state.data[state.tab].unshift(values);
      state.editing = values.id;
    }
    await commit(`${schema.singular}: ${state.editing ? "update" : "add"} ${values.title || values.name || values.id}`);
  }

  async function remove(id) {
    if (!state.isStaff) { status("Read-only account: only the owner or staff can delete.", true); return; }
    if (!window.confirm("Delete this entry? The change is committed to GitHub.")) return;
    state.data[state.tab] = state.data[state.tab].filter((entry) => entry.id !== id);
    state.editing = null;
    await commit(`${SCHEMA[state.tab].singular}: delete ${id}`);
  }

  async function commit(message) {
    state.saving = true;
    status("Committing to GitHub...");
    state.data.updated = today();
    try {
      const result = await gh(`/repos/${REPO}/contents/${FILE}`, {
        method: "PUT",
        body: JSON.stringify({
          message: "content: " + message,
          content: toB64(JSON.stringify(state.data, null, 2) + "\n"),
          sha: state.sha,
          branch: BRANCH,
        }),
      });
      state.sha = result.content.sha;
      renderList();
      renderForm(state.editing ? items().find((entry) => entry.id === state.editing) : null);
      watchDeploy(result.commit.sha);
    } catch (error) {
      status(error.status === 409 ? "Conflict: the file changed elsewhere. Press Reload board, then edit again." : error.message, true);
    } finally {
      state.saving = false;
    }
  }

  let deployTimer = null;
  function watchDeploy(sha) {
    if (deployTimer) clearTimeout(deployTimer);
    const short = sha.slice(0, 7);
    let tries = 0;
    const tick = async () => {
      tries += 1;
      try {
        const latest = await gh(`/repos/${REPO}/pages/builds/latest`);
        const commit = String(latest.commit || "").slice(0, 7);
        if (latest.status === "built" && commit === short) { status(`Live: build ${short} deployed.`, false); return; }
        if (latest.status === "errored") { status('Pages build failed. Press "Rebuild site" to retry.', true); return; }
        status(`Deploying ${short}... ${tries * 15}s`);
      } catch {
        return;
      }
      if (tries < 12) deployTimer = setTimeout(tick, 15000);
    };
    status(`Committed ${short}. Waiting for Pages to deploy...`);
    deployTimer = setTimeout(tick, 8000);
  }

  function status(message, isError = false) {
    const line = document.getElementById("admin-status");
    if (!line) return;
    line.textContent = message;
    line.className = "status-line" + (isError ? " err" : message.startsWith("Committed") ? " ok" : "");
  }

  /* ------------------------------------------------------------------ boot */
  // The token is never persisted. Drop the one older versions stored, then
  // always start at the sign-in screen.
  try { sessionStorage.removeItem(LEGACY_TOKEN_KEY); } catch { /* ignore */ }
  renderLogin();
})();
