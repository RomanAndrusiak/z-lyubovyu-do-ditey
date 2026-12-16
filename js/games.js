/* ==========================================================
   З любов'ю до дітей — ігри та завдання
   Озвучка: живий голос з папки audio/ (ключі фраз див. _sources/voice-phrases.json)
   ========================================================== */
(function () {
  'use strict';
  const { $, $$, esc, sfx, speak, stopVoice, wait, note, toast, confetti, addStars, store, openModal, HEROES, watchReveal } = window.App;

  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (a) => a[rnd(a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many; };
  const CHAR_IMGS = [...HEROES.map((h) => h.key), 'korivka', 'lyalechka', 'tram'].map((k) => `img/chars/${k}.jpg`);
  const PRAISE = ['Молодець!', 'Супер!', 'Чудово!', 'Розумничка!', 'Ура-а-а!', 'Клас!', 'Неймовірно!'];
  const okKey = () => `ok_${rnd(4)}`;
  const noKey = () => `no_${rnd(3)}`;

  const modal = $('#gameModal'), stage = $('#gameStage'), tools = $('#gameTools'), titleEl = $('#gameTitle');
  let cleanup = null;
  let session = 0; // змінюється при кожному запуску/закритті гри — щоб старі таймери не «стріляли» в нову гру
  document.addEventListener('game-close', () => { session++; if (cleanup) cleanup(); cleanup = null; });
  const alive = (s) => s === session && modal.classList.contains('open');

  /* ---------- допоміжне ---------- */
  function promptHTML(html, key) {
    const sp = key ? `<button class="speak-btn" data-say="${key}" title="Послухати ще раз" aria-label="Послухати">🔈</button>` : '';
    return `<div class="prompt">${html}${sp}</div>`;
  }
  stage.addEventListener('click', (e) => { const b = e.target.closest('[data-say]'); if (b) speak(b.dataset.say); });
  function progressHTML(total, done) { return `<div class="progress">${Array.from({ length: total }, (_, i) => `<i class="${i < done ? 'done' : ''}"></i>`).join('')}</div>`; }
  function seg(options, current, onPick) {
    const el = document.createElement('div'); el.className = 'seg';
    el.innerHTML = options.map((o) => `<button data-v="${o.v}" class="${String(o.v) === String(current) ? 'on' : ''}">${o.t}</button>`).join('');
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; sfx('click');
      $$('button', el).forEach((x) => x.classList.toggle('on', x === b)); session++; stopVoice(); onPick(b.dataset.v);
    });
    return el;
  }
  function shake(el) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); }
  function win(game, again, text) {
    sfx('win'); confetti(); addStars(1, game); if (window.Reco) window.Reco.trackGame(game, 2);
    const w = document.createElement('div'); w.className = 'win';
    const i = rnd(PRAISE.length);
    w.innerHTML = `<img src="${pick(CHAR_IMGS)}" alt=""><div class="win__stars"><span>⭐</span><span>⭐</span><span>⭐</span></div>
      <h4>${PRAISE[i]}</h4><p>${esc(text)}<br>Ти отримуєш зірочку ⭐</p>
      <div class="answers"><button class="btn btn--big btn--pink" data-a>🔄 Ще раз</button><button class="btn btn--big btn--outline" data-close>🎮 Інші ігри</button></div>`;
    stage.appendChild(w);
    const s = session; wait(700).then(() => { if (alive(s)) speak(`praise_${i}`); });
    $('[data-a]', w).addEventListener('click', () => { sfx('click'); session++; stopVoice(); again(); });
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
      stage.innerHTML = promptHTML('Знайди однакові картинки! 🔍', 'p_memory') +
        `<div class="memory" style="grid-template-columns:repeat(4,1fr);max-width:${maxW}px">${deck.map((src, i) =>
          `<button class="mcard" data-i="${i}" data-src="${src}" aria-label="Картка"><div class="mcard__face mcard__back">💗</div><div class="mcard__face mcard__front"><img src="${src}" alt=""></div></button>`).join('')}</div>`;
      speak('p_memory');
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
            if (found === pairs) setTimeout(() => win('memory', start, `Усі пари знайдено за ${moves} ${plural(moves, 'хід', 'ходи', 'ходів')}!`), 800);
          }, 350);
        } else {
          setTimeout(() => { a.classList.remove('flip'); b.classList.remove('flip'); open = []; lock = false; }, 1100);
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
      const ti = rnd(COLORS.length), target = COLORS[ti]; let got = 0;
      stage.innerHTML = promptHTML(`Лопни всі <span class="pop-color" style="background:${target.c}">${target.n}</span> кульки!`, `pop_${ti}`) +
        `<div class="prog-wrap">${progressHTML(NEED, 0)}</div><div class="pop-field"></div>`;
      speak(`pop_${ti}`);
      const field = $('.pop-field', stage);
      const spawn = () => {
        if (document.hidden) return;
        const col = Math.random() < .45 ? target : pick(COLORS.filter((c) => c !== target));
        const b = document.createElement('div'); b.className = 'pop-balloon';
        b.dataset.ok = col === target ? '1' : '';
        const dur = (speed === 'fast' ? 5 : 8) + Math.random() * 2;
        b.style.cssText = `left:${5 + Math.random() * 82}%;background:${col.c};animation-duration:${dur}s`;
        b.addEventListener('animationend', (e) => { if (e.animationName === 'pop-rise' || e.animationName === 'burst') b.remove(); });
        field.appendChild(b);
      };
      field.addEventListener('pointerdown', (e) => {
        const b = e.target.closest('.pop-balloon'); if (!b || b.classList.contains('burst') || got >= NEED) return;
        if (b.dataset.ok) {
          sfx('pop'); b.classList.add('burst'); got++;
          $('.prog-wrap', stage).innerHTML = progressHTML(NEED, got);
          if (got >= NEED) { clearInterval(timer); setTimeout(() => win('balloons', start, `Усі ${NEED} кульок лопнули!`), 500); }
        } else { sfx('bad'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
      });
      spawn(); timer = setInterval(spawn, speed === 'fast' ? 650 : 1000);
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
      let round = 0; const s = session;
      const next = () => {
        if (!alive(s)) return;
        if (round >= ROUNDS) return win('counting', start, 'Ти вмієш рахувати!');
        const n = 1 + rnd(max), it = pick(ITEMS);
        const opts = new Set([n]); while (opts.size < 3) opts.add(1 + rnd(max));
        stage.innerHTML = promptHTML(`Скільки тут ${it}?`, 'p_count') + progressHTML(ROUNDS, round) +
          `<div class="count-field">${Array.from({ length: n }, (_, i) => `<span style="animation-delay:${i * 70}ms">${it}</span>`).join('')}</div>
           <p class="hint">Натискай на кожен предмет — і рахуй уголос!</p>
           <div class="answers">${shuffle([...opts]).map((o) => `<button class="answer" data-n="${o}">${o}</button>`).join('')}</div>`;
        if (round === 0) speak('p_count');
        let tapped = 0, lock = false;
        $('.count-field', stage).addEventListener('click', (e) => {
          const sp = e.target.closest('span'); if (!sp || sp.classList.contains('tapped')) return;
          tapped++; sp.classList.add('tapped'); sp.style.position = 'relative'; sp.insertAdjacentHTML('afterbegin', `<b class="num">${tapped}</b>`);
          speak(`num_${tapped}`);
        });
        $('.answers', stage).addEventListener('click', async (e) => {
          const b = e.target.closest('.answer'); if (!b || lock) return;
          if (+b.dataset.n === n) {
            lock = true; b.classList.add('right'); sfx('good');
            await speak(`num_${n}`); await speak(okKey()); await wait(700);
            round++; next();
          } else { shake(b); sfx('bad'); speak(noKey()); }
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
    { e: '🐴', n: 'Конячка', s: 'І-го-го!' }, { e: '🐝', n: 'Бджілка', s: 'Дз-з-з!' }, { e: '🐭', n: 'Мишка', s: 'Пі-пі-пі!' },
    { e: '🦉', n: 'Сова', s: 'Угу-угу!' }, { e: '🐔', n: 'Курочка', s: 'Ко-ко-ко!' },
    { e: '🐺', n: 'Вовк', s: 'У-у-у!' }, { e: '🐦', n: 'Пташка', s: 'Цвірінь!' }, { e: '🦁', n: 'Лев', s: 'Р-р-р!' }, { e: '🐍', n: 'Змійка', s: 'Ш-ш-ш!' },
  ];
  function animals() {
    let k = store.get('ani_lvl', 3);
    const ROUNDS = 6;
    tools.innerHTML = ''; tools.appendChild(seg([{ v: 3, t: '3 тваринки' }, { v: 4, t: '4 тваринки' }], k, (v) => { k = +v; store.set('ani_lvl', k); start(); }));
    function start() {
      let round = 0; const order = shuffle(ANIMALS.map((a, i) => ({ ...a, i }))); const s = session;
      const next = () => {
        if (!alive(s)) return;
        if (round >= ROUNDS) return win('animals', start, 'Ти знаєш, як кажуть тваринки!');
        const a = order[round]; let lock = false;
        const opts = shuffle([a, ...shuffle(order.filter((x) => x !== a)).slice(0, k - 1)]);
        stage.innerHTML = `<div class="animal-stage">${promptHTML('Хто так каже?', `an_q_${a.i}`)}${progressHTML(ROUNDS, round)}
          <div class="sound-bubble">${a.s}</div>
          <div class="answers">${opts.map((o) => `<button class="answer answer--animal" data-i="${o.i}" title="${esc(o.n)}">${o.e}<small>${esc(o.n)}</small></button>`).join('')}</div>
          <div class="reveal-name" aria-live="polite"></div></div>`;
        speak(`an_q_${a.i}`);
        $('.answers', stage).addEventListener('click', async (e) => {
          const b = e.target.closest('.answer'); if (!b || lock) return;
          if (+b.dataset.i === a.i) {
            lock = true; b.classList.add('right'); sfx('good');
            $$('.answer', stage).forEach((x) => { if (x !== b) x.classList.add('fade'); });
            $('.reveal-name', stage).innerHTML = `${a.e} Так! Це <b>${esc(a.n.toLowerCase())}</b>!`;
            await speak(`an_a_${a.i}`); await wait(1400);
            round++; next();
          } else { shake(b); sfx('bad'); speak(noKey()); }
        });
      };
      next();
    }
    start();
  }

  /* ======================================================
     5. Чия тінь?
     ====================================================== */
  const SHADOWS = [
    ['🐘', 'слон'], ['🦒', 'жирафа'], ['🐢', 'черепаха'], ['🚗', 'машинка'], ['🍎', 'яблуко'], ['✈️', 'літак'], ['🐰', 'зайчик'], ['🦋', 'метелик'], ['🐟', 'рибка'],
    ['🎸', 'гітара'], ['🐌', 'равлик'], ['☂️', 'парасолька'], ['🦀', 'краб'], ['🐧', 'пінгвін'], ['🚲', 'велосипед'], ['🦕', 'динозавр'], ['🍌', 'банан'], ['🐞', 'сонечко'],
    ['🦁', 'лев'], ['🐬', 'дельфін'], ['🚂', 'потяг'], ['🏠', 'будиночок'], ['🌳', 'дерево'], ['⭐', 'зірочка'], ['🦊', 'лисичка'], ['🐿️', 'білочка'], ['🦄', 'єдиноріг'], ['🚁', 'гелікоптер'],
  ].map(([e, n], i) => ({ e, n, i }));
  function shadows() {
    let k = store.get('sh_lvl', 3);
    const ROUNDS = 6;
    tools.innerHTML = ''; tools.appendChild(seg([{ v: 3, t: '3 відповіді' }, { v: 4, t: '4 відповіді' }], k, (v) => { k = +v; store.set('sh_lvl', k); start(); }));
    function start() {
      let round = 0; const order = shuffle(SHADOWS); const s = session;
      const next = () => {
        if (!alive(s)) return;
        if (round >= ROUNDS) return win('shadows', start, 'Ти впізнаєш усіх за тінню!');
        const a = order[round]; let lock = false;
        const opts = shuffle([a, ...shuffle(SHADOWS.filter((x) => x !== a)).slice(0, k - 1)]);
        stage.innerHTML = promptHTML('Чия це тінь? 👀', 'p_shadow') + progressHTML(ROUNDS, round) +
          `<div class="shadow-box"><span class="shadow-big">${a.e}</span><div class="reveal-name"></div></div>
           <div class="answers">${opts.map((o) => `<button class="answer answer--animal" data-i="${o.i}" title="${esc(o.n)}">${o.e}</button>`).join('')}</div>`;
        if (round === 0) speak('p_shadow');
        $('.answers', stage).addEventListener('click', async (e) => {
          const b = e.target.closest('.answer'); if (!b || lock) return;
          if (+b.dataset.i === a.i) {
            lock = true; b.classList.add('right'); sfx('good');
            $('.shadow-big', stage).classList.add('lit');
            $('.reveal-name', stage).innerHTML = `Так! Це <b>${esc(a.n)}</b>!`;
            await speak(`sh_${a.i}`); await wait(1300);
            round++; next();
          } else { shake(b); sfx('bad'); speak(noKey()); }
        });
      };
      next();
    }
    start();
  }

  /* ======================================================
     6. Що зайве?
     ====================================================== */
  const GROUPS = [
    { n: 'фрукти', e: ['🍎', '🍐', '🍌', '🍇', '🍓', '🍊', '🍒', '🍑'] },
    { n: 'тваринки', e: ['🐶', '🐱', '🐮', '🐷', '🐰', '🐻', '🦊', '🐸'] },
    { n: 'транспорт', e: ['🚗', '🚌', '🚜', '🚂', '✈️', '🚲', '🚑', '🚒'] },
    { n: 'одяг', e: ['👕', '👖', '🧦', '🧢', '👗', '🧥', '🧤', '👟'] },
    { n: 'овочі', e: ['🥕', '🥒', '🍅', '🌽', '🥔', '🧅', '🥦', '🫑'] },
    { n: 'морські мешканці', e: ['🐟', '🐙', '🦀', '🐬', '🐳', '🦈', '🐠', '🦑'] },
    { n: 'іграшки', e: ['🧸', '🪀', '🪁', '🎈', '🧩', '🪆', '🎲', '⚽'] },
    { n: 'птахи', e: ['🐦', '🦆', '🦉', '🐧', '🦜', '🐓', '🦢', '🕊️'] },
    { n: 'солодощі', e: ['🍰', '🍭', '🍬', '🍫', '🍩', '🧁', '🍪', '🍦'] },
    { n: 'музичні інструменти', e: ['🎸', '🥁', '🎺', '🎻', '🎹', '🪗', '🎷', '🪘'] },
  ];
  function odd() {
    const ROUNDS = 6;
    tools.innerHTML = '';
    function start() {
      let round = 0; const s = session;
      const next = () => {
        if (!alive(s)) return;
        if (round >= ROUNDS) return win('odd', start, 'Ти завжди знаходиш зайве!');
        const [g1, g2] = shuffle(GROUPS); const three = shuffle(g1.e).slice(0, 3); const extra = pick(g2.e);
        const opts = shuffle([...three, extra]); let lock = false;
        stage.innerHTML = promptHTML('Що тут зайве? 🤔', 'p_odd') + progressHTML(ROUNDS, round) +
          `<div class="answers answers--odd">${opts.map((o) => `<button class="answer answer--animal" data-e="${o}">${o}</button>`).join('')}</div>
           <div class="reveal-name"></div>`;
        if (round === 0) speak('p_odd');
        $('.answers', stage).addEventListener('click', async (e) => {
          const b = e.target.closest('.answer'); if (!b || lock) return;
          if (b.dataset.e === extra) {
            lock = true; b.classList.add('right'); sfx('good');
            $('.reveal-name', stage).innerHTML = `${three.join(' ')} — це <b>${g1.n}</b>, а ${extra} — ні!`;
            await speak(okKey()); await wait(1900);
            round++; next();
          } else { shake(b); sfx('bad'); speak(noKey()); }
        });
      };
      next();
    }
    start();
  }

  /* ======================================================
     7. Ксилофон (вільна гра + «Повтори мелодію»)
     ====================================================== */
  const NOTES = [
    { n: 'До', f: 523.25, c: '#ff4d4d' }, { n: 'Ре', f: 587.33, c: '#ff8c42' }, { n: 'Мі', f: 659.25, c: '#ffd23f' }, { n: 'Фа', f: 698.46, c: '#5ccf6b' },
    { n: 'Соль', f: 783.99, c: '#26c6da' }, { n: 'Ля', f: 880, c: '#2f80ed' }, { n: 'Сі', f: 987.77, c: '#9b5de5' }, { n: 'До', f: 1046.5, c: '#ff5fa2' },
  ];
  const MELODIES = [
    { k: 'star', t: '⭐ Зірочка', n: [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0] },
    { k: 'bells', t: '🔔 Дзвіночки', n: [2, 2, 2, 2, 2, 2, 2, 4, 0, 1, 2, 3, 3, 3, 3, 3, 2, 2, 2, 1, 1, 2, 1, 4] },
    { k: 'scale', t: '🪜 Сходинки', n: [0, 1, 2, 3, 4, 5, 6, 7, 7, 6, 5, 4, 3, 2, 1, 0] },
  ];
  function xylo() {
    let mode = store.get('xy_mode', 'free'), mel = store.get('xy_mel', 'star');
    tools.innerHTML = ''; tools.appendChild(seg([{ v: 'free', t: '🎵 Вільна гра' }, { v: 'melody', t: '🎶 Мелодії' }, { v: 'simon', t: '🧠 Повтори' }], mode, (v) => { mode = v; store.set('xy_mode', v); start(); }));
    function start() {
      const s = session;
      const simon = mode === 'simon', melody = mode === 'melody';
      const GOAL = 6;
      const M = MELODIES.find((m) => m.k === mel) || MELODIES[0];
      const head = simon ? promptHTML('Слухай уважно і повтори мелодію! 👂', 'p_simon') :
        melody ? promptHTML('Натискай на клавішу, яка світиться! ✨', 'p_melody') : promptHTML('Грай на ксилофоні! 🎶', 'p_xylo');
      stage.innerHTML = head +
        (simon ? `<div class="prog-wrap">${progressHTML(GOAL - 1, 0)}</div>` : '') +
        (melody ? `<div class="mel-pick">${MELODIES.map((m) => `<button class="btn btn--small ${m.k === M.k ? 'btn--pink' : 'btn--outline'}" data-mel="${m.k}">${m.t}</button>`).join('')}</div><div class="mel-bar"><i style="width:0"></i></div>` : '') +
        `<div class="xylo">${NOTES.map((n, i) => `<button class="xbar" data-i="${i}" style="--xc:${n.c};--h:${100 - i * 6}%"><span>${n.n}</span></button>`).join('')}</div>
         ${simon ? '<div class="center"><button class="btn btn--yellow" data-replay>🔁 Послухати ще раз</button></div>' :
           melody ? '<div class="center"><button class="btn btn--yellow" data-demo>👂 Послухати мелодію</button></div>' :
           '<div class="center"><button class="btn btn--yellow" data-scale>🎼 Зіграти гаму</button></div>'}`;
      const bars = $$('.xbar', stage);
      const hit = (i, auto) => { note(NOTES[i].f); const b = bars[i]; b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); if (!auto) b.blur(); };
      let seq = [], pos = 0, playing = false;
      // режим «Мелодії»: підсвічуємо наступну клавішу
      let mpos = 0;
      const glow = () => { bars.forEach((b, i) => b.classList.toggle('next', melody && i === M.n[mpos])); const bar = $('.mel-bar i', stage); if (bar) bar.style.width = `${(mpos / M.n.length) * 100}%`; };
      async function play() {
        playing = true; stage.classList.add('listening');
        await wait(500);
        for (const i of seq) { if (!alive(s)) return; hit(i, true); await wait(650); }
        playing = false; stage.classList.remove('listening'); pos = 0;
      }
      $('.xylo', stage).addEventListener('pointerdown', async (e) => {
        const b = e.target.closest('.xbar'); if (!b) return;
        const i = +b.dataset.i;
        if (melody) {
          if (playing) return;
          hit(i);
          if (i === M.n[mpos]) { mpos++; glow(); if (mpos >= M.n.length) { bars.forEach((x) => x.classList.remove('next')); playing = true; await wait(600); win('xylo', start, `Мелодію «${M.t.split(' ').slice(1).join(' ')}» зіграно!`); } }
          return;
        }
        hit(i);
        if (!simon || playing || !seq.length) return;
        if (i === seq[pos]) {
          pos++;
          if (pos === seq.length) {
            playing = true;
            const level = seq.length - 1;
            $('.prog-wrap', stage).innerHTML = progressHTML(GOAL - 1, level);
            if (seq.length >= GOAL) { await wait(500); return win('xylo', start, 'Яка в тебе гарна памʼять!'); }
            await wait(400); await speak('simon_ok'); seq.push(rnd(NOTES.length)); play();
          }
        } else {
          playing = true; sfx('bad'); await speak('simon_no'); play();
        }
      });
      const scaleBtn = $('[data-scale]', stage);
      if (scaleBtn) scaleBtn.addEventListener('click', async () => {
        for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0]) { if (!alive(s)) return; hit(i, true); await wait(260); }
      });
      const demo = $('[data-demo]', stage);
      if (demo) demo.addEventListener('click', async () => {
        if (playing) return; playing = true; stage.classList.add('listening');
        for (const i of M.n) { if (!alive(s)) return; hit(i, true); await wait(380); }
        playing = false; stage.classList.remove('listening');
      });
      const mp = $('.mel-pick', stage);
      if (mp) mp.addEventListener('click', (e) => { const b = e.target.closest('[data-mel]'); if (!b) return; mel = b.dataset.mel; store.set('xy_mel', mel); sfx('click'); session++; start(); });
      const rep = $('[data-replay]', stage);
      if (rep) rep.addEventListener('click', () => { if (!playing) play(); });
      if (simon) { seq = [rnd(NOTES.length), rnd(NOTES.length)]; speak('p_simon').then(() => { if (alive(s)) play(); }); }
      else if (melody) { glow(); speak('p_melody'); }
      else speak('p_xylo');
    }
    start();
  }

  /* ======================================================
     8. Кольорові кошики (перетягни або натисни)
     ====================================================== */
  const SORT = [
    { n: 'червоний', c: '#ff4d4d', e: ['🍎', '🍓', '🍒', '🚒', '🍅', '🌹', '❤️', '🎈'] },
    { n: 'жовтий', c: '#ffc928', e: ['🍌', '🌻', '🐤', '🧀', '🍋', '⭐', '🌽', '🧽'] },
    { n: 'зелений', c: '#5ccf6b', e: ['🥒', '🐸', '🍏', '🥦', '🌲', '🦖', '🌵', '🐢'] },
    { n: 'синій', c: '#2f80ed', e: ['🐳', '🫐', '💧', '🧢', '👖', '🦋', '🚙', '💙'] },
  ];
  function sorting() {
    let k = store.get('sort_lvl', 3);
    tools.innerHTML = ''; tools.appendChild(seg([{ v: 3, t: '3 кошики' }, { v: 4, t: '4 кошики' }], k, (v) => { k = +v; store.set('sort_lvl', k); start(); }));
    function start() {
      const groups = SORT.slice(0, k);
      const items = shuffle(groups.flatMap((g, gi) => shuffle(g.e).slice(0, 3).map((e) => ({ e, gi }))));
      let left = items.length, sel = null;
      stage.innerHTML = promptHTML('Поклади кожну річ у кошик такого ж кольору! 🧺', 'p_sort') +
        `<p class="hint">Перетягни предмет у кошик або натисни на предмет, а потім на кошик</p>
         <div class="sort-items">${items.map((it, i) => `<button class="sitem" data-i="${i}" data-g="${it.gi}">${it.e}</button>`).join('')}</div>
         <div class="baskets" style="grid-template-columns:repeat(${k},1fr)">${groups.map((g, gi) => `<div class="basket" data-g="${gi}" style="--bc:${g.c}"><div class="basket__in"></div><div class="basket__label">${g.n}</div></div>`).join('')}</div>`;
      speak('p_sort');
      const drop = (item, basket) => {
        if (+item.dataset.g === +basket.dataset.g) {
          sfx('good'); item.classList.remove('sel'); item.style.transform = '';
          $('.basket__in', basket).appendChild(item); item.classList.add('placed'); item.disabled = true;
          basket.classList.remove('bump'); void basket.offsetWidth; basket.classList.add('bump');
          if (--left === 0) setTimeout(() => win('sorting', start, 'Усе розкладено по кошиках!'), 600);
        } else {
          sfx('bad'); item.style.transform = ''; shake(item); speak(noKey());
        }
        sel = null; $$('.sitem.sel', stage).forEach((x) => x.classList.remove('sel'));
      };
      // перетягування пальцем або мишкою
      $$('.sitem', stage).forEach((item) => {
        let sx, sy, moved = false, id = null;
        item.addEventListener('pointerdown', (e) => {
          if (item.classList.contains('placed')) return;
          id = e.pointerId; sx = e.clientX; sy = e.clientY; moved = false;
          item.setPointerCapture(id); item.classList.add('drag');
        });
        item.addEventListener('pointermove', (e) => {
          if (e.pointerId !== id) return;
          const dx = e.clientX - sx, dy = e.clientY - sy;
          if (Math.abs(dx) + Math.abs(dy) > 8) moved = true;
          if (moved) item.style.transform = `translate(${dx}px,${dy}px) scale(1.15)`;
        });
        item.addEventListener('pointerup', (e) => {
          if (e.pointerId !== id) return; id = null; item.classList.remove('drag');
          if (!moved) { // натискання — вибрати
            const was = item.classList.contains('sel');
            $$('.sitem.sel', stage).forEach((x) => x.classList.remove('sel'));
            sel = was ? null : item; if (!was) { item.classList.add('sel'); sfx('click'); }
            return;
          }
          item.style.visibility = 'hidden';
          const under = document.elementFromPoint(e.clientX, e.clientY);
          item.style.visibility = '';
          const basket = under && under.closest('.basket');
          if (basket) drop(item, basket); else item.style.transform = '';
        });
        item.addEventListener('pointercancel', () => { id = null; item.classList.remove('drag'); item.style.transform = ''; });
      });
      $('.baskets', stage).addEventListener('click', (e) => {
        const basket = e.target.closest('.basket'); if (basket && sel) drop(sel, basket);
      });
    }
    start();
  }

  /* ======================================================
     9. Склади картинку (пазл-обмінник)
     ====================================================== */
  function puzzle() {
    let n = store.get('puz_lvl', 3), img = store.get('puz_img', CHAR_IMGS[0]);
    tools.innerHTML = ''; tools.appendChild(seg([{ v: 2, t: '4 шматочки' }, { v: 3, t: '9' }, { v: 4, t: '16' }], n, (v) => { n = +v; store.set('puz_lvl', n); start(); }));
    function start() {
      let order; do { order = shuffle([...Array(n * n).keys()]); } while (order.every((v, i) => v === i));
      let sel = null;
      stage.innerHTML = promptHTML('Склади картинку! 🧩', 'p_puzzle') +
        `<p class="hint">Натискай на два шматочки — і вони поміняються місцями</p>
         <div class="puzzle-wrap"><div class="puzzle" style="grid-template-columns:repeat(${n},1fr)"></div>
         <div class="puzzle-side"><img src="${img}" alt="Зразок" width="160" height="160"><p>Ось так має бути</p>
         <div class="puzzle-pick">${CHAR_IMGS.map((src) => `<button data-src="${src}" class="${src === img ? 'on' : ''}" aria-label="Інша картинка"><img src="${src}" alt=""></button>`).join('')}</div></div></div>`;
      speak('p_puzzle');
      const box = $('.puzzle', stage);
      const draw = () => {
        box.innerHTML = order.map((v, i) => {
          const x = v % n, y = Math.floor(v / n);
          return `<div class="ptile${v === i ? ' ok' : ''}${sel === i ? ' sel' : ''}" data-i="${i}" style="background-image:url(${img});background-size:${n * 100}% ${n * 100}%;background-position:${(x / (n - 1)) * 100}% ${(y / (n - 1)) * 100}%"></div>`;
        }).join('');
      };
      draw();
      box.addEventListener('click', (e) => {
        const t = e.target.closest('.ptile'); if (!t || box.classList.contains('solved')) return;
        const i = +t.dataset.i;
        if (sel === null) { sel = i; t.classList.add('sel'); sfx('click'); return; }
        if (sel !== i) { [order[sel], order[i]] = [order[i], order[sel]]; sfx('flip'); }
        sel = null; draw();
        if (order.every((v, k) => v === k)) { box.classList.add('solved'); setTimeout(() => win('puzzle', start, 'Картинку складено!'), 600); }
      });
      $('.puzzle-pick', stage).addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return; img = b.dataset.src; store.set('puz_img', img); sfx('click'); start();
      });
    }
    start();
  }

  /* ======================================================
     10. Розмальовка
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
      <line x1="110" y1="360" x2="110" y2="400" stroke="#3b2d5c" stroke-width="4"/>
      <circle ${F} cx="96" cy="332" r="12"/><circle ${F} cx="124" cy="332" r="12"/><circle ${F} cx="98" cy="358" r="12"/><circle ${F} cx="122" cy="358" r="12"/><circle ${F} cx="110" cy="345" r="10"/>` },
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
      <path ${F} d="M440 270 Q500 240 490 300 Q470 300 440 300Z"/>
      <ellipse ${F} cx="300" cy="300" rx="150" ry="85"/>
      <path ${F} d="M250 280 Q300 230 360 290 Q310 320 250 280Z"/>
      <circle ${F} cx="200" cy="190" r="72"/>
      <path ${F} d="M120 190 Q80 200 92 222 Q118 228 140 210Z"/>
      <circle cx="190" cy="175" r="16" fill="#fff" stroke="#3b2d5c" stroke-width="4"/><circle cx="185" cy="178" r="8" fill="#3b2d5c"/>
      <path d="M90 405 q20 -14 40 0 q20 -14 40 0 M420 410 q20 -14 40 0 q20 -14 40 0" fill="none" stroke="#3b2d5c" stroke-width="4" stroke-linecap="round"/>` },
    ladybug: { t: '🐞 Сонечко', svg: `
      <path ${F} d="M0 385 Q150 350 300 375 T600 362 V450 H0Z"/>
      <circle ${F} cx="530" cy="70" r="40"/>
      <path ${F} d="M60 330 Q40 240 120 215 Q150 290 60 330Z"/><path ${F} d="M520 340 Q560 250 480 220 Q450 300 520 340Z"/>
      <path d="M270 105 Q245 50 220 40 M330 105 Q355 50 380 40" fill="none" stroke="#3b2d5c" stroke-width="5" stroke-linecap="round"/>
      <circle ${F} cx="218" cy="38" r="13"/><circle ${F} cx="382" cy="38" r="13"/>
      <path d="M170 260 L120 240 M165 310 L112 320 M180 350 L140 385 M430 260 L480 240 M435 310 L488 320 M420 350 L460 385" fill="none" stroke="#3b2d5c" stroke-width="6" stroke-linecap="round"/>
      <circle ${F} cx="300" cy="150" r="62"/>
      <ellipse ${F} cx="300" cy="275" rx="145" ry="118"/>
      <circle ${F} cx="240" cy="230" r="24"/><circle ${F} cx="360" cy="230" r="24"/><circle ${F} cx="225" cy="310" r="20"/><circle ${F} cx="375" cy="310" r="20"/><circle ${F} cx="300" cy="350" r="18"/>
      <line x1="300" y1="158" x2="300" y2="392" stroke="#3b2d5c" stroke-width="4"/>
      <circle cx="278" cy="128" r="12" fill="#fff" stroke="#3b2d5c" stroke-width="4"/><circle cx="322" cy="128" r="12" fill="#fff" stroke="#3b2d5c" stroke-width="4"/>
      <circle cx="280" cy="130" r="5" fill="#3b2d5c"/><circle cx="324" cy="130" r="5" fill="#3b2d5c"/>` },
    fish: { t: '🐠 Рибка', svg: `
      <path ${F} d="M0 395 Q100 370 200 392 T400 388 T600 392 V450 H0Z"/>
      <path ${F} d="M70 395 Q40 320 80 260 Q100 320 95 395Z"/><path ${F} d="M520 395 Q560 300 510 240 Q490 320 500 395Z"/>
      <polygon ${F} points="170,215 70,140 85,215 70,290"/>
      <path ${F} d="M250 140 Q300 70 370 135Z"/>
      <ellipse ${F} cx="310" cy="215" rx="150" ry="88"/>
      <path ${F} d="M260 132 Q240 215 262 298 L290 302 Q268 215 290 128Z"/><path ${F} d="M350 132 Q330 215 352 298 L378 290 Q358 215 378 140Z"/>
      <path ${F} d="M300 250 Q330 290 290 300 Q280 280 300 250Z"/>
      <circle cx="410" cy="195" r="18" fill="#fff" stroke="#3b2d5c" stroke-width="4"/><circle cx="414" cy="197" r="8" fill="#3b2d5c"/>
      <path d="M425 240 Q440 250 452 238" fill="none" stroke="#3b2d5c" stroke-width="4" stroke-linecap="round"/>
      <circle ${F} cx="500" cy="140" r="16"/><circle ${F} cx="530" cy="90" r="11"/><circle ${F} cx="505" cy="50" r="8"/>` },
  };
  const PAL = ['#ff4d4d', '#ff8c42', '#ffd23f', '#5ccf6b', '#2e7d32', '#38b6ff', '#2f5bd3', '#9b5de5', '#ff7eb6', '#8d6e63', '#3b2d5c', '#ffffff'];
  function coloring() {
    let pic = store.get('col_pic', 'traktor'), color = PAL[0];
    tools.innerHTML = ''; tools.appendChild(seg(Object.entries(PICS).map(([v, p]) => ({ v, t: p.t })), pic, (v) => { pic = v; store.set('col_pic', v); start(); }));
    function start() {
      let rewarded = false;
      stage.innerHTML = promptHTML('Обери колір і натискай на картинку 🎨', 'p_color') +
        `<div class="color-wrap"><div class="color-canvas"><svg viewBox="0 0 600 450" xmlns="http://www.w3.org/2000/svg">${PICS[pic].svg}</svg></div>
         <div class="palette">${PAL.map((c) => `<button class="swatch${c === color ? ' on' : ''}" data-c="${c}" style="background:${c}" aria-label="Колір"></button>`).join('')}
         <button class="btn btn--small btn--outline" data-clear>🧽 Очистити</button><button class="btn btn--small btn--pink" data-save>💾 Зберегти</button></div></div>`;
      speak('p_color');
      const svg = $('svg', stage);
      svg.addEventListener('click', (e) => {
        const r = e.target.closest('[data-fill]'); if (!r) return;
        r.setAttribute('fill', color); r.dataset.done = color === '#ffffff' ? '' : '1'; sfx('paint');
        if (!rewarded && $$('[data-fill]', svg).every((x) => x.dataset.done)) {
          rewarded = true; sfx('win'); confetti(); addStars(1, 'coloring'); toast('Яка гарна картинка! +1 ⭐');
          wait(600).then(() => speak(`praise_${rnd(PRAISE.length)}`));
        }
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
     11. Абетка
     ====================================================== */
  // [літера, слово, емодзі, позиція літери у слові]
  const ABC = [
    ['А', 'Ананас', '🍍', 0], ['Б', 'Банан', '🍌', 0], ['В', 'Ведмідь', '🐻', 0], ['Г', 'Гриб', '🍄', 0], ['Ґ', 'Ґудзик', '🔘', 0],
    ['Д', 'Дельфін', '🐬', 0], ['Е', 'Ескімо', '🍦', 0], ['Є', 'Єнот', '🦝', 0], ['Ж', 'Жабка', '🐸', 0], ['З', 'Зайчик', '🐰', 0],
    ['И', 'Кит', '🐳', 1], ['І', 'Іграшка', '🧸', 0], ['Ї', 'Їжачок', '🦔', 0], ['Й', 'Йогурт', '🥛', 0], ['К', 'Кіт', '🐱', 0],
    ['Л', 'Лев', '🦁', 0], ['М', 'Мавпа', '🐒', 0], ['Н', 'Носоріг', '🦏', 0], ['О', 'Олень', '🦌', 0], ['П', 'Песик', '🐶', 0],
    ['Р', 'Риба', '🐟', 0], ['С', 'Сонце', '☀️', 0], ['Т', 'Трактор', '🚜', 0], ['У', 'Удав', '🐍', 0], ['Ф', 'Фламінго', '🦩', 0],
    ['Х', 'Хмаринка', '☁️', 0], ['Ц', 'Цибуля', '🧅', 0], ['Ч', 'Черепаха', '🐢', 0], ['Ш', 'Шоколад', '🍫', 0], ['Щ', 'Щітка', '🪥', 0],
    ['Ь', 'Кінь', '🐴', 3], ['Ю', 'Юшка', '🍲', 0], ['Я', 'Яблуко', '🍎', 0],
  ];
  const LC = ['#ff5fa2', '#ff8c42', '#f2b705', '#5ccf6b', '#38b6ff', '#9b5de5', '#ff4d4d', '#26a69a'];
  function abc() {
    tools.innerHTML = '';
    const seen = new Set(store.get('abc_seen', []));
    stage.innerHTML = promptHTML('Натискай на літеру — і дізнавайся слово! 🔤', 'p_abc') +
      `<div class="abc">${ABC.map(([l], i) => `<button data-i="${i}" class="${seen.has(i) ? 'seen' : ''}" style="--lc:${LC[i % LC.length]}">${l}</button>`).join('')}</div>
       <div class="letter-card"></div>`;
    speak('p_abc');
    const card = $('.letter-card', stage);
    $('.abc', stage).addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const i = +b.dataset.i, [l, w, em, at] = ABC[i], c = LC[i % LC.length];
      card.style.setProperty('--lc', c);
      const word = `${w.slice(0, at)}<b>${w[at]}</b>${w.slice(at + 1)}`;
      const noteText = l === 'Ь' ? 'Мʼякий знак не має свого звука — він помʼякшує звук перед собою.' :
        at > 0 ? `Слів на «${l}» майже немає, тому шукаємо її всередині слова.` : '';
      card.innerHTML = `<div class="big">${l}${l === 'Ь' ? '' : ' ' + l.toLowerCase()}</div><div class="emo">${em}</div><div class="word">${word}</div>
        ${noteText ? `<small class="letter-note">${noteText}</small>` : ''}<small>🔈 Натисни на картку, щоб послухати ще раз · ✕ щоб закрити</small>
        <button class="letter-close" aria-label="Закрити">✕</button>`;
      card.dataset.i = i; card.classList.add('show'); sfx('good');
      speak(`abc_${i}`);
      b.classList.add('seen'); seen.add(i); store.set('abc_seen', [...seen]);
      if (seen.size === ABC.length && !store.get('abc_done', false)) {
        store.set('abc_done', true);
        setTimeout(() => { card.classList.remove('show'); win('abc', () => { store.set('abc_seen', []); store.set('abc_done', false); abc(); }, 'Уся абетка вивчена!'); }, 2200);
      }
    });
    card.addEventListener('click', (e) => {
      if (e.target.closest('.letter-close')) { card.classList.remove('show'); stopVoice(); return; }
      speak(`abc_${card.dataset.i}`);
    });
  }

  /* ======================================================
     12. Лабіринт
     ====================================================== */
  function maze() {
    let size = store.get('maze_lvl', 4);
    tools.innerHTML = ''; tools.appendChild(seg([{ v: 4, t: 'Легкий' }, { v: 6, t: 'Середній' }, { v: 8, t: 'Складний' }], size, (v) => { size = +v; store.set('maze_lvl', size); start(); }));
    let onKey = null;
    cleanup = () => { if (onKey) removeEventListener('keydown', onKey); };
    function start() {
      if (onKey) removeEventListener('keydown', onKey);
      const n = size, cells = window.App.makeMaze(n, n), goal = n * n - 1;
      let pos = 0, finished = false; const trail = new Set([0]);
      stage.innerHTML = promptHTML('Допоможи трактору доїхати до хатинки! 🏡', 'p_maze') +
        `<p class="hint">Веди пальцем по доріжці, натискай на сусідню клітинку або на стрілки</p>
         <div class="maze" style="--n:${n}">${cells.map((c, i) => `<div class="mz${c.n ? ' wn' : ''}${c.e ? ' we' : ''}${c.s ? ' ws' : ''}${c.w ? ' ww' : ''}" data-i="${i}">${i === goal ? '<span class="mz-goal">🏡</span>' : ''}</div>`).join('')}</div>
         <div class="maze-pad"><button data-d="n" aria-label="Вгору">⬆️</button><button data-d="w" aria-label="Ліворуч">⬅️</button><button data-d="s" aria-label="Вниз">⬇️</button><button data-d="e" aria-label="Праворуч">➡️</button></div>`;
      speak('p_maze');
      const box = $('.maze', stage), tiles = $$('.mz', box);
      const draw = () => {
        tiles.forEach((t, i) => { t.classList.toggle('trail', trail.has(i)); const h = t.querySelector('.mz-me'); if (h) h.remove(); });
        tiles[pos].insertAdjacentHTML('beforeend', '<span class="mz-me">🚜</span>');
      };
      const dirTo = (a, b) => (b === a - n ? 'n' : b === a + 1 && b % n !== 0 ? 'e' : b === a + n ? 's' : b === a - 1 && a % n !== 0 ? 'w' : null);
      const step = (d) => {
        if (finished || !d || cells[pos][d]) return false;
        pos = d === 'n' ? pos - n : d === 's' ? pos + n : d === 'e' ? pos + 1 : pos - 1;
        trail.add(pos); sfx('click'); draw();
        if (pos === goal) { finished = true; sfx('good'); setTimeout(() => win('maze', start, 'Трактор доїхав до хатинки!'), 500); }
        return true;
      };
      let dragging = false;
      box.addEventListener('pointerdown', (e) => {
        const t = e.target.closest('.mz'); if (!t) return; dragging = true; box.setPointerCapture(e.pointerId);
        const i = +t.dataset.i; if (i !== pos) step(dirTo(pos, i));
      });
      box.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const el = document.elementFromPoint(e.clientX, e.clientY); const t = el && el.closest('.mz'); if (!t) return;
        const i = +t.dataset.i; if (i !== pos) step(dirTo(pos, i));
      });
      ['pointerup', 'pointercancel'].forEach((ev) => box.addEventListener(ev, () => { dragging = false; }));
      $('.maze-pad', stage).addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b && !step(b.dataset.d)) sfx('bad'); });
      onKey = (e) => { const d = { ArrowUp: 'n', ArrowDown: 's', ArrowLeft: 'w', ArrowRight: 'e' }[e.key]; if (d && modal.classList.contains('open')) { e.preventDefault(); step(d); } };
      addEventListener('keydown', onKey);
      draw();
    }
    start();
  }

  /* ======================================================
     13. Що далі? (закономірності)
     ====================================================== */
  const PAT_SETS = [['🍎', '🍌', '🍇'], ['🔴', '🟡', '🔵'], ['🐶', '🐱', '🐭'], ['⭐', '🌙', '☀️'], ['🚗', '🚜', '🚂'], ['🟥', '🟩', '🟦'], ['🌸', '🍀', '🍄'], ['🐸', '🐟', '🦋'], ['🎈', '🎁', '🧸']];
  const PAT_EASY = ['AB', 'AAB', 'ABB'], PAT_HARD = ['ABC', 'AABB', 'ABAC', 'AABC'];
  function pattern() {
    let lvl = store.get('pat_lvl', 'easy');
    const ROUNDS = 6;
    tools.innerHTML = ''; tools.appendChild(seg([{ v: 'easy', t: '🙂 Легко' }, { v: 'hard', t: '🤓 Складніше' }], lvl, (v) => { lvl = v; store.set('pat_lvl', v); start(); }));
    function start() {
      let round = 0; const s = session; const sets = shuffle(PAT_SETS);
      const next = () => {
        if (!alive(s)) return;
        if (round >= ROUNDS) return win('pattern', start, 'Ти бачиш усі закономірності!');
        const set = shuffle(sets[round % sets.length]); const type = pick(lvl === 'easy' ? PAT_EASY : PAT_HARD);
        const map = { A: set[0], B: set[1], C: set[2] };
        const unit = [...type].map((ch) => map[ch]);
        const len = Math.max(unit.length * 2 + 1, 6);
        const row = Array.from({ length: len + 1 }, (_, i) => unit[i % unit.length]);
        const answer = row.pop();
        const opts = shuffle([...new Set([answer, ...set])]).slice(0, 3); if (!opts.includes(answer)) opts[0] = answer;
        let lock = false;
        stage.innerHTML = promptHTML('Що буде далі? 🤔', 'p_pattern') + progressHTML(ROUNDS, round) +
          `<div class="pattern">${row.map((e, i) => `<span style="animation-delay:${i * 60}ms">${e}</span>`).join('')}<span class="pattern__q">❓</span></div>
           <div class="answers">${shuffle(opts).map((o) => `<button class="answer answer--animal" data-e="${o}">${o}</button>`).join('')}</div>`;
        if (round === 0) speak('p_pattern');
        $('.answers', stage).addEventListener('click', async (e) => {
          const b = e.target.closest('.answer'); if (!b || lock) return;
          if (b.dataset.e === answer) {
            lock = true; b.classList.add('right'); sfx('good');
            const q = $('.pattern__q', stage); q.textContent = answer; q.classList.add('ok');
            await speak(okKey()); await wait(1200); round++; next();
          } else { shake(b); sfx('bad'); speak(noKey()); }
        });
      };
      next();
    }
    start();
  }

  /* ======================================================
     14. Фігури
     ====================================================== */
  const SHAPES = [
    { n: 'коло', svg: '<circle cx="50" cy="50" r="42"/>' },
    { n: 'квадрат', svg: '<rect x="10" y="10" width="80" height="80" rx="4"/>' },
    { n: 'трикутник', svg: '<polygon points="50,8 94,90 6,90"/>' },
    { n: 'зірочка', svg: '<polygon points="50,5 61,38 96,38 68,59 79,93 50,72 21,93 32,59 4,38 39,38"/>' },
    { n: 'серце', svg: '<path d="M50 88 C10 60 4 34 22 20 C36 9 48 18 50 28 C52 18 64 9 78 20 C96 34 90 60 50 88Z"/>' },
    { n: 'прямокутник', svg: '<rect x="4" y="26" width="92" height="48" rx="4"/>' },
    { n: 'овал', svg: '<ellipse cx="50" cy="50" rx="46" ry="30"/>' },
    { n: 'ромб', svg: '<polygon points="50,4 94,50 50,96 6,50"/>' },
  ].map((x, i) => ({ ...x, i }));
  const SHAPE_COLORS = ['#ff4d4d', '#ff8c42', '#ffc928', '#5ccf6b', '#38b6ff', '#9b5de5', '#ff7eb6'];
  function shapes() {
    let k = store.get('shp_lvl', 3);
    const ROUNDS = 6;
    tools.innerHTML = ''; tools.appendChild(seg([{ v: 3, t: '5 фігур' }, { v: 4, t: '8 фігур' }], k, (v) => { k = +v; store.set('shp_lvl', k); start(); }));
    function start() {
      let round = 0; const s = session; const pool = k === 3 ? SHAPES.slice(0, 5) : SHAPES;
      const order = shuffle(pool);
      const next = () => {
        if (!alive(s)) return;
        if (round >= ROUNDS) return win('shapes', start, 'Ти знаєш усі фігури!');
        const a = order[round % order.length]; let lock = false;
        const opts = shuffle([a, ...shuffle(pool.filter((x) => x !== a)).slice(0, k - 1)]);
        const acc = a.n === 'зірочка' ? 'зірочку' : a.n;
        stage.innerHTML = promptHTML(`Знайди <b class="hl">${acc}</b>!`, `shape_q_${a.i}`) + progressHTML(ROUNDS, round) +
          `<div class="answers answers--shapes">${opts.map((o) => `<button class="answer answer--shape" data-i="${o.i}" aria-label="${o.n}"><svg viewBox="0 0 100 100" fill="${pick(SHAPE_COLORS)}" stroke="#3b2d5c" stroke-width="3" stroke-linejoin="round">${o.svg}</svg></button>`).join('')}</div>
           <div class="reveal-name"></div>`;
        speak(`shape_q_${a.i}`);
        $('.answers', stage).addEventListener('click', async (e) => {
          const b = e.target.closest('.answer'); if (!b || lock) return;
          if (+b.dataset.i === a.i) {
            lock = true; b.classList.add('right'); sfx('good');
            $('.reveal-name', stage).innerHTML = `Так! Це <b>${a.n}</b>!`;
            await speak(`shape_a_${a.i}`); await wait(1100); round++; next();
          } else { shake(b); sfx('bad'); speak(noKey()); }
        });
      };
      next();
    }
    start();
  }

  /* ======================================================
     15. Емоції
     ====================================================== */
  const EMOS = [
    { e: '😀', n: 'веселе', tip: 'Коли нам весело, ми посміхаємося і сміємося!' },
    { e: '😢', n: 'сумне', tip: 'Коли сумно, можна обійняти маму чи тата.' },
    { e: '😠', n: 'сердите', tip: 'Коли сердишся, зроби глибокий вдих: ху-у-у!' },
    { e: '😮', n: 'здивоване', tip: 'Ого! Коли дивуємося, очі й ротик стають круглими.' },
    { e: '😴', n: 'сонне', tip: 'Коли хочеться спати — час для колискової.' },
    { e: '😨', n: 'налякане', tip: 'Коли страшно, поруч завжди є хтось, хто допоможе.' },
  ].map((x, i) => ({ ...x, i }));
  function emotions() {
    let k = store.get('emo_lvl', 3);
    const ROUNDS = 6;
    tools.innerHTML = ''; tools.appendChild(seg([{ v: 3, t: '3 личка' }, { v: 4, t: '4 личка' }], k, (v) => { k = +v; store.set('emo_lvl', k); start(); }));
    function start() {
      let round = 0; const s = session; const order = shuffle(EMOS);
      const next = () => {
        if (!alive(s)) return;
        if (round >= ROUNDS) return win('emotions', start, 'Ти добре розумієш почуття!');
        const a = order[round % order.length]; let lock = false;
        const opts = shuffle([a, ...shuffle(EMOS.filter((x) => x !== a)).slice(0, k - 1)]);
        stage.innerHTML = promptHTML(`Знайди <b class="hl">${a.n}</b> личко!`, `emo_q_${a.i}`) + progressHTML(ROUNDS, round) +
          `<div class="answers answers--emo">${opts.map((o) => `<button class="answer answer--animal" data-i="${o.i}">${o.e}</button>`).join('')}</div>
           <div class="reveal-name"></div>`;
        speak(`emo_q_${a.i}`);
        $('.answers', stage).addEventListener('click', async (e) => {
          const b = e.target.closest('.answer'); if (!b || lock) return;
          if (+b.dataset.i === a.i) {
            lock = true; b.classList.add('right'); sfx('good');
            $('.reveal-name', stage).innerHTML = `${a.e} Так! Воно <b>${a.n}</b>!<small class="emo-tip">${a.tip}<br>🪞 А тепер покажи таке личко!</small>`;
            await speak(`emo_a_${a.i}`); await speak('emo_show'); await wait(2600); round++; next();
          } else { shake(b); sfx('bad'); speak(noKey()); }
        });
      };
      next();
    }
    start();
  }

  /* ======================================================
     Каталог ігор
     ====================================================== */
  const GAMES = [
    { k: 'memory', i: '🧠', t: 'Знайди пару', d: 'Відкривай картки та шукай однакових героїв', a: '3+ роки', c: '#ff5fa2', cd: '#d63f84', run: memory },
    { k: 'balloons', i: '🎈', t: 'Лопни кульки', d: 'Лопай кульки потрібного кольору', a: '2+ роки', c: '#38b6ff', cd: '#1f8fd1', run: balloons },
    { k: 'counting', i: '🔢', t: 'Порахуй-но', d: 'Рахуємо яблучка, сонечка та машинки', a: '3+ роки', c: '#5ccf6b', cd: '#3ea64c', run: counting },
    { k: 'animals', i: '🐮', t: 'Хто як каже?', d: 'Вгадай, яка тваринка так говорить', a: '2+ роки', c: '#ff8c42', cd: '#d96d26', run: animals },
    { k: 'shadows', i: '👤', t: 'Чия тінь?', d: 'Впізнай звірятко чи річ за тінню', a: '2+ роки', c: '#5c6bc0', cd: '#3f4ea3', run: shadows },
    { k: 'sorting', i: '🧺', t: 'Кольорові кошики', d: 'Розклади все по кошиках за кольором', a: '2+ роки', c: '#ef5350', cd: '#c62828', run: sorting },
    { k: 'xylo', i: '🎹', t: 'Ксилофон', d: 'Грай мелодії та повторюй їх на пам’ять', a: '2+ роки', c: '#00acc1', cd: '#00838f', run: xylo },
    { k: 'maze', i: '🌀', t: 'Лабіринт', d: 'Допоможи трактору доїхати до хатинки', a: '3+ роки', c: '#7cb342', cd: '#558b2f', run: maze },
    { k: 'pattern', i: '🔮', t: 'Що далі?', d: 'Продовж закономірність: 🍎🍌🍎🍌…', a: '3+ роки', c: '#ec407a', cd: '#c2185b', run: pattern },
    { k: 'shapes', i: '🔺', t: 'Фігури', d: 'Коло, квадрат, трикутник, зірочка…', a: '2+ роки', c: '#ffa726', cd: '#ef6c00', run: shapes },
    { k: 'emotions', i: '😊', t: 'Емоції', d: 'Вчимося розуміти почуття', a: '2+ роки', c: '#29b6f6', cd: '#0288d1', run: emotions },
    { k: 'odd', i: '🤔', t: 'Що зайве?', d: 'Знайди те, що не підходить до інших', a: '4+ роки', c: '#8d6e63', cd: '#6d4c41', run: odd },
    { k: 'puzzle', i: '🧩', t: 'Склади картинку', d: 'Збери пазл з улюбленими героями', a: '4+ роки', c: '#9b5de5', cd: '#7a3fc4', run: puzzle },
    { k: 'coloring', i: '🎨', t: 'Розмальовка', d: 'Розфарбуй трактор, будиночок чи кульки', a: '2+ роки', c: '#f2b705', cd: '#c99500', run: coloring },
    { k: 'abc', i: '🔤', t: 'Абетка', d: 'Вчимо літери з веселими картинками', a: '4+ роки', c: '#26a69a', cd: '#1b7d74', run: abc },
  ];
  const gg = $('#gamesGrid');
  function renderGames() {
    const gs = store.get('gs', {});
    const R = window.Reco, played = R ? GAMES.filter((g) => R.gameScore(g.k) > 0).length : 0;
    // улюблені ігри — першими; якщо вже щось грали, неграні отримують позначку «Спробуй!»
    const list = R ? [...GAMES].sort((a, b) => R.gameScore(b.k) - R.gameScore(a.k)) : GAMES;
    const top = R && R.gameScore(list[0].k) >= 3 ? list[0].k : null;
    gg.innerHTML = list.map((g) => `<button class="gcard reveal in" style="--gc:${g.c};--gcd:${g.cd}" data-k="${g.k}">
      ${g.k === top ? '<span class="fav-badge">💖 Улюблена</span>' : played >= 2 && R && !R.gameScore(g.k) ? '<span class="fav-badge fav-badge--try">✨ Спробуй!</span>' : ''}
      ${gs[g.k] ? `<span class="gcard__stars">⭐ ${gs[g.k]}</span>` : ''}
      <div class="gcard__icon">${g.i}</div><h3>${g.t}</h3><p>${g.d}</p><span class="gcard__age">${g.a}</span></button>`).join('');
  }
  renderGames();
  document.addEventListener('stars-changed', renderGames);
  document.addEventListener('game-close', () => setTimeout(renderGames, 300));
  function launch(k) {
    const g = GAMES.find((x) => x.k === k); if (!g) return;
    session++; if (cleanup) cleanup(); cleanup = null; stopVoice();
    if (window.Reco) window.Reco.trackGame(k);
    sfx('click'); titleEl.textContent = `${g.i} ${g.t}`; tools.innerHTML = ''; stage.innerHTML = ''; stage.classList.remove('listening');
    openModal(modal); g.run();
  }
  gg.addEventListener('click', (e) => { const c = e.target.closest('.gcard'); if (c) launch(c.dataset.k); });
  // пряме посилання на гру: сайт/#game=memory
  // запускаємо після того, як завантажаться всі скрипти (лабіринт бере генератор з extras.js)
  addEventListener('DOMContentLoaded', () => { const m = location.hash.match(/^#game=(\w+)/); if (m) launch(m[1]); });
  window.Games = { PICS };
  watchReveal();
})();
