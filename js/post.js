// Blog post page enhancements. Nothing here needs editing per post.
// - reading time, table of contents, heading anchors
// - syntax highlighting + copy buttons on code blocks
// - reading progress bar, share links, previous/next post links

document.addEventListener("DOMContentLoaded", () => {
  const body = document.querySelector(".post-body");
  if (!body) return;

  // Reading time (~225 words per minute)
  const words = body.innerText.trim().split(/\s+/).length;
  const rt = document.getElementById("reading-time");
  if (rt) rt.textContent = `${Math.max(1, Math.round(words / 225))} min read`;

  // Heading ids + "#" anchors
  const slugify = s => s.toLowerCase().replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-");
  const headings = [...body.querySelectorAll("h2, h3")];
  headings.forEach(h => {
    if (!h.id) h.id = slugify(h.textContent);
    const a = document.createElement("a");
    a.className = "heading-anchor";
    a.href = `#${h.id}`;
    a.textContent = "#";
    a.setAttribute("aria-hidden", "true");
    h.prepend(a);
  });

  // Table of contents, only for posts with 3+ sections
  const toc = document.getElementById("post-toc");
  if (toc && body.querySelectorAll("h2").length >= 3) {
    // h2 -> numbered item; h3 -> nested bullet under the preceding h2
    let html = "";
    let inSub = false;
    headings.forEach(h => {
      const link = `<a href="#${h.id}">${h.textContent.replace(/^#/, "")}</a>`;
      if (h.tagName === "H3") {
        if (!inSub) { html += "<ul>"; inSub = true; }
        html += `<li>${link}</li>`;
      } else {
        if (inSub) { html += "</ul>"; inSub = false; }
        html += `${html ? "</li>" : ""}<li>${link}`;
      }
    });
    html += `${inSub ? "</ul>" : ""}</li>`;
    toc.innerHTML = `<div class="toc-title">On this page</div><ol>${html}</ol>`;
    toc.hidden = false;
  }

  // Syntax highlighting + copy buttons
  if (window.hljs) window.hljs.highlightAll();
  body.querySelectorAll("pre").forEach(pre => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "copy-code";
    btn.textContent = "Copy";
    btn.addEventListener("click", async () => {
      await navigator.clipboard.writeText(pre.querySelector("code")?.innerText ?? pre.innerText);
      btn.textContent = "Copied!";
      setTimeout(() => (btn.textContent = "Copy"), 1500);
    });
    pre.appendChild(btn);
  });

  // Reading progress bar
  const bar = document.querySelector(".reading-progress");
  if (bar) {
    const update = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.width = `${max > 0 ? (scrollY / max) * 100 : 0}%`;
    };
    addEventListener("scroll", update, { passive: true });
    update();
  }

  // Share links
  const url = encodeURIComponent(location.href.split("#")[0]);
  const title = encodeURIComponent(document.querySelector(".post-header h1")?.textContent.trim() ?? document.title);
  const set = (id, href) => { const el = document.getElementById(id); if (el) el.href = href; };
  set("share-linkedin", `https://www.linkedin.com/sharing/share-offsite/?url=${url}`);
  set("share-x", `https://x.com/intent/post?url=${url}&text=${title}&via=parikshit_sh`);
  const copyBtn = document.getElementById("share-copy");
  copyBtn?.addEventListener("click", async () => {
    await navigator.clipboard.writeText(decodeURIComponent(url));
    copyBtn.innerHTML = '<i class="bi bi-check2 me-1"></i>Copied';
    setTimeout(() => (copyBtn.innerHTML = '<i class="bi bi-link-45deg me-1"></i>Copy link'), 1500);
  });

  loadPostNav();
});

// Previous / next post, based on the order of json/blogs.json by date
async function loadPostNav() {
  const nav = document.getElementById("post-nav");
  const slug = document.querySelector("article[data-slug]")?.dataset.slug;
  if (!nav || !slug) return;
  try {
    const posts = (await (await fetch("/json/blogs.json")).json())
      .filter(p => !p.draft || p.slug === slug)
      .sort((a, b) => (a.date < b.date ? 1 : -1)); // newest first
    const i = posts.findIndex(p => p.slug === slug);
    if (i === -1) return;
    const newer = posts[i - 1];
    const older = posts[i + 1];
    const link = (p, label, align) => p
      ? `<div class="col-sm-6"><a href="/blog/${encodeURIComponent(p.slug)}.html" class="${align}">
           <div class="nav-label">${label}</div><div class="nav-title">${p.title}</div></a></div>`
      : '<div class="col-sm-6 d-none d-sm-block"></div>';
    if (newer || older) {
      nav.innerHTML = link(older, "← Previous post", "") + link(newer, "Next post →", "text-sm-end");
    }
  } catch (err) {
    console.error("Error loading post navigation:", err);
  }
}
