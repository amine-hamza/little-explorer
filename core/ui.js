// Small DOM helpers shared by all modules.

/** el('div.card.big', {onclick}, child1, child2...) */
export function el(spec, attrs, ...children) {
  if (attrs == null || typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs)) {
    if (attrs != null) children.unshift(attrs);
    attrs = {};
  }
  const [tag, ...classes] = spec.split('.');
  const n = document.createElement(tag || 'div');
  if (classes.length) n.className = classes.join(' ');
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith('--')) n.style.setProperty(sk, sv); else n.style[sk] = sv; }
    else if (k === 'html') n.innerHTML = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    n.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return n;
}

export const sleep = ms => new Promise(r => setTimeout(r, ms));

export function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function confetti(emojis = ['⭐', '🎉', '✨', '🌟', '🎈']) {
  const layer = el('div.confetti');
  for (let i = 0; i < 36; i++) {
    const s = el('span', emojis[i % emojis.length]);
    s.style.left = Math.random() * 100 + 'vw';
    s.style.animationDelay = Math.random() * 0.6 + 's';
    s.style.animationDuration = 1.6 + Math.random() * 1.4 + 's';
    s.style.fontSize = 24 + Math.random() * 28 + 'px';
    layer.append(s);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 3600);
}

/** A button that only triggers after being held for `ms` (used for the parent lock). */
export function holdButton(content, ms, onDone, cls = '') {
  const b = el('button.hold' + (cls ? '.' + cls : ''), { type: 'button', 'aria-label': 'parents' }, el('span.hold-ring'), content);
  let timer = null;
  const start = e => {
    e.preventDefault();
    b.classList.add('holding');
    b.style.setProperty('--hold', ms + 'ms');
    timer = setTimeout(() => { b.classList.remove('holding'); onDone(); }, ms);
  };
  const cancel = () => { clearTimeout(timer); b.classList.remove('holding'); };
  b.addEventListener('pointerdown', start);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, cancel));
  b.addEventListener('contextmenu', e => e.preventDefault());
  return b;
}

/** Fly a star from an element to the star counter. */
export function flyStar(from) {
  const target = document.querySelector('.star-count');
  if (!from || !target) return;
  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const s = el('div.fly-star', '⭐');
  s.style.left = a.left + a.width / 2 + 'px';
  s.style.top = a.top + a.height / 2 + 'px';
  document.body.append(s);
  requestAnimationFrame(() => {
    s.style.transform = `translate(${b.left + b.width / 2 - (a.left + a.width / 2)}px, ${b.top + b.height / 2 - (a.top + a.height / 2)}px) scale(.6)`;
    s.style.opacity = '0.3';
  });
  setTimeout(() => s.remove(), 900);
}
