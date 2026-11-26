/* ============ NextUp – Wochen-Todos (Tagesseiten, Backlog, Aktivität, Archiv, Fokus) ============ */
'use strict';

const W = { mode: null, key: '', activeIdx: 0, panelOpen: false, panelTab: 'backlog', archOffset: -1 };

/* ---------- Daten ---------- */
function weekDays(ws = D.weekStart(D.today())) {
  const n = S.settings.showWeekend ? 7 : 5;
  return Array.from({ length: n }, (_, i) => D.add(ws, i));
}
function sortTodos(arr) {
  const dte = S.settings.doneToEnd;
  return arr.slice().sort((a, b) => (dte ? (a.done - b.done) : 0) || ((b.prio ? 1 : 0) - (a.prio ? 1 : 0)) || (a.order - b.order));
}
function todosOn(d) { return sortTodos(S.todos.filter(t => t.date === d)); }
function findTodo(id) { return S.todos.find(t => t.id === id); }
function newTodo(title, date, extra = {}) {
  const t = Object.assign({ id: uid(), title: cap(title.trim()), note: '', date, done: false, doneAt: null, createdAt: Date.now(), prio: false, ruleId: null, order: Date.now() }, extra);
  S.todos.push(t); return t;
}
function dayStats(d) { const l = S.todos.filter(t => t.date === d); return { total: l.length, done: l.filter(t => t.done).length }; }

/* Wiederkehrende Aufgaben für eine Woche erzeugen */
function ensureRecurring(ws = D.weekStart(D.today())) {
  let changed = false;
  for (const r of S.rules) {
    if (!r.active) continue;
    for (let i = 0; i < 7; i++) {
      const d = D.add(ws, i);
      if (d < r.start || !r.days.includes(i) || (r.skips || []).includes(d)) continue;
      if (S.todos.some(t => t.ruleId === r.id && t.date === d)) continue;
      newTodo(r.title, d, { note: r.note || '', prio: !!r.prio, ruleId: r.id, order: Date.now() + i });
      changed = true;
    }
  }
  if (changed) save();
}
/* Unerledigtes aus der Vergangenheit auf heute übernehmen */
function carryOver() {
  if (!S.settings.autoCarry) return;
  const td = D.today(); let n = 0;
  S.todos.forEach(t => { if (t.date && t.date < td && !t.done && !t.ruleId) { t.date = td; n++; } });
  if (n) { save(); toast(plural(n, 'offene Aufgabe', 'offene Aufgaben') + ' auf heute übernommen'); }
}

/* ---------- Heatmap (geteilt mit Habits) ---------- */
function heatGrid(weeks, levelFn, color, endDate = D.today()) {
  const end = D.weekStart(endDate); const start = D.add(end, -(weeks - 1) * 7); const td = D.today();
  let cells = '';
  for (let w = 0; w < weeks; w++) for (let i = 0; i < 7; i++) {
    const d = D.add(start, w * 7 + i);
    if (d > td) { cells += '<i class="c future"></i>'; continue; }
    const lv = levelFn(d);
    const st = lv > 0 ? `style="background:${alpha(color, [0, .35, .55, .78, 1][lv])}"` : '';
    cells += `<i class="c ${d === td && !lv ? 'today' : ''}" ${st}></i>`;
  }
  return `<div class="heat-wrap"><div class="heat-days">${WD_SHORT.map(w => `<span>${w}</span>`).join('')}</div><div class="heat" style="grid-template-rows:repeat(7,11px)">${cells}</div></div>`;
}

/* ---------- Rendering: Hauptansicht Woche ---------- */
function todoHtml(t, opts = {}) {
  const td = D.today();
  const expired = t.date && t.date < td && !t.done;
  const rule = t.ruleId ? S.rules.find(r => r.id === t.ruleId) : null;
  const meta = [];
  if (t.prio) meta.push(`<span class="flag">${icon('flag')}Priorität</span>`);
  if (rule) meta.push(`<span>${icon('repeat')}${rule.days.length === 7 ? 'Täglich' : rule.days.map(i => WD_SHORT[i]).join(', ')}</span>`);
  if (opts.showDate && t.date) meta.push(`<span>${icon('calendar')}${D.short(t.date)}</span>`);
  if (expired && !opts.noExpired) meta.push(`<span class="exp">${icon('clock')}Abgelaufen</span>`);
  if (t.projectId && typeof findProject === 'function') { const p = findProject(t.projectId); if (p) meta.push(`<span class="projm" style="color:${projColor(p)}">${icon('projects')}${esc(p.title || 'Projekt')}</span>`); }
  if ((t.checklist || []).length) meta.push(`<span>${icon('list')}${t.checklist.filter(c => c.done).length}/${t.checklist.length}</span>`);
  if (t.deadline && typeof fmtDeadline === 'function') { const dl = fmtDeadline(t.deadline); meta.push(`<span class="dlm ${dl.c}">${icon('flag')}${dl.t}</span>`); }
  (t.tags || []).forEach(g => meta.push(`<span class="tagm">${esc(g)}</span>`));
  const firstNote = t.note ? t.note.split('\n')[0] : '';
  return `<div class="todo ${t.done ? 'done' : ''} ${t.prio ? 'prio' : ''} ${expired ? 'expired' : ''}" data-lp="todo" data-id="${t.id}" data-key="${t.id}">
    <button class="cbox" data-act="todo-toggle" data-id="${t.id}" aria-label="Abhaken">${icon('check')}</button>
    <div class="tx" data-act="todo-open" data-id="${t.id}"><div class="t">${richText(t.title)}</div>${firstNote ? `<div class="note-prev">${icon('note', 'sm').replace('class="ic sm"', 'class="ic sm" style="display:inline;vertical-align:-3px;margin-right:4px;width:13px;height:13px"')}${richText(firstNote)}</div>` : ''}${meta.length ? `<div class="meta">${meta.join('')}</div>` : ''}</div>
    ${opts.restore && !t.done ? `<button class="restore" data-act="todo-restore" data-id="${t.id}" data-nolp>→ Heute</button>` : ''}
  </div>`;
}
function dayListHtml(d) {
  const list = todosOn(d);
  let h = list.length ? list.map(t => todoHtml(t)).join('') : `<div class="empty">${icon('checkCircle')}<div>Noch nichts geplant</div></div>`;
  h += deadlineHtml(d);
  if (S.settings.habitsInDay && typeof habitsForDayHtml === 'function') h += habitsForDayHtml(d);
  return h;
}

/* Deadlines erscheinen am Fälligkeitstag (überfällige zusätzlich heute) */
function deadlineHtml(d) {
  const td = D.today();
  const hit = x => x === d || (d === td && x < td);
  const due = S.todos.filter(t => t.deadline && !t.done && t.date !== d && hit(t.deadline)).sort((a, b) => a.deadline.localeCompare(b.deadline));
  const projs = (S.projects || []).filter(p => !p.done && p.deadline && hit(p.deadline));
  if (!due.length && !projs.length) return '';
  return `<div class="sect-label" data-key="dlh${d}"><span class="bar" style="background:var(--danger)"></span>Deadlines</div>` +
    due.map(t => todoHtml(t)).join('') +
    projs.map(p => { const dl = fmtDeadline(p.deadline); const pr = projProgress(p.id); return `<button class="dlproj" data-act="plink" data-pid="${p.id}" data-key="dlp${p.id}">${ringSvg(pr.pct, projColor(p))}<span class="nm">${esc(p.title || 'Projekt')}</span><span class="dlt ${dl.c}">${icon('flag')}${dl.t}</span></button>`; }).join('');
}

function renderWeek(view) {
  const ws = D.weekStart(D.today());
  ensureRecurring(ws);
  const days = weekDays(ws);
  const mode = S.settings.weekView;
  const key = mode + ws + days.length;
  const panelHtml = `<div class="panel" id="panel"><div class="ptabs">${[['backlog', 'Backlog'], ['activity', 'Aktivität'], ['archive', 'Archiv']].map(([k, l]) => `<button data-act="panel-tab" data-tab="${k}" class="${W.panelTab === k ? 'on' : ''}">${l}</button>`).join('')}</div><div class="pbody" id="pbody"></div><div class="pfoot" id="pfoot"></div><div class="pullbar" id="panelPull"><span></span></div></div>`;

  if (W.key !== key || !$('#weekwrap')) {
    W.key = key; W.mode = mode; W.footTab = null;
    const td = D.today();
    if (mode === 'pages') {
      view.innerHTML = `<div class="week fadein" id="weekwrap"><div class="daytabs" id="daytabs"></div><div class="daystage"><div class="daytrack" id="daytrack">${days.map(d => `
        <section class="day" data-date="${d}">
          <div class="day-head"><div><h2>${WD_LONG[D.dow(d)]}${d === td ? '<span class="badge-today">HEUTE</span>' : ''}</h2><div class="date">${D.dm(d)}</div></div><div class="prog" data-prog="${d}"></div></div>
          <div class="day-scroll" data-list="${d}"></div>
          <div class="addbar"><input type="text" placeholder="Was steht an? (>> verlinkt ein Projekt)" data-links data-enter="todo-add" data-date="${d}" enterkeyhint="done" autocomplete="off" autocapitalize="sentences"><button class="plusbtn" data-act="todo-add" data-date="${d}" aria-label="Hinzufügen">${icon('plus')}</button></div>
        </section>`).join('')}</div></div></div>${panelHtml}`;
      let ti = days.indexOf(td); if (ti < 0) ti = 0;
      if (!W.initialized) { W.activeIdx = ti; W.initialized = true; }
      if (W.activeIdx >= days.length) W.activeIdx = days.length - 1;
      setActiveDay(W.activeIdx, false, true);
      attachTabScrub();
    } else {
      view.innerHTML = `<div class="week fadein" id="weekwrap"><div class="weeklist" id="weeklist"></div></div>${panelHtml}`;
    }
    attachPanelGestures();
    setPanelProgress(W.panelOpen ? 1 : 0, false);
  }
  updateWeek();
  renderPanel();
}

/* Tag wechseln: Inhalt gleitet vertikal (nach oben/unten), Reiter wechseln ohne Neuaufbau */
function setActiveDay(i, animate = true, force = false) {
  const n = $$('#daytabs .daytab').length || weekDays().length;
  i = clamp(i, 0, n - 1);
  if (i === W.activeIdx && !force) return;
  W.activeIdx = i;
  const tr = $('#daytrack');
  if (tr) {
    if (!animate) tr.style.transition = 'none';
    tr.style.transform = `translate3d(0,${-i * 100}%,0)`;
    if (!animate) { tr.offsetHeight; tr.style.transition = ''; }
    const fe = document.activeElement; if (fe && tr.contains(fe)) fe.blur();
  }
  $$('#daytabs .daytab').forEach((t, k) => t.classList.toggle('active', k === i));
}
/* Mit dem Finger über die Reiterleiste wischen */
function attachTabScrub() {
  const tabs = $('#daytabs'); if (!tabs) return;
  let on = false;
  const pick = y => {
    const ts = $$('.daytab', tabs); if (!ts.length) return 0;
    for (let k = 0; k < ts.length; k++) { const r = ts[k].getBoundingClientRect(); if (y < r.bottom + 1.5) return k; }
    return ts.length - 1;
  };
  const go = y => { const k = pick(y); if (k !== W.activeIdx) { setActiveDay(k); haptic(); } };
  tabs.addEventListener('pointerdown', e => { on = true; try { tabs.setPointerCapture(e.pointerId); } catch (x) { } go(e.clientY); });
  tabs.addEventListener('pointermove', e => { if (on) go(e.clientY); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => tabs.addEventListener(n, () => { on = false; }));
}

function updateTabs() {
  const tabs = $('#daytabs'); if (!tabs) return;
  const days = weekDays(); const td = D.today();
  morphInto(tabs, days.map((d, i) => {
    const s = dayStats(d); const c = tabColor(i);
    return `<button class="daytab ${i === W.activeIdx ? 'active' : ''}" data-i="${i}" style="background:${c};color:${inkFor(c)}"><span class="tl">${d === td ? '• ' : ''}${WD_SHORT[D.dow(d)]}${s.total ? `<span class="cnt">&nbsp;${s.done}/${s.total}</span>` : ''}</span></button>`;
  }).join(''), { flip: false, enter: false });
}

function updateWeek() {
  if (S.settings.weekView === 'pages') {
    updateTabs();
    $$('#daytrack [data-list]').forEach(el => morphInto(el, dayListHtml(el.dataset.list)));
    $$('#daytrack [data-prog]').forEach(el => { const s = dayStats(el.dataset.prog); const v = s.total ? `${s.done}/${s.total}` : ''; if (el.textContent !== v) el.textContent = v; });
  } else {
    const wl = $('#weeklist'); if (!wl) return;
    const td = D.today(); const ws = D.weekStart(td); const days = weekDays(ws);
    const nextWs = D.add(ws, 7);
    const nextCount = S.todos.filter(t => t.date && t.date >= nextWs && !t.done).length;
    const backlogCount = S.todos.filter(t => !t.date && !t.done && !t.projectId).length;
    morphInto(wl, days.map((d, i) => {
      const l = todosOn(d); const s = dayStats(d);
      return `<div class="wl-day" data-key="wl${d}"><div class="wl-head ${d === td ? 'today' : ''}" data-act="wl-jump" data-i="${i}"><span class="dot" style="background:${tabColor(i)}"></span>${D.long(d)}<span class="n">${s.total ? s.done + '/' + s.total : ''}</span></div>${l.map(t => todoHtml(t)).join('')}${deadlineHtml(d)}</div>`;
    }).join('') +
      `<div class="wl-next">${icon('calendar')}<span>Nächste Woche: ${plural(nextCount, 'Aufgabe', 'Aufgaben')} geplant · Backlog: ${backlogCount}</span></div>`);
  }
}

/* ---------- Aktionen: Todos ---------- */
ACT['wl-jump'] = el => { W.activeIdx = +el.dataset.i; S.settings.weekView = 'pages'; save(); App.render(); };
ACT['todo-add'] = el => {
  const date = el.dataset.date;
  const input = el.tagName === 'INPUT' ? el : el.parentElement.querySelector('input');
  const v = input.value.trim();
  if (!v) { input.focus(); return; }
  closeLinkPop(); newTodo(editToLink(v), date); input.value = ''; save(); haptic();
  updateWeek(); App.renderNav();
  const list = $(`[data-list="${date}"]`); if (list) list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
  if (el.tagName === 'INPUT') input.blur();
};
function toggleTodo(id, el) {
  const t = findTodo(id); if (!t) return;
  t.done = !t.done; t.doneAt = t.done ? Date.now() : null;
  save();
  $$(`.todo[data-key="${id}"]`).forEach(c => c.classList.toggle('done', t.done));
  if (el) pop(el);
  if (t.done) { haptic(); if (el) burstAt(el); checkAchievementsSoon(); }
  updateTabs(); App.renderNav();
  clearTimeout(toggleTodo.t); toggleTodo.t = setTimeout(() => { App.refresh(); refreshLayers(); }, el ? 320 : 0);
}
ACT['todo-toggle'] = el => toggleTodo(el.dataset.id, el);
ACT['todo-open'] = el => openTodoEditor(el.dataset.id);
ACT['todo-restore'] = el => { const t = findTodo(el.dataset.id); if (!t) return; t.date = D.today(); save(); toast('Auf heute verschoben'); App.refresh(); };

LP.todo = el => {
  const t = findTodo(el.dataset.id); if (!t) return;
  const items = [
    { label: t.done ? 'Als offen markieren' : 'Erledigt', icon: t.done ? 'circle' : 'check', act: () => toggleTodo(t.id, null) },
    { label: 'Bearbeiten', icon: 'edit', act: () => openTodoEditor(t.id) },
    { label: t.prio ? 'Priorität entfernen' : 'Als Priorität markieren', icon: 'flag', act: () => { t.prio = !t.prio; save(); App.refresh(); } },
    { sep: 1 },
    { label: 'Verschieben nach …', icon: 'arrowR', act: () => moveMenu(el, t) },
  ];
  if (!t.done) items.push({ label: 'Fokus starten', icon: 'focus', act: () => openFocus(t.id) });
  items.push(
    { label: t.ruleId ? 'Wiederholung bearbeiten' : 'Wiederholen …', icon: 'repeat', act: () => openRepeatSheet(t) },
    { label: 'Duplizieren', icon: 'copy', act: () => { newTodo(t.title, t.date, { note: t.note, prio: t.prio }); save(); App.refresh(); } },
    { label: 'Teilen', icon: 'share', act: () => shareText(plainText(t.title) + (t.note ? '\n\n' + plainText(t.note) : '')) },
    { sep: 1 },
    { label: 'Löschen', icon: 'trash', danger: true, act: () => deleteTodo(t.id) },
  );
  openMenu(el, items);
};
function shareText(text) {
  if (navigator.share) navigator.share({ text }).catch(() => { });
  else if (navigator.clipboard) { navigator.clipboard.writeText(text); toast('In die Zwischenablage kopiert'); }
}
function deleteTodo(id) {
  const i = S.todos.findIndex(t => t.id === id); if (i < 0) return;
  const t = S.todos[i];
  const rule = t.ruleId && S.rules.find(r => r.id === t.ruleId);
  const els = $$(`.todo[data-key="${id}"], .ptodo[data-key="${id}"]`);
  let n = els.length;
  const finish = () => {
    const j = S.todos.indexOf(t); if (j >= 0) S.todos.splice(j, 1);
    if (rule && t.date) { rule.skips = rule.skips || []; rule.skips.push(t.date); }
    save(); App.refresh(); refreshLayers();
  };
  if (!n) finish(); else els.forEach(e => animateOut(e, () => { if (--n === 0) finish(); }));
  toast('Todo gelöscht', 'Rückgängig', () => {
    S.todos.splice(i, 0, t);
    if (rule) rule.skips = rule.skips.filter(x => x !== t.date);
    save(); App.refresh(); refreshLayers();
  });
}
function moveTodo(t, date) {
  if (t.ruleId && t.date && t.date !== date) { const r = S.rules.find(x => x.id === t.ruleId); if (r) { r.skips = r.skips || []; r.skips.push(t.date); } t.ruleId = null; }
  t.date = date; save(); App.refresh(); refreshLayers();
  toast(date ? 'Verschoben auf ' + D.long(date) : t.projectId ? 'Aus der Woche genommen' : 'In den Backlog verschoben');
}
function moveMenu(el, t) {
  const td = D.today(); const ws = D.weekStart(td);
  const items = weekDays(ws).filter(d => d !== t.date).map(d => ({ label: WD_LONG[D.dow(d)] + ', ' + D.short(d) + (d === td ? ' (heute)' : ''), icon: 'calendar', act: () => moveTodo(t, d) }));
  items.push({ sep: 1 },
    { label: 'Nächste Woche (Montag)', icon: 'arrowR', act: () => moveTodo(t, D.add(ws, 7)) },
    { label: t.projectId ? 'Aus der Woche nehmen (bleibt im Projekt)' : 'In den Backlog', icon: 'inbox', act: () => moveTodo(t, null) },
    { label: 'In ein Projekt …', icon: 'projects', act: () => moveTodoSheet(t) },
    { label: 'Datum wählen …', icon: 'calgrid', act: () => promptSheet({ title: 'Datum wählen', type: 'date', value: t.date || td, okLabel: 'Verschieben', onOk: v => { if (!v) return false; moveTodo(t, v); } }) });
  openMenu(el, items, 'Verschieben nach');
}

/* Todo-Editor */
function openTodoEditor(id) {
  const t = findTodo(id); if (!t) return;
  let backlog = !t.date;
  openSheet({
    title: 'Todo', rightLabel: 'Speichern',
    render(body) {
      const rule = t.ruleId && S.rules.find(r => r.id === t.ruleId);
      body.innerHTML = `
        <div><input class="field" id="te-title" value="${esc(linkToEdit(t.title))}" placeholder="Titel" style="font-size:18px" data-links></div>
        <div class="slabel">Notiz</div>
        <div><textarea class="field" id="te-note" placeholder="Details, Links … (>> verlinkt ein Projekt)" data-inp="te-note" data-links>${esc(linkToEdit(t.note))}</textarea></div>
        <div id="te-prev" class="note-view ${/(https?:\/\/|www\.)/.test(t.note) ? '' : 'hidden'}">${linkify(plainText(t.note))}</div>
        <div class="slabel">Optionen</div>
        <div class="group">
          <div class="srow">${icon('flag')}<div class="lbl">Priorität<small>Wird oben in der Liste angezeigt</small></div>${toggleHtml('te-prio', t.prio)}</div>
          <div class="srow">${icon('inbox')}<div class="lbl">${t.projectId ? 'Ohne Datum' : 'Im Backlog'}<small>${t.projectId ? 'Nur im Projekt, nicht in der Woche' : 'Ohne festen Tag'}</small></div>${toggleHtml('te-backlog', backlog)}</div>
          <div class="srow ${backlog ? 'hidden' : ''}" id="te-daterow">${icon('calendar')}<div class="lbl">Datum</div><input type="date" id="te-date" value="${t.date || D.today()}"></div>
          <button class="srow" data-act="te-repeat">${icon('repeat')}<div class="lbl">Wiederholen<small>${rule ? (rule.days.length === 7 ? 'Täglich' : 'Jede Woche: ' + rule.days.map(i => WD_SHORT[i]).join(', ')) : 'Nicht wiederkehrend'}</small></div>${icon('chevR', 'chev')}</button>
          <div class="srow">${icon('checkCircle')}<div class="lbl">Erledigt</div>${toggleHtml('te-done', t.done)}</div>
        </div>
        <p class="helper">Erstellt am ${D.dmy(D.fromTs(t.createdAt))}${t.doneAt ? ' · erledigt am ' + D.dmy(D.fromTs(t.doneAt)) + ', ' + D.time(t.doneAt) : ''}</p>
        ${t.projectId && findProject(t.projectId) ? `<div style="height:14px"></div><button class="bigbtn sec" data-act="te-proj">${icon('projects')}Im Projekt „${esc(findProject(t.projectId).title)}“ öffnen</button>` : ''}
        <div style="height:10px"></div>
        <button class="bigbtn sec" data-act="te-focus">${icon('focus')}Fokus-Timer starten</button>
        <div style="height:10px"></div>
        <button class="bigbtn danger" data-act="te-delete">${icon('trash')}Löschen</button>`;
      CHG['te-backlog'] = el => { backlog = el.checked; $('#te-daterow').classList.toggle('hidden', backlog); };
      CHG['te-note'] = el => { const p = $('#te-prev'); p.innerHTML = linkify(el.value); p.classList.toggle('hidden', !/(https?:\/\/|www\.)/.test(el.value)); };
      CHG['te-prio'] = () => { }; CHG['te-done'] = () => { };
      ACT['te-repeat'] = () => openRepeatSheet(t, () => {
        const r = t.ruleId && S.rules.find(x => x.id === t.ruleId);
        const sm = body.querySelector('[data-act=te-repeat] small');
        if (sm) sm.textContent = r ? (r.days.length === 7 ? 'Täglich' : 'Jede Woche: ' + r.days.map(i => WD_SHORT[i]).join(', ')) : 'Nicht wiederkehrend';
      });
      ACT['te-delete'] = () => { closeTopLayer(); deleteTodo(t.id); };
      ACT['te-focus'] = () => { closeTopLayer(); openFocus(t.id); };
      ACT['te-proj'] = () => { closeTopLayer(); setTimeout(() => openProject(t.projectId, { openTodo: t.done ? null : t.id }), 280); };
    },
    onSave(body) {
      const title = $('#te-title', body).value.trim();
      if (!title) { toast('Bitte gib einen Titel ein'); return false; }
      t.title = editToLink(title); t.note = editToLink($('#te-note', body).value);
      t.prio = $('[data-chg=te-prio]', body).checked;
      const done = $('[data-chg=te-done]', body).checked;
      if (done !== t.done) { t.done = done; t.doneAt = done ? Date.now() : null; }
      const nd = backlog ? null : ($('#te-date', body).value || D.today());
      if (nd !== t.date) { if (t.ruleId && t.date) { const r = S.rules.find(x => x.id === t.ruleId); if (r) { r.skips = r.skips || []; r.skips.push(t.date); } t.ruleId = null; } t.date = nd; }
      save(); App.refresh(); refreshLayers();
    },
  });
}

/* Wiederholung festlegen */
function openRepeatSheet(t, after) {
  const rule = t.ruleId && S.rules.find(r => r.id === t.ruleId);
  let sel = rule ? rule.days.slice() : [t.date ? D.dow(t.date) : D.dow(D.today())];
  openSheet({
    title: 'Wiederholen', full: false, rightLabel: 'Speichern', grab: true,
    render(body) {
      const draw = () => {
        body.innerHTML = `<p class="helper strong" style="margin:4px 4px 14px">„${esc(plainText(t.title))}“ wird jede Woche an diesen Tagen automatisch eingetragen.</p>
          ${wdPickHtml(sel, 'rep-day', true)}
          <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button class="chip" data-act="rep-preset" data-p="all">Täglich</button><button class="chip" data-act="rep-preset" data-p="work">Mo–Fr</button><button class="chip" data-act="rep-preset" data-p="we">Wochenende</button></div>
          ${rule ? `<div style="height:20px"></div><button class="bigbtn danger" data-act="rep-stop">${icon('x')}Wiederholung beenden</button>` : ''}`;
      };
      draw();
      ACT['rep-day'] = el => { const d = +el.dataset.d; sel = sel.includes(d) ? sel.filter(x => x !== d) : sel.concat(d).sort(); draw(); };
      ACT['rep-preset'] = el => { sel = { all: [0, 1, 2, 3, 4, 5, 6], work: [0, 1, 2, 3, 4], we: [5, 6] }[el.dataset.p]; draw(); };
      ACT['rep-stop'] = () => { closeTopLayer(); stopRule(rule.id); };
    },
    onSave() {
      if (!sel.length) { toast('Wähle mindestens einen Tag'); return false; }
      if (rule) { rule.days = sel; rule.title = t.title; }
      else {
        const r = { id: uid(), title: t.title, note: t.note, prio: t.prio, days: sel, start: t.date || D.today(), skips: [], active: true, createdAt: Date.now() };
        S.rules.push(r); t.ruleId = r.id; if (!t.date) t.date = D.today();
      }
      // Zukünftige, offene Instanzen an Tagen, die nicht mehr gewählt sind, entfernen
      const td = D.today(); const rid = t.ruleId;
      S.todos = S.todos.filter(x => !(x.ruleId === rid && x.id !== t.id && x.date > td && !x.done && !sel.includes(D.dow(x.date))));
      save(); ensureRecurring(); App.refresh(); refreshLayers(); toast('Wiederholung gespeichert');
      if (after) after();
    },
  });
}
function stopRule(rid) {
  const td = D.today();
  S.rules = S.rules.filter(r => r.id !== rid);
  S.todos = S.todos.filter(x => !(x.ruleId === rid && x.date > td && !x.done));
  S.todos.forEach(x => { if (x.ruleId === rid) x.ruleId = null; });
  save(); App.refresh(); refreshLayers(); toast('Wiederholung beendet');
}

/* ---------- Panel: Backlog / Aktivität / Archiv ---------- */
ACT['panel-tab'] = el => { W.panelTab = el.dataset.tab; $$('#panel .ptabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === W.panelTab)); renderPanel(); };
function setPanel(open) {
  W.panelOpen = open; setPanelProgress(open ? 1 : 0, true);
  if (open) renderPanel(); else { const fe = document.activeElement; if (fe && fe.blur) fe.blur(); }
}
/* p = 0 (zu) … 1 (offen). Das Panel schiebt die Woche nach unten, folgt dem Finger. */
function setPanelProgress(p, animate) {
  const panel = $('#panel'), wk = $('#weekwrap'); if (!panel || !wk) return;
  const H = panel.offsetHeight || 1;
  const tr = animate ? 'transform .46s cubic-bezier(.22,1,.36,1)' : 'none';
  panel.style.transition = tr; wk.style.transition = tr;
  panel.style.transform = `translate3d(0,${(p - 1) * (H + 30)}px,0)`;
  wk.style.transform = p > 0 ? `translate3d(0,${p * H}px,0)` : '';
  panel.classList.toggle('shown', p > 0);
  const pb = $('#top .pullbar'); if (pb) { pb.style.transition = animate ? 'opacity .3s' : 'none'; pb.style.opacity = String(1 - p); }
}
function attachPanelGestures() {
  const pull = $('#panelPull'); if (pull) attachPanelDrag(pull, true);
  const wk = $('#weekwrap');
  if (wk) wk.addEventListener('click', e => { if (W.panelOpen) { e.stopPropagation(); e.preventDefault(); setPanel(false); } }, true);
}
/* Ziehen mit dem Finger: folgt der Bewegung, rastet beim Loslassen ein */
function attachPanelDrag(el, isPullbar) {
  let st = null;
  el.addEventListener('pointerdown', e => {
    if (App.tab !== 'week') return;
    if (!isPullbar && e.target.closest('button, input, .hbtn')) return;
    const panel = $('#panel'); if (!panel) return;
    st = { y0: e.clientY, p0: W.panelOpen ? 1 : 0, H: panel.offsetHeight, active: false, id: e.pointerId, hist: [[e.clientY, performance.now()]], tap: true, onPull: !!e.target.closest('.pullbar') };
  });
  el.addEventListener('pointermove', e => {
    if (!st || e.pointerId !== st.id) return;
    const dy = e.clientY - st.y0;
    if (!st.active) {
      if (Math.abs(dy) < 6) return;
      st.active = true; st.tap = false;
      try { el.setPointerCapture(e.pointerId); } catch (x) { }
      if (!st.p0) renderPanel();
    }
    const p = clamp(st.p0 + dy / st.H, 0, 1);
    st.p = p; setPanelProgress(p, false);
    st.hist.push([e.clientY, performance.now()]); if (st.hist.length > 5) st.hist.shift();
  });
  const end = e => {
    if (!st) return;
    const s0 = st; st = null;
    if (!s0.active) { if ((isPullbar || s0.onPull) && s0.tap && e.type === 'pointerup') setPanel(!W.panelOpen); return; }
    const a = s0.hist[0], b = s0.hist[s0.hist.length - 1];
    const v = (b[0] - a[0]) / Math.max(1, b[1] - a[1]); // px/ms
    const open = v > .35 ? true : v < -.35 ? false : (s0.p || 0) > .5;
    if (open !== W.panelOpen) haptic();
    setPanel(open);
  };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
attachPanelDrag(document.getElementById('top'), false);
addEventListener('resize', () => { if ($('#panel')) setPanelProgress(W.panelOpen ? 1 : 0, false); });

function renderPanel() {
  const body = $('#pbody'), foot = $('#pfoot'); if (!body) return;
  const tabChanged = W.footTab !== W.panelTab;
  let html;
  if (W.panelTab === 'backlog') {
    const list = sortTodos(S.todos.filter(t => !t.date && !t.projectId));
    const open = list.filter(t => !t.done), done = list.filter(t => t.done);
    html = list.length
      ? open.map(t => todoHtml(t)).join('') + (done.length ? `<div class="sect-label"><span class="bar"></span>Erledigt · ${done.length}<button style="margin-left:auto;color:var(--accent);letter-spacing:0;text-transform:none;font-size:12px" data-act="backlog-clear">Leeren</button></div>` + done.map(t => todoHtml(t)).join('') : '')
      : `<div class="empty">${icon('inbox')}<div>Dein Backlog ist leer</div></div>`;
    if (tabChanged) foot.innerHTML = `<div class="addbar"><input type="text" placeholder="Für später notieren …" data-links data-enter="backlog-add" enterkeyhint="done" autocomplete="off"><button class="plusbtn" data-act="backlog-add">${icon('plus')}</button></div>`;
  } else if (W.panelTab === 'activity') {
    if (tabChanged) foot.innerHTML = '';
    html = activityHtml();
  } else {
    if (tabChanged) foot.innerHTML = '';
    html = archiveHtml();
  }
  if (tabChanged) {
    body.innerHTML = `<div class="fadein">${html}</div>`;
    const hm = body.querySelector('.heat'); if (hm) hm.scrollLeft = hm.scrollWidth;
  } else morphInto(body.firstElementChild || body, html);
  W.footTab = W.panelTab;
}
ACT['backlog-add'] = el => {
  const input = el.tagName === 'INPUT' ? el : el.parentElement.querySelector('input');
  const v = input.value.trim(); if (!v) { input.focus(); return; }
  closeLinkPop(); newTodo(editToLink(v), null); input.value = ''; save(); haptic(); renderPanel(); App.renderNav();
  if (el.tagName !== 'INPUT') $('#pfoot input').focus();
};
ACT['backlog-clear'] = () => { S.todos = S.todos.filter(t => t.date || t.projectId || !t.done); save(); renderPanel(); };

function activityLevel(n) { return n <= 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : n <= 5 ? 3 : 4; }
function activityCounts() {
  const m = {};
  S.todos.forEach(t => { if (t.done && t.doneAt) { const d = D.fromTs(t.doneAt); m[d] = (m[d] || 0) + 1; } });
  if (typeof habitDoneDates === 'function') habitDoneDates().forEach(d => { m[d] = (m[d] || 0) + 1; });
  return m;
}
function activityHtml() {
  const counts = activityCounts();
  const td = D.today(); const ws = D.weekStart(td); const we = D.add(ws, 6);
  const wk = S.todos.filter(t => t.date && t.date >= ws && t.date <= we);
  const done = wk.filter(t => t.done).length;
  const open = wk.filter(t => !t.done && t.date >= td).length;
  const expired = wk.filter(t => !t.done && t.date < td).length;
  const focusMin = S.focusLog.filter(f => f.date >= ws && f.date <= we).reduce((a, f) => a + f.min, 0);
  const habitWeek = typeof habitCheckinsBetween === 'function' ? habitCheckinsBetween(ws, td) : 0;
  const totalDone = S.todos.filter(t => t.done).length;
  const acc = currentPalette().accent;
  return `
    <div style="margin-top:6px">${heatGrid(26, d => activityLevel(counts[d] || 0), acc)}</div>
    <div class="legend">Weniger ${[0, 1, 2, 3, 4].map(l => `<i style="background:${l ? alpha(acc, [0, .35, .55, .78, 1][l]) : 'var(--cell)'}"></i>`).join('')} Mehr</div>
    <div class="sect-label"><span class="bar"></span>Übersicht · KW ${D.weekNo(td)}</div>
    <div class="statlist">
      <div class="statrow">${icon('plusCircle')}Angelegt<b>${wk.length}</b></div>
      <div class="statrow">${icon('checkCircle')}Erledigt<b>${done}</b></div>
      <div class="statrow">${icon('circle')}Offen<b>${open}</b></div>
      <div class="statrow">${icon('clock')}Abgelaufen<b>${expired}</b></div>
    </div>
    <div class="sect-label"><span class="bar"></span>Habits & Fokus</div>
    <div class="statlist">
      <div class="statrow">${icon('flame')}Habit-Check-ins diese Woche<b>${habitWeek}</b></div>
      <div class="statrow">${icon('focus')}Fokuszeit diese Woche<b>${focusMin} Min</b></div>
      <div class="statrow">${icon('trophy')}Erledigt insgesamt<b>${totalDone}</b></div>
    </div>`;
}
function archiveHtml() {
  const td = D.today(); const cur = D.weekStart(td);
  const ws = D.add(cur, W.archOffset * 7);
  const dated = S.todos.filter(t => t.date).map(t => t.date).sort();
  const earliest = dated.length ? D.weekStart(dated[0]) : cur;
  const canPrev = ws > earliest;
  const days = Array.from({ length: 7 }, (_, i) => D.add(ws, i));
  const all = S.todos.filter(t => t.date >= ws && t.date <= days[6]);
  const done = all.filter(t => t.done).length;
  let h = `<div class="archnav"><button class="roundbtn" data-act="arch-nav" data-d="-1" ${canPrev ? '' : 'disabled'}>${icon('chevL')}</button><div class="lbl">KW ${D.weekNo(ws)} · ${D.range(ws)}<small>${all.length ? `${done} von ${all.length} erledigt` : 'Keine Todos'}</small></div><button class="roundbtn" data-act="arch-nav" data-d="1" ${W.archOffset < -1 ? '' : 'disabled'}>${icon('chevR')}</button></div>`;
  if (!all.length) return h + `<div class="empty">${icon('archive')}<div>Keine Todos in dieser Woche</div></div>`;
  days.forEach((d, i) => {
    const l = todosOn(d); if (!l.length) return;
    h += `<div class="wl-day"><div class="wl-head"><span class="dot" style="background:${tabColor(i)}"></span>${D.long(d)}<span class="n">${l.filter(t => t.done).length}/${l.length}</span></div>${l.map(t => todoHtml(t, { restore: true })).join('')}</div>`;
  });
  return h;
}
ACT['arch-nav'] = el => { W.archOffset = Math.min(-1, W.archOffset + (+el.dataset.d)); W.footTab = null; renderPanel(); };

/* ---------- Fokus-Timer ---------- */
let audioCtx = null, focusTick = null;
function beep() {
  try {
    if (!audioCtx) return;
    [0, .25, .5].forEach((t, i) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.frequency.value = [660, 880, 990][i]; o.type = 'sine';
      g.gain.setValueAtTime(.0001, audioCtx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(.25, audioCtx.currentTime + t + .02);
      g.gain.exponentialRampToValueAtTime(.0001, audioCtx.currentTime + t + .35);
      o.connect(g).connect(audioCtx.destination); o.start(audioCtx.currentTime + t); o.stop(audioCtx.currentTime + t + .4);
    });
  } catch (e) { }
}
function focusState() {
  if (!S.focus) S.focus = { taskId: null, dur: S.settings.focusMin || 25, endAt: null, left: null, running: false, finished: false };
  return S.focus;
}
function focusLeft(f) { return f.running ? Math.max(0, f.endAt - Date.now()) : (f.left != null ? f.left : f.dur * 60000); }
function finishFocus(silent) {
  const f = focusState();
  f.running = false; f.left = 0; f.finished = true; f.endAt = null;
  S.focusLog.push({ date: D.today(), min: f.dur, taskId: f.taskId, at: Date.now() });
  save();
  if (!silent) { beep(); haptic(); confetti(innerWidth / 2, innerHeight / 2.6); }
  App.renderTop();
}
function checkFocusFinished() { const f = S.focus; if (f && f.running && Date.now() >= f.endAt) { finishFocus(true); toast('Fokus-Runde beendet 🎉'); } }
function openFocus(taskId) {
  const f = focusState();
  if (taskId && !f.running) { f.taskId = taskId; f.finished = false; f.left = null; }
  openSheet({
    title: 'Fokus', leftLabel: 'Schließen',
    onClose() { clearInterval(focusTick); },
    render(body) {
      const draw = () => {
        const td = D.today();
        const tasks = S.todos.filter(t => !t.done && (t.date === td || (t.date && t.date < td) || t.id === f.taskId));
        const sessions = S.focusLog.filter(x => x.date === td);
        const task = f.taskId && findTodo(f.taskId);
        const C = 2 * Math.PI * 120;
        body.innerHTML = `<div class="focus">
          <div class="ftask"><select data-chg="focus-task" ${f.running ? 'disabled' : ''}><option value="">Ohne Aufgabe – einfach fokussieren</option>${tasks.map(t => `<option value="${t.id}" ${t.id === f.taskId ? 'selected' : ''}>${esc(plainText(t.title))}</option>`).join('')}</select></div>
          <div class="ring"><svg viewBox="0 0 260 260"><circle class="bgc" cx="130" cy="130" r="120"/><circle class="fg" id="fring" cx="130" cy="130" r="120" stroke-dasharray="${C}" stroke-dashoffset="0"/></svg>
            <div class="time"><b id="ftime">--:--</b><span id="fstate"></span></div></div>
          ${f.finished ? `<div class="helper strong" style="text-align:center;margin:0 0 16px">Stark! ${f.dur} Minuten geschafft.</div>
            <div class="fbtns">${task && !task.done ? `<button class="bigbtn" data-act="focus-done">${icon('check')}Aufgabe erledigt</button>` : ''}<button class="bigbtn sec" data-act="focus-reset">${icon('reset')}Neue Runde</button></div>`
            : `<div class="durs">${[15, 25, 45, 60].map(m => `<button class="chip ${f.dur === m ? 'on' : ''}" data-act="focus-dur" data-m="${m}" ${f.running || f.left != null ? 'disabled' : ''}>${m} Min</button>`).join('')}</div>
            <div class="fbtns"><button class="bigbtn" data-act="focus-start">${f.running ? icon('pause') + 'Pause' : icon('play') + (f.left != null ? 'Weiter' : 'Start')}</button>${f.left != null || f.running ? `<button class="bigbtn sec" data-act="focus-reset">${icon('reset')}Zurücksetzen</button>` : ''}</div>`}
          <p class="helper" style="text-align:center;margin-top:22px">Heute fokussiert: ${sessions.reduce((a, s) => a + s.min, 0)} Min · ${plural(sessions.length, 'Runde', 'Runden')}<br>Der Timer läuft weiter, auch wenn du das Fenster schließt.</p>
        </div>`;
        tick();
      };
      const tick = () => {
        if (f.running && Date.now() >= f.endAt) { finishFocus(false); draw(); return; }
        const left = focusLeft(f); const total = f.dur * 60000;
        const m = Math.floor(left / 60000), s = Math.floor(left / 1000) % 60;
        const te = $('#ftime', body); if (!te) return;
        te.textContent = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
        $('#fstate', body).textContent = f.finished ? 'Fertig' : f.running ? 'Läuft' : f.left != null ? 'Pausiert' : 'Bereit';
        const C = 2 * Math.PI * 120; $('#fring', body).setAttribute('stroke-dashoffset', String(C * (1 - left / total)));
      };
      CHG['focus-task'] = el => { f.taskId = el.value || null; save(); };
      ACT['focus-dur'] = el => { f.dur = +el.dataset.m; S.settings.focusMin = f.dur; save(); draw(); };
      ACT['focus-start'] = () => {
        try { if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) { }
        if (f.running) { f.left = Math.max(0, f.endAt - Date.now()); f.running = false; f.endAt = null; }
        else { f.endAt = Date.now() + focusLeft(f); f.running = true; f.left = null; f.finished = false; }
        haptic(); save(); draw(); App.renderTop();
      };
      ACT['focus-reset'] = () => { f.running = false; f.left = null; f.endAt = null; f.finished = false; save(); draw(); App.renderTop(); };
      ACT['focus-done'] = () => { const t = findTodo(f.taskId); if (t) { t.done = true; t.doneAt = Date.now(); } f.finished = false; f.left = null; f.taskId = null; save(); confetti(innerWidth / 2, innerHeight / 2.5); App.refresh(); draw(); };
      draw();
      clearInterval(focusTick); focusTick = setInterval(tick, 500);
    },
  });
}
