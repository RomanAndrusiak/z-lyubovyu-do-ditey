/* ==========================================================
   Рекомендації «Тобі сподобається»
   ----------------------------------------------------------
   Без реєстрації: профіль інтересів живе лише в браузері (localStorage).

   Як це працює:
   1) Сигнали. Кожна дія додає «вагу» інтересам:
        перегляд пісні ............ +3 її рубрикам (машинки, тваринки…) і її герою
        добірка героя ............. +2 герою
        вибір рубрики ............. +0.5 рубриці
        запуск гри / перемога ..... +1 / +2 грі
        виконане завдання ......... +2 рубрикам пісні до завдання
   2) Забування. Інтереси «згасають» з періодом напіврозпаду 7 днів —
      якщо дитина переключилась із тракторів на колискові, сайт це помітить.
   3) Оцінка пісні = 1.6·інтерес + 0.5·свіжість + 0.4·популярність
                     + трохи випадковості (щодня інша) − штраф за щойно переглянуте.
   4) Різноманіття. Добираючи список, кожна наступна пісня з тієї ж рубрики
      отримує штраф — щоб у рекомендаціях не було 10 тракторів поспіль.
   ========================================================== */
(function () {
  'use strict';
  const KEY = 'zld_profile';
  const HALF_LIFE = 7 * 864e5;
  const HERO_KW = { traktor: /траляляктор|трактор/i, bytsio: /биц|биць/i, knopka: /мацьопк/i, kachenya: /каченя/i, lyalya: /ляля|бджілк/i,
    khrulya: /хрул/i, gavryky: /гаврик|динозавр/i, sosyska: /сосиск/i, pupsyk: /пупсик/i, myshka: /капці/i };
  const HERO_LISTS = { 'PLElG6fwk_0Um20ePItQvK2PNqvw-Ve8LT': 'traktor', 'PLElG6fwk_0Unekj8rTD9Xx-gibAVr6l7L': 'bytsio', 'PLElG6fwk_0UnDB0ej8etSgTKqa8us4V6h': 'bytsio',
    'PLElG6fwk_0UlmvYLtx6p_gaAeROTOdp_M': 'knopka', 'PLElG6fwk_0UkJ6NZe69IZ7ZZ2A1us89VE': 'kachenya', 'PLElG6fwk_0UlfX1S3pGqttdYB84J4nL3R': 'lyalya',
    'PLElG6fwk_0Uls9s5Jey9FIAc9LIEg8ZLz': 'khrulya', 'PLElG6fwk_0UnYqP6osXPw86K9P636k85L': 'gavryky', 'PLElG6fwk_0Uk-X8HOF-g1eyZUQYoJqvTZ': 'sosyska',
    'PLElG6fwk_0Ukx7sHeqtjPKurJw4uU_DDC': 'pupsyk', 'PLElG6fwk_0UnnhjWZtXjTm7DU9he8IXHk': 'myshka', 'PLElG6fwk_0UnfE7EfWHyjHW9XT17YbtPN': 'traktor',
    'PLElG6fwk_0UmvOSn0l72d0XznsCI3n-KU': '#sleep', 'PLElG6fwk_0UnUQzb9Y5mM3p0TJ_Tu2Oe2': '#dance', 'PLElG6fwk_0UnKX7JpaWYwf-eVToNfXq6Q': '#dance', 'PLElG6fwk_0UnoZR2zDfhrLjamzDFPbD4Z': '#winter' };

  const empty = () => ({ v: 1, cats: {}, heroes: {}, games: {}, recent: [], seen: {}, t: Date.now() });
  let P;
  try { P = JSON.parse(localStorage.getItem(KEY)) || empty(); } catch { P = empty(); }

  // «згасання» інтересів з часом
  (function decay() {
    const f = Math.pow(0.5, Math.max(0, Date.now() - (P.t || Date.now())) / HALF_LIFE);
    if (f < 0.999) for (const m of [P.cats, P.heroes, P.games]) for (const k in m) { m[k] *= f; if (m[k] < 0.05) delete m[k]; }
    P.t = Date.now();
  })();
  const save = () => { P.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(P)); } catch { /* приватний режим */ } };
  const bump = (m, k, w) => { if (k) m[k] = (m[k] || 0) + w; };
  const heroOf = (title) => Object.keys(HERO_KW).find((k) => HERO_KW[k].test(title)) || null;
  const realCats = (v) => (v.c || []).filter((c) => c !== 'hits');

  /* ---------- сигнали ---------- */
  function trackVideo(v, w = 3) {
    realCats(v).forEach((c) => bump(P.cats, c, w));
    bump(P.heroes, heroOf(v.t), w);
    P.recent = [v.id, ...P.recent.filter((x) => x !== v.id)].slice(0, 24);
    P.seen[v.id] = (P.seen[v.id] || 0) + 1;
    save(); changed();
  }
  function trackPlaylist(id) {
    const h = HERO_LISTS[id]; if (!h) return;
    if (h[0] === '#') bump(P.cats, h.slice(1), 2); else bump(P.heroes, h, 2);
    save(); changed();
  }
  function trackCat(c) { if (c && !['all', 'new', 'hits'].includes(c)) { bump(P.cats, c, 0.5); save(); } }
  function trackGame(k, w = 1) { bump(P.games, k, w); save(); }
  function trackVideoInterest(id, w = 2) { const v = (window.VIDEOS || []).find((x) => x.id === id); if (v) { realCats(v).forEach((c) => bump(P.cats, c, w)); bump(P.heroes, heroOf(v.t), w); save(); } }

  /* ---------- оцінювання ---------- */
  const norm = (m) => { const mx = Math.max(0, ...Object.values(m)); return (k) => (mx > 0 && m[k] ? m[k] / mx : 0); };
  const total = () => [P.cats, P.heroes, P.games].reduce((s, m) => s + Object.values(m).reduce((a, b) => a + b, 0), 0);
  const hasProfile = () => total() >= 2.5;
  const day = Math.floor(Date.now() / 864e5);
  const jitter = (id) => { let h = day * 2654435761; for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 2246822519) >>> 0; return (h % 1000) / 1000; };
  const views = (v) => { if (!v.v) return 0; const n = parseFloat(String(v.v).replace(',', '.')); return /млн/.test(v.v) ? n * 1e6 : /тис/.test(v.v) ? n * 1e3 : n; };
  const daysOld = (v) => (v.d ? (Date.now() - Date.parse(v.d)) / 864e5 : 9999);

  function scorer() {
    const nc = norm(P.cats), nh = norm(P.heroes);
    return (v) => {
      const cats = realCats(v);
      const catI = cats.length ? Math.max(...cats.map(nc)) : 0;
      const h = heroOf(v.t), heroI = h ? nh(h) : 0;
      const interest = 0.65 * catI + 0.35 * heroI;
      const age = daysOld(v), fresh = age <= 14 ? 1 : age <= 45 ? 0.5 : 0;
      const pop = Math.min(1, Math.log10(1 + views(v)) / 6.5) * 0.7 + (v.c.includes('hits') ? 0.3 : 0);
      const ri = P.recent.indexOf(v.id);
      const seenPen = ri >= 0 && ri < 4 ? 1.2 : ri >= 0 && ri < 12 ? 0.4 : (P.seen[v.id] || 0) >= 4 ? 0.3 : 0;
      return 1.6 * interest + 0.5 * fresh + 0.4 * pop + 0.18 * jitter(v.id) - seenPen;
    };
  }
  // ранжування з різноманіттям (жадібний MMR)
  function rank(list, { n = list.length, diverse = true } = {}) {
    const sc = scorer();
    const pool = list.map((v) => ({ v, s: sc(v) }));
    if (!diverse) return pool.sort((a, b) => b.s - a.s).slice(0, n).map((x) => x.v);
    const out = [], used = {}, titles = new Set();
    while (out.length < n && pool.length) {
      let bi = 0, bs = -Infinity;
      pool.forEach((x, i) => { const pen = realCats(x.v).reduce((m, c) => Math.max(m, used[c] || 0), 0) * 0.22; const s = x.s - pen; if (s > bs) { bs = s; bi = i; } });
      const [x] = pool.splice(bi, 1); const tk = x.v.t.replace(/\s*\(збірка\)$/, '').toLowerCase();
      if (titles.has(tk)) continue; titles.add(tk); out.push(x.v); realCats(x.v).forEach((c) => { used[c] = (used[c] || 0) + 1; });
    }
    return out;
  }
  const recent = () => { const by = Object.fromEntries((window.VIDEOS || []).map((v) => [v.id, v])); return P.recent.map((id) => by[id]).filter(Boolean); };
  const favCats = () => Object.entries(P.cats).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const favHeroes = () => Object.entries(P.heroes).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const gameScore = (k) => P.games[k] || 0;
  function reset() { P = empty(); save(); changed(); }

  let listeners = [];
  const changed = () => listeners.forEach((f) => { try { f(); } catch { /* */ } });
  const onChange = (f) => listeners.push(f);

  window.Reco = { trackVideo, trackPlaylist, trackCat, trackGame, trackVideoInterest, hasProfile, rank, recent, favCats, favHeroes, gameScore, heroOf, reset, onChange };
})();
