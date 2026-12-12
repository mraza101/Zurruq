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

const atlasSelect = document.getElementById('atlas-family');
if (atlasSelect) {
  const atlas = atlasSelect.closest('.atlas');
  const caption = atlas.querySelector('.atlas-caption');
  const initialCaption = caption.textContent;
  atlasSelect.parentElement.hidden = false;
  function highlightOrigins() {
    const family = atlasSelect.value;
    for (const pin of atlas.querySelectorAll('.atlas-pin')) {
      const families = pin.dataset.families.split(' ');
      pin.classList.toggle('dim', family !== 'all' && !families.includes(family) && !families.includes('desk'));
    }
    caption.textContent = atlasSelect.selectedOptions[0].dataset.origins || initialCaption;
  }
  atlasSelect.addEventListener('change', highlightOrigins);
  highlightOrigins();
}
