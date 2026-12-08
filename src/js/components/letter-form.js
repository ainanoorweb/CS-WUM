/**
 * "Drop us a line": a 4-step conversational form on a paper sheet.
 * Real <form> underneath (without JS it posts in one go). Steps peel away to the left,
 * a pen-tip dot travels a dotted path for progress. Validation is inline (icon + text).
 * Sending: PHP endpoint when configured; otherwise (GitHub Pages) the visitor's email app opens
 * with the message prefilled, and the success card says so honestly.
 */
import { gsap } from '../core/gsap.js';
import { prefersReducedMotion } from '../core/motion.js';
import { playSend, bounceBack, confetti } from './envelope-send.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function initLetterForm({ endpoint = '', to = '' } = {}) {
  const form = $('[data-letter]');
  if (!form) return;
  const stage = $('[data-letter-stage]');
  const sheet = $('[data-sheet]');
  const envelope = $('[data-envelope]');
  const sent = $('[data-sent]');
  const steps = $$('[data-step]', form);
  const prev = $('[data-prev]', form), next = $('[data-next]', form), send = $('[data-send]', form);
  const live = $('[data-step-live]');
  const pathEl = $('.sheet__path', sheet), done = $('[data-progress-line]', sheet), pen = $('[data-pen]', sheet);
  const total = steps.length;
  const plen = pathEl.getTotalLength();
  let i = 0;
  const reduced = prefersReducedMotion();
  form.noValidate = true;
  form.setAttribute('action', endpoint || form.getAttribute('action'));
  $('[data-started]', form).value = String(Date.now());
  form.classList.add('is-stepped');

  // progress: dotted path + pen tip
  gsap.set(done, { strokeDasharray: plen, strokeDashoffset: plen });
  const progress = () => {
    const p = i / (total - 1);
    const pt = pathEl.getPointAtLength(plen * p);
    gsap.to(done, { strokeDashoffset: plen * (1 - p), duration: reduced ? 0 : 0.7, ease: 'power2.out' });
    gsap.to(pen, { left: `${(pt.x / 300) * 100}%`, top: `${(pt.y / 24) * 100}%`, duration: reduced ? 0 : 0.7, ease: 'power2.out' });
  };

  // fields
  const ta = $('textarea', form);
  const count = $('[data-count]', form);
  const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(420, ta.scrollHeight + 2) + 'px'; };
  ta.addEventListener('input', () => {
    count.textContent = `${ta.value.length} / 1500`;
    count.classList.toggle('is-limit', ta.value.length >= 1400);
    grow();
  });
  const phone = form.elements.phone;
  phone.addEventListener('blur', () => {
    // normalise, never block: keep digits and a leading +; local mobiles 03xx… → +92 3xx…
    let v = phone.value.trim().replace(/[^\d+]/g, '');
    if (/^03\d{9}$/.test(v)) v = '+92' + v.slice(1);
    if (v) phone.value = v;
  });

  const err = (name, msg) => {
    const el = $(`[data-err="${name}"]`, form);
    if (!el) return;
    el.hidden = !msg;
    el.innerHTML = msg ? `<span aria-hidden="true">⚠</span> ${msg}` : '';
    const field = form.elements[name];
    const list = field instanceof RadioNodeList ? [...field] : [field];
    list.forEach((f) => f?.setAttribute?.('aria-invalid', msg ? 'true' : 'false'));
    if (msg && el.id === '') el.id = `err-${name}`;
    list.forEach((f) => msg ? f?.setAttribute?.('aria-describedby', el.id) : null);
  };
  const checks = {
    1: () => (form.elements.who.value ? [] : [['who', 'Choose one option to continue.']]),
    2: () => (form.elements.topic.value ? [] : [['topic', 'Choose what your message is about.']]),
    3: () => {
      const out = [];
      const n = form.elements.name.value.trim();
      const e = form.elements.email.value.trim();
      const m = ta.value.trim();
      out.push(['name', n.length >= 2 ? '' : 'Please write your full name.']);
      out.push(['email', EMAIL.test(e) ? '' : 'That email doesn’t look right. Example: name@example.com']);
      out.push(['message', m.length >= 20 ? (m.length <= 1500 ? '' : 'Please keep it under 1500 characters.') : `A little more detail please (at least 20 characters, ${m.length} so far).`]);
      return out.filter(([, msg]) => msg).concat(out.filter(([, msg]) => !msg).map(([k]) => [k, '']));
    },
    4: () => (form.elements.consent.checked ? [] : [['consent', 'Please tick the box so we can reply to you.']]),
  };
  const validate = (step) => {
    const res = checks[step]();
    res.forEach(([k, m]) => err(k, m));
    const bad = res.filter(([, m]) => m);
    if (bad.length) {
      if (!reduced) gsap.fromTo(sheet, { x: 0 }, { x: 6, duration: 0.06, yoyo: true, repeat: 3, ease: 'none', clearProps: 'x' });
      const f = form.elements[bad[0][0]];
      (f instanceof RadioNodeList ? f[0] : f)?.focus();
      return false;
    }
    return true;
  };
  const review = () => {
    const d = Object.fromEntries(new FormData(form));
    const rows = [['Who', d.who], ['About', d.topic], ['Name', d.name], ['Email', d.email], d.phone && ['Phone', d.phone], ['Message', d.message.length > 220 ? d.message.slice(0, 220) + '…' : d.message]].filter(Boolean);
    $('[data-review]', form).innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${String(v).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</dd></div>`).join('');
  };
  const setNav = () => {
    prev.hidden = i === 0;
    next.hidden = i === total - 1;
    send.hidden = i !== total - 1;
  };
  const go = (n) => {
    if (n === i || n < 0 || n >= total) return;
    const dir = n > i ? 1 : -1;
    const from = steps[i], to = steps[n];
    if (n === total - 1) review();
    i = n;
    setNav();
    progress();
    live.textContent = `Step ${i + 1} of ${total}: ${$('legend', to).textContent}`;
    const focus = () => $('legend', to).focus({ preventScroll: true });
    if (reduced) { from.classList.remove('is-current'); to.classList.add('is-current'); focus(); return; }
    gsap.timeline()
      .to(from, { xPercent: -60 * dir, rotation: -4 * dir, autoAlpha: 0, duration: 0.4, ease: 'power2.in' })
      .add(() => { from.classList.remove('is-current'); gsap.set(from, { clearProps: 'all' }); to.classList.add('is-current'); })
      .fromTo(to, { xPercent: 40 * dir, rotation: 2 * dir, autoAlpha: 0 }, { xPercent: 0, rotation: 0, autoAlpha: 1, duration: 0.55, ease: 'power3.out', clearProps: 'transform', onComplete: focus });
  };
  next.addEventListener('click', () => validate(i + 1) && go(i + 1));
  prev.addEventListener('click', () => go(i - 1));
  // chips: picking one moves on
  $$('.chips input', form).forEach((r) => r.addEventListener('change', () => { err(r.name, ''); }));
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && e.target.tagName !== 'TEXTAREA' && e.target.type !== 'submit' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') {
      e.preventDefault();
      if (i < total - 1) { if (validate(i + 1)) go(i + 1); } else form.requestSubmit();
    }
  });
  setNav();
  progress();

  // send
  const ref = () => 'WUM-' + Array.from(crypto.getRandomValues(new Uint8Array(3)), (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  $('[data-stamp-date]', envelope).textContent = today;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    for (let s = 1; s <= total; s++) if (!validate(s)) { go(s - 1); return; }
    const data = Object.fromEntries(new FormData(form));
    if (data.website) return; // honeypot
    send.disabled = true;
    let result;
    if (endpoint) {
      try {
        const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
        result = await res.json();
        if (!res.ok || !result.ok) throw new Error(result?.error || res.status);
        result.mode = 'server';
      } catch (er) {
        send.disabled = false;
        bounceBack({ sheet, envelope });
        err('consent', `That didn't go through. Your message is safe. Try again, or email <a href="mailto:${to}">${to}</a>.`);
        return;
      }
    } else {
      const r = ref();
      const subject = `[${r}] ${data.topic} — ${data.who}`;
      const body = `${data.message}\n\n— ${data.name}\nEmail: ${data.email}${data.phone ? `\nPhone/WhatsApp: ${data.phone}` : ''}\nWho: ${data.who}\nAbout: ${data.topic}\nReference: ${r}`;
      result = { ok: true, ref: r, mode: 'mail' };
      setTimeout(() => { location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`; }, reduced ? 0 : 1900);
    }
    await playSend({ stage, sheet, envelope });
    sheet.hidden = true;
    sent.hidden = false;
    $('[data-sent-title]', sent).textContent = result.mode === 'server' ? 'Message sent.' : 'Almost there.';
    $('[data-sent-text]', sent).innerHTML = result.mode === 'server'
      ? `Reference <strong>${result.ref}</strong>. We'll reply to your email.`
      : `Your email app has opened with the message ready to <strong>${to}</strong>. Press <em>Send</em> there to deliver it. Reference <strong>${result.ref}</strong>.<br><small>Nothing opened? Email <a href="mailto:${to}">${to}</a> directly.</small>`;
    if (!reduced) gsap.fromTo(sent, { y: 40, autoAlpha: 0, rotation: -2 }, { y: 0, autoAlpha: 1, rotation: 0, duration: 0.8, ease: 'back.out(1.5)' });
    sent.focus({ preventScroll: true });
    const top = sent.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 80) - 24;
    window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    confetti(stage);
  });

  $('[data-again]').addEventListener('click', () => {
    form.reset();
    count.textContent = '0 / 1500';
    ta.style.height = '';
    send.disabled = false;
    sent.hidden = true;
    sheet.hidden = false;
    gsap.set(sheet, { clearProps: 'all' });
    gsap.set(envelope, { autoAlpha: 0 });
    steps.forEach((s, k) => s.classList.toggle('is-current', k === 0));
    i = 0; setNav(); progress();
    $('legend', steps[0]).focus();
  });
}
