// Blog landing page: reads json/blogs.json and renders the latest post as a
// featured card, the rest as a grid, with tag filters and search.
//
// Posts with "draft": true are hidden. To preview them, open blog/?drafts

const showDrafts = new URLSearchParams(location.search).has("drafts");

let allPosts = [];
let activeTag = "All";
let query = "";

const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// "2026-12-13" -> Date in local time (avoids the off-by-one-day UTC issue)
function parseDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

const formatDate = iso =>
  parseDate(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const postUrl = p => `/blog/${encodeURIComponent(p.slug)}.html`;

function metaLine(p) {
  const parts = [`<time datetime="${esc(p.date)}">${formatDate(p.date)}</time>`];
  if (p.readingTime) parts.push(`${esc(p.readingTime)} min read`);
  return parts.join('<span class="dot">·</span>');
}

const tagsHtml = p => (p.tags || []).map(t => `<span class="post-tag">${esc(t)}</span>`).join("");
const draftHtml = p => (p.draft ? '<span class="draft-badge">Draft</span>' : "");

function featuredCard(p) {
  const cover = p.cover
    ? `<div class="col-md-5"><img class="featured-cover" src="${esc(p.cover)}" alt=""></div>`
    : "";
  return `
    <article class="post-featured">
      <div class="row g-0">
        ${cover}
        <div class="${p.cover ? "col-md-7" : "col-12"}">
          <div class="featured-body">
            <div class="featured-label mb-2">Latest post</div>
            <div class="mb-2">${tagsHtml(p)}</div>
            <h2 class="fw-bold stretched-title mb-2"><a href="${postUrl(p)}">${esc(p.title)}</a>${draftHtml(p)}</h2>
            <p class="text-muted fs-5 mb-3">${esc(p.summary)}</p>
            <div class="post-meta">${metaLine(p)}</div>
          </div>
        </div>
      </div>
    </article>`;
}

function postCard(p) {
  const cover = p.cover ? `<img class="card-cover" src="${esc(p.cover)}" alt="">` : "";
  return `
    <div class="col-md-6">
      <article class="post-card">
        ${cover}
        <div class="card-body">
          <div class="mb-2">${tagsHtml(p)}</div>
          <h3 class="fw-bold stretched-title mb-2"><a href="${postUrl(p)}">${esc(p.title)}</a>${draftHtml(p)}</h3>
          <p class="summary mb-3">${esc(p.summary)}</p>
          <div class="post-meta">${metaLine(p)}</div>
        </div>
      </article>
    </div>`;
}

function render() {
  const featuredEl = document.getElementById("featured-post");
  const gridEl = document.getElementById("posts-grid");
  const headingEl = document.getElementById("more-heading");
  const filtering = activeTag !== "All" || query !== "";

  const matches = allPosts.filter(p => {
    const tagOk = activeTag === "All" || (p.tags || []).includes(activeTag);
    const haystack = `${p.title} ${p.summary} ${(p.tags || []).join(" ")}`.toLowerCase();
    return tagOk && haystack.includes(query);
  });

  if (matches.length === 0) {
    featuredEl.innerHTML = "";
    headingEl.classList.add("d-none");
    gridEl.innerHTML = `
      <div class="col-12">
        <div class="blog-empty">
          <i class="bi bi-journal-text fs-1 d-block mb-2"></i>
          ${allPosts.length ? "No posts match your filter." : "First posts are on the way. Check back soon!"}
        </div>
      </div>`;
    return;
  }

  // While filtering, show plain results; otherwise feature the newest post.
  if (filtering) {
    featuredEl.innerHTML = "";
    headingEl.classList.add("d-none");
    gridEl.innerHTML = matches.map(postCard).join("");
  } else {
    const [latest, ...rest] = matches;
    featuredEl.innerHTML = featuredCard(latest);
    headingEl.classList.toggle("d-none", rest.length === 0);
    gridEl.innerHTML = rest.map(postCard).join("");
  }
}

function renderTagFilters() {
  const tags = ["All", ...new Set(allPosts.flatMap(p => p.tags || []))];
  const el = document.getElementById("tag-filters");
  el.innerHTML = tags
    .map(t => `<button type="button" class="tag-filter${t === activeTag ? " active" : ""}" data-tag="${esc(t)}">${esc(t)}</button>`)
    .join("");
  el.querySelectorAll(".tag-filter").forEach(btn =>
    btn.addEventListener("click", () => {
      activeTag = btn.dataset.tag;
      el.querySelectorAll(".tag-filter").forEach(b => b.classList.toggle("active", b === btn));
      render();
    })
  );
}

async function loadBlogs() {
  try {
    const res = await fetch("/json/blogs.json");
    const posts = await res.json();
    allPosts = posts
      .filter(p => showDrafts || !p.draft)
      .sort((a, b) => parseDate(b.date) - parseDate(a.date));
  } catch (err) {
    console.error("Error loading blogs:", err);
  }
  document.getElementById("post-count").textContent =
    allPosts.length === 1 ? "1 post" : `${allPosts.length} posts`;
  renderTagFilters();
  render();
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("blog-search").addEventListener("input", e => {
    query = e.target.value.trim().toLowerCase();
    render();
  });
  loadBlogs();
});
