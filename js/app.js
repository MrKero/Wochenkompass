/* ============ NextUp – App-Steuerung (Kopfzeile, Navigation, Theme, Start) ============ */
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
    morphInto(nav, `<div class="navpill" id="navpill"><span class="navthumb" id="navthumb"></span>
      <button class="${App.tab === 'week' ? 'on' : ''}" data-act="nav" data-t="week">${icon('calendar')}<span>Woche</span>${s.total ? `<span class="cnt">${s.done}/${s.total}</span>` : ''}</button>
      <button class="${App.tab === 'habits' ? 'on' : ''}" data-act="nav" data-t="habits">${icon('flame')}<span>Habits</span>${hs.length ? `<span class="cnt">${hd}/${hs.length}</span>` : ''}</button>
      <button class="${App.tab === 'projects' ? 'on' : ''}" data-act="nav" data-t="projects">${icon('projects')}<span>Projekte</span>${pc ? `<span class="cnt">${pc}</span>` : ''}</button></div>`, { flip: false, enter: false });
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
  const t = el.dataset.t; if (t === App.tab) return;
  App.tab = t; S.settings.lastTab = t; save(); W.panelOpen = false; haptic(); App.render();
  $('#view').firstElementChild && $('#view').firstElementChild.classList.add('fadein');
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

/* Tastatur: Die App schrumpft auf den sichtbaren Bereich und bleibt oben fest stehen.
   Das Dokument selbst wird nie verschoben – so springt nichts auf und ab. */
let lastVVH = 0;
function syncViewport() {
  const vv = window.visualViewport; const root = document.documentElement; const app = $('#app');
  const kb = !!vv && Math.max(innerHeight, maxVH) - vv.height > 140;
  if (scrollY || scrollX) scrollTo(0, 0);
  if (kb) {
    const h = Math.round(vv.height);
    if (h === lastVVH && document.body.classList.contains('kb-open')) return;
    lastVVH = h;
    root.style.setProperty('--app-h', h + 'px'); app.style.top = '0px'; app.style.height = h + 'px'; app.style.bottom = 'auto';
    $$('#layers > *').forEach(l => { l.style.top = '0px'; l.style.height = h + 'px'; l.style.bottom = 'auto'; });
  } else {
    lastVVH = 0;
    root.style.removeProperty('--app-h'); app.style.top = ''; app.style.height = ''; app.style.bottom = '';
    $$('#layers > *').forEach(l => { l.style.top = ''; l.style.height = ''; l.style.bottom = ''; });
  }
  document.body.classList.toggle('kb-open', kb);
}
if (window.visualViewport) { visualViewport.addEventListener('resize', () => { syncViewport(); App.renderNav(); }); visualViewport.addEventListener('scroll', syncViewport); }
addEventListener('resize', () => { syncViewport(); App.renderNav(); });
new MutationObserver(syncViewport).observe($('#layers'), { childList: true });
document.addEventListener('focusout', () => setTimeout(syncViewport, 60));
document.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('input, textarea')) { scrollTo(0, 0); requestAnimationFrame(syncViewport); } });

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
  else toast('Ein Update für NextUp ist verfügbar', 'Installieren', applyUpdate);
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
carryOver();
checkFocusFinished();
App.render();
syncViewport();
if (!S.seenVersion) { S.seenVersion = APP_VERSION; save(); }
else if (S.seenVersion !== APP_VERSION) { S.seenVersion = APP_VERSION; save(); setTimeout(openChangelog, 600); }
S.unlocked = S.unlocked || unlockedIds();
setupUpdates();
// In der Home-Bildschirm-App darf das Dokument selbst nie verrutschen
addEventListener('scroll', () => { if (scrollY || scrollX) scrollTo(0, 0); }, { passive: true });
