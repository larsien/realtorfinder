// Keep the iPhone-specific page on iOS. Explicit links let visitors preview either platform.
const android = document.getElementById('android-screen');
const platform = new URLSearchParams(location.search).get('platform');
if (android && (platform === 'android' || (platform !== 'ios' && /Android/i.test(navigator.userAgent)))) {
  document.querySelector('.zoom').remove();
  document.querySelector('.screenshot').replaceWith(android.content);
}

// The full screenshot also opens as a normal image if dialogs are unavailable.
const zoom = document.querySelector('.zoom');
if (zoom.showModal) {
  document.querySelector('.screenshot').addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    zoom.showModal();
  });
  zoom.addEventListener('click', () => zoom.close());
}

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
