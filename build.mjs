// Static multi-locale site generator for Realtor Finder.
// `node build.mjs` -> dist/. Per market: a hub /<id>/ + privacy + support, and a
// per-country landing /<id>/<cc>/. hreflang: privacy/support cluster across markets;
// each market's landing (hub + its country pages) is its own reciprocal cluster
// (hub = base language, country = language-REGION). Plus sitemap/robots/llms.txt +
// JSON-LD, so Google and AI engines index & cite every country and language.
//
// Bodies/FAQ/nav/privacy/support are localized per base language via STR (en/es/vi/zh/ar/bs);
// en is the fallback for the English markets (ph/kh/mm/lk/pk/af/ka). The root picker stays English.
import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';

const { baseUrl, contactEmail, markets } = JSON.parse(
  await readFile(new URL('./data/markets.json', import.meta.url)),
);
const BASE = baseUrl.replace(/\/$/, '');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const iosAppId = '6820800716';
const appUrl = (cc) => `https://apps.apple.com/${cc}/app/id${iosAppId}`;
const playUrl = (market, cc) => `https://play.google.com/store/apps/details?id=com.kahvilavalas.realtorfinder.${market}&gl=${cc.toUpperCase()}`;
const ld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`;
const ORG = { '@type': 'Organization', name: 'kahvilavalas', url: `${BASE}/`, email: contactEmail };
const langBase = (m) => m.lang.split('-')[0]; // zh-Hant -> zh, es -> es
const countryHreflang = (m, c) => `${langBase(m)}-${c.cc.toUpperCase()}`;

// --- UI/body strings per base language. en is the fallback; ph/kh/mm/lk/pk/af/ka use it. ---
const STR = {
  en: {
    cta: 'Download on the App Store',
    title: ['Find local agents.', 'Send one text.'],
    lead: 'Search real estate listings by area, choose your agents, and text them all at once from your phone.',
    get: 'Get the app', countries: 'Countries', howH: 'How it works', chooseCountry: 'Choose a country or region',
    free: 'Free download', signup: 'No sign-up', menu: 'Menu', close: 'Close', empty: 'No matching country or region.',
    steps: ['Search an area', 'Choose your agents', 'Review and send'],
    details: ['Pick a city or neighborhood to find agents on public property listings.', 'Keep everyone selected or pick just the agents you want to contact.', 'Your messaging app opens with eligible numbers filled in. You write the text and tap Send.'],
    stores: 'One iPhone app covers all 28 countries and regions. On Android, choose your country to get the right app on Google Play.',
    demo: 'Demo', select: 'Select all', found: '4 agents found', text: 'Text # agents', single: 'Text 1 agent', none: 'Select an agent',
    example: 'Fictional contacts · No SMS will be sent', preview: 'SMS preview', back: 'Back to agents',
    message: 'Hi! I’m looking for a two-bedroom apartment. Do you have any viewings this weekend?',
    units: ['2-bedroom condo', 'Studio apartment', '3-bedroom home', '1-bedroom apartment'],
    stored: 'The app keeps results and contact details in memory only. Listing sites receive search requests and Google processes data for ads. See the privacy policy for details.',
    scope: 'On iPhone, use the globe to change your country or language. On Android, choose the regional app for',
    options: ['Can I call or use WhatsApp?', 'You can call or message an individual agent where supported. Options vary by listing and country. Group texting uses eligible mobile numbers. Check your messaging settings before sending, as a group chat may reveal numbers to other recipients.'],
    navHome: 'Home', navPrivacy: 'Privacy', navSupport: 'Support', navAll: 'All regions',
    privTitle: 'Privacy Policy', updated: 'last updated', questions: 'Questions:',
    privLead: (a) => `<strong>${esc(a)} collects no data.</strong> The app stores nothing on our servers and we do not operate any backend that receives your information.`,
    locH: 'Location', locP: 'If you grant location permission, your approximate or precise location is used <strong>on your device only</strong>, to pre-select the nearest supported search area. It is never transmitted to us.',
    listH: 'Listings & contact', listP: "Searches fetch publicly available listings from third-party real-estate portals over HTTPS. When you choose to contact agents, the app opens your device's default Messages, phone, or messaging app with the recipients pre-filled. Messages are sent by you, from your device. The app does not send on your behalf and does not save contacts.",
    trackH: 'No tracking, no ads', trackP: 'The app contains no advertising SDKs, no analytics, and no third-party trackers.', contactH: 'Contact',
    supportWord: 'Support',
    faqH: 'FAQ', helpLine: (e) => `Email <a href="mailto:${e}">${e}</a> and we'll help.`,
    freeTail: 'Free to download, no account required.',
    ldDesc: (w) => `Search listings by area and contact several agents at once in ${w}. No account required.`,
    faq(w) { return [
      ['Do I need an account?', 'No. There is no login or sign-up.'],
      ['Is it free?', 'Yes, it is free to download and includes ads.'],
      ['Is my data stored?', this.stored],
      ['Who sends the messages?', 'You do, from your own device. The app only pre-fills them.'],
      ['Which area does this cover?', `${this.scope} ${w}.`],
      ['How do I contact several agents at once?', 'Select the agents you want from the search results; the app opens your default Messages app with all their numbers pre-filled (group SMS).'],
    ]; },
  },
  es: {
    cta: 'Descárgala en el App Store',
    title: ['Elige agentes.', 'Un solo SMS.'],
    lead: 'Busca anuncios inmobiliarios por zona, elige a los agentes y envíales un solo mensaje desde tu teléfono.',
    get: 'Descargar', countries: 'Países', howH: 'Cómo funciona', chooseCountry: 'Elige tu país o región',
    free: 'Descarga gratuita', signup: 'Sin registro', menu: 'Menú', close: 'Cerrar', empty: 'No hay coincidencias.',
    steps: ['Busca una zona', 'Elige a los agentes', 'Revisa y envía'],
    details: ['Elige una ciudad o un barrio para ver agentes de anuncios inmobiliarios públicos.', 'Mantén la selección completa o elige solo a quienes quieras contactar.', 'La app de mensajes se abre con los números compatibles. Tú escribes y envías el mensaje.'],
    stores: 'Una sola app para iPhone cubre los 28 países y regiones. En Android, elige tu país para descargar la app regional de Google Play.',
    demo: 'Demo', select: 'Todos', found: '4 agentes', text: 'SMS a # agentes', single: 'SMS a 1 agente', none: 'Elige un agente',
    example: 'Datos ficticios · No se enviará ningún SMS', preview: 'Vista previa del SMS', back: 'Volver a los agentes',
    message: '¡Hola! Busco un apartamento de dos habitaciones. ¿Podría visitarlo este fin de semana?',
    units: ['Piso de 2 habitaciones', 'Estudio', 'Casa de 3 habitaciones', 'Piso de 1 habitación'],
    stored: 'La app solo conserva en memoria los resultados y los datos de contacto. Los portales reciben tus búsquedas y Google procesa datos para los anuncios. Consulta la política de privacidad.',
    scope: 'En iPhone, pulsa el globo para cambiar de país o idioma. En Android, elige la app regional para',
    options: ['¿Puedo llamar o usar WhatsApp?', 'Según el anuncio y el país puedes llamar o escribir a un agente. El SMS grupal usa números móviles compatibles. Revisa los ajustes, ya que un chat grupal puede mostrar los números a los demás.'],
    navHome: 'Inicio', navPrivacy: 'Privacidad', navSupport: 'Soporte', navAll: 'Todas las regiones',
    privTitle: 'Política de privacidad', updated: 'última actualización', questions: 'Preguntas:',
    privLead: (a) => `<strong>${esc(a)} no recopila ningún dato.</strong> La app no almacena nada en nuestros servidores y no operamos ningún backend que reciba tu información.`,
    locH: 'Ubicación', locP: 'Si concedes permiso de ubicación, tu ubicación aproximada o precisa se usa <strong>solo en tu dispositivo</strong>, para preseleccionar la zona de búsqueda compatible más cercana. Nunca se nos transmite.',
    listH: 'Anuncios y contacto', listP: 'Las búsquedas obtienen anuncios disponibles públicamente de portales inmobiliarios de terceros mediante HTTPS. Cuando decides contactar con agentes, la app abre la app de mensajes, teléfono o mensajería de tu dispositivo con los destinatarios ya rellenados. Los mensajes los envías tú, desde tu dispositivo. La app no envía en tu nombre ni guarda contactos.',
    trackH: 'Sin seguimiento, sin anuncios', trackP: 'La app no contiene SDK de publicidad, ni analíticas, ni rastreadores de terceros.', contactH: 'Contacto',
    supportWord: 'Soporte',
    faqH: 'Preguntas frecuentes', helpLine: (e) => `Escríbenos a <a href="mailto:${e}">${e}</a> y te ayudaremos.`,
    freeTail: 'Descarga gratis, sin necesidad de cuenta.',
    ldDesc: (w) => `Busca anuncios por zona y contacta con varios agentes a la vez en ${w}. Sin cuenta.`,
    faq(w) { return [
      ['¿Necesito una cuenta?', 'No. No hay inicio de sesión ni registro.'],
      ['¿Es gratis?', 'Sí, es gratis e incluye anuncios.'],
      ['¿Se guardan mis datos?', this.stored],
      ['¿Quién envía los mensajes?', 'Tú, desde tu propio dispositivo. La app solo los rellena.'],
      ['¿Qué zona cubre?', `${this.scope} ${w}.`],
      ['¿Cómo contacto con varios agentes a la vez?', 'Selecciona los agentes que quieras en los resultados; la app abre tu app de mensajes con todos sus números ya rellenados (SMS grupal).'],
    ]; },
  },
  vi: {
    cta: 'Tải trên App Store',
    title: ['Tìm môi giới.', 'Gửi một SMS.'],
    lead: 'Tìm tin bất động sản theo khu vực, chọn môi giới và nhắn cho nhiều người cùng lúc từ điện thoại.',
    get: 'Tải ứng dụng', countries: 'Quốc gia', howH: 'Cách sử dụng', chooseCountry: 'Chọn quốc gia hoặc khu vực',
    free: 'Tải miễn phí', signup: 'Không cần đăng ký', menu: 'Menu', close: 'Đóng', empty: 'Không có kết quả.',
    steps: ['Tìm khu vực', 'Chọn môi giới', 'Kiểm tra và gửi'],
    details: ['Chọn thành phố hoặc khu vực để tìm môi giới từ tin bất động sản công khai.', 'Giữ toàn bộ danh sách hoặc chỉ chọn những người bạn muốn liên hệ.', 'Ứng dụng tin nhắn mở với các số phù hợp đã điền sẵn. Bạn tự soạn và gửi tin.'],
    stores: 'Một ứng dụng iPhone hỗ trợ 28 quốc gia và khu vực. Trên Android, chọn quốc gia để tải ứng dụng phù hợp trên Google Play.',
    demo: 'Ví dụ', select: 'Chọn hết', found: '4 môi giới', text: 'Nhắn # môi giới', single: 'Nhắn 1 môi giới', none: 'Chọn môi giới',
    example: 'Dữ liệu mẫu · Không gửi tin thật', preview: 'Xem trước SMS', back: 'Quay lại danh sách',
    message: 'Chào bạn! Tôi đang tìm căn hộ hai phòng ngủ. Cuối tuần này có thể xem nhà không?',
    units: ['Căn hộ 2 phòng ngủ', 'Căn hộ studio', 'Nhà 3 phòng ngủ', 'Căn hộ 1 phòng ngủ'],
    stored: 'Ứng dụng chỉ giữ kết quả và liên hệ trong bộ nhớ tạm. Trang đăng tin nhận yêu cầu tìm kiếm và Google xử lý dữ liệu quảng cáo. Xem chính sách quyền riêng tư.',
    scope: 'Trên iPhone, nhấn biểu tượng quả địa cầu để đổi quốc gia hoặc ngôn ngữ. Trên Android, chọn ứng dụng cho',
    options: ['Có thể gọi hoặc dùng Zalo không?', 'Tùy theo tin đăng và quốc gia, bạn có thể gọi hoặc nhắn riêng. SMS nhóm chỉ dùng số di động phù hợp. Kiểm tra cài đặt vì người trong nhóm có thể thấy số của nhau.'],
    navHome: 'Trang chủ', navPrivacy: 'Quyền riêng tư', navSupport: 'Hỗ trợ', navAll: 'Tất cả khu vực',
    privTitle: 'Chính sách quyền riêng tư', updated: 'cập nhật lần cuối', questions: 'Thắc mắc:',
    privLead: (a) => `<strong>${esc(a)} không thu thập dữ liệu.</strong> Ứng dụng không lưu gì trên máy chủ của chúng tôi và chúng tôi không vận hành máy chủ nào nhận thông tin của bạn.`,
    locH: 'Vị trí', locP: 'Nếu bạn cấp quyền vị trí, vị trí gần đúng hoặc chính xác của bạn chỉ được dùng <strong>trên thiết bị của bạn</strong>, để chọn sẵn khu vực tìm kiếm được hỗ trợ gần nhất. Nó không bao giờ được gửi cho chúng tôi.',
    listH: 'Tin đăng & liên hệ', listP: 'Tìm kiếm lấy tin đăng công khai từ các cổng bất động sản bên thứ ba qua HTTPS. Khi bạn chọn liên hệ môi giới, ứng dụng mở app Tin nhắn / điện thoại / nhắn tin mặc định với người nhận đã điền sẵn. Tin nhắn do bạn gửi, từ thiết bị của bạn. Ứng dụng không gửi thay bạn và không lưu danh bạ.',
    trackH: 'Không theo dõi, không quảng cáo', trackP: 'Ứng dụng không có SDK quảng cáo, không phân tích, không trình theo dõi bên thứ ba.', contactH: 'Liên hệ',
    supportWord: 'Hỗ trợ',
    faqH: 'Câu hỏi thường gặp', helpLine: (e) => `Gửi email tới <a href="mailto:${e}">${e}</a> và chúng tôi sẽ hỗ trợ.`,
    freeTail: 'Tải miễn phí, không cần tài khoản.',
    ldDesc: (w) => `Tìm tin theo khu vực và liên hệ nhiều môi giới cùng lúc tại ${w}. Không tài khoản.`,
    faq(w) { return [
      ['Tôi có cần tài khoản không?', 'Không. Không có đăng nhập hay đăng ký.'],
      ['Có miễn phí không?', 'Có, tải miễn phí và có quảng cáo.'],
      ['Dữ liệu của tôi có được lưu không?', this.stored],
      ['Ai gửi tin nhắn?', 'Bạn, từ thiết bị của mình. Ứng dụng chỉ điền sẵn.'],
      ['Ứng dụng phủ khu vực nào?', `${this.scope} ${w}.`],
      ['Làm sao liên hệ nhiều môi giới cùng lúc?', 'Chọn các môi giới bạn muốn từ kết quả; ứng dụng mở app Tin nhắn mặc định với tất cả số đã điền sẵn (SMS nhóm).'],
    ]; },
  },
  zh: {
    cta: '在 App Store 下載',
    title: ['尋找地產代理', '一個短訊聯絡多人'],
    lead: '按地區搜尋公開樓盤，選擇合適的代理，直接用手機一次過傳送短訊。',
    get: '下載應用程式', countries: '支援地區', howH: '使用方法', chooseCountry: '選擇國家或地區',
    free: '免費下載', signup: '毋須註冊', menu: '選單', close: '關閉', empty: '找不到符合的地區。',
    steps: ['搜尋地區', '選擇代理', '確認及傳送'],
    details: ['選擇城市或地區，尋找公開樓盤的代理。', '保留全部已選項目，或只選擇想聯絡的代理。', '手機的訊息程式會自動填入適用的號碼，由你撰寫及傳送短訊。'],
    stores: '一個 iPhone 應用程式支援 28 個國家及地區。Android 用戶可選擇所在地區，從 Google Play 下載相應的應用程式。',
    demo: '示範', select: '全選', found: '找到 4 位代理', text: '傳短訊給 # 位代理', single: '傳短訊給 1 位代理', none: '選擇代理',
    example: '示例聯絡人 · 不會傳送短訊', preview: '短訊預覽', back: '返回代理名單',
    message: '你好！我正在找兩房單位，今個週末可以睇樓嗎？',
    units: ['兩房單位', '開放式單位', '三房住宅', '一房單位'],
    stored: '應用程式只在記憶體暫存結果及聯絡資料。樓盤網站會收到搜尋要求，Google 會處理廣告數據。詳情請參閱私隱政策。',
    scope: '在 iPhone 上點按地球圖示即可更改國家或語言。Android 用戶請選擇適用於以下地區的應用程式：',
    options: ['可否致電或使用 WhatsApp？', '視乎樓盤及地區，你可致電或個別傳訊息給代理。群組短訊只適用於合資格的手機號碼。請先檢查設定，群組成員或會看到其他人的電話號碼。'],
    navHome: '首頁', navPrivacy: '私隱', navSupport: '支援', navAll: '所有地區',
    privTitle: '私隱政策', updated: '最後更新', questions: '查詢：',
    privLead: (a) => `<strong>${esc(a)} 不收集任何資料。</strong>應用程式不會在我們的伺服器儲存任何東西，我們亦沒有任何接收你資料的後端。`,
    locH: '位置', locP: '若你授予位置權限，你的大概或精確位置只會<strong>在你的裝置上</strong>使用，用來預先選取最近的支援搜尋地區。絕不會傳送給我們。',
    listH: '放盤與聯絡', listP: '搜尋會透過 HTTPS 從第三方房地產平台取得公開放盤。當你選擇聯絡代理時，應用程式會開啟你裝置的預設訊息、電話或通訊程式，並預先填入收件人。訊息由你用自己的裝置發送。應用程式不會代你發送，也不會儲存聯絡人。',
    trackH: '無追蹤、無廣告', trackP: '應用程式不含廣告 SDK、分析工具或第三方追蹤器。', contactH: '聯絡',
    supportWord: '支援',
    faqH: '常見問題', helpLine: (e) => `電郵至 <a href="mailto:${e}">${e}</a>，我們樂意協助。`,
    freeTail: '免費下載，無需帳戶。',
    ldDesc: (w) => `按地區搜尋放盤，一次過聯絡多位代理（${w}）。無需帳戶。`,
    faq(w) { return [
      ['需要帳戶嗎？', '不需要。沒有登入或註冊。'],
      ['免費嗎？', '是，免費下載，包含廣告。'],
      ['會儲存我的資料嗎？', this.stored],
      ['訊息由誰發送？', '由你用自己的裝置發送。應用程式只負責預先填入。'],
      ['覆蓋哪個地區？', `${this.scope} ${w}.`],
      ['如何一次過聯絡多位代理？', '從搜尋結果中揀選你想聯絡的代理；應用程式會開啟你的預設訊息程式，並填入所有號碼（群組 SMS）。'],
    ]; },
  },
  ar: {
    cta: 'حمّله من App Store',
    title: ['اختر الوسطاء.', 'أرسل رسالة واحدة.'],
    lead: 'ابحث في إعلانات العقارات حسب المنطقة واختر الوسطاء وراسلهم معًا من هاتفك.',
    get: 'تنزيل التطبيق', countries: 'الدول', howH: 'كيف يعمل التطبيق؟', chooseCountry: 'اختر بلدًا أو منطقة',
    free: 'تنزيل مجاني', signup: 'بدون تسجيل', menu: 'القائمة', close: 'إغلاق', empty: 'لا توجد نتائج مطابقة.',
    steps: ['ابحث عن منطقة', 'اختر الوسطاء', 'راجع الرسالة وأرسلها'],
    details: ['اختر المدينة أو الحي للعثور على وسطاء من إعلانات العقارات العامة.', 'اترك الجميع محددين أو اختر فقط من تريد التواصل معهم.', 'يفتح تطبيق الرسائل بالأرقام المؤهلة. تكتب الرسالة بنفسك وتضغط على زر الإرسال.'],
    stores: 'تطبيق واحد على iPhone يغطي 28 بلدًا ومنطقة. على Android اختر بلدك لتنزيل التطبيق المناسب من Google Play.',
    demo: 'مثال', select: 'تحديد الكل', found: '٤ وسطاء', text: 'مراسلة # وسطاء', single: 'مراسلة وسيط واحد', none: 'اختر وسيطًا',
    example: 'جهات اتصال تجريبية · لن تُرسل أي رسالة', preview: 'معاينة الرسالة', back: 'العودة إلى القائمة',
    message: 'مرحبًا، أبحث عن شقة بغرفتي نوم. هل يمكنني معاينتها في عطلة نهاية الأسبوع؟',
    units: ['شقة بغرفتي نوم', 'استوديو', 'منزل بثلاث غرف', 'شقة بغرفة واحدة'],
    stored: 'تُحفظ النتائج وبيانات الاتصال في الذاكرة مؤقتًا فقط. تتلقى مواقع العقارات طلبات البحث وتعالج Google بيانات الإعلانات. راجع سياسة الخصوصية.',
    scope: 'على iPhone اضغط على رمز الكرة الأرضية لتغيير البلد أو اللغة. على Android اختر التطبيق المخصص لهذه المنطقة',
    options: ['هل يمكنني الاتصال أو استخدام واتساب؟', 'حسب البلد والإعلان، يمكنك الاتصال أو مراسلة وسيط واحد. تقتصر الرسائل الجماعية على أرقام المحمول المؤهلة. تحقق من الإعدادات فقد يرى المستلمون أرقام بعضهم.'],
    navHome: 'الرئيسية', navPrivacy: 'الخصوصية', navSupport: 'الدعم', navAll: 'كل المناطق',
    privTitle: 'سياسة الخصوصية', updated: 'آخر تحديث', questions: 'للاستفسارات:',
    privLead: (a) => `<strong>${esc(a)} لا يجمع أي بيانات.</strong> لا يخزّن التطبيق أي شيء على خوادمنا ولا نشغّل أي خادم خلفي يستقبل معلوماتك.`,
    locH: 'الموقع', locP: 'إذا منحت إذن الموقع، يُستخدم موقعك التقريبي أو الدقيق <strong>على جهازك فقط</strong>، لاختيار أقرب منطقة بحث مدعومة مسبقًا. ولا يُرسَل إلينا أبدًا.',
    listH: 'العقارات والتواصل', listP: 'تجلب عمليات البحث عقارات متاحة للعموم من بوابات عقارية تابعة لأطراف ثالثة عبر HTTPS. وعندما تختار التواصل مع الوسطاء، يفتح التطبيق تطبيق الرسائل أو الهاتف الافتراضي في جهازك مع المستلمين معبأين مسبقًا. الرسائل تُرسَل منك، من جهازك. لا يرسل التطبيق نيابة عنك ولا يحفظ جهات الاتصال.',
    trackH: 'بلا تتبع، بلا إعلانات', trackP: 'لا يحتوي التطبيق على أي حزم إعلانات أو تحليلات أو أدوات تتبع تابعة لأطراف ثالثة.', contactH: 'اتصل بنا',
    supportWord: 'الدعم',
    faqH: 'الأسئلة الشائعة', helpLine: (e) => `راسلنا على <a href="mailto:${e}">${e}</a> وسنساعدك.`,
    freeTail: 'تنزيل مجاني، لا يلزم إنشاء حساب.',
    ldDesc: (w) => `ابحث عن العقارات حسب المنطقة وتواصل مع عدة وسطاء دفعة واحدة في ${w}. بدون حساب.`,
    faq(w) { return [
      ['هل أحتاج إلى حساب؟', 'لا. لا يوجد تسجيل دخول أو اشتراك.'],
      ['هل هو مجاني؟', 'نعم، التنزيل مجاني ويتضمن إعلانات.'],
      ['هل تُخزَّن بياناتي؟', this.stored],
      ['من يرسل الرسائل؟', 'أنت، من جهازك. التطبيق يعبّئها فقط.'],
      ['أي منطقة يغطيها؟', `${this.scope} ${w}.`],
      ['كيف أتواصل مع عدة وسطاء دفعة واحدة؟', 'اختر الوسطاء الذين تريدهم من نتائج البحث؛ يفتح التطبيق تطبيق الرسائل الافتراضي مع كل أرقامهم معبأة (رسالة SMS جماعية).'],
    ]; },
  },
  bs: {
    cta: 'Preuzmi na App Store',
    title: ['Pronađite agente.', 'Pošaljite jedan SMS.'],
    lead: 'Pretražite oglase za nekretnine po području, odaberite agente i pošaljite im jednu poruku s telefona.',
    get: 'Preuzmite', countries: 'Zemlje', howH: 'Kako radi', chooseCountry: 'Odaberite zemlju ili regiju',
    free: 'Besplatno preuzimanje', signup: 'Bez prijave', menu: 'Meni', close: 'Zatvori', empty: 'Nema rezultata.',
    steps: ['Potražite područje', 'Odaberite agente', 'Provjerite i pošaljite'],
    details: ['Odaberite grad ili naselje i pronađite agente u javnim oglasima za nekretnine.', 'Zadržite sve označene agente ili odaberite samo one koje želite kontaktirati.', 'Aplikacija za poruke otvara se s odgovarajućim brojevima. Vi pišete i šaljete poruku.'],
    stores: 'Jedna aplikacija za iPhone pokriva 28 zemalja i regija. Na Androidu odaberite zemlju i preuzmite odgovarajuću aplikaciju na Google Playu.',
    demo: 'Demo', select: 'Svi', found: '4 agenta', text: 'SMS za # agenta', single: 'SMS za 1 agenta', none: 'Odaberite agenta',
    example: 'Primjer kontakata · SMS se ne šalje', preview: 'Pregled SMS-a', back: 'Nazad na agente',
    message: 'Zdravo! Tražim stan s dvije spavaće sobe. Mogu li ga pogledati ovog vikenda?',
    units: ['Stan s dvije sobe', 'Garsonjera', 'Kuća s tri sobe', 'Jednosoban stan'],
    stored: 'Aplikacija privremeno čuva rezultate i kontakte u memoriji. Portali primaju upite, a Google obrađuje podatke za oglase. Pogledajte politiku privatnosti.',
    scope: 'Na iPhoneu dodirnite globus za promjenu zemlje ili jezika. Na Androidu odaberite regionalnu aplikaciju za',
    options: ['Mogu li pozvati jednog agenta?', 'Pozivi i pojedinačne poruke zavise od oglasa i zemlje. Grupni SMS koristi podržane mobilne brojeve. Provjerite postavke jer članovi grupe mogu vidjeti brojeve ostalih.'],
    navHome: 'Početna', navPrivacy: 'Privatnost', navSupport: 'Podrška', navAll: 'Sve regije',
    privTitle: 'Politika privatnosti', updated: 'posljednje ažuriranje', questions: 'Pitanja:',
    privLead: (a) => `<strong>${esc(a)} ne prikuplja podatke.</strong> Aplikacija ne pohranjuje ništa na našim serverima i ne koristimo nikakav backend koji prima vaše podatke.`,
    locH: 'Lokacija', locP: 'Ako date dozvolu za lokaciju, vaša približna ili tačna lokacija koristi se <strong>samo na vašem uređaju</strong>, za predodabir najbliže podržane oblasti pretrage. Nikada se ne prenosi nama.',
    listH: 'Oglasi i kontakt', listP: 'Pretrage dohvaćaju javno dostupne oglase s portala za nekretnine trećih strana putem HTTPS-a. Kada odlučite kontaktirati agente, aplikacija otvara zadanu aplikaciju za poruke, telefon ili razmjenu poruka s već unesenim primaocima. Poruke šaljete vi, sa svog uređaja. Aplikacija ne šalje u vaše ime i ne pohranjuje kontakte.',
    trackH: 'Bez praćenja, bez reklama', trackP: 'Aplikacija ne sadrži reklamne SDK-ove, analitiku ni pratioce trećih strana.', contactH: 'Kontakt',
    supportWord: 'Podrška',
    faqH: 'Česta pitanja', helpLine: (e) => `Pišite na <a href="mailto:${e}">${e}</a> i pomoći ćemo.`,
    freeTail: 'Besplatno preuzimanje, bez naloga.',
    ldDesc: (w) => `Pretražujte oglase po području i kontaktirajte više agenata odjednom u ${w}. Bez naloga.`,
    faq(w) { return [
      ['Trebam li nalog?', 'Ne. Nema prijave ni registracije.'],
      ['Je li besplatno?', 'Da, preuzimanje je besplatno i aplikacija prikazuje reklame.'],
      ['Pohranjuju li se moji podaci?', this.stored],
      ['Ko šalje poruke?', 'Vi, sa svog uređaja. Aplikacija ih samo popunjava.'],
      ['Koje područje pokriva?', `${this.scope} ${w}.`],
      ['Kako kontaktirati više agenata odjednom?', 'Odaberite agente koje želite iz rezultata; aplikacija otvara zadanu aplikaciju za poruke sa svim brojevima (grupni SMS).'],
    ]; },
  },
};
const tr = (m) => STR[langBase(m)] || STR.en;

// privacy/support cluster: one page per market, across all markets. x-default -> English (af).
function alternates(kind) {
  const path = (m) => `${BASE}/${m.id}/${kind ? kind + '.html' : ''}`;
  const links = markets.map((m) => `  <link rel="alternate" hreflang="${m.hreflang}" href="${path(m)}">`);
  links.push(`  <link rel="alternate" hreflang="x-default" href="${BASE}/af/${kind}.html">`);
  return links.join('\n');
}

// landing cluster for ONE market: its hub + every country page, reciprocal. x-default -> hub.
function landingAlternates(m) {
  const links = [`  <link rel="alternate" hreflang="${langBase(m)}" href="${BASE}/${m.id}/">`];
  for (const c of m.countries) {
    links.push(`  <link rel="alternate" hreflang="${countryHreflang(m, c)}" href="${BASE}/${m.id}/${c.cc}/">`);
  }
  links.push(`  <link rel="alternate" hreflang="x-default" href="${BASE}/${m.id}/">`);
  return links.join('\n');
}

function head({ m, title, desc, canonical, alt, jsonld }) {
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}">
<meta name="twitter:card" content="summary">
${alt}
${jsonld ? jsonld.map(ld).join('\n') : ''}`;
}

const assets = new URL('./assets/', import.meta.url);
const unified = { id: 'unified', lang: 'en', dir: 'ltr', appName: 'Agent SMS: Contact Realtors' };
const assetPath = new URL(BASE).pathname + '/assets/';
const asset = (file) => assetPath + file;
const icon = (id) => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;
const sprite = (await readFile(new URL('icons.svg', assets), 'utf8')).replace('<svg ', '<svg hidden aria-hidden="true" style="display:none" ');
const brand = `<a class="brand" dir="ltr" href="${BASE}/"><img width="42" height="42" src="${asset('app-icon.png')}" alt="">Agent SMS</a>`;

function page({ m, title, desc, body, canonical, alt, jsonld, promo = false }) {
  const s = tr(m);
  const support = `${BASE}/${m.id}/support.html`;
  return `<!doctype html>
<html lang="${m.lang}" dir="${m.dir}">
<head>
${head({ m, title, desc, canonical, alt, jsonld })}
<link rel="icon" href="${asset('app-icon.png')}">
<link rel="stylesheet" href="${asset('site.css')}">
${promo ? `<meta property="og:image" content="${BASE}/assets/neighborhood.webp">
<link rel="preload" href="${asset('dm-sans.woff2')}" as="font" type="font/woff2" crossorigin>
<script defer src="${asset('site.js')}"></script>` : ''}
</head>
<body>
${promo ? sprite : ''}
<header><div class="wrap bar">
  ${brand}
  ${promo ? `<nav id="navigation">
    <a href="#how">${s.howH}</a>
    <a href="#markets">${s.countries}</a>
    <a href="#faq">${s.faqH}</a>
    <a href="${support}">${s.navSupport}</a>
  </nav>
  <a class="button" href="#download">${icon('download-simple')}${s.get}</a>
  <button class="menu" hidden aria-expanded="false" aria-controls="navigation" aria-label="${s.menu}">${icon('list')}${icon('x')}</button>`
    : `<a href="${BASE}/${m.id}/">${esc(s.navHome)}</a>`}
</div></header>
<main${promo ? '' : ' class="article"'}>
${body}
</main>
<footer><div class="wrap">
  ${brand}
  <nav>
    <a href="${BASE}/unified/">Agent SMS · iPhone</a>
    <a href="${promo ? '' : BASE + '/'}#markets">${s.navAll}</a>
    <a href="${BASE}/unified/ads-privacy.html">${s.navPrivacy}</a>
    <a href="${support}">${s.navSupport}</a>
  </nav>
  <div class="credits"><span dir="ltr">© 2026 kahvilavalas</span><a href="mailto:${contactEmail}">${contactEmail}</a></div>
</div></footer>
</body>
</html>
`;
}

function storeLinks(m, cc) {
  const lang = langBase(m);
  const apple = cc ? appUrl(cc) : m.id === 'unified' ? `https://apps.apple.com/app/id${iosAppId}` : '#markets';
  return `<div class="stores">
    <a data-store="apple" href="${apple}"><img src="${asset(`apple-${['es','vi','zh'].includes(lang) ? lang : 'en'}.svg`)}" alt="${tr(m).cta}"></a>
    <a data-store="play" href="${cc ? esc(playUrl(m.id, cc)) : '#markets'}"><img src="${asset(`play-${lang === 'bs' ? 'en' : lang}.png`)}" alt="Google Play"></a>
  </div>`;
}

// Two sample locations for each storefront. The demo never queries listings or contact data.
const areas = {
  eg:['القاهرة','الإسكندرية'], sa:['الرياض','جدة'], ae:['دبي مارينا','وسط دبي'], qa:['الدوحة','الوكرة'], bh:['المنامة','المحرق'],
  mx:['Ciudad de México','Monterrey'], py:['Asunción','San Lorenzo'], do:['Santo Domingo','Santiago'],
  cr:['San José','Heredia'], pa:['Panamá','David'], gt:['Guatemala','Antigua'], sv:['San Salvador','Santa Ana'],
  hn:['Tegucigalpa','San Pedro Sula'], ni:['Managua','León'], co:['Bogotá','Medellín'], ar:['Buenos Aires','Córdoba'],
  uy:['Montevideo','Punta del Este'], vn:['Hồ Chí Minh','Hà Nội'], hk:['中環','尖沙咀'], ph:['Makati, Philippines','Taguig, Philippines'],
  kh:['Phnom Penh','Siem Reap'], mm:['Yangon','Mandalay'], lk:['Colombo','Kandy'], pk:['Lahore','Karachi'],
  ke:['Nairobi','Mombasa'], ng:['Lagos','Abuja'], ge:['Tbilisi','Batumi'], ba:['Sarajevo','Mostar'],
};

function demo(s, cc) {
  const names = ['Maya Santos', 'Daniel Reyes', 'Nina Lim', 'Arun Patel'];
  return `<section class="phone" aria-label="${s.demo}">
  <div class="status" dir="ltr" aria-hidden="true"><b>9:41</b><span>${icon('cell-signal-full')}${icon('wifi-high')}${icon('battery-full')}</span></div>
  <div class="appbar"><b dir="ltr">Agent SMS</b><small>${s.demo}</small></div>
  <div id="results">
    <div class="location">${icon('map-pin')}<select aria-label="${s.steps[0]}">${areas[cc].map(city => `<option>${esc(city)}</option>`).join('')}</select>${icon('caret-down')}</div>
    <div class="found"><b>${s.found}</b><label>${s.select}<input type="checkbox" id="all" checked></label></div>
    <div class="agents">
    ${names.map((name, i) => `<label>
      <span class="avatar avatar-${i}"></span><span><b dir="ltr">${name}</b><small>${s.units[i]}</small></span>
      <input type="checkbox" name="agent" value="${name}" checked>
    </label>`).join('')}
    </div>
    <button class="button" id="preview" disabled data-text="${s.text}" data-single="${s.single}" data-none="${s.none}">${icon('chat-circle-text')}<span aria-live="polite">${s.text.replace('#', '4')}</span></button>
  </div>
  <div id="draft" hidden>
    <h3 tabindex="-1">${s.preview}</h3><p></p>
    <textarea aria-label="${s.preview}" maxlength="360" autocomplete="off">${s.message}</textarea>
    <button class="button" id="back">${icon('arrow-left')}${s.back}</button>
  </div>
  <small class="note">${s.example}</small>
</section>`;
}

function directory(m, cc) {
  const chooseStore = !cc;
  const s = tr(m);
  const names = new Intl.DisplayNames([m.lang], { type: 'region' });
  const items = markets.flatMap(region => region.countries.map(({ cc, name }) => ({
    name: names.of(cc.toUpperCase()), local: name, cc, id: region.id
  }))).sort((a,b) => a.name.localeCompare(b.name, m.lang));
  return `<section id="markets" class="wrap">
    <div class="chooser-title"><h2 id="choose">${s.chooseCountry}</h2>
      <button hidden aria-label="${s.close}">${icon('x')}</button>
    </div>
    <div class="filter" hidden>${icon('magnifying-glass')}<input type="search" aria-labelledby="choose" placeholder="${s.chooseCountry}"></div>
    <p role="status" hidden>${s.empty}</p>
    <div class="regions">
    ${items.map(({ name, local, cc, id }) => `<a href="${BASE}/${id}/${cc}/" data-code="${cc}" data-local="${esc(local)}" ${chooseStore ? `data-apple="${appUrl(cc)}" data-play="${esc(playUrl(id,cc))}"` : ''}><span>${esc(name)}</span>${icon('caret-right')}</a>`).join('\n')}
    </div>
  </section>`;
}

function promoBody(m, country, ios = false) {
  const s = tr(m);
  const global = m.id === 'unified';
  const cc = country?.cc ?? (m.countries?.length === 1 ? m.countries[0].cc : null);
  const local = country?.name ?? (cc ? m.countries[0].name : m.region);
  const title = ios ? ['Text local agents.', 'On your iPhone.'] : s.title;
  const lead = ios ? 'Search property listings in 28 countries and regions. Choose your agents and text them together from your iPhone.' : s.lead;
  const help = global ? [
    ['Where do the contacts come from?', 'The demo uses fictional names and photos. In the app, you select contacts from public property listings by area. We don’t verify agent credentials or property availability.'],
    ['Will the app send messages for me?', 'No. You choose the recipients, review the numbers in your messaging app and tap Send yourself. Carrier charges may apply.'],
    s.options,
    ['Is it free to use?', 'The app is free to download, with banner ads and no sign-up. The first extra search is free. Watching an optional rewarded ad unlocks two more searches.'],
    ['What happens to my search results?', s.stored],
  ] : faq(m,local);
  const badges = storeLinks(m,cc);
  return `<section class="hero"><div class="wrap split">
    <div class="pitch">
      ${global ? `<div class="eyeline">${icon('shield-check')}${s.free} <span>·</span> ${s.signup}</div>` :
        `<a class="eyeline" href="#markets">${icon('map-pin')}${esc(local)}${icon('caret-down')}</a>`}
      <h1>${title[0]} <strong>${title[1]}</strong></h1>
      <p>${lead}</p>
      ${badges}
    </div>
    ${demo(s,cc ?? m.countries?.[0].cc ?? 'ph')}
  </div></section>
  <section class="wrap how" id="how">
    <h2>${s.howH}</h2>
    <ol>${s.steps.map((title,i) => `<li>
      <div class="step-icon">${icon(['map-pin','users-three','chat-circle-text'][i])}</div>
      <div><h3>${i+1}. ${title}</h3><p>${s.details[i]}</p></div>
    </li>`).join('')}</ol>
  </section>
  <section class="faq" id="faq"><div class="wrap">
    <div><h2>${global ? 'Common questions' : s.faqH}</h2>
      <a href="${BASE}/${m.id}/support.html">${s.navSupport}${icon('caret-right')}</a>
      <a href="${BASE}/unified/ads-privacy.html">${s.navPrivacy}${icon('caret-right')}</a>
    </div>
    <div>${help.map(([q,a]) => `<details><summary>${esc(q)}${icon('plus')}${icon('minus')}</summary><p>${esc(a)}</p></details>`).join('')}</div>
  </div></section>
  <section class="wrap download" id="download">
    <h2>${global ? (ios ? unified.appName : 'Get Agent SMS') : esc(m.appName)}</h2>
    <p>${s.stores}</p>
    ${badges}
    <a class="choose" href="#markets">${icon('globe-hemisphere-west')}${s.chooseCountry}${icon('caret-down')}</a>
  </section>
  ${directory(m,cc)}`;
}

// --- FAQ single source -> visible <h3> HTML + FAQPage JSON-LD ---
const faq = (m, where) => [...tr(m).faq(where), tr(m).options];
const faqHtml = (m, where) => faq(m, where).map(([q, a]) => `<h3>${esc(q)}</h3>\n<p>${esc(a)}</p>`).join('\n');
const faqLd = (m, where) => ({
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: faq(m, where).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});

// Regional listings describe the Android app; the unified page describes iOS.
const softwareLd = ({ m, name, desc, url, inLanguage, areaServed, cc = m.countries[0].cc }) => ({
  '@context': 'https://schema.org', '@type': 'SoftwareApplication',
  name, description: desc, applicationCategory: 'BusinessApplication', operatingSystem: 'Android',
  url, downloadUrl: playUrl(m.id, cc), inLanguage,
  ...(areaServed ? { areaServed: { '@type': 'Country', name: areaServed } } : {}),
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: ORG,
});

const privacyBody = (m) => {
  const s = tr(m);
  return `<h1>${esc(s.privTitle)}</h1>
<p><a href="${BASE}/unified/ads-privacy.html">Current privacy policy (apps with ads)</a>. This archived page covers earlier versions without ads.</p>
<p class="muted">${esc(m.appName)} · ${esc(s.updated)} ${m.id === 'ka' ? '2026-10-14' : '2026-10-09'}</p>
<p>${s.privLead(m.appName)}</p>
${m.id === 'ka' ? `<p>This policy covers the Google Play app <strong>უძრავი ქონების აგენტები</strong> (package <code>com.kahvilavalas.realtorfinder.ka</code>), also named <strong>${esc(m.appName)}</strong> on this website. The app is published by <strong>kahvilavalas</strong>.</p>` : ''}
<h2>${esc(s.locH)}</h2>
<p>${s.locP}</p>
<h2>${esc(s.listH)}</h2>
<p>${esc(s.listP)}</p>
<h2>${esc(s.trackH)}</h2>
<p>${esc(s.trackP)}</p>
<h2>${esc(s.contactH)}</h2>
<p>${esc(s.questions)} <a href="mailto:${contactEmail}">${contactEmail}</a></p>`;
};

const supportBody = (m) => {
  const s = tr(m);
  return `<h1>${esc(s.supportWord)} — ${esc(m.appName)}</h1>
<h2>${esc(s.howH)}</h2>
<ol>
${s.details.map((st) => `  <li>${esc(st)}</li>`).join('\n')}
</ol>
<h2>${esc(s.faqH)}</h2>
${faqHtml(m, m.region)}
<h2>${esc(s.contactH)}</h2>
<p>${s.helpLine(contactEmail)}</p>`;
};

function rootPage() {
  return page({ m: unified, promo: true, title: 'Agent SMS | Find and text local real estate agents',
    desc: STR.en.lead + ' Free to download on iPhone and Android.', canonical: `${BASE}/`, alt: '', body: promoBody(unified),
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Agent SMS', alternateName: 'Realtor Finder', url: `${BASE}/`, publisher: ORG },
      { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: markets.map((m, i) => ({ '@type': 'ListItem', position: i + 1, name: m.appName, url: `${BASE}/${m.id}/` })) },
    ],
  });
}

function sitemap(allUrls) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>
`;
}

function robots() {
  const bots = ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended'];
  const blocks = bots.map((b) => `User-agent: ${b}\nAllow: /`).join('\n\n');
  return `${blocks}\n\nUser-agent: *\nAllow: /\nSitemap: ${BASE}/sitemap.xml\n`;
}

function llms() {
  const apps = markets.map((m) => {
    const head = `- [${m.region}](${BASE}/${m.id}/): ${m.appName} — [Google Play](${playUrl(m.id, m.countries[0].cc)})`;
    if (m.countries.length <= 1) return head;
    const subs = m.countries.map((c) => `  - [${c.name}](${BASE}/${m.id}/${c.cc}/)`).join('\n');
    return `${head}\n${subs}`;
  }).join('\n');
  return `# Realtor Finder

> Search real estate listings by area and contact agents using your own phone.
> [Agent SMS: Contact Realtors for iPhone](${BASE}/unified/) is one app for 28 markets.
> Android uses 14 regional apps on Google Play.

## Apps by region and country
${apps}

## Each app includes
- [Current advertising privacy policy](${BASE}/unified/ads-privacy.html).
- Support & FAQ (\`/<region>/support.html\`): how it works, account/data/messaging questions.

## Contact
${contactEmail}
`;
}

const out = new URL('./dist/', import.meta.url);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(assets, new URL('assets/', out), { recursive: true });

const urls = [`${BASE}/`];
let files = 0;
for (const m of markets) {
  const s = tr(m);
  const lalt = landingAlternates(m);
  await mkdir(new URL(`./${m.id}/`, out), { recursive: true });
  // market hub
  await writeFile(new URL(`./${m.id}/index.html`, out), page({
    m, title: m.appName, desc: `${m.tagline} — ${m.region}. ${s.freeTail}`,
    promo: true, body: promoBody(m), canonical: `${BASE}/${m.id}/`, alt: lalt,
    jsonld: [softwareLd({ m, name: m.appName, desc: s.ldDesc(m.region), url: `${BASE}/${m.id}/`, inLanguage: langBase(m) })],
  }));
  // privacy + support (market level, cross-market cluster)
  await writeFile(new URL(`./${m.id}/privacy.html`, out), page({
    m, title: `${s.privTitle} — ${m.appName}`, desc: `${s.privTitle} — ${m.appName}.`,
    body: privacyBody(m), canonical: `${BASE}/${m.id}/privacy.html`, alt: alternates('privacy'),
  }));
  await writeFile(new URL(`./${m.id}/support.html`, out), page({
    m, title: `${s.supportWord} — ${m.appName}`, desc: `${s.supportWord} — ${m.appName}.`,
    body: supportBody(m), canonical: `${BASE}/${m.id}/support.html`, alt: alternates('support'), jsonld: [faqLd(m, m.region)],
  }));
  urls.push(`${BASE}/${m.id}/`, `${BASE}/${m.id}/privacy.html`, `${BASE}/${m.id}/support.html`);
  files += 3;
  // per-country landing pages
  for (const c of m.countries) {
    await mkdir(new URL(`./${m.id}/${c.cc}/`, out), { recursive: true });
    await writeFile(new URL(`./${m.id}/${c.cc}/index.html`, out), page({
      m, title: `${m.appName} — ${c.name}`, desc: `${m.tagline} · ${c.name}. ${s.freeTail}`,
      promo: true, body: promoBody(m, c), canonical: `${BASE}/${m.id}/${c.cc}/`, alt: lalt,
      jsonld: [softwareLd({ m, name: `${m.appName} — ${c.name}`, desc: s.ldDesc(c.name), url: `${BASE}/${m.id}/${c.cc}/`, inLanguage: countryHreflang(m, c), areaServed: c.name, cc: c.cc })],
    }));
    urls.push(`${BASE}/${m.id}/${c.cc}/`);
    files += 1;
  }
}
const unifiedDescription = 'Find local real estate agents in 28 markets with Agent SMS for iPhone. Search listings by area and contact selected agents from your phone.';
const unifiedPages = {
  'index.html': [`${unified.appName} for iPhone`, promoBody(unified, null, true)],
  'privacy.html': ['Privacy Policy — Agent Connect', `<h1>Privacy Policy — Agent Connect</h1><p><a href="${BASE}/unified/ads-privacy.html">Current privacy policy for Agent SMS</a>. This archived policy applies to older builds without ads.</p><p>Updated 2026-10-24. Published by kahvilavalas. This policy covers the consolidated iOS app, bundle ID <code>com.kahvilavalas.realtorfinder.ka</code>, including its localized names such as Contactos Inmobiliarios.</p>
<h2>Data and preferences</h2><p>We do not operate an app backend that collects your personal information. The app saves only your chosen country and interface language on your device. It does not persist listing results or contact details, and it does not access your address book. Reinstalling the app resets its local preferences.</p>
<h2>Location</h2><p>Location access is optional and is used to suggest a supported area when you request it. Coordinates may be processed by the operating system geocoding service to identify the area; they are not sent to us.</p>
<h2>Third-party services</h2><p>Searches request public listings directly from property portals over HTTPS. These services receive normal network request information, such as your IP address and the area or search query sent to them, and operate under their own privacy policies.</p>
<p>Contact buttons open your phone or messaging app with recipients filled in. You write and send messages yourself. We do not send messages on your behalf or receive their contents.</p>
<h2>No tracking or advertising</h2><p>No advertising SDKs, analytics or tracking SDKs are included.</p>
<h2>Contact</h2><p><a href="mailto:${contactEmail}">${contactEmail}</a></p>`],
  'ads-privacy.html': ['Privacy Policy — Advertising Version', `<h1>Privacy Policy — Advertising Version</h1>
<p>Updated 2026-10-28. Published by kahvilavalas. This policy applies to the advertising-enabled Agent SMS: Contact Realtors (formerly Agent Connect) / 부동산 중개사 연락하기 iOS app (<code>com.kahvilavalas.realtorfinder.ka</code>) and Realtor Finder regional Android apps (<code>com.kahvilavalas.realtorfinder.ar, .es, .esco, .esar, .vi, .hk, .ph, .kh, .mm, .lk, .pk, .af, .ka, .sr</code>). Existing builds without advertising remain covered by their existing privacy policies.</p>
<h2>Search and contact information</h2><p>We do not operate an app backend or require an account. Search results and contact details are held in memory, not saved by the app. Country and interface language preferences are saved locally where supported. Contact buttons open your phone or messaging app; you write and send messages yourself. The app does not access your address book.</p>
<h2>Location and property portals</h2><p>Location access is optional and helps select a supported area. The operating system geocoding service may process coordinates. Searches request public listings directly from property portals, which receive your IP address and requested area or query under their own policies.</p>
<h2>Google AdMob advertising</h2><p>The advertising version uses Google Mobile Ads and Google User Messaging Platform (UMP) to show non-personalized banners on search loading screens and in search results, optional rewarded ads for additional searches, and manage consent. Google may process IP addresses (including approximate location), device identifiers where permitted, ad interactions, and diagnostics for ad delivery, frequency limits, fraud prevention and measurement. Non-personalized ads still involve data processing. The app does not attach listing contacts, message contents, search queries or GPS coordinates to ad requests.</p>
<p>Google and its advertising services process data under the <a href="https://policies.google.com/privacy">Google Privacy Policy</a> and <a href="https://policies.google.com/technologies/partner-sites">How Google uses information from apps</a>. We do not add a separate analytics SDK.</p>
<h2>Optional rewarded searches</h2><p>The first additional search is free. After that, watching a rewarded ad to completion grants two additional searches, including the current search. The app may search while the ad plays, but does not reveal the new results until the reward is earned and the ad closes. Closing without a reward retains the previous results. If an ad is unavailable, the current additional search continues free. Search credits and results are kept only in memory.</p>
<h2>Your choices</h2><p>UMP displays required consent messages before advertising is requested. Where available, open the app privacy menu and choose Ad privacy choices to manage or withdraw choices. Consent settings may be stored on the device by Google. Device privacy controls also apply. Search and contact functions continue when ads cannot be loaded. Data deletion and other rights concerning Google's processing are explained in Google's privacy controls and policy; contact us for questions about this app.</p>
<h2>Contact</h2><p><a href="mailto:${contactEmail}">${contactEmail}</a></p>`],
  'support.html': [`Support — ${unified.appName}`, `<h1>Support — ${unified.appName}</h1>
<ol><li>Choose your country and interface language, then tap Continue.</li><li>Choose a supported city or area. Some sources use a portal filter instead.</li><li>Review the results and tap a contact button to open your messaging or phone app. You send messages yourself.</li><li>Use the globe button to change your country or language. Previous results are cleared when the search screen changes.</li></ol>
<h2>Settings and availability</h2><p>Your country and language preferences are saved on your device. Search results and contact details are not saved. No account is required. Some portals may be temporarily unavailable or restrict automated access; retry later or choose another supported area.</p>
<h2>Contact support</h2><p>Email <a href="mailto:${contactEmail}">${contactEmail}</a> with your selected country, app version and a description of the problem. Do not include private messages or unnecessary contact details.</p>`],
};
await mkdir(new URL('./unified/', out), { recursive: true });
for (const [file, [title, body]] of Object.entries(unifiedPages)) {
  const canonical = `${BASE}/unified/${file === 'index.html' ? '' : file}`;
  await writeFile(new URL(`./unified/${file}`, out), page({ m: unified, promo: file === 'index.html', title, desc: file === 'index.html' ? unifiedDescription : title, body, canonical, alt: '',
    jsonld: file === 'index.html' ? [{
      '@context': 'https://schema.org', '@type': 'SoftwareApplication',
      name: unified.appName, description: unifiedDescription,
      applicationCategory: 'BusinessApplication', operatingSystem: 'iOS',
      url: canonical, downloadUrl: `https://apps.apple.com/app/id${iosAppId}`,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: ORG,
    }] : undefined,
  }));
  urls.push(canonical);
  files++;
}

await writeFile(new URL('./index.html', out), rootPage());
await writeFile(new URL('./sitemap.xml', out), sitemap(urls));
await writeFile(new URL('./robots.txt', out), robots());
await writeFile(new URL('./llms.txt', out), llms());
const countries = markets.reduce((n, m) => n + m.countries.length, 0);
console.log(`built ${files + 4} files: ${markets.length} markets, ${countries} country pages -> dist/`);
