/**
 * Galleries marked `data-random-order` were set to "Randomize order" in WordPress,
 * which shuffled the images on every page load. Do the same in the browser.
 */
document.querySelectorAll<HTMLElement>('.wp-block-gallery[data-random-order]').forEach((gallery) => {
  const items = [...gallery.querySelectorAll<HTMLElement>(':scope > figure.wp-block-image')];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  const caption = gallery.querySelector(':scope > figcaption');
  items.forEach((item) => gallery.insertBefore(item, caption));
});
