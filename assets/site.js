// Local illustration only. No search requests, real contacts or SMS links.
const results = document.querySelector('#results');
const draft = document.querySelector('#draft');
const preview = document.querySelector('#preview');
const all = document.querySelector('#all');
const agents = [...document.querySelectorAll('[name=agent]')];
const found = results.querySelector('.found b');
const initialCount = found.textContent;
const selected = () => agents.filter(box => box.checked && !box.disabled);

function updateSelection() {
  const count = selected().length;
  const available = agents.filter(box => !box.disabled).length;
  all.indeterminate = count > 0 && count < available;
  all.checked = count === available;
  preview.disabled = count === 0;
  const {text, single, none} = preview.dataset;
  preview.querySelector('span').textContent = count === 0 ? none
    : count === 1 ? single : count === 2 && document.documentElement.lang === 'ar'
    ? 'مراسلة وسيطين' : text.replace('#', count);
}
results.addEventListener('change', ({target}) => {
  if (target.matches('select')) {
    const narrow = target.selectedIndex === 1;
    agents.forEach((box,i) => {
      box.closest('label').hidden = box.disabled = narrow && (i === 0 || i === 3);
      box.checked = !box.disabled;
    });
    found.textContent = narrow
      ? (document.documentElement.lang === 'ar' ? 'وسيطان' : initialCount.replace('4','2'))
      : initialCount;
  } else if (target === all) {
    agents.forEach(box => box.checked = !box.disabled && all.checked);
  }
  updateSelection();
});
preview.addEventListener('click', () => {
  draft.querySelector('p').textContent = selected().map(box => box.value).join(', ');
  results.hidden = true;
  draft.hidden = false;
  draft.querySelector('h3').focus({preventScroll:true});
});
document.querySelector('#back').addEventListener('click', () => {
  draft.hidden = true;
  results.hidden = false;
  preview.focus({preventScroll:true});
});
updateSelection();

const menu = document.querySelector('.menu');
menu.hidden = false;
menu.onclick = () => {
  const open = menu.getAttribute('aria-expanded') === 'false';
  menu.setAttribute('aria-expanded', open);
  if (open) document.querySelector('#navigation a').focus({preventScroll:true});
};
document.querySelector('header nav').onclick = () => menu.setAttribute('aria-expanded', 'false');
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    menu.setAttribute('aria-expanded', 'false');
    menu.focus();
  }
});

// Keep the directory and store links usable as ordinary anchors without JS.
const markets = document.querySelector('#markets');
if (typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal) {
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-labelledby', 'choose');
  document.body.append(dialog);
  dialog.append(markets);
  const close = markets.querySelector('button');
  const field = markets.querySelector('input');
  const list = markets.querySelector('.regions');
  const links = [...list.children];
  const normalize = str => str.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
  const aliases = {ae:'UAE', sa:'KSA', ba:'BiH', hk:'Hong Kong'};
  const countries = links.map(link => ({
    link, url:link.href, search:normalize([link.textContent, link.dataset.local, link.dataset.code, aliases[link.dataset.code]].join(' '))
  }));
  const title = markets.querySelector('h2');
  const heading = title.textContent;
  close.hidden = field.parentElement.hidden = false;
  close.onclick = () => dialog.close();
  field.oninput = () => {
    const q = normalize(field.value);
    for (const {link, search} of countries) link.hidden = !search.includes(q);
    markets.querySelector('[role=status]').hidden = links.some(link => !link.hidden);
    list.scrollTop = 0;
  };
  function showMarkets(store) {
    const platform = {play:'Google Play', apple:'App Store'}[store];
    title.textContent = platform ? platform + ' · ' + heading : heading;
    for (const {link,url} of countries) link.href = platform ? link.dataset[store] : url;
    field.value = '';
    dialog.showModal();
    field.oninput();
  }
  for (const a of document.querySelectorAll('a[href="#markets"]')) {
    a.addEventListener('click', event => {
      event.preventDefault();
      showMarkets(a.dataset.store);
    });
  }
  if (location.hash === '#markets') showMarkets();
}
