'use strict';
/* =====================================================================
   games.js — хаб мини-игр (AllMiniGamesVC) + 4 игры:
   монстр (FeedMonsterGameVC), пузыри (MiniGameVC), звёздное небо (NightSkyGameVC), поезд (SyllableTrainVC)
   + общий движок пузырей bubbleField(), его же использует урок (MiddleGameVC) в lesson.js
   ===================================================================== */

const Games = (() => {

  const allLetters = () => Letters.all;

  /* ---------- Общий движок пузырей ----------
     host     — элемент-сцена
     pickLetter() — какая буква на пузыре
     onTap(correct, letter) — коллбэк
     speed()  — множитель скорости (в MiniGameVC растёт каждые 25 сек) */
  function bubbleField(host, scope, { pickLetter, onTap, speed = () => 1 }) {
    const SIZE = 100;
    const bubbles = new Set();

    function spawn() {
      const correct = pick([false, true, false, true, false]);   // 40% с буквой, как в Swift
      const letter = pickLetter();
      const b = document.createElement('button');
      b.className = 'bubble';
      const img = document.createElement('img');
      img.alt = ''; img.draggable = false;
      setImg(img, 'bubble');
      b.appendChild(img);
      if (correct) {
        const s = document.createElement('span');
        s.className = 'bubble__letter';
        s.textContent = letter;
        b.appendChild(s);
      }
      const W = host.clientWidth, H = host.clientHeight;
      const o = {
        el: b,
        x: rand(20, Math.max(21, W - SIZE - 20)),
        y: H + 50,
        v: rand(1.0, 2.5) * 60 * speed()          // «пикселей за кадр @60Гц» -> px/сек
      };
      b.style.transform = `translate3d(${o.x}px,${o.y}px,0)`;
      b.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (!bubbles.has(o)) return;
        bubbles.delete(o);
        b.remove();
        onTap(correct, letter);
      });
      host.appendChild(b);
      bubbles.add(o);
    }

    spawn();
    scope.interval(spawn, 800);
    scope.frame(dt => {
      bubbles.forEach(o => {
        o.y -= o.v * dt;
        o.el.style.transform = `translate3d(${o.x}px,${o.y}px,0)`;
        if (o.y + SIZE < 0) { o.el.remove(); bubbles.delete(o); }
      });
    });
  }

  /* ---------- Хаб ---------- */
  const LIST = [
    { screen: 'game-monster', preview: 'monster_preview' },
    { screen: 'game-bubbles', preview: 'bubbles_preview' },
    { screen: 'game-sky',     preview: 'nightSky_preview' },
    { screen: 'game-train',   preview: 'train_preview' }
  ];

  Router.register('games', (el) => {
    el.classList.add('hub');
    el.innerHTML = `
      <header class="hub__head">
        <span data-slot></span>
        <h1>Мини-игры:</h1>
      </header>
      <div class="hub__line"></div>
      <div class="hub__grid"></div>`;
    const back = backButton('#fff');
    $('[data-slot]', el).replaceWith(back);
    const grid = $('.hub__grid', el);
    LIST.forEach(g => {
      const card = document.createElement('button');
      card.className = 'hub__card';
      const img = document.createElement('img');
      img.alt = ''; img.draggable = false;
      setImg(img, g.preview);
      card.appendChild(img);
      if (CONFIG.DEMO) {                                   // демо: вместо игры — пейвол
        card.insertAdjacentHTML('beforeend', '<i class="hub__lock" aria-hidden="true">🔒</i>');
        card.addEventListener('click', () => Router.go('paywall', { reason: 'game' }));
      } else {
        card.addEventListener('click', () => Router.go(g.screen));
      }
      grid.appendChild(card);
    });
  });

  /* ---------- Игра 1: покорми монстра ---------- */
  Router.register('game-monster', (el, _, scope) => {
    el.classList.add('monster');
    el.innerHTML = `
      <div class="monster__stage">
        <div class="monster__video"></div>
        <div class="monster__bubble"><span></span></div>
      </div>
      <div class="game-score">🏆 0</div>`;
    bgImage(el, 'grassBG');
    el.appendChild(backButton());

    const videoBox = $('.monster__video', el);
    const bubbleLetter = $('.monster__bubble span', el);
    const scoreEl = $('.game-score', el);
    const video = makeVideo(scope, { loop: true });
    videoBox.appendChild(video);
    loadVideo(video, 'monkeyVidShort');
    playVideo(video);
    Sound.play('rule_feedMonster');

    const pool = allLetters();
    let target = '', score = 0;
    const flying = new Set();     // буквы, которые летят сами (не перетаскиваются)

    function newRound() { target = pick(pool); bubbleLetter.textContent = target; }
    newRound();

    function spawn() {
      const SIZE = 90;
      const letter = Math.random() < 0.4 ? target : pick(pool);
      const b = document.createElement('button');
      b.className = 'fly-letter';
      b.textContent = letter;
      const W = el.clientWidth, H = el.clientHeight;
      const o = {
        el: b, letter,
        x: rand(50, Math.max(51, W - SIZE - 50)),
        y: H + 50,
        vx: rand(-0.5, 0.5) * 60,
        vy: rand(-2.5, -1.5) * 60
      };
      place(o);
      attachDrag(o);
      el.appendChild(b);
      flying.add(o);
    }
    const place = o => { o.el.style.transform = `translate3d(${o.x}px,${o.y}px,0)`; };

    function attachDrag(o) {
      let dx = 0, dy = 0, dragging = false;
      o.el.addEventListener('pointerdown', e => {
        e.preventDefault();
        o.el.setPointerCapture(e.pointerId);
        const r = el.getBoundingClientRect();
        dx = e.clientX - r.left - o.x;
        dy = e.clientY - r.top - o.y;
        dragging = true;
        flying.delete(o);
      });
      o.el.addEventListener('pointermove', e => {
        if (!dragging) return;
        const r = el.getBoundingClientRect();
        o.x = e.clientX - r.left - dx;
        o.y = e.clientY - r.top - dy;
        place(o);
      });
      const end = () => {
        if (!dragging) return;
        dragging = false;
        const er = el.getBoundingClientRect(), vr = videoBox.getBoundingClientRect();
        const cx = o.x + 45 + er.left, cy = o.y + 45 + er.top;          // центр буквы в координатах окна
        const hit = cx > vr.left - 40 && cx < vr.right + 40 && cy > vr.top - 40 && cy < vr.bottom + 40;
        hit ? eat(o, vr, er) : fadeOut(o);
      };
      o.el.addEventListener('pointerup', end);
      o.el.addEventListener('pointercancel', end);
    }

    function fadeOut(o) {
      o.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).onfinish = () => o.el.remove();
    }

    function eat(o, vr, er) {
      if (o.letter === target) {
        vibrate(20);
        Sound.play('audio' + target);
        score++;
        scoreEl.textContent = '🏆 ' + score;
        const tx = vr.left - er.left + vr.width / 2 - 45, ty = vr.top - er.top + vr.height / 2 - 45;
        o.el.animate(
          [{ transform: `translate3d(${o.x}px,${o.y}px,0)`, opacity: 1 }, { transform: `translate3d(${tx}px,${ty}px,0)`, opacity: 0 }],
          { duration: 200, fill: 'forwards' }
        ).onfinish = () => o.el.remove();
        scope.timeout(() => { Sound.play('nom_nom'); newRound(); }, 1500);
      } else {
        vibrate([40, 40, 40]);
        Sound.error();
        videoBox.animate(
          [{ transform: 'translateX(0)' }, { transform: 'translateX(-15px)' }, { transform: 'translateX(15px)' },
           { transform: 'translateX(-15px)' }, { transform: 'translateX(15px)' }, { transform: 'translateX(0)' }],
          { duration: 400 }
        );
        o.el.animate(
          [{ transform: `translate3d(${o.x}px,${o.y}px,0)`, opacity: 1 }, { transform: `translate3d(${o.x}px,${o.y - 200}px,0)`, opacity: 0 }],
          { duration: 300, fill: 'forwards' }
        ).onfinish = () => o.el.remove();
      }
    }

    spawn();
    scope.interval(spawn, 2000);
    scope.frame(dt => {
      flying.forEach(o => {
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        place(o);
        if (o.y + 90 < 0) { o.el.remove(); flying.delete(o); }
      });
    });
  });

  /* ---------- Игра 2: пузыри (свободная игра) ---------- */
  Router.register('game-bubbles', (el, _, scope) => {
    el.classList.add('bubbles-screen');
    bgImage(el, 'cloudsBG');
    el.insertAdjacentHTML('beforeend', '<div class="game-score game-score--right">Счет: 0</div>');
    el.appendChild(backButton());
    const scoreEl = $('.game-score', el);
    let score = 0, mult = 1;

    Sound.play('rule1');
    scope.interval(() => { mult += 0.2; }, 25000);      // каждые 25 сек быстрее (как в Swift)

    bubbleField(el, scope, {
      pickLetter: () => pick(allLetters()),
      speed: () => mult,
      onTap(correct, letter) {
        if (correct) { Sound.play('audio' + letter); score++; }
        else { Sound.error(); vibrate([40, 40, 40]); score--; }
        score = Math.max(0, score);
        scoreEl.textContent = 'Счет: ' + score;
      }
    });
  });

  /* ---------- Игра 3: звёздное небо ---------- */
  const STAR_PTS = (() => {
    const S = 95, c = S / 2, r = S / 2, rc = r * 0.4, a = Math.PI / 5, pts = [];
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : rc;
      pts.push((c + rad * Math.cos(i * a - Math.PI / 2)).toFixed(1) + ',' + (c + rad * Math.sin(i * a - Math.PI / 2)).toFixed(1));
    }
    return pts.join(' ');
  })();

  Router.register('game-sky', (el, _, scope) => {
    el.classList.add('sky');
    el.innerHTML = '<div class="sky__label"></div>';
    const label = $('.sky__label', el);
    el.appendChild(backButton('#5ac8fa'));
    Sound.play('rule_nightSky');

    const pool = allLetters();
    const STAR = 95;
    let target = '', items = [], paused = false, busy = false;

    function newRound() {
      busy = false;
      target = pick(pool);
      label.textContent = target;
      label.classList.remove('is-lit');
      spawn();
    }

    function spawn() {
      items.forEach(i => i.el.remove());
      items = [];
      const opts = [target];
      while (opts.length < 7) { const l = pick(pool); if (!opts.includes(l)) opts.push(l); }
      shuffle(opts);
      const W = el.clientWidth, H = el.clientHeight;
      opts.forEach(letter => {
        const b = document.createElement('button');
        b.className = 'star';
        b.innerHTML = `<span class="star__in" style="animation-delay:${rand(0, 1).toFixed(2)}s">
          <svg viewBox="0 0 ${STAR} ${STAR}"><polygon points="${STAR_PTS}"/></svg><b>${letter}</b></span>`;
        const it = {
          el: b, letter,
          x: rand(40, Math.max(41, W - STAR - 40)),
          y: rand(100, Math.max(101, H - 350)),
          vx: rand(-0.7, 0.7) * 60, vy: rand(-0.7, 0.7) * 60
        };
        b.style.transform = `translate3d(${it.x}px,${it.y}px,0)`;
        b.addEventListener('pointerdown', e => { e.preventDefault(); tapped(it); });
        el.appendChild(b);
        items.push(it);
      });
    }

    function tapped(it) {
      if (busy) return;
      if (it.letter !== target) {
        vibrate(20);
        Sound.error();
        $('.star__in', it.el).animate([{ scale: 1 }, { scale: 0.8 }, { scale: 1 }], { duration: 200 });
        return;
      }
      busy = true; paused = true;
      vibrate(30);
      const lr = label.getBoundingClientRect(), sr = it.el.getBoundingClientRect();
      const dx = (lr.left + lr.width / 2) - (sr.left + sr.width / 2);
      const dy = (lr.top + lr.height / 2) - (sr.top + sr.height / 2);
      it.el.animate(
        [{ transform: `translate3d(${it.x}px,${it.y}px,0) scale(1) rotate(0deg)`, opacity: 1 },
         { transform: `translate3d(${it.x + dx}px,${it.y + dy}px,0) scale(3.5) rotate(180deg)`, opacity: 0 }],
        { duration: 900, easing: 'ease-in', fill: 'forwards' }
      );
      label.classList.add('is-lit');
      scope.timeout(() => {
        Sound.play('audio' + target);
        scope.timeout(() => { paused = false; newRound(); }, 1300);
      }, 900);
    }

    newRound();
    scope.frame(dt => {
      if (paused) return;
      const W = el.clientWidth, H = el.clientHeight;
      const yMax = Math.max(H - 300, 260);
      items.forEach(it => {
        const cx = it.x + STAR / 2 + it.vx * dt, cy = it.y + STAR / 2 + it.vy * dt;
        if (cx < 30 || cx > W - 30) it.vx *= -1;
        if (cy < 100 || cy > yMax) it.vy *= -1;
        it.x += it.vx * dt; it.y += it.vy * dt;
        it.el.style.transform = `translate3d(${it.x}px,${it.y}px,0)`;
      });
    });
  });

  /* ---------- Игра 4: поезд ---------- */
  function wagonSVG(loco, shape) {
    const fill = loco ? '#ff3b30' : '#aeaeb2';
    let s = `<svg viewBox="0 0 100 100" width="100" height="100"><g fill="${fill}" stroke="#fff" stroke-width="3" stroke-linejoin="round">
      <rect x="5" y="20" width="90" height="60" rx="10"/><circle cx="26" cy="86" r="11"/><circle cx="74" cy="86" r="11"/>`;
    if (loco) s += '<path d="M70 20V0h15v20"/><rect x="10" y="5" width="35" height="30" rx="4"/>';
    s += '</g>';
    if (!loco && shape === 0) s += '<ellipse cx="50" cy="51" rx="18" ry="16" fill="rgba(255,255,255,.7)"/>';
    if (!loco && shape === 1) s += '<polygon points="50,35 30,67 70,67" fill="rgba(255,255,255,.7)"/>';
    if (!loco && shape === 2) s += '<rect x="32" y="35" width="36" height="32" fill="rgba(255,255,255,.7)"/>';
    return s + '</svg>';
  }

  Router.register('game-train', (el, _, scope) => {
    el.classList.add('train');
    el.innerHTML = '<div class="rails"></div>';
    el.appendChild(backButton('#5ac8fa'));
    Sound.play('rule_train');

    const pool = allLetters();
    const SPEED = 3 * 60;           // px/сек
    const wagons = [];
    let first = true;

    function spawn() {
      const W = el.clientWidth;
      const w = { x: wagons.length ? wagons[wagons.length - 1].x + 100 + 15 : W, loco: false, letter: null };
      const node = document.createElement('div');
      node.className = 'wagon';
      let shape = 0;
      if (first) { w.loco = true; first = false; }
      else if (Math.random() < 0.3) w.letter = pick(pool);
      else shape = Math.floor(rand(0, 3));
      node.innerHTML = `<div class="wagon__in">${wagonSVG(w.loco, shape)}${w.letter ? `<span class="wagon__letter">${w.letter}</span>` : ''}</div>`;
      w.el = node;
      if (!w.loco) node.addEventListener('pointerdown', e => { e.preventDefault(); tapped(w); });
      el.appendChild(node);
      wagons.push(w);
    }

    function tapped(w) {
      if (w.done) return;
      const inner = $('.wagon__in', w.el);
      if (w.letter) {
        w.done = true;
        vibrate(30);
        Sound.play('audio' + w.letter);
        inner.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.4)', opacity: 0 }], { duration: 300, fill: 'forwards' });
        w.el.style.pointerEvents = 'none';
      } else {
        vibrate(20);
        inner.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-10px)' }, { transform: 'translateX(10px)' },
                       { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(0)' }], { duration: 300 });
      }
    }

    scope.frame(dt => {
      const W = el.clientWidth;
      const last = wagons[wagons.length - 1];
      if (!last || last.x + 100 < W + 200) spawn();
      for (let i = wagons.length - 1; i >= 0; i--) {
        const w = wagons[i];
        w.x -= SPEED * dt;
        w.el.style.transform = `translate3d(${w.x}px,-50px,0)`;
        if (w.x + 100 < -100) { w.el.remove(); wagons.splice(i, 1); }
      }
    });
  });

  return { bubbleField };
})();
