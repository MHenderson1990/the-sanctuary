/* ════════════════════════════════════
   BLOG — loads Coco's newest Substack posts from /api/substack
   (the Vercel function) and shows them as cards that link to Substack.
════════════════════════════════════ */
let substackPostsPromise = null;

// Fetch once per visit, reuse for any section that shows posts
function loadSubstackPosts() {
  if (!substackPostsPromise) {
    substackPostsPromise = fetch('/api/substack')
      .then(res => res.ok ? res.json() : { posts: [] })
      .then(data => data.posts || [])
      .catch(() => []);
  }
  return substackPostsPromise;
}

// Keeps titles/excerpts from breaking the page if they contain < > & "
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function formatPostDate(dateString) {
  const d = new Date(dateString);
  return isNaN(d) ? '' : d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function blogCardHtml(p) {
  return `
    <a class="blog-card" href="${escapeHtml(p.link)}" target="_blank" rel="noopener">
      ${p.image ? `<div class="blog-card-image"><img src="${escapeHtml(p.image)}" alt="" loading="lazy" /></div>` : ''}
      <div class="blog-card-body">
        <p class="blog-card-date">${formatPostDate(p.date)}</p>
        <h3 class="blog-card-title">${escapeHtml(p.title)}</h3>
        <p class="blog-card-excerpt">${escapeHtml(p.excerpt)}</p>
        <span class="blog-card-link">Read on Substack →</span>
      </div>
    </a>`;
}

// Fills a container with up to `limit` post cards.
// If no posts load, shows the fallback element instead (if one is given).
async function renderBlogPosts(containerId, limit, fallbackId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const posts = (await loadSubstackPosts()).slice(0, limit);
  container.innerHTML = posts.map(blogCardHtml).join('');
  if (fallbackId) document.getElementById(fallbackId).hidden = posts.length > 0;
}

renderBlogPosts('blogPosts', 6, 'blogFallback');
renderBlogPosts('homeBlogPosts', 1);