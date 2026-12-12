// Build check: run `node build.mjs` first, then `node test.mjs`.
import { readFile, readdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { labels, resolveLocale } from './assets/locale.mjs';

const { baseUrl, markets } = JSON.parse(await readFile(new URL('./data/markets.json', import.meta.url)));
const BASE = baseUrl.replace(/\/$/, '');
const dist = new URL('./dist/', import.meta.url);
const read = (p) => readFile(new URL(p, dist), 'utf8');
const langBase = (m) => m.lang.split('-')[0];
const root = new URL(BASE).pathname;
const files = await readdir(new URL('assets/', dist), { recursive: true });
function checkLanding(html, cc = 'ke', iosOnly = false) {
  for (const id of ['how', 'faq', 'markets', 'download']) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  assert.ok(html.includes(`class="screenshot" href="${root}/assets/screens/${cc}.webp"`));
  assert.equal(html.split(`src="${root}/assets/screens/${cc}.webp"`).length, 3);
  if (iosOnly) {
    assert.ok(!html.includes('id="android-screen"'));
  } else {
    const android = html.match(/<template id="android-screen">([\s\S]*?)<\/template>/)[1];
    const path = `${root}/assets/screens/android/${cc}.webp`;
    assert.ok(android.includes(`href="${path}"`));
    assert.equal(android.split(`src="${path}"`).length, 3);
    assert.ok(android.includes('Android') && !android.includes('iPhone'));
  }
  assert.doesNotMatch(html, /demo\.webp|class="avatar|name="agent"|<textarea/);
  assert.doesNotMatch(html, /<select\b/);
  const header = html.match(/<header>([\s\S]*?)<\/header>/)[1];
  const chips = header.match(/<nav class="wrap languages"[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.deepEqual([...chips.matchAll(/data-lang="([^"]*)"/g)].map(m => m[1]), [...Object.keys(labels), '']);
  assert.equal(chips.match(/aria-current="true"/g)?.length, 1);
  assert.doesNotMatch(html, /boorini|부린이|한국어|South Korea|data-code="kr"|lang="ko"|lang=ko/i);
  assert.ok(!html.slice(html.indexOf('<main>')).includes('data-lang='));
  assert.equal((html.match(/data-code="/g) || []).length, 28);
  assert.ok(!html.includes('undefined'));
  assert.doesNotMatch(html, /href="(?:sms|smsto|tel):/);
  for (const [,file] of html.matchAll(/(?:src|href)="[^"]*?\/assets\/([^"]+)"/g)) {
    assert.ok(files.includes(file.split('?')[0]), file);
  }
}
let variants = 0;
async function checkTranslations(path, original) {
  assert.ok(original.includes(`data-page="${path}"`));
  const originalLang = original.match(/<html lang="([^"]+)"/)[1];
  const stores = html => html.match(/data-store="[^"]+" href="[^"]+"/g);
  for (const lang of Object.keys(labels)) {
    if (lang === originalLang) continue;
    const {html,dir,lead} = JSON.parse(await read(`assets/i18n/${path}${lang}.json`));
    assert.equal(dir, ['ar','ur'].includes(lang) ? 'rtl' : 'ltr');
    assert.ok(html.includes(lead) && html.includes(`lang="${lang}" dir="auto" aria-current="true"`));
    assert.deepEqual(stores(html), stores(original), path + lang);
    checkLanding(html, original.match(/screens\/(\w+)\.webp/)[1], path === 'unified/');
    variants++;
  }
}

const zones = {
  'America/Mexico_City':'es mx', 'America/Argentina/Salta':'es ar',
  'Asia/Dubai':'ar ae', 'Asia/Tbilisi':'ka ge', 'Asia/Hong_Kong':'zh-Hant hk',
  'Asia/Saigon':'vi vn', 'Asia/Ho_Chi_Minh':'vi vn', 'Asia/Yangon':'my mm', 'Asia/Rangoon':'my mm',
  'Europe/Sarajevo':'bs ba', 'Asia/Karachi':'ur pk', 'Asia/Manila':'fil ph',
  'Asia/Colombo':'si lk', 'Asia/Phnom_Penh':'km kh', 'Africa/Nairobi':'en ke'
};
for (const [zone,expected] of Object.entries(zones)) {
  const [lang, cc] = expected.split(' ');
  assert.deepEqual(resolveLocale(zone, ['en-US'], null, 'en'), {lang,cc});
}
assert.deepEqual(resolveLocale('Asia/Seoul', ['ko-KR'], 'ko', 'en'), {cc:undefined,lang:'en'});
assert.deepEqual(resolveLocale('Asia/Seoul', ['ko-KR'], 'es', 'en'), {cc:undefined,lang:'es'});
assert.equal(Object.keys(labels).length,12);
assert.doesNotMatch(await read('llms.txt'), /boorini|부린이|Korea/i);
assert.equal(resolveLocale('UTC', ['zh-HK'], null, 'en').lang, 'zh-Hant');
assert.equal(resolveLocale('UTC', ['fr','es'], '../ko', 'en').lang, 'es');
assert.equal(resolveLocale('UTC', ['fr'], '__proto__', 'es').lang, 'es');
assert.equal(resolveLocale('UTC', [], null, 'en').lang, 'en');
let countries = 0;

for (const m of markets) {
  // hub has the 3 market-level pages + one dir per country
  const entries = (await readdir(new URL(`./${m.id}/`, dist))).sort();
  for (const f of ['index.html', 'privacy.html', 'support.html']) assert.ok(entries.includes(f), `${m.id}/${f}`);

  const hub = await read(`${m.id}/index.html`);
  checkLanding(hub, m.countries[0].cc);
  await checkTranslations(`${m.id}/`, hub);
  // landing cluster on the hub: base lang + one per country + x-default -> hub
  assert.ok(hub.includes(`hreflang="${langBase(m)}" href="${BASE}/${m.id}/"`), `${m.id} hub generic hreflang`);
  const xdef = hub.match(/hreflang="x-default" href="([^"]+)"/)[1];
  assert.equal(xdef, `${BASE}/${m.id}/`, `${m.id} landing x-default -> hub`);
  assert.ok(hub.includes('"SoftwareApplication"'), `${m.id} hub JSON-LD`);

  for (const c of m.countries) {
    countries += 1;
    const cp = await read(`${m.id}/${c.cc}/index.html`);
    checkLanding(cp, c.cc);
    await checkTranslations(`${m.id}/${c.cc}/`, cp);
    const region = resolveLocale('UTC', ['en-' + c.cc], null, 'en');
    assert.equal(region.cc, c.cc);
    assert.ok(Object.hasOwn(labels, region.lang));
    const reg = `${langBase(m)}-${c.cc.toUpperCase()}`;
    assert.ok(cp.includes(`hreflang="${reg}" href="${BASE}/${m.id}/${c.cc}/"`), `${m.id}/${c.cc} self hreflang ${reg}`);
    assert.ok(cp.includes(`<link rel="canonical" href="${BASE}/${m.id}/${c.cc}/">`), `${m.id}/${c.cc} canonical`);
    assert.ok(cp.includes(`data-store="apple" href="https://apps.apple.com/${c.cc}/app/id6820800716`), `${m.id}/${c.cc} unified iOS link`);
    assert.ok(cp.includes(`data-store="play" href="https://play.google.com/store/apps/details?id=com.kahvilavalas.realtorfinder.${m.id}&amp;gl=${c.cc.toUpperCase()}`), `${m.id}/${c.cc} regional Android link`);
    assert.deepEqual([...new Set(cp.match(/apps\.apple\.com\/[^" ]*?id\d+/g))], [`apps.apple.com/${c.cc}/app/id6820800716`]);
    assert.ok(cp.includes('"areaServed"') && cp.includes(c.name), `${m.id}/${c.cc} areaServed`);
  }
  // support FAQPage
  assert.ok((await read(`${m.id}/support.html`)).includes('"FAQPage"'), `${m.id} FAQPage`);
}

// sitemap: root + 3 per market + 1 per country
const sm = await read('sitemap.xml');
assert.equal((sm.match(/<loc>/g) || []).length, 1 + markets.length * 3 + countries + 4, 'sitemap url count');
// llms.txt lists every app
const ll = await read('llms.txt');
for (const m of markets) assert.ok(ll.includes(`com.kahvilavalas.realtorfinder.${m.id}&`), `llms.txt ${m.id}`);

for (const file of ['index.html', 'privacy.html', 'support.html']) {
  const html = await read(`unified/${file}`);
  assert.ok(html.includes('/unified/ads-privacy.html'));
  assert.ok(!html.includes('undefined'));
}
assert.ok((await read('unified/privacy.html')).includes('country and interface language'));

const promo = await read('unified/index.html');
const home = await read('index.html');
checkLanding(home);
await checkTranslations('', home);
await checkTranslations('unified/', promo);
checkLanding(promo, 'ke', true);
assert.ok(promo.includes('<title>Agent SMS: Contact Realtors for iPhone</title>'));
assert.ok(home.includes('data-store="play" href="#markets"'));
assert.ok(home.includes('href="https://apps.apple.com/app/id6820800716"'));
assert.ok(promo.includes('https://apps.apple.com/app/id6820800716'));
assert.ok(promo.includes(`<link rel="canonical" href="${BASE}/unified/">`));
assert.ok(sm.includes(`<loc>${BASE}/unified/</loc>`));
assert.ok(home.includes(`href="${BASE}/unified/"`));
for (const m of markets) {
  for (const { cc } of m.countries) {
    for (const doc of [home,promo]) {
      const item = doc.match(new RegExp(`<a [^>]*data-code="${cc}"[^>]*>`))[0];
      assert.ok(item.includes(`href="${BASE}/${m.id}/${cc}/"`));
      assert.ok(item.includes(`data-play="https://play.google.com/store/apps/details?id=com.kahvilavalas.realtorfinder.${m.id}&amp;gl=${cc.toUpperCase()}"`));
    }
  }
}

const adPolicy = await read('unified/ads-privacy.html');
assert.ok(adPolicy.includes('Agent SMS: Contact Realtors'));
assert.ok(adPolicy.includes('optional rewarded ads'));
assert.ok(adPolicy.includes('two additional searches'));
assert.ok(adPolicy.includes('search while the ad plays'));
assert.ok(adPolicy.includes('loading screens'));
assert.ok(adPolicy.includes('Non-personalized ads still involve data processing'));
assert.ok(adPolicy.includes('Ad privacy choices'));

const pages = [...sm.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
assert.equal(new Set(pages).size, pages.length);
for (const url of pages) {
  const html = await read(url.slice(BASE.length + 1) + (url.endsWith('/') ? 'index.html' : ''));
  assert.ok(html.includes(`<link rel="canonical" href="${url}">`), url);
  assert.doesNotMatch(html, /noindex|undefined/);
  for (const [,data] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) JSON.parse(data);
}
console.log(`ok: ${markets.length} markets, ${countries} country pages, ${pages.length} canonical URLs, ${variants} translations`);
