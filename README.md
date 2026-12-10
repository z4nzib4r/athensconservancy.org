# Athens Conservancy website (Astro)

A static rebuild of the WordPress site at https://athensconservancy.org. The layout
and design are unchanged: pages use the same markup and CSS that the WordPress theme
output, so they render the same way.

## Running it

Requires Node `22.23.4` or newer (see `.nvmrc`).

```sh
npm install
npm run dev       # local dev server at http://localhost:4321
npm run build     # static site written to dist/
npm run preview   # serve the built site
```

`dist/` is plain static HTML, so it can be hosted anywhere (Netlify, Cloudflare Pages,
GitHub Pages, S3, or any web server).

## Where things live

| What | Where |
| --- | --- |
| News posts (138) | `src/content/posts/<slug>.md`, served at `/<slug>/` |
| Pages | `src/content/pages/<path>.md`, e.g. `about/mission.md` is served at `/about/mission/` |
| Nature preserves | `src/content/preserves/<slug>.md`, served at `/preserve/<slug>/` |
| Home page | `src/pages/index.astro` (the 3 latest posts are filled in automatically) |
| News listing | `src/pages/news/[...page].astro` (12 per page: `/news/`, `/news/2/`, …) |
| Header and menus | `src/partials/header.html` (desktop and mobile menus) |
| Footer, newsletter form and footer menu | `src/partials/footer.html` |
| Page templates | `src/templates/` (no-title page, titled page, post, preserve) |
| Images, PDFs and other uploads | `public/wp-content/uploads/` (same URLs as on WordPress) |
| Original theme and block CSS | `public/assets/css/` (served as-is, not processed); `src/data/wordpress-styles.json` lists which file loads when |
| CSS added in the rebuild | `src/styles/site.css` |
| Scripts | `src/scripts/` (menus, image lightbox, placeholder forms) |

The "current page" highlighting in the menus is added at build time
(`src/lib/markCurrent.ts`), so menu links only need to be edited once in each partial.
The desktop menu, the mobile menu and the footer menu are separate copies: change all three.

### Adding a news post

Create `src/content/posts/my-new-post.md`:

```md
---
title: "My new post"
date: 2027-01-15
excerpt: "Optional summary for the News and Home cards. Without one, it's taken from the text."
image:
  src: /wp-content/uploads/2027/01/photo.jpg
  alt: "Description of the photo"
  width: 1200
  height: 800
---

Write the post in **Markdown**, or paste WordPress-style block HTML.
```

It appears automatically on the News page, in the Home page's latest news, under
every post, and in the RSS feed (`/feed.xml`). Add `draft: true` to hide it.

Existing posts and pages are stored as the HTML WordPress produced, with blank lines
removed so Markdown leaves it alone. When you edit them, avoid adding blank lines
inside that HTML.

## Placeholders still to connect

These forms look the same as before but don't send anything yet. Submitting one shows
a "not connected yet" notice (`src/scripts/placeholder-forms.ts`):

- **Newsletter sign-up** in the footer of every page (`src/partials/footer.html`), previously Contact Form 7.
- **Contact form** on `/about/contact-us/`, previously Contact Form 7.
- **Search box** in the footer menu area, previously WordPress search.
- **Donation form** (GiveWP) on `/donate/` is replaced by a `.form-placeholder` box.
- **Donate buttons** on `/forest-campaign/` keep their look but show a notice when clicked
  (they used to open the GiveWP form in a pop-up).
- **Campaign figures** on `/forest-campaign/` (goal progress, top/average donation, recent
  donations, top donors) are a snapshot of what GiveWP showed on the day of the migration.
  They no longer update, including the "13 hours ago"-style times.

To connect a form, give it a real `action` (or a script) and remove its
`data-placeholder-form` attribute.

The Google Form embedded on `/volunteer/` is an external embed and still works.

## Not carried over from WordPress

- GiveWP's own pages (`/donor-dashboard/`, `/donation-confirmation/`, `/donation-failed/`),
  which only work with GiveWP.
- Comments. The only ones on the site were spam trackbacks on 4 old posts.
- The unlisted `/preserve/morris-preserve/` page (permission-only, no public content).
- The News page's old `?query-1-page=N` URLs, which are now `/news/N/`.
- `/preserves/` and `/preserves-map/` redirect to `/explore/preserves/` and
  `/explore/preserves-map/`, as they did before.
- Six old short URLs that WordPress used to guess (e.g. `/canaan-preserve/`) also redirect;
  all redirects are listed in `astro.config.mjs`. Ten other old links in post bodies were
  already broken on the WordPress site and are left as they were.

## Third-party scripts kept

- Homepage slider: the original Swiper bundle from the "Make it Easy Slider" plugin
  (`public/assets/plugins/makeiteasy-slider/`).
- Preserves map: Leaflet plus the custom `athensconservancy-map` script
  (`public/assets/plugins/athensconservancy-map/`). The preserve pins are stored as JSON
  inside `src/content/pages/explore/preserves-map.md`.
