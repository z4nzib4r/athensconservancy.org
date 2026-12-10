import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** A WordPress-style image (featured images, preserve cover images). */
const image = z.object({
  src: z.string(),
  width: z.number().optional(),
  height: z.number().optional(),
  alt: z.string().default(''),
  srcset: z.string().optional(),
  sizes: z.string().optional(),
});

/** Fields shared by every content type. */
const common = {
  title: z.string(),
  /** Full <body> class list from the WordPress theme (some theme CSS keys off it). */
  bodyClass: z.string().optional(),
  /** Page-specific CSS that WordPress generated for numbered blocks (galleries etc.). */
  pageCss: z.string().optional(),
};

/** News posts, served at /<slug>/. */
const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    ...common,
    /** ISO date, e.g. 2026-12-09 or 2026-12-09T11:35:14-05:00 */
    date: z.union([z.string(), z.date()]),
    /** Optional summary shown on the News and Home pages; generated from the body when omitted. */
    excerpt: z.string().optional(),
    /** Featured image used on the News and Home cards. */
    image: image.optional(),
    /** Title with inline HTML, if the plain title isn't enough. */
    titleHtml: z.string().optional(),
    wpId: z.number().optional(),
    /** Block classes in old classic-editor markup whose block CSS WordPress never loaded for this post. */
    skipBlockStyles: z.array(z.string()).optional(),
    draft: z.boolean().default(false),
  }),
});

/** Regular pages, served at /<path>/ (e.g. src/content/pages/about/mission.md -> /about/mission/). */
const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: z.object({
    ...common,
    /** "no-title": content only (most pages). "default": page title heading above content. */
    template: z.enum(['no-title', 'default']).default('no-title'),
    titleHtml: z.string().optional(),
  }),
});

/** Nature preserves, served at /preserve/<slug>/. */
const preserves = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/preserves' }),
  schema: z.object({
    ...common,
    /** Cover image behind the preserve title. */
    image: image.optional(),
  }),
});

export const collections = { posts, pages, preserves };
