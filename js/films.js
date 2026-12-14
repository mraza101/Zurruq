const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

for (const film of document.querySelectorAll('.ambient-film')) {
  if (!motionPreference.matches && !navigator.connection?.saveData) {
    film.src = film.dataset.src;
    film.play().catch(() => {});
  }

  motionPreference.addEventListener('change', () => {
    if (motionPreference.matches) film.pause();
  });
}

for (const link of document.querySelectorAll('.film-link')) {
  const film = link.previousElementSibling;

  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    film.play().then(() => {
      film.controls = true;
      film.focus();
      link.hidden = true;
    }).catch(() => {
      window.location.assign(link.href);
    });
  });
}
