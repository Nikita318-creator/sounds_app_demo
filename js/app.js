'use strict';
/* =====================================================================
   app.js — главный экран-алфавит (MainScreenVC), «О методике» (AboutUsVC), запуск
   ===================================================================== */

(() => {
  const INSTALL_WARN = 'Надёжнее всего добавлять на экран «Домой» через браузер Safari или Chrome. Если вы открыли ссылку внутри мессенджера или соцсети, нажмите «⋯» или «⋮» → «Открыть в браузере» (Safari / Chrome). Потом добавьте на главный экран по инструкции ниже:';

  // Обновляем <link rel="stylesheet"> без ручной правки index.html, чтобы свежее оформление подтянулось
  document.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
    try {
      const url = new URL(link.href, location.href);
      url.searchParams.set('v', '11');
      link.href = url.toString();
    } catch (e) {}
  });

  /* ---------- Окно «Добавь на главный экран» (показывается при КАЖДОМ запуске из браузера) ---------- */
  const Install = (() => {
    const ua = navigator.userAgent || '';
    const isAndroid = /Android/i.test(ua);
    let deferred = null, node = null;

    const isStandalone = () =>
      ['standalone', 'fullscreen', 'minimal-ui'].some(m => window.matchMedia(`(display-mode: ${m})`).matches) ||
      navigator.standalone === true;

    // Android/Chrome сам предлагает установку — ловим событие, чтобы дать кнопку «Установить сейчас»
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; syncGo(); });
    addEventListener('appinstalled', () => close());

    const SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';

    function syncGo() {
      if (!node) return;
      $('.install__go', node).hidden = !deferred;
    }

    function open() {
      if (node || isStandalone()) return;
      node = document.createElement('div');
      node.className = 'install';
      node.setAttribute('role', 'dialog');
      node.setAttribute('aria-modal', 'true');
      node.innerHTML = `
        <div class="install__sheet">
          <div class="install__head">
            <img class="install__icon" alt="" draggable="false">
            <h2 class="install__title">Добавьте приложение на главный экран</h2>
          </div>
          <p class="install__lead">Тогда оно будет открываться сразу на весь экран, как обычное приложение, а иконка всегда будет под рукой. Это бесплатно и займёт полминуты.</p>
          <span class="install__or">или</span>
          <button class="install__later">Продолжить в браузере</button>
          <p class="install__warn">${INSTALL_WARN}</p>
          <div class="install__tabs">
            <button class="install__tab" data-tab="ios">iPhone / iPad</button>
            <button class="install__tab" data-tab="android">Android</button>
          </div>
          <ol class="install__steps" data-steps="ios">
            <li>Нажмите кнопку <b>«Поделиться»</b> ${SHARE} — в Safari на iPhone она внизу экрана, на iPad — вверху.</li>
            <li>Пролистайте меню вниз и выберите <b>«На экран “Домой”»</b>.</li>
            <li>Нажмите <b>«Добавить»</b>. Иконка появится на главном экране — запускайте приложение оттуда.</li>
          </ol>
          <ol class="install__steps" data-steps="android" hidden>
            <li>Нажмите меню <b>⋮</b> (три точки) в правом верхнем углу браузера Chrome.</li>
            <li>Выберите <b>«Установить приложение»</b> или <b>«Добавить на главный экран»</b>.</li>
            <li>Подтвердите. Иконка появится на главном экране — запускайте приложение оттуда.</li>
          </ol>
          <button class="install__go" hidden>Установить сейчас</button>
        </div>`;
      setImg($('.install__icon', node), 'Gemini_Generated_Image_x0p916x0p916x0p9-1024');

      const tabs = node.querySelectorAll('.install__tab');
      const pick = which => {
        tabs.forEach(t => t.classList.toggle('is-on', t.dataset.tab === which));
        node.querySelectorAll('.install__steps').forEach(o => { o.hidden = o.dataset.steps !== which; });
      };
      tabs.forEach(t => t.addEventListener('click', () => pick(t.dataset.tab)));
      pick(isAndroid ? 'android' : 'ios');

      $('.install__later', node).addEventListener('click', close);
      $('.install__go', node).addEventListener('click', async () => {
        if (!deferred) return;
        deferred.prompt();
        try { await deferred.userChoice; } catch (e) {}
        deferred = null;
        close();
      });
      document.body.appendChild(node);
      syncGo();
    }

    function close() { if (node) { node.remove(); node = null; } }

    return { open, close, isStandalone };
  })();

  /* ---------- Главный экран ---------- */
  const V_GRAD = ['255,102,153|255,153,204', '230,77,230|255,128,255', '255,128,77|255,179,128', '255,77,128|255,128,179'];
  const C_GRAD = ['77,179,255|128,204,255', '102,204,102|153,230,153', '153,102,255|204,153,255', '51,204,204|102,230,230'];
  const STARS = [[.10, .15, 20], [.85, .12, 16], [.92, .25, 12], [.05, .35, 14], [.88, .45, 18], [.12, .60, 16]];

  function cardHTML(letter, levelIndex, isVowel, isOpen) {
    const free = Letters.isFree(letter);
    const open = isOpen && free;
    const [c1, c2] = pick(isVowel ? V_GRAD : C_GRAD).split('|');
    const a = open ? 1 : 0.2;
    const badge = !free ? '<i class="card__lock" aria-hidden="true">🔒</i>'
                : isVowel ? '<i class="card__sparkle">✦</i>' : '';
    return `<button class="card${open ? '' : ' is-closed'}${free ? '' : ' is-locked'}" data-letter="${letter}"
        style="--g1:rgba(${c1},${a});--g2:rgba(${c2},${a});--d:${rand(0, 0.3).toFixed(2)}s">
        ${letter}${badge}</button>`;
  }

  function sectionHTML(title, cls, icon, letters, offset, isVowel, passed) {
    return `
      <h2 class="sec ${cls}"><span class="sec__icon">${icon}</span>${title}<i class="sec__bar"></i></h2>
      <div class="grid">${letters.map((L, i) => cardHTML(L, offset + i, isVowel, passed.has(offset + i))).join('')}</div>`;
  }

  Router.register('alphabet', (el) => {
    const passed = new Set(Progress.get());
    el.classList.add('alpha');
    el.innerHTML = `
      ${STARS.map(([x, y, s], i) => `<span class="deco-star" style="left:${x * 100}%;top:${y * 100}%;font-size:${s}px;animation-delay:${(i * 0.35).toFixed(2)}s">★</span>`).join('')}
      <header class="alpha__bar">
        <button class="install-pill" data-install hidden>📲 На главный экран</button>
        <button class="btn-games" data-games>${ICON.game}<span>Мини-игры</span></button>
      </header>
      <div class="alpha__scroll">
        ${sectionHTML('Гласные', 'sec--v', ICON.heart, Letters.vowels, 0, true, passed)}
        ${sectionHTML('Согласные', 'sec--c', ICON.bolt, Letters.consonants, Letters.vowels.length, false, passed)}
      </div>
      <footer class="alpha__foot"><button class="about-link" data-about>О методике</button></footer>`;

    const pill = $('[data-install]', el);
    pill.hidden = Install.isStandalone();
    pill.addEventListener('click', () => Install.open());
    $('[data-games]', el).addEventListener('click', () => Router.go('games'));
    $('[data-about]', el).addEventListener('click', () => Router.go('about'));
    el.addEventListener('click', e => {
      const card = e.target.closest('.card');
      if (!card) return;
      const letter = card.dataset.letter;
      if (!Letters.isFree(letter)) { Router.go('paywall', { reason: 'letter' }); return; }   // демо: буква закрыта
      if (CONFIG.LOCK_LETTERS && card.classList.contains('is-closed')) {
        alert('Буква закрыта. Сначала нужно изучить предыдущие буквы.');
        return;
      }
      Router.go('letter', { letter });
    });
  });

  /* ---------- О методике ---------- */
  Router.register('about', (el, _, scope) => {
    el.classList.add('about');
    const photos = Array.from({ length: CONFIG.ABOUT_PHOTOS }, (_, i) => 'aboutUs' + (i + 1));
    el.innerHTML = `
      <div class="about__scroll">
        <img class="about__photo" alt="" draggable="false">
        <div class="about__gallery">${photos.map(n => `<button class="gal" data-img="${n}"><img alt="" draggable="false" loading="lazy"></button>`).join('')}</div>
        <div class="about__text">
          <p>Здравствуйте!</p>
          <p>Я — Наталья Уварова, дефектолог и логопед с более чем 30 лет опыта работы с детьми с нарушениями речи. Приложение было разработано на основе моей авторской методики, которая показала свою эффективность на практике с сотнями детей.</p>
          <p>Мой подход основан на игровом обучении. Каждое занятие построено так, чтобы превратить процесс освоения новых звуков и слов в увлекательную игру. Это помогает ребёнку:</p>
          <ol>
            <li><b>Снизить напряжение:</b> Обучение проходит без стресса и принуждения.</li>
            <li><b>Повысить мотивацию:</b> Задания интересны, и ребёнок хочет возвращаться к ним снова и снова.</li>
            <li><b>Закрепить результат:</b> Игровая форма способствует лучшему усвоению и автоматизации звуков.</li>
          </ol>
          <p>Приложение структурировано по системе, которая пошагово ведет ребенка от простых звуков к сложным словам. Это делает процесс логичным и эффективным. Я верю, что правильная речь — это ключ к уверенности и успеху, и надеюсь, что это приложение поможет вашему ребёнку сделать первый и самый важный шаг в его развитии.</p>
        </div>
      </div>`;
    el.appendChild(backButton());
    setImg($('.about__photo', el), 'aboutUs');
    el.querySelectorAll('.gal').forEach(b => setImg($('img', b), b.dataset.img));

    // полноэкранный просмотр фото
    el.addEventListener('click', e => {
      const g = e.target.closest('.gal');
      if (!g) return;
      const v = document.createElement('div');
      v.className = 'viewer';
      v.innerHTML = '<img alt="" draggable="false"><button class="icon-btn viewer__close" aria-label="Закрыть">' + ICON.close + '</button>';
      setImg($('img', v), g.dataset.img);
      v.addEventListener('click', () => v.remove());
      el.appendChild(v);
    });
  });

  /* ---------- Старт ---------- */
  Router.start('alphabet');

  // Из браузера (не с иконки) — показываем инструкцию при каждом запуске. ?noinstall в адресе — отключить на время разработки.
  if (!/[?&]noinstall\b/.test(location.search)) Install.open();

})();
