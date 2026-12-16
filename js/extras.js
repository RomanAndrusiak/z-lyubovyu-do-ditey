/* ==========================================================
   З любов'ю до дітей — завдання з батьками, друк, наліпки, таймер
   ========================================================== */
(function () {
  'use strict';
  const { $, $$, esc, sfx, speak, toast, confetti, addStars, store, openModal, closeModal, playVideo, HEROES } = window.App;
  const rnd = (n) => Math.floor(Math.random() * n);
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many; };

  const info = $('#infoModal'), infoBody = $('#infoBody');
  function showInfo(html, cls = '') { infoBody.className = 'info-body ' + cls; infoBody.innerHTML = html; openModal(info); infoBody.scrollTop = 0; }

  /* ======================================================
     ЗАВДАННЯ З БАТЬКАМИ
     ====================================================== */
  const CATS = {
    art: { t: 'Творчість', e: '🎨', c: '#ff5fa2' },
    move: { t: 'Рух', e: '🤸', c: '#38b6ff' },
    speech: { t: 'Мовлення', e: '🗣️', c: '#9b5de5' },
    logic: { t: 'Логіка', e: '🧠', c: '#26a69a' },
    nature: { t: 'Природа', e: '🌿', c: '#5ccf6b' },
    home: { t: 'Вдома та на кухні', e: '🏠', c: '#ff8c42' },
  };
  const TASKS = [
    { id: 'orchestra', cat: 'move', e: '🥁', t: 'Кухонний оркестр', age: '2+', time: '15 хв',
      need: ['каструлі та кришки', 'дерев’яні ложки', 'пластикова пляшечка з крупою'],
      steps: ['Разом зберіть «інструменти» на кухні.', 'Увімкніть пісеньку «Барабан» і стукайте в ритм.', 'Грайте то тихо, то голосно, то швидко, то повільно.', 'Поміняйтеся: хай дитина буде диригентом!'],
      tip: 'Гра розвиває відчуття ритму та слухову увагу.', video: { id: 'PKlSlbLE4DU', t: 'Барабан' } },
    { id: 'freeze', cat: 'move', e: '🧊', t: 'Танцюємо і завмираємо', age: '2+', time: '10 хв', need: ['вільне місце в кімнаті'],
      steps: ['Увімкніть руханку «Завмри».', 'Коли музика грає — танцюйте, як хочете.', 'Коли пісня каже «завмри» — застигніть, як статуї!', 'Хто поворухнувся — робить смішне личко 😜'],
      tip: 'Тренує самоконтроль і увагу — дуже корисно для непосид.', video: { id: '_6vqZZDrioU', t: 'Танець-гра «Завмри»' } },
    { id: 'colorhunt', cat: 'logic', e: '🔴', t: 'Полювання на кольори', age: '2+', time: '15 хв', need: ['кошик або коробка'],
      steps: ['Назвіть колір: «Шукаємо все червоне!»', 'Дитина ходить квартирою і збирає речі цього кольору в кошик.', 'Порахуйте разом, скільки знайшли.', 'Повторіть з іншим кольором.'],
      tip: 'Закріплює кольори й рахунок, а ще — привчає прибирати на місце.', video: { id: '9VNFhN1HvdQ', t: 'Хатинки та тваринки – Кольорові кульки' } },
    { id: 'birds', cat: 'nature', e: '🐦', t: 'Слухаємо пташок', age: '2+', time: '20 хв', need: ['прогулянка', 'трохи насіння або крихти'],
      steps: ['Подивіться вдома пісеньку «Голоси птахів».', 'На прогулянці зупиніться й послухайте: хто співає?', 'Спробуйте повторити пташиний спів.', 'Нагодуйте пташок і порахуйте, скільки прилетіло.'],
      tip: 'Взимку пташкам особливо потрібна допомога — можна разом зробити годівничку.', video: { id: 'afr5QipZwmk', t: 'Голоси птахів' } },
    { id: 'fruitart', cat: 'art', e: '🍓', t: 'Малюємо ягоди та фрукти', age: '2+', time: '20 хв', need: ['фарби або олівці', 'папір', 'справжні фрукти для прикладу'],
      steps: ['Покладіть на стіл кілька фруктів.', 'Роздивіться: якого вони кольору, форми?', 'Намалюйте їх разом — можна пальчиками!', 'Після малювання — скуштуйте модель 😋'],
      tip: 'Пальчикове малювання чудово розвиває дрібну моторику.', video: { id: 'hJzjgbwK3tU', t: 'Я малюю ягоди і фрукти' } },
    { id: 'balloon', cat: 'move', e: '🎈', t: 'Кулька, не падай!', age: '2+', time: '10 хв', need: ['повітряна кулька'],
      steps: ['Надуйте кульку.', 'Підкидайте її долоньками так, щоб вона не торкнулася підлоги.', 'Рахуйте вголос кожен удар.', 'Ускладніть: лише головою, лише ліктями, лише однією рукою.'],
      tip: 'Безпечна активна гра для квартири, розвиває координацію.', video: { id: '4vSEw9NlwaE', t: 'Кнопка Мацьопка і кульки' } },
    { id: 'bath', cat: 'home', e: '🛁', t: 'Купання з каченятком', age: '1+', time: '15 хв', need: ['іграшки для ванни', 'пластикові стаканчики'],
      steps: ['Перед купанням послухайте «Каченятко купається».', 'У ванні: що тоне, а що плаває? Перевірте різні іграшки.', 'Переливайте воду зі стаканчика в стаканчик.', 'Назвіть разом частини тіла, які миємо.'],
      tip: 'Перші досліди з водою — це справжня наука для малюка!', video: { id: 'd0UN_jcgFnE', t: 'Каченятко купається' } },
    { id: 'teeth', cat: 'home', e: '🪥', t: 'Чистимо зубки весело', age: '2+', time: '5 хв', need: ['щітка', 'дитяча зубна паста', 'пісочний годинник або таймер на 2 хв'],
      steps: ['Увімкніть пісеньку про зубки.', 'Чистіть зуби разом — дитина повторює за вами.', 'Почистіть зубки улюбленій іграшці.', 'Посміхніться одне одному в дзеркало 😁'],
      tip: 'Чистити зуби треба 2 хвилини — пісенька допомагає витримати цей час.', video: { id: 'Bezp0oDx7Xk', t: 'Колуп-Колуп – Пісенька про зубки' } },
    { id: 'potty', cat: 'home', e: '🚽', t: 'Трактор іде на горщик', age: '1.5+', time: '5 хв', need: ['горщик', 'улюблена іграшка'],
      steps: ['Подивіться разом пісеньку про Траляляктора.', 'Посадіть іграшку на горщик — «їй теж треба»!', 'Хваліть за кожну спробу, навіть невдалу.', 'Наклейте наліпку на календар за успіх ⭐'],
      tip: 'Без поспіху й сварок — у кожного малюка свій темп.', video: { id: 'sfPnentkx_U', t: 'Трактор Траляляктор на горщик захотів' } },
    { id: 'kindergarten', cat: 'speech', e: '🧸', t: 'Граємо в дитсадок', age: '2+', time: '20 хв', need: ['ляльки та м’які іграшки', 'іграшковий посуд'],
      steps: ['Посадіть іграшки в рядок — це «група».', 'Дитина — вихователь: годує, вкладає спати, проводить зарядку.', 'Хай кожна іграшка «розповість», як її звати.', 'Обговоріть: що робимо в садочку зранку, вдень, увечері?'],
      tip: 'Чудова підготовка до садочка — знімає тривогу й розвиває мовлення.', video: { id: 'jg_9xIvsyHc', t: 'Пупсик в дитсадку' } },
    { id: 'helpers', cat: 'speech', e: '🚒', t: 'Машини-помічники на вулиці', age: '2+', time: 'прогулянка', need: ['прогулянка вулицею'],
      steps: ['Подивіться пісеньку про машини, які допомагають людям.', 'На прогулянці шукайте: швидку, пожежну, сміттєвоз, автобус.', 'Хто знайшов — називає машину і що вона робить.', 'Вдома намалюйте ту, яка сподобалась найбільше.'],
      tip: 'Розширює словник і вчить поважати професії.', video: { id: 'YLgfVDBMpc8', t: 'Машини, які допомагають людям' } },
    { id: 'garden', cat: 'nature', e: '🫘', t: 'Виростимо квасольку', age: '3+', time: '10 хв + спостереження', need: ['квасолина', 'вата або серветка', 'прозорий стаканчик', 'вода'],
      steps: ['Покладіть вологу вату в стаканчик, а на неї — квасолину.', 'Поставте на підвіконня.', 'Щодня зволожуйте й дивіться, що змінилося.', 'Замальовуйте, як росте паросток: корінець, листочки…'],
      tip: 'Перший «науковий щоденник» — дитина бачить, як із насінини виростає рослина.', video: { id: 'bVJZ5fCCWYw', t: 'Ходить Гарбуз по городу' } },
    { id: 'lightgame', cat: 'logic', e: '💡', t: 'Гра зі світлом і тінями', age: '2+', time: '15 хв', need: ['ліхтарик', 'стіна', 'ваші руки'],
      steps: ['Подивіться «Гру у вимикання світла».', 'Вимкніть світло й увімкніть ліхтарик.', 'Покажіть руками на стіні тіні: зайчика, пташку, собачку.', 'Хай дитина вгадує й пробує сама.'],
      tip: 'Тіньовий театр розвиває уяву та дрібну моторику.', video: { id: 'TsJkw5oQhK4', t: 'Гра у вимикання світла' } },
    { id: 'morning', cat: 'move', e: '🌅', t: 'Ранкова зарядка з каченятком', age: '1+', time: '5 хв', need: ['гарний настрій'],
      steps: ['Увімкніть «Каченятко робить зарядку».', 'Повторюйте рухи разом із героями.', 'Наприкінці — глибокий вдих і великі обійми 🤗'],
      tip: 'Коли зарядка стає звичкою — ранок минає легше для всієї родини.', video: { id: 'SAPVcFmMa_0', t: 'Каченятко робить зарядку' } },
    { id: 'jump', cat: 'move', e: '🐸', t: 'Хто як скаче?', age: '2+', time: '10 хв', need: ['вільне місце'],
      steps: ['Подивіться пісеньку «Хто як скаче».', 'Стрибайте по черзі: як жабка, як зайчик, як кенгуру.', 'Хай дитина вигадає свою тваринку — а ви вгадуйте!'],
      tip: 'Стрибки зміцнюють м’язи та розвивають рівновагу.', video: { id: 'i1Vv5OjZfsU', t: 'Хто як скаче' } },
    { id: 'snowman', cat: 'art', e: '⛄', t: 'Сніговичок із чого завгодно', age: '2+', time: '20 хв', need: ['вата або папір', 'клей', 'кольоровий папір', 'або справжній сніг!'],
      steps: ['Якщо є сніг — зліпіть сніговика надворі.', 'Якщо снігу немає — склейте сніговика з ватних кружечків.', 'Придумайте йому ім’я та історію.', 'Заспівайте разом зимову пісеньку.'],
      tip: 'Розповідаючи історію сніговика, дитина вчиться складати речення.', video: { id: 'LmgJmr0FN-s', t: 'Зимові пісні – Сніговичок' } },
    { id: 'train', cat: 'home', e: '🥪', t: 'Смачний поїзд', age: '2+', time: '15 хв', need: ['хліб', 'сир', 'огірок', 'помідор', 'безпечний ножик для дітей'],
      steps: ['Подивіться пісеньку «Смачний поїзд».', 'Зробіть разом «поїзд» із бутербродів: вагончики — хліб, колеса — кружечки огірка.', 'Назвіть, що в якому вагоні.', 'Ту-ту! Поїзд вирушає до ротика 😋'],
      tip: 'Діти охочіше їдять те, що приготували самі.', video: { id: '2YzFYw7kofQ', t: 'Смачний поїзд' } },
    { id: 'garage', cat: 'logic', e: '🚗', t: 'Кольорові гаражі', age: '2+', time: '15 хв', need: ['іграшкові машинки', 'кольоровий папір або коробки'],
      steps: ['Розкладіть аркуші різних кольорів — це «гаражі».', 'Дитина ставить кожну машинку в гараж її кольору.', 'Потім: «Червона машинка їде на мийку!» — і так далі.', 'Порахуйте машинки в кожному гаражі.'],
      tip: 'Сортування за ознакою — основа логічного мислення.', video: { id: 'q0O3HVqDMjo', t: 'Кольорові гаражі і машини' } },
    { id: 'dogs', cat: 'speech', e: '🐶', t: 'Хто там гавкає?', age: '2+', time: '10 хв', need: ['книжка або картинки з тваринами'],
      steps: ['Подивіться пісеньку про породи собак.', 'Гортаючи книжку, питайте: хто це? як каже?', 'Говоріть голосами: великий пес — басом, маленький — тоненько.', 'На прогулянці роздивляйтеся собак (здалеку!).'],
      tip: 'Звуконаслідування — перший крок до активного мовлення.', video: { id: '8yeRcKetE0o', t: 'Породи собак – Хто каже «гав»' } },
    { id: 'family', cat: 'speech', e: '👨‍👩‍👧', t: 'Наша родина', age: '3+', time: '20 хв', need: ['сімейні фото', 'папір', 'олівці'],
      steps: ['Подивіться, як каченятко вітає родину.', 'Розгляньте разом сімейні фото: хто це? як звати?', 'Намалюйте «дерево родини» з фотографіями чи малюнками.', 'Зателефонуйте бабусі чи дідусеві й привітайтеся 💛'],
      tip: 'Дитина вчиться називати родичів і відчуває себе частиною сім’ї.', video: { id: 'S03n5A7mJIM', t: 'Каченятко вітає родину і допомагає старшим' } },
    { id: 'wheels', cat: 'art', e: '🎡', t: 'Колеса з кришечок', age: '2+', time: '20 хв', need: ['картон', 'пластикові кришечки', 'клей', 'фломастери'],
      steps: ['Намалюйте на картоні машинку або автобус.', 'Приклейте кришечки замість коліс.', 'Співайте «Колеса в машині крутяться» і «їдьте» по столу.'],
      tip: 'З простих матеріалів — улюблена іграшка, зроблена разом.', video: { id: '7t6xL2JqQYg', t: 'Колеса в машині крутяться' } },
    { id: 'hide', cat: 'logic', e: '🫣', t: 'Хто заховався?', age: '1+', time: '10 хв', need: ['3–4 іграшки', 'хустинка'],
      steps: ['Подивіться «Хто заховався в кульці».', 'Покладіть іграшки на стіл, накрийте одну хустинкою.', 'Дитина вгадує: кого немає?', 'Поміняйтеся ролями!'],
      tip: 'Тренує пам’ять і увагу. Для старших — ховайте дві іграшки.', video: { id: 'K3DH2e7tlow', t: 'Хто заховався в кульці' } },
    { id: 'walk', cat: 'nature', e: '🍂', t: 'Скарби з прогулянки', age: '2+', time: 'прогулянка', need: ['торбинка', 'прогулянка'],
      steps: ['Візьміть на прогулянку торбинку для «скарбів».', 'Збирайте: шишки, листочки, камінчики, гілочки.', 'Вдома розкладіть за розміром: від найменшого до найбільшого.', 'Зробіть із них аплікацію або «їжачка» з пластиліну.'],
      tip: 'Природні матеріали розвивають тактильне сприйняття.', video: { id: 'ax_RL2UIfg4', t: 'Руханка «Йдемо»' } },
    { id: 'lullaby', cat: 'home', e: '🌙', t: 'Вечірній ритуал', age: '0+', time: '15 хв', need: ['приглушене світло', 'улюблена книжка'],
      steps: ['Щовечора в той самий час: ванна → піжама → книжка.', 'Приглушіть світло й увімкніть тиху колискову.', 'Розкажіть, що доброго було сьогодні.', 'Обійми, поцілунок — і на добраніч 💤'],
      tip: 'Однаковий ритуал допомагає малюкам швидше й спокійніше засинати.', video: { id: 'WO1TBdZNhpw', t: 'Колискові для дітей' } },
  ];

  const done = new Set(store.get('tasks_done', []));
  let tcat = 'all';
  const tGrid = $('#taskGrid'), tChips = $('#taskChips');
  function dayTask() { return TASKS[Math.floor(Date.now() / 864e5) % TASKS.length]; }
  function renderTaskProgress() {
    $('#taskProgress').innerHTML = `<b>${done.size}</b> з ${TASKS.length} ${plural(TASKS.length, 'завдання', 'завдань', 'завдань')} виконано <span class="tp-bar"><i style="width:${(done.size / TASKS.length) * 100}%"></i></span>`;
  }
  function renderTasks() {
    tChips.innerHTML = [['all', '✨', 'Усі', '#3b2d5c'], ...Object.entries(CATS).map(([k, c]) => [k, c.e, c.t, c.c])]
      .map(([k, e, t, c]) => `<button class="chip${k === tcat ? ' active' : ''}" data-k="${k}" style="--cc:${c}"><span class="e">${e}</span>${t}</button>`).join('');
    let list = TASKS.filter((x) => tcat === 'all' || x.cat === tcat);
    // завдання до пісень улюблених рубрик — вище (виконані — в кінці)
    const R = window.Reco, fav = R && R.hasProfile() ? R.favCats().slice(0, 3) : [];
    if (fav.length) {
      const vc = Object.fromEntries((window.VIDEOS || []).map((v) => [v.id, v.c]));
      const sc = (x) => (done.has(x.id) ? -10 : 0) + (vc[x.video.id] || []).reduce((s, c) => s + (fav.includes(c) ? 3 - fav.indexOf(c) : 0), 0);
      list = list.map((x, i) => ({ x, i, s: sc(x) })).sort((a, b) => b.s - a.s || a.i - b.i).map((o) => o.x);
    }
    tGrid.innerHTML = list.map((x) => {
      const c = CATS[x.cat];
      return `<button class="tcard${done.has(x.id) ? ' done' : ''}" data-id="${x.id}" style="--tc:${c.c}">
        <span class="tcard__emoji">${x.e}</span>
        <span class="tcard__cat">${c.e} ${c.t}</span>
        <b class="tcard__title">${esc(x.t)}</b>
        <span class="tcard__meta">👶 ${x.age} р. · ⏱ ${x.time}</span>
        ${done.has(x.id) ? '<span class="tcard__done">✓ Зроблено</span>' : ''}
      </button>`;
    }).join('');
    renderTaskProgress();
  }
  function openTask(id) {
    const x = TASKS.find((t) => t.id === id); if (!x) return;
    const c = CATS[x.cat];
    showInfo(`<div class="task-full" style="--tc:${c.c}">
      <div class="task-full__head"><span class="task-full__emoji">${x.e}</span><div>
        <span class="tcard__cat">${c.e} ${c.t}</span><h3>${esc(x.t)}</h3>
        <span class="tcard__meta">👶 від ${x.age} р. · ⏱ ${x.time}</span></div></div>
      <div class="task-full__cols">
        <div><h4>🧺 Що знадобиться</h4><ul>${x.need.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>
        <div><h4>👣 Як граємо</h4><ol>${x.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></div>
      </div>
      <p class="task-full__tip">💡 ${esc(x.tip)}</p>
      <div class="task-full__actions">
        <button class="btn btn--pink" data-video>▶ Пісенька до завдання</button>
        <button class="btn ${done.has(x.id) ? 'btn--outline' : 'btn--yellow'}" data-done>${done.has(x.id) ? '✓ Уже зроблено' : '⭐ Ми це зробили!'}</button>
        <button class="btn btn--outline" data-print>🖨️ Роздрукувати</button>
      </div></div>`, 'info-body--task');
    $('[data-video]', infoBody).addEventListener('click', () => { closeModal(info); playVideo([x.video], 0); });
    $('[data-done]', infoBody).addEventListener('click', (e) => {
      if (done.has(x.id)) return;
      done.add(x.id); store.set('tasks_done', [...done]); if (window.Reco) window.Reco.trackVideoInterest(x.video.id, 2);
      addStars(1, 'tasks'); sfx('win'); confetti();
      e.currentTarget.textContent = '✓ Уже зроблено'; e.currentTarget.className = 'btn btn--outline';
      toast('Які ви молодці! +1 ⭐'); renderTasks(); renderToday();
    });
    $('[data-print]', infoBody).addEventListener('click', () => printHTML(`<div class="print-task">${$('.task-full', infoBody).outerHTML}</div>`));
  }
  function renderToday() {
    const x = dayTask(), c = CATS[x.cat];
    $('#taskToday').innerHTML = `<div class="ttoday" style="--tc:${c.c}">
      <span class="ttoday__emoji">${x.e}</span>
      <div><div class="kicker">📅 Завдання дня</div><h3>${esc(x.t)}</h3><p>${esc(x.steps[0])} ${esc(x.steps[1] || '')}</p>
      <button class="btn btn--pink" data-id="${x.id}">Дивитись завдання</button>
      ${done.has(x.id) ? '<span class="tcard__done">✓ Сьогодні вже зроблено</span>' : ''}</div></div>`;
  }
  tChips.addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; tcat = b.dataset.k; sfx('click'); renderTasks(); });
  tGrid.addEventListener('click', (e) => { const b = e.target.closest('.tcard'); if (b) openTask(b.dataset.id); });
  $('#taskToday').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) openTask(b.dataset.id); });
  renderTasks(); renderToday();

  /* ======================================================
     АРКУШІ ДЛЯ ДРУКУ
     ====================================================== */
  const printArea = $('#printArea');
  function printHTML(html) {
    printArea.innerHTML = html;
    document.body.classList.add('printing');
    const after = () => { document.body.classList.remove('printing'); printArea.innerHTML = ''; window.removeEventListener('afterprint', after); };
    window.addEventListener('afterprint', after);
    setTimeout(() => window.print(), 150);
  }
  const SHEET_HEAD = (title, sub) => `<div class="sheet__head"><img src="img/avatar.jpg" alt=""><div><b>${title}</b><small>${sub}</small></div><span class="sheet__name">Ім’я: ____________</span></div>`;
  const dash = 'stroke="#9b8fc4" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round" fill="none"';

  function sheetLines() {
    const rows = [
      { s: '🚗', e: '🏠', d: (y) => `M90 ${y} L690 ${y}` },
      { s: '🐝', e: '🌸', d: (y) => { let p = `M90 ${y}`; for (let x = 90; x < 690; x += 60) p += ` L${x + 30} ${y - 30} L${x + 60} ${y}`; return p; } },
      { s: '🐟', e: '🫧', d: (y) => { let p = `M90 ${y}`; for (let x = 90; x < 690; x += 80) p += ` Q${x + 20} ${y - 40} ${x + 40} ${y} T${x + 80} ${y}`; return p; } },
      { s: '🐸', e: '🪷', d: (y) => { let p = `M90 ${y}`; for (let x = 90; x < 690; x += 75) p += ` Q${x + 37} ${y - 70} ${x + 75} ${y}`; return p; } },
      { s: '🐌', e: '🍃', d: (y) => { let p = `M90 ${y}`; for (let x = 90; x < 670; x += 60) p += ` C${x + 60} ${y} ${x + 60} ${y - 50} ${x + 30} ${y - 50} S${x} ${y} ${x + 60} ${y}`; return p; } },
      { s: '🚜', e: '🌾', d: (y) => { let p = `M90 ${y}`; for (let x = 90; x < 690; x += 60) p += ` L${x + 30} ${y} L${x + 30} ${y - 40} L${x + 60} ${y - 40} L${x + 60} ${y}`; return p; } },
    ];
    const pickRows = shuffle(rows).slice(0, 5);
    const svg = pickRows.map((r, i) => {
      const y = 120 + i * 170;
      return `<text x="20" y="${y + 18}" font-size="56">${r.s}</text><text x="705" y="${y + 18}" font-size="56">${r.e}</text><path d="${r.d(y)}" ${dash}/>`;
    }).join('');
    return SHEET_HEAD('Обведи доріжки', 'Допоможи кожному дійти до своєї домівки — веди олівцем по крапочках') +
      `<svg viewBox="0 0 780 960" class="sheet__svg">${svg}</svg>`;
  }
  function sheetDigits() {
    const nums = [...Array(10).keys()];
    const emo = ['🍎', '🐣', '⭐', '🎈', '🚗', '🐟', '🌸', '🍌', '🐞', '🧸'];
    const svg = nums.map((n) => {
      const col = n % 2, row = Math.floor(n / 2), x = 30 + col * 380, y = 40 + row * 185;
      const items = Array.from({ length: n }, (_, i) => `<text x="${x + 170 + (i % 5) * 38}" y="${y + 70 + Math.floor(i / 5) * 42}" font-size="30">${emo[n]}</text>`).join('');
      return `<rect x="${x}" y="${y}" width="360" height="165" rx="24" fill="none" stroke="#e6e0f7" stroke-width="3"/>
        <text x="${x + 30}" y="${y + 130}" font-size="130" font-family="Nunito, sans-serif" font-weight="800" fill="none" stroke="#9b8fc4" stroke-width="3" stroke-dasharray="3 8">${n}</text>
        ${n === 0 ? `<text x="${x + 175}" y="${y + 95}" font-size="22" fill="#9b8fc4" font-family="Nunito, sans-serif">нічого немає</text>` : items}`;
    }).join('');
    return SHEET_HEAD('Обведи цифри та порахуй', 'Обведи кожну цифру олівцем і порахуй картинки поруч') + `<svg viewBox="0 0 780 960" class="sheet__svg">${svg}</svg>`;
  }
  function sheetLetters() {
    const L = shuffle(['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З', 'К', 'Л', 'М', 'Н', 'О', 'П', 'Р', 'С', 'Т', 'У', 'Ю', 'Я'].map((l, i) => l)).slice(0, 6);
    const svg = L.map((l, i) => {
      const y = 40 + i * 152;
      return `<text x="30" y="${y + 110}" font-size="110" font-family="Nunito, sans-serif" font-weight="800" fill="#ff5fa2">${l}</text>` +
        [0, 1, 2, 3, 4].map((k) => `<text x="${170 + k * 120}" y="${y + 110}" font-size="110" font-family="Nunito, sans-serif" font-weight="800" fill="none" stroke="#9b8fc4" stroke-width="3" stroke-dasharray="3 8">${l}</text>`).join('') +
        `<line x1="20" y1="${y + 120}" x2="760" y2="${y + 120}" stroke="#e6e0f7" stroke-width="3"/>`;
    }).join('');
    return SHEET_HEAD('Пишемо літери', 'Подивись на рожеву літеру і обведи її по крапочках') + `<svg viewBox="0 0 780 960" class="sheet__svg">${svg}</svg>`;
  }
  function makeMaze(w, h) {
    const cells = Array.from({ length: w * h }, () => ({ n: true, e: true, s: true, w: true, v: false }));
    const stack = [0]; cells[0].v = true;
    while (stack.length) {
      const i = stack[stack.length - 1], x = i % w, y = Math.floor(i / w);
      const nb = [];
      if (y > 0 && !cells[i - w].v) nb.push(['n', i - w, 's']);
      if (x < w - 1 && !cells[i + 1].v) nb.push(['e', i + 1, 'w']);
      if (y < h - 1 && !cells[i + w].v) nb.push(['s', i + w, 'n']);
      if (x > 0 && !cells[i - 1].v) nb.push(['w', i - 1, 'e']);
      if (!nb.length) { stack.pop(); continue; }
      const [d, j, od] = nb[rnd(nb.length)];
      cells[i][d] = false; cells[j][od] = false; cells[j].v = true; stack.push(j);
    }
    return cells;
  }
  window.App.makeMaze = makeMaze;
  function sheetMaze() {
    const w = 10, h = 12, cs = 66, ox = (780 - w * cs) / 2, oy = 70;
    const cells = makeMaze(w, h);
    let p = '';
    cells.forEach((c, i) => {
      const x = ox + (i % w) * cs, y = oy + Math.floor(i / w) * cs;
      if (c.n && i !== 0) p += `M${x} ${y}h${cs}`;
      if (c.w) p += `M${x} ${y}v${cs}`;
      if (c.s && i !== w * h - 1) p += `M${x} ${y + cs}h${cs}`;
      if (c.e) p += `M${x + cs} ${y}v${cs}`;
    });
    return SHEET_HEAD('Лабіринт', 'Допоможи трактору доїхати до хатинки') +
      `<svg viewBox="0 0 780 960" class="sheet__svg"><text x="${ox + 8}" y="${oy - 12}" font-size="50">🚜</text>
       <text x="${ox + (w - 1) * cs + 6}" y="${oy + h * cs + 56}" font-size="50">🏡</text>
       <path d="${p}" stroke="#3b2d5c" stroke-width="6" stroke-linecap="round" fill="none"/></svg>`;
  }
  function sheetColor(key) {
    const pics = window.Games && window.Games.PICS; if (!pics) return '';
    const k = key || Object.keys(pics)[rnd(Object.keys(pics).length)];
    const svg = pics[k].svg.replace(/data-fill fill="#fff"/g, 'fill="#fff" stroke="#3b2d5c" stroke-width="4" stroke-linejoin="round"');
    return SHEET_HEAD('Розмальовка', 'Розфарбуй картинку олівцями чи фарбами') + `<svg viewBox="0 0 600 450" class="sheet__svg sheet__svg--wide">${svg}</svg>`;
  }
  function sheetCount() {
    const emo = shuffle(['🍎', '⭐', '🐟', '🎈', '🐞', '🌸', '🚗', '🍓', '🐣']).slice(0, 5);
    const svg = emo.map((e, i) => {
      const n = 1 + rnd(9), y = 40 + i * 180;
      const items = Array.from({ length: n }, (_, k) => `<text x="${40 + k * 62}" y="${y + 90}" font-size="52">${e}</text>`).join('');
      return `${items}<rect x="640" y="${y + 30}" width="100" height="90" rx="18" fill="none" stroke="#9b8fc4" stroke-width="4"/><text x="610" y="${y + 90}" font-size="40" fill="#9b8fc4">=</text>`;
    }).join('');
    return SHEET_HEAD('Порахуй і запиши', 'Порахуй картинки в рядку і напиши число в рамочці') + `<svg viewBox="0 0 780 960" class="sheet__svg">${svg}</svg>`;
  }
  const SHEETS = [
    { k: 'lines', e: '〰️', t: 'Обведи доріжки', d: 'Прописи для руки: хвилі, зигзаги, петлі', a: '3+', f: sheetLines },
    { k: 'maze', e: '🌀', t: 'Лабіринт', d: 'Щоразу новий — натисни «Інший варіант»', a: '4+', f: sheetMaze },
    { k: 'digits', e: '🔢', t: 'Цифри 0–9', d: 'Обведи цифру й порахуй картинки', a: '4+', f: sheetDigits },
    { k: 'count', e: '🧮', t: 'Порахуй і запиши', d: 'Рахуємо предмети в рядку', a: '4+', f: sheetCount },
    { k: 'letters', e: '🔤', t: 'Пишемо літери', d: 'Великі друковані літери по крапочках', a: '5+', f: sheetLetters },
    { k: 'color', e: '🎨', t: 'Розмальовка', d: 'Трактор, будиночок, кульки, каченятко…', a: '2+', f: () => sheetColor() },
  ];
  $('#printGrid').innerHTML = SHEETS.map((s) => `<button class="pcard2" data-k="${s.k}"><span class="pcard2__e">${s.e}</span><b>${s.t}</b><small>${s.d}</small><span class="gcard__age">${s.a} р.</span></button>`).join('');
  $('#printGrid').addEventListener('click', (e) => {
    const b = e.target.closest('.pcard2'); if (!b) return;
    const s = SHEETS.find((x) => x.k === b.dataset.k); sfx('click');
    const draw = () => { $('#sheetPreview').innerHTML = `<div class="sheet">${s.f()}</div>`; };
    showInfo(`<h3 class="info-title">${s.e} ${s.t}</h3><div class="sheet-actions">
      <button class="btn btn--pink" data-print>🖨️ Друкувати</button><button class="btn btn--outline" data-again>🔄 Інший варіант</button></div>
      <div id="sheetPreview"></div>`, 'info-body--sheet');
    draw();
    $('[data-again]', infoBody).addEventListener('click', () => { sfx('click'); draw(); });
    $('[data-print]', infoBody).addEventListener('click', () => printHTML($('#sheetPreview').innerHTML));
  });

  /* ======================================================
     АЛЬБОМ НАЛІПОК (відкриваються за зірочки)
     ====================================================== */
  const STICKERS = [
    ...HEROES.map((h) => ({ img: `img/chars/${h.key}.jpg`, n: h.name })),
    { img: 'img/chars/korivka.jpg', n: 'Корівка' }, { img: 'img/chars/lyalechka.jpg', n: 'Лялечка' }, { img: 'img/chars/tram.jpg', n: 'Трамвайчик' },
    { img: 'img/avatar.jpg', n: 'Сонечко' },
  ];
  const STEP = 3; // скільки зірочок на одну наліпку
  const unlocked = () => Math.min(STICKERS.length, Math.floor(store.get('stars', 0) / STEP));
  function openAlbum() {
    const u = unlocked(), stars = store.get('stars', 0);
    const toNext = u < STICKERS.length ? STEP - (stars % STEP) : 0;
    showInfo(`<h3 class="info-title">📒 Мій альбом наліпок</h3>
      <p class="info-sub">У тебе <b>${stars} ⭐</b>. Кожні ${STEP} зірочки відкривають нову наліпку!
      ${toNext ? `До наступної — ще ${toNext} ⭐` : 'Увесь альбом зібрано! 🏆'}</p>
      <div class="album">${STICKERS.map((s, i) => i < u
        ? `<div class="sticker" style="--r:${(i % 2 ? 1 : -1) * (2 + (i % 4))}deg"><img src="${s.img}" alt=""><span>${esc(s.n)}</span></div>`
        : `<div class="sticker sticker--locked"><img src="${s.img}" alt=""><span>🔒 ${(i + 1) * STEP} ⭐</span></div>`).join('')}</div>
      <div class="center"><a href="#games" class="btn btn--pink" data-close>🎮 Грати й збирати</a></div>`, 'info-body--album');
  }
  $('#starsPill').addEventListener('click', () => { sfx('click'); openAlbum(); });
  let lastU = store.get('stickers_seen', unlocked());
  document.addEventListener('stars-changed', () => {
    const u = unlocked();
    if (u > lastU) {
      lastU = u; store.set('stickers_seen', u);
      setTimeout(() => {
        const s = STICKERS[u - 1];
        toast(`🎉 Нова наліпка: ${s.n}! Подивись у альбомі ⭐`);
        speak('sticker_new');
        const pill = $('#starsPill'); pill.classList.add('glow'); setTimeout(() => pill.classList.remove('glow'), 4000);
      }, 2600);
    }
  });

  /* ======================================================
     ТАЙМЕР ДЛЯ БАТЬКІВ
     ====================================================== */
  const restEl = $('#restOverlay');
  let timerId = null;
  function paintTimer() {
    const end = store.get('timer_end', 0), btn = $('#timerBtn');
    const left = end - Date.now();
    btn.classList.toggle('on', end > 0 && left > 0);
    btn.title = end > 0 && left > 0 ? `Залишилось ${Math.ceil(left / 60000)} хв` : 'Таймер для батьків';
    $('#timerLeft').textContent = end > 0 && left > 0 ? Math.ceil(left / 60000) : '';
  }
  function tickTimer() {
    const end = store.get('timer_end', 0);
    paintTimer();
    if (end > 0 && Date.now() >= end) showRest();
  }
  function setTimer(min) {
    store.set('timer_end', min ? Date.now() + min * 60000 : 0);
    restEl.classList.remove('show');
    paintTimer(); toast(min ? `⏰ Таймер увімкнено на ${min} хв` : 'Таймер вимкнено');
  }
  function showRest() {
    if (restEl.classList.contains('show')) return;
    $$('.modal.open').forEach((m) => closeModal(m));
    const lull = $('#lullabyFrame iframe'); if (lull) lull.remove();
    const IDEAS = ['🐰 Пострибай, як зайчик, 10 разів', '🧸 Збери іграшки в коробку', '💧 Випий трохи водички', '🪟 Подивись у вікно: що там цікавого?',
      '🤗 Обійми маму чи тата', '🎨 Намалюй героя з мультика', '🦩 Постій на одній ніжці, як фламінго', '🎈 Пограй з кулькою', '📚 Погортай книжку з картинками'];
    $('#restIdeas').innerHTML = shuffle(IDEAS).slice(0, 3).map((t) => `<li>${t}</li>`).join('');
    restEl.classList.add('show'); speak('rest');
  }
  $('#timerBtn').addEventListener('click', () => {
    sfx('click');
    const end = store.get('timer_end', 0), left = end - Date.now();
    showInfo(`<h3 class="info-title">⏰ Таймер для батьків</h3>
      <p class="info-sub">Скільки часу дитина може провести на сайті? Коли час мине, відео зупиниться, а малюк побачить лагідне нагадування відпочити.</p>
      ${end > 0 && left > 0 ? `<p class="info-sub"><b>Зараз увімкнено: залишилось ${Math.ceil(left / 60000)} хв</b></p>` : ''}
      <div class="timer-opts">${[10, 15, 20, 30, 45, 60].map((m) => `<button class="btn btn--yellow" data-m="${m}">${m} хв</button>`).join('')}
      <button class="btn btn--outline" data-m="0">Вимкнути</button></div>`);
    $('.timer-opts', infoBody).addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (!b) return; setTimer(+b.dataset.m); closeModal(info); });
  });
  // розблокування — утримувати кнопку 2 секунди (щоб малюк сам не закрив)
  (function hold() {
    const b = $('#restUnlock'); let t = null;
    const start = (e) => { e.preventDefault(); b.classList.add('holding'); t = setTimeout(() => { b.classList.remove('holding'); setTimer(0); }, 2000); };
    const stop = () => { clearTimeout(t); b.classList.remove('holding'); };
    b.addEventListener('pointerdown', start); ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, stop));
  })();
  tickTimer(); timerId = setInterval(tickTimer, 5000);

  window.App.watchReveal && window.App.watchReveal();
})();
