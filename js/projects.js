/* ============ NextUp – Projekte ============
   Projekte mit Fortschrittsring, Notiz, Überschriften, Aufgaben, Stichpunkten,
   aufklappbaren Aufgaben (Notiz, Checkliste, Wann, Deadline, Tags),
   Plus-Knopf zum Einfügen an jeder Stelle, Bereiche, Rückblick und Schnellsuche. */
'use strict';

const P = { pid: null, openId: null, editId: null, showDone: false, showArch: false, recent: new Set(), page: null, focus: null };
const PROJ_BLUE = '#4a8cff';

/* ---------- Daten ---------- */
function ensureProjectData() {
  ['projects', 'headings', 'pnotes', 'areas'].forEach(k => { if (!Array.isArray(S[k])) S[k] = []; });
}
ensureProjectData();
const byOrder = (a, b) => (a.order || 0) - (b.order || 0);
function findProject(id) { return S.projects.find(p => p.id === id); }
function findHeading(id) { return S.headings.find(h => h.id === id); }
function findPNote(id) { return S.pnotes.find(n => n.id === id); }
function projColor(p) { return (p && p.color) || PROJ_BLUE; }
function projTodos(pid) { return S.todos.filter(t => t.projectId === pid); }
function projProgress(pid) {
  const l = projTodos(pid); const d = l.filter(t => t.done).length;
  return { total: l.length, done: d, open: l.length - d, pct: l.length ? d / l.length : 0 };
}
function ringSvg(pct, color, done) {
  const C = 2 * Math.PI * 4.6;
  if (done) return `<svg class="pring" viewBox="0 0 24 24" style="color:${color}"><circle cx="12" cy="12" r="10.5" fill="currentColor" stroke="none"/><path d="m7.5 12.3 3 3 6-6.3" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return `<svg class="pring" viewBox="0 0 24 24" style="color:${color}"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/><circle class="pie" cx="12" cy="12" r="4.6" fill="none" stroke="currentColor" stroke-width="9.2" transform="rotate(-90 12 12)" style="stroke-dasharray:${(C * pct).toFixed(2)} ${C.toFixed(2)}"/></svg>`;
}
function fmtWhen(d) {
  const td = D.today(); const n = D.diff(td, d);
  if (n === 0) return 'Heute'; if (n === 1) return 'Morgen'; if (n === -1) return 'Gestern';
  if (n > 1 && n < 7) return WD_LONG[D.dow(d)];
  const x = D.parse(d); return x.getDate() + '. ' + MONTHS_SHORT[x.getMonth()];
}
function fmtDeadline(d) {
  const n = D.diff(D.today(), d);
  if (n < 0) return { t: (-n === 1 ? 'Seit gestern' : `Seit ${-n} Tagen`) + ' überfällig', c: 'over' };
  if (n === 0) return { t: 'Heute fällig', c: 'over' };
  if (n === 1) return { t: 'Morgen fällig', c: 'soon' };
  if (n < 7) return { t: `Noch ${n} Tage`, c: 'soon' };
  return { t: 'Fällig: ' + fmtWhen(d), c: '' };
}
function linkChips(text) {
  const urls = (text || '').match(/(https?:\/\/[^\s<]+|www\.[^\s<]+)/g); if (!urls) return '';
  return `<div class="linkchips">${urls.slice(0, 6).map(u => `<a class="chipx" href="${esc(u.startsWith('http') ? u : 'https://' + u)}" target="_blank" rel="noopener">${icon('globe')}<span>${esc(u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 34))}</span></a>`).join('')}</div>`;
}
function allTags() { return [...new Set(S.todos.flatMap(t => t.tags || []))].sort((a, b) => a.localeCompare(b)); }

/* Einträge eines Projekts in Anzeigereihenfolge (Überschriften nehmen ihre Einträge mit) */
function projectItems(pid) {
  const heads = S.headings.filter(h => h.projectId === pid && !h.archived).sort(byOrder);
  const todos = projTodos(pid); const notes = S.pnotes.filter(n => n.projectId === pid);
  const vis = t => !t.done || P.showDone || P.recent.has(t.id);
  const sec = hid => [
    ...todos.filter(t => (t.headingId || null) === hid && vis(t)).map(t => ({ type: 'todo', o: t })),
    ...notes.filter(n => (n.headingId || null) === hid).map(n => ({ type: 'note', o: n })),
  ].sort((a, b) => (a.o.porder || 0) - (b.o.porder || 0));
  const out = sec(null);
  heads.forEach(h => { out.push({ type: 'head', o: h }); out.push(...sec(h.id)); });
  return out;
}
/* Reihenfolge aus dem DOM übernehmen (nach Ziehen/Einfügen) */
function reorderFromDom(list) {
  let cur = null, i = 0;
  $$('[data-sk]', list).forEach(el => {
    const id = el.dataset.sk, ty = el.dataset.type; i++;
    if (ty === 'head') { const h = findHeading(id); if (h) h.order = i; cur = id; }
    else if (ty === 'todo') { const t = findTodo(id); if (t) { t.headingId = cur; t.porder = i; } }
    else if (ty === 'note') { const n = findPNote(id); if (n) { n.headingId = cur; n.porder = i; } }
  });
  save();
}

/* ---------- Übersicht (Reiter „Projekte“) ---------- */
function renderProjects(view) {
  const areas = S.areas.slice().sort(byOrder);
  const open = S.projects.filter(p => !p.done);
  const rowP = p => {
    const pr = projProgress(p.id); const dl = p.deadline ? fmtDeadline(p.deadline) : null;
    return `<div class="prow srt" data-sk="${p.id}" data-type="proj" data-key="${p.id}" data-act="pj-open" data-id="${p.id}">${ringSvg(pr.pct, projColor(p))}<span class="pt">${esc(p.title || 'Neues Projekt')}</span>${dl ? `<span class="pdl ${dl.c}">${icon('flag')}</span>` : ''}<span class="pc">${pr.open || ''}</span></div>`;
  };
  let list = open.filter(p => !p.areaId || !areas.some(a => a.id === p.areaId)).sort(byOrder).map(rowP).join('');
  areas.forEach(a => {
    list += `<div class="prow area srt" data-sk="${a.id}" data-type="area" data-key="${a.id}"><span class="aic">${icon('cube')}</span><span class="pt">${esc(a.title)}</span><button class="amore" data-act="area-more" data-id="${a.id}" data-nodrag>${icon('more')}</button></div>`;
    list += open.filter(p => p.areaId === a.id).sort(byOrder).map(rowP).join('');
  });
  const doneCount = S.projects.filter(p => p.done).length + S.todos.filter(t => t.done).length;
  const html = `
    <button class="qsearch" data-act="pj-search" data-key="qs">${icon('search')}<span>Schnellsuche</span></button>
    ${open.length || areas.length ? '' : `<div class="emptycard" data-key="pempty" style="margin-bottom:18px">${icon('projects', 'xl').replace('class="ic xl"', 'class="ic xl" style="width:56px;height:56px;color:var(--faint);stroke-width:1.5"')}<h3>Noch keine Projekte</h3><p>Ein Projekt ist ein großes Ziel mit vielen kleinen Schritten. Strukturiere es mit Überschriften, Aufgaben und Checklisten.</p><button class="bigbtn" data-act="pj-new">${icon('plus')}Neues Projekt</button></div>`}
    <div class="pjlist" id="pjlist" data-key="pjlist">${list}</div>
    <div class="psep" data-key="psep"></div>
    <button class="prow lb" data-act="pj-logbook" data-key="lb"><span class="aic" style="color:#34c759">${icon('bookCheck')}</span><span class="pt">Rückblick</span><span class="pc">${doneCount || ''}</span></button>`;
  const pv = $('#pview');
  if (pv) morphInto($('#pvin'), html);
  else {
    view.innerHTML = `<div class="pview fadein" id="pview"><div id="pvin">${html}</div></div><button class="magic main" data-act="pj-plus">${icon('plus')}<span class="chev">${icon('chevD')}</span></button>`;
  }
  makeSortable($('#pjlist'), {
    item: '.prow', isHead: el => el.dataset.type === 'area',
    onDrop: () => {
      let cur = null, i = 0;
      $$('#pjlist .prow').forEach(el => {
        i++;
        if (el.dataset.type === 'area') { const a = S.areas.find(x => x.id === el.dataset.sk); if (a) a.order = i; cur = el.dataset.sk; }
        else { const p = findProject(el.dataset.sk); if (p) { p.order = i; p.areaId = cur; } }
      });
      save(); App.refresh();
    },
    onMenu: el => el.dataset.type === 'area' ? areaMenu(el, el.dataset.sk) : projectRowMenu(el, el.dataset.sk),
  });
}
ACT['pj-open'] = el => openProject(el.dataset.id);
ACT['pj-new'] = () => newProject();
ACT['pj-plus'] = el => openMenu(el, [
  { label: 'Neues Projekt', icon: 'projects', sync: true, act: () => newProject() },
  { label: 'Neuer Bereich', icon: 'cube', act: () => newArea() },
]);
ACT['pj-search'] = () => openSearch();
ACT['pj-logbook'] = () => openLogbook();
ACT['area-more'] = el => areaMenu(el, el.dataset.id);

function newProject(areaId = null) {
  const p = { id: uid(), title: '', note: '', areaId, color: null, deadline: null, done: false, doneAt: null, createdAt: Date.now(), order: Date.now() };
  S.projects.push(p); save();
  openProject(p.id, { focusTitle: true });
}
function newArea() {
  promptSheet({ title: 'Neuer Bereich', label: 'Bereiche ordnen deine Projekte, z. B. „Studium“, „Arbeit“, „Zuhause“.', placeholder: 'Name des Bereichs', okLabel: 'Anlegen', onOk: v => { if (!v.trim()) return false; S.areas.push({ id: uid(), title: v.trim(), order: Date.now() }); save(); App.refresh(); } });
}
function areaMenu(el, id) {
  const a = S.areas.find(x => x.id === id); if (!a) return;
  openMenu(el, [
    { label: 'Projekt in diesem Bereich', icon: 'plus', sync: true, act: () => newProject(a.id) },
    { label: 'Umbenennen', icon: 'edit', act: () => promptSheet({ title: 'Bereich umbenennen', value: a.title, onOk: v => { if (!v.trim()) return false; a.title = v.trim(); save(); App.refresh(); } }) },
    { sep: 1 },
    { label: 'Bereich löschen', icon: 'trash', danger: true, act: () => confirmSheet({ title: 'Bereich löschen?', text: `„${a.title}“ wird gelöscht. Die Projekte darin bleiben erhalten.`, onOk: () => { S.projects.forEach(p => { if (p.areaId === a.id) p.areaId = null; }); S.areas = S.areas.filter(x => x !== a); save(); App.refresh(); } }) },
  ]);
}
function projectRowMenu(el, id) {
  const p = findProject(id); if (!p) return;
  openMenu(el, [
    { label: 'Öffnen', icon: 'arrowR', act: () => openProject(p.id) },
    { label: 'Projekt erledigen', icon: 'checkCircle', act: () => completeProject(p) },
    { label: 'In Bereich verschieben', icon: 'cube', act: () => areaPicker(p) },
    { label: 'Duplizieren', icon: 'copy', act: () => duplicateProject(p) },
    { sep: 1 },
    { label: 'Löschen', icon: 'trash', danger: true, act: () => deleteProject(p) },
  ]);
}

/* ---------- Projektseite ---------- */
function openProject(id, opts = {}) {
  const p = findProject(id); if (!p) return;
  P.pid = id; P.openId = null; P.editId = null; P.showDone = false; P.showArch = false; P.recent.clear();
  const page = openPage({
    title: '',
    right: `<button class="roundbtn glass" data-act="pjp-more">${icon('more', 'lg')}</button>`,
    left: `<button class="roundbtn glass" data-act="layer-close">${icon('chevL', 'lg')}</button>`,
    render: () => renderProjectPage(),
    onClose: () => { closeCardSilently(); P.page = null; P.pid = null; const pr = findProject(id); if (pr && !pr.title.trim()) pr.title = 'Neues Projekt'; save(); App.refresh(); },
  });
  P.page = page; page.isProject = true;
  page.el.classList.add('pjpage');
  page.el.insertAdjacentHTML('beforeend', `<button class="magic" id="pjMagic" aria-label="Neu">${icon('plus')}</button>
    <div class="ptoolbar"><button data-act="pt-move">${icon('arrowR')}<span>Verschieben</span></button><button data-act="pt-del" aria-label="Löschen">${icon('trash')}</button><button data-act="pt-more" aria-label="Mehr">${icon('more')}</button></div>`);
  renderProjectPage();
  if (opts.openTodo) setTimeout(() => setOpen(opts.openTodo), 350);
  // Kompakter Titel oben beim Scrollen
  page.body.addEventListener('scroll', () => page.el.classList.toggle('scrolled', page.body.scrollTop > 110), { passive: true });
  attachMagic(page);
  if (opts.focusTitle) { const t = $('.pj-title', page.body); if (t) t.focus(); }
}
function renderProjectPage() {
  const page = P.page; const p = findProject(P.pid); if (!page || !p) return;
  const c = projColor(p); const pr = projProgress(p.id);
  page.el.style.setProperty('--pc', c);
  $('.ph .title', page.el).innerHTML = `<span class="ctitle">${ringSvg(pr.pct, c, p.done)}<b>${esc(p.title || 'Neues Projekt')}</b></span>`;
  const items = projectItems(p.id);
  const doneN = projTodos(p.id).filter(t => t.done).length;
  const arch = S.headings.filter(h => h.projectId === p.id && h.archived);
  const chips = [];
  if (p.deadline) { const dl = fmtDeadline(p.deadline); chips.push(`<button class="chipx ${dl.c}" data-act="pjp-deadline">${icon('flag')}${dl.t}</button>`); }
  const area = p.areaId && S.areas.find(a => a.id === p.areaId);
  if (area) chips.push(`<button class="chipx" data-act="pjp-area">${icon('cube')}${esc(area.title)}</button>`);
  const html = `<div class="pjhead ${P.openId ? 'dimmed' : ''}" data-key="pjhead">
      <div class="pjtitle-row"><button class="pring-btn" data-act="pjp-ring" aria-label="Projekt erledigen">${ringSvg(pr.pct, c, p.done)}</button>
      <textarea class="pj-title" rows="1" placeholder="Neues Projekt" data-inp="pj-title" enterkeyhint="done" data-enter="blur">${esc(p.title)}</textarea>
      <button class="pj-dots" data-act="pjp-more">${icon('more')}</button></div>
      <textarea class="pj-note" rows="1" placeholder="Notizen" data-inp="pj-note">${esc(p.note)}</textarea>
      ${chips.length ? `<div class="chiprow">${chips.join('')}</div>` : ''}
    </div>
    <div class="plist ${P.openId ? 'dim' : ''}" id="plist" data-key="plist">${items.map(it => itemHtml(it, c)).join('')}</div>
    ${!items.length ? `<div class="pempty" data-key="pempty">${icon('plusCircle')}<div>Tippe auf <b>+</b> für eine neue Aufgabe.<br>Zieh das <b>+</b> an eine Stelle, um dort etwas einzufügen –<br>ganz nach links für eine Überschrift, ganz nach rechts für einen Stichpunkt.</div></div>` : ''}
    <div class="pfootx ${P.openId ? 'dimmed' : ''}" data-key="pfoot">
      ${doneN ? `<button class="linkbtn" data-act="pjp-showdone">${P.showDone ? 'Erledigte ausblenden' : `${doneN} erledigte ${doneN === 1 ? 'Aufgabe' : 'Aufgaben'} anzeigen`}</button>` : ''}
      ${arch.length ? `<button class="linkbtn" data-act="pjp-showarch">${P.showArch ? 'Archivierte Überschriften ausblenden' : `${arch.length} archivierte ${arch.length === 1 ? 'Überschrift' : 'Überschriften'}`}</button>` : ''}
      ${P.showArch ? arch.map(h => `<div class="archrow">${icon('archive')}<span>${esc(h.title)}</span><button class="restore" data-act="ph-unarch" data-id="${h.id}">Wiederherstellen</button></div>`).join('') : ''}
    </div>`;
  morphInto(page.body, html);
  autosizeAll(page.body);
  makeSortable($('#plist', page.body), {
    item: '.srt', isHead: el => el.dataset.type === 'head',
    canStart: () => !P.openId && !P.editId,
    onDrop: () => { reorderFromDom($('#plist', page.body)); renderProjectPage(); },
    onMenu: el => itemMenu(el),
  });
  const cl = $('.clist', page.body);
  if (cl) makeSortable(cl, { item: '.crow', handle: '.drag-h', handleOnly: true, onDrop: () => { const t = findTodo(P.openId); if (!t) return; const ids = $$('.crow', cl).map(r => r.dataset.ck); t.checklist.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)); save(); } });
  page.el.classList.toggle('card-open', !!P.openId);
  if (P.focus) { const f = $(P.focus, page.body); P.focus = null; if (f) { f.focus(); if (f.setSelectionRange) { const l = f.value.length; f.setSelectionRange(l, l); } } }
}
function autosize(t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
function autosizeAll(root) { $$('textarea.pj-title, textarea.pj-note, textarea.pt-note, textarea.pt-title', root).forEach(autosize); }

function itemHtml(it, c) {
  const o = it.o;
  if (it.type === 'head') {
    const editing = P.editId === o.id;
    return `<div class="phead srt" data-sk="${o.id}" data-type="head" data-key="${o.id}">${editing
      ? `<input class="phead-in" value="${esc(o.title)}" placeholder="Neue Überschrift" data-inp="ph-title" data-id="${o.id}" data-enter="blur" enterkeyhint="done">`
      : `<span class="phead-t" data-act="ph-edit" data-id="${o.id}">${esc(o.title || 'Neue Überschrift')}</span>`}<button class="phead-more" data-act="ph-more" data-id="${o.id}" data-nodrag>${icon('more')}</button></div>`;
  }
  if (it.type === 'note') {
    const editing = P.editId === o.id;
    return `<div class="pnote srt" data-sk="${o.id}" data-type="note" data-key="${o.id}"><span class="bul"></span>${editing
      ? `<input class="pnote-in" value="${esc(o.text)}" placeholder="Stichpunkt" data-inp="pn-text" data-id="${o.id}" data-enter="pn-enter" enterkeyhint="next">`
      : `<span class="pnote-t" data-act="pn-edit" data-id="${o.id}">${linkify(o.text) || '<i>Stichpunkt</i>'}</span>`}</div>`;
  }
  return P.openId === o.id ? openTodoHtml(o) : ptodoHtml(o);
}
function todoMetaBits(t, inProject) {
  const bits = [];
  if (t.date && inProject) { const today = t.date === D.today(); bits.push(`<span class="m ${today ? 'today' : ''}">${icon(today ? 'starFill' : 'calendar')}${fmtWhen(t.date)}</span>`); }
  if (t.deadline) { const dl = fmtDeadline(t.deadline); bits.push(`<span class="m dl ${dl.c}">${icon('flag')}${dl.t}</span>`); }
  (t.tags || []).forEach(g => bits.push(`<span class="m tagm">${esc(g)}</span>`));
  return bits;
}
function ptodoHtml(t) {
  const cl = t.checklist || []; const cd = cl.filter(x => x.done).length;
  const ind = [];
  if (t.note) ind.push(icon('file', 'xs'));
  if (cl.length) ind.push(`<span class="clc">${icon('list', 'xs')}${cd}/${cl.length}</span>`);
  if (t.prio) ind.push(`<span class="pflag">${icon('flag', 'xs')}</span>`);
  const meta = todoMetaBits(t, true);
  return `<div class="ptodo srt ${t.done ? 'done' : ''}" data-sk="${t.id}" data-type="todo" data-key="${t.id}">
    <button class="pcb" data-act="pt-check" data-id="${t.id}" aria-label="Abhaken">${icon('check')}</button>
    <div class="ptx" data-act="pt-open" data-id="${t.id}"><div class="ptl"><span class="t">${t.title ? richText(t.title) : 'Neue Aufgabe'}</span>${ind.length ? `<span class="ind">${ind.join('')}</span>` : ''}</div>${meta.length ? `<div class="pmeta">${meta.join('')}</div>` : ''}</div>
  </div>`;
}
function openTodoHtml(t) {
  const cl = t.checklist || [];
  const chips = [];
  if (t.date) { const today = t.date === D.today(); chips.push(`<button class="chipx ${today ? 'today' : ''}" data-act="pt-when">${icon(today ? 'starFill' : 'calendar')}${fmtWhen(t.date)}<span class="x" data-act="pt-when-clear">${icon('x')}</span></button>`); }
  if (t.deadline) { const dl = fmtDeadline(t.deadline); chips.push(`<button class="chipx ${dl.c}" data-act="pt-deadline">${icon('flag')}${dl.t}<span class="x" data-act="pt-deadline-clear">${icon('x')}</span></button>`); }
  (t.tags || []).forEach(g => chips.push(`<button class="chipx tagc" data-act="pt-tags">${icon('tag')}${esc(g)}</button>`));
  const tools = [];
  if (!t.date) tools.push(`<button data-act="pt-when" aria-label="Wann">${icon('calgrid')}</button>`);
  if (!(t.tags || []).length) tools.push(`<button data-act="pt-tags" aria-label="Tags">${icon('tag')}</button>`);
  if (!cl.length) tools.push(`<button data-act="ck-add" aria-label="Checkliste">${icon('list')}</button>`);
  if (!t.deadline) tools.push(`<button data-act="pt-deadline" aria-label="Deadline">${icon('flag')}</button>`);
  return `<div class="ptodo open ${t.done ? 'done' : ''}" data-sk="${t.id}" data-type="todo" data-key="${t.id}">
    <div class="ptop"><button class="pcb" data-act="pt-check" data-id="${t.id}">${icon('check')}</button>
      <div class="ptw"><textarea class="pt-title" rows="1" placeholder="Neue Aufgabe" data-inp="pt-title" data-enter="pt-title-enter" enterkeyhint="next" data-links>${esc(linkToEdit(t.title))}</textarea></div></div>
    <div class="pbody2">
      <div><textarea class="pt-note" rows="1" placeholder="Notizen" data-inp="pt-note" data-links>${esc(linkToEdit(t.note || ''))}</textarea></div>
      ${linkChips(t.note)}
      ${cl.length ? `<div class="clist">${cl.map(c => `<div class="crow ${c.done ? 'done' : ''}" data-ck="${c.id}" data-key="c${c.id}"><button class="ccb" data-act="ck-toggle" data-cid="${c.id}">${icon('check')}</button><input value="${esc(c.text)}" placeholder="" data-inp="ck-text" data-cid="${c.id}" data-enter="ck-enter" enterkeyhint="next" data-ckin="${c.id}"><span class="drag-h">${icon('grip')}</span></div>`).join('')}</div>` : ''}
      <div class="pfoot2">${chips.length ? `<div class="chiprow">${chips.join('')}</div>` : '<span></span>'}<div class="ptools">${tools.join('')}</div></div>
    </div>
  </div>`;
}

/* Aufklappen / Zuklappen mit weicher Höhenanimation */
function animH(el, h0) {
  if (!el || !h0) return;
  const h1 = el.offsetHeight; if (Math.abs(h1 - h0) < 2) return;
  el.style.overflow = 'hidden';
  el.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 340, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = () => { el.style.overflow = ''; };
}
function setOpen(id, focusSel) {
  const page = P.page; if (!page) return;
  const prev = P.openId; if (prev === id) return;
  const q = k => k && page.body.querySelector(`.ptodo[data-key="${k}"]`);
  const e0 = q(id), p0 = q(prev);
  const h0 = e0 ? e0.offsetHeight : 0, hp = p0 ? p0.offsetHeight : 0;
  if (prev) cleanupTodo(prev);
  P.openId = id; P.editId = null;
  if (focusSel) P.focus = focusSel;
  renderProjectPage();
  const e1 = q(id); if (e1) { animH(e1, h0); setTimeout(() => ensureVisible(e1), 60); }
  const p1 = q(prev); if (p1) animH(p1, hp);
  App.refresh();
}
function ensureVisible(el) {
  const sc = P.page && P.page.body; if (!sc || !el) return;
  const r = el.getBoundingClientRect(), s = sc.getBoundingClientRect();
  if (r.top < s.top + 70) sc.scrollBy({ top: r.top - s.top - 80, behavior: 'smooth' });
  else if (r.bottom > s.bottom - 110) sc.scrollBy({ top: Math.min(r.bottom - s.bottom + 120, r.top - s.top - 80), behavior: 'smooth' });
}
function cleanupTodo(id) {
  const t = findTodo(id); if (!t) return;
  if (!plainText(t.title).trim() && !(t.note || '').trim() && !(t.checklist || []).some(c => c.text.trim())) { S.todos = S.todos.filter(x => x !== t); }
  else { t.title = t.title.trim() || 'Neue Aufgabe'; if (t.checklist) t.checklist = t.checklist.filter(c => c.text.trim()); }
  save();
}
function closeCardSilently() { if (P.openId) { cleanupTodo(P.openId); P.openId = null; } }
/* Tippen neben die geöffnete Aufgabe schließt sie (läuft vor allen anderen Klicks) */
window.addEventListener('click', e => {
  if (!P.page || !P.openId || !P.page.el.isConnected) return;
  if (!P.page.body.contains(e.target)) return;
  if (e.target.closest('.ptodo.open')) return;
  e.stopPropagation(); e.preventDefault(); setOpen(null);
}, true);

/* ---------- Aktionen in der Projektseite ---------- */
CHG['pj-title'] = el => { const p = findProject(P.pid); if (!p) return; p.title = el.value.replace(/\n/g, ' '); autosize(el); save(); const b = $('.ph .title b', P.page.el); if (b) b.textContent = p.title || 'Neues Projekt'; };
CHG['pj-note'] = el => { const p = findProject(P.pid); if (!p) return; p.note = el.value; autosize(el); save(); };
ACT.blur = el => el.blur();
ACT['pjp-ring'] = el => {
  const p = findProject(P.pid); if (!p) return;
  if (p.done) { p.done = false; p.doneAt = null; save(); renderProjectPage(); return; }
  const pr = projProgress(p.id);
  if (pr.open === 0) { completeProject(p); return; }
  openMenu(el, [
    { label: `Projekt erledigen (${pr.open} offene Aufgaben mit abhaken)`, icon: 'checkCircle', act: () => completeProject(p) },
    { label: 'Abbrechen', icon: 'x', act: () => { } },
  ]);
};
ACT['pjp-more'] = el => {
  const p = findProject(P.pid); if (!p) return;
  openMenu(el, [
    { label: 'Projekt erledigen', icon: 'checkCircle', act: () => completeProject(p) },
    { label: p.deadline ? 'Deadline ändern' : 'Deadline hinzufügen', icon: 'flag', act: () => deadlineSheet(p.deadline, v => { p.deadline = v; save(); renderProjectPage(); }) },
    { label: 'Farbe', icon: 'palette', act: () => colorSheet(p) },
    { label: 'In Bereich verschieben', icon: 'cube', act: () => areaPicker(p) },
    { sep: 1 },
    { label: 'Überschrift hinzufügen', icon: 'heading', sync: true, act: () => insertItemAt(null, 'head') },
    { label: 'Stichpunkt hinzufügen', icon: 'dot', sync: true, act: () => insertItemAt(null, 'note') },
    { label: P.showDone ? 'Erledigte ausblenden' : 'Erledigte anzeigen', icon: 'checkCircle', act: () => { P.showDone = !P.showDone; renderProjectPage(); } },
    { sep: 1 },
    { label: 'Duplizieren', icon: 'copy', act: () => duplicateProject(p) },
    { label: 'Teilen', icon: 'share', act: () => shareText(projectAsText(p)) },
    { label: 'Löschen', icon: 'trash', danger: true, act: () => deleteProject(p) },
  ]);
};
ACT['pjp-deadline'] = () => { const p = findProject(P.pid); deadlineSheet(p.deadline, v => { p.deadline = v; save(); renderProjectPage(); }); };
ACT['pjp-area'] = () => areaPicker(findProject(P.pid));
ACT['pjp-showdone'] = () => { P.showDone = !P.showDone; renderProjectPage(); };
ACT['pjp-showarch'] = () => { P.showArch = !P.showArch; renderProjectPage(); };

ACT['pt-open'] = el => setOpen(el.dataset.id, '.ptodo.open .pt-title');
ACT['pt-check'] = el => {
  const t = findTodo(el.dataset.id); if (!t) return;
  t.done = !t.done; t.doneAt = t.done ? Date.now() : null; save(); pop(el);
  const row = el.closest('.ptodo'); if (row) row.classList.toggle('done', t.done);
  if (t.done) {
    haptic(); burstAt(el, [projColor(findProject(t.projectId)), '#fff']); checkAchievementsSoon();
    if (P.openId !== t.id && !P.showDone) {
      P.recent.add(t.id);
      setTimeout(() => {
        P.recent.delete(t.id); const r = P.page && $(`.ptodo[data-key="${t.id}"]`, P.page.body);
        if (r && t.done && !P.showDone && P.openId !== t.id) animateOut(r, () => renderProjectPage()); else renderProjectPage();
      }, 1400);
    }
  }
  renderProjectPage(); App.refresh();
};
CHG['pt-title'] = el => { const t = findTodo(P.openId); if (!t) return; t.title = editToLink(el.value.replace(/\n/g, ' ')); autosize(el); save(); };
ACT['pt-title-enter'] = () => { const n = $('.ptodo.open .pt-note', P.page.body); if (n) n.focus(); };
CHG['pt-note'] = el => { const t = findTodo(P.openId); if (!t) return; t.note = editToLink(el.value); autosize(el); save(); };
ACT['pt-when'] = el => { const t = findTodo(P.openId); if (t) whenSheet(t.date, v => { t.date = v; save(); renderProjectPage(); App.refresh(); }); };
ACT['pt-when-clear'] = (el, e) => { e.stopPropagation(); const t = findTodo(P.openId); if (t) { t.date = null; save(); renderProjectPage(); App.refresh(); } };
ACT['pt-deadline'] = () => { const t = findTodo(P.openId); if (t) deadlineSheet(t.deadline, v => { t.deadline = v; save(); renderProjectPage(); App.refresh(); }); };
ACT['pt-deadline-clear'] = (el, e) => { e.stopPropagation(); const t = findTodo(P.openId); if (t) { t.deadline = null; save(); renderProjectPage(); App.refresh(); } };
ACT['pt-tags'] = () => { const t = findTodo(P.openId); if (t) tagsSheet(t, () => { renderProjectPage(); App.refresh(); }); };
ACT['pt-move'] = () => { const t = findTodo(P.openId); if (t) moveTodoSheet(t); };
ACT['pt-del'] = () => {
  const id = P.openId; const t = findTodo(id); if (!t) return;
  P.openId = null; renderProjectPage(); deleteTodo(id);
};
ACT['pt-more'] = el => {
  const t = findTodo(P.openId); if (!t) return;
  openMenu(el, [
    { label: t.date === D.today() ? 'Aus „Heute“ entfernen' : 'Für heute einplanen', icon: 'starFill', act: () => { t.date = t.date === D.today() ? null : D.today(); save(); renderProjectPage(); App.refresh(); } },
    { label: t.prio ? 'Priorität entfernen' : 'Als Priorität markieren', icon: 'flag', act: () => { t.prio = !t.prio; save(); renderProjectPage(); } },
    { label: 'Fokus starten', icon: 'focus', act: () => openFocus(t.id) },
    { label: 'Duplizieren', icon: 'copy', act: () => { const c = JSON.parse(JSON.stringify(t)); c.id = uid(); c.porder = (t.porder || 0) + .5; (c.checklist || []).forEach(x => { x.id = uid(); }); S.todos.push(c); save(); renderProjectPage(); } },
    { label: 'Teilen', icon: 'share', act: () => shareText(t.title + (t.note ? '\n\n' + t.note : '') + ((t.checklist || []).length ? '\n\n' + t.checklist.map(c => (c.done ? '☑ ' : '☐ ') + c.text).join('\n') : '')) },
  ]);
};

/* Checkliste */
ACT['ck-add'] = () => {
  const t = findTodo(P.openId); if (!t) return;
  t.checklist = t.checklist || []; const c = { id: uid(), text: '', done: false }; t.checklist.push(c); save();
  P.focus = `[data-ckin="${c.id}"]`; renderProjectPage();
};
ACT['ck-toggle'] = el => {
  const t = findTodo(P.openId); if (!t) return; const c = (t.checklist || []).find(x => x.id === el.dataset.cid); if (!c) return;
  c.done = !c.done; save(); pop(el); if (c.done) haptic(); renderProjectPage();
};
CHG['ck-text'] = el => { const t = findTodo(P.openId); if (!t) return; const c = (t.checklist || []).find(x => x.id === el.dataset.cid); if (c) { c.text = el.value; save(); } };
ACT['ck-enter'] = el => {
  const t = findTodo(P.openId); if (!t) return;
  const i = t.checklist.findIndex(x => x.id === el.dataset.cid);
  if (!t.checklist[i].text.trim()) { t.checklist.splice(i, 1); save(); renderProjectPage(); return; }
  const c = { id: uid(), text: '', done: false }; t.checklist.splice(i + 1, 0, c); save();
  P.focus = `[data-ckin="${c.id}"]`; renderProjectPage();
};
document.addEventListener('keydown', e => {
  if (e.key !== 'Backspace') return;
  const el = e.target.closest && e.target.closest('[data-ckin]'); if (!el || el.value) return;
  const t = findTodo(P.openId); if (!t) return;
  const i = t.checklist.findIndex(x => x.id === el.dataset.cid); if (i < 0) return;
  e.preventDefault(); t.checklist.splice(i, 1); save();
  const prev = t.checklist[i - 1]; P.focus = prev ? `[data-ckin="${prev.id}"]` : '.ptodo.open .pt-note';
  renderProjectPage();
});

/* Überschriften & Stichpunkte bearbeiten */
ACT['ph-edit'] = el => { P.editId = el.dataset.id; P.focus = '.phead-in'; renderProjectPage(); };
CHG['ph-title'] = el => { const h = findHeading(el.dataset.id); if (h) { h.title = el.value; save(); } };
ACT['pn-edit'] = (el, e) => { if (e.target.closest('a')) return; P.editId = el.dataset.id; P.focus = '.pnote-in'; renderProjectPage(); };
CHG['pn-text'] = el => { const n = findPNote(el.dataset.id); if (n) { n.text = el.value; save(); } };
ACT['pn-enter'] = el => { const n = findPNote(el.dataset.id); if (!n) return; if (!n.text.trim()) { el.blur(); return; } const nn = { id: uid(), projectId: n.projectId, headingId: n.headingId, porder: (n.porder || 0) + .5, text: '' }; S.pnotes.push(nn); save(); P.editId = nn.id; P.focus = '.pnote-in'; renderProjectPage(); };
document.addEventListener('focusout', e => {
  const el = e.target; if (!P.page || !el.matches || !el.matches('.phead-in, .pnote-in')) return;
  setTimeout(() => {
    if (document.activeElement && document.activeElement.matches && document.activeElement.matches('.phead-in, .pnote-in')) return;
    const id = el.dataset.id;
    const h = findHeading(id); if (h && !h.title.trim()) h.title = 'Neue Überschrift';
    const n = findPNote(id); if (n && !n.text.trim()) S.pnotes = S.pnotes.filter(x => x !== n);
    if (P.editId === id) P.editId = null;
    save(); renderProjectPage();
  }, 30);
});
ACT['ph-more'] = el => headMenu(el, findHeading(el.dataset.id));
ACT['ph-unarch'] = el => { const h = findHeading(el.dataset.id); if (h) { h.archived = false; projTodos(h.projectId).forEach(t => { if (t.headingId === h.id && t.archivedWith) { t.archivedWith = false; } }); save(); renderProjectPage(); } };

function itemMenu(el) {
  const ty = el.dataset.type, id = el.dataset.sk;
  if (ty === 'head') return headMenu(el, findHeading(id));
  if (ty === 'note') {
    const n = findPNote(id);
    return openMenu(el, [
      { label: 'Bearbeiten', icon: 'edit', sync: true, act: () => { P.editId = id; P.focus = '.pnote-in'; renderProjectPage(); } },
      { label: 'In Aufgabe umwandeln', icon: 'checkCircle', act: () => { const t = newTodo(n.text || 'Neue Aufgabe', null, { projectId: n.projectId, headingId: n.headingId, porder: n.porder }); S.pnotes = S.pnotes.filter(x => x !== n); save(); renderProjectPage(); } },
      { sep: 1 },
      { label: 'Löschen', icon: 'trash', danger: true, act: () => animateOut(el, () => { S.pnotes = S.pnotes.filter(x => x !== n); save(); renderProjectPage(); }) },
    ]);
  }
  const t = findTodo(id); if (!t) return;
  openMenu(el, [
    { label: 'Öffnen', icon: 'edit', act: () => setOpen(id) },
    { label: t.done ? 'Als offen markieren' : 'Erledigt', icon: 'check', act: () => { t.done = !t.done; t.doneAt = t.done ? Date.now() : null; save(); renderProjectPage(); App.refresh(); } },
    { label: t.date === D.today() ? 'Aus „Heute“ entfernen' : 'Für heute einplanen', icon: 'starFill', act: () => { t.date = t.date === D.today() ? null : D.today(); save(); renderProjectPage(); App.refresh(); } },
    { label: 'Wann …', icon: 'calgrid', act: () => whenSheet(t.date, v => { t.date = v; save(); renderProjectPage(); App.refresh(); }) },
    { label: 'Deadline …', icon: 'flag', act: () => deadlineSheet(t.deadline, v => { t.deadline = v; save(); renderProjectPage(); }) },
    { label: 'Verschieben …', icon: 'arrowR', act: () => moveTodoSheet(t) },
    { label: 'Duplizieren', icon: 'copy', act: () => { const c = JSON.parse(JSON.stringify(t)); c.id = uid(); c.porder = (t.porder || 0) + .5; (c.checklist || []).forEach(x => { x.id = uid(); }); S.todos.push(c); save(); renderProjectPage(); } },
    { sep: 1 },
    { label: 'Löschen', icon: 'trash', danger: true, act: () => deleteTodo(id) },
  ]);
}
function headMenu(el, h) {
  if (!h) return;
  openMenu(el, [
    { label: 'Archivieren', icon: 'archive', act: () => {
      const r = $(`.phead[data-key="${h.id}"]`, P.page.body);
      const go = () => { h.archived = true; projTodos(h.projectId).forEach(t => { if (t.headingId === h.id && !t.done) { t.done = true; t.doneAt = Date.now(); t.archivedWith = true; } }); save(); renderProjectPage(); App.refresh(); toast('Überschrift archiviert', 'Rückgängig', () => { h.archived = false; projTodos(h.projectId).forEach(t => { if (t.archivedWith && t.headingId === h.id) { t.done = false; t.doneAt = null; t.archivedWith = false; } }); save(); renderProjectPage(); App.refresh(); }); };
      r ? animateOut(r, go) : go();
    } },
    { sep: 1 },
    { label: 'Umbenennen', icon: 'edit', sync: true, act: () => { P.editId = h.id; P.focus = '.phead-in'; renderProjectPage(); } },
    { label: 'Aufgabe darunter einfügen', icon: 'plus', sync: true, act: () => insertAfterHeading(h, 'todo') },
    { label: 'Stichpunkt darunter einfügen', icon: 'dot', sync: true, act: () => insertAfterHeading(h, 'note') },
    { label: 'Verschieben', icon: 'arrowR', act: () => moveHeadingSheet(h) },
    { label: 'Duplizieren', icon: 'copy', act: () => duplicateHeading(h, h.projectId) },
    { label: 'In Projekt umwandeln', icon: 'projects', act: () => headingToProject(h) },
    { sep: 1 },
    { label: 'Löschen', icon: 'trash', danger: true, act: () => {
      const cnt = projTodos(h.projectId).filter(t => t.headingId === h.id).length;
      const del = () => { S.todos = S.todos.filter(t => t.headingId !== h.id); S.pnotes = S.pnotes.filter(n => n.headingId !== h.id); S.headings = S.headings.filter(x => x !== h); save(); renderProjectPage(); App.refresh(); };
      if (!cnt) del(); else confirmSheet({ title: 'Überschrift löschen?', text: `„${h.title}“ und ${plural(cnt, 'Aufgabe', 'Aufgaben')} darunter werden gelöscht.`, onOk: del });
    } },
  ]);
}

/* Neues Element an einer Stelle einfügen */
function createItem(kind, pid) {
  if (kind === 'head') { const h = { id: uid(), projectId: pid, title: '', order: 0, archived: false }; S.headings.push(h); return { id: h.id, type: 'head' }; }
  if (kind === 'note') { const n = { id: uid(), projectId: pid, headingId: null, porder: 0, text: '' }; S.pnotes.push(n); return { id: n.id, type: 'note' }; }
  const t = newTodo('', null, { projectId: pid, headingId: null, porder: 0, checklist: [], tags: [], deadline: null });
  return { id: t.id, type: 'todo' };
}
function startEditing(it) {
  if (it.type === 'todo') { P.openId = null; setOpen(it.id, '.ptodo.open .pt-title'); return; }
  P.editId = it.id; P.focus = it.type === 'head' ? '.phead-in' : '.pnote-in'; renderProjectPage();
  const el = $(`[data-key="${it.id}"]`, P.page.body); if (el) ensureVisible(el);
}
/* ref = Element, vor dem eingefügt wird (null = ans Ende der Liste) */
function insertItemAt(ref, kind, phEl) {
  const p = findProject(P.pid); if (!p) return;
  closeCardSilently();
  const it = createItem(kind, p.id);
  const list = $('#plist', P.page.body);
  const marker = document.createElement('div'); marker.dataset.sk = it.id; marker.dataset.type = it.type;
  if (phEl && phEl.parentNode) phEl.replaceWith(marker); else if (ref) list.insertBefore(marker, ref); else list.appendChild(marker);
  reorderFromDom(list); marker.remove(); save(); haptic();
  startEditing(it);
}
function insertAfterHeading(h, kind) {
  const el = $(`.phead[data-key="${h.id}"]`, P.page.body);
  insertItemAt(el ? el.nextElementSibling : null, kind);
}
/* Plus-Knopf: Tippen = neue Aufgabe, Halten & Ziehen = an beliebiger Stelle einfügen, zurück aufs × = abbrechen */
function attachMagic(page) {
  const btn = $('#pjMagic', page.el); let st = null;
  btn.addEventListener('pointerdown', e => { st = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }; btn.classList.add('press'); try { btn.setPointerCapture(e.pointerId); } catch (x) { } });
  btn.addEventListener('pointermove', e => {
    if (!st || st.moved || e.pointerId !== st.id) return;
    if (Math.hypot(e.clientX - st.x, e.clientY - st.y) > 10) {
      st.moved = true; btn.classList.remove('press'); btn.classList.add('dragging');
      try { btn.releasePointerCapture(e.pointerId); } catch (x) { }
      closeCardSilently(); P.editId = null; renderProjectPage();
      const br = btn.getBoundingClientRect();
      externalDrag(e, $('#plist', page.body), {
        listEl: $('#plist', page.body), item: '.srt', isHead: el => el.dataset.type === 'head',
        cancelAt: { x: br.left + br.width / 2, y: br.top + br.height / 2 },
        onCancel: () => { btn.classList.remove('dragging'); },
        onDrop: (ph, kind) => { btn.classList.remove('dragging'); insertItemAt(null, kind, ph); },
      });
    }
  });
  btn.addEventListener('pointerup', e => {
    btn.classList.remove('press');
    if (st && !st.moved) {
      // Neue Aufgabe am Ende des Bereichs ohne Überschrift (oben)
      const list = $('#plist', page.body); const firstHead = $('.phead', list);
      insertItemAt(firstHead, 'todo');
    }
    st = null;
  });
  btn.addEventListener('pointercancel', () => { btn.classList.remove('press'); st = null; });
}

/* ---------- Sheets: Wann, Deadline, Tags, Verschieben, Farbe, Bereich ---------- */
function dayChoiceSheet({ title, value, onPick, kind }) {
  const td = D.today(); const ws = D.weekStart(td);
  const opts = [['Heute', td, 'starFill'], ['Morgen', D.add(td, 1), 'sunrise']];
  for (let i = 2; i < 7; i++) { const d = D.add(td, i); opts.push([WD_LONG[D.dow(d)] + ', ' + D.short(d), d, 'calendar']); }
  opts.push(['Nächste Woche (Montag)', D.add(ws, 7), 'arrowR']);
  openSheet({
    title, full: false, grab: true,
    render(body, obj) {
      body.innerHTML = `<div class="group">${opts.map(([l, d, ic]) => `<button class="srow" data-d="${d}">${icon(ic)}<div class="lbl">${l}</div>${value === d ? icon('check') : ''}</button>`).join('')}
        <div class="srow">${icon('calgrid')}<div class="lbl">Datum wählen</div><input type="date" id="dc-date" value="${value || ''}"></div></div>
        ${kind === 'when' ? '<p class="helper">Mit einem Datum erscheint die Aufgabe an diesem Tag auch in deiner Woche.</p>' : '<p class="helper">Die Deadline wird rot angezeigt, sobald sie näher rückt.</p>'}
        ${value ? `<div style="height:12px"></div><button class="bigbtn danger" data-role="clear">${icon('x')}Entfernen</button>` : ''}`;
      body.onclick = e => {
        const b = e.target.closest('button[data-d]'); if (b) { closeLayer(obj); onPick(b.dataset.d); return; }
        if (e.target.closest('[data-role=clear]')) { closeLayer(obj); onPick(null); }
      };
      $('#dc-date', body).onchange = e => { if (e.target.value) { closeLayer(obj); onPick(e.target.value); } };
    },
  });
}
function whenSheet(value, cb) { dayChoiceSheet({ title: 'Wann?', value, onPick: cb, kind: 'when' }); }
function deadlineSheet(value, cb) { dayChoiceSheet({ title: 'Deadline', value, onPick: cb, kind: 'deadline' }); }
function tagsSheet(t, cb) {
  t.tags = t.tags || [];
  openSheet({
    title: 'Tags', full: false, grab: true, rightLabel: 'Fertig', onSave: () => { save(); cb(); },
    render(body) {
      const draw = () => {
        const tags = [...new Set(allTags().concat(t.tags))];
        body.innerHTML = `<div class="tagrow" style="margin:4px 0 14px">${tags.length ? tags.map(g => `<button class="chip ${t.tags.includes(g) ? 'on' : ''}" data-tg="${esc(g)}">${esc(g)}</button>`).join('') : '<span class="helper" style="margin:0">Noch keine Tags.</span>'}</div>
          <div class="addinline" style="background:var(--surface);border-radius:14px;padding:6px 6px 6px 14px"><input id="tg-new" placeholder="Neuer Tag, z. B. Uni, Einkauf" enterkeyhint="done"><button class="circbtn" data-role="add">${icon('plus')}</button></div>`;
      };
      draw();
      body.onclick = e => {
        const b = e.target.closest('[data-tg]'); if (b) { const g = b.dataset.tg; t.tags = t.tags.includes(g) ? t.tags.filter(x => x !== g) : t.tags.concat(g); draw(); return; }
        if (e.target.closest('[data-role=add]')) addTag();
      };
      const addTag = () => { const i = $('#tg-new', body); const v = i.value.trim(); if (v && !t.tags.includes(v)) t.tags.push(v); draw(); setTimeout(() => $('#tg-new', body).focus(), 0); };
      body.onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'tg-new') { e.preventDefault(); addTag(); } };
    },
  });
}
function destinationsHtml(curP, curH, withHeads = true) {
  const projs = S.projects.filter(p => !p.done).sort(byOrder);
  return projs.map(p => `<button class="srow" data-p="${p.id}" data-h="">${ringSvg(projProgress(p.id).pct, projColor(p))}<div class="lbl"><b>${esc(p.title || 'Neues Projekt')}</b></div>${curP === p.id && !curH ? icon('check') : ''}</button>` +
    (withHeads ? S.headings.filter(h => h.projectId === p.id && !h.archived).sort(byOrder).map(h => `<button class="srow sub" data-p="${p.id}" data-h="${h.id}"><span style="width:20px"></span><div class="lbl" style="color:${projColor(p)};font-weight:600">${esc(h.title)}</div>${curH === h.id ? icon('check') : ''}</button>`).join('') : '')).join('');
}
function moveTodoSheet(t) {
  openSheet({
    title: 'Verschieben', grab: true, full: false,
    render(body, obj) {
      body.innerHTML = `<div class="group"><button class="srow" data-p="" data-h="">${icon('inbox')}<div class="lbl">Ohne Projekt<small>Backlog bzw. nur in der Woche</small></div>${!t.projectId ? icon('check') : ''}</button></div>
        <div class="slabel">Projekte</div><div class="group">${destinationsHtml(t.projectId, t.headingId) || '<div class="srow muted">Noch keine Projekte</div>'}</div>`;
      body.onclick = e => {
        const b = e.target.closest('[data-p]'); if (!b) return;
        closeLayer(obj);
        const from = t.projectId;
        t.projectId = b.dataset.p || null; t.headingId = b.dataset.h || null; t.porder = Date.now();
        save(); toast(t.projectId ? 'Verschoben nach „' + (findProject(t.projectId).title || 'Projekt') + '“' : 'Aus dem Projekt genommen');
        if (P.page && from === P.pid && t.projectId !== P.pid) { P.openId = null; }
        if (P.page) renderProjectPage(); App.refresh(); refreshLayers();
      };
    },
  });
}
function moveHeadingSheet(h) {
  openSheet({
    title: 'Überschrift verschieben', grab: true, full: false,
    render(body, obj) {
      body.innerHTML = `<p class="helper strong" style="margin:2px 4px 12px">„${esc(h.title)}“ wird mit allen Einträgen in ein anderes Projekt verschoben.</p><div class="group">${destinationsHtml(h.projectId, null, false)}</div>`;
      body.onclick = e => {
        const b = e.target.closest('[data-p]'); if (!b || b.dataset.p === h.projectId) return;
        closeLayer(obj);
        const to = b.dataset.p;
        S.todos.forEach(t => { if (t.headingId === h.id) t.projectId = to; });
        S.pnotes.forEach(n => { if (n.headingId === h.id) n.projectId = to; });
        h.projectId = to; h.order = Date.now(); save(); renderProjectPage(); App.refresh();
        toast('Verschoben nach „' + findProject(to).title + '“');
      };
    },
  });
}
function colorSheet(p) {
  openSheet({
    title: 'Projektfarbe', grab: true, full: false,
    render(body, obj) {
      const cols = [PROJ_BLUE].concat(HABIT_COLORS);
      body.innerHTML = `<div class="colors">${cols.map(c => `<button style="background:${c}" class="${projColor(p) === c ? 'on' : ''}" data-c="${c}"></button>`).join('')}</div>`;
      body.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; p.color = b.dataset.c === PROJ_BLUE ? null : b.dataset.c; save(); closeLayer(obj); renderProjectPage(); App.refresh(); };
    },
  });
}
function areaPicker(p) {
  if (!p) return;
  openSheet({
    title: 'Bereich', grab: true, full: false,
    render(body, obj) {
      body.innerHTML = `<div class="group"><button class="srow" data-a="">${icon('x')}<div class="lbl">Kein Bereich</div>${!p.areaId ? icon('check') : ''}</button>${S.areas.slice().sort(byOrder).map(a => `<button class="srow" data-a="${a.id}">${icon('cube')}<div class="lbl">${esc(a.title)}</div>${p.areaId === a.id ? icon('check') : ''}</button>`).join('')}</div>
        <div style="height:12px"></div><button class="bigbtn sec" data-role="new">${icon('plus')}Neuer Bereich</button>`;
      body.onclick = e => {
        if (e.target.closest('[data-role=new]')) { closeLayer(obj); newArea(); return; }
        const b = e.target.closest('[data-a]'); if (!b) return;
        p.areaId = b.dataset.a || null; save(); closeLayer(obj); if (P.page) renderProjectPage(); App.refresh();
      };
    },
  });
}

/* ---------- Projekt-Aktionen ---------- */
function completeProject(p) {
  projTodos(p.id).forEach(t => { if (!t.done) { t.done = true; t.doneAt = Date.now(); } });
  p.done = true; p.doneAt = Date.now(); save(); haptic();
  confetti(innerWidth / 2, innerHeight / 3, [projColor(p), '#fff', currentPalette().accent], 70);
  const page = LAYERS.find(l => l.isProject); if (page) setTimeout(() => closeLayer(page), 650);
  App.refresh(); toast('Projekt erledigt – ab in den Rückblick 🎉', 'Rückgängig', () => { p.done = false; p.doneAt = null; save(); App.refresh(); });
}
function deleteProject(p) {
  confirmSheet({
    title: 'Projekt löschen?', text: `„${p.title || 'Neues Projekt'}“ mit allen Aufgaben, Überschriften und Stichpunkten wird gelöscht.`,
    onOk: () => {
      S.todos = S.todos.filter(t => t.projectId !== p.id); S.headings = S.headings.filter(h => h.projectId !== p.id); S.pnotes = S.pnotes.filter(n => n.projectId !== p.id);
      S.projects = S.projects.filter(x => x !== p); save();
      const page = LAYERS.find(l => l.isProject); if (page) closeLayer(page);
      App.refresh(); toast('Projekt gelöscht');
    },
  });
}
function duplicateHeading(h, toPid) {
  const nh = { id: uid(), projectId: toPid, title: h.title, order: (h.order || 0) + .5, archived: false };
  S.headings.push(nh);
  projTodos(h.projectId).filter(t => t.headingId === h.id && !t.done).forEach(t => { const c = JSON.parse(JSON.stringify(t)); c.id = uid(); c.projectId = toPid; c.headingId = nh.id; (c.checklist || []).forEach(x => { x.id = uid(); }); S.todos.push(c); });
  S.pnotes.filter(n => n.headingId === h.id).forEach(n => S.pnotes.push(Object.assign({}, n, { id: uid(), projectId: toPid, headingId: nh.id })));
  save(); if (P.page) renderProjectPage(); return nh;
}
function duplicateProject(p) {
  const np = Object.assign({}, p, { id: uid(), title: p.title + ' (Kopie)', done: false, doneAt: null, createdAt: Date.now(), order: (p.order || 0) + .5 });
  S.projects.push(np);
  const map = {};
  S.headings.filter(h => h.projectId === p.id && !h.archived).forEach(h => { const nh = Object.assign({}, h, { id: uid(), projectId: np.id }); map[h.id] = nh.id; S.headings.push(nh); });
  projTodos(p.id).filter(t => !t.done).forEach(t => { const c = JSON.parse(JSON.stringify(t)); c.id = uid(); c.projectId = np.id; c.headingId = t.headingId ? map[t.headingId] || null : null; c.date = null; (c.checklist || []).forEach(x => { x.id = uid(); x.done = false; }); S.todos.push(c); });
  S.pnotes.filter(n => n.projectId === p.id).forEach(n => S.pnotes.push(Object.assign({}, n, { id: uid(), projectId: np.id, headingId: n.headingId ? map[n.headingId] || null : null })));
  save(); App.refresh(); toast('Projekt dupliziert');
}
function headingToProject(h) {
  const src = findProject(h.projectId);
  const np = { id: uid(), title: h.title, note: '', areaId: src ? src.areaId : null, color: src ? src.color : null, deadline: null, done: false, doneAt: null, createdAt: Date.now(), order: Date.now() };
  S.projects.push(np);
  S.todos.forEach(t => { if (t.headingId === h.id) { t.projectId = np.id; t.headingId = null; } });
  S.pnotes.forEach(n => { if (n.headingId === h.id) { n.projectId = np.id; n.headingId = null; } });
  S.headings = S.headings.filter(x => x !== h); save();
  renderProjectPage(); App.refresh();
  toast('Neues Projekt „' + np.title + '“ erstellt', 'Öffnen', () => { const page = LAYERS.find(l => l.isProject); if (page) closeLayer(page); setTimeout(() => openProject(np.id), 300); });
}
function projectAsText(p) {
  let s = p.title + (p.note ? '\n' + p.note : '') + '\n';
  projectItems(p.id).forEach(it => {
    if (it.type === 'head') s += '\n## ' + it.o.title + '\n';
    else if (it.type === 'note') s += '• ' + it.o.text + '\n';
    else s += (it.o.done ? '☑ ' : '☐ ') + plainText(it.o.title) + '\n';
  });
  return s;
}

/* ---------- Rückblick (Erledigtes) ---------- */
function openLogbook() {
  openPage({
    title: 'Rückblick',
    render(body) {
      const projs = S.projects.filter(p => p.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
      const todos = S.todos.filter(t => t.done && t.doneAt).sort((a, b) => b.doneAt - a.doneAt).slice(0, 300);
      const groups = {}; todos.forEach(t => { const d = D.fromTs(t.doneAt); (groups[d] = groups[d] || []).push(t); });
      body.innerHTML = `${projs.length ? `<div class="slabel">Erledigte Projekte</div><div class="group">${projs.map(p => `<div class="srow">${ringSvg(1, projColor(p), true)}<div class="lbl">${esc(p.title)}<small>${D.dmy(D.fromTs(p.doneAt))}</small></div><button class="pillbtn plain" data-act="lb-restore" data-id="${p.id}" style="height:34px;font-size:14px">Wiederherstellen</button></div>`).join('')}</div>` : ''}
        ${Object.keys(groups).length ? Object.entries(groups).map(([d, l]) => `<div class="slabel">${d === D.today() ? 'Heute' : d === D.add(D.today(), -1) ? 'Gestern' : D.long(d)}</div><div class="group">${l.map(t => { const p = t.projectId && findProject(t.projectId); return `<div class="srow"><span class="radio on" style="width:20px;height:20px">${icon('check')}</span><div class="lbl">${esc(plainText(t.title))}${p ? `<small>${esc(p.title)}</small>` : ''}</div><span class="val">${D.time(t.doneAt)}</span></div>`; }).join('')}</div>`).join('')
          : (!projs.length ? `<div class="empty" style="min-height:60vh">${icon('bookCheck')}<div>Hier landet alles, was du erledigt hast.</div></div>` : '')}`;
    },
  });
}
ACT['lb-restore'] = el => { const p = findProject(el.dataset.id); if (p) { p.done = false; p.doneAt = null; save(); App.refresh(); refreshLayers(); toast('Projekt wiederhergestellt'); } };

/* ---------- Schnellsuche ---------- */
function openSearch() {
  openSheet({
    title: 'Schnellsuche', grab: true,
    render(body, obj) {
      body.innerHTML = `<div class="qsearch in">${icon('search')}<input id="qs-in" placeholder="Aufgaben, Projekte, Notizen …" autocomplete="off" enterkeyhint="search"></div><div id="qs-res"></div>`;
      const res = $('#qs-res', body);
      const run = () => {
        const q = $('#qs-in', body).value.trim().toLowerCase();
        if (!q) { res.innerHTML = `<p class="helper" style="text-align:center;margin-top:30px">Tippe, um zu suchen.</p>`; return; }
        const m = s => (s || '').toLowerCase().includes(q);
        const projs = S.projects.filter(p => m(p.title) || m(p.note)).slice(0, 20);
        const heads = S.headings.filter(h => m(h.title)).slice(0, 20);
        const todos = S.todos.filter(t => m(plainText(t.title)) || m(t.note) || (t.tags || []).some(m) || (t.checklist || []).some(c => m(c.text))).slice(0, 60);
        const habits = S.habits.filter(h => m(h.title)).slice(0, 10);
        let h = '';
        if (projs.length) h += `<div class="slabel">Projekte</div><div class="group">${projs.map(p => `<button class="srow" data-go="p" data-id="${p.id}">${ringSvg(projProgress(p.id).pct, projColor(p), p.done)}<div class="lbl">${esc(p.title)}</div>${icon('chevR', 'chev')}</button>`).join('')}</div>`;
        if (heads.length) h += `<div class="slabel">Überschriften</div><div class="group">${heads.map(x => { const p = findProject(x.projectId); return `<button class="srow" data-go="p" data-id="${x.projectId}">${icon('heading')}<div class="lbl">${esc(x.title)}<small>${esc(p ? p.title : '')}</small></div>${icon('chevR', 'chev')}</button>`; }).join('')}</div>`;
        if (todos.length) h += `<div class="slabel">Aufgaben</div><div class="group">${todos.map(t => { const p = t.projectId && findProject(t.projectId); return `<button class="srow" data-go="t" data-id="${t.id}"><span class="radio ${t.done ? 'on' : ''}" style="width:20px;height:20px">${t.done ? icon('check') : ''}</span><div class="lbl">${esc(plainText(t.title))}<small>${p ? esc(p.title) : t.date ? D.long(t.date) : 'Backlog'}</small></div>${icon('chevR', 'chev')}</button>`; }).join('')}</div>`;
        if (habits.length) h += `<div class="slabel">Habits</div><div class="group">${habits.map(x => `<button class="srow" data-go="h" data-id="${x.id}"><span class="hicon" style="width:30px;height:30px;border-radius:9px;background:${alpha(x.color, .16)};color:${x.color}">${icon(x.icon)}</span><div class="lbl">${esc(x.title)}</div>${icon('chevR', 'chev')}</button>`).join('')}</div>`;
        res.innerHTML = h || `<p class="helper" style="text-align:center;margin-top:30px">Nichts gefunden.</p>`;
      };
      $('#qs-in', body).oninput = run; run();
      res.onclick = e => {
        const b = e.target.closest('[data-go]'); if (!b) return;
        closeLayer(obj);
        const id = b.dataset.id;
        setTimeout(() => {
          if (b.dataset.go === 'p') openProject(id);
          else if (b.dataset.go === 'h') openHabitDetails(id);
          else { const t = findTodo(id); if (t && t.projectId) openProject(t.projectId, { openTodo: t.done ? null : id }); else openTodoEditor(id); }
        }, 280);
      };
      setTimeout(() => { const i = $('#qs-in', body); if (i) i.focus(); }, 50);
    },
  });
}
