/* Chapter location is independent of Reveal's linear slide order. */
(() => {
  const links = [...document.querySelectorAll('.chapter-nav a')];
  function updateChapter() {
    const chapter = Reveal.getCurrentSlide()?.dataset.chapter;
    for (const link of links) {
      if (link.dataset.chapter === chapter) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    }
  }
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#/"]');
    if (!link) return;
    const target = document.getElementById(link.getAttribute('href').slice(2));
    if (!target?.matches('.slides > section')) return;
    event.preventDefault();
    const indices = Reveal.getIndices(target);
    Reveal.slide(indices.h, indices.v);
  });
  Reveal.on('ready', updateChapter);
  Reveal.on('slidechanged', updateChapter);
  if (Reveal.isReady()) updateChapter();
})();
