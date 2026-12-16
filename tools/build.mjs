// =============================================================
//  Генератор SEO-сторінок для сайту «З любов'ю до дітей»
//  Запуск із папки сайту:  node tools/build.mjs
//  Створює: pisni/, heroi/, igry/, zavdannya/, druk/, kolyskovi/,
//           sitemap.xml, robots.txt, 404.html
//  Дані беруться з js/data.js, js/app.js, js/games.js, js/extras.js
//  та data/video-meta.json (описи й дати відео з YouTube).
// =============================================================
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const SITE = 'https://romanandrusiak.github.io/z-lyubovyu-do-ditey/';
const TODAY = new Date().toISOString().slice(0, 10);
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const write = (p, s) => { const f = path.join(ROOT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- очищення старих згенерованих сторінок ---------- */
for (const d of ['pisni', 'heroi', 'igry', 'zavdannya', 'druk', 'kolyskovi']) fs.rmSync(path.join(ROOT, d), { recursive: true, force: true });

/* ---------- дані ---------- */
const ctx = { window: {} }; vm.runInNewContext(read('js/data.js'), ctx);
const VIDEOS = ctx.window.VIDEOS, PLAYLISTS = ctx.window.PLAYLISTS;
const grabArray = (file, name) => {
  const src = read(file); const start = src.indexOf(`const ${name} = [`); if (start < 0) throw new Error(name);
  let i = src.indexOf('[', start), depth = 0, j = i;
  for (; j < src.length; j++) { const c = src[j]; if (c === '[') depth++; else if (c === ']') { depth--; if (!depth) break; } else if (c === '`' || c === "'" || c === '"') { const q = c; j++; while (src[j] !== q) { if (src[j] === '\\') j++; j++; } } }
  return vm.runInNewContext('(' + src.slice(i, j + 1).replace(/run: \w+/g, 'run: null') + ')');
};
const grabObject = (file, name) => {
  const src = read(file); const start = src.indexOf(`const ${name} = {`);
  let i = src.indexOf('{', start), depth = 0, j = i;
  for (; j < src.length; j++) { const c = src[j]; if (c === '{') depth++; else if (c === '}') { depth--; if (!depth) break; } }
  return vm.runInNewContext('(' + src.slice(i, j + 1) + ')');
};
const HEROES = grabArray('js/app.js', 'HEROES');
const GAMES = grabArray('js/games.js', 'GAMES');
const TASKS = grabArray('js/extras.js', 'TASKS');
const TCATS = grabObject('js/extras.js', 'CATS');
let META = {}; try { META = JSON.parse(read('data/video-meta.json')); } catch { console.warn('Немає data/video-meta.json — сторінки пісень будуть без описів'); }

/* ---------- транслітерація (офіційна, КМУ 2010) ---------- */
const TR = { а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia', "'": '', '’': '', 'ʼ': '' };
const slugify = (s) => s.toLowerCase().split('').map((c) => (c in TR ? TR[c] : c)).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/, '');

/* ---------- підготовка пісень ---------- */
const CAT_NAMES = { cars: 'Машинки', animals: 'Тваринки', dance: 'Руханки', learn: 'Вчимося', winter: 'Зимові', sleep: 'Колискові', songs: 'Пісеньки', hits: 'Хіти' };
const cleanDesc = (d) => {
  if (!d) return { paras: [], credits: {} };
  const credits = {};
  const cm = d.match(/сл\.\s*([^,\n]+?)(?:,|\n|$)/i); if (cm) credits.words = cm[1].trim();
  const mm = d.match(/муз\.\s*([^,\n(]+)/i); if (mm) credits.music = mm[1].trim();
  const vm2 = d.match(/вок\.\s*([^,\n(]+)/i); if (vm2) credits.vocal = vm2[1].trim();
  let body = d.split(/\n\s*(Підпишіться|\*{3,}|Нові відео каналу|Стежте за нами)/i)[0];
  body = body.replace(/https?:\/\/\S+/g, '').replace(/#\S+/g, '').trim();
  const PROMO = /підпиш|вподоб|лайк|діліться|поширюйте|слідкуйте|соц\.? ?мереж|дзвіночок|нові відео|плейлист/i;
  const paras = body.split(/\n\s*\n|\n/).map((p) => p.replace(/[🔴🔔👍👇]/gu, '').trim()).filter((p) => p.length > 25 && !PROMO.test(p));
  return { paras, credits };
};
const used = new Set();
const SONGS = VIDEOS.map((v0) => {
  const raw = (META[v0.id] || {}).title || '';
  const v = /збірка|збрiка|збріка/i.test(raw) && !/збірка/i.test(v0.t) ? { ...v0, t: `${v0.t} (збірка)` } : v0;
  let slug = slugify(v.t) || v.id.toLowerCase(); let k = 2; while (used.has(slug)) slug = `${slugify(v.t)}-${k++}`; used.add(slug);
  const m = META[v.id] || {}; const { paras, credits } = cleanDesc(m.desc);
  return { ...v, slug, len: m.len, date: m.date, views: m.views, paras, credits };
});
const HERO_KW = { traktor: /траляляктор|трактор/i, bytsio: /биц|биць/i, knopka: /мацьопк/i, kachenya: /каченя/i, lyalya: /ляля|бджілк/i, khrulya: /хрул/i, gavryky: /гаврик|динозавр/i, sosyska: /сосиск/i, pupsyk: /пупсик/i, myshka: /капці/i };
const heroOf = (s) => HEROES.find((h) => HERO_KW[h.key] && HERO_KW[h.key].test(s.t));

/* ---------- шаблон ---------- */
const fmtLen = (s) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '');
const isoLen = (s) => (s ? `PT${Math.floor(s / 60)}M${s % 60}S` : undefined);
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
const thumb = (id, q = 'hqdefault') => `https://i.ytimg.com/vi/${id}/${q}.jpg`;
const pages = []; // для sitemap

function layout({ url, title, desc, h1, body, jsonld = [], crumbs = [], image, type = 'website', videoForSitemap, abs = false, noindex = false }) {
  const depth = url.split('/').filter(Boolean).length;
  const r = abs ? SITE : depth ? '../'.repeat(depth) : './';
  const canonical = SITE + url;
  const ogImage = image || SITE + 'img/og.jpg';
  const bc = crumbs.length ? {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Головна', url: '' }, ...crumbs].map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: SITE + c.url })),
  } : null;
  if (!noindex) pages.push({ url, video: videoForSitemap });
  return `<!DOCTYPE html>
<html lang="uk">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonical}">
<meta name="robots" content="${noindex ? 'noindex' : 'index, follow, max-image-preview:large, max-video-preview:-1'}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="З любов'ю до дітей">
<meta property="og:locale" content="uk_UA">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${ogImage}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ff5fa2">
<link rel="icon" href="${r}img/icon-192.png" type="image/png">
<link rel="apple-touch-icon" href="${r}img/icon-192.png">
<link rel="manifest" href="${r}manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${r}css/style.css?v=4">
<link rel="stylesheet" href="${r}css/pages.css?v=4">
${[...jsonld, bc].filter(Boolean).map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>
<body class="page">
<header class="topbar scrolled">
  <a href="${r}" class="logo" aria-label="На головну"><img src="${r}img/logo.webp" alt="" class="logo__img" width="52" height="52"><span class="logo__text">З любов'ю<br><b>до дітей</b></span></a>
  <nav class="nav nav--static">
    <a href="${r}pisni/"><span>🎵</span>Пісні</a><a href="${r}heroi/"><span>🐮</span>Герої</a><a href="${r}igry/"><span>🎮</span>Ігри</a>
    <a href="${r}zavdannya/"><span>🤝</span>Завдання</a><a href="${r}druk/"><span>🖨️</span>Друк</a>
  </nav>
  <a class="btn btn--yt" href="https://www.youtube.com/@sonechkoproject?sub_confirmation=1" target="_blank" rel="noopener"><span>▶ Підписатися</span></a>
</header>
<main class="page-main">
${crumbs.length ? `<nav class="crumbs" aria-label="Навігація"><a href="${r}">Головна</a>${crumbs.map((c, i) => i === crumbs.length - 1 ? ` › <span>${esc(c.name)}</span>` : ` › <a href="${r}${c.url}">${esc(c.name)}</a>`).join('')}</nav>` : ''}
<h1 class="page-title">${h1}</h1>
${body(r)}
</main>
<footer class="footer">
  <div class="footer__inner">
    <a href="${r}" class="logo logo--footer"><img src="${r}img/logo.webp" alt="" class="logo__img" width="52" height="52"><span class="logo__text">З любов'ю<br><b>до дітей</b></span></a>
    <nav class="footer__nav"><a href="${r}pisni/">Дитячі пісні</a><a href="${r}kolyskovi/">Колискові</a><a href="${r}heroi/">Герої</a><a href="${r}igry/">Ігри для дітей</a><a href="${r}zavdannya/">Завдання з батьками</a><a href="${r}druk/">Аркуші для друку</a></nav>
    <p class="footer__note">Зроблено з ❤️ в Україні · © ${new Date().getFullYear()} З любов'ю до дітей</p>
  </div>
</footer>
<script src="${r}js/lite-yt.js?v=4" defer></script>
</body>
</html>`;
}
const liteYT = (id, title) => `<div class="lite-yt" data-id="${id}" data-title="${esc(title)}"><img src="${thumb(id, 'maxresdefault')}" onerror="this.src='${thumb(id)}'" alt="${esc(title)}" width="1280" height="720" loading="eager"><button class="play-btn" aria-label="Дивитися «${esc(title)}»"></button></div>`;
const litePL = (list, title, th) => `<div class="lite-yt" data-list="${list}" data-title="${esc(title)}"><img src="${thumb(th, 'hqdefault')}" alt="${esc(title)}" width="480" height="360"><button class="play-btn" aria-label="Дивитися добірку «${esc(title)}»"></button></div>`;
const songCard = (s, r) => `<a class="vcard" href="${r}pisni/${s.slug}/"><div class="vcard__thumb"><img loading="lazy" src="${thumb(s.id)}" alt="${esc(s.t)}" width="480" height="360"><span class="play-btn"></span></div><div class="vcard__body"><div class="vcard__title">${esc(s.t)}</div>${s.len ? `<div class="vcard__meta">⏱ ${fmtLen(s.len)}</div>` : ''}</div></a>`;
const videoLD = (s) => ({
  '@context': 'https://schema.org', '@type': 'VideoObject', name: s.t,
  description: (s.paras[0] || `Дитяча пісенька «${s.t}» українською мовою від каналу «З любов'ю до дітей».`).slice(0, 300),
  thumbnailUrl: [thumb(s.id, 'maxresdefault'), thumb(s.id)], uploadDate: s.date || undefined, duration: isoLen(s.len),
  embedUrl: `https://www.youtube.com/embed/${s.id}`, contentUrl: `https://www.youtube.com/watch?v=${s.id}`, inLanguage: 'uk',
  isFamilyFriendly: true, author: { '@type': 'Organization', name: "З любов'ю до дітей", url: 'https://www.youtube.com/@sonechkoproject' },
  interactionStatistic: s.views ? { '@type': 'InteractionCounter', interactionType: { '@type': 'WatchAction' }, userInteractionCount: s.views } : undefined,
});

/* ---------- сторінки пісень ---------- */
for (const s of SONGS) {
  const cat = s.c.filter((c) => c !== 'hits').map((c) => CAT_NAMES[c]).filter(Boolean);
  const hero = heroOf(s);
  const similar = SONGS.filter((x) => x !== s && x.c.some((c) => c !== 'hits' && s.c.includes(c))).slice(0, 8);
  const desc = (s.paras[0] || `Дитяча пісенька «${s.t}» українською мовою: дивіться мультик онлайн, співайте разом і грайте в розвивальні ігри.`).slice(0, 155);
  write(`pisni/${s.slug}/index.html`, layout({
    url: `pisni/${s.slug}/`, title: `${s.t} — дитяча пісня українською | З любов'ю до дітей`, desc, h1: esc(s.t), type: 'video.other',
    image: thumb(s.id, 'maxresdefault'), jsonld: [videoLD(s)], crumbs: [{ name: 'Дитячі пісні', url: 'pisni/' }, { name: s.t, url: `pisni/${s.slug}/` }],
    videoForSitemap: s,
    body: (r) => `<article class="song">
      ${liteYT(s.id, s.t)}
      <div class="song__meta">${cat.map((c) => `<span class="tag">${c}</span>`).join('')}${s.len ? `<span class="tag tag--soft">⏱ ${fmtLen(s.len)}</span>` : ''}${s.date ? `<span class="tag tag--soft">📅 ${fmtDate(s.date)}</span>` : ''}</div>
      ${s.paras.length ? `<div class="prose">${s.paras.map((p) => `<p>${esc(p)}</p>`).join('')}</div>` : `<div class="prose"><p>Весела дитяча пісенька «${esc(s.t)}» українською мовою від каналу «З любов'ю до дітей». Вмикайте, співайте й танцюйте разом із малюком!</p></div>`}
      ${Object.keys(s.credits).length ? `<dl class="credits">${s.credits.words ? `<dt>Слова</dt><dd>${esc(s.credits.words)}</dd>` : ''}${s.credits.music ? `<dt>Музика</dt><dd>${esc(s.credits.music)}</dd>` : ''}${s.credits.vocal ? `<dt>Вокал</dt><dd>${esc(s.credits.vocal)}</dd>` : ''}</dl>` : ''}
      <div class="cta-row">
        ${hero ? `<a class="btn btn--yellow" href="${r}heroi/${hero.key}/">🐮 Усе про героя: ${esc(hero.name)}</a>` : ''}
        <a class="btn btn--pink" href="${r}igry/">🎮 Пограти в ігри</a>
        <a class="btn btn--outline" href="https://www.youtube.com/watch?v=${s.id}" target="_blank" rel="noopener">▶ Дивитися на YouTube</a>
      </div>
    </article>
    ${similar.length ? `<section class="block"><h2>Схожі пісеньки</h2><div class="grid videos">${similar.map((x) => songCard(x, r)).join('')}</div></section>` : ''}`,
  }));
}

/* ---------- каталог пісень ---------- */
const catOrder = ['cars', 'animals', 'dance', 'learn', 'winter', 'sleep', 'songs'];
write('pisni/index.html', layout({
  url: 'pisni/', title: "Дитячі пісні українською — слухати й дивитися онлайн | З любов'ю до дітей",
  desc: `Понад ${SONGS.length} дитячих пісень і мультиків українською: про машинки, тваринок, руханки, колискові та розвивальні пісні для малят.`,
  h1: 'Дитячі пісні українською', crumbs: [{ name: 'Дитячі пісні', url: 'pisni/' }],
  jsonld: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Дитячі пісні українською', itemListElement: SONGS.slice(0, 50).map((s, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}pisni/${s.slug}/`, name: s.t })) }],
  body: (r) => `<p class="lead">Веселі пісеньки та мультики для малят українською мовою: машинки й трактори, тваринки, руханки для зарядки, розвивальні пісні про кольори та колискові. Натискайте на пісеньку — і співайте разом!</p>
    <nav class="jump">${catOrder.map((c) => `<a href="#${c}" class="chip">${CAT_NAMES[c]}</a>`).join('')}</nav>
    ${catOrder.map((c) => { const list = SONGS.filter((s) => s.c.includes(c)); return list.length ? `<section class="block" id="${c}"><h2>${CAT_NAMES[c]}</h2><div class="grid videos">${list.map((s) => songCard(s, r)).join('')}</div></section>` : ''; }).join('')}`,
}));

/* ---------- колискові ---------- */
const lull = SONGS.filter((s) => s.c.includes('sleep'));
write('kolyskovi/index.html', layout({
  url: 'kolyskovi/', title: "Колискові пісні українською для немовлят і малят | З любов'ю до дітей",
  desc: 'Ніжні українські колискові для немовлят і малят: спокійна музика для сну, щоб дитина швидко й солодко заснула.',
  h1: 'Колискові пісні українською', crumbs: [{ name: 'Колискові', url: 'kolyskovi/' }],
  body: (r) => `<p class="lead">Добірка ніжних колискових українською мовою. Приглушіть світло, увімкніть пісеньку — і на добраніч! Порада: робіть вечірній ритуал щодня в той самий час, і малюк засинатиме легше.</p>
    ${litePL('PLElG6fwk_0UmvOSn0l72d0XznsCI3n-KU', 'Колискові пісні', 'WO1TBdZNhpw')}
    <section class="block"><h2>Усі колискові</h2><div class="grid videos">${lull.map((s) => songCard(s, r)).join('')}</div></section>
    <p class="more"><a href="${r}zavdannya/lullaby/">🌙 Як організувати вечірній ритуал перед сном →</a></p>`,
}));

/* ---------- герої ---------- */
write('heroi/index.html', layout({
  url: 'heroi/', title: "Герої мультиків «З любов'ю до дітей»: Трактор Траляляктор, Бицьо Гицьо та інші",
  desc: 'Знайомтеся з героями дитячих пісень: Трактор Траляляктор, Бицьо Гицьо, Кнопка Мацьопка, Каченятко, Бджілка Ляля, Хруля та інші.',
  h1: 'Наші герої', crumbs: [{ name: 'Герої', url: 'heroi/' }],
  body: (r) => `<p class="lead">Улюблені персонажі каналу «З любов'ю до дітей». Обирайте героя — і дивіться всі його пісеньки.</p>
    <div class="heroes">${HEROES.map((h) => `<a class="hcard" style="--hc:${h.color}" href="${r}heroi/${h.key}/"><img class="hcard__img" src="${r}img/chars/${h.key}.jpg" alt="${esc(h.name)}" width="140" height="140" loading="lazy"><h2 class="hcard__name">${esc(h.name)}</h2><p>${esc(h.text)}</p><span class="btn btn--small">▶ Пісеньки</span></a>`).join('')}</div>`,
}));
for (const h of HEROES) {
  const songs = SONGS.filter((s) => heroOf(s) === h);
  const pl = PLAYLISTS.find((p) => p.id === h.list);
  write(`heroi/${h.key}/index.html`, layout({
    url: `heroi/${h.key}/`, title: `${h.name} — пісні та мультики українською | З любов'ю до дітей`,
    desc: `${h.text} Дивіться всі пісні та мультики з героєм «${h.name}» українською мовою.`.slice(0, 160),
    h1: `${esc(h.name)}`, image: SITE + `img/chars/${h.key}.jpg`,
    crumbs: [{ name: 'Герої', url: 'heroi/' }, { name: h.name, url: `heroi/${h.key}/` }],
    jsonld: [{ '@context': 'https://schema.org', '@type': 'CreativeWorkSeries', name: h.name, description: h.text, inLanguage: 'uk', image: SITE + `img/chars/${h.key}.jpg`, author: { '@type': 'Organization', name: "З любов'ю до дітей" } }],
    body: (r) => `<div class="hero-page" style="--hc:${h.color}"><img src="${r}img/chars/${h.key}.jpg" alt="${esc(h.name)}" width="220" height="220"><p class="lead">${esc(h.text)}</p></div>
      ${pl ? litePL(h.list, h.name, pl.th) : ''}
      ${songs.length ? `<section class="block"><h2>Пісеньки з героєм «${esc(h.name)}»</h2><div class="grid videos">${songs.map((s) => songCard(s, r)).join('')}</div></section>` : ''}
      <section class="block"><h2>Інші герої</h2><div class="mini-heroes">${HEROES.filter((x) => x !== h).map((x) => `<a href="${r}heroi/${x.key}/" style="--hc:${x.color}"><img src="${r}img/chars/${x.key}.jpg" alt="" width="80" height="80" loading="lazy"><span>${esc(x.name)}</span></a>`).join('')}</div></section>`,
  }));
}

/* ---------- ігри ---------- */
const GAME_SEO = {
  memory: ['Класична гра на пам’ять: дитина відкриває картки й шукає пари однакових героїв.', 'Розвиває зорову пам’ять, увагу й терплячість. Є три рівні: 4, 6 і 8 пар.'],
  balloons: ['Кульки летять угору — треба лопнути всі кульки названого кольору.', 'Вчить кольори, тренує швидкість реакції та координацію «око — рука». Є повільний і швидкий режими.'],
  counting: ['На екрані з’являються яблучка, сонечка, машинки — порахуй їх і обери правильне число.', 'Голос рахує разом із дитиною, коли вона торкається кожного предмета. Рахунок до 5 або до 10.'],
  animals: ['Голос каже «Му-у-у!», «Гав-гав!» чи «Кукуріку!» — дитина вгадує, яка це тваринка.', '18 тваринок зі справжньою озвучкою українською. Розвиває мовлення та слухову увагу.'],
  shadows: ['Впізнай звірятко чи предмет за його тінню.', 'Розвиває зорове сприйняття, логіку та словниковий запас: після відповіді голос називає предмет.'],
  sorting: ['Розклади предмети по кошиках такого ж кольору — перетягуванням пальцем або натисканням.', 'Вчить кольори й сортування за ознакою — основу логічного мислення.'],
  xylo: ['Справжній кольоровий ксилофон: вільна гра, мелодії «Зірочка» та «Дзвіночки» з підсвіченими клавішами і гра «Повтори мелодію».', 'Розвиває музичний слух, пам’ять і відчуття ритму.'],
  odd: ['Серед чотирьох картинок одна — зайва. Знайди її!', 'Фрукти, овочі, транспорт, тваринки, одяг, птахи, солодощі — гра вчить узагальнювати й класифікувати.'],
  maze: ['Допоможи трактору доїхати до хатинки — веди його пальцем доріжками лабіринту.', 'Щоразу новий лабіринт, три рівні складності. Розвиває просторове мислення та планування.'],
  pattern: ['🍎🍌🍎🍌… А що буде далі? Продовж закономірність.', 'Гра готує до математики: вчить бачити повтори й будувати послідовності.'],
  shapes: ['Знайди коло, квадрат, трикутник, зірочку, серце, ромб, овал чи прямокутник.', 'Голос називає фігуру — дитина запам’ятовує назви геометричних фігур.'],
  emotions: ['Знайди веселе, сумне, сердите, здивоване, сонне чи налякане личко.', 'Після кожної відповіді — порада, як впоратися з почуттям, і завдання показати таке личко самому. Розвиває емоційний інтелект.'],
  puzzle: ['Склади пазл із картинки з улюбленими героями: 4, 9 або 16 шматочків.', 'Розвиває логіку, увагу до деталей і посидючість.'],
  coloring: ['Онлайн-розмальовка: обери колір і натискай на частини картинки. Трактор, будиночок, кульки, каченятко, сонечко, рибка.', 'Готовий малюнок можна зберегти собі на пристрій.'],
  abc: ['Українська абетка: натискай на літеру — і почуєш, як вона називається, та слово з картинкою.', 'Усі 33 літери з озвучкою природним українським голосом.'],
};
write('igry/index.html', layout({
  url: 'igry/', title: "Розвивальні ігри для дітей онлайн українською — безкоштовно | З любов'ю до дітей",
  desc: `${GAMES.length} безкоштовних розвивальних ігор для малят 2–6 років українською з озвучкою: пам’ять, кольори, рахунок, абетка, лабіринти, розмальовки.`,
  h1: 'Розвивальні ігри для дітей', crumbs: [{ name: 'Ігри', url: 'igry/' }],
  body: (r) => `<p class="lead">Безкоштовні онлайн-ігри для малят українською мовою — без реєстрації та реклами. Усі завдання озвучені живим голосом, тож грати можуть навіть ті, хто ще не вміє читати. За кожну перемогу — зірочка ⭐, а за зірочки — наліпки з героями!</p>
    <div class="games">${GAMES.map((g) => `<a class="gcard" style="--gc:${g.c};--gcd:${g.cd}" href="${r}igry/${g.k}/"><div class="gcard__icon">${g.i}</div><h2>${esc(g.t)}</h2><p>${esc(g.d)}</p><span class="gcard__age">${g.a}</span></a>`).join('')}</div>`,
}));
for (const g of GAMES) {
  const t = GAME_SEO[g.k] || [g.d];
  write(`igry/${g.k}/index.html`, layout({
    url: `igry/${g.k}/`, title: `Гра «${g.t}» для дітей онлайн українською | З любов'ю до дітей`,
    desc: `${t[0]} ${t[1] || ''}`.slice(0, 158), h1: `${g.i} Гра «${esc(g.t)}»`,
    crumbs: [{ name: 'Ігри', url: 'igry/' }, { name: g.t, url: `igry/${g.k}/` }],
    jsonld: [{ '@context': 'https://schema.org', '@type': 'VideoGame', name: g.t, description: t.join(' '), inLanguage: 'uk', gamePlatform: 'Web browser', applicationCategory: 'Game', genre: 'Educational', audience: { '@type': 'PeopleAudience', suggestedMinAge: parseInt(g.a, 10) || 2 }, isAccessibleForFree: true, url: SITE + `igry/${g.k}/` }],
    body: (r) => `<div class="game-landing" style="--gc:${g.c};--gcd:${g.cd}"><div class="game-landing__icon">${g.i}</div><div>
        <div class="prose">${t.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
        <p class="tag">👶 Вік: ${g.a}</p>
        <a class="btn btn--big btn--pink" href="${r}#game=${g.k}">▶ Грати зараз</a></div></div>
      <section class="block"><h2>Інші ігри</h2><div class="games games--mini">${GAMES.filter((x) => x !== g).map((x) => `<a class="gcard" style="--gc:${x.c};--gcd:${x.cd}" href="${r}igry/${x.k}/"><div class="gcard__icon">${x.i}</div><h3>${esc(x.t)}</h3></a>`).join('')}</div></section>`,
  }));
}

/* ---------- завдання з батьками ---------- */
write('zavdannya/index.html', layout({
  url: 'zavdannya/', title: "Чим зайнятися з дитиною вдома: 24 ідеї ігор без гаджетів | З любов'ю до дітей",
  desc: 'Прості розвивальні заняття для дітей 1–5 років вдома й на прогулянці: творчість, рух, мовлення, логіка, природа. Кожне — з пісенькою.',
  h1: 'Чим зайнятися з дитиною: завдання з батьками', crumbs: [{ name: 'Завдання з батьками', url: 'zavdannya/' }],
  jsonld: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Завдання з батьками', itemListElement: TASKS.map((x, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}zavdannya/${x.id}/`, name: x.t })) }],
  body: (r) => `<p class="lead">Ідеї для спільного часу з малюком — без екрана, з простих речей, які є вдома. Кожне заняття пов’язане з пісенькою каналу: подивіться її разом, а тоді — до справи!</p>
    ${Object.entries(TCATS).map(([k, c]) => { const list = TASKS.filter((x) => x.cat === k); return `<section class="block"><h2>${c.e} ${c.t}</h2><div class="tasks">${list.map((x) => `<a class="tcard" style="--tc:${c.c}" href="${r}zavdannya/${x.id}/"><span class="tcard__emoji">${x.e}</span><b class="tcard__title">${esc(x.t)}</b><span class="tcard__meta">👶 ${x.age} р. · ⏱ ${x.time}</span></a>`).join('')}</div></section>`; }).join('')}`,
}));
for (const x of TASKS) {
  const c = TCATS[x.cat]; const song = SONGS.find((s) => s.id === x.video.id);
  write(`zavdannya/${x.id}/index.html`, layout({
    url: `zavdannya/${x.id}/`, title: `${x.t}: заняття з дитиною ${x.age} р. | З любов'ю до дітей`,
    desc: `${x.steps.slice(0, 2).join(' ')} ${x.tip}`.slice(0, 158), h1: `${x.e} ${esc(x.t)}`,
    crumbs: [{ name: 'Завдання з батьками', url: 'zavdannya/' }, { name: x.t, url: `zavdannya/${x.id}/` }],
    jsonld: [{ '@context': 'https://schema.org', '@type': 'HowTo', name: x.t, description: x.tip, inLanguage: 'uk', supply: x.need.map((n) => ({ '@type': 'HowToSupply', name: n })), step: x.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, text: s })) }],
    body: (r) => `<div class="task-page" style="--tc:${c.c}">
      <p class="song__meta"><span class="tag">${c.e} ${c.t}</span><span class="tag tag--soft">👶 від ${x.age} р.</span><span class="tag tag--soft">⏱ ${x.time}</span></p>
      <div class="task-full__cols">
        <section><h2>🧺 Що знадобиться</h2><ul>${x.need.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></section>
        <section><h2>👣 Як граємо</h2><ol>${x.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></section>
      </div>
      <p class="task-full__tip">💡 ${esc(x.tip)}</p>
      <h2>🎵 Пісенька до завдання</h2>
      ${liteYT(x.video.id, x.video.t)}
      ${song ? `<p class="more"><a href="${r}pisni/${song.slug}/">Про пісеньку «${esc(song.t)}» →</a></p>` : ''}
      <p class="cta-row"><a class="btn btn--pink" href="${r}#together">⭐ Позначити як виконане на сайті</a><a class="btn btn--outline" href="${r}zavdannya/">Усі завдання</a></p>
    </div>
    <section class="block"><h2>Ще ідеї: ${c.t.toLowerCase()}</h2><div class="tasks">${TASKS.filter((y) => y.cat === x.cat && y !== x).map((y) => `<a class="tcard" style="--tc:${c.c}" href="${r}zavdannya/${y.id}/"><span class="tcard__emoji">${y.e}</span><b class="tcard__title">${esc(y.t)}</b></a>`).join('')}</div></section>`,
  }));
}

/* ---------- друк ---------- */
write('druk/index.html', layout({
  url: 'druk/', title: "Прописи, лабіринти й розмальовки для дітей — роздрукувати безкоштовно | З любов'ю до дітей",
  desc: 'Безкоштовні аркуші А4 для дітей: прописи-доріжки, цифри 0–9, літери українською, лабіринти, «порахуй і запиши», розмальовки. Щоразу новий варіант.',
  h1: 'Аркуші для друку: прописи, лабіринти, розмальовки', crumbs: [{ name: 'Аркуші для друку', url: 'druk/' }],
  body: (r) => `<p class="lead">Готові завдання на аркуші А4 для занять олівцем. Натисніть «Друкувати» на головній — і кожного разу отримаєте новий варіант лабіринту чи прописів.</p>
    <div class="print-list">
      ${[['〰️', 'Прописи «Обведи доріжки»', 'Хвилі, зигзаги, петлі та сходинки — підготовка руки до письма. Від 3 років.'],
         ['🌀', 'Лабіринти', 'Щоразу новий лабіринт: допоможи трактору доїхати до хатинки. Від 4 років.'],
         ['🔢', 'Цифри 0–9', 'Обведи цифру по крапочках і порахуй картинки поруч. Від 4 років.'],
         ['🧮', 'Порахуй і запиши', 'Порахуй предмети в рядку та напиши число. Від 4 років.'],
         ['🔤', 'Пишемо літери', 'Великі друковані українські літери по крапочках. Від 5 років.'],
         ['🎨', 'Розмальовки', 'Трактор, будиночок, кульки, каченятко, сонечко, рибка. Від 2 років.']]
        .map(([e, t, d]) => `<div class="print-item"><span>${e}</span><div><h2>${t}</h2><p>${d}</p></div></div>`).join('')}
    </div>
    <p class="cta-row"><a class="btn btn--big btn--pink" href="${r}#together">🖨️ Перейти до друку</a></p>`,
}));

/* ---------- 404 ---------- */
write('404.html', layout({
  url: '404.html', abs: true, noindex: true, title: "Сторінку не знайдено | З любов'ю до дітей", desc: 'Такої сторінки немає.', h1: '🙈 Ой! Такої сторінки немає',
  body: (r) => `<p class="lead">Можливо, її сховав Бицьо Гицьо 🐮 Повертайтеся на головну — там багато пісеньок та ігор!</p><p class="cta-row"><a class="btn btn--big btn--pink" href="${r}">🏠 На головну</a><a class="btn btn--big btn--yellow" href="${r}igry/">🎮 Ігри</a></p>`,
}));


/* ---------- головна: статичні посилання для пошуковиків + мапа пісень для плеєра ---------- */
{
  const top = SONGS.filter((s) => s.c.includes('hits')).slice(0, 18);
  const block = `<!--SEO-LINKS-->
  <section class="seo-links" aria-label="Карта сайту">
    <h2>Популярне на сайті</h2>
    <ul>
      <li><a href="pisni/">Усі дитячі пісні українською</a></li><li><a href="kolyskovi/">Колискові пісні</a></li>
      <li><a href="igry/">Розвивальні ігри для дітей</a></li><li><a href="zavdannya/">Чим зайнятися з дитиною вдома</a></li>
      <li><a href="druk/">Прописи й лабіринти для друку</a></li><li><a href="heroi/">Герої мультиків</a></li>
      ${HEROES.map((h) => `<li><a href="heroi/${h.key}/">${esc(h.name)} — пісні</a></li>`).join('')}
      ${GAMES.map((g) => `<li><a href="igry/${g.k}/">Гра «${esc(g.t)}»</a></li>`).join('')}
      ${top.map((s) => `<li><a href="pisni/${s.slug}/">${esc(s.t)}</a></li>`).join('')}
      ${TASKS.slice(0, 12).map((x) => `<li><a href="zavdannya/${x.id}/">${esc(x.t)}</a></li>`).join('')}
    </ul>
  </section>
  <!--/SEO-LINKS-->`;
  let home = read('index.html');
  home = home.includes('<!--SEO-LINKS-->') ? home.replace(/<!--SEO-LINKS-->[\s\S]*?<!--\/SEO-LINKS-->/, block.trim()) : home.replace('</main>', `${block}\n</main>`);
  write('index.html', home);
  write('js/slugs.js', `// Згенеровано tools/build.mjs — id відео → сторінка пісні\nwindow.SLUGS=${JSON.stringify(Object.fromEntries(SONGS.map((s) => [s.id, s.slug])))};\n`);
}

/* ---------- sitemap + robots ---------- */
pages.unshift({ url: '' });
const sm = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${pages.map((p) => `<url><loc>${SITE}${p.url}</loc><lastmod>${TODAY}</lastmod>${p.video ? `
  <video:video><video:thumbnail_loc>${thumb(p.video.id)}</video:thumbnail_loc><video:title>${esc(p.video.t)}</video:title><video:description>${esc((p.video.paras[0] || `Дитяча пісенька «${p.video.t}» українською.`).slice(0, 1000))}</video:description><video:player_loc>https://www.youtube.com/embed/${p.video.id}</video:player_loc>${p.video.len ? `<video:duration>${p.video.len}</video:duration>` : ''}${p.video.date ? `<video:publication_date>${p.video.date}</video:publication_date>` : ''}<video:family_friendly>yes</video:family_friendly></video:video>` : ''}</url>`).join('\n')}
</urlset>
`;
write('sitemap.xml', sm);
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /tools/\n\nSitemap: ${SITE}sitemap.xml\n`);
console.log(`Готово: ${pages.length} сторінок у sitemap (${SONGS.length} пісень, ${HEROES.length} героїв, ${GAMES.length} ігор, ${TASKS.length} завдань).`);
