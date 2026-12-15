/* ════════════════════════════════════
   SUBSTACK FEED — runs on Vercel's servers (not in the browser).
   Fetches Coco's Substack RSS feed and returns her newest posts as JSON
   at /api/substack, so the site can show them.
════════════════════════════════════ */
const FEED = 'https://cocolovethewriter.substack.com/feed';  // ← her Substack URL + /feed
const MAX_POSTS = 6;

// Pull one tag's text out of an <item>, unwrapping CDATA if present
function getTag(item, tag) {
  const m = item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  if (!m) return '';
  return m[1].replace(/^<!\[CDATA\[|\]\]>$/g, '').trim();
}

// Strip HTML tags and decode HTML entities (including numeric ones like &#8217; for ’)
function toPlainText(html) {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

module.exports = async (req, res) => {
  try {
    const response = await fetch(FEED);
    if (!response.ok) throw new Error(`Substack responded ${response.status}`);
    const xml = await response.text();

    const items = xml.split('<item>').slice(1, MAX_POSTS + 1);
    const posts = items.map(item => {
      const image = item.match(/<enclosure[^>]*url="([^"]+)"/);
      const excerpt = toPlainText(getTag(item, 'description'));
      return {
        title: toPlainText(getTag(item, 'title')),
        link: getTag(item, 'link'),
        date: getTag(item, 'pubDate'),
        excerpt: excerpt.length > 160 ? excerpt.slice(0, 157) + '…' : excerpt,
        image: image ? image[1] : null
      };
    });

    // Let Vercel cache the result for 15 minutes so the site stays fast
    res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=3600');
    res.status(200).json({ posts });
  } catch (err) {
    res.status(500).json({ posts: [], error: 'Could not load the Substack feed' });
  }
};