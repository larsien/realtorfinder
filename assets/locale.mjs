// Time zones suggest a market without sending the visitor's IP to a location service.
const zones = {
  ae:'Dubai', ar:'Buenos_Aires Catamarca Cordoba Jujuy Mendoza Rosario',
  ba:'Sarajevo', bh:'Bahrain', co:'Bogota', cr:'Costa_Rica', do:'Santo_Domingo',
  eg:'Cairo', ge:'Tbilisi', gt:'Guatemala', hk:'Hong_Kong', hn:'Tegucigalpa',
  ke:'Nairobi', kh:'Phnom_Penh', lk:'Colombo', mm:'Rangoon Yangon',
  mx:'Mexico_City Cancun Chihuahua Ciudad_Juarez Hermosillo Matamoros Mazatlan Merida Monterrey Ojinaga Santa_Isabel Tijuana Bahia_Banderas Ensenada',
  ng:'Lagos', ni:'Managua', pa:'Panama', ph:'Manila', pk:'Karachi', py:'Asuncion',
  qa:'Qatar', sa:'Riyadh', sv:'El_Salvador', uy:'Montevideo', vn:'Saigon Ho_Chi_Minh'
};
const languages = {
  ar:'es', co:'es', cr:'es', do:'es', gt:'es', hn:'es', mx:'es', ni:'es', pa:'es', py:'es', sv:'es', uy:'es',
  ae:'ar', bh:'ar', eg:'ar', qa:'ar', sa:'ar', ba:'bs', ge:'ka', hk:'zh-Hant', ke:'en',
  kh:'km', lk:'si', mm:'my', ng:'en', ph:'fil', pk:'ur', vn:'vi'
};
export const labels = {
  en:'English', es:'Español', ar:'العربية', bs:'Bosanski', fil:'Filipino', ka:'ქართული',
  km:'ខ្មែរ', my:'မြန်မာ', si:'සිංහල', ur:'اردو', vi:'Tiếng Việt', 'zh-Hant':'繁體中文'
};

export function resolveLocale(zone, preferences, manual, fallback) {
  const city = zone.split('/').pop();
  const region = zone.startsWith('America/Argentina/') ? 'ar'
    : Object.keys(zones).find(cc => zones[cc].split(' ').includes(city));
  const locale = preferences.map(tag => {
    try { return new Intl.Locale(tag); } catch { return null; }
  }).filter(Boolean);
  const country = locale[0]?.region?.toLowerCase();
  const cc = region || (Object.hasOwn(languages, country) ? country : undefined);
  const supported = code => Object.hasOwn(labels, code);
  const browser = locale.map(l => l.language === 'zh' ? 'zh-Hant' : l.language).find(supported);
  return { cc, lang: supported(manual) ? manual : languages[cc] || browser || fallback };
}
