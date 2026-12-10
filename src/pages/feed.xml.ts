import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getPosts, postUrl, datetimeAttr, excerpt } from '../lib/posts';

/** RSS feed of news posts (replaces WordPress's /feed/). */
export async function GET(context: APIContext) {
  const posts = await getPosts();
  return rss({
    title: 'Athens Conservancy',
    description: 'A nonprofit land trust in Ohio that preserves wild and scenic places',
    site: context.site!,
    items: posts.slice(0, 20).map((post) => ({
      title: post.data.title,
      link: postUrl(post),
      pubDate: new Date(datetimeAttr(post)),
      description: excerpt(post, 55),
    })),
  });
}
