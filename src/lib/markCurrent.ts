import { parse } from 'node-html-parser';

/**
 * Reproduces WordPress's "current page" markers in navigation HTML:
 * aria-current="page" on links to the current URL, `current-menu-item` on their
 * menu items and `current-menu-ancestor` on parent submenus.
 */
export function markCurrent(html: string, pathname: string): string {
  const path = pathname.endsWith('/') ? pathname : pathname + '/';
  const root = parse(html, { comment: true });

  for (const a of root.querySelectorAll('a.wp-block-navigation-item__content')) {
    if (a.getAttribute('href') !== path) continue;
    a.setAttribute('aria-current', 'page');
    const li = a.parentNode;
    if (li?.classList?.contains('wp-block-navigation-link')) {
      li.classList.add('current-menu-item');
    }
    // Mark every enclosing submenu item as an ancestor.
    let node = li?.parentNode;
    while (node) {
      if (node.classList?.contains('wp-block-navigation-submenu') && node.tagName === 'LI') {
        if (!node.classList.contains('current-menu-ancestor')) node.classList.add('current-menu-ancestor');
      }
      node = node.parentNode;
    }
  }
  if (path === '/') {
    root.querySelector('a.custom-logo-link')?.setAttribute('aria-current', 'page');
  }
  return root.toString();
}
