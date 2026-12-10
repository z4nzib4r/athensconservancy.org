/**
 * Navigation behaviour for the WordPress navigation block markup
 * (replaces WordPress's Interactivity API script):
 *  - submenu toggle buttons (click / Escape / click outside)
 *  - mobile overlay menu open/close
 */

function closeSubmenus(scope: ParentNode, except?: Element) {
  scope.querySelectorAll<HTMLButtonElement>('.wp-block-navigation-submenu__toggle[aria-expanded="true"]').forEach((btn) => {
    if (except && btn.closest('li')?.contains(except)) return;
    btn.setAttribute('aria-expanded', 'false');
  });
}

document.querySelectorAll<HTMLButtonElement>('.wp-block-navigation-submenu__toggle').forEach((btn) => {
  btn.setAttribute('aria-expanded', 'false');
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = btn.getAttribute('aria-expanded') === 'true';
    closeSubmenus(document, btn);
    btn.setAttribute('aria-expanded', String(!open));
  });
});

// Hovering an "open on hover" item opens it (CSS also handles :hover); leaving closes it.
document.querySelectorAll<HTMLLIElement>('.wp-block-navigation-item.open-on-hover-click').forEach((li) => {
  const btn = li.querySelector(':scope > .wp-block-navigation-submenu__toggle');
  if (!btn) return;
  li.addEventListener('pointerleave', (e) => {
    if ((e as PointerEvent).pointerType === 'mouse') btn.setAttribute('aria-expanded', 'false');
  });
  li.addEventListener('focusout', (e) => {
    const next = (e as FocusEvent).relatedTarget as Node | null;
    if (!next || !li.contains(next)) btn.setAttribute('aria-expanded', 'false');
  });
});

document.addEventListener('click', (e) => {
  if (!(e.target as Element).closest?.('.wp-block-navigation-submenu')) closeSubmenus(document);
});

// Mobile overlay
document.querySelectorAll<HTMLElement>('.wp-block-navigation.is-responsive').forEach((nav) => {
  const openBtn = nav.querySelector<HTMLButtonElement>('.wp-block-navigation__responsive-container-open');
  const container = nav.querySelector<HTMLElement>('.wp-block-navigation__responsive-container');
  const dialog = nav.querySelector<HTMLElement>('.wp-block-navigation__responsive-dialog');
  const closeBtn = nav.querySelector<HTMLButtonElement>('.wp-block-navigation__responsive-container-close');
  if (!openBtn || !container || !dialog || !closeBtn) return;

  const open = () => {
    container.classList.add('has-modal-open', 'is-menu-open');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-label', 'Menu');
    document.documentElement.classList.add('has-modal-open');
    closeBtn.focus();
  };
  const close = () => {
    container.classList.remove('has-modal-open', 'is-menu-open');
    dialog.removeAttribute('aria-modal');
    dialog.removeAttribute('role');
    dialog.removeAttribute('aria-label');
    document.documentElement.classList.remove('has-modal-open');
    openBtn.focus();
  };
  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  container.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && container.classList.contains('is-menu-open')) close();
  });
  // Following a link inside the overlay closes it.
  container.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => {
    if (container.classList.contains('is-menu-open')) {
      container.classList.remove('has-modal-open', 'is-menu-open');
      document.documentElement.classList.remove('has-modal-open');
    }
  }));
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeSubmenus(document);
});
