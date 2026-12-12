const filterBar = document.querySelector('.filters');
if (filterBar) {
  filterBar.hidden = false;
  const cards = document.querySelectorAll('[data-category]');
  const status = document.getElementById('result-count');
  filterBar.addEventListener('click', event => {
    const filter = event.target.closest('[data-filter]');
    if (!filter) return;
    for (const button of filterBar.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button === filter));
    }
    let matches = 0;
    for (const card of cards) {
      card.hidden = filter.dataset.filter !== 'All products' && filter.dataset.filter !== card.dataset.category;
      if (!card.hidden) matches++;
    }
    status.textContent = matches + ' products shown';
  });
}
const mobileMenu = document.querySelector('.mobile');
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mobileMenu?.open) {
    mobileMenu.open = false;
    mobileMenu.querySelector('summary').focus();
  }
});
