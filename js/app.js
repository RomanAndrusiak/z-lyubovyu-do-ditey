/* ==========================================================
   З любов'ю до дітей — основна логіка сайту
   ========================================================== */
(function () {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const thumb = (id, q = 'hqdefault') => `https://i.ytimg.com/vi/${id}/${q}.jpg`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------------- Герої (персонажі каналу) ---------------- */
  const HEROES = [
    { key: 'traktor',  name: 'Трактор Траляляктор', color: '#ff8c42', list: 'PLElG6fwk_0Um20ePItQvK2PNqvw-Ve8LT', text: 'Веселий помаранчевий трактор: вчить кольори, працює на фермі й обожнює пригоди.' },
    { key: 'bytsio',   name: 'Бицьо Гицьо',         color: '#9b5de5', list: 'PLElG6fwk_0Unekj8rTD9Xx-gibAVr6l7L', text: 'Кумедний бичок і його друзі з подвір’я. Арам-зам-зам!' },
    { key: 'knopka',   name: 'Кнопка Мацьопка',     color: '#ff4d4d', list: 'PLElG6fwk_0UlmvYLtx6p_gaAeROTOdp_M', text: 'Рудий непосида, що дружить із кольоровими кульками.' },
    { key: 'kachenya', name: 'Каченятко',           color: '#f2b705', list: 'PLElG6fwk_0UkJ6NZe69IZ7ZZ2A1us89VE', text: 'Маленьке каченятко, яке вітає родину й допомагає старшим.' },
    { key: 'lyalya',   name: 'Бджілка Ляля',        color: '#ffb000', list: 'PLElG6fwk_0UlfX1S3pGqttdYB84J4nL3R', text: 'Працьовита бджілка з дзвінкими пісеньками.' },
    { key: 'khrulya',  name: 'Хруля',               color: '#ff5fa2', list: 'PLElG6fwk_0Uls9s5Jey9FIAc9LIEg8ZLz', text: 'Рожеве поросятко-суперводій та його друзі.' },
    { key: 'gavryky',  name: 'Гаврики Динозаврики', color: '#38b6ff', list: 'PLElG6fwk_0UnYqP6osXPw86K9P636k85L', text: 'Кумедні динозаврики, які граються і святкують разом.' },
    { key: 'sosyska',  name: 'Сосиска Артистка',    color: '#e23d86', list: 'PLElG6fwk_0Uk-X8HOF-g1eyZUQYoJqvTZ', text: 'Яскрава артистка, яка вміє все — навіть керувати трактором!' },
    { key: 'pupsyk',   name: 'Пупсик',              color: '#5ccf6b', list: 'PLElG6fwk_0Ukx7sHeqtjPKurJw4uU_DDC', text: 'Малюк Пупсик ходить у дитсадок і стає суперзіркою.' },
    { key: 'myshka',   name: 'Капці-Лапці',         color: '#8d6e63', list: 'PLElG6fwk_0UnnhjWZtXjTm7DU9he8IXHk', text: 'Пісеньки, під які весело тупотіти ніжками.' },
  ];

  /* ---------------- Зірочки (без реєстрації — у браузері) ---------------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('zld_' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('zld_' + k, JSON.stringify(v)); } catch { /* приватний режим */ } },
  };
  let stars = store.get('stars', 0);
  const starsCount = $('#starsCount');
  const starsPill = $('#starsPill');
  starsCount.textContent = stars;
  function addStars(n = 1, game) {
    stars += n; store.set('stars', stars);
    if (game) { const g = store.get('gs', {}); g[game] = (g[game] || 0) + n; store.set('gs', g); }
    starsCount.textContent = stars;
    starsPill.classList.remove('bump'); void starsPill.offsetWidth; starsPill.classList.add('bump');
    document.dispatchEvent(new CustomEvent('stars-changed'));
  }

  /* ---------------- Звуки (синтезовані, без файлів) ---------------- */
  let soundOn = store.get('sound', true);
  const soundBtn = $('#soundToggle');
  const paintSound = () => { soundBtn.textContent = soundOn ? '🔊' : '🔇'; };
  paintSound();
  soundBtn.addEventListener('click', () => { soundOn = !soundOn; store.set('sound', soundOn); paintSound(); if (soundOn) sfx('click'); else stopVoice(); });
  let ctx;
  function tone(freq, start, dur, type = 'sine', vol = .18, slide) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, ctx.currentTime + start);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, ctx.currentTime + start + dur);
    g.gain.setValueAtTime(0, ctx.currentTime + start);
    g.gain.linearRampToValueAtTime(vol, ctx.currentTime + start + .01);
    g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + start + dur);
    o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + start); o.stop(ctx.currentTime + start + dur + .05);
  }
  function sfx(name) {
    if (!soundOn) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      switch (name) {
        case 'click': tone(660, 0, .08, 'triangle', .12); break;
        case 'flip': tone(520, 0, .07, 'triangle', .12, 780); break;
        case 'pop': tone(900, 0, .12, 'square', .08, 120); tone(300, .02, .1, 'sine', .15, 80); break;
        case 'good': tone(660, 0, .14, 'triangle'); tone(990, .1, .22, 'triangle'); break;
        case 'bad': tone(300, 0, .18, 'sine', .15, 180); tone(220, .15, .25, 'sine', .12, 140); break;
        case 'paint': tone(500 + Math.random() * 300, 0, .1, 'sine', .1, 900); break;
        case 'win': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .11, .25, 'triangle', .16)); break;
      }
    } catch { /* без звуку */ }
  }

  /* ---------------- Озвучка: заздалегідь записаний живий голос (audio/*.mp3) ----------------
     speak('abc_3') програє audio/abc_3.mp3 і повертає Promise, що завершується, коли фраза доказана.
     Один спільний <audio>, щоб на телефонах звук працював і після першого дотику. */
  const voice = new Audio(); voice.preload = 'auto';
  let voiceDone = null;
  function finishVoice() { if (voiceDone) { const f = voiceDone; voiceDone = null; f(); } }
  voice.addEventListener('ended', finishVoice); voice.addEventListener('error', finishVoice);
  function speak(key) {
    return new Promise((res) => {
      finishVoice();
      if (!key || !soundOn) return res();
      voiceDone = res;
      voice.src = `audio/${key}.mp3`;
      voice.play().catch(() => { if (voiceDone === res) finishVoice(); });
      setTimeout(() => { if (voiceDone === res) finishVoice(); }, 8000); // страховка, якщо щось не завантажилось
    });
  }
  function stopVoice() { if (!voice.paused) voice.pause(); finishVoice(); }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  /* нота для ксилофона */
  function note(freq) {
    if (!soundOn) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      tone(freq, 0, 1.1, 'sine', .22); tone(freq * 2, 0, .5, 'triangle', .06); tone(freq * 4, 0, .15, 'sine', .03);
    } catch { /* без звуку */ }
  }

  /* ---------------- Тост ---------------- */
  let toastT;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
  }

  /* ---------------- Конфеті ---------------- */
  const cv = $('#confetti'), cx = cv.getContext('2d');
  let parts = [], raf = null;
  const CONF_COLORS = ['#ff5fa2', '#ffd23f', '#38b6ff', '#5ccf6b', '#9b5de5', '#ff8c42'];
  function confetti(n = 160) {
    cv.width = innerWidth; cv.height = innerHeight;
    for (let i = 0; i < n; i++) {
      parts.push({
        x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .45,
        vx: (Math.random() - .5) * 18, vy: -Math.random() * 18 - 6,
        s: 6 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - .5) * .4,
        c: CONF_COLORS[i % CONF_COLORS.length], shape: Math.random() < .3 ? 'c' : 'r', life: 0,
      });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    cx.clearRect(0, 0, cv.width, cv.height);
    parts.forEach((p) => {
      p.vy += .45; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life++;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c;
      if (p.shape === 'c') { cx.beginPath(); cx.arc(0, 0, p.s / 2, 0, 7); cx.fill(); }
      else cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      cx.restore();
    });
    parts = parts.filter((p) => p.y < cv.height + 40 && p.life < 400);
    raf = parts.length ? requestAnimationFrame(tick) : (cx.clearRect(0, 0, cv.width, cv.height), null);
  }

  /* ---------------- Заголовок-веселка ---------------- */
  (function rainbow() {
    const el = $('#rainbowTitle'); const colors = ['#ff5fa2', '#ff8c42', '#f2b705', '#5ccf6b', '#38b6ff', '#9b5de5'];
    let i = 0;
    // кожне слово — окремий блок без переносу, щоб заголовок не рвався посеред слова
    el.innerHTML = el.textContent.split(' ').map((word) => `<span class="word">${[...word].map((ch) => {
      const c = colors[i % colors.length]; const d = (i * .09).toFixed(2); i++;
      return `<span class="ch" style="color:${c};animation-delay:${d}s">${esc(ch)}</span>`;
    }).join('')}</span>`).join(' ');
  })();

  /* ---------------- Кульки у hero ---------------- */
  (function balloons() {
    const box = $('#heroBalloons'); const colors = ['#ff5fa2', '#ffd23f', '#5ccf6b', '#9b5de5', '#ff8c42', '#38b6ff', '#ff4d4d'];
    for (let i = 0; i < 9; i++) {
      const b = document.createElement('div'); b.className = 'balloon';
      const s = .6 + Math.random() * .6;
      b.style.cssText = `left:${(i / 9) * 100 + Math.random() * 6}%;background:${colors[i % colors.length]};animation-duration:${14 + Math.random() * 12}s;animation-delay:${-Math.random() * 20}s;scale:${s}`;
      box.appendChild(b);
    }
  })();

  /* ---------------- Навігація ---------------- */
  const burger = $('#burger'), nav = $('#nav');
  burger.addEventListener('click', () => { burger.classList.toggle('open'); nav.classList.toggle('open'); });
  $$('#nav a').forEach((a) => a.addEventListener('click', () => { burger.classList.remove('open'); nav.classList.remove('open'); }));
  addEventListener('scroll', () => $('#topbar').classList.toggle('scrolled', scrollY > 10), { passive: true });
  const navLinks = $$('#nav a');
  const spy = new IntersectionObserver((ents) => {
    ents.forEach((e) => {
      if (e.isIntersecting) navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['songs', 'heroes', 'games', 'together', 'lullaby', 'parents'].forEach((id) => spy.observe(document.getElementById(id)));

  /* ---------------- Модалки ---------------- */
  function openModal(m) { m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }
  function closeModal(m) {
    m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
    if (m.id === 'videoModal') $('#playerSlot').innerHTML = '';
    if (m.id === 'gameModal') document.dispatchEvent(new Event('game-close'));
    stopVoice();
  }
  $$('.modal').forEach((m) => m.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(m); }));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') $$('.modal.open').forEach(closeModal); });

  /* ---------------- Плеєр ---------------- */
  const EMBED = 'https://www.youtube-nocookie.com/embed/';
  const vm = $('#videoModal');
  let queue = [], qi = 0;
  function frame(src, title) {
    return `<iframe src="${src}" title="${esc(title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
  }
  function playAt(i) {
    qi = (i + queue.length) % queue.length; const v = queue[qi];
    if (Reco && v.c) Reco.trackVideo(v);
    $('#playerSlot').innerHTML = frame(`${EMBED}${v.id}?autoplay=1&rel=0&modestbranding=1&hl=uk`, v.t);
    $('#videoTitle').textContent = v.t;
    const slug = (window.SLUGS || {})[v.id]; const sl = $('#songLink'); sl.hidden = !slug; if (slug) sl.href = `pisni/${slug}/`;
    $('#prevVideo').style.visibility = $('#nextVideo').style.visibility = queue.length > 1 ? 'visible' : 'hidden';
  }
  function playVideo(list, i) { queue = list; playAt(i); openModal(vm); }
  function playPlaylist(id, title) {
    queue = []; if (Reco) Reco.trackPlaylist(id);
    $('#playerSlot').innerHTML = frame(`${EMBED}videoseries?list=${id}&autoplay=1&rel=0&modestbranding=1&hl=uk`, title);
    $('#videoTitle').textContent = title; $('#songLink').hidden = true;
    $('#prevVideo').style.visibility = $('#nextVideo').style.visibility = 'hidden';
    openModal(vm);
  }
  $('#prevVideo').addEventListener('click', () => playAt(qi - 1));
  $('#nextVideo').addEventListener('click', () => playAt(qi + 1));

  /* ---------------- Пісенька дня ---------------- */
  const VIDEOS = window.VIDEOS || [];
  const Reco = window.Reco;
  // «Нове» — відео, що вийшло за останні 30 днів (рахується автоматично з дати)
  VIDEOS.forEach((v) => { v.n = v.d ? Date.now() - Date.parse(v.d) < 30 * 864e5 : !!v.n; });
  const byDate = (a, b) => (b.d || '').localeCompare(a.d || '');
  (function today() {
    const pool = VIDEOS.filter((v) => v.c.includes('hits') || v.n);
    const day = Math.floor(Date.now() / 864e5);
    const personal = Reco && Reco.hasProfile();
    // з профілем — найкраща рекомендація серед того, що ще не дивились; без профілю — по черзі з хітів і новинок
    const v = personal ? (Reco.rank(VIDEOS.filter((x) => !Reco.recent().includes(x)), { n: 1 })[0] || pool[day % pool.length]) : pool[day % pool.length];
    if (personal) $('#todayCard .kicker').textContent = '💖 Пісенька дня — спеціально для тебе';
    $('#todayTitle').textContent = v.t;
    $('#todayMedia').innerHTML = `<img src="${thumb(v.id, 'maxresdefault')}" alt="${esc(v.t)}" onerror="this.src='${thumb(v.id)}'"><span class="play-btn"></span>`;
    const go = () => playVideo([v], 0);
    $('#todayMedia').addEventListener('click', go); $('#todayPlay').addEventListener('click', go);
  })();

  /* ---------------- Каталог пісеньок ---------------- */
  const CATS = [
    { k: 'all', e: '✨', t: 'Усі', c: '#9b5de5' },
    { k: 'new', e: '🆕', t: 'Нові', c: '#5ccf6b' },
    { k: 'hits', e: '⭐', t: 'Хіти', c: '#f2b705' },
    { k: 'cars', e: '🚜', t: 'Машинки', c: '#ff8c42' },
    { k: 'animals', e: '🐮', t: 'Тваринки', c: '#ff5fa2' },
    { k: 'dance', e: '💃', t: 'Руханки', c: '#38b6ff' },
    { k: 'learn', e: '🎓', t: 'Вчимося', c: '#7c4dff' },
    { k: 'winter', e: '❄️', t: 'Зимові', c: '#26c6da' },
    { k: 'sleep', e: '🌙', t: 'Колискові', c: '#3f3d8f' },
  ];
  let cat = 'all', query = '', shown = 12;
  const grid = $('#videoGrid'), moreBtn = $('#moreBtn');
  $('#chips').innerHTML = CATS.map((c) => `<button class="chip${c.k === cat ? ' active' : ''}" data-k="${c.k}" style="--cc:${c.c}" role="tab"><span class="e">${c.e}</span>${c.t}</button>`).join('');
  $('#chips').addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    sfx('click'); cat = b.dataset.k; shown = 12; filteredCache = null; if (Reco) Reco.trackCat(cat);
    $$('.chip').forEach((x) => x.classList.toggle('active', x === b)); renderGrid();
  });
  $('#search').addEventListener('input', (e) => { query = e.target.value.trim().toLowerCase(); shown = 12; filteredCache = null; renderGrid(); });
  moreBtn.addEventListener('click', () => { shown += 12; renderGrid(true); });

  let filteredCache = null;
  function filtered() {
    if (filteredCache) return filteredCache;
    const list = VIDEOS.filter((v) =>
      (cat === 'all' || (cat === 'new' ? v.n : v.c.includes(cat))) &&
      (!query || v.t.toLowerCase().includes(query)));
    // «Нові» — за датою; решта — з профілем за рекомендаціями, без профілю — спершу свіже
    filteredCache = cat === 'new' || !(Reco && Reco.hasProfile()) ? list.sort(byDate) : Reco.rank(list, { diverse: cat === 'all' && !query });
    if (cat === 'all' && !query && !(Reco && Reco.hasProfile())) {
      // без профілю: новинки, а далі хіти й решта впереміш
      const fresh = list.filter((v) => v.n), rest = list.filter((v) => !v.n).sort((a, b) => (b.c.includes('hits') - a.c.includes('hits')));
      filteredCache = [...fresh, ...rest];
    }
    return filteredCache;
  }
  function renderGrid(append) {
    const list = filtered();
    const from = append ? grid.children.length : 0;
    if (!append) grid.innerHTML = '';
    if (!list.length) { grid.innerHTML = '<div class="empty">🙈 Нічого не знайшли. Спробуй інше слово!</div>'; moreBtn.hidden = true; return; }
    const html = list.slice(from, shown).map((v, i) => {
      const badge = v.n ? '<span class="vcard__badge vcard__badge--new">Нове</span>' : (v.c.includes('hits') ? '<span class="vcard__badge">⭐ Хіт</span>' : '');
      return `<button class="vcard" data-i="${from + i}" style="animation-delay:${(i % 12) * 40}ms">
        <div class="vcard__thumb"><img loading="lazy" src="${thumb(v.id)}" alt="">${badge}<span class="play-btn"></span></div>
        <div class="vcard__body"><div class="vcard__title">${esc(v.t)}</div>${v.v ? `<div class="vcard__meta">👀 ${esc(v.v)} переглядів</div>` : ''}</div>
      </button>`;
    }).join('');
    grid.insertAdjacentHTML('beforeend', html);
    moreBtn.hidden = shown >= list.length;
  }
  grid.addEventListener('click', (e) => { const c = e.target.closest('.vcard'); if (c) playVideo(filtered(), +c.dataset.i); });
  renderGrid();

  /* ---------------- Персональні рядки: «Тобі сподобається» і «Нещодавно переглянуте» ---------------- */
  const forYou = $('#forYou');
  let fyLists = {};
  const mini = (v, i, row) => `<button class="vmini" data-row="${row}" data-i="${i}"><span class="vmini__thumb"><img loading="lazy" src="${thumb(v.id, 'mqdefault')}" alt="">${v.n ? '<i>Нове</i>' : ''}</span><span class="vmini__t">${esc(v.t)}</span></button>`;
  function renderForYou() {
    if (!Reco) return;
    const personal = Reco.hasProfile();
    const recs = personal ? Reco.rank(VIDEOS, { n: 12 }) : VIDEOS.filter((v) => v.c.includes('hits')).slice(0, 12);
    const recent = Reco.recent().slice(0, 10);
    fyLists = { r: recs, h: recent };
    const fav = personal ? Reco.favCats().slice(0, 2).map((c) => (CATS.find((x) => x.k === c) || {}).t).filter(Boolean) : [];
    forYou.innerHTML = `<div class="fy-row"><div class="fy-head"><h3>${personal ? '💖 Тобі сподобається' : '🔥 Найулюбленіше в малят'}</h3>
        ${fav.length ? `<span class="fy-why">бо ти любиш: ${fav.map((f) => `<b>${esc(f.toLowerCase())}</b>`).join(' і ')}</span>` : ''}</div>
        <div class="fy-scroll">${recs.map((v, i) => mini(v, i, 'r')).join('')}</div></div>
      ${recent.length ? `<div class="fy-row"><div class="fy-head"><h3>⏪ Нещодавно переглянуте</h3></div><div class="fy-scroll">${recent.map((v, i) => mini(v, i, 'h')).join('')}</div></div>` : ''}`;
  }
  forYou.addEventListener('click', (e) => { const b = e.target.closest('.vmini'); if (b) playVideo(fyLists[b.dataset.row], +b.dataset.i); });
  renderForYou();
  // після закриття плеєра оновлюємо рекомендації (вже з урахуванням переглянутого)
  let wasOpen = false;
  vm.addEventListener('transitionend', (e) => {
    if (e.target !== vm) return;
    if (vm.classList.contains('open')) { wasOpen = true; return; }
    if (wasOpen) { wasOpen = false; renderForYou(); filteredCache = null; }
  });

  /* ---------------- Плейлисти ---------------- */
  const PL = (window.PLAYLISTS || []).filter((p) => p.th && !/shorts/i.test(p.t));
  $('#playlistRow').innerHTML = PL.map((p) => `<button class="pcard" data-id="${p.id}" data-t="${esc(p.t)}">
      <div class="pcard__thumb"><img loading="lazy" src="${thumb(p.th, 'mqdefault')}" alt=""></div>
      <div class="pcard__title">${esc(p.t)}</div></button>`).join('');
  $('#playlistRow').addEventListener('click', (e) => { const c = e.target.closest('.pcard'); if (c) playPlaylist(c.dataset.id, c.dataset.t); });

  /* ---------------- Герої ---------------- */
  const favH = Reco ? Reco.favHeroes() : [];
  const heroesSorted = [...HEROES].sort((a, b) => (favH.indexOf(a.key) + 1 || 99) - (favH.indexOf(b.key) + 1 || 99));
  $('#heroesGrid').innerHTML = heroesSorted.map((h) => `<div class="hcard reveal" style="--hc:${h.color}">${favH[0] === h.key ? '<span class="fav-badge">💖 Улюблений</span>' : ''}
      <img class="hcard__img" src="img/chars/${h.key}.jpg" alt="${esc(h.name)}" loading="lazy">
      <h3>${esc(h.name)}</h3><p>${esc(h.text)}</p>
      <button class="btn btn--small" data-list="${h.list}" data-t="${esc(h.name)}">▶ Пісеньки</button></div>`).join('');
  $('#heroesGrid').addEventListener('click', (e) => {
    const card = e.target.closest('.hcard'); if (!card) return;
    const b = $('button', card); playPlaylist(b.dataset.list, b.dataset.t);
  });

  /* ---------------- Колискові ---------------- */
  (function lullaby() {
    const LUL = VIDEOS.filter((v) => v.c.includes('sleep')).slice(0, 4);
    const LIST = 'PLElG6fwk_0UmvOSn0l72d0XznsCI3n-KU';
    const fw = $('#lullabyFrame');
    const set = (src, t) => { fw.innerHTML = frame(src, t); };
    $('#lullabyCover').addEventListener('click', () => set(`${EMBED}videoseries?list=${LIST}&autoplay=1&rel=0&hl=uk`, 'Колискові'));
    $('#lullabyList').innerHTML = LUL.map((v, i) => `<button class="lullaby-item" data-i="${i}"><img loading="lazy" src="${thumb(v.id, 'mqdefault')}" alt=""><span>${esc(v.t)}</span></button>`).join('');
    $('#lullabyList').addEventListener('click', (e) => {
      const b = e.target.closest('.lullaby-item'); if (!b) return; const v = LUL[+b.dataset.i];
      set(`${EMBED}${v.id}?autoplay=1&rel=0&hl=uk`, v.t); fw.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    const sky = $('#nightStars');
    for (let i = 0; i < 90; i++) {
      const s = document.createElement('i'); s.className = 'star' + (Math.random() < .15 ? ' big' : '');
      s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;animation-duration:${2 + Math.random() * 4}s;animation-delay:${-Math.random() * 5}s`;
      sky.appendChild(s);
    }
  })();

  /* ---------------- Батькам ---------------- */
  const TIPS = [
    { id: 'PLElG6fwk_0UlVbx7xFtJ2g_iaHR4bFUmH', i: '🪥', t: 'Корисні звички', s: 'Чистимо зубки, миємо ручки', c: '#38b6ff' },
    { id: 'PLElG6fwk_0UlfxBv_rz3SrkujYzadbHKP', i: '🚽', t: 'Як навчитися ходити на горщик', s: 'Весело й без сліз', c: '#5ccf6b' },
    { id: 'PLCcL5fMTUK1w', i: '🥕', t: 'Вчимося їсти корисну їжу', s: 'Ням-ням, овочі та фрукти', c: '#ff8c42' },
    { id: 'PLElG6fwk_0UnKX7JpaWYwf-eVToNfXq6Q', i: '🤸', t: 'Фізкультхвилинки', s: 'Рухаємося разом із героями', c: '#ff5fa2' },
    { id: 'PLElG6fwk_0UnPH_-tDdJJnFKBrRi5ubgT', i: '💪', t: 'Пісні про здоров’я', s: 'Гігієна й добрі звички', c: '#9b5de5' },
    { id: 'PLElG6fwk_0UmOzwcwkxEABTLWA4EbM3R8', i: '⭐', t: 'Улюблені пісні малят', s: 'Хіти, які знають напам’ять', c: '#f2b705' },
  ];
  $('#parentPlaylists').innerHTML = TIPS.map((t) => `<button class="tip reveal" style="--tc:${t.c}" data-id="${t.id}" data-t="${esc(t.t)}"><span class="tip__icon">${t.i}</span><b>${esc(t.t)}</b><small>${esc(t.s)}</small></button>`).join('');
  $('#parentPlaylists').addEventListener('click', (e) => { const b = e.target.closest('.tip'); if (b) playPlaylist(b.dataset.id, b.dataset.t); });

  /* ---------------- Поява при скролі ---------------- */
  $$('.section__head, .today, .stat, .about-card, .night__text, .night__player').forEach((el) => el.classList.add('reveal'));
  const rev = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); rev.unobserve(e.target); } }), { threshold: .12 });
  const watchReveal = () => $$('.reveal:not(.in)').forEach((el) => rev.observe(el));
  watchReveal();

  $('#year').textContent = new Date().getFullYear();

  /* ---------------- API для ігор ---------------- */
  const resetBtn = $('#resetReco');
  if (resetBtn) resetBtn.addEventListener('click', () => { if (confirm('Очистити історію переглядів і вподобання на цьому пристрої?')) { Reco.reset(); location.reload(); } });

  window.App = { $, $$, esc, sfx, speak, stopVoice, wait, note, toast, confetti, addStars, store, openModal, closeModal, playVideo, HEROES, watchReveal };
})();
