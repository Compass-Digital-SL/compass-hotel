// STARWELL, a Compass Digital concept page. No build step: this file runs as is.
// The 3D lift lives in assets/js/lift.min.js (built from src/scene.js, see README).

// Compass Digital's real contact details. Change them here only.
const CONFIG = {
  whatsapp: '94763651998',
  phoneDisplay: '+94 76 365 1998',
  phoneHref: '+94763651998',
  email: 'info@compassdigital.space',
  address: 'Colombo, Sri Lanka',
  brand: 'STARWELL',
};

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- contacts ----------
function fillContacts() {
  $$('[data-contact]').forEach((el) => {
    const kind = el.dataset.contact;
    if (kind === 'whatsapp') { el.href = `https://wa.me/${CONFIG.whatsapp}`; el.textContent = `WhatsApp ${CONFIG.phoneDisplay}`; el.rel = 'noopener'; el.target = '_blank'; }
    if (kind === 'email') { el.href = `mailto:${CONFIG.email}`; el.textContent = CONFIG.email; }
    if (kind === 'phone') { el.href = `tel:${CONFIG.phoneHref}`; el.textContent = `Call ${CONFIG.phoneDisplay}`; }
    if (kind === 'address') { el.textContent = CONFIG.address; }
  });
}

// ---------- floors ----------
const story = $('.story');
const stopEls = $$('.stop[data-stop]');
const heroEl = $('#floor-hero');
const panel = $('.liftpanel');
const floorReadout = $('.liftpanel__floor');
const LEVELS = { g: 0, m: 1, '08': 8, '15': 15, r: 18, 'g-return': 0 };
const STOPS = stopEls.map((el) => {
  const slug = el.id.replace('floor-', '');
  return { id: el.id, level: LEVELS[slug], photo: $('.landing__photo', el).getAttribute('src') };
});
const floorLabel = (level) => {
  const n = Math.round(level);
  if (n <= 0) return 'G';
  if (n === 1) return 'M';
  if (n >= 18) return 'R';
  return String(n).padStart(2, '0');
};
const labelToTarget = { G: 'floor-g', M: 'floor-m', '08': 'floor-08', '15': 'floor-15', R: 'floor-r' };

let mode3d = null; // { lift, liftState } once the 3D is running
let lastLevel = 0;

function setPanel(label, dir) {
  if (floorReadout.textContent !== label) floorReadout.textContent = label;
  panel.dataset.dir = dir || '';
  const target = labelToTarget[label];
  $$('.lift-btn', panel).forEach((b) => {
    const on = b.dataset.target === target;
    b.classList.toggle('is-lit', on);
    if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  });
}

function setExtra(id) {
  floorReadout.textContent = { rooms: 'K', windows: 'V', key: 'B' }[id] || floorReadout.textContent;
  panel.dataset.dir = '';
  $$('.lift-btn', panel).forEach((b) => {
    const on = b.dataset.target === id;
    b.classList.toggle('is-lit', on);
    if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  });
}

function storyRange() {
  const top = story.getBoundingClientRect().top + window.scrollY;
  const span = Math.max(1, story.offsetHeight - window.innerHeight);
  return { top, span };
}

function storyProgress() {
  const { top, span } = storyRange();
  return clamp01((window.scrollY - top) / span);
}

function showStop(el) {
  [heroEl, ...stopEls].forEach((s) => s.classList.toggle('is-active', s === el));
}

function update3d() {
  const p = storyProgress();
  mode3d.lift.setProgress(p);
  const st = mode3d.liftState(p, STOPS);
  if (st.i === 0 && st.u < 0.26) showStop(heroEl);
  else if (st.doors >= 0.3) showStop(stopEls[st.i]);
  else showStop(null);
  const dir = st.moving ? (st.level > lastLevel + 1e-3 ? 'up' : st.level < lastLevel - 1e-3 ? 'down' : panel.dataset.dir) : '';
  lastLevel = st.level;
  if (story.getBoundingClientRect().bottom > window.innerHeight * 0.5) setPanel(floorLabel(st.level), dir);
  else trackSections();
}

function trackSections() {
  const mid = window.innerHeight * 0.5;
  for (const id of ['key', 'windows', 'rooms']) {
    const r = document.getElementById(id).getBoundingClientRect();
    if (r.top < mid && r.bottom > mid) { setExtra(id); return; }
  }
}

function goTo(target) {
  const behavior = reducedMotion ? 'auto' : 'smooth';
  const el = document.getElementById(target);
  if (!el) return;
  const idx = STOPS.findIndex((s) => s.id === target);
  if (mode3d && idx > -1) {
    let i = idx;
    if (target === 'floor-g') {
      // two stops on G: go to whichever is nearer to where the lift is now
      const now = mode3d.liftState(storyProgress(), STOPS).i;
      i = Math.abs(now - 0) <= Math.abs(now - (STOPS.length - 1)) ? 0 : STOPS.length - 1;
    }
    const { top, span } = storyRange();
    window.scrollTo({ top: top + ((i + 0.62) / STOPS.length) * span, behavior });
    return;
  }
  el.scrollIntoView({ behavior, block: 'start' });
}

function initPanel() {
  panel.addEventListener('click', (e) => {
    const btn = e.target.closest('.lift-btn');
    if (btn) goTo(btn.dataset.target);
  });
}

// fallback: the panel lights the floor that holds the middle of the screen
function trackFallback() {
  const mid = window.innerHeight * 0.45;
  const hit = [heroEl, ...stopEls].find((el) => { const r = el.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
  if (!hit) { trackSections(); return; }
  const slug = hit.id.replace('floor-', '');
  setPanel(hit === heroEl ? 'G' : floorLabel(LEVELS[slug]));
}

// fallback: lift doors open as each floor comes into view
function initFallback() {
  document.body.classList.remove('is-3d');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.querySelector('.landing')?.classList.add('is-open');
    });
  }, { rootMargin: '-20% 0px -30% 0px' });
  [heroEl, ...stopEls].forEach((el) => io.observe(el));
  trackFallback();
  if (reducedMotion) $$('.landing').forEach((l) => l.classList.add('is-open'));
}

// ---------- rooms ----------
function initRooms() {
  $$('[data-room]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const radio = $(`input[name="room"][value="${btn.dataset.room}"]`);
      if (radio) { radio.checked = true; radio.dispatchEvent(new Event('change', { bubbles: true })); }
      $$('.cubby').forEach((c) => c.classList.toggle('is-picked', c.contains(btn)));
      goTo('key');
    });
  });
}

// ---------- windows ----------
function initWindows() {
  const viewer = $('.viewer');
  const vImg = $('.viewer__img');
  let opener = null;
  $$('.window__btn').forEach((b) => {
    b.addEventListener('click', () => {
      opener = b;
      vImg.src = b.dataset.full;
      vImg.alt = b.dataset.alt;
      if (viewer.showModal) viewer.showModal(); else window.open(b.dataset.full, '_blank', 'noopener');
    });
  });
  $('.viewer__close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('close', () => opener?.focus());

  // on touch screens, windows light up as they reach the middle of the screen
  if (window.matchMedia('(hover: none)').matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => en.target.classList.toggle('is-lit', en.isIntersecting));
    }, { rootMargin: '-30% 0px -30% 0px' });
    $$('.window').forEach((w) => io.observe(w));
  }
}

function tiltFacade() {
  if (reducedMotion) return;
  const facade = $('.facade');
  const r = facade.getBoundingClientRect();
  const t = clamp01((window.innerHeight - r.top) / (window.innerHeight * 0.6));
  facade.style.setProperty('--tilt', `${(1 - t) * 26}deg`);
}

// ---------- key card form ----------
const fmtDate = (v) => {
  if (!v) return '';
  const [y, m, d] = v.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function initForm() {
  const form = $('.sleeve');
  const side = $('.cardside');
  const summary = $('.summary');
  const status = $('.form-status');
  const out = $('.stepper__value');
  const arrive = $('#f-in');
  const leave = $('#f-out');
  let guests = 2;
  arrive.min = todayISO();
  leave.min = todayISO();

  const values = () => ({
    arrive: arrive.value,
    leave: leave.value,
    guests,
    room: (form.querySelector('input[name="room"]:checked') || {}).value || 'Not sure yet',
    name: $('#f-name').value.trim(),
    phone: $('#f-phone').value.trim(),
    email: $('#f-email').value.trim(),
    note: $('#f-note').value.trim(),
  });

  const paint = () => {
    const v = values();
    $('[data-k="name"]').textContent = v.name || 'Your name';
    $('[data-k="room"]').textContent = v.room;
    $('[data-k="guests"]').textContent = String(v.guests);
    $('[data-k="stay"]').textContent = v.arrive ? `${fmtDate(v.arrive)}${v.leave ? ` to ${fmtDate(v.leave)}` : ''}` : 'Pick your dates';
  };

  $$('.stepper__btn').forEach((b) => b.addEventListener('click', () => {
    guests = Math.min(6, Math.max(1, guests + Number(b.dataset.step)));
    out.textContent = String(guests);
    $$('.stepper__btn').forEach((x) => { x.disabled = (x.dataset.step === '-1' && guests === 1) || (x.dataset.step === '1' && guests === 6); });
    paint();
  }));
  arrive.addEventListener('change', () => { if (arrive.value) leave.min = arrive.value; });
  form.addEventListener('input', paint);
  form.addEventListener('change', paint);

  const setErr = (input, msg) => {
    const err = document.getElementById(input.getAttribute('aria-describedby'));
    err.textContent = msg;
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    return !msg;
  };
  $$('input', form).forEach((i) => i.addEventListener('input', () => { if (i.getAttribute('aria-invalid')) setErr(i, ''); }));

  const validate = (v) => {
    const checks = [
      setErr(arrive, v.arrive ? (v.arrive < todayISO() ? 'Pick a date from today on.' : '') : 'Pick the day you arrive.'),
      setErr(leave, !v.leave ? 'Pick the day you leave.' : v.arrive && v.leave <= v.arrive ? 'Leaving should be after arriving.' : ''),
      setErr($('#f-name'), v.name.length < 2 ? 'Write the name for the card.' : ''),
      setErr($('#f-phone'), /^\+?[\d\s()-]+$/.test(v.phone) && v.phone.replace(/\D/g, '').length >= 7 && v.phone.replace(/\D/g, '').length <= 15 ? '' : 'Write a phone or WhatsApp number, 7 to 15 digits.'),
      setErr($('#f-email'), !v.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email) ? '' : 'Check the email address, or leave it empty.'),
    ];
    return checks.every(Boolean);
  };

  const message = (v) => [
    `Room request from the ${CONFIG.brand} concept page`,
    `Name: ${v.name}`,
    `Phone/WhatsApp: ${v.phone}`,
    v.email ? `Email: ${v.email}` : null,
    `Arriving: ${fmtDate(v.arrive)}`,
    `Leaving: ${fmtDate(v.leave)}`,
    `Guests: ${v.guests}`,
    `Room: ${v.room}`,
    v.note ? `Note: ${v.note}` : null,
    'This is a request, not a booking.',
  ].filter(Boolean).join('\n');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = values();
    if (!validate(v)) {
      status.textContent = 'A few details on the sleeve need a look.';
      form.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }
    status.textContent = '';
    const text = message(v);
    $('.summary__text').textContent = text;
    $('[data-send="whatsapp"]').href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
    $('[data-send="email"]').href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(`${CONFIG.brand} room request`)}&body=${encodeURIComponent(text)}`;
    side.classList.add('is-tapped');
    window.setTimeout(() => {
      side.classList.add('is-done');
      summary.hidden = false;
      $('h3', summary).focus();
    }, reducedMotion ? 0 : 1100);
  });

  $('[data-edit]').addEventListener('click', () => {
    summary.hidden = true;
    side.classList.remove('is-tapped', 'is-done');
    arrive.focus();
  });
  paint();
}

// ---------- scroll loop ----------
let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    if (mode3d) update3d(); else trackFallback();
    tiltFacade();
  });
}

// ---------- 3D start ----------
function webglOk() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}
function lowPower() {
  const mem = navigator.deviceMemory;
  const saver = navigator.connection && navigator.connection.saveData;
  return saver || (mem && mem < 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 3);
}

async function start() {
  fillContacts();
  initPanel();
  initRooms();
  initWindows();
  initForm();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  if (reducedMotion || !webglOk() || lowPower()) { initFallback(); tiltFacade(); return; }
  try {
    document.body.classList.add('is-3d');
    story.style.setProperty('--stops', String(STOPS.length));
    await Promise.race([document.fonts.load('1em "Poiret One"'), new Promise((r) => setTimeout(r, 1500))]);
    const { createLift, liftState } = await import('./assets/js/lift.min.js');
    const lift = createLift($('.stage__canvas'), { stops: STOPS, displayFont: 'Poiret One', small: window.innerWidth < 700 });
    mode3d = { lift, liftState };
    update3d();
  } catch (err) {
    console.warn('3D lift unavailable, showing the stacked floors instead.', err);
    mode3d = null;
    initFallback();
  }
  tiltFacade();
}

start();
