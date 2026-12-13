'use strict';
/* =====================================================================
   app.js — главный экран-алфавит (MainScreenVC), «О методике» (AboutUsVC), запуск
   ===================================================================== */

(() => {
  const INSTALL_WARN = 'Надёжнее всего добавлять на экран «Домой» через браузер Safari или Chrome. Если вы открыли ссылку внутри мессенджера или соцсети, нажмите «⋯» или «⋮» → «Открыть в браузере» (Safari / Chrome). Потом добавьте на главный экран по инструкции ниже:';

  const COPY_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  const CHECK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  // Обновляем <link rel="stylesheet"> без ручной правки index.html, чтобы свежее оформление подтянулось
  document.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
    try {
      const url = new URL(link.href, location.href);
      url.searchParams.set('v', '11');
      link.href = url.toString();
    } catch (e) {}
  });

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
    return ok;
  }

  function bindCopyButtons(root, timers, isClosed) {
    root.addEventListener('click', e => {
      const copyBtn = e.target.closest('[data-copy]');
      if (!copyBtn) return;
      e.preventDefault();
      e.stopPropagation();
      const val = copyBtn.dataset.copy;
      const isIconBtn = copyBtn.dataset.copyMode === 'icon';
      const prevText = copyBtn.dataset.origText || copyBtn.innerHTML;
      copyBtn.dataset.origText = prevText;
      copyText(val).then(ok => {
        if (!ok || (isClosed && isClosed())) return;
        if (isIconBtn) {
          copyBtn.innerHTML = CHECK_ICON;
        } else {
          copyBtn.textContent = 'Скопировано';
        }
        copyBtn.classList.add('is-copied');
        const id = setTimeout(() => {
          timers.delete(id);
          copyBtn.innerHTML = prevText;
          copyBtn.classList.remove('is-copied');
        }, 1500);
        timers.add(id);
      });
    });
  }

  /* ---------- Окно «Добавь на главный экран» (показывается при КАЖДОМ запуске из браузера) ---------- */
  const Install = (() => {
    const ua = navigator.userAgent || '';
    const isAndroid = /Android/i.test(ua);
    let deferred = null, node = null, timers = new Set();

    const isStandalone = () =>
      ['standalone', 'fullscreen', 'minimal-ui'].some(m => window.matchMedia(`(display-mode: ${m})`).matches) ||
      navigator.standalone === true;

    // Android/Chrome сам предлагает установку — ловим событие, чтобы дать кнопку «Установить сейчас»
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; syncGo(); });
    addEventListener('appinstalled', () => close());

    const SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0 1-1h-1"/></svg>';

    function syncGo() {
      if (!node) return;
      $('.install__go', node).hidden = !deferred;
    }

    function open() {
      if (node || isStandalone()) return;
      const appUrl = location.href;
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
          <div class="install__save">
            <p class="install__save-title">Чтобы не потерять доступ к оплаченному приложению</p>
            <p class="install__save-text">Добавьте веб-приложение на главный экран или скопируйте ссылку и сохраните в заметки, чтобы всегда легко вернуться к занятиям.</p>
            <div class="install__link-box">
              <div class="install__link-url">${appUrl}</div>
              <button type="button" class="install__copy-btn" data-copy="${appUrl}">Скопировать ссылку</button>
            </div>
          </div>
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

      bindCopyButtons(node, timers, () => !node);

      const tabs = node.querySelectorAll('.install__tab');
      const pick = which => {
        tabs.forEach(t => t.classList.toggle('is-on', t.dataset.tab === which));
        node.querySelectorAll('.install__steps').forEach(o => { o.hidden = o.dataset.steps !== which; });
      };
      tabs.forEach(t => t.addEventListener('click', () => pick(t.dataset.tab)));
      pick(isAndroid ? 'android' : 'ios');

      $('.install__later', node).addEventListener('click', close);$('.install__go', node).addEventListener('click', async () => {
        if (!deferred) return;
        deferred.prompt();
        try { await deferred.userChoice; } catch (e) {}
        deferred = null;
        close();
      });
      document.body.appendChild(node);
      syncGo();
    }

    function close() {
      timers.forEach(id => clearTimeout(id));
      timers.clear();
      if (node) { node.remove(); node = null; }
    }

    return { open, close, isStandalone };
  })();

  /* ---------- Главный экран ---------- */
  const V_GRAD = ['255,102,153|255,153,204', '230,77,230|255,128,255', '255,128,77|255,179,128', '255,77,128|255,128,179'];
  const C_GRAD = ['77,179,255|128,204,255', '102,204,102|153,230,153', '153,102,255|204,153,255', '51,204,204|102,230,230'];
  const STARS = [[.10, .15, 20], [.85, .12, 16], [.92, .25, 12], [.05, .35, 14], [.88, .45, 18], [.12, .60, 16]];

  function cardHTML(letter, levelIndex, isVowel, isOpen) {
    const [c1, c2] = pick(isVowel ? V_GRAD : C_GRAD).split('|');
    const a = isOpen ? 1 : 0.2;
    return `<button class="card${isOpen ? '' : ' is-closed'}" data-letter="${letter}"
        style="--g1:rgba(${c1},${a});--g2:rgba(${c2},${a});--d:${rand(0, 0.3).toFixed(2)}s">
        ${letter}${isVowel ? '<i class="card__sparkle">✦</i>' : ''}</button>`;
  }

  function sectionHTML(title, cls, icon, letters, offset, isVowel, passed) {
    return `
      <h2 class="sec ${cls}"><span class="sec__icon">${icon}</span>${title}<i class="sec__bar"></i></h2>
      <div class="grid">${letters.map((L, i) => cardHTML(L, offset + i, isVowel, passed.has(offset + i))).join('')}</div>`;
  }

  Router.register('alphabet', (el, _, scope) => {
    const passed = new Set(Progress.get());
    el.classList.add('alpha');
    el.innerHTML = `
      ${STARS.map(([x, y, s], i) => `<span class="deco-star" style="left:${x * 100}\%;top:${y * 100}%;font-size:${s}px;animation-delay:${(i * 0.35).toFixed(2)}s">★</span>`).join('')}
      <header class="alpha__bar">
        <button class="install-pill" data-install hidden>📲 На главный экран</button>
        <button class="btn-games" data-games>${ICON.game}<span>Мини-игры</span></button>
      </header>
      <div class="alpha__scroll">
        ${sectionHTML('Гласные', 'sec--v', ICON.heart, Letters.vowels, 0, true, passed)}
        ${sectionHTML('Согласные', 'sec--c', ICON.bolt, Letters.consonants, Letters.vowels.length, false, passed)}
      </div>
      <footer class="alpha__foot">
        <div class="alpha__foot-links">
          <button type="button" class="about-link" data-about>О методике</button>
          <button type="button" class="about-link" data-contact>Связаться со мной</button>
        </div>
      </footer>`;

    const pill = $('[data-install]', el);
    pill.hidden = Install.isStandalone();
    pill.addEventListener('click', () => Install.open());
    $('[data-games]', el).addEventListener('click', () => Router.go('games'));
    $('[data-about]', el).addEventListener('click', () => Router.go('about'));$('[data-contact]', el).addEventListener('click', e => {
      e.stopPropagation();
      openContactSheet(scope);
    });
    el.addEventListener('click', e => {
      const card = e.target.closest('.card');
      if (!card) return;
      const letter = card.dataset.letter;
      if (CONFIG.LOCK_LETTERS && card.classList.contains('is-closed')) {
        alert('Буква закрыта. Сначала нужно изучить предыдущие буквы.');
        return;
      }
      Router.go('letter', { letter });
    });
  });

  /* ---------- Окно «Связаться со мной» ---------- */
  function openContactSheet(scope) {
    if (document.querySelector('.contact-sheet')) return;

    const sheet = document.createElement('div');
    sheet.className = 'contact-sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'contact-title');
    sheet.innerHTML = `
      <div class="contact-sheet__card">
        <div class="contact-sheet__top">
          <h2 class="contact-sheet__title" id="contact-title">Связаться со мной</h2>
          <button type="button" class="icon-btn contact-sheet__close" aria-label="Закрыть">${ICON.close}</button>
        </div>
        <p class="contact-sheet__lead">Если у вас есть вопросы по занятиям или методике, напишите мне в удобном мессенджере или на почту — буду рада помочь.</p>
        <div class="contact-sheet__list">
          <div class="contact-row">
            <a class="contact-item" href="https://t.me/uvarovaDefect" target="_blank" rel="noopener noreferrer">
              <span class="contact-item__label">Telegram:</span>
              <span class="contact-item__value">@uvarovaDefect</span>
            </a>
            <button type="button" class="contact-copy" data-copy="@uvarovaDefect" data-copy-mode="icon" aria-label="Скопировать Telegram">${COPY_ICON}</button>
          </div>
          <div class="contact-row">
            <a class="contact-item" href="https://www.instagram.com/defektologuvarova/" target="_blank" rel="noopener noreferrer">
              <span class="contact-item__label">Instagram:</span>
              <span class="contact-item__value">@defektologuvarova</span>
            </a>
            <button type="button" class="contact-copy" data-copy="@defektologuvarova" data-copy-mode="icon" aria-label="Скопировать Instagram">${COPY_ICON}</button>
          </div>
          <div class="contact-row">
            <a class="contact-item" href="mailto:uvarovn771@gmail.com">
              <span class="contact-item__label">Почта:</span>
              <span class="contact-item__value">uvarovn771@gmail.com</span>
            </a>
            <button type="button" class="contact-copy" data-copy="uvarovn771@gmail.com" data-copy-mode="icon" aria-label="Скопировать почту">${COPY_ICON}</button>
          </div>
        </div>
      </div>`;

    const timers = new Set();
    let closed = false;

    const onKeyDown = e => {
      if (e.key === 'Escape') close();
    };

    const close = () => {
      if (closed) return;
      closed = true;
      timers.forEach(id => clearTimeout(id));
      timers.clear();
      document.removeEventListener('keydown', onKeyDown);
      sheet.remove();
    };

    document.addEventListener('keydown', onKeyDown);
    bindCopyButtons(sheet, timers, () => closed);

    sheet.addEventListener('click', e => {
      if (e.target === sheet || e.target.closest('.contact-sheet__close')) {
        close();
      }
    });

    if (scope && scope.onDispose) scope.onDispose(close);
    document.body.appendChild(sheet);
  }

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
