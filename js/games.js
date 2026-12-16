/* ==========================================================
   З любов'ю до дітей — ігри та завдання
   ========================================================== */
(function () {
  'use strict';
  const { $, $$, esc, sfx, speak, ukVoice, toast, confetti, addStars, store, openModal, HEROES, watchReveal } = window.App;

  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (a) => a[rnd(a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const CHAR_IMGS = [...HEROES.map((h) => h.key), 'korivka', 'lyalechka', 'tram'].map((k) => `img/chars/${k}.jpg`);
  const PRAISE = ['Молодець!', 'Супер!', 'Чудово!', 'Розумничка!', 'Ура-а-а!', 'Клас!', 'Неймовірно!'];

  const modal = $('#gameModal'), stage = $('#gameStage'), tools = $('#gameTools'), titleEl = $('#gameTitle');
  let cleanup = null;
  document.addEventListener('game-close', () => { if (cleanup) cleanup(); cleanup = null; });

  /* ---------- допоміжне ---------- */
  function promptHTML(html, say) {
    const sp = ukVoice() && say ? `<button class="speak-btn" data-say="${esc(say)}" title="Послухати">🔈</button>` : '';
    return `<div class="prompt">${html}${sp}</div>`;
  }
  stage.addEventListener('click', (e) => { const b = e.target.closest('[data-say]'); if (b) speak(b.dataset.say); });
  function progressHTML(total, done) { return `<div class="progress">${Array.from({ length: total }, (_, i) => `<i class="${i < done ? 'done' : ''}"></i>`).join('')}</div>`; }
  function seg(options, current, onPick) {
    const el = document.createElement('div'); el.className = 'seg';
    el.innerHTML = options.map((o) => `<button data-v="${o.v}" class="${o.v === current ? 'on' : ''}">${o.t}</button>`).join('');
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; sfx('click');
      $$('button', el).forEach((x) => x.classList.toggle('on', x === b)); onPick(b.dataset.v);
    });
    return el;
  }
  function win(game, again, text = 'Ти отримуєш зірочку!') {
    sfx('win'); confetti(); addStars(1, game);
    const w = document.createElement('div'); w.className = 'win';
    const p = pick(PRAISE);
    w.innerHTML = `<img src="${pick(CHAR_IMGS)}" alt=""><div class="win__stars"><span>⭐</span><span>⭐</span><span>⭐</span></div>
      <h4>${p}</h4><p>${esc(text)}</p>
      <div class="answers"><button class="btn btn--big btn--pink" data-a>🔄 Ще раз</button><button class="btn btn--big btn--outline" data-close>🎮 Інші ігри</button></div>`;
    stage.appendChild(w);
    speak(p + ' ' + text);
    $('[data-a]', w).addEventListener('click', () => { sfx('click'); again(); });
  }

  /* ======================================================
     1. Знайди пару
     ====================================================== */
  function memory() {
    let pairs = store.get('mem_lvl', 6);
    tools.innerHTML = ''; tools.appendChild(seg([{ v: 4, t: '4 пари' }, { v: 6, t: '6 пар' }, { v: 8, t: '8 пар' }], pairs, (v) => { pairs = +v; store.set('mem_lvl', pairs); start(); }));
    function start() {
      const imgs = shuffle(CHAR_IMGS).slice(0, pairs);
      const deck = shuffle([...imgs, ...imgs]);
      const maxW = pairs === 8 ? 520 : pairs === 6 ? 600 : 680;
      let open = [], lock = false, found = 0, moves = 0;
      stage.innerHTML = promptHTML('Знайди однакові картинки! 🔍', 'Знайди однакові картинки!') +
        `<div class="memory" style="grid-template-columns:repeat(4,1fr);max-width:${maxW}px">${deck.map((src, i) =>
          `<button class="mcard" data-i="${i}" data-src="${src}" aria-label="Картка"><div class="mcard__face mcard__back">💗</div><div class="mcard__face mcard__front"><img src="${src}" alt=""></div></button>`).join('')}</div>`;
      $('.memory', stage).addEventListener('click', (e) => {
        const c = e.target.closest('.mcard');
        if (!c || lock || c.classList.contains('flip') || c.classList.contains('done')) return;
        sfx('flip'); c.classList.add('flip'); open.push(c);
        if (open.length < 2) return;
        moves++; lock = true;
        const [a, b] = open;
        if (a.dataset.src === b.dataset.src) {
          setTimeout(() => {
            a.classList.add('done'); b.classList.add('done'); sfx('good'); open = []; lock = false; found++;
            if (found === pairs) setTimeout(() => win('memory', start, `Усі пари знайдено за ${moves} ходів!`), 700);
          }, 350);
        } else {
          setTimeout(() => { a.classList.remove('flip'); b.classList.remove('flip'); open = []; lock = false; }, 900);
        }
      });
    }
    start();
  }

  /* ======================================================
     2. Лопни кульки
     ====================================================== */
  const COLORS = [
    { n: 'червоні', c: '#ff4d4d' }, { n: 'жовті', c: '#ffd23f' }, { n: 'зелені', c: '#5ccf6b' },
    { n: 'сині', c: '#2f80ed' }, { n: 'фіолетові', c: '#9b5de5' }, { n: 'помаранчеві', c: '#ff8c42' }, { n: 'рожеві', c: '#ff7eb6' },
  ];
  function balloons() {
    const NEED = 8;
    let speed = store.get('pop_lvl', 'slow');
    tools.innerHTML = ''; tools.appendChild(seg([{ v: 'slow', t: '🐢 Повільно' }, { v: 'fast', t: '🐇 Швидко' }], speed, (v) => { speed = v; store.set('pop_lvl', v); start(); }));
    let timer = null;
    cleanup = () => clearInterval(timer);
    function start() {
      clearInterval(timer);
      const target = pick(COLORS); let got = 0;
      stage.innerHTML = promptHTML(`Лопни всі <span class="pop-color" style="background:${target.c}">${target.n}</span> кульки!`, `Лопни всі ${target.n} кульки!`) +
        `<div class="prog-wrap">${progressHTML(NEED, 0)}</div><div class="pop-field"></div>`;
      speak(`Лопни всі ${target.n} кульки!`);
      const field = $('.pop-field', stage);
      const spawn = () => {
        const col = Math.random() < .45 ? target : pick(COLORS.filter((c) => c !== target));
        const b = document.createElement('div'); b.className = 'pop-balloon';
        b.dataset.ok = col === target ? '1' : '';
        const dur = (speed === 'fast' ? 4.5 : 7.5) + Math.random() * 2;
        b.style.cssText = `left:${5 + Math.random() * 82}%;background:${col.c};animation-duration:${dur}s`;
        b.addEventListener('animationend', (e) => { if (e.animationName === 'pop-rise' || e.animationName === 'burst') b.remove(); });
        field.appendChild(b);
      };
      field.addEventListener('pointerdown', (e) => {
        const b = e.target.closest('.pop-balloon'); if (!b || b.classList.contains('burst')) return;
        if (b.dataset.ok) {
          sfx('pop'); b.classList.add('burst'); got++;
          $('.prog-wrap', stage).innerHTML = progressHTML(NEED, got);
          if (got >= NEED) { clearInterval(timer); setTimeout(() => win('balloons', start, `Ти лопнув ${NEED} кульок!`), 400); }
        } else { sfx('bad'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
      });
      spawn(); timer = setInterval(spawn, speed === 'fast' ? 600 : 900);
    }
    start();
  }

  /* ======================================================
     3. Порахуй-но
     ====================================================== */
  const ITEMS = ['🍎', '🍓', '🐣', '⭐', '🎈', '🚗', '🐟', '🌸', '🍌', '🐞', '🍒', '🦋', '🚜', '🧸'];
  function counting() {
    let max = store.get('cnt_lvl', 5);
    const ROUNDS = 5;
    tools.innerHTML = ''; tools.appendChild(seg([{ v: 5, t: 'До 5' }, { v: 10, t: 'До 10' }], max, (v) => { max = +v; store.set('cnt_lvl', max); start(); }));
    function start() {
      let round = 0;
      const next = () => {
        if (round >= ROUNDS) return win('counting', start, 'Ти вмієш рахувати!');
        const n = 1 + rnd(max), it = pick(ITEMS);
        const opts = new Set([n]); while (opts.size < 3) { const o = 1 + rnd(max); opts.add(o); }
        stage.innerHTML = promptHTML(`Скільки тут ${it}?`, 'Скільки тут предметів? Порахуй!') + progressHTML(ROUNDS, round) +
          `<div class="count-field">${Array.from({ length: n }, (_, i) => `<span style="animation-delay:${i * 70}ms">${it}</span>`).join('')}</div>
           <div class="answers">${shuffle([...opts]).map((o) => `<button class="answer" data-n="${o}">${o}</button>`).join('')}</div>`;
        let tapped = 0;
        $('.count-field', stage).addEventListener('click', (e) => {
          const s = e.target.closest('span'); if (!s || s.classList.contains('tapped')) return;
          tapped++; s.classList.add('tapped'); s.style.position = 'relative'; s.insertAdjacentHTML('afterbegin', `<b class="num">${tapped}</b>`); sfx('click');
        });
        $('.answers', stage).addEventListener('click', (e) => {
          const b = e.target.closest('.answer'); if (!b) return;
          if (+b.dataset.n === n) { b.classList.add('right'); sfx('good'); round++; setTimeout(next, 900); }
          else { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); sfx('bad'); }
        });
      };
      next();
    }
    start();
  }

  /* ======================================================
     4. Хто як каже?
     ====================================================== */
  const ANIMALS = [
    { e: '🐄', n: 'Корівка', s: 'Му-у-у!' }, { e: '🐶', n: 'Собачка', s: 'Гав-гав!' }, { e: '🐱', n: 'Котик', s: 'Мяу-мяу!' },
    { e: '🐷', n: 'Свинка', s: 'Хрю-хрю!' }, { e: '🐸', n: 'Жабка', s: 'Ква-ква!' }, { e: '🦆', n: 'Качечка', s: 'Кря-кря!' },
    { e: '🐓', n: 'Півник', s: 'Ку-ку-рі-ку!' }, { e: '🐑', n: 'Овечка', s: 'Бе-е-е!' }, { e: '🐐', n: 'Кізонька', s: 'Ме-е-е!' },
    { e: '🐴', n: 'Конячка', s: 'І-го-го!' }, { e: '🐝', n: 'Бджілка', s: 'Дзз-дзз!' }, { e: '🐭', n: 'Мишка', s: 'Пі-пі-пі!' },
    { e: '🦉', n: 'Сова', s: 'Угу-угу!' }, { e: '🐔', n: 'Курочка', s: 'Ко-ко-ко!' },
  ];
  function animals() {
    let k = store.get('ani_lvl', 3);
    const ROUNDS = 6;
    tools.innerHTML = ''; tools.appendChild(seg([{ v: 3, t: '3 тваринки' }, { v: 4, t: '4 тваринки' }], k, (v) => { k = +v; store.set('ani_lvl', k); start(); }));
    function start() {
      let round = 0; const order = shuffle(ANIMALS);
      const next = () => {
        if (round >= ROUNDS) return win('animals', start, 'Ти знаєш, як кажуть усі тваринки!');
        const a = order[round];
        const opts = shuffle([a, ...shuffle(ANIMALS.filter((x) => x !== a)).slice(0, k - 1)]);
        stage.innerHTML = `<div class="animal-stage">${promptHTML('Хто так каже?', `Хто каже ${a.s}`)}${progressHTML(ROUNDS, round)}
          <div class="sound-bubble">${a.s}</div>
          <div class="answers">${opts.map((o) => `<button class="answer answer--animal" data-n="${esc(o.n)}" title="${esc(o.n)}">${o.e}</button>`).join('')}</div></div>`;
        speak(`Хто каже ${a.s}`);
        $('.answers', stage).addEventListener('click', (e) => {
          const b = e.target.closest('.answer'); if (!b) return;
          if (b.dataset.n === a.n) {
            b.classList.add('right'); b.insertAdjacentHTML('beforeend', `<small>${esc(a.n)}</small>`); sfx('good');
            speak(`Так! Це ${a.n.toLowerCase()}!`); round++; setTimeout(next, 1300);
          } else { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); sfx('bad'); toast(`Це ${b.dataset.n.toLowerCase()} 🙂 Спробуй ще!`); }
        });
      };
      next();
    }
    start();
  }

  /* ======================================================
     5. Склади картинку (пазл-обмінник)
     ====================================================== */
  function puzzle() {
    let n = store.get('puz_lvl', 3), img = store.get('puz_img', CHAR_IMGS[0]);
    tools.innerHTML = ''; tools.appendChild(seg([{ v: 2, t: '4 шматочки' }, { v: 3, t: '9' }, { v: 4, t: '16' }], n, (v) => { n = +v; store.set('puz_lvl', n); start(); }));
    function start() {
      let order; do { order = shuffle([...Array(n * n).keys()]); } while (order.every((v, i) => v === i));
      let sel = null;
      stage.innerHTML = promptHTML('Склади картинку! Натискай на два шматочки, щоб поміняти їх місцями 🧩', 'Склади картинку!') +
        `<div class="puzzle-wrap"><div class="puzzle" style="grid-template-columns:repeat(${n},1fr)"></div>
         <div class="puzzle-side"><img src="${img}" alt="Зразок" width="160" height="160"><p>Ось так має бути</p>
         <div class="puzzle-pick">${CHAR_IMGS.map((s) => `<button data-src="${s}" class="${s === img ? 'on' : ''}"><img src="${s}" alt=""></button>`).join('')}</div></div></div>`;
      const box = $('.puzzle', stage);
      const draw = () => {
        box.innerHTML = order.map((v, i) => {
          const x = v % n, y = Math.floor(v / n);
          return `<div class="ptile${v === i ? ' ok' : ''}" data-i="${i}" style="background-image:url(${img});background-size:${n * 100}% ${n * 100}%;background-position:${(x / (n - 1)) * 100}% ${(y / (n - 1)) * 100}%"></div>`;
        }).join('');
      };
      draw();
      box.addEventListener('click', (e) => {
        const t = e.target.closest('.ptile'); if (!t || box.classList.contains('solved')) return;
        const i = +t.dataset.i;
        if (sel === null) { sel = i; t.classList.add('sel'); sfx('click'); return; }
        if (sel !== i) { [order[sel], order[i]] = [order[i], order[sel]]; sfx('flip'); }
        sel = null; draw();
        if (order.every((v, k) => v === k)) { box.classList.add('solved'); setTimeout(() => win('puzzle', start, 'Картинку складено!'), 500); }
      });
      $('.puzzle-pick', stage).addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return; img = b.dataset.src; store.set('puz_img', img); sfx('click'); start();
      });
    }
    start();
  }

  /* ======================================================
     6. Розмальовка
     ====================================================== */
  const F = 'data-fill fill="#fff"';
  const PICS = {
    traktor: { t: '🚜 Трактор', svg: `
      <path ${F} d="M0 380 Q150 340 300 368 T600 356 V450 H0Z"/>
      <circle ${F} cx="525" cy="75" r="42"/>
      <path ${F} d="M70 110 a30 30 0 0 1 48 -26 a38 38 0 0 1 68 8 a28 28 0 0 1 8 48 h-118 a26 26 0 0 1 -6 -30z"/>
      <rect ${F} x="208" y="150" width="18" height="70" rx="6"/>
      <path ${F} d="M300 225 V132 Q300 112 320 112 H392 Q412 112 412 132 V225Z"/>
      <rect ${F} x="320" y="130" width="72" height="62" rx="10"/>
      <rect ${F} x="140" y="215" width="285" height="95" rx="22"/>
      <rect ${F} x="120" y="240" width="34" height="58" rx="10"/>
      <circle ${F} cx="360" cy="322" r="74"/><circle ${F} cx="360" cy="322" r="30"/>
      <circle ${F} cx="190" cy="338" r="48"/><circle ${F} cx="190" cy="338" r="19"/>
      <circle cx="178" cy="250" r="14" fill="#fff" stroke="#3b2d5c" stroke-width="4"/><circle cx="182" cy="252" r="6" fill="#3b2d5c"/>
      <circle cx="222" cy="250" r="14" fill="#fff" stroke="#3b2d5c" stroke-width="4"/><circle cx="226" cy="252" r="6" fill="#3b2d5c"/>
      <path d="M176 280 Q200 300 228 280" fill="none" stroke="#3b2d5c" stroke-width="5" stroke-linecap="round"/>` },
    house: { t: '🏡 Будиночок', svg: `
      <path ${F} d="M0 390 Q160 350 320 380 T600 370 V450 H0Z"/>
      <circle ${F} cx="80" cy="80" r="44"/>
      <rect ${F} x="365" y="110" width="34" height="70"/>
      <rect ${F} x="160" y="215" width="270" height="170"/>
      <path ${F} d="M135 222 L295 95 L455 222Z"/>
      <circle ${F} cx="295" cy="170" r="22"/>
      <rect ${F} x="265" y="285" width="62" height="100" rx="10"/>
      <rect ${F} x="185" y="245" width="58" height="52" rx="6"/><rect ${F} x="350" y="245" width="58" height="52" rx="6"/>
      <rect ${F} x="498" y="265" width="26" height="125" rx="6"/>
      <circle ${F} cx="511" cy="230" r="58"/>
      <circle ${F} cx="110" cy="345" r="10"/><circle ${F} cx="96" cy="332" r="12"/><circle ${F} cx="124" cy="332" r="12"/><circle ${F} cx="98" cy="358" r="12"/><circle ${F} cx="122" cy="358" r="12"/>
      <line x1="110" y1="370" x2="110" y2="400" stroke="#3b2d5c" stroke-width="4"/>` },
    balloons: { t: '🎈 Кульки', svg: `
      <path d="M150 230 Q160 330 290 380 M255 190 Q250 300 295 380 M350 220 Q330 320 300 380 M455 210 Q420 330 305 380" fill="none" stroke="#3b2d5c" stroke-width="3"/>
      <ellipse ${F} cx="150" cy="160" rx="62" ry="76"/><ellipse ${F} cx="255" cy="115" rx="62" ry="76"/>
      <ellipse ${F} cx="350" cy="150" rx="62" ry="76"/><ellipse ${F} cx="455" cy="140" rx="62" ry="76"/>
      <path ${F} d="M270 378 L300 360 L330 378 L300 396Z"/>
      <rect ${F} x="200" y="390" width="200" height="56" rx="8"/><rect ${F} x="285" y="390" width="30" height="56"/>
      <path ${F} d="M60 340 l12 26 28 3 -21 19 6 28 -25 -14 -25 14 6 -28 -21 -19 28 -3z"/>
      <path ${F} d="M530 320 l10 22 24 3 -18 16 5 24 -21 -12 -21 12 5 -24 -18 -16 24 -3z"/>` },
    duck: { t: '🐥 Каченятко', svg: `
      <path ${F} d="M0 360 Q75 335 150 360 T300 360 T450 360 T600 360 V450 H0Z"/>
      <circle ${F} cx="510" cy="80" r="40"/>
      <ellipse ${F} cx="300" cy="300" rx="150" ry="85"/>
      <path ${F} d="M250 280 Q300 230 360 290 Q310 320 250 280Z"/>
      <circle ${F} cx="200" cy="190" r="72"/>
      <path ${F} d="M120 190 Q80 200 92 222 Q118 228 140 210Z"/>
      <circle cx="190" cy="175" r="16" fill="#fff" stroke="#3b2d5c" stroke-width="4"/><circle cx="185" cy="178" r="8" fill="#3b2d5c"/>
      <path ${F} d="M440 270 Q500 240 490 300 Q470 300 440 300Z"/>
      <path ${F} d="M90 395 q20 -14 40 0 q20 -14 40 0 M420 400 q20 -14 40 0 q20 -14 40 0" />` },
  };
  const PAL = ['#ff4d4d', '#ff8c42', '#ffd23f', '#5ccf6b', '#2e7d32', '#38b6ff', '#2f5bd3', '#9b5de5', '#ff7eb6', '#8d6e63', '#3b2d5c', '#ffffff'];
  function coloring() {
    let pic = store.get('col_pic', 'traktor'), color = PAL[0];
    tools.innerHTML = ''; tools.appendChild(seg(Object.entries(PICS).map(([v, p]) => ({ v, t: p.t })), pic, (v) => { pic = v; store.set('col_pic', v); start(); }));
    function start() {
      let rewarded = false;
      stage.innerHTML = promptHTML('Обери колір і натискай на картинку 🎨', 'Обери колір і розмалюй картинку!') +
        `<div class="color-wrap"><div class="color-canvas"><svg viewBox="0 0 600 450" xmlns="http://www.w3.org/2000/svg">${PICS[pic].svg}</svg></div>
         <div class="palette">${PAL.map((c) => `<button class="swatch${c === color ? ' on' : ''}" data-c="${c}" style="background:${c}" aria-label="Колір"></button>`).join('')}
         <button class="btn btn--small btn--outline" data-clear>🧽 Очистити</button><button class="btn btn--small btn--pink" data-save>💾 Зберегти</button></div></div>`;
      const svg = $('svg', stage);
      svg.addEventListener('click', (e) => {
        const r = e.target.closest('[data-fill]'); if (!r) return;
        r.setAttribute('fill', color); r.dataset.done = color === '#ffffff' ? '' : '1'; sfx('paint');
        if (!rewarded && $$('[data-fill]', svg).every((x) => x.dataset.done)) { rewarded = true; sfx('win'); confetti(); addStars(1, 'coloring'); toast('Яка гарна картинка! +1 ⭐'); }
      });
      $('.palette', stage).addEventListener('click', (e) => {
        const s = e.target.closest('.swatch');
        if (s) { color = s.dataset.c; $$('.swatch', stage).forEach((x) => x.classList.toggle('on', x === s)); sfx('click'); }
        if (e.target.closest('[data-clear]')) start();
        if (e.target.closest('[data-save]')) save(svg);
      });
    }
    function save(svg) {
      const clone = svg.cloneNode(true);
      clone.setAttribute('width', 1200); clone.setAttribute('height', 900);
      $$('[data-fill]', clone).forEach((el) => { el.setAttribute('stroke', '#3b2d5c'); el.setAttribute('stroke-width', '4'); el.setAttribute('stroke-linejoin', 'round'); });
      const data = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas'); c.width = 1200; c.height = 900;
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1200, 900); g.drawImage(im, 0, 0);
        const a = document.createElement('a'); a.download = 'moya-rozmalovka.png'; a.href = c.toDataURL('image/png'); a.click();
        toast('Малюнок збережено! 🖼️');
      };
      im.src = data;
    }
    start();
  }

  /* ======================================================
     7. Абетка
     ====================================================== */
  const ABC = [
    ['А', 'Ананас', '🍍'], ['Б', 'Банан', '🍌'], ['В', 'Ведмідь', '🐻'], ['Г', 'Гриб', '🍄'], ['Ґ', 'Ґудзик', '🔘'],
    ['Д', 'Дельфін', '🐬'], ['Е', 'Ескімо', '🍦'], ['Є', 'Єнот', '🦝'], ['Ж', 'Жабка', '🐸'], ['З', 'Зайчик', '🐰'],
    ['И', 'Индик', '🦃'], ['І', 'Іграшка', '🧸'], ['Ї', 'Їжачок', '🦔'], ['Й', 'Йогурт', '🥛'], ['К', 'Кіт', '🐱'],
    ['Л', 'Лев', '🦁'], ['М', 'Мавпа', '🐒'], ['Н', 'Носоріг', '🦏'], ['О', 'Олень', '🦌'], ['П', 'Песик', '🐶'],
    ['Р', 'Риба', '🐟'], ['С', 'Сонце', '☀️'], ['Т', 'Трактор', '🚜'], ['У', 'Удав', '🐍'], ['Ф', 'Фламінго', '🦩'],
    ['Х', 'Хмаринка', '☁️'], ['Ц', 'Цибуля', '🧅'], ['Ч', 'Черепаха', '🐢'], ['Ш', 'Шоколад', '🍫'], ['Щ', 'Щітка', '🪥'],
    ['Ь', 'Кінь', '🐴'], ['Ю', 'Юшка', '🍲'], ['Я', 'Яблуко', '🍎'],
  ];
  const LC = ['#ff5fa2', '#ff8c42', '#f2b705', '#5ccf6b', '#38b6ff', '#9b5de5', '#ff4d4d', '#26a69a'];
  function abc() {
    tools.innerHTML = '';
    let seen = new Set(store.get('abc_seen', []));
    stage.innerHTML = promptHTML('Натискай на букву — і дізнавайся слово! 🔤', 'Натискай на букву!') +
      `<div class="abc">${ABC.map(([l], i) => `<button data-i="${i}" class="${seen.has(i) ? 'seen' : ''}" style="--lc:${LC[i % LC.length]}">${l}</button>`).join('')}</div>
       <div class="letter-card"></div>`;
    const card = $('.letter-card', stage);
    $('.abc', stage).addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const i = +b.dataset.i, [l, w, em] = ABC[i], c = LC[i % LC.length];
      card.style.setProperty('--lc', c);
      const word = l === 'Ь' ? `кін<b>ь</b>` : `<b>${w[0]}</b>${w.slice(1)}`;
      card.innerHTML = `<div class="big">${l}${l === 'Ь' ? '' : ' ' + l.toLowerCase()}</div><div class="emo">${em}</div><div class="word">${word}</div><small>${l === 'Ь' ? 'Мʼякий знак живе в кінці слова' : ''} Натисни, щоб повернутися</small>`;
      card.classList.add('show'); sfx('good');
      speak(l === 'Ь' ? 'Мʼякий знак. Кінь' : `${l}. ${w}`);
      b.classList.add('seen'); seen.add(i); store.set('abc_seen', [...seen]);
      if (seen.size === ABC.length && !store.get('abc_done', false)) {
        store.set('abc_done', true); setTimeout(() => { card.classList.remove('show'); win('abc', () => { store.set('abc_seen', []); store.set('abc_done', false); abc(); }, 'Ти вивчив усю абетку!'); }, 1200);
      }
    });
    card.addEventListener('click', () => card.classList.remove('show'));
  }

  /* ======================================================
     Каталог ігор
     ====================================================== */
  const GAMES = [
    { k: 'memory', i: '🧠', t: 'Знайди пару', d: 'Відкривай картки та шукай однакових героїв', a: '3+ роки', c: '#ff5fa2', cd: '#d63f84', run: memory },
    { k: 'balloons', i: '🎈', t: 'Лопни кульки', d: 'Лопай кульки потрібного кольору', a: '2+ роки', c: '#38b6ff', cd: '#1f8fd1', run: balloons },
    { k: 'counting', i: '🔢', t: 'Порахуй-но', d: 'Рахуємо яблучка, сонечка та машинки', a: '3+ роки', c: '#5ccf6b', cd: '#3ea64c', run: counting },
    { k: 'animals', i: '🐮', t: 'Хто як каже?', d: 'Вгадай, яка тваринка так говорить', a: '2+ роки', c: '#ff8c42', cd: '#d96d26', run: animals },
    { k: 'puzzle', i: '🧩', t: 'Склади картинку', d: 'Збери пазл з улюбленими героями', a: '4+ роки', c: '#9b5de5', cd: '#7a3fc4', run: puzzle },
    { k: 'coloring', i: '🎨', t: 'Розмальовка', d: 'Розфарбуй трактор, будиночок чи кульки', a: '2+ роки', c: '#f2b705', cd: '#c99500', run: coloring },
    { k: 'abc', i: '🔤', t: 'Абетка', d: 'Вчимо букви з веселими картинками', a: '4+ роки', c: '#26a69a', cd: '#1b7d74', run: abc },
  ];
  const gg = $('#gamesGrid');
  function renderGames() {
    const gs = store.get('gs', {});
    gg.innerHTML = GAMES.map((g) => `<button class="gcard reveal in" style="--gc:${g.c};--gcd:${g.cd}" data-k="${g.k}">
      ${gs[g.k] ? `<span class="gcard__stars">⭐ ${gs[g.k]}</span>` : ''}
      <div class="gcard__icon">${g.i}</div><h3>${g.t}</h3><p>${g.d}</p><span class="gcard__age">${g.a}</span></button>`).join('');
  }
  renderGames();
  document.addEventListener('stars-changed', renderGames);
  function launch(k) {
    const g = GAMES.find((x) => x.k === k); if (!g) return;
    sfx('click'); titleEl.textContent = `${g.i} ${g.t}`; tools.innerHTML = ''; stage.innerHTML = '';
    if (cleanup) cleanup(); cleanup = null;
    openModal(modal); g.run();
  }
  gg.addEventListener('click', (e) => { const c = e.target.closest('.gcard'); if (c) launch(c.dataset.k); });
  // пряме посилання на гру: сайт/#game=memory
  const m = location.hash.match(/^#game=(\w+)/); if (m) launch(m[1]);
  document.addEventListener('voices', () => { /* голоси підвантажились — кнопки озвучки з'являться в наступному раунді */ });
  watchReveal();
})();
