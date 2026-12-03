'use strict';
/* =====================================================================
   core.js — конфиг, звук, прогресс, роутер, общие хелперы
   ===================================================================== */

/* ---------- 1. КОНФИГ (правь здесь) ---------- */
const CONFIG = {
  // Точно как в MainHelper.shared (Swift). Порядок важен: от него зависят индексы прогресса
  // и то, какая буква идёт «следующей» после урока.
  VOWELS:     ['А', 'У', 'И', 'О', 'Э'],
  CONSONANTS: ['Х', 'П', 'Б', 'М', 'Н', 'Т', 'Д', 'В', 'Ф', 'К', 'Г', 'С', 'З'],

  // Расширения картинок, которые пробуем по очереди (кладёшь png/jpg/webp — найдётся само)
  IMG_EXTS: ['png', 'jpg', 'webp', 'jpeg'],

  // В Swift проверка «буква закрыта» закомментирована (test111) — оставляем выключенной
  LOCK_LETTERS: false,

  ABOUT_PHOTOS: 14,

  // ---------- ДЕМО-ВЕРСИЯ ----------
  // DEMO: true  — доступны только FREE_LETTERS, мини-игры ведут на пейвол.
  // DEMO: false — приложение работает как полная версия.
  DEMO: true,
  FREE_LETTERS: ['А', 'У'],
  PAYWALL: {
    price: '4.99 BYN',
    priceEquivalents: ['~ 135 RUB', '~ 1.65 USD'],
    checkoutUrl: 'https://checkout.paypro.by/v2/confirm_order/prd_ec5e8863e52ec880/227'
  }
};

/* ---------- 2. Мелкие хелперы ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const rand = (a, b) => Math.random() * (b - a) + a;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
const vibrate = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

/* ---------- 3. Ассеты ----------
   Кириллица в именах: на macOS файлы могут лежать в Unicode NFD (Й, Ё «разобраны»),
   поэтому на каждый файл пробуем сначала NFC, потом NFD. */
const A = {
  audio: n => `assets/audio/${n}.m4a`,
  video: n => `assets/video/${n}.mp4`,
  img: (n, ext) => `assets/images/${n}.${ext}`
};
const nameVariants = n => [...new Set([n.normalize('NFC'), n.normalize('NFD')])];

function setImg(img, name, onFail) {
  const urls = [];
  nameVariants(name).forEach(n => CONFIG.IMG_EXTS.forEach(e => urls.push(A.img(n, e))));
  const next = () => {
    const u = urls.shift();
    if (!u) { img.onerror = null; console.warn('Картинка не найдена:', name); if (onFail) onFail(); return; }
    img.src = u;
  };
  img.onerror = next;
  next();
  return img;
}

function bgImage(host, name) {
  const img = document.createElement('img');
  img.className = 'bg-img';
  img.alt = '';
  img.draggable = false;
  setImg(img, name);
  host.prepend(img);
  return img;
}

/* ---------- 4. Иконки (вместо SF Symbols) ---------- */
const ICON = {
  back: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="currentColor"/><path d="M18.5 9 11.5 16l7 7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="currentColor"/><path d="M11 11l10 10M21 11 11 21" stroke="#000" stroke-width="3" stroke-linecap="round"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 12.5 12 4l9 8.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  game: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M7 6.5h10a5 5 0 0 1 4.9 6l-.8 4a2.5 2.5 0 0 1-4.4 1L15 15.5H9l-1.7 2a2.5 2.5 0 0 1-4.4-1l-.8-4A5 5 0 0 1 7 6.5z"/><path fill="#fff" d="M8 9.5V11H6.5v1.5H8V14h1.5v-1.5H11V11H9.5V9.5z"/><circle cx="15.5" cy="11" r="1" fill="#fff"/><circle cx="18" cy="13" r="1" fill="#fff"/></svg>',
  vol1: '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z" fill="#fff"/><path d="M15.5 9a4 4 0 0 1 0 6" stroke="#fff" fill="none" stroke-width="2" stroke-linecap="round"/></svg>',
  vol2: '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z" fill="#fff"/><path d="M15.5 9a4 4 0 0 1 0 6M18.2 6.2a8 8 0 0 1 0 11.6" stroke="#fff" fill="none" stroke-width="2" stroke-linecap="round"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 21s-7.5-4.6-9.5-9.3C1 8.200 3.200 4.800 6.600 4.800c2 0 3.600 1.100 5.400 3.100 1.800-2 3.400-3.100 5.400-3.100 3.400 0 5.600 3.400 4.100 6.900C19.500 16.400 12 21 12 21z"/></svg>',
  bolt: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>'
};

/* ---------- 5. Звук ----------
   ОДИН <audio> на всё приложение (как один audioPlayer в Swift).
   Это важно для iOS Safari: элемент «разблокируется» первым тапом, дальше им можно играть из таймеров. */
const Sound = (() => {
  const el = new Audio();
  el.preload = 'auto';
  let ctx = null, unlocked = false;
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';

  function play(name, { loop = false } = {}) {
    const urls = nameVariants(name).map(A.audio);
    el.loop = loop;
    const tryNext = () => {
      const u = urls.shift();
      if (!u) { console.warn('Аудио не найдено:', name); return; }
      el.src = u;
      const p = el.play();
      if (p && p.catch) p.catch(() => {});
    };
    el.onerror = () => { if (urls.length) tryNext(); else console.warn('Аудио не найдено:', name); };
    tryNext();
  }

  function stop() {
    el.onerror = null;
    el.loop = false;
    el.pause();
  }

  // Короткий «ошибочный» бип (замена AudioServicesPlaySystemSound(1102))
  function error() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = ctx || new AC();
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(240, t);
      o.frequency.exponentialRampToValueAtTime(110, t + 0.2);
      g.gain.setValueAtTime(0.10, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.24);
    } catch (e) {}
  }

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    try { el.src = SILENT; const p = el.play(); p && p.catch(() => {}); } catch (e) {}
    try { const AC = window.AudioContext || window.webkitAudioContext; ctx = ctx || new AC(); ctx.resume(); } catch (e) {}
  }
  ['pointerdown', 'touchstart', 'keydown'].forEach(ev => addEventListener(ev, unlock, { passive: true }));

  return { play, stop, error };
})();

/* ---------- 6. Прогресс (localStorage) ---------- */
const Letters = {
  vowels: CONFIG.VOWELS,
  consonants: CONFIG.CONSONANTS,
  all: CONFIG.VOWELS.concat(CONFIG.CONSONANTS),
  isVowel(l) { return CONFIG.VOWELS.includes(l); },
  isFree(l) { return !CONFIG.DEMO || CONFIG.FREE_LETTERS.includes(l); },   // доступна ли буква в демо
  level(l) { return this.all.indexOf(l); },
  next(l) {                       // как setNextLetter() в LetterVC
    const i = this.all.indexOf(l);
    return i < 0 ? this.all[0] : this.all[(i + 1) % this.all.length];
  }
};

const Progress = {
  KEY: 'speech_progress_v1',
  get() {
    try { const a = JSON.parse(localStorage.getItem(this.KEY)); if (Array.isArray(a)) return a; } catch (e) {}
    return [0];
  },
  add(level) {
    const a = this.get();
    if (!a.includes(level)) a.push(level);
    try { localStorage.setItem(this.KEY, JSON.stringify(a)); } catch (e) {}
  },
  reset() { try { localStorage.removeItem(this.KEY); } catch (e) {} }
};

/* ---------- 7. Scope: таймеры/кадры/события экрана, всё чистится при уходе ---------- */
function makeScope() {
  let alive = true;
  const cleanups = [];
  return {
    get alive() { return alive; },
    timeout(fn, ms) {
      const id = setTimeout(() => { if (alive) fn(); }, ms);
      cleanups.push(() => clearTimeout(id));
      return id;
    },
    clear(id) { clearTimeout(id); clearInterval(id); },
    interval(fn, ms) {
      const id = setInterval(() => { if (alive && !document.hidden) fn(); }, ms);
      cleanups.push(() => clearInterval(id));
      return id;
    },
    // покадровый цикл, fn(dt) — dt в секундах (аналог CADisplayLink, но независим от Гц экрана)
    frame(fn) {
      let last = performance.now(), id = 0;
      const loop = t => {
        if (!alive) return;
        const dt = Math.min((t - last) / 1000, 0.05);
        last = t;
        fn(dt);
        id = requestAnimationFrame(loop);
      };
      id = requestAnimationFrame(loop);
      cleanups.push(() => cancelAnimationFrame(id));
    },
    on(target, ev, fn, opts) {
      target.addEventListener(ev, fn, opts);
      cleanups.push(() => target.removeEventListener(ev, fn, opts));
    },
    onDispose(fn) { cleanups.push(fn); },
    dispose() {
      alive = false;
      cleanups.forEach(f => { try { f(); } catch (e) {} });
      cleanups.length = 0;
    }
  };
}

/* ---------- 8. Роутер ----------
   Экран = функция (el, params, scope). При входе экран строится заново.
   history API: кнопка «Назад» в браузере/телефоне ведёт по нашему стеку. */
const Router = (() => {
  const defs = {};
  let stack = [], scope = null, root = null;

  function mount(entry) {
    root = root || document.getElementById('app');
    if (scope) scope.dispose();
    Sound.stop();
    root.innerHTML = '';
    const el = document.createElement('section');
    el.className = 'screen screen--' + entry.name;
    root.appendChild(el);
    scope = makeScope();
    defs[entry.name](el, entry.params || {}, scope);
  }

  function onPop(e) {
    const i = e.state && e.state.i;
    if (typeof i !== 'number' || i >= stack.length) {   // перезагрузка/«вперёд» — на главную
      stack = [{ name: 'alphabet', params: {} }];
      history.replaceState({ i: 0 }, '');
      mount(stack[0]);
      return;
    }
    stack.length = i + 1;
    mount(stack[i]);
  }

  return {
    register(name, fn) { defs[name] = fn; },
    start(first) {
      stack = [{ name: first, params: {} }];
      history.replaceState({ i: 0 }, '');
      addEventListener('popstate', onPop);
      mount(stack[0]);
    },
    // replace:true — переход «внутри сценария» (буква → пузыри → слоги), не копит историю
    go(name, params = {}, { replace = false } = {}) {
      const entry = { name, params };
      if (replace) { stack[stack.length - 1] = entry; history.replaceState({ i: stack.length - 1 }, ''); }
      else { stack.push(entry); history.pushState({ i: stack.length - 1 }, ''); }
      mount(entry);
    },
    back() {
      if (stack.length > 1) history.back();
      else this.go('alphabet', {}, { replace: true });
    },
    home() {
      if (stack.length > 1) history.go(-(stack.length - 1));
      else this.go('alphabet', {}, { replace: true });
    }
  };
})();

/* ---------- 9. Видео ---------- */
function makeVideo(scope, { loop = false } = {}) {
  const v = document.createElement('video');
  v.muted = true;
  v.loop = loop;
  v.playsInline = true;
  v.setAttribute('playsinline', '');
  v.setAttribute('webkit-playsinline', '');
  v.preload = 'auto';
  v.disablePictureInPicture = true;
  scope.onDispose(() => { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} });
  return v;
}
// '#t=0.001' — чтобы iOS показал первый кадр на паузе
function loadVideo(v, name) { v.src = A.video(name) + '#t=0.001'; v.load(); }
const playVideo = v => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
function rewindVideo(v) { try { v.pause(); v.currentTime = 0; } catch (e) {} }

/* ---------- 10. Рука-подсказка ---------- */
function createHand(host, scope) {
  const h = document.createElement('div');
  h.className = 'hand';
  h.hidden = true;
  const img = document.createElement('img');
  img.alt = '';
  img.draggable = false;
  setImg(img, 'hand');
  h.appendChild(img);
  host.appendChild(h);

  const SIZE = 90;
  let hideTimer = 0;
  return {
    // показать руку над кнопкой target (slide — плавно переехать с прошлого места)
    show(target, { slide = false } = {}) {
      const hr = host.getBoundingClientRect(), tr = target.getBoundingClientRect();
      const x = tr.left - hr.left + tr.width / 2 - SIZE / 2;
      const y = tr.top - hr.top - 15 - SIZE;
      scope.clear(hideTimer);
      const wasHidden = h.hidden;
      h.style.transition = (slide && !wasHidden) ? 'transform .8s cubic-bezier(.3,1.25,.5,1)' : 'none';
      h.style.transform = `translate(${x}px, ${y}px)`;
      h.hidden = false;
      h.style.opacity = '1';
      img.classList.remove('hand-anim');
      void img.offsetWidth;
      img.classList.add('hand-anim');
    },
    calm() { img.classList.remove('hand-anim'); },
    hide() { h.style.transition = 'opacity .4s'; h.style.opacity = '0'; hideTimer = scope.timeout(() => { h.hidden = true; }, 400); }
  };
}

/* ---------- 11. Эффект нажатия/ripple для кнопок .sound-btn ---------- */
document.addEventListener('pointerdown', e => {
  const b = e.target.closest && e.target.closest('.sound-btn');
  if (!b || b.disabled) return;
  vibrate(10);
  const r = b.getBoundingClientRect();
  const s = document.createElement('span');
  s.className = 'ripple';
  s.style.left = (e.clientX - r.left) + 'px';
  s.style.top = (e.clientY - r.top) + 'px';
  b.appendChild(s);
  setTimeout(() => s.remove(), 650);
});

/* Общая кнопка «назад» для игровых экранов */
function backButton(color) {
  const b = document.createElement('button');
  b.className = 'icon-btn game-back';
  b.style.color = color || 'var(--teal)';
  b.setAttribute('aria-label', 'Назад');
  b.innerHTML = ICON.back;
  b.addEventListener('click', () => Router.back());
  return b;
}
