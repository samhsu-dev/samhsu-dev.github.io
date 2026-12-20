(() => {
  /**
   * Scroll to the linked publication and open any collapsed section that hides it.
   * The publication's own abstract stays collapsed.
   * @param {string} hash
   */
  function revealPublication(hash) {
    const publication = document.getElementById(hash.slice(1));
    if (!(publication instanceof HTMLElement) || !publication.matches('article.publication')) return;
    for (let ancestor = publication.parentElement; ancestor; ancestor = ancestor.parentElement) {
      if (ancestor instanceof HTMLDetailsElement) ancestor.open = true;
    }
    publication.scrollIntoView({ block: 'start' });
  }

  for (const link of document.querySelectorAll('.research-links a[href^="#"]')) {
    link.addEventListener('click', () => revealPublication(link.hash));
  }
  window.addEventListener('hashchange', () => revealPublication(window.location.hash));
  revealPublication(window.location.hash);
})();
