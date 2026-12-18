// Glen Ridge Nails preview · Local Form
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- scroll reveal (house recipe)
  (() => {
    const els = $$('[data-reveal]');
    if (still || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('is-visible')); return; }
    const n = new Map();
    els.forEach(e => { const p = e.parentElement, i = n.get(p) || 0; e.style.setProperty('--d', i * .08 + 's'); n.set(p, i + 1); });
    const show = e => { e.classList.add('is-visible'); io.unobserve(e); };
    // anything already scrolled past is shown too, so a fast fling (or a browser that paints rarely) never leaves an empty block behind
    const sweep = () => els.forEach(e => { if (!e.classList.contains('is-visible') && e.getBoundingClientRect().top < innerHeight) show(e); });
    const io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) show(e.target); }); sweep(); }, { threshold: .01, rootMargin: '0px 0px -8% 0px' });
    els.forEach(e => io.observe(e));
    let queued = false;
    addEventListener('scroll', () => { if (!queued) { queued = true; setTimeout(() => { queued = false; sweep(); }, 120); } }, { passive: true });
    setTimeout(sweep, 1500);
  })();

  // ---- the arches: light parallax on the photo, the arch band parts a little as you pass through
  const img = $('.stage-img'), stage = $('[data-stage]'), door = $('[data-door]');
  const toTop = $('[data-to-top]');
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = scrollY;
    toTop.classList.toggle('is-on', y > innerHeight * 1.2);
    if (still) return;
    const h = stage.offsetHeight;
    if (y < h * 1.4) img.style.transform = `translateY(${(y * .14).toFixed(1)}px) scale(${(1 + Math.min(y, h) * .00009).toFixed(4)})`;
    const r = door.getBoundingClientRect();
    if (r.bottom > 0 && r.top < innerHeight) {
      const t = Math.min(1, Math.max(0, 1 - r.top / innerHeight));      // 0 when the band enters at the bottom, 1 at the top
      const dx = (t * 14).toFixed(1);
      door.children[0].style.transform = door.children[1].style.transform = `translateX(-${dx}px)`;
      door.children[3].style.transform = door.children[4].style.transform = `translateX(${dx}px)`;
    }
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // ---- the window: tap a spa pedicure to read what's in it (one open at a time)
  const spaBtns = $$('.spa-btn');
  spaBtns.forEach(b => b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') === 'true';
    spaBtns.forEach(o => { o.setAttribute('aria-expanded', 'false'); $('#' + o.getAttribute('aria-controls')).hidden = true; });
    if (!open) { b.setAttribute('aria-expanded', 'true'); $('#' + b.getAttribute('aria-controls')).hidden = false; }
  }));

  // ---- their hands: a slow drift that stops for your thumb
  const rail = $('[data-rail]'), toggle = $('[data-rail-toggle]');
  let paused = false, hold = 0, seen = false, dir = 1, pos = 0, last = 0;
  const setPaused = p => { paused = p; toggle.setAttribute('aria-pressed', String(p)); toggle.textContent = p ? 'Play' : 'Pause'; };
  if (still) { setPaused(true); toggle.hidden = true; }
  toggle.addEventListener('click', () => setPaused(!paused));
  let hover = false, focused = false;
  const touch = () => { hold = performance.now() + 2600; pos = rail.scrollLeft; };
  ['pointerdown', 'wheel', 'touchstart', 'touchmove', 'keydown'].forEach(ev => rail.addEventListener(ev, touch, { passive: true }));
  rail.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
  rail.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hover = false; touch(); } });
  rail.addEventListener('focusin', () => { focused = true; });
  rail.addEventListener('focusout', () => { focused = false; touch(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => { seen = es[0].isIntersecting; if (seen) pos = rail.scrollLeft; }).observe(rail);
  } else seen = true;
  const drift = now => {
    const dt = Math.min(64, now - (last || now)); last = now;
    if (!still && !paused && seen && !hover && !focused && now > hold && !document.hidden) {
      const max = rail.scrollWidth - rail.clientWidth;
      pos += dir * dt * .022;                       // about 22 px a second
      if (pos >= max) { pos = max; dir = -1; hold = now + 1500; }
      if (pos <= 0) { pos = 0; dir = 1; hold = now + 1500; }
      rail.scrollLeft = pos;
    }
    requestAnimationFrame(drift);
  };
  requestAnimationFrame(drift);

  // ---- appointment request (front end only: nothing is sent)
  const form = $('#book-form'), sent = $('#sent');
  const f = { name: $('#f-name'), phone: $('#f-phone'), service: $('#f-service'), day: $('#f-day'), notes: $('#f-notes') };
  const nyToday = () => { const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); return p; };
  f.day.min = nyToday();
  const showErr = (el, id, bad) => { $('#' + id).hidden = !bad; bad ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid'); return bad; };
  const isSunday = v => v && new Date(v + 'T12:00:00').getDay() === 0;
  f.day.addEventListener('change', () => showErr(f.day, 'e-day', isSunday(f.day.value)));
  const reopen = () => { if (form.hidden) { sent.hidden = true; form.hidden = false; } };
  $$('[data-service]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); reopen();
    f.service.value = a.dataset.service;
    $('#book').scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
    setTimeout(() => f.name.focus({ preventScroll: true }), still ? 0 : 650);
  }));
  $$('a[href="#book"]:not([data-service])').forEach(a => a.addEventListener('click', reopen));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const digits = f.phone.value.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
    const bads = [showErr(f.name, 'e-name', !f.name.value.trim()) && f.name, showErr(f.phone, 'e-phone', digits.length !== 10) && f.phone, showErr(f.day, 'e-day', isSunday(f.day.value)) && f.day].filter(Boolean);
    if (bads.length) { bads[0].focus(); return; }
    const time = (form.querySelector('input[name=time]:checked') || {}).value;
    const day = f.day.value ? new Date(f.day.value + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : 'any day that works';
    const what = f.service.value || 'An appointment';
    $('[data-sent-line]').textContent = `${what}, ${day}${time ? ', ' + time : ''}, for ${f.name.value.trim()}.`;
    form.hidden = true; sent.hidden = false; sent.focus();
  });
  $('#sent-edit').addEventListener('click', () => { sent.hidden = true; form.hidden = false; f.name.focus(); });

  // ---- the map: Google's frame can't take our focus ring, so ring its box while focus is inside it
  const map = $('.map'), frame = $('.map iframe');
  addEventListener('blur', () => setTimeout(() => map.classList.toggle('has-focus', document.activeElement === frame)));
  addEventListener('focus', () => map.classList.remove('has-focus'));
  document.addEventListener('focusin', () => map.classList.remove('has-focus'));

  // ---- the plaque: mark today's hours (Glen Ridge time)
  const wd = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short' }).format(new Date());
  const d = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(wd);
  $$('.hours tr').forEach(tr => tr.classList.toggle('is-today', tr.dataset.days.split(',').includes(String(d))));
})();
