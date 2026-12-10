// @ts-check
/**
 * Serve the built site under a sub-path (e.g. GitHub Pages' default
 * https://<user>.github.io/<repo>/) without touching the source.
 *
 * The content uses root-relative URLs everywhere ("/about/", "/wp-content/…"),
 * exactly like the WordPress site. When BASE_PATH is set (e.g. "/athensconservancy.org"),
 * this rewrites those URLs in the built HTML/CSS after the build. With no BASE_PATH
 * (production on its own domain) it does nothing.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** @param {string} base */
export default function basePath(base) {
  const prefix = (base || '').replace(/\/+$/, '');
  return {
    name: 'base-path-rewrite',
    hooks: {
      /** @param {{ dir: URL, logger: any }} opts */
      'astro:build:done': async ({ dir, logger }) => {
        if (!prefix) return;
        const root = fileURLToPath(dir);
        const files = [];
        const walk = async (d) => {
          for (const e of await readdir(d, { withFileTypes: true })) {
            const p = join(d, e.name);
            if (e.isDirectory()) await walk(p);
            else if (/\.(html|css|xml)$/.test(e.name)) files.push(p);
          }
        };
        await walk(root);
        // A root-relative URL: "/" followed by anything except another "/" (protocol-relative).
        const fix = (url) => (url.startsWith(prefix + '/') ? url : prefix + url);
        for (const file of files) {
          let s = await readFile(file, 'utf8');
          const before = s;
          // href="/…", src="/…", action, poster, data-map-image, meta refresh content="0;url=/…"
          s = s.replace(/(\s(?:href|src|action|poster|data-map-image)=)(["'])(\/(?!\/)[^"']*)\2/g,
            (_, a, q, u) => `${a}${q}${fix(u)}${q}`);
          s = s.replace(/(url=)(\/(?!\/)[^"'\s>]*)/g, (_, a, u) => `${a}${fix(u)}`);
          // srcset="/a.jpg 300w, /b.jpg 600w"
          s = s.replace(/(\ssrcset=)(["'])([^"']*)\2/g, (_, a, q, v) =>
            `${a}${q}${v.split(',').map((part) => part.replace(/^(\s*)(\/(?!\/)\S*)/, (_, sp, u) => sp + fix(u))).join(',')}${q}`);
          // CSS url(/…), including inline style attributes using &apos;
          s = s.replace(/url\((\s*)(&apos;|["']?)(\/(?!\/)[^)"'&]*)/g, (_, sp, q, u) => `url(${sp}${q}${fix(u)}`);
          // JSON-escaped URLs inside inline data (preserves map): "\/preserve\/…"
          s = s.replace(/"\\\/(?!\\\/)/g, (m, off) => (s.startsWith(prefix.replace(/\//g, '\\/'), off + 1) ? m : '"' + prefix.replace(/\//g, '\\/') + '\\/'));
          if (s !== before) await writeFile(file, s);
        }
        logger.info(`Prefixed root-relative URLs with ${prefix} in ${files.length} files`);
      },
    },
  };
}
