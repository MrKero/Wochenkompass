/* ============ Wochenkompass – App-Steuerung (Kopfzeile, Navigation, Theme, Start) ============ */
'use strict';

const App = {
  tab: ['habits', 'projects'].includes(S.settings.lastTab) ? S.settings.lastTab : 'week',
  day: D.today(),

  applyTheme() {
    const s = S.settings; const root = document.documentElement;
    const dark = s.theme === 'dark' || (s.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    root.dataset.theme = dark ? 'dark' : 'light';
    const p = currentPalette();
    p.c.forEach((c, i) => root.style.setProperty('--t' + i, c));
    let acc = p.accent;
    if (!dark && lum(acc) > .5) acc = p.c.slice().sort((a, b) => lum(a) - lum(b))[1] || acc; // im hellen Modus dunkleren Akzent
    root.style.setProperty('--accent', acc);
    root.style.setProperty('--accent-ink', inkFor(acc));
    root.style.setProperty('--font', { serif: 'var(--font-serif)', sans: 'var(--font-sans)', round: 'var(--font-round)' }[s.font] || 'var(--font-serif)');
    const tc = document.querySelector('meta[name=theme-color]'); if (tc) tc.content = dark ? '#121118' : '#efede7';
  },

  greeting() {
    const h = new Date().getHours();
    const g = h >= 5 && h < 11 ? 'Guten Morgen' : h >= 11 && h < 17 ? 'Guten Tag' : h >= 17 && h < 22 ? 'Guten Abend' : 'Gute Nacht';
    return S.settings.name ? `${g}, ${S.settings.name}` : g;
  },

  renderTop() {
    const top = $('#top');
    const week = App.tab === 'week';
    const focusOn = S.focus && S.focus.running;
    const proj = App.tab === 'projects';
    const btns = proj
      ? `<button class="hbtn" data-act="pj-search" aria-label="Suchen">${icon('search')}</button>
         <button class="hbtn" data-act="pj-plus" aria-label="Neu">${icon('plus')}</button>
         <button class="hbtn" data-act="top-settings" aria-label="Einstellungen">${icon('gear')}</button>`
      : week
      ? `<button class="hbtn ${focusOn ? 'on' : ''}" data-act="top-focus" aria-label="Fokus">${icon('focus')}</button>
         <button class="hbtn" data-act="top-view" aria-label="Ansicht">${icon(S.settings.weekView === 'pages' ? 'rows' : 'columns')}</button>
         <button class="hbtn" data-act="top-settings" aria-label="Einstellungen">${icon('gear')}</button>`
      : `<button class="hbtn" data-act="top-trophy" aria-label="Erfolge">${icon('trophy')}</button>
         <button class="hbtn" data-act="habit-new" aria-label="Neuer Habit">${icon('plus')}</button>
         <button class="hbtn" data-act="top-settings" aria-label="Einstellungen">${icon('gear')}</button>`;
    const sub = week ? `KW ${D.weekNo(D.today())} · Deine Woche auf einen Blick` : proj ? 'Große Ziele, klare Schritte' : 'Kleine Schritte, große Wirkung';
    top.className = 'top' + (week ? '' : ' noline');
    morphInto(top, `<div class="top-row"><div class="top-text"><h1>${esc(App.greeting())}</h1><div class="sub">${sub}</div></div><div class="hbtns">${btns}</div></div><div class="pullbar" style="opacity:${week && !W.panelOpen ? 1 : 0}"><span></span></div>`, { flip: false, enter: false });
  },

  renderNav() {
    const td = D.today();
    const s = dayStats(td);
    const hs = activeHabits(); const hd = hs.filter(h => isDone(h, td)).length;
    const pc = (S.projects || []).filter(p => !p.done).length;
    const nav = $('#bottomnav'); const first = !nav.firstChild;
    const mini = !NAVUI.temp;
    const ic = { week: 'calendar', habits: 'flame', projects: 'projects' }[App.tab];
    morphInto(nav, `<div class="navpill" id="navpill"><span class="navthumb" id="navthumb"></span>
      <button class="${App.tab === 'week' ? 'on' : ''}" data-act="nav" data-t="week">${icon('calendar')}<span>Woche</span>${s.total ? `<span class="cnt">${s.done}/${s.total}</span>` : ''}</button>
      <button class="${App.tab === 'habits' ? 'on' : ''}" data-act="nav" data-t="habits">${icon('flame')}<span>Habits</span>${hs.length ? `<span class="cnt">${hd}/${hs.length}</span>` : ''}</button>
      <button class="${App.tab === 'projects' ? 'on' : ''}" data-act="nav" data-t="projects">${icon('projects')}<span>Projekte</span>${pc ? `<span class="cnt">${pc}</span>` : ''}</button>
      <button class="navfab" data-act="navfab" aria-label="Leiste einblenden">${icon(ic)}</button></div>`, { flip: false, enter: false });
    const pill = $('#navpill');
    // volle Breite = rechter Rand des letzten Knopfes + gleicher Innenabstand wie links
    const btns = pill.querySelectorAll('button[data-t]'); const last = btns[btns.length - 1];
    // Passt die Leiste nicht in die Breite, Abstände verkleinern statt rechts abzuschneiden
    nav.classList.remove('tight');
    let full = last.offsetLeft + last.offsetWidth + 5;
    if (full > innerWidth - 24) { nav.classList.add('tight'); full = last.offsetLeft + last.offsetWidth + 5; }
    if (first) { nav.style.transition = 'none'; pill.style.transition = 'none'; }
    nav.style.setProperty('--fullw', full + 'px');
    nav.classList.toggle('mini', mini);
    if (typeof updateQuickAdd === 'function') updateQuickAdd();
    if (first) { void nav.offsetWidth; nav.style.transition = ''; pill.style.transition = ''; }
    const place = () => {
      const on = $('#navpill button.on'), th = $('#navthumb'); if (!on || !th) return;
      if (first) th.style.transition = 'none';
      th.style.width = on.offsetWidth + 'px'; th.style.transform = `translateX(${on.offsetLeft}px)`;
      if (first) { th.offsetWidth; th.style.transition = ''; }
    };
    first ? place() : requestAnimationFrame(place);
  },

  render() {
    App.renderTop(); App.renderNav();
    const view = $('#view');
    ensureProjectData();
    if (App.tab === 'week') renderWeek(view);
    else if (App.tab === 'projects') { W.key = ''; renderProjects(view); }
    else { W.key = ''; renderHabits(view); }
  },

  refresh() {
    App.renderNav();
    if (App.tab === 'week') {
      const days = weekDays();
      const key = S.settings.weekView + D.weekStart(D.today()) + days.length;
      if (key !== W.key) renderWeek($('#view')); else { updateWeek(); renderPanel(); }
    } else if (App.tab === 'projects') renderProjects($('#view'));
    else renderHabits($('#view'));
  },
};

/* ---------- Kopfzeilen-Aktionen ---------- */
ACT.nav = el => {
  const t = el.dataset.t;
  if (t !== App.tab) switchTab(t);
  navCollapse(t === App.tab ? 150 : 420);
};
ACT['top-focus'] = () => openFocus(null);
ACT['top-view'] = () => { S.settings.weekView = S.settings.weekView === 'pages' ? 'list' : 'pages'; save(); App.render(); };
ACT['top-settings'] = () => openSettings();
ACT['top-trophy'] = () => openAchievements();

/* Nach unten ziehen an der Kopfzeile öffnet Backlog/Aktivität/Archiv */
(function () {
  const top = $('#top'); let sy = null;
  top.addEventListener('touchstart', e => { sy = App.tab === 'week' ? e.touches[0].clientY : null; }, { passive: true });
  top.addEventListener('touchend', e => {
    if (sy === null) return; const dy = e.changedTouches[0].clientY - sy; sy = null;
    if (dy > 40 && !W.panelOpen) setPanel(true); else if (dy < -40 && W.panelOpen) setPanel(false);
  });
})();

/* ---------- Tastatur / sichtbarer Bereich (iOS) ---------- */
function isStandalone() { return !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches)); }
/* iOS-Fehler bei Home-Bildschirm-Apps: Nach dem Schließen der Tastatur (manchmal auch beim Start)
   bleibt der sichtbare Bereich zu klein – unten entsteht ein leerer Streifen. Ein kurzes Aus- und
   Einblenden der App zwingt iOS, die Höhe neu zu messen. */
let maxVH = innerHeight, healTries = 0;
addEventListener('resize', () => { maxVH = Math.max(maxVH, innerHeight); });
function viewportStuck() {
  if (!isStandalone() || document.body.classList.contains('kb-open')) return false;
  return maxVH - innerHeight > 4;
}
function healViewport() {
  if (!viewportStuck() || healTries > 3) return;
  healTries++;
  const app = $('#app'); const sc = $$('.day-scroll, .hview, .pview, .weeklist, .pbodyx');
  const tops = sc.map(e => e.scrollTop);
  [app, document.body].forEach(el => { el.style.display = 'none'; void el.offsetHeight; el.style.display = ''; });
  sc.forEach((e, i) => { e.scrollTop = tops[i]; });
  window.scrollTo(0, 0);
  syncViewport();
  setTimeout(() => { if (!viewportStuck()) healTries = 0; }, 400);
}
function scheduleHeal() { [140, 450, 1000].forEach(t => setTimeout(healViewport, t)); }

/* ---------- Tastatur ----------
   Die App wird beim Tippen NICHT verkleinert. Die Tastatur legt sich darüber.
   • Eingabeleisten unten (.addbar) gleiten mit der Tastatur nach oben – schon beim
     Antippen, damit iOS selbst nichts mehr verschieben muss.
   • Kleine Fenster mit Eingabefeld öffnen oben (siehe openSheet) – dort stört die Tastatur nie.
   • Felder in Listen werden vor dem Fokussieren in den sichtbaren Bereich gebracht.
   Solange ein Feld aktiv ist, wird nie „auf Verdacht“ wieder abgesenkt. */
const IS_TOUCH_KB = IS_IOS;
let KB = { h: 0, guess: 0, target: null, sc: null, scPad: '' };
try { KB.guess = +localStorage.getItem('wochenkompass.kbh') || 0; } catch (e) { }
function vvOff() { const vv = window.visualViewport; return vv ? Math.max(0, vv.offsetTop) : 0; }
function appH() { return $('#app').offsetHeight || innerHeight; }
function kbGuess() { return KB.h || KB.guess || Math.round(KB.vmax * .37); }
/* Gemessene Tastaturhöhe (0, wenn iOS nichts verrät) */
/* Volle sichtbare Höhe ohne Tastatur (gemerkt) – unabhängig von 100vh/innerHeight-Eigenheiten in der Home-App */
KB.vmax = window.visualViewport ? visualViewport.height : innerHeight; KB.vw = window.visualViewport ? visualViewport.width : innerWidth;
function kbHeight() {
  const vv = window.visualViewport; if (!vv) return 0;
  const h = Math.round(KB.vmax - vv.height);
  return h > 120 && h < KB.vmax * .8 ? h : 0;
}
/* Oberkante der Tastatur in Seiten-Koordinaten (wie getBoundingClientRect) */
function kbTopY(kbh) {
  const vv = window.visualViewport;
  if (vv && KB.h) return vv.offsetTop + vv.height;      // gemessen: exakt
  return vvOff() + KB.vmax - (kbh || kbGuess());         // geschätzt, bevor iOS etwas meldet
}
function isTextField(el) {
  return !!(el && el.matches && (el.matches('[data-rte]') || el.matches('input:not([type=date]):not([type=time]):not([type=color]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]), textarea')));
}
function liftTargetFor(el) { return el && el.closest ? el.closest('.addbar') : null; }
function setLift(t, px) {
  if (t._lift === px) return;
  t.classList.add('kb-lift');
  t.style.translate = px ? `0 ${-px}px` : '';
  t._lift = px;
}
function dropLift(t) {
  if (!t) return;
  t.style.translate = ''; t._lift = 0;
  setTimeout(() => { if (KB.target !== t && !t._lift) t.classList.remove('kb-lift'); }, 380);
}
function liftAmount(t, kbh) {
  const full = appH();
  // Position ohne Hebung: aktuelle (ggf. gerade animierte) Verschiebung herausrechnen
  const tr = (getComputedStyle(t).translate || '').split(/\s+/); const cur = tr.length > 1 ? parseFloat(tr[1]) || 0 : 0;
  const bottom = t.getBoundingClientRect().bottom - cur;
  // Oberkante der Tastatur in denselben Koordinaten wie getBoundingClientRect:
  // verschiebt iOS die Ansicht (offsetTop), ist die App um genau diesen Wert nach unten ausgeglichen
  return Math.max(0, Math.round(bottom - kbTopY(kbh) + 8));
}
function liftFor(el, kbh) {
  const t = liftTargetFor(el); if (!t) return false;
  if (KB.target && KB.target !== t) dropLift(KB.target);
  KB.target = t; setLift(t, liftAmount(t, kbh));
  return true;
}
/* Feld in einer scrollbaren Liste vor dem Fokussieren sichtbar machen (sofort, ohne iOS-Verschieben) */
/* Zusätzlichen Platz unter der Liste weich zurücknehmen: erst sanft zurückscrollen, dann Platz entfernen (kein Springen) */
function releaseSc(sc, pad) {
  const cur = parseFloat(sc.style.paddingBottom) || 0;
  sc.style.paddingBottom = pad;
  const max = sc.scrollHeight - sc.clientHeight;
  if (sc.scrollTop > max + 1) {
    // Liste stand im zusätzlichen Platz: Platz kurz behalten und weich nach oben gleiten
    sc.style.paddingBottom = cur + 'px';
    sc.scrollTo({ top: Math.max(0, max), behavior: 'smooth' });
    setTimeout(() => { if (KB.sc !== sc) sc.style.paddingBottom = pad; }, 420);
  }
}
function revealField(el, kbh) {
  const sc = scrollParent(el); if (!sc) return;
  const full = appH(); kbh = kbh || kbGuess();
  if (sc !== KB.sc) { if (KB.sc) KB.sc.style.paddingBottom = KB.scPad; KB.sc = sc; KB.scPad = sc.style.paddingBottom; }
  sc.style.paddingBottom = (kbh + 60) + 'px';
  const r = el.getBoundingClientRect(); const limit = kbTopY(kbh) - 24;
  const card = el.closest('.ptodo.open');
  const want = card ? Math.min(card.getBoundingClientRect().bottom, r.bottom + 140) : r.bottom + 16;
  if (want > limit) sc.scrollBy({ top: Math.min(want - limit, Math.max(0, r.top - 100)), behavior: 'smooth' });
}
function applyLift(kbh) {
  const el = document.activeElement;
  // Platzhalter-Feld aktiv (siehe smartFocus): das eigentliche Feld schon passend anheben
  if (KB.proxy && el === KB.proxy) {
    document.body.classList.add('kb-open');
    if (KB.pending && liftTargetFor(KB.pending)) liftFor(KB.pending, kbh);
    placeQA();
    return;
  }
  if (el && el.closest && el.closest('#quickadd')) { document.body.classList.add('kb-open'); if (KB.target) { dropLift(KB.target); KB.target = null; } placeQA(); return; }
  const editable = isTextField(el);
  // Fokus wandert in ein Fenster oben (z. B. „Link hinzufügen“): Eingabeleiste bleibt, wo sie ist
  if (editable && el.closest('.sheet.atop')) { document.body.classList.add('kb-open'); return; }
  const t = editable ? liftTargetFor(el) : null;
  if (KB.target && KB.target !== t) dropLift(KB.target);
  if (KB.sc && !editable) { releaseSc(KB.sc, KB.scPad); KB.sc = null; }
  KB.target = t;
  if (!editable) { document.body.classList.remove('kb-open'); placeQA(); return; }
  document.body.classList.add('kb-open');
  if (t) setLift(t, liftAmount(t, kbh));
  else if (!el.closest('.sheet.atop')) {
    const sc = scrollParent(el);
    if (sc) {
      if (sc !== KB.sc) { if (KB.sc) KB.sc.style.paddingBottom = KB.scPad; KB.sc = sc; KB.scPad = sc.style.paddingBottom; }
      sc.style.paddingBottom = (kbh + 60) + 'px';
      const r = el.getBoundingClientRect(); const limit = kbTopY(kbh) - 24;
      const card = el.closest('.ptodo.open');
      const want = card ? Math.min(card.getBoundingClientRect().bottom, r.bottom + 140) : r.bottom + 16;
      if (want > limit) sc.scrollBy({ top: Math.min(want - limit, Math.max(0, r.top - 100)), behavior: 'smooth' });
    }
  }
}
function syncViewport(ev) {
  if (scrollY || scrollX) scrollTo(0, 0);
  const vv = window.visualViewport;
  // Falls iOS die Ansicht trotzdem verschiebt: App sichtbar an Ort und Stelle halten
  const off = vv ? Math.max(0, Math.round(vv.offsetTop)) : 0;
  const tf = off ? `translate3d(0,${off}px,0)` : '';
  const app = $('#app'); if (app.style.transform !== tf) app.style.transform = tf;
  $$('#layers > *').forEach(l => { if (l.style.transform !== tf) l.style.transform = tf; });
  const focused = isTextField(document.activeElement);
  if (vv) {
    // Drehen o. Ä.: Bezugshöhe neu bestimmen; ohne Tastatur die größte sichtbare Höhe merken
    if (Math.abs(vv.width - KB.vw) > 20) { KB.vw = vv.width; KB.vmax = vv.height; }
    else if (focused) KB.vmax = Math.max(KB.vmax, vv.height);
    else if (vv.height > KB.vmax - 120) KB.vmax = vv.height;
  }
  const h = kbHeight();
  // Tastatur wurde geschlossen: aufgeklappte Projekt-Aufgabe ebenfalls schließen
  if (KB.h && !h && !SORT && typeof P !== 'undefined' && P.page && P.openId && LAYERS[LAYERS.length - 1] === P.page) {
    setTimeout(() => { if (P.openId && !SORT && !isTextField(document.activeElement) && LAYERS[LAYERS.length - 1] === P.page) setOpen(null); }, 120);
  }
  placeQA(ev === 'scroll'); kbDiag();
  if (h) {
    const changed = Math.abs(h - KB.h) > 2 || Math.abs(off - (KB.off || 0)) > 2; KB.off = off;
    KB.h = h; KB.guess = h; try { localStorage.setItem('wochenkompass.kbh', h); } catch (e) { }
    if (changed && focused) applyLift(h);
  } else if (KB.h && !focused) { KB.h = 0; applyLift(0); }
  else if (KB.h && focused) {
    // iOS meldet „keine Tastatur“, obwohl ein Feld aktiv ist: Tastatur wurde über ✓ geschlossen
    KB.h = 0; document.activeElement.blur();
  }
}
if (window.visualViewport) { visualViewport.addEventListener('resize', () => syncViewport('resize')); visualViewport.addEventListener('scroll', () => syncViewport('scroll')); }
addEventListener('resize', () => { syncViewport(); App.renderNav(); });
document.addEventListener('focusin', e => {
  if (!isTextField(e.target) || !IS_TOUCH_KB) return;
  applyLift(kbGuess());
});
document.addEventListener('focusout', () => setTimeout(() => {
  if (!isTextField(document.activeElement)) applyLift(0);
}, 40));
/* ---------- Schwebende Eingabeleiste ----------
   Sie liegt außerhalb der App (position: fixed) und wird nur aus dem sichtbaren Bereich
   (visualViewport) positioniert: Oberkante sichtbar + sichtbare Höhe = Oberkante der Tastatur.
   So hängt sie weder an der App-Höhe noch am Scrollen. */
let SAFE_B = null;
function safeBottom() {
  if (SAFE_B === null) { let p = $('#safeprobe'); if (!p) { p = document.createElement('div'); p.id = 'safeprobe'; document.body.appendChild(p); } SAFE_B = p.offsetHeight || 0; }
  return SAFE_B;
}
function qaUp() {
  const a = document.activeElement, q = $('#qa-in');
  return !!(q && (a === q || (KB.proxy && a === KB.proxy && KB.pending === q)));
}
function placeQA(instant) {
  const qa = $('#quickadd'); if (!qa) return;
  const vv = window.visualViewport;
  const vTop = vv ? vv.offsetTop : 0, vH = vv ? vv.height : innerHeight;
  const h = qa.offsetHeight || 44;
  const up = qaUp();
  let top;
  if (up && KB.h) top = vTop + vH - h - 8;                                   // Tastatur gemessen: direkt darüber
  else if (up && IS_TOUCH_KB) top = vTop + KB.vmax - kbGuess() - h - 8;       // Tastatur kommt gerade: Schätzung
  else {                                                                     // ruhend: mittig neben dem Glas-Kreis
    const np = $('#navpill'), nr = np && np.getBoundingClientRect();
    top = nr && nr.height ? nr.top + (nr.height - h) / 2 : vTop + (KB.h ? KB.vmax : vH) - h - safeBottom() - 14;
  }
  qa.classList.toggle('instant', !!instant);
  qa.classList.toggle('up', up);
  const v = Math.round(top) + 'px'; if (qa.style.top !== v) qa.style.top = v;
}
/* Live-Messwerte (Einstellungen → Über Wochenkompass → Tastatur-Diagnose) */
function kbDiag() {
  let d = $('#kbdiag');
  if (!S.settings.kbDiag) { if (d) d.remove(); return; }
  if (!d) { d = document.createElement('div'); d.id = 'kbdiag'; d.style.cssText = 'position:fixed;left:8px;right:8px;top:calc(env(safe-area-inset-top) + 4px);z-index:999;pointer-events:none;font:11px/1.35 ui-monospace,monospace;color:#0f0;background:rgba(0,0,0,.75);padding:6px 8px;border-radius:8px;white-space:pre-wrap'; document.body.appendChild(d); }
  const vv = window.visualViewport, qa = $('#quickadd');
  const r = qa ? qa.getBoundingClientRect() : { top: 0, bottom: 0 };
  d.textContent = `vv h ${vv ? vv.height.toFixed(0) : '-'} top ${vv ? vv.offsetTop.toFixed(0) : '-'} · inner ${innerHeight} · app ${appH()} · scr ${screen.height}\nvmax ${Math.round(KB.vmax)} · kb ${KB.h} · guess ${KB.guess} · scrollY ${Math.round(scrollY)}\nleiste top ${qa ? qa.style.top : '-'} · rect ${r.top.toFixed(0)}–${r.bottom.toFixed(0)} · aktiv ${document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : '-'}`;
}

/* ---------- Fokus ohne Springen (iOS) ----------
   iOS schiebt die ganze App nach oben, wenn ein Feld beim Öffnen der Tastatur verdeckt wäre.
   Deshalb: zuerst ein unsichtbares Feld oben fokussieren (Tastatur öffnet, nichts verschiebt sich),
   gleichzeitig das echte Feld über die kommende Tastatur heben bzw. die Liste passend scrollen,
   und erst dann den Fokus an das echte Feld weitergeben – das ist dann bereits sichtbar. */
function kbProxy() {
  if (!KB.proxy) {
    const p = document.createElement('input');
    p.type = 'text'; p.tabIndex = -1; p.setAttribute('aria-hidden', 'true'); p.autocomplete = 'off';
    p.style.cssText = 'position:fixed;left:0;top:calc(env(safe-area-inset-top) + 70px);width:1px;height:24px;opacity:0;font-size:16px;border:0;padding:0;margin:0;caret-color:transparent;color:transparent;background:transparent;pointer-events:none;z-index:-1';
    document.body.appendChild(p); KB.proxy = p;
  }
  return KB.proxy;
}
function directFocus(el, range) {
  try { el.focus({ preventScroll: true }); } catch (x) { el.focus(); }
  if (range) { try { const s = getSelection(); s.removeAllRanges(); s.addRange(range); } catch (x) { } }
  else if (el.matches('[data-rte]')) caretToEnd(el);
  else if (el.setSelectionRange && typeof el.value === 'string' && /^(text|search|url|email|tel|)$/.test(el.type || '')) { const l = el.value.length; try { el.setSelectionRange(l, l); } catch (x) { } }
}
function smartFocus(el, range) {
  if (!el) return;
  const a = document.activeElement;
  // Tastatur schon offen oder kein iPhone: einfach fokussieren (Liste ggf. sanft nachziehen)
  if (!IS_TOUCH_KB || KB.h > 0 || (isTextField(a) && a !== KB.proxy)) { directFocus(el, range); return; }
  const kbh = kbGuess();
  const lt = liftTargetFor(el); const isQA = !!el.closest('#quickadd');
  const r = el.getBoundingClientRect();
  const covered = isQA || !!lt || (!el.closest('.sheet.atop') && r.bottom > kbTopY(kbh) - 16);
  if (!covered) { directFocus(el, range); return; }
  const px = kbProxy();
  px.value = ''; px.setAttribute('autocapitalize', el.getAttribute('autocapitalize') || 'sentences');
  px.setAttribute('inputmode', el.getAttribute('inputmode') || 'text');
  KB.pending = el;
  px.focus({ preventScroll: true });
  if (lt) liftFor(el, kbh); else if (isQA) placeQA(); else revealField(el, kbh);
  clearTimeout(KB.pendT);
  KB.pendT = setTimeout(() => {
    if (KB.pending !== el) return;
    KB.pending = null;
    if (document.activeElement !== px) return; // inzwischen woanders hingetippt
    const typed = px.value; px.value = '';
    directFocus(el, range);
    if (typed) document.execCommand('insertText', false, typed);
  }, 360);
}
/* Tippen auf ein normales Eingabefeld */
document.addEventListener('touchend', e => {
  const el = e.target.closest && e.target.closest('input, textarea');
  if (!el || el === KB.proxy || el === document.activeElement || el.disabled || el.readOnly) return;
  if (/^(date|time|color|checkbox|radio|file|range)$/.test(el.type)) return;
  e.preventDefault();
  smartFocus(el);
}, { passive: false });

/* ---------- Startanimation mit den Wochentagen ----------
   Kopien der Tages-Reiter fliegen über der App und landen exakt auf den echten Reitern;
   erst dann blendet der Rest der App ein und die Kopien verschwinden. */
function closeAllLayers() { while (LAYERS.length) closeLayer(LAYERS[LAYERS.length - 1]); }
function playIntro(kind) {
  kind = kind || S.settings.intro || 'kompass';
  if (kind === 'aus' || $('.intro')) return false;
  const app = $('#app'), qa = $('#quickadd');
  // Sofort verstecken (kein Aufblitzen), messen erst, wenn das Layout steht und die App sichtbar ist
  app.style.transition = ''; app.style.opacity = '0'; if (qa) qa.style.visibility = 'hidden';
  const ov = document.createElement('div'); ov.className = 'intro'; document.body.appendChild(ov);
  const unhide = () => { app.style.opacity = '1'; if (qa) qa.style.visibility = ''; };
  const start = () => requestAnimationFrame(() => requestAnimationFrame(() => runIntro(kind, ov, app, qa, unhide)));
  const fontsReady = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 400))]) : Promise.resolve();
  fontsReady.then(() => {
    if (document.visibilityState === 'visible') start();
    else { const v = () => { if (document.visibilityState === 'visible') { document.removeEventListener('visibilitychange', v); start(); } }; document.addEventListener('visibilitychange', v); }
  });
  ov.addEventListener('pointerdown', () => { unhide(); ov.remove(); }, { once: true });
  setTimeout(() => { if (ov.isConnected && !ov.childElementCount) { unhide(); ov.remove(); } }, 4000); // Notbremse
  return true;
}
function runIntro(kind, ov, app, qa, unhide) {
  if (!ov.isConnected) return;
  const vw = innerWidth, vh = window.visualViewport ? visualViewport.height : innerHeight;
  // Ziel: die echten Tages-Reiter (Woche) – sonst eine gedachte Reiterleiste links, die am Ende ausblendet
  const real = App.tab === 'week' ? $$('#daytabs .daytab') : [];
  let targets;
  if (real.length) {
    targets = real.map(t => ({ r: t.getBoundingClientRect(), bg: t.style.background || getComputedStyle(t).backgroundColor, html: t.innerHTML, color: t.style.color }));
  } else {
    const days = weekDays(); const vr = $('#view').getBoundingClientRect();
    const top = vr.top, H = Math.max(200, vr.height - 20), gap = 3, h = (H - gap * (days.length - 1)) / days.length;
    targets = days.map((d, i) => { const c = tabColor(i); return { r: { left: 0, top: top + i * (h + gap), width: 30, height: h }, bg: c, html: `<span class="tl">${WD_SHORT[D.dow(d)]}</span>`, color: inkFor(c) }; });
  }
  const n = targets.length;
  const clones = targets.map((t, i) => {
    const c = document.createElement('div'); c.className = 'daytab'; c.innerHTML = t.html;
    Object.assign(c.style, { position: 'fixed', left: t.r.left + 'px', top: t.r.top + 'px', width: t.r.width + 'px', height: t.r.height + 'px', margin: '0', background: t.bg, color: t.color, transform: 'rotate(180deg)' });
    ov.appendChild(c);
    return { c, r: t.r, i };
  });
  let dur, revealAt;
  if (kind === 'welle') {
    dur = 1200; revealAt = 950;
    const H = vh / n;
    clones.forEach(({ c, r, i }) => c.animate([
      { left: '0px', top: i * H + 'px', width: vw + 'px', height: (H + 1) + 'px', borderRadius: '0px', color: 'transparent', offset: 0 },
      { left: '0px', top: i * H + 'px', width: vw + 'px', height: (H + 1) + 'px', borderRadius: '0px', color: 'transparent', offset: .35 },
      { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: '0 11px 11px 0', color: 'transparent', offset: .9 },
      { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: '0 11px 11px 0' },
    ], { duration: dur, delay: i * 45, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'both' }));
  } else {
    dur = 1300; revealAt = 1150;
    const cx = vw / 2, cy = vh / 2;
    clones.forEach(({ c, r, i }) => {
      const ang = i * (360 / n), sx = cx - r.width / 2, sy = cy - r.height / 2;
      c.animate([
        { left: sx + 'px', top: sy + 'px', transform: `rotate(${ang}deg) translateY(-${r.height * .9}px) scale(.9)`, opacity: 0 },
        { left: sx + 'px', top: sy + 'px', transform: `rotate(${ang + 200}deg) translateY(-${r.height * .9}px) scale(.9)`, opacity: 1, offset: .5 },
        { left: r.left + 'px', top: r.top + 'px', transform: 'rotate(180deg)', opacity: 1 },
      ], { duration: dur, delay: i * 30, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'both' });
    });
  }
  const total = dur + n * 45;
  setTimeout(() => {
    if (!ov.isConnected) return;
    app.style.transition = 'opacity .35s ease'; unhide();
    ov.style.transition = 'background-color .35s ease'; ov.style.backgroundColor = 'transparent';
    if (qa) qa.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1)' });
  }, revealAt);
  setTimeout(() => {
    if (!ov.isConnected) return;
    // Auf echten Reitern gelandet: einfach ausblenden; sonst die gedachte Leiste nach links wegschieben
    if (!real.length) clones.forEach(({ c, i }) => c.animate([{ transform: 'rotate(180deg)' }, { transform: 'rotate(180deg) translateX(40px)', opacity: 0 }], { duration: 320, delay: i * 25, easing: 'ease-in', fill: 'forwards' }));
    ov.animate([{ opacity: 1 }, { opacity: 0 }], { duration: real.length ? 220 : 420, fill: 'forwards' }).onfinish = () => ov.remove();
    setTimeout(() => { app.style.transition = ''; }, 450);
  }, total + 60);
}

/* ---------- Untere Leiste: einklappbar zum Glas-Kreis ---------- */
const NAVUI = { temp: false, fabAt: 0, lastT: '', lastAt: 0, timer: null };
function navCollapse(delay) {
  clearTimeout(NAVUI.timer);
  NAVUI.timer = setTimeout(() => { if (NAVUI.temp) { NAVUI.temp = false; App.renderNav(); } }, delay || 0);
}
ACT.navfab = () => { clearTimeout(NAVUI.timer); NAVUI.temp = true; haptic(); const a = document.activeElement; if (isTextField(a)) a.blur(); App.renderNav(); };
// Tippen irgendwo anders: kurz eingeblendete Leiste wieder einklappen
document.addEventListener('pointerdown', e => {
  if (NAVUI.temp && !e.target.closest('#bottomnav')) { navCollapse(0); suppressNextClick(); }
}, true);

/* ---------- Reiter wechseln (Tippen oder Wischen) ---------- */
const TAB_ORDER = ['week', 'habits', 'projects'];
function switchTab(t, opts = {}) {
  if (t === App.tab || !TAB_ORDER.includes(t)) return;
  const dir = TAB_ORDER.indexOf(t) > TAB_ORDER.indexOf(App.tab) ? 1 : -1;
  const view = $('#view');
  App.tab = t; S.settings.lastTab = t; save(); W.panelOpen = false; haptic();
  view.getAnimations().forEach(a => a.cancel()); view.style.transform = '';
  App.render();
  const w = view.offsetWidth || innerWidth;
  const from = opts.swipe ? dir * w * .32 : dir * Math.min(70, w * .18);
  view.animate([{ transform: `translate3d(${from}px,0,0)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
    { duration: opts.swipe ? 340 : 380, easing: 'cubic-bezier(.22,1,.36,1)' });
}
(function () {
  const view = $('#view'); let g = null;
  const EXCL = 'input, textarea, [data-rte], .daytabs, #panel, #panelPull, .heat, .catchips, .badges, .icats, .lifted';
  const reset = () => { if (!g) return; const d = g.dx || 0; g = null; if (!d) { view.style.transform = ''; return; }
    view.animate([{ transform: `translate3d(${d}px,0,0)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.3,1.3,.5,1)' }); view.style.transform = ''; };
  view.addEventListener('touchstart', e => {
    g = null;
    if (e.touches.length !== 1 || LAYERS.length || (typeof SORT !== 'undefined' && SORT && (SORT.lifted || SORT.external))) return;
    if (e.target.closest(EXCL) || (W.panelOpen && App.tab === 'week')) return;
    const t = e.touches[0]; g = { x: t.clientX, y: t.clientY, lock: null, dx: 0, hist: [] };
  }, { passive: true });
  view.addEventListener('touchmove', e => {
    if (!g) return;
    if (typeof SORT !== 'undefined' && SORT && (SORT.lifted || SORT.external)) { reset(); return; }
    const t = e.touches[0]; const dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.lock) {
      if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
      g.lock = Math.abs(dx) > Math.abs(dy) * 1.6 ? 'x' : 'y';
      if (g.lock === 'y') { g = null; return; }
      g.x0 = t.clientX;
    }
    e.preventDefault();
    let d = t.clientX - g.x0;
    const next = TAB_ORDER[TAB_ORDER.indexOf(App.tab) + (d < 0 ? 1 : -1)];
    if (!next) d = d * .22; // am Rand: nur leicht nachgeben
    g.dx = d; g.next = next;
    g.hist.push([t.clientX, performance.now()]); if (g.hist.length > 5) g.hist.shift();
    view.style.transform = `translate3d(${d}px,0,0)`;
  }, { passive: false });
  view.addEventListener('touchend', () => {
    if (!g || g.lock !== 'x') { g = null; return; }
    const h = g.hist; let v = 0;
    if (h.length > 1) { const a = h[0], b = h[h.length - 1]; v = (b[0] - a[0]) / Math.max(1, b[1] - a[1]); }
    const w = view.offsetWidth || innerWidth; const d = g.dx;
    const go = g.next && (Math.abs(d) > w * .26 || (Math.abs(v) > .5 && Math.abs(d) > 50 && Math.sign(v) === Math.sign(d)));
    if (!go) { reset(); return; }
    const next = g.next; g = null;
    suppressNextClick();
    const out = view.animate([{ transform: `translate3d(${d}px,0,0)`, opacity: 1 }, { transform: `translate3d(${Math.sign(d) * w * .55}px,0,0)`, opacity: 0 }],
      { duration: 150, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    out.onfinish = () => { view.style.transform = ''; switchTab(next, { swipe: true }); if (NAVUI.temp) navCollapse(500); };
  });
  view.addEventListener('touchcancel', reset);
})();

/* ---------- Tageswechsel & Sichtbarkeit ---------- */
function checkDayChange() {
  const td = D.today();
  if (td !== App.day) { App.day = td; W.key = ''; W.initialized = false; carryOver(); App.render(); }
  else App.renderTop();
  checkFocusFinished();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkDayChange(); syncViewport(); if (S.settings.autoUpdate && UPD.reg) UPD.reg.update().catch(() => { }); } });
addEventListener('orientationchange', () => setTimeout(syncViewport, 300));

/* ---------- Updates ---------- */
const UPD = { reg: null, waiting: false, latest: null, status: '', applying: false };
function cmpVer(a, b) { const x = String(a || '0').split('.').map(Number), y = String(b || '0').split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; }
async function setupUpdates() {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  try { UPD.reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); } catch (e) { return; }
  const track = w => { if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) onUpdateReady(); }); };
  if (UPD.reg.waiting && navigator.serviceWorker.controller) onUpdateReady();
  UPD.reg.addEventListener('updatefound', () => track(UPD.reg.installing));
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (UPD.applying && !reloading) { reloading = true; saveNow(); location.reload(); } });
  if (S.settings.autoUpdate) UPD.reg.update().catch(() => { });
}
function onUpdateReady() {
  UPD.waiting = true; UPD.status = 'Update bereit zur Installation';
  if (S.settings.autoUpdate) applyUpdate();
  else toast('Ein Update für Wochenkompass ist verfügbar', 'Installieren', applyUpdate);
  refreshLayers();
}
function applyUpdate() {
  UPD.applying = true; saveNow();
  if (UPD.reg && UPD.reg.waiting) UPD.reg.waiting.postMessage('SKIP_WAITING');
  else location.reload();
}
async function checkForUpdate() {
  UPD.status = 'Suche nach Updates …'; refreshLayers();
  try {
    const txt = await (await fetch('sw.js?t=' + Date.now(), { cache: 'no-store' })).text();
    const m = txt.match(/VERSION = '([\d.]+)'/); UPD.latest = m ? m[1] : null;
  } catch (e) { UPD.status = 'Keine Verbindung – später erneut versuchen'; refreshLayers(); return; }
  if (UPD.reg) { try { await UPD.reg.update(); } catch (e) { } }
  if (UPD.latest && cmpVer(UPD.latest, APP_VERSION) > 0) { UPD.status = 'Version ' + UPD.latest + ' ist verfügbar'; UPD.available = true; }
  else { UPD.status = 'Du hast die neueste Version'; UPD.available = false; }
  refreshLayers();
}
setInterval(checkDayChange, 60000);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (S.settings.theme === 'system') App.applyTheme(); });
addEventListener('popstate', () => { closeTopLayer(); });

/* ---------- Start ---------- */
App.applyTheme();
// Einmalig Beispiele zum Ausprobieren anlegen (in den Einstellungen wieder entfernbar)
if (!S.demoSeeded) { S.demoSeeded = true; seedDemo(); save(); }
carryOver();
checkFocusFinished();
App.render();
syncViewport();
placeQA(true); kbDiag();
const INTRO = playIntro();
addEventListener('pageshow', e => { if (e.persisted) playIntro(); });
if (!S.seenVersion) { S.seenVersion = APP_VERSION; save(); }
else if (S.seenVersion !== APP_VERSION) { S.seenVersion = APP_VERSION; save(); setTimeout(openChangelog, INTRO ? 2000 : 600); }
S.unlocked = S.unlocked || unlockedIds();
setupUpdates();
// In der Home-Bildschirm-App darf das Dokument selbst nie verrutschen
addEventListener('scroll', () => { if (scrollY || scrollX) scrollTo(0, 0); }, { passive: true });
