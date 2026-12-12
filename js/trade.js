const filterBar = document.querySelector('.filters');
if (filterBar) {
  filterBar.hidden = false;
  const cards = document.querySelectorAll('[data-category]');
  const buttons = Array.from(filterBar.querySelectorAll('button'));
  const status = document.getElementById('result-count');

  function showCategory(category) {
    const selected = buttons.find(button => button.dataset.filter === category) || buttons[0];
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button === selected));
    }
    let matches = 0;
    for (const card of cards) {
      card.hidden = selected !== buttons[0] && card.dataset.category !== selected.dataset.filter;
      if (!card.hidden) matches++;
    }
    status.textContent = matches + ' products shown';
  }

  function restoreCategory() {
    showCategory(new URLSearchParams(location.search).get('family'));
  }
  filterBar.addEventListener('click', event => {
    const button = event.target.closest('[data-filter]');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    const url = new URL(location.href);
    if (button === buttons[0]) url.searchParams.delete('family');
    else url.searchParams.set('family', button.dataset.filter);
    history.replaceState(history.state, '', url);
    showCategory(button.dataset.filter);
  });
  window.addEventListener('pageshow', restoreCategory);
  restoreCategory();
}

const mobileMenu = document.querySelector('.mobile');
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mobileMenu?.open) {
    mobileMenu.open = false;
    mobileMenu.querySelector('summary').focus();
  }
});

const atlas = document.querySelector('.atlas-spread');
if (atlas) {
  const selector = atlas.querySelector('.atlas-selector');
  const result = atlas.querySelector('.atlas-result p');
  selector.hidden = false;
  selector.addEventListener('click', event => {
    const selected = event.target.closest('[data-ingredient]');
    if (!selected) return;
    for (const button of selector.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button === selected));
    }
    for (const point of atlas.querySelectorAll('.map-point')) {
      const families = point.dataset.families.split(' ');
      point.classList.toggle('muted-point', selected.dataset.ingredient !== 'all' &&
        !families.includes('desk') && !families.includes(selected.dataset.ingredient));
    }
    result.textContent = selected.dataset.origins;
  });
}
