import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'>;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];

/** The date string as written in front matter (keeps WordPress's original timezone offset). */
export function dateString(post: Post): string {
  const d = post.data.date;
  return typeof d === 'string' ? d : d.toISOString().slice(0, 10);
}

/** Value for <time datetime="…">. */
export function datetimeAttr(post: Post): string {
  const s = dateString(post);
  return s.length === 10 ? `${s}T00:00:00-05:00` : s;
}

/** "December 9, 2026" — formatted from the calendar date as written, no timezone shifts. */
export function formatDate(post: Post): string {
  const [y, m, d] = dateString(post).slice(0, 10).split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

function sortKey(post: Post): number {
  return new Date(datetimeAttr(post)).getTime();
}

/** Published posts, newest first. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('posts', ({ data }) => import.meta.env.DEV || !data.draft);
  return posts.sort((a, b) => sortKey(b) - sortKey(a));
}

export function postUrl(post: Post): string {
  return `/${post.id}/`;
}

/** Strip tags/entities from HTML to plain text (for generated excerpts). */
function toText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#8217;|&rsquo;/g, '’')
    .replace(/&#8220;|&ldquo;/g, '“')
    .replace(/&#8221;|&rdquo;/g, '”')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Excerpt trimmed to `words` words, WordPress style ("…" appended when trimmed).
 * Uses the front-matter excerpt when present, otherwise the post body.
 */
export function excerpt(post: Post, words: number): string {
  let text = post.data.excerpt ?? toText(post.body ?? '');
  let trimmed = false;
  if (text.endsWith('…')) {
    text = text.slice(0, -1).trimEnd();
    trimmed = true;
  }
  const list = text.split(/\s+/).filter(Boolean);
  if (list.length > words) {
    return list.slice(0, words).join(' ') + '…';
  }
  return list.join(' ') + (trimmed ? '…' : '');
}

/** Extra classes WordPress put on each post in a query loop. */
export function postClasses(post: Post): string {
  const id = post.data.wpId ?? 0;
  const thumb = post.data.image ? ' has-post-thumbnail' : '';
  return `wp-block-post post-${id} post type-post status-publish format-standard${thumb} hentry category-uncategorized`;
}
