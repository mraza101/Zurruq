const film = document.getElementById('cacao-film');
const toggle = document.querySelector('.film-switch');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

function playFilm() {
  if (!film.src) film.src = film.dataset.src;
  film.play().catch(() => { toggle.textContent = 'Play film'; });
}

toggle.hidden = false;
toggle.addEventListener('click', () => {
  if (film.paused) playFilm();
  else film.pause();
});
film.addEventListener('playing', () => {
  film.classList.add('is-playing');
  toggle.textContent = 'Pause film';
});
film.addEventListener('pause', () => { toggle.textContent = 'Play film'; });
film.addEventListener('error', () => {
  film.classList.remove('is-playing');
  toggle.hidden = true;
});
motion.addEventListener('change', () => {
  if (motion.matches) film.pause();
});
if (!motion.matches && !navigator.connection?.saveData) playFilm();
