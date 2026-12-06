/* 75ocial - one small file. Reads data/threads.json and paints the board. */
(() => {
  "use strict";

  const root = document.body.dataset.root || "";
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
  const prefix = (value) => value ? `<span class="prefix">${esc(value)}</span> ` : "";

  const tags = (list) => (list || []).map((tag) => `<span class="tag">${esc(tag)}</span>`).join("");

  const topic = (thread) => `<li class="topic" role="row">
  <div class="topic-main">
    <a class="topic-title" href="${esc(thread.url)}">${prefix(thread.prefix)}${esc(thread.title)}</a>
    <p class="topic-sub">${tags(thread.tags)}<span class="topic-author">by <a href="${esc(thread.author_url)}">${esc(thread.author)}</a></span></p>
  </div>
  <span class="topic-replies" role="cell">${Number(thread.replies) || 0}<span class="sr"> replies</span></span>
  <span class="topic-last" role="cell">${esc(thread.last_human)}</span>
</li>`;

  const row = (thread) => `<li class="thread-row">
  <div class="thread-main">
    <a class="thread-title" href="${esc(thread.url)}">${prefix(thread.prefix)}${esc(thread.title)}</a>
    <p class="thread-meta">by <a href="${esc(thread.author_url)}">${esc(thread.author)}</a> <span class="sep">&middot;</span> ${esc(thread.section_name)} <span class="sep">&middot;</span> ${esc(thread.date_human)}</p>
  </div>
  <span class="thread-replies" title="replies">${Number(thread.replies) || 0}<span class="sr"> replies</span></span>
</li>`;

  /* ------------------------------------------------------------- chrome */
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

  /* ---------------------------------------------------------------- data */
  const sectionList = document.getElementById("section-list");
  const archiveList = document.getElementById("archive-list");
  if (!sectionList && !archiveList) return;

  fetch(root + "data/threads.json", { cache: "no-cache" })
    .then((response) => {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    })
    .then((data) => {
      if (sectionList) renderHome(data);
      if (archiveList) renderArchive(data);
    })
    .catch((error) => {
      document.querySelectorAll("[data-loading]").forEach((node) => {
        node.textContent = "Could not load the board data. Try a section page instead.";
      });
      console.error(error);
    });

  /* ---------------------------------------------------------------- home */
  function renderHome(data) {
    const counts = data.counts || {};

    const table = document.getElementById("latest-table");
    if (table) {
      table.innerHTML = (data.threads || []).slice(0, 8).map(topic).join("");
    }
    const latestCount = document.getElementById("latest-count");
    if (latestCount) latestCount.textContent = `${(counts.threads || 0).toLocaleString()} threads`;

    const set = (id, value) => {
      const node = document.getElementById(id);
      if (node) node.textContent = String(value);
    };
    set("stat-threads", (counts.threads || 0).toLocaleString());
    set("stat-replies", (counts.replies || 0).toLocaleString());
    set("stat-authors", (counts.authors || 0).toLocaleString());
    set("stat-sections", (counts.sections || 0).toLocaleString());

    const updated = document.getElementById("board-updated");
    if (updated) {
      const when = data.generated ? new Date(data.generated) : new Date();
      updated.textContent = "Board rebuilt " + when.toISOString().slice(0, 10) + " \u00b7 from GitHub issues";
    }

    sectionList.innerHTML = (data.sections || []).map((section) => {
      const items = (data.threads || []).filter((thread) => thread.section === section.slug);
      const latest = items[0];
      const rows = items.slice(0, 3).map(row).join("");
      return `<section class="section" id="s-${esc(section.slug)}">
  <div class="section-head">
    <div>
      <h2 class="section-name"><a href="/s/${esc(section.slug)}/">${esc(section.name)}</a></h2>
      <p class="section-desc">${esc(section.desc)}</p>
    </div>
    <span class="section-count">${items.length}<span class="sr"> threads</span></span>
  </div>
  <p class="section-latest">${latest
    ? `latest: <a href="${esc(latest.url)}">${esc(latest.title)}</a> <span class="sep">&middot;</span> ${esc(latest.date_human)}`
    : "no threads yet"}</p>
  <ul class="thread-list">${rows || '<li class="thread-row empty">Nothing published here yet. Be the first.</li>'}</ul>
  <a class="section-more" href="/s/${esc(section.slug)}/">All ${esc(section.name.toLowerCase())} threads <span aria-hidden="true">&rarr;</span></a>
</section>`;
    }).join("");

    const latestList = document.getElementById("latest-list");
    if (latestList) {
      latestList.innerHTML = (data.threads || []).slice(0, 5).map((thread) => `<li>
  <a href="${esc(thread.url)}">${esc(thread.title)}</a>
  <span>${esc(thread.section_name)} &middot; ${esc(thread.date_human)}</span>
</li>`).join("") || '<li class="panel-note">No threads yet.</li>';
    }
  }

  /* ------------------------------------------------------------- archive */
  function renderArchive(data) {
    const search = document.getElementById("q");
    const sectionFilter = document.getElementById("section-filter");
    const sort = document.getElementById("sort");
    const count = document.getElementById("archive-count");
    const empty = document.getElementById("archive-empty");
    const all = data.threads || [];

    if (sectionFilter && sectionFilter.options.length <= 1) {
      sectionFilter.insertAdjacentHTML("beforeend", (data.sections || [])
        .filter((section) => section.count > 0)
        .map((section) => `<option value="${esc(section.slug)}">${esc(section.name)} (${section.count})</option>`)
        .join(""));
    }
    const paint = () => {
      const query = (search && search.value || "").trim().toLowerCase();
      const section = sectionFilter ? sectionFilter.value : "";
      const mode = sort ? sort.value : "new";
      let list = all.filter((thread) => {
        if (section && thread.section !== section) return false;
        if (!query) return true;
        return [thread.title, thread.author, thread.section_name, (thread.tags || []).join(" "), thread.excerpt]
          .join(" ").toLowerCase().includes(query);
      });
      if (mode === "old") list = list.slice().reverse();
      if (mode === "replies") list = list.slice().sort((a, b) => (b.replies || 0) - (a.replies || 0));

      archiveList.innerHTML = list.map(row).join("");
      if (empty) empty.hidden = list.length !== 0;
      if (count) count.textContent = `${list.length} of ${all.length} threads`;
    };

    [search, sectionFilter, sort].forEach((control) => {
      if (control) control.addEventListener("input", paint);
    });
    paint();
  }
})();
