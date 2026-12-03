'use strict';
/* =====================================================================
   paywall.js — экран «Полная версия» (демо-версия приложения)
   Открывается: тап по закрытой букве, тап по мини-игре, конец демо-части (после «У»).
   Тексты и цена — здесь и в CONFIG.PAYWALL (core.js).
   ===================================================================== */

(() => {

  const TITLES = {
    game:     'Мини-игры — в полной версии',
    letter:   'Эта буква — в полной версии',
    finished: 'Вы прошли демо-часть! 🎉'
  };
  const DEFAULT_TITLE = 'Откройте полную версию';

  const LEAD = 'Вы можете пройти первые буквы курса — «А» и «У», чтобы ознакомиться с нашим приложением. ' +
               'Если хотите открыть полный доступ — получите полную версию.';

  const FEATURES = [
    ['🔤', '<b>Все 18 букв:</b> 5 гласных и 13 согласных. Шаг за шагом — от простых звуков к слогам и словам.'],
    ['🐵', '<b>Обезьянка-помощник</b> в каждом уроке: ребёнок смотрит, слушает и повторяет вместе с ней.'],
    ['🎮', '<b>4 мини-игры</b> для закрепления: покорми монстра, лопай пузыри, собери буквы в звёздном небе и прокатись на поезде.'],
    ['👩‍🏫', '<b>Авторская методика</b> логопеда-дефектолога с 30-летним опытом работы с детьми.'],
    ['😊', '<b>Всё в формате игры:</b> без стресса и принуждения — ребёнку хочется возвращаться к занятиям.']
  ];

  Router.register('paywall', (el, params) => {
    const P = CONFIG.PAYWALL;
    const reason = (params && params.reason) || '';
    el.classList.add('paywall');
    el.innerHTML = `
      <div class="paywall__scroll">
        <img class="paywall__icon" alt="" draggable="false">
        <h1 class="paywall__title">${TITLES[reason] || DEFAULT_TITLE}</h1>
        <p class="paywall__lead">${LEAD}</p>
        <div class="paywall__card">
          <h2>Что вы получите в полной версии</h2>
          <ul class="paywall__list">
            ${FEATURES.map(([ico, txt]) => `<li><i>${ico}</i><div>${txt}</div></li>`).join('')}
          </ul>
        </div>
      <div class="paywall__price">
          <small>Полная версия приложения</small>
          <strong>${P.price}</strong>
          <span>${P.priceEquivalents.join(' · ')}</span>
          <p class="paywall__note">
            Разовый платёж за пожизненный доступ.<br>
            Без скрытых списаний и автопродления.
          </p>
        </div>
      </div>
      <footer class="paywall__foot">
        <a class="paywall__cta" href="${P.checkoutUrl}" target="_blank" rel="noopener noreferrer">Продолжить · ${P.price}</a>
        <button class="paywall__skip" data-skip>Вернуться к демо</button>
      </footer>`;

    setImg($('.paywall__icon', el), 'Gemini_Generated_Image_x0p916x0p916x0p9-1024');
    el.appendChild(backButton());
    $('[data-skip]', el).addEventListener('click', () => Router.back());
  });

})();
