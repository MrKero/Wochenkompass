/* ============ Wochenkompass – Ziehen & Sortieren (lange drücken, ziehen, ablegen) ============ */
'use strict';

let SORT = null; // aktiver Zieh-Vorgang
// Während ein Element angehoben ist, darf die Seite nicht scrollen
document.addEventListener('touchmove', e => { if (SORT && (SORT.lifted || SORT.external)) e.preventDefault(); }, { passive: false });

function suppressNextClick() { suppressClick = true; setTimeout(() => { suppressClick = false; }, 450); }
function scrollParent(el) {
  let n = el;
  while (n && n !== document.body) { const s = getComputedStyle(n); if (/(auto|scroll)/.test(s.overflowY)) return n; n = n.parentElement; }
  return null;
}
function visibleNext(n) { while (n && (n.nodeType !== 1 || n.style.display === 'none' || n.classList.contains('drag-ghost'))) n = n.nextSibling; return n; }

/**
 * opts: item (Selektor), isHead(el) – Überschriften nehmen ihre Einträge mit,
 *       handle/handleOnly – sofort ziehen am Griff, canStart(el,e), onDrop(el), onMenu(el), endRef(container)
 */
function makeSortable(container, opts) {
  if (!container || container._sortable) return;
  container._sortable = true;
  container.addEventListener('pointerdown', e => {
    if (SORT || e.button > 0) return;
    const el = e.target.closest(opts.item); if (!el || !container.contains(el)) return;
    const viaHandle = opts.handle && e.target.closest(opts.handle);
    if (opts.handleOnly && !viaHandle) return;
    if (!viaHandle && e.target.closest('input, textarea, [data-nodrag]')) return;
    if (opts.canStart && !opts.canStart(el, e)) return;
    const st = SORT = { container, opts, el, id: e.pointerId, x0: e.clientX, y0: e.clientY, y: e.clientY, x: e.clientX, lifted: false, dragging: false };
    const lift = () => {
      st.lifted = true; el.classList.add('lifted'); haptic();
      try { container.setPointerCapture(st.id); } catch (x) { }
    };
    if (viaHandle) { e.preventDefault(); lift(); }
    else st.timer = setTimeout(() => { if (SORT === st) lift(); }, opts.delay || 360);
  });
  container.addEventListener('pointermove', e => {
    const st = SORT; if (!st || st.container !== container || e.pointerId !== st.id) return;
    st.y = e.clientY; st.x = e.clientX;
    if (!st.lifted) { if (Math.abs(e.clientY - st.y0) > 8 || Math.abs(e.clientX - st.x0) > 8) { clearTimeout(st.timer); SORT = null; } return; }
    if (!st.dragging) { if (Math.abs(e.clientY - st.y0) > 4) beginDrag(st); else return; }
    let gy = st.y - st.offY;
    // Nur innerhalb der eigenen Liste verschieben (z. B. Checkliste innerhalb einer Aufgabe)
    if (opts.clamp) { const cr = container.getBoundingClientRect(); gy = Math.max(cr.top - 6, Math.min(cr.bottom - st.ghost.offsetHeight + 6, gy)); }
    st.ghost.style.top = gy + 'px';
    placePh(st);
  });
  const end = e => {
    const st = SORT; if (!st || st.container !== container || st.external) return;
    clearTimeout(st.timer); SORT = null;
    if (st.dragging) { suppressNextClick(); endDrag(st); }
    else if (st.lifted) {
      st.el.classList.remove('lifted'); suppressNextClick();
      if (e.type === 'pointerup' && opts.onMenu) opts.onMenu(st.el);
    }
  };
  container.addEventListener('pointerup', end);
  container.addEventListener('pointercancel', end);
}

/* Sicherheitsnetz: Loslassen irgendwo (oder Abbruch durch iOS) beendet jeden Zieh-Vorgang */
['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, e => {
  const st = SORT; if (!st || st.external || e.pointerId !== st.id) return;
  setTimeout(() => {
    if (SORT !== st) return;
    clearTimeout(st.timer); SORT = null;
    if (st.dragging) endDrag(st); else if (st.el) st.el.classList.remove('lifted');
  }, 0);
}, true));

function beginDrag(st) {
  st.dragging = true;
  const el = st.el, o = st.opts;
  st.container.classList.add('sorting');
  const r = el.getBoundingClientRect();
  st.group = [];
  if (o.isHead && o.isHead(el)) {
    let n = el.nextElementSibling;
    while (n && !(n.matches(o.item) && o.isHead(n))) { if (n.matches(o.item)) st.group.push(n); n = n.nextElementSibling; }
  }
  const g = el.cloneNode(true);
  g.classList.add('drag-ghost'); g.classList.remove('lifted', 'enter');
  Object.assign(g.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', margin: '0', zIndex: 400, pointerEvents: 'none' });
  document.body.appendChild(g);
  st.ghost = g; st.offY = st.y0 - r.top;
  const ph = document.createElement('div'); ph.className = 'srt-ph'; ph.style.height = r.height + 'px';
  el.parentNode.insertBefore(ph, el); st.ph = ph;
  el.style.display = 'none'; st.group.forEach(n => { n.style.display = 'none'; });
  st.scroller = scrollParent(st.container);
  autoScroll(st);
}
function placePh(st) {
  const o = st.opts, parent = st.ph.parentNode;
  const head = !!(o.isHead && st.el && o.isHead(st.el)) || st.headOnly;
  const items = Array.from(parent.children).filter(n => n !== st.el && n !== st.ph && n.matches(o.item) && n.style.display !== 'none' && !n.classList.contains('drag-ghost'));
  let target = null;
  for (const n of items) {
    if (head && !(o.isHead && o.isHead(n))) continue;
    const r = n.getBoundingClientRect();
    if (st.y < r.top + r.height / 2) { target = n; break; }
  }
  const ref = target || (o.endRef ? o.endRef(st.container) : null);
  if (visibleNext(st.ph.nextSibling) === ref || (!ref && !visibleNext(st.ph.nextSibling))) return;
  const before = new Map(items.map(n => [n, n.getBoundingClientRect().top]));
  if (ref && ref.parentNode === parent) parent.insertBefore(st.ph, ref); else parent.appendChild(st.ph);
  items.forEach(n => {
    const dy = before.get(n) - n.getBoundingClientRect().top;
    if (Math.abs(dy) > 1) n.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });
}
function autoScroll(st) {
  const step = () => {
    if (!st.dragging && !st.external) return;
    const sc = st.scroller;
    if (sc) {
      const r = sc.getBoundingClientRect(); let v = 0;
      if (st.y < r.top + 70) v = -Math.min(16, (r.top + 70 - st.y) / 4);
      else if (st.y > r.bottom - 110) v = Math.min(16, (st.y - (r.bottom - 110)) / 4);
      if (v) { const t0 = sc.scrollTop; sc.scrollTop += v; if (sc.scrollTop !== t0) placePh(st); }
    }
    st.raf = requestAnimationFrame(step);
  };
  st.raf = requestAnimationFrame(step);
}
function endDrag(st) {
  cancelAnimationFrame(st.raf); st.dragging = false;
  const ph = st.ph, el = st.el, g = st.ghost;
  // Liste wurde zwischendurch neu gezeichnet: Geist sauber entfernen statt hängen zu lassen
  if (!ph.isConnected || !st.container.isConnected) { g.remove(); ph.remove(); if (el) { el.style.display = ''; el.classList.remove('lifted'); } st.container.classList.remove('sorting'); return; }
  const pr = ph.getBoundingClientRect();
  const a = g.animate([{ top: g.style.top, transform: 'scale(1.03)' }, { top: pr.top + 'px', transform: 'scale(1)' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
  a.onfinish = () => {
    if (!ph.parentNode) { g.remove(); st.container.classList.remove('sorting'); return; }
    ph.parentNode.insertBefore(el, ph); el.style.display = ''; el.classList.remove('lifted');
    let after = el; st.group.forEach(n => { after.after(n); n.style.display = ''; after = n; });
    ph.remove(); g.remove(); haptic(); st.container.classList.remove('sorting');
    if (st.opts.onDrop) st.opts.onDrop(el);
  };
}

/* Ziehen von außen (Plus-Knopf): Platzhalter wandert durch die Liste.
   opts.cancelAt = {x, y}: dort erscheint ein graues ×, Loslassen darauf bricht ab. */
function externalDrag(e, container, opts) {
  if (SORT) return;
  const st = SORT = { container, opts, external: true, el: null, id: e.pointerId, y: e.clientY, x: e.clientX, y0: e.clientY };
  const g = document.createElement('div'); g.className = 'drag-ghost magic-ghost';
  Object.assign(g.style, { position: 'fixed', left: '16px', right: '16px', top: (e.clientY - 22) + 'px', zIndex: 400, pointerEvents: 'none' });
  document.body.appendChild(g); st.ghost = g;
  const ph = document.createElement('div'); ph.className = 'srt-ph magic-ph'; ph.style.height = '46px';
  const listEl = opts.listEl; listEl.appendChild(ph); st.ph = ph;
  st.scroller = scrollParent(listEl);
  let cx = null;
  if (opts.cancelAt) {
    cx = document.createElement('div'); cx.className = 'drop-cancel'; cx.innerHTML = icon('x');
    Object.assign(cx.style, { left: opts.cancelAt.x + 'px', top: opts.cancelAt.y + 'px' });
    document.body.appendChild(cx);
  }
  const overCancel = () => cx && Math.hypot(st.x - opts.cancelAt.x, st.y - opts.cancelAt.y) < 46;
  const kind = () => (overCancel() ? 'cancel' : st.x < 64 ? 'head' : st.x > innerWidth - 64 ? 'note' : 'todo');
  const label = () => {
    const k = kind(); g.dataset.kind = k;
    g.innerHTML = `${icon(k === 'head' ? 'heading' : k === 'note' ? 'dot' : k === 'cancel' ? 'x' : 'plus')}<span>${k === 'head' ? 'Neue Überschrift' : k === 'note' ? 'Stichpunkt' : k === 'cancel' ? 'Loslassen zum Abbrechen' : 'Neue Aufgabe'}</span>`;
    if (cx) cx.classList.toggle('hot', k === 'cancel');
    ph.classList.toggle('off', k === 'cancel');
  };
  label(); placePh(st); autoScroll(st); haptic();
  const move = ev => { if (ev.pointerId !== st.id) return; st.y = ev.clientY; st.x = ev.clientX; g.style.top = (st.y - 22) + 'px'; const k0 = g.dataset.kind; label(); if (k0 !== g.dataset.kind) haptic(); placePh(st); };
  const up = ev => {
    if (ev.pointerId !== st.id) return;
    removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    cancelAnimationFrame(st.raf); SORT = null; suppressNextClick();
    const k = g.dataset.kind; g.remove();
    if (cx) { cx.classList.add('out'); setTimeout(() => cx.remove(), 250); }
    if (ev.type === 'pointercancel' || k === 'cancel') {
      ph.animate([{ opacity: 1 }, { opacity: 0, height: '0px' }], { duration: 200 }).onfinish = () => ph.remove();
      if (opts.onCancel) opts.onCancel();
      return;
    }
    opts.onDrop(ph, k);
  };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
