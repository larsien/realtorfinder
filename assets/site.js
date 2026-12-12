import { resolveLocale } from './locale.mjs';

const current = new URL(location.href);
const page = document.body.dataset.page;
const html = document.documentElement;
const manual = current.searchParams.get('lang');
const { cc, lang } = resolveLocale(Intl.DateTimeFormat().resolvedOptions().timeZone || '',
  navigator.languages || [navigator.language], manual, html.lang);

if (lang !== html.lang) {
  try {
    const response = await fetch(new URL(`i18n/${page}${lang}.json?v=2`, import.meta.url));
    if (!response.ok) throw Error(response.status);
    const content = await response.json();
    const template = document.createElement('template');
    template.innerHTML = content.html;
    for (const tag of ['header', 'main', 'footer']) {
      document.querySelector(tag).replaceWith(template.content.querySelector(tag));
    }
    html.lang = lang;
    html.dir = content.dir;
    document.title = 'Agent SMS | ' + document.querySelector('h1').textContent;
    document.querySelector('meta[name="description"]').content = content.lead;
  } catch (error) {
    console.warn('Using the original page language', error);
  }
}

const languages = document.querySelector('.languages');
languages.hidden = false;
for (const a of languages.children) {
  const choice = new URL(current);
  choice.hash = '';
  if (a.dataset.lang) choice.searchParams.set('lang', a.dataset.lang);
  else choice.searchParams.delete('lang');
  a.href = choice.href;
  if (a.dataset.lang === html.lang) a.setAttribute('aria-current', 'true');
}
const platform = current.searchParams.get('platform');
for (const a of document.querySelectorAll('.regions a,.brand,footer a[href$="/unified/"]')) {
  const link = new URL(a.href);
  if (manual === lang && !a.classList.contains('boorini')) link.searchParams.set('lang', lang);
  if (platform === 'android' || platform === 'ios') link.searchParams.set('platform', platform);
  a.href = link.href;
}

// Keep the iPhone-specific page on iOS. Explicit links let visitors preview either platform.
const android = document.getElementById('android-screen');
if (android && (platform === 'android' || (platform !== 'ios' && /Android/i.test(navigator.userAgent)))) {
  document.querySelector('.zoom').remove();
  document.querySelector('.screenshot').replaceWith(android.content);
}

// A country URL always wins. Only the two global pages suggest a storefront.
if (page === '' || page === 'unified/') {
  const local = [...document.querySelectorAll('.regions a[data-code]')].find(a => a.dataset.code === cc);
  for (const badge of document.querySelectorAll('[data-store]')) {
    badge.href = local ? local.dataset[badge.dataset.store] : '#markets';
  }
  if (cc === 'kr' || html.lang === 'ko') {
    const korea = document.querySelector('.regions .boorini').cloneNode(true);
    document.querySelector('.pitch').append(korea);
  }
  if (local) {
    const country = document.querySelector('.choose').cloneNode(true);
    country.className = 'eyeline';
    country.querySelector('span').textContent = local.querySelector('span').textContent;
    document.querySelector('.eyeline').replaceWith(country);
    const screen = document.querySelector('.screenshot');
    screen.href = screen.href.replace(/\w+\.webp$/, cc + '.webp');
    for (const img of document.querySelectorAll('.screenshot img,.zoom img')) img.src = screen.href;
  }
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
  const heading = document.querySelector('.locale').getAttribute('aria-label');
  const choose = title.textContent;
  close.hidden = field.parentElement.hidden = false;
  close.onclick = () => dialog.close();
  field.oninput = () => {
    const q = normalize(field.value);
    for (const {link, search} of countries) link.hidden = !search.includes(q);
    markets.querySelector('[role=status]').hidden = links.some(link => !link.hidden);
  };
  function showMarkets(store) {
    const platform = {play:'Google Play', apple:'App Store'}[store];
    languages.hidden = Boolean(platform);
    title.textContent = platform ? platform + ' · ' + choose : heading;
    for (const {link,url} of countries) link.href = (platform && link.dataset[store]) || url;
    field.value = '';
    dialog.showModal();
    dialog.scrollTop = 0;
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
