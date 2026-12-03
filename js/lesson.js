'use strict';
/* =====================================================================
   lesson.js — сценарий урока:
   letter (LetterVC + FlowView) -> bubbles (MiddleGameVC) -> words (WordsVC) -> следующая буква
   ===================================================================== */

(() => {

  /* Тайминги из Swift (мс). Если аудио грузится медленно — увеличь. */
  const T = {
    letterToHand2: 2000,    // после 1-й кнопки рука едет ко 2-й
    letterEnable2: 2500,    // и 2-я кнопка включается
    afterSecond: 2000,      // после 2-й кнопки: поток / мини-игра
    flowReleaseReset: 2000, // отпустили палец — через 2 сек видео в начало
    wordsHand3: 1000, wordsEnable3: 1500, wordsWord3: 1500, wordsNext: 3000, wordsFinish: 3000
  };
  const FLOW_DONE = 0.8;    // порог завершения потока

  const l = s => s.toLowerCase();
  function shortVideo(L) {
    if (l(L) === 'а' || l(L) === 'э') return 'monkeyVidShort';
    if (l(L) === 'и') return 'monkeyVidShort_i';
    if (l(L) === 'у' || l(L) === 'о') return 'monkeyVidShortY';
    return 'monkeyVidShortSoglasnye';
  }
  function longVideo(L) {            // у согласных длинного нет
    if (l(L) === 'у' || l(L) === 'о') return 'monkeyVidLongY';
    if (l(L) === 'и') return 'monkeyVidLong_i';
    return 'monkeyVidLong';
  }

  const topButtons = () => `
    <button class="icon-btn top-right" data-home aria-label="На главную">${ICON.home}</button>
    <button class="icon-btn top-right second" data-games aria-label="Мини-игры">${ICON.game}</button>`;

  function wireTopButtons(el) {
    $('[data-home]', el).addEventListener('click', () => Router.home());
    $('[data-games]', el).addEventListener('click', () => Router.go('games'));
  }

  /* ---------- Волна-поток (FlowView) ---------- */
  function createFlow(host, scope, cb) {
    const W = host.clientWidth, H = 60, pad = 25;
    let d = `M${pad},${H / 2}`;
    for (let x = pad; x <= W - pad; x += 2) {
      const t = (x - pad) / (W - 2 * pad);
      d += ` L${x},${(H / 2 + Math.sin(t * 4 * Math.PI * 2) * 10).toFixed(1)}`;   // 4 волны, амплитуда 10
    }
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
      <path class="flow__bg" d="${d}"/><path class="flow__fg" d="${d}" pathLength="1"/></svg>`;
    const fg = $('.flow__fg', host);
    let cur = 0, down = false;

    const setP = (p, animate) => {
      fg.style.transition = animate ? 'stroke-dashoffset .3s' : 'none';
      fg.style.strokeDashoffset = String(1 - p);
      fg.style.strokeOpacity = p > 0 ? '1' : '0';
    };
    setP(0);
    const prog = e => { const r = host.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1); };

    host.addEventListener('pointerdown', e => {
      host.setPointerCapture(e.pointerId);
      down = true;
      cur = prog(e);
      cb.onStart();
    });
    host.addEventListener('pointermove', e => {
      if (!down) return;
      cur = prog(e);
      setP(cur, false);
      if (cur >= FLOW_DONE) cb.onComplete();
    });
    const end = () => {
      if (!down) return;
      down = false;
      cb.onEnd();
      if (cur < FLOW_DONE) { setP(0, true); cur = 0; }
    };
    host.addEventListener('pointerup', end);
    host.addEventListener('pointercancel', end);
  }

  /* ============================ ЭКРАН БУКВЫ ============================ */
  Router.register('letter', (el, { letter: L }, scope) => {
    el.classList.add('lesson');
    el.innerHTML = `
      ${topButtons()}
      <div class="video-box"></div>
      <div class="big-letter">${L}</div>
      <div class="lesson-stage">
        <div class="lesson-row">
          <button class="sound-btn sound-btn--blue" data-b1 aria-label="Звук 1">${ICON.vol1}</button>
          <button class="sound-btn sound-btn--purple" data-b2 aria-label="Звук 2" disabled>${ICON.vol2}</button>
        </div>
        <div class="flow" hidden></div>
      </div>`;
    wireTopButtons(el);

    const b1 = $('[data-b1]', el), b2 = $('[data-b2]', el);
    const row = $('.lesson-row', el), flowHost = $('.flow', el);
    const video = makeVideo(scope);
    $('.video-box', el).appendChild(video);
    loadVideo(video, shortVideo(L));
    const hand = createHand(el, scope);

    let firstTapped = false, completed = false, needRevert = true, endTimer = 0;

    video.addEventListener('ended', () => { if (needRevert) rewindVideo(video); });

    Sound.play('rule3');                                   // «rule3» при входе в экран
    scope.timeout(() => hand.show(b1), 80);

    const toBubbles = () => { Sound.stop(); Router.go('bubbles', { letter: L }, { replace: true }); };

    b1.addEventListener('click', () => {
      b1.disabled = true;
      playVideo(video);
      Sound.play('audio' + L);
      scope.timeout(() => hand.show(b2, { slide: true }), T.letterToHand2);
      scope.timeout(() => { firstTapped = true; b2.disabled = false; }, T.letterEnable2);
    });

    b2.addEventListener('click', () => {
      if (!firstTapped) return;
      b2.disabled = true;
      playVideo(video);
      Sound.play('audio' + L);
      if (Letters.consonants.includes(L)) {                // согласные — сразу в игру с пузырями
        if (completed) return;
        completed = true;
        scope.timeout(toBubbles, T.afterSecond);
      } else {                                             // гласные — ведём по волне
        scope.timeout(() => { Sound.play('rule4'); showFlow(); }, T.afterSecond);
      }
    });

    function showFlow() {
      hand.hide();
      row.classList.add('is-hidden');
      flowHost.hidden = false;
      createFlow(flowHost, scope, {
        onStart() {
          scope.clear(endTimer);
          Sound.play('audioLONG' + L, { loop: true });
          needRevert = false;
          loadVideo(video, longVideo(L));
          playVideo(video);
        },
        onEnd() {
          scope.clear(endTimer);
          endTimer = scope.timeout(() => { rewindVideo(video); Sound.stop(); }, T.flowReleaseReset);
        },
        onComplete() {
          if (completed) return;
          completed = true;
          scope.timeout(toBubbles, T.afterSecond);
        }
      });
    }
  });

  /* ======================= ИГРА С ПУЗЫРЯМИ (MiddleGameVC) ======================= */
  Router.register('bubbles', (el, { letter: L }, scope) => {
    el.classList.add('bubbles-screen');
    bgImage(el, 'cloudsBG');
    el.appendChild(backButton());
    Sound.play('rule1');

    let score = 0, done = false;
    Games.bubbleField(el, scope, {
      pickLetter: () => L,
      onTap(correct, letter) {
        if (done) return;
        if (correct) { Sound.play('audio' + letter); score++; }
        else { Sound.error(); vibrate([40, 40, 40]); score--; }
        score = Math.max(0, score);
        if (score >= 5) {
          done = true;
          Router.go('words', { letter: L }, { replace: true });
          Sound.play('rule2');
        }
      }
    });
  });

  /* ==================== СЛОГИ -> СЛОВО 1 -> СЛОВО 2 (WordsVC) ==================== */
  Router.register('words', (el, { letter: L }, scope) => {
    el.classList.add('lesson', 'lesson--words');
    el.innerHTML = `
      ${topButtons()}
      <div class="video-box video-box--framed"></div>
      <div class="word-box">
        <img class="word-img" alt="" draggable="false">
      </div>
      <div class="words-row">
        <button class="sound-btn sound-btn--red" data-b1 aria-label="Звук 1">${ICON.vol1}</button>
        <button class="sound-btn sound-btn--red" data-b3 aria-label="Звук 2" disabled>${ICON.vol2}</button>
      </div>`;
    wireTopButtons(el);

    const b1 = $('[data-b1]', el), b3 = $('[data-b3]', el);
    const img = $('.word-img', el);

    // Показать картинку; если файла нет — просто пусто (без значка «битой картинки»)
    function showPic(name) {
      img.hidden = false;
      img.removeAttribute('src');
      setImg(img, name, () => { img.hidden = true; });
    }
    const video = makeVideo(scope);
    $('.video-box', el).appendChild(video);
    loadVideo(video, 'monkeyVidShort');
    video.addEventListener('ended', () => rewindVideo(video));
    showPic('slogImage' + L);
    const hand = createHand(el, scope);
    scope.timeout(() => hand.show(b1), 80);

    let circle = false, rect = false, firstTapped = false;     // circle = слово 1, rect = слово 2

    function playTap(variant) {
      const name = circle
        ? (rect ? `audioWord2${L}${variant}` : `audioWord${L}${variant}`)
        : `audioSlog${L}`;
      Sound.play(name);
      if (variant === 2 && circle) {
        const second = rect;
        scope.timeout(() => Sound.play(second ? `audioWord2${L}3` : `audioWord${L}3`), T.wordsWord3);
      }
    }

    b1.addEventListener('click', () => {
      b1.disabled = true;
      playVideo(video);
      playTap(1);
      scope.timeout(() => hand.show(b3, { slide: true }), T.wordsHand3);
      scope.timeout(() => { firstTapped = true; b3.disabled = false; }, T.wordsEnable3);
    });

    b3.addEventListener('click', () => {
      b3.disabled = true;
      if (!firstTapped) { b1.disabled = false; return; }
      playVideo(video);
      playTap(2);
      hand.calm();
      scope.timeout(() => { hand.hide(); nextStage(); b1.disabled = false; }, T.wordsNext);
    });

    function nextStage() {
      if (rect) {                                           // всё пройдено
        Progress.add(Letters.level(L) + 1);
        b1.hidden = b3.hidden = true;
        const nextL = Letters.next(L);
        scope.timeout(() => {
          if (Letters.isFree(nextL)) Router.go('letter', { letter: nextL }, { replace: true });
          else Router.go('paywall', { reason: 'finished' }, { replace: true });   // демо закончилось
        }, T.wordsFinish);
        return;
      }
      if (circle) {                                         // слово 1 -> слово 2
        hand.show(b1, { slide: true });
        rect = true;
        showPic(`wordImage${L}2`);
        return;
      }
      showPic('wordImage' + L);                             // слоги -> слово 1: кнопки зеленеют и «квадратнеют»
      b1.classList.add('is-word');
      b3.classList.add('is-word');
      scope.timeout(() => {
        circle = true;
        firstTapped = false;
        hand.show(b1, { slide: true });
      }, 800);
    }
  });

})();
