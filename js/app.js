'use strict';
/* =====================================================================
   app.js — главный экран-алфавит (MainScreenVC), «О методике» (AboutUsVC), запуск
   ===================================================================== */

(() => {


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
        <button class="btn-games" data-games>${ICON.game}<span>Мини-игры</span></button>
      </header>
      <div class="alpha__scroll">
        ${sectionHTML('Гласные', 'sec--v', ICON.heart, Letters.vowels, 0, true, passed)}
        ${sectionHTML('Согласные', 'sec--c', ICON.bolt, Letters.consonants, Letters.vowels.length, false, passed)}
      </div>
      <footer class="alpha__foot"><button class="about-link" data-about>О методике</button></footer>`;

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

})();