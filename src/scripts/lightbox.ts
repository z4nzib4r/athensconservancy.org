/**
 * Image lightbox — replaces WordPress's core/image lightbox script, reusing its
 * overlay markup and CSS (zoom animation included). Also opens the preserve map
 * galleries (`a.lbbmodalbtn`) that the "Lightbox Block" plugin used to handle.
 */

type Item = { src: string; srcset?: string; alt: string; thumb: HTMLElement };

const ICON_CLOSE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="m13.06 12 6.47-6.47-1.06-1.06L12 10.94 5.53 4.47 4.47 5.53 10.94 12l-6.47 6.47 1.06 1.06L12 13.06l6.47 6.47 1.06-1.06L13.06 12Z"></path></svg>';
const ICON_PREV = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false"><path d="M14.6 7l-1.2-1L8 12l5.4 6 1.2-1-4.6-5z"></path></svg>';
const ICON_NEXT = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false"><path d="M10.6 6L9.4 7l4.6 5-4.6 5 1.2 1 5.4-6z"></path></svg>';

/** Largest candidate in a srcset (WordPress lists the full-size image there). */
function largestSrc(img: HTMLImageElement): string {
  const set = img.getAttribute('srcset');
  if (!set) return img.currentSrc || img.src;
  let best = img.currentSrc || img.src, bestW = 0;
  for (const part of set.split(',')) {
    const [url, w] = part.trim().split(/\s+/);
    const n = parseInt(w || '0', 10);
    if (n > bestW) { bestW = n; best = url; }
  }
  return best;
}

let overlay: HTMLDivElement | null = null;
let items: Item[] = [];
let index = 0;
let lastFocus: HTMLElement | null = null;

function build(): HTMLDivElement {
  const el = document.createElement('div');
  el.className = 'wp-lightbox-overlay zoom';
  el.tabIndex = -1;
  el.innerHTML = `
    <button type="button" style="fill:var(--wp--preset--color--main)" class="wp-lightbox-close-button" aria-label="Close"><span class="wp-lightbox-close-icon">${ICON_CLOSE}</span></button>
    <button type="button" style="fill:var(--wp--preset--color--main)" class="wp-lightbox-navigation-button wp-lightbox-navigation-button-prev" aria-label="Previous image"><span class="wp-lightbox-navigation-icon">${ICON_PREV}</span></button>
    <div class="lightbox-image-container"><figure class="wp-block-image"><img alt="" sizes="100vw"></figure></div>
    <button type="button" style="fill:var(--wp--preset--color--main)" class="wp-lightbox-navigation-button wp-lightbox-navigation-button-next" aria-label="Next image"><span class="wp-lightbox-navigation-icon">${ICON_NEXT}</span></button>
    <div aria-live="polite" aria-atomic="true" class="screen-reader-text"></div>
    <div class="scrim" style="background-color: var(--wp--preset--color--base)" aria-hidden="true"></div>`;
  el.addEventListener('click', (e) => {
    const t = e.target as Element;
    if (t.closest('.wp-lightbox-navigation-button-prev')) return step(-1);
    if (t.closest('.wp-lightbox-navigation-button-next')) return step(1);
    hide();
  });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hide();
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'Tab') {
      // keep focus inside the dialog
      const buttons = [...el.querySelectorAll<HTMLButtonElement>('button:not([hidden])')];
      const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
      e.preventDefault();
      buttons[(i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length]?.focus();
    }
  });
  document.body.appendChild(el);
  return el;
}

function layout(item: Item, natural: { w: number; h: number }) {
  if (!overlay) return;
  const pad = window.innerWidth > 480 ? 80 : 0;
  const maxW = window.innerWidth - pad * 2;
  const maxH = window.innerHeight - pad * 2;
  const ratio = Math.min(1, maxW / natural.w, maxH / natural.h);
  const w = Math.round(natural.w * ratio);
  const h = Math.round(natural.h * ratio);
  const rect = item.thumb.getBoundingClientRect();
  const scale = rect.width > 0 ? rect.width / w : 1;
  const s = overlay.style;
  s.setProperty('--wp--lightbox-container-width', `${w}px`);
  s.setProperty('--wp--lightbox-container-height', `${h}px`);
  s.setProperty('--wp--lightbox-image-width', `${w}px`);
  s.setProperty('--wp--lightbox-image-height', `${h}px`);
  s.setProperty('--wp--lightbox-scale', String(scale));
  s.setProperty('--wp--lightbox-initial-left-position', `${rect.left}px`);
  s.setProperty('--wp--lightbox-initial-top-position', `${rect.top}px`);
  s.setProperty('--wp--lightbox-scrollbar-width', `${window.innerWidth - document.documentElement.clientWidth}px`);
}

function render() {
  if (!overlay) return;
  const item = items[index];
  const img = overlay.querySelector('img')!;
  img.alt = item.alt;
  img.removeAttribute('srcset');
  img.src = item.src;
  const thumbImg = item.thumb instanceof HTMLImageElement ? item.thumb : item.thumb.querySelector('img');
  const guess = thumbImg && thumbImg.naturalWidth ? { w: thumbImg.naturalWidth, h: thumbImg.naturalHeight } : { w: 1200, h: 800 };
  layout(item, guess);
  const fit = () => { if (img.naturalWidth) layout(item, { w: img.naturalWidth, h: img.naturalHeight }); };
  if (img.complete) fit(); else img.addEventListener('load', fit, { once: true });
  const multi = items.length > 1;
  overlay.querySelectorAll<HTMLElement>('.wp-lightbox-navigation-button').forEach((b) => (b.hidden = !multi));
  overlay.querySelector('.screen-reader-text')!.textContent = multi ? `Enlarged image ${index + 1} of ${items.length}` : 'Enlarged image';
}

function show(group: Item[], i: number, dark = false) {
  overlay ??= build();
  // Map galleries used a black backdrop; core image lightboxes use the theme's light scrim.
  overlay.querySelector<HTMLElement>('.scrim')!.style.backgroundColor = dark ? '#000' : 'var(--wp--preset--color--base)';
  overlay.querySelectorAll<HTMLElement>('button').forEach((b) => (b.style.fill = dark ? '#fff' : 'var(--wp--preset--color--main)'));
  items = group; index = i;
  lastFocus = document.activeElement as HTMLElement;
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Enlarged images');
  overlay.classList.remove('show-closing-animation');
  render();
  scrollLock = [window.scrollX, window.scrollY];
  overlay.classList.add('active');
  overlay.querySelector<HTMLButtonElement>('.wp-lightbox-close-button')!.focus({ preventScroll: true });
}

function hide() {
  if (!overlay || !overlay.classList.contains('active')) return;
  overlay.classList.remove('active');
  overlay.classList.add('show-closing-animation');
  scrollLock = null;
  overlay.removeAttribute('role');
  overlay.removeAttribute('aria-modal');
  lastFocus?.focus({ preventScroll: true });
}

function step(d: number) {
  if (items.length < 2) return;
  index = (index + d + items.length) % items.length;
  render();
}

// Like WordPress: keep the page from scrolling underneath the open lightbox.
let scrollLock: [number, number] | null = null;
window.addEventListener('scroll', () => {
  if (scrollLock && overlay?.classList.contains('active')) window.scrollTo(scrollLock[0], scrollLock[1]);
}, { passive: true });

// WordPress core image lightbox (figure.wp-lightbox-container). Images in the same gallery are grouped.
const coreFigures = [...document.querySelectorAll<HTMLElement>('figure.wp-lightbox-container')];
coreFigures.forEach((fig) => {
  const img = fig.querySelector('img');
  if (!img) return;
  const btn = fig.querySelector<HTMLButtonElement>('button.lightbox-trigger');
  btn?.setAttribute('aria-label', 'Enlarge' + (img.alt ? `: ${img.alt}` : ''));
  const open = (e: Event) => {
    e.preventDefault();
    const gallery = fig.closest('.wp-block-gallery');
    const group = gallery ? coreFigures.filter((f) => f.closest('.wp-block-gallery') === gallery) : [fig];
    const list = group.map((f) => {
      const im = f.querySelector('img')!;
      return { src: largestSrc(im), alt: im.alt, thumb: im };
    });
    show(list, group.indexOf(fig));
  };
  img.addEventListener('click', open);
  btn?.addEventListener('click', open);
});

// Preserve map galleries (former "Lightbox Block" plugin markup).
const lbbLinks = [...document.querySelectorAll<HTMLAnchorElement>('a.lbbmodalbtn')];
lbbLinks.forEach((a) => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    const name = a.dataset.fancybox;
    const group = lbbLinks.filter((x) => x.dataset.fancybox === name);
    show(group.map((x) => ({ src: x.href, alt: x.querySelector('img')?.alt ?? '', thumb: x.querySelector('img') ?? x })), group.indexOf(a), true);
  });
});
