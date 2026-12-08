/* ============ Wochenkompass – Habits (Serien, Check-ins, Statistik, Abzeichen) ============ */
'use strict';

const BADGES = [
  // Wachstum: aus einem Samenkorn wird ein Baum mit Jahresringen
  { n: 'Samenkorn', d: 3, i: 'dot' }, { n: 'Keimling', d: 7, i: 'sprout' }, { n: 'Setzling', d: 14, i: 'leaf' },
  { n: 'Bäumchen', d: 30, i: 'flower' }, { n: 'Eiche', d: 66, i: 'tree' }, { n: 'Mammutbaum', d: 100, i: 'mountain' }, { n: 'Jahresring', d: 365, i: 'target' },
];
const TODO_BADGES = [
  { id: 't1', n: 'Erster Haken', i: 'check', test: s => s.done >= 1, sub: '1 Todo erledigt' },
  { id: 't25', n: 'Fleißig', i: 'checkCircle', test: s => s.done >= 25, sub: '25 Todos' },
  { id: 't100', n: 'Macher', i: 'rocket', test: s => s.done >= 100, sub: '100 Todos' },
  { id: 't500', n: 'Unaufhaltsam', i: 'mountain', test: s => s.done >= 500, sub: '500 Todos' },
  { id: 'pw', n: 'Perfekte Woche', i: 'star', test: s => s.perfect, sub: 'Alle Todos einer Woche (min. 5)' },
  { id: 'f10', n: 'Fokussiert', i: 'focus', test: s => s.focusN >= 10, sub: '10 Fokus-Runden' },
  { id: 'f1000', n: 'Tiefenfokus', i: 'target', test: s => s.focusMin >= 1000, sub: '1000 Fokus-Minuten' },
  { id: 'h100', n: 'Hundert Haken', i: 'flame', test: s => s.checkins >= 100, sub: '100 Habit-Check-ins' },
];

/* ---------- Daten & Berechnung ---------- */
function activeHabits() { return S.habits.filter(h => !h.archived).sort((a, b) => a.order - b.order); }
function findHabit(id) { return S.habits.find(h => h.id === id); }
function hlog(h, d) { return (S.logs[h.id] || {})[d]; }
function setHlog(h, d, entry) {
  S.logs[h.id] = S.logs[h.id] || {};
  if (entry) S.logs[h.id][d] = entry; else delete S.logs[h.id][d];
}
function habitStart(h) {
  let s = h.start || D.fromTs(h.createdAt);
  const keys = Object.keys(S.logs[h.id] || {});
  for (const k of keys) if (k < s) s = k;
  return s;
}
function isDone(h, d) {
  const l = hlog(h, d); const v = l ? (l.v || 0) : 0;
  if (h.type === 'quit') return d >= habitStart(h) && d <= D.today() && v <= 0;
  if (h.tracking === 'count') return v >= Math.max(1, h.goalPerDay || 1);
  if (h.tracking === 'value') return h.valueGoal > 0 ? v >= h.valueGoal : v > 0;
  return v >= 1;
}
function isPartial(h, d) {
  if (h.type === 'quit') return false;
  const l = hlog(h, d); const v = l ? (l.v || 0) : 0;
  return v > 0 && !isDone(h, d);
}
function isSlip(h, d) { if (h.type !== 'quit') return false; const l = hlog(h, d); return !!(l && l.v > 0); }
function tagWord(n) { return n === 1 ? 'Tag' : 'Tage'; }
/* Varianten: verschiedene Farben innerhalb eines Habits (z. B. Training: Push rot, Pull blau, Beine grün) */
function variants(h) { return (h.variants || []).filter(x => x && x.name); }
function variantOf(h, d) { const l = hlog(h, d); return l && l.c ? variants(h).find(x => x.id === l.c) : null; }
function dayColor(h, d) { const v = variantOf(h, d); return v ? v.color : h.color; }
function legendHtml(h, counts) {
  const vs = variants(h); if (!vs.length) return '';
  return `<div class="hlegend">${vs.map(x => `<span><i style="background:${x.color}"></i>${esc(x.name)}${counts ? ` <b>${counts[x.id] || 0}</b>` : ''}</span>`).join('')}</div>`;
}

function streakInfo(h) {
  const td = D.today(); const start = habitStart(h);
  const target = h.type === 'quit' ? 7 : (h.perWeek || 7);
  if (target >= 7) {
    let d = isDone(h, td) ? td : D.add(td, -1), cur = 0;
    while (d >= start && isDone(h, d)) { cur++; d = D.add(d, -1); }
    let best = 0, run = 0;
    for (let x = start; x <= td; x = D.add(x, 1)) { if (isDone(h, x)) { run++; if (run > best) best = run; } else run = 0; }
    return { cur, best: Math.max(best, cur) };
  }
  // Flexibel: x Tage pro Woche – die Serie hält, solange jede Woche ihr Ziel erreicht
  const weeks = [];
  for (let ws = D.weekStart(start); ws <= td; ws = D.add(ws, 7)) {
    let cnt = 0;
    for (let i = 0; i < 7; i++) { const d = D.add(ws, i); if (d > td) break; if (isDone(h, d)) cnt++; }
    const isCur = ws === D.weekStart(td);
    let ok = cnt >= target;
    if (isCur && !ok) { const remaining = (6 - D.dow(td)) + (isDone(h, td) ? 0 : 1); ok = cnt + remaining >= target; }
    weeks.push({ cnt, ok });
  }
  let cur = 0;
  for (let i = weeks.length - 1; i >= 0; i--) { if (weeks[i].ok) cur += weeks[i].cnt; else break; }
  let best = 0, run = 0;
  weeks.forEach(w => { if (w.ok) { run += w.cnt; best = Math.max(best, run); } else run = 0; });
  return { cur, best: Math.max(best, cur) };
}
function doneDates(h) {
  if (h.type === 'quit') {
    const res = []; const td = D.today();
    for (let d = habitStart(h); d <= td; d = D.add(d, 1)) if (isDone(h, d)) res.push(d);
    return res;
  }
  return Object.keys(S.logs[h.id] || {}).filter(d => isDone(h, d)).sort();
}
function habitDoneDates() { const r = []; S.habits.forEach(h => { if (h.type !== 'quit') r.push(...doneDates(h)); }); return r; }
function habitCheckinsBetween(a, b) { let n = 0; activeHabits().forEach(h => { if (h.type !== 'quit') n += doneDates(h).filter(d => d >= a && d <= b).length; }); return n; }
function weekCount(h, ws = D.weekStart(D.today())) { let n = 0; for (let i = 0; i < 7; i++) if (isDone(h, D.add(ws, i))) n++; return n; }
function valueText(h, v) {
  if (h.tracking === 'count') return `${v || 0}/${Math.max(1, h.goalPerDay || 1)}`;
  if (h.tracking === 'value') return v ? (Math.round(v * 100) / 100).toString().replace('.', ',') + (h.unit ? ' ' + h.unit : '') : '–';
  return v ? '✓' : '';
}

/* ---------- Hauptansicht ---------- */
function renderHabits(view) {
  const td = D.today(); const hs = activeHabits();
  let html = `<div class="datehdr">${D.long(td)}</div>`;
  if (!hs.length) {
    html += `<div class="emptycard" data-key="empty">${icon('grid', 'xl').replace('class="ic xl"', 'class="ic xl" style="width:56px;height:56px;color:var(--faint);stroke-width:1.5"')}<h3>Noch keine Gewohnheiten</h3><p>Was möchtest du regelmäßig tun? Leg deine erste Gewohnheit an – Wochenkompass zählt die Tage für dich und lässt deine Serie wachsen.</p><button class="bigbtn" data-act="habit-new">${icon('plus')}Hinzufügen</button></div>`;
  } else {
    const doneN = hs.filter(h => isDone(h, td)).length;
    const streaks = hs.map(h => streakInfo(h).cur); const longest = Math.max(0, ...streaks);
    const open = S.settings.summaryOpen;
    html += `<div class="sumcard ${open ? '' : 'closed'}" data-key="sum"><div class="row"><div class="col"><div class="lbl">Heute erledigt</div><div class="big">${doneN}<small> / ${hs.length}</small></div></div>
      <div class="col extra">${icon('flame', 'lg')}<div class="lbl" style="margin-top:12px">Beste laufende Serie</div><div class="streakv">${longest} ${tagWord(longest)}</div></div>
      <button class="tog" data-act="sum-toggle">${icon('chevU')}</button></div><div class="pbar"><i style="width:${hs.length ? doneN / hs.length * 100 : 0}%"></i></div></div>`;
    html += `<div class="hsect" data-key="hsect"><h3>Habits</h3><div class="vtoggle"><button class="${S.settings.habitView === 'heat' ? 'on' : ''}" data-act="hview" data-v="heat" aria-label="Heatmap">${icon('grid')}</button><button class="${S.settings.habitView === 'week' ? 'on' : ''}" data-act="hview" data-v="week" aria-label="Woche">${icon('calgrid')}</button></div></div>`;
    const cats = [...new Set(hs.flatMap(h => h.categories || []))];
    let filter = S.settings.habitFilter; if (filter !== 'Alle' && !cats.includes(filter)) filter = 'Alle';
    if (cats.length) html += `<div class="catchips" data-key="cats">${['Alle', ...cats].map(c => `<button class="chip ${c === filter ? 'on' : ''}" data-act="hfilter" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;
    html += hs.filter(h => filter === 'Alle' || (h.categories || []).includes(filter)).map(habitCardHtml).join('');
    html += `<button class="bigbtn sec addhabit" data-key="addh" data-act="habit-new">${icon('plus')}Neuer Habit</button>`;
  }
  const hv = $('#hview');
  if (hv) morphInto(hv, html);
  else view.innerHTML = `<div class="hview fadein" id="hview">${html}</div>`;
  // Reihenfolge ändern: lange drücken und ziehen (ohne Ziehen öffnet sich das Menü)
  makeSortable($('#hview'), {
    item: '.hcard', canStart: (el, e) => !e.target.closest('.hcheck'),
    onMenu: el => habitMenu(el, findHabit(el.dataset.id)),
    onDrop: () => { $$('#hview .hcard').forEach((el, i) => { const h = findHabit(el.dataset.id); if (h) h.order = i + 1; }); save(); App.refresh(); },
  });
}

function habitCardHtml(h) {
  const td = D.today(); const c = h.color; const l = hlog(h, td); const v = l ? l.v || 0 : 0;
  const done = isDone(h, td); const si = streakInfo(h); const dc = dayColor(h, td);
  let sub;
  if (h.type === 'quit') sub = `${icon('shield')}${si.cur} ${tagWord(si.cur)} durchgehalten`;
  else {
    sub = `${icon('flame')}${si.cur} ${tagWord(si.cur)}`;
    if ((h.perWeek || 7) < 7) sub += ` · ${weekCount(h)}/${h.perWeek} diese Woche`;
    if (h.tracking !== 'check') sub += ` · heute ${valueText(h, v)}`;
  }
  let btn;
  if (h.type === 'quit') {
    const slip = isSlip(h, td);
    btn = `<button class="hcheck done" style="background:${slip ? 'var(--danger)' : c}" data-act="habit-check" data-id="${h.id}" data-nolp>${icon(slip ? 'x' : 'shield')}</button>`;
  } else if (h.tracking === 'count') {
    const g = Math.max(1, h.goalPerDay || 1);
    btn = `<button class="hcheck ${done ? 'done' : ''}" style="${done ? 'background:' + dc : ''}" data-act="habit-check" data-id="${h.id}" data-nolp>${done ? '' : `<span class="fill" style="background:${dc};height:${Math.min(100, v / g * 100)}%"></span>`}${done ? icon('check') : icon('plus')}<span>${v}/${g}</span></button>`;
  } else if (h.tracking === 'value') {
    btn = `<button class="hcheck ${done ? 'done' : ''}" style="${done ? 'background:' + dc : ''}" data-act="habit-check" data-id="${h.id}" data-nolp>${done ? icon('check') : icon('plus')}${v ? `<span>${valueText(h, v)}</span>` : ''}</button>`;
  } else {
    btn = `<button class="hcheck ${done ? 'done' : ''}" style="${done ? 'background:' + dc : ''}" data-act="habit-check" data-id="${h.id}" data-nolp>${icon('check')}</button>`;
  }
  const body = S.settings.habitView === 'heat' ? cardHeatHtml(h, 15) : stripHtml(h);
  return `<div class="hcard" style="--hc:${c}" data-id="${h.id}" data-key="${h.id}">
    <div class="main" data-act="habit-open" data-id="${h.id}">
      <div class="ttl"><div class="hicon" style="background:${alpha(c, .16)};color:${c}">${icon(h.icon)}</div><div style="min-width:0"><div class="name">${esc(h.title)}</div><div class="hsub">${sub}</div></div></div>
      ${body}${legendHtml(h)}
    </div>${btn}</div>`;
}
function stripHtml(h) {
  const td = D.today(); const ws = D.weekStart(td);
  let a = '', b = '';
  for (let i = 0; i < 7; i++) {
    const d = D.add(ws, i);
    a += `<div class="dn ${d === td ? 'today' : ''}">${WD_SHORT[i]}</div>`;
    const cls = d > td ? 'future' : isSlip(h, d) ? 'slip' : isDone(h, d) ? 'done' : isPartial(h, d) ? 'part' : '';
    b += `<div class="dd ${cls}"${cls === 'done' || cls === 'part' ? ` style="--hc:${dayColor(h, d)}"` : ''}>${D.parse(d).getDate()}</div>`;
  }
  return `<div class="wstrip">${a}${b}</div>`;
}
function cardHeatHtml(h, weeks) {
  const td = D.today(); const start = D.add(D.weekStart(td), -(weeks - 1) * 7);
  let cells = '';
  for (let w = 0; w < weeks; w++) for (let i = 0; i < 7; i++) {
    const d = D.add(start, w * 7 + i);
    if (d > td) { cells += '<i class="c f"></i>'; continue; }
    const bg = isSlip(h, d) ? 'var(--danger)' : isDone(h, d) ? dayColor(h, d) : isPartial(h, d) ? alpha(dayColor(h, d), .45) : '';
    cells += `<i class="c" ${bg ? `style="background:${bg}"` : ''}></i>`;
  }
  return `<div class="mheat-wrap"><div class="mheat-days">${WD_SHORT.map(w => `<span>${w}</span>`).join('')}</div><div class="mheat" style="flex:1;grid-template-columns:repeat(${weeks},1fr)">${cells}</div></div>`;
}

/* Habits in der Tagesansicht der Woche */
function habitsForDayHtml(d) {
  const hs = activeHabits().filter(h => h.type !== 'quit'); if (!hs.length) return '';
  const td = D.today();
  const nDone = hs.filter(h => isDone(h, d)).length, open = S.settings.dayHabitsOpen !== false;
  return `<button class="sect-label dh-head ${open ? 'open' : ''}" data-act="dh-fold" data-key="dhh"><span class="bar"></span>Habits<span class="dh-cnt">${nDone}/${hs.length}</span>${icon('chevD', 'dh-chev')}</button><div class="dhwrap ${open ? 'open' : ''}" data-key="dhw"><div class="dhabits">${hs.map(h => {
    const done = isDone(h, d); const fut = d > td; const l = hlog(h, d);
    const st = h.tracking !== 'check' ? `<span class="st">${valueText(h, l ? l.v : 0)}</span>` : '';
    return `<button data-key="dh${h.id}" class="dhabit ${done ? 'done' : ''} ${fut ? 'disabled' : ''}" style="${done ? 'background:' + dayColor(h, d) : ''}" data-act="dh-toggle" data-id="${h.id}" data-date="${d}" ${fut ? 'disabled' : ''}><span class="hi" style="background:${done ? 'rgba(255,255,255,.22)' : alpha(h.color, .16)};color:${done ? '#fff' : h.color}">${icon(done ? 'check' : h.icon)}</span><span class="nm">${esc(h.title)}</span>${st}</button>`;
  }).join('')}</div></div>`;
}
/* Habits in der Woche ein-/ausklappen (gilt für alle Tage, weich animiert) */
ACT['dh-fold'] = () => {
  const open = S.settings.dayHabitsOpen === false; S.settings.dayHabitsOpen = open; save(); haptic();
  $$('.dh-head').forEach(e => e.classList.toggle('open', open));
  $$('.dhwrap').forEach(e => e.classList.toggle('open', open));
};

/* ---------- Check-ins ---------- */
function habitCheck(h, d, el, opts = {}) {
  if (d > D.today()) return;
  const before = isDone(h, d); const bestBefore = streakInfo(h).best;
  const l = hlog(h, d);
  if (h.type === 'quit') {
    if (isSlip(h, d)) { setHlog(h, d, l && l.note ? { v: 0, t: l.t, note: l.note } : null); toast('Ausrutscher entfernt'); }
    else {
      openMenu(el, [
        { label: 'Ausrutscher am ' + D.short(d) + ' eintragen', icon: 'x', danger: true, act: () => { setHlog(h, d, { v: 1, t: Date.now(), note: l ? l.note || '' : '' }); save(); App.refresh(); refreshLayers(); } },
        { label: 'Weiter durchhalten 💪', icon: 'shield', act: () => { } },
      ], `„${h.title}“ – ${streakInfo(h).cur} ${tagWord(streakInfo(h).cur)} durchgehalten`);
      return;
    }
  } else if (h.tracking === 'value') { openHabitDay(h, d); return; }
  else if (variants(h).length && !(l && l.v > 0) && !opts.variant) {
    // Erst die Variante wählen (z. B. Push, Pull, Beine)
    openMenu(el, variants(h).map(x => ({ label: x.name, color: x.color, act: () => habitCheck(h, d, el, { variant: x.id }) })), `${h.title} – welche Variante?`);
    return;
  }
  else if (h.tracking === 'count') {
    const v = (l ? l.v || 0 : 0) + 1;
    setHlog(h, d, { v, t: Date.now(), note: l ? l.note || '' : '', c: opts.variant || (l && l.c) || null });
  } else {
    if (before) setHlog(h, d, l && l.note ? { v: 0, t: l.t, note: l.note } : null);
    else setHlog(h, d, { v: 1, t: Date.now(), note: l ? l.note || '' : '', c: opts.variant || null });
  }
  save(); pop(el);
  const after = isDone(h, d);
  if (!before && after) {
    haptic(); if (el && el.isConnected) burstAt(el, [dayColor(h, d), '#ffffff', alpha(dayColor(h, d), .6)]);
    const bestAfter = streakInfo(h).best;
    const nb = BADGES.find(b => bestBefore < b.d && bestAfter >= b.d);
    if (nb) setTimeout(() => toast(`Neues Abzeichen: ${nb.n} 🔥`), 500);
    checkAchievementsSoon();
  } else haptic();
  App.refresh(); refreshLayers();
}
ACT['habit-check'] = el => { const h = findHabit(el.dataset.id); if (h) habitCheck(h, D.today(), el); };
ACT['dh-toggle'] = el => { const h = findHabit(el.dataset.id); if (h) habitCheck(h, el.dataset.date, el); };
ACT['habit-open'] = el => openHabitDetails(el.dataset.id);
ACT['habit-new'] = () => openHabitEditor(null);
ACT['sum-toggle'] = () => { S.settings.summaryOpen = !S.settings.summaryOpen; save(); App.refresh(); };
ACT.hview = el => { S.settings.habitView = el.dataset.v; save(); App.refresh(); };
ACT.hfilter = el => { S.settings.habitFilter = el.dataset.c; save(); App.refresh(); };

LP.habit = el => habitMenu(el, findHabit(el.dataset.id));
function habitMenu(el, h) {
  if (!h) return;
  const td = D.today(), yd = D.add(td, -1);
  const items = [];
  if (h.type === 'quit') {
    items.push({ label: isSlip(h, td) ? 'Heutigen Ausrutscher entfernen' : 'Ausrutscher heute eintragen', icon: 'x', act: () => { isSlip(h, td) ? habitCheck(h, td, null) : (setHlog(h, td, { v: 1, t: Date.now(), note: '' }), save(), App.refresh(), refreshLayers()); } });
    items.push({ label: isSlip(h, yd) ? 'Gestrigen Ausrutscher entfernen' : 'Ausrutscher gestern eintragen', icon: 'history', act: () => { if (isSlip(h, yd)) setHlog(h, yd, null); else setHlog(h, yd, { v: 1, t: Date.now() - 86400000, note: '' }); save(); App.refresh(); refreshLayers(); } });
  } else if (h.tracking === 'count') {
    const v = hlog(h, td) ? hlog(h, td).v || 0 : 0;
    items.push({ label: '+1 eintragen', icon: 'plus', act: () => habitCheck(h, td, el) });
    if (v > 0) items.push({ label: '−1 entfernen', icon: 'minus', act: () => { const l = hlog(h, td); setHlog(h, td, l.v - 1 > 0 || l.note ? { v: l.v - 1, t: l.t, note: l.note || '' } : null); save(); App.refresh(); refreshLayers(); } });
    items.push({ label: 'Gestern bearbeiten', icon: 'history', act: () => openHabitDay(h, yd) });
  } else if (h.tracking === 'value') {
    items.push({ label: 'Wert für heute eintragen', icon: 'edit', act: () => openHabitDay(h, td) });
    items.push({ label: 'Gestern eintragen', icon: 'history', act: () => openHabitDay(h, yd) });
  } else {
    items.push({ label: isDone(h, td) ? 'Heutigen Check-in entfernen' : 'Heute abhaken', icon: 'check', act: () => habitCheck(h, td, null) });
    items.push({ label: 'Gestern eintragen/ rückgängig', icon: 'history', act: () => habitCheck(h, yd, null) });
  }
  items.push({ label: 'Tag & Notiz bearbeiten', icon: 'note', act: () => openHabitDay(h, td) }, { sep: 1 },
    { label: 'Details öffnen', icon: 'bars', act: () => openHabitDetails(h.id) },
    { label: 'Bearbeiten', icon: 'edit', act: () => openHabitEditor(h.id) },
    { label: 'Teilen', icon: 'share', act: () => shareHabit(h) },
    { label: 'Archivieren', icon: 'archive', danger: true, act: () => archiveHabit(h) });
  openMenu(el, items);
}
function shareHabit(h) {
  const s = streakInfo(h);
  shareText(h.type === 'quit' ? `🛡️ Seit ${s.cur} ${tagWord(s.cur)} durchgehalten: „${h.title}“ – mit Wochenkompass` : `🔥 ${s.cur} ${tagWord(s.cur)} Serie bei „${h.title}“ (Rekord: ${s.best}) – mit Wochenkompass`);
}
function archiveHabit(h) {
  const card = $(`.hcard[data-key="${h.id}"]`);
  if (card && !card.dataset.out) { card.dataset.out = '1'; animateOut(card, () => archiveHabit(h)); return; }
  h.archived = true; save(); App.refresh();
  LAYERS.slice().forEach(l => { if (l.habitId === h.id) closeLayer(l); });
  toast('Habit archiviert', 'Rückgängig', () => { h.archived = false; save(); App.refresh(); });
}
function deleteHabit(h) {
  confirmSheet({
    title: 'Habit löschen?', text: `„${h.title}“ und alle Check-ins werden endgültig gelöscht.`, onOk: () => {
      S.habits = S.habits.filter(x => x.id !== h.id); delete S.logs[h.id]; save(); App.refresh();
      LAYERS.slice().forEach(l => { if (l.habitId === h.id || l.isEditor) closeLayer(l); });
      refreshLayers(); toast('Habit gelöscht');
    },
  });
}

/* ---------- Tag & Notiz ---------- */
function openHabitDay(h, date) {
  const orig = date; let d = date;
  const l = hlog(h, d) || {};
  let v = l.v || 0; let vc = l.c || null;
  const timeStr = l.t ? new Date(l.t).toTimeString().slice(0, 5) : new Date().toTimeString().slice(0, 5);
  openSheet({
    title: 'Tag & Notiz', full: false, rightLabel: 'Speichern', grab: true,
    render(body, obj) {
      const ctrl = () => {
        if (h.type === 'quit') return `<div class="srow">${icon('x')}<div class="lbl">Ausrutscher an diesem Tag</div>${toggleHtml('hd-v', v > 0)}</div>`;
        if (h.tracking === 'count') return `<div class="srow">${icon('plusCircle')}<div class="lbl">Anzahl<small>Ziel: ${Math.max(1, h.goalPerDay || 1)} pro Tag</small></div><b id="hd-cnt" style="min-width:28px;text-align:center">${v}</b><div class="stepper"><button data-act="hd-step" data-s="-1">${icon('minus')}</button><button data-act="hd-step" data-s="1">${icon('plus')}</button></div></div>`;
        if (h.tracking === 'value') return `<div class="srow">${icon('edit')}<div class="lbl">Wert${h.unit ? ' (' + esc(h.unit) + ')' : ''}${h.valueGoal ? `<small>Tagesziel: ${h.valueGoal}</small>` : ''}</div><input type="text" inputmode="decimal" id="hd-val" value="${v || ''}" placeholder="0" style="width:110px"></div>`;
        return `<div class="srow">${icon('check')}<div class="lbl">Erledigt</div>${toggleHtml('hd-v', v > 0)}</div>`;
      };
      body.innerHTML = `<div class="hicon" style="background:${alpha(h.color, .16)};color:${h.color};margin:0 auto 10px">${icon(h.icon)}</div>
        <div style="text-align:center;font-size:18px;font-weight:600;margin-bottom:14px">${esc(h.title)}</div>
        <div class="group">
          <div class="srow">${icon('calendar')}<div class="lbl">Datum</div><input type="date" id="hd-date" value="${d}" max="${D.today()}"></div>
          ${ctrl()}
          ${variants(h).length && h.type !== 'quit' ? `<div class="srow" style="flex-wrap:wrap">${icon('palette')}<div class="lbl">Variante</div><div class="vpick">${variants(h).map(x => `<button class="chip ${vc === x.id ? 'on' : ''}" data-act="hd-var" data-v="${x.id}" style="--vc:${x.color}"><i style="background:${x.color}"></i>${esc(x.name)}</button>`).join('')}</div></div>` : ''}
          <div class="srow">${icon('clock')}<div class="lbl">Uhrzeit</div><input type="time" id="hd-time" value="${timeStr}"></div>
        </div>
        <div class="slabel">Notiz</div>
        <textarea class="field" id="hd-note" placeholder="Wie lief es?" style="min-height:90px">${esc(l.note || '')}</textarea>
        ${hlog(h, orig) ? `<div style="height:14px"></div><button class="bigbtn danger" data-act="hd-del">${icon('trash')}Eintrag löschen</button>` : ''}`;
      CHG['hd-v'] = el => { v = el.checked ? 1 : 0; };
      ACT['hd-var'] = el => { vc = vc === el.dataset.v ? null : el.dataset.v; $$('[data-act=hd-var]', body).forEach(b => b.classList.toggle('on', b.dataset.v === vc)); if (vc && h.tracking === 'check' && !v) { v = 1; const t = $('[data-chg=hd-v]', body); if (t) t.checked = true; } };
      ACT['hd-step'] = el => { v = Math.max(0, v + (+el.dataset.s)); $('#hd-cnt', body).textContent = v; };
      ACT['hd-del'] = () => { setHlog(h, orig, null); save(); closeLayer(obj); App.refresh(); refreshLayers(); toast('Eintrag gelöscht'); };
    },
    onSave(body) {
      d = $('#hd-date', body).value || orig;
      if (d > D.today()) { toast('Zukünftige Tage gehen noch nicht'); return false; }
      if (h.tracking === 'value' && h.type !== 'quit') v = parseFloat(($('#hd-val', body).value || '0').replace(',', '.')) || 0;
      const note = $('#hd-note', body).value.trim();
      const [hh, mm] = ($('#hd-time', body).value || '12:00').split(':').map(Number);
      const dt = D.parse(d); dt.setHours(hh, mm, 0, 0);
      const wasDone = isDone(h, d);
      if (d !== orig) setHlog(h, orig, null);
      setHlog(h, d, v > 0 || note ? { v, t: dt.getTime(), note, c: vc } : null);
      save();
      if (!wasDone && isDone(h, d) && h.type !== 'quit') { haptic(); confetti(innerWidth / 2, innerHeight / 2, [h.color, '#fff']); }
      App.refresh(); refreshLayers();
    },
  });
}

/* ---------- Editor ---------- */
function openHabitEditor(id) {
  const h = id ? findHabit(id) : null;
  const dr = h ? JSON.parse(JSON.stringify(h)) : {
    title: '', desc: '', icon: 'star', color: HABIT_COLORS[0], type: 'build', perWeek: 7, tracking: 'check', goalPerDay: 8, unit: '', valueGoal: 0,
    categories: [], reminders: [], goal: { target: 0, reward: '' }, start: D.today(),
  };
  dr.goal = dr.goal || { target: 0, reward: '' };
  dr.variants = (dr.variants || []).map(x => Object.assign({}, x));
  const layer = openSheet({
    title: '', rightLabel: 'Speichern',
    render(body) {
      const draw = () => {
        const st = body.scrollTop;
        let cells = '';
        for (let w = 0; w < 15; w++) for (let i = 0; i < 7; i++) {
          const on = ((w * 7 + i) * 37 % 11) < 5 && !(w === 14 && i > 3);
          cells += `<i class="c ${w === 14 && i > 3 ? 'f' : ''}" style="${on ? 'background:' + dr.color : ''}"></i>`;
        }
        const allCats = [...new Set(S.habits.flatMap(x => x.categories || []))].filter(c => !dr.categories.includes(c));
        body.innerHTML = `
          <h1 style="font-size:40px;margin:6px 4px 2px;font-weight:600;letter-spacing:-.5px">${h ? 'Habit bearbeiten' : 'Neuer Habit'}</h1>
          <div class="muted" style="margin:0 4px 18px;font-size:17px">Habit</div>
          <div class="ehead" style="--hc:${dr.color}">
            <div class="mheat-wrap"><div class="mheat-days">${WD_SHORT.map(w => `<span>${w}</span>`).join('')}</div><div class="mheat" style="flex:1;grid-template-columns:repeat(15,1fr)">${cells}</div></div>
            <div class="row"><button class="iconbtn" data-act="he-icons"><span style="background:${dr.color}">${icon(dr.icon)}</span></button><input class="title" id="he-title" placeholder="Name der Gewohnheit" value="${esc(dr.title)}" data-inp="he-title" autocomplete="off"></div>
            <textarea id="he-desc" placeholder="Beschreibung" data-inp="he-desc" rows="2">${esc(dr.desc)}</textarea>
          </div>
          <div class="box"><div class="bt">Habit-Typ</div><div class="seg"><button class="${dr.type === 'build' ? 'on' : ''}" data-act="he-type" data-v="build">Aufbauen</button><button class="${dr.type === 'quit' ? 'on' : ''}" data-act="he-type" data-v="quit">Aufhören</button></div></div>
          <p class="helper strong">${dr.type === 'build' ? 'Für Routinen, die du stärken willst – abhaken, mitzählen oder einen Wert notieren.' : 'Brich mit einer Gewohnheit. Jeder Tag ohne Ausrutscher zählt automatisch zu deiner Serie.'}</p>
          <div class="box"><div class="bt">Farbe wählen</div><div class="colors">${HABIT_COLORS.map(c => `<button style="background:${c}" class="${dr.color === c ? 'on' : ''}" data-act="he-color" data-c="${c}"></button>`).join('')}<label title="Eigene Farbe" style="${HABIT_COLORS.includes(dr.color) ? '' : 'box-shadow:0 0 0 3px var(--bg),0 0 0 5.5px var(--text)'}"><input type="color" value="${dr.color}" data-chg="he-ccolor"></label></div></div>
          ${dr.type === 'build' ? `
            <div class="box"><div class="inline"><div class="lbl">Tage pro Woche: ${dr.perWeek}</div><div class="stepper"><button data-act="he-pw" data-s="-1" ${dr.perWeek <= 1 ? 'disabled' : ''}>${icon('minus')}</button><button data-act="he-pw" data-s="1" ${dr.perWeek >= 7 ? 'disabled' : ''}>${icon('plus')}</button></div></div></div>
            <p class="helper strong">So oft pro Woche zählt als geschafft. Solange du das hältst, wächst deine Serie weiter.</p>
            <div class="box"><div class="bt">Tracking</div><div class="seg"><button class="${dr.tracking === 'check' ? 'on' : ''}" data-act="he-tr" data-v="check">Check</button><button class="${dr.tracking === 'count' ? 'on' : ''}" data-act="he-tr" data-v="count">Zähler</button><button class="${dr.tracking === 'value' ? 'on' : ''}" data-act="he-tr" data-v="value">Wert</button></div>
              ${dr.tracking === 'count' ? `<div class="inline" style="margin-top:16px"><div class="lbl">Ziel pro Tag: ${dr.goalPerDay}</div><div class="stepper"><button data-act="he-gpd" data-s="-1" ${dr.goalPerDay <= 1 ? 'disabled' : ''}>${icon('minus')}</button><button data-act="he-gpd" data-s="1">${icon('plus')}</button></div></div>` : ''}
              ${dr.tracking === 'value' ? `<div class="group" style="margin-top:16px;background:var(--bg)"><div class="srow"><div class="lbl">Einheit</div><input type="text" id="he-unit" value="${esc(dr.unit)}" placeholder="z. B. km, Seiten" data-inp="he-unit" style="width:150px"></div><div class="srow"><div class="lbl">Tagesziel<small>Optional – leer = jeder Wert zählt</small></div><input type="text" inputmode="decimal" id="he-vgoal" value="${dr.valueGoal || ''}" placeholder="–" data-inp="he-vgoal" style="width:90px"></div></div>` : ''}
            </div>
            <p class="helper strong">${{ check: 'Einmal abhaken genügt für den Tag.', count: 'Tippe mehrmals am Tag – erreichst du das Ziel, ist der Tag geschafft.', value: 'Trage einen freien Wert ein, z. B. gelaufene Kilometer.' }[dr.tracking]}</p>`
          : `<div class="box"><div class="inline"><div class="lbl">Durchhalten seit</div><input type="date" id="he-start" value="${dr.start || D.today()}" max="${D.today()}" data-chg="he-start" style="background:var(--surface2);border:0;border-radius:10px;padding:8px 10px"></div></div>`}
          ${dr.type === 'build' ? `<div class="box"><div class="bt">Farben & Legende <span class="n">${dr.variants.length}</span></div>
            ${dr.variants.map((x, i) => `<div class="vrow"><label class="vcol" style="background:${x.color}"><input type="color" value="${x.color}" data-chg="he-var-col" data-i="${i}"></label><input class="vname" value="${esc(x.name)}" placeholder="Name, z. B. Push-Day" data-inp="he-var-name" data-i="${i}"><button data-act="he-var-del" data-i="${i}" style="color:var(--muted)">${icon('trash')}</button></div>`).join('')}
            <button class="addinline" data-act="he-var-add" style="width:100%;padding:10px 0 2px"><span class="circbtn" style="background:var(--text);color:var(--bg)">${icon('plus')}</span><span style="font-size:17px">Variante hinzufügen</span></button>
          </div>
          <p class="helper strong">Mehrere Farben in einem Habit – z. B. Training: Push rot, Pull blau, Beine grün. Beim Abhaken wählst du die Variante, Kalender und Verlauf zeigen sie farbig mit Legende.</p>` : ''}
          <div class="box"><div class="bt">Kategorien</div>
            ${dr.categories.length ? `<div class="tagrow">${dr.categories.map((c, i) => `<span class="tag">${esc(c)}<button data-act="he-cat-del" data-i="${i}">${icon('x', 'sm')}</button></span>`).join('')}</div>` : ''}
            <div class="addinline"><input id="he-cat" placeholder="Kategorie hinzufügen" data-enter="he-cat-add" enterkeyhint="done"><button class="circbtn" data-act="he-cat-add">${icon('plus')}</button></div>
            ${allCats.length ? `<div class="tagrow" style="margin:12px 0 0">${allCats.map(c => `<button class="chip" data-act="he-cat-pick" data-c="${esc(c)}">+ ${esc(c)}</button>`).join('')}</div>` : ''}
          </div>
          <p class="helper strong">Mit Kategorien filterst du deine Habits in der Übersicht.</p>
          <div class="box"><div class="bt">Erinnerungen <span class="n">${dr.reminders.length}/3</span></div>
            ${dr.reminders.map((r, i) => `<div class="rem"><input type="time" value="${r.time}" data-chg="he-rem-time" data-i="${i}">${wdPickHtml(r.days, 'he-rem-day').replace(/data-act="he-rem-day"/g, `data-act="he-rem-day" data-i="${i}"`)}<button data-act="he-rem-del" data-i="${i}" style="margin-left:auto;color:var(--muted)">${icon('trash')}</button></div>`).join('')}
            ${dr.reminders.length < 3 ? `<button class="addinline" data-act="he-rem-add" style="width:100%;padding:10px 0 2px"><span class="circbtn" style="background:var(--text);color:var(--bg)">${icon('plus')}</span><span style="font-size:17px">Erinnerung hinzufügen</span></button>` : ''}
            ${dr.reminders.length ? `<button class="bigbtn sec" data-act="he-rem-ics" style="margin-top:14px;height:46px;font-size:15px">${icon('calendar')}In Kalender übernehmen (.ics)</button>` : ''}
          </div>
          <p class="helper strong">Bis zu drei Erinnerungen mit eigener Uhrzeit und eigenen Wochentagen. Da die App komplett offline läuft, kommen Erinnerungen über deinen iPhone-Kalender.</p>
          <div class="box"><div class="bt">Ziel</div>
            <div class="group" style="background:var(--bg)"><div class="srow">${icon('target')}<div class="lbl">Anzahl Check-ins<small>0 = kein Ziel</small></div><input type="number" inputmode="numeric" id="he-gt" value="${dr.goal.target || ''}" placeholder="z. B. 30" data-inp="he-gt" style="width:90px"></div>
            <div class="srow">${icon('gift')}<div class="lbl">Belohnung</div><input type="text" id="he-gr" value="${esc(dr.goal.reward)}" placeholder="z. B. Kinoabend" data-inp="he-gr" style="width:160px"></div></div>
          </div>
          <p class="helper strong">Gönn dir etwas, wenn du die Marke knackst.</p>
          ${h ? `<div style="height:24px"></div><button class="bigbtn sec" data-act="he-archive">${icon('archive')}Archivieren</button><div style="height:10px"></div><button class="bigbtn danger" data-act="he-delete">${icon('trash')}Löschen</button>` : ''}`;
        body.scrollTop = st;
      };
      CHG['he-title'] = el => { dr.title = el.value; };
      CHG['he-desc'] = el => { dr.desc = el.value; };
      CHG['he-unit'] = el => { dr.unit = el.value; };
      CHG['he-vgoal'] = el => { dr.valueGoal = parseFloat(el.value.replace(',', '.')) || 0; };
      CHG['he-gt'] = el => { dr.goal.target = parseInt(el.value) || 0; };
      CHG['he-gr'] = el => { dr.goal.reward = el.value; };
      CHG['he-var-name'] = el => { dr.variants[+el.dataset.i].name = el.value; };
      CHG['he-var-col'] = el => { dr.variants[+el.dataset.i].color = el.value; draw(); };
      ACT['he-var-add'] = () => { const used = dr.variants.map(x => x.color); const col = HABIT_COLORS.find(c => !used.includes(c) && c !== dr.color) || HABIT_COLORS[dr.variants.length % HABIT_COLORS.length]; dr.variants.push({ id: uid(), name: '', color: col }); draw(); setTimeout(() => { const ins = $$('.vname', body); if (ins.length) ins[ins.length - 1].focus(); }, 30); };
      ACT['he-var-del'] = el => { dr.variants.splice(+el.dataset.i, 1); draw(); };
      CHG['he-start'] = el => { dr.start = el.value || D.today(); };
      CHG['he-ccolor'] = el => { dr.color = el.value; draw(); };
      CHG['he-rem-time'] = el => { dr.reminders[+el.dataset.i].time = el.value; };
      ACT['he-icons'] = () => openIconPicker(dr.icon, dr.color, n => { dr.icon = n; draw(); });
      ACT['he-type'] = el => { dr.type = el.dataset.v; draw(); };
      ACT['he-color'] = el => { dr.color = el.dataset.c; draw(); };
      ACT['he-pw'] = el => { dr.perWeek = clamp(dr.perWeek + (+el.dataset.s), 1, 7); draw(); };
      ACT['he-tr'] = el => { dr.tracking = el.dataset.v; draw(); };
      ACT['he-gpd'] = el => { dr.goalPerDay = Math.max(1, dr.goalPerDay + (+el.dataset.s)); draw(); };
      ACT['he-cat-add'] = () => { const i = $('#he-cat', body); const v = i.value.trim(); if (v && !dr.categories.includes(v)) dr.categories.push(v); draw(); };
      ACT['he-cat-pick'] = el => { dr.categories.push(el.dataset.c); draw(); };
      ACT['he-cat-del'] = el => { dr.categories.splice(+el.dataset.i, 1); draw(); };
      ACT['he-rem-add'] = () => { dr.reminders.push({ time: '08:00', days: [0, 1, 2, 3, 4, 5, 6] }); draw(); };
      ACT['he-rem-del'] = el => { dr.reminders.splice(+el.dataset.i, 1); draw(); };
      ACT['he-rem-day'] = el => { const r = dr.reminders[+el.dataset.i]; const d = +el.dataset.d; r.days = r.days.includes(d) ? r.days.filter(x => x !== d) : r.days.concat(d).sort(); draw(); };
      ACT['he-rem-ics'] = () => {
        const t = dr.title.trim() || 'Habit';
        downloadIcs('Wochenkompass-' + t.replace(/[^\wäöüÄÖÜß-]+/g, '_') + '.ics', buildIcs(dr.reminders.filter(r => r.days.length).map(r => ({ time: r.time, days: r.days, title: t, desc: 'Zeit für „' + t + '“ – Wochenkompass' }))));
      };
      ACT['he-archive'] = () => { closeLayer(layer); archiveHabit(h); };
      ACT['he-delete'] = () => deleteHabit(h);
      draw();
      if (!h) setTimeout(() => { const t = $('#he-title', body); if (t) t.focus(); }, 380);
    },
    onSave() {
      if (!dr.title.trim()) { toast('Bitte gib einen Titel ein'); return false; }
      dr.title = cap(dr.title.trim()); dr.desc = dr.desc.trim();
      dr.variants = dr.variants.filter(x => x.name.trim()).map(x => Object.assign(x, { name: x.name.trim() }));
      if (h) { Object.assign(h, dr); }
      else S.habits.push(Object.assign(dr, { id: uid(), createdAt: Date.now(), order: Date.now(), archived: false, start: dr.type === 'quit' ? dr.start : D.today() }));
      save(); App.refresh(); refreshLayers(); haptic();
      toast(h ? 'Habit gespeichert' : 'Habit angelegt');
    },
  });
  layer.isEditor = true;
}

/* ---------- Detailseite ---------- */
function openHabitDetails(id) {
  const h = findHabit(id); if (!h) return;
  let month = D.today().slice(0, 7); let histAll = false;
  const page = openPage({
    title: h.title,
    left: `<button class="pillbtn" data-act="layer-close">Schließen</button>`,
    right: `<button class="backbtn" data-act="hd-more">${icon('more', 'lg')}</button>`,
    render(body, obj) {
      if (!findHabit(id)) return;
      obj.setTitle(h.title);
      const td = D.today(); const si = streakInfo(h); const c = h.color;
      const dates = doneDates(h);
      const quit = h.type === 'quit';
      let html = `<div style="--hc:${c}">`;
      // Hero
      html += `<div class="hero"><div class="ttl"><div class="hicon" style="background:${c}">${icon(h.icon)}</div><div style="min-width:0"><div class="nm">${esc(h.title)}</div>${h.desc ? `<div class="ds">${esc(h.desc)}</div>` : ''}</div></div>
        <div class="nums"><div><div class="n">${si.cur}</div><div class="nl">${quit ? 'Tage durchgehalten' : 'Aktuell'}</div></div><div><div class="n" style="opacity:.35">${si.best}</div><div class="nl">Rekord</div></div></div></div>`;
      // Ziel
      if (h.goal && h.goal.target > 0) {
        const p = Math.min(1, dates.length / h.goal.target);
        html += `<div class="dcard"><h4>Ziel <span class="muted" style="font-size:16px;font-weight:400">${Math.min(dates.length, h.goal.target)}/${h.goal.target}</span></h4><div class="goalbar"><i style="width:${p * 100}%"></i></div><div class="muted" style="font-size:14px">${p >= 1 ? '🎉 Ziel erreicht!' : `Noch ${h.goal.target - dates.length} Check-ins`}${h.goal.reward ? ` · Belohnung: ${esc(h.goal.reward)}` : ''}</div></div>`;
      }
      // Aktivitätskarte
      const vcounts = {}; dates.forEach(d => { const x = variantOf(h, d); if (x) vcounts[x.id] = (vcounts[x.id] || 0) + 1; });
      html += `<div class="dcard"><h4>Verlauf</h4>${cardHeatHtml(h, 15)}${legendHtml(h, vcounts)}</div>`;
      // Kalender
      const [y, m] = month.split('-').map(Number);
      const first = `${month}-01`; const dim = new Date(y, m, 0).getDate(); const off = D.dow(first);
      let cal = WD_SHORT.map(w => `<div class="wd">${w}.</div>`).join('') + '<div></div>'.repeat(off);
      for (let i = 1; i <= dim; i++) {
        const d = `${month}-${String(i).padStart(2, '0')}`; const l = hlog(h, d);
        const cls = [d > td ? 'future' : '', isSlip(h, d) ? 'slip' : isDone(h, d) && !quit ? 'done' : '', quit && isDone(h, d) ? 'done' : '', isPartial(h, d) ? 'part' : '', d === td && !isDone(h, d) ? 'today' : '', l && l.note ? 'note' : ''].join(' ');
        cal += `<button class="d ${cls}" data-act="hd-day" data-date="${d}" ${d > td ? 'disabled' : ''}${variantOf(h, d) ? ` style="--hc:${dayColor(h, d)}"` : ''}>${i}</button>`;
      }
      const canNext = month < td.slice(0, 7);
      html += `<div class="dcard"><h4>Kalender</h4><div class="cal-nav"><button class="roundbtn" data-act="hd-month" data-s="-1" style="width:52px;height:52px;border-radius:16px;background:var(--bg)">${icon('chevL')}</button><div class="m">${MONTHS[m - 1]} ${y}</div><button class="roundbtn" data-act="hd-month" data-s="1" ${canNext ? '' : 'disabled'} style="width:52px;height:52px;border-radius:16px;background:var(--bg)">${icon('chevR')}</button></div><div class="cal">${cal}</div>
        ${legendHtml(h)}<p class="helper" style="margin-top:12px">${quit ? 'Tippe auf einen Tag, um einen Ausrutscher einzutragen oder zu entfernen.' : h.tracking === 'check' ? 'Tippe auf einen Tag zum Abhaken, halte gedrückt für Notizen.' : 'Tippe auf einen Tag, um den Wert einzutragen.'}</p></div>`;
      // Statistik
      const months = []; for (let i = 11; i >= 0; i--) { const dt = new Date(+td.slice(0, 4), +td.slice(5, 7) - 1 - i, 1); months.push(dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0')); }
      const mc = months.map(mm => dates.filter(d => d.startsWith(mm)).length); const mx = Math.max(1, ...mc);
      const bw = 300 / 12;
      const bars = mc.map((v, i) => `<rect x="${i * bw + 4}" y="${130 - v / mx * 115}" width="${bw - 8}" height="${Math.max(2, v / mx * 115)}" rx="5" fill="${v ? c : 'var(--surface3)'}"/>${v ? `<text x="${i * bw + bw / 2}" y="${124 - v / mx * 115}" text-anchor="middle" font-size="10" fill="var(--muted)">${v}</text>` : ''}<text x="${i * bw + bw / 2}" y="150" text-anchor="middle" font-size="9.5" fill="var(--muted)">${MONTHS_SHORT[+months[i].slice(5) - 1].slice(0, 3)}</text>`).join('');
      html += `<div class="dcard"><h4>Statistik</h4><div class="tiles"><div class="tile">${icon('flame', 'lg')}<div class="v">${si.best}</div><div class="l">Rekord</div></div><div class="tile">${icon(quit ? 'shield' : 'check', 'lg')}<div class="v">${dates.length}</div><div class="l">${quit ? 'Saubere Tage' : 'Check-Ins'}</div></div></div>
        <svg class="chart" viewBox="0 0 300 156" style="margin-top:18px">${bars}</svg></div>`;
      // Beste Tageszeit
      if (!quit) {
        const buckets = [0, 0, 0, 0];
        dates.forEach(d => { const l = hlog(h, d); if (!l || !l.t) return; const hr = new Date(l.t).getHours(); buckets[hr >= 5 && hr < 11 ? 0 : hr >= 11 && hr < 16 ? 1 : hr >= 16 && hr < 22 ? 2 : 3]++; });
        const bm = Math.max(1, ...buckets); const names = ['Morgen', 'Mittag', 'Abend', 'Nacht'];
        const best = buckets.some(Boolean) ? names[buckets.indexOf(Math.max(...buckets))] : null;
        html += `<div class="dcard"><h4>Beste Tageszeit</h4><div class="tod">${buckets.map((b, i) => `<div>${b ? `<div class="v">${b}</div>` : ''}<div class="b" style="height:${b / bm * 120}px"></div><div class="l">${names[i]}</div></div>`).join('')}</div><div class="tod-hint">${icon('sparkles')}${best ? 'Meist erledigt: ' + best : 'Noch keine Daten'}</div></div>`;
      }
      // Badges
      html += `<div class="dcard"><h4>Abzeichen</h4><div class="badges">${BADGES.map(b => { const got = si.best >= b.d; return `<div class="bdg ${got ? 'got' : ''}"><div class="bi">${icon(b.i, 'lg')}${got ? '' : `<span class="lock">${icon('lock')}</span>`}</div>${b.n}<small>${b.d} Tage</small></div>`; }).join('')}</div></div>`;
      // Check-Ins
      const ws = D.weekStart(td), pws = D.add(ws, -7);
      const pm = (() => { const dt = new Date(+td.slice(0, 4), +td.slice(5, 7) - 2, 1); return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0'); })();
      const cnt = (a, b) => dates.filter(d => d >= a && d <= b).length;
      html += `<div class="dcard"><h4>${quit ? 'Saubere Tage' : 'Check-Ins'}</h4><div class="tiles">
        <div class="tile"><div class="v">${dates.filter(d => d.startsWith(td.slice(0, 7))).length}</div><div class="l">Aktueller Monat</div></div>
        <div class="tile"><div class="v">${dates.filter(d => d.startsWith(pm)).length}</div><div class="l">Vorheriger Monat</div></div>
        <div class="tile"><div class="v">${cnt(ws, td)}</div><div class="l">Aktuelle Woche</div></div>
        <div class="tile"><div class="v">${cnt(pws, D.add(ws, -1))}</div><div class="l">Vorherige Woche</div></div></div></div>`;
      // Historie
      const entries = Object.entries(S.logs[h.id] || {}).filter(([d, l]) => (l.v > 0) || l.note).sort((a, b) => b[0].localeCompare(a[0]));
      const shown = histAll ? entries : entries.slice(0, 20);
      html += `<div class="dcard"><h4>${quit ? 'Ausrutscher & Notizen' : 'Einträge'}<button class="plusbtn" data-act="hd-add" style="width:52px;height:52px;border-radius:16px">${icon('plus')}</button></h4><div class="hist">${shown.length ? shown.map(([d, l]) => `<button class="hr" style="width:100%;text-align:left" data-act="hd-day-edit" data-date="${d}"><div style="min-width:0"><div class="d">${D.dmy(d)}</div><div class="t">${l.t ? D.time(l.t) : ''}${h.tracking !== 'check' && !quit && l.v ? ' · ' + valueText(h, l.v) : ''}${quit && l.v ? ' · Ausrutscher' : ''}${l.note ? ' · ' + esc(l.note.split('\n')[0]) : ''}</div></div>${icon('chevR')}</button>`).join('') : `<p class="helper">Noch keine Einträge.</p>`}
        ${!histAll && entries.length > 20 ? `<button class="bigbtn sec" data-act="hd-hist-all" style="margin-top:10px">Alle ${entries.length} anzeigen</button>` : ''}</div></div>`;
      html += '</div>';
      morphInto(body, html, { flip: false, enter: false });
      ACT['hd-month'] = el => { const [yy, mm] = month.split('-').map(Number); const dt = new Date(yy, mm - 1 + (+el.dataset.s), 1); month = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0'); obj.refresh(); };
      ACT['hd-day'] = el => { const d = el.dataset.date; if (quit || h.tracking === 'check') habitCheck(h, d, el); else openHabitDay(h, d); };
      ACT['hd-day-edit'] = el => openHabitDay(h, el.dataset.date);
      ACT['hd-add'] = () => openHabitDay(h, D.today());
      ACT['hd-hist-all'] = () => { histAll = true; obj.refresh(); };
      ACT['hd-more'] = el => openMenu(el, [
        { label: 'Bearbeiten', icon: 'edit', act: () => openHabitEditor(h.id) },
        { label: 'Teilen', icon: 'share', act: () => shareHabit(h) },
        { label: 'Archivieren', icon: 'archive', act: () => archiveHabit(h) },
        { sep: 1 },
        { label: 'Löschen', icon: 'trash', danger: true, act: () => deleteHabit(h) },
      ]);
      $$('.mheat', body).forEach(m => { m.scrollLeft = m.scrollWidth; });
    },
  });
  page.habitId = id;
  // Langes Drücken auf Kalendertage öffnet die Notiz
  page.el.addEventListener('contextmenu', e => e.preventDefault());
  let t = null;
  page.el.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-act=hd-day]'); if (!b || b.disabled) return;
    t = setTimeout(() => { suppressClick = true; setTimeout(() => { suppressClick = false; }, 600); haptic(); openHabitDay(h, b.dataset.date); }, 450);
  });
  ['pointerup', 'pointermove', 'pointercancel'].forEach(n => page.el.addEventListener(n, e => { if (n !== 'pointermove' || Math.abs(e.movementY) > 2) clearTimeout(t); }));
}

/* ---------- Erfolge ---------- */
function achievementStats() {
  const done = S.todos.filter(t => t.done).length;
  let perfect = false;
  const weeks = {};
  S.todos.forEach(t => { if (!t.date || t.date >= D.weekStart(D.today())) return; const w = D.weekStart(t.date); weeks[w] = weeks[w] || { n: 0, d: 0 }; weeks[w].n++; if (t.done) weeks[w].d++; });
  perfect = Object.values(weeks).some(w => w.n >= 5 && w.d === w.n);
  return { done, perfect, focusN: S.focusLog.length, focusMin: S.focusLog.reduce((a, f) => a + f.min, 0), checkins: habitDoneDates().length };
}
function unlockedIds() {
  const st = achievementStats();
  const ids = TODO_BADGES.filter(b => b.test(st)).map(b => b.id);
  const best = Math.max(0, ...S.habits.map(h => streakInfo(h).best));
  BADGES.forEach(b => { if (best >= b.d) ids.push('h' + b.d); });
  return ids;
}
let achTimer = null;
function checkAchievementsSoon() {
  clearTimeout(achTimer);
  achTimer = setTimeout(() => {
    const ids = unlockedIds(); S.unlocked = S.unlocked || [];
    const fresh = ids.filter(i => !S.unlocked.includes(i));
    if (fresh.length) {
      S.unlocked = ids; save();
      const b = TODO_BADGES.find(x => x.id === fresh[0]);
      if (b) toast(`Erfolg freigeschaltet: ${b.n} 🏆`);
    }
  }, 700);
}
function openAchievements() {
  openSheet({
    title: 'Erfolge',
    render(body) {
      const st = achievementStats();
      const hs = activeHabits();
      const best = Math.max(0, ...S.habits.map(h => streakInfo(h).best));
      body.innerHTML = `
        <div class="tiles" style="margin-top:6px"><div class="tile" style="background:var(--surface)">${icon('checkCircle', 'lg')}<div class="v">${st.done}</div><div class="l">Todos erledigt</div></div><div class="tile" style="background:var(--surface)">${icon('flame', 'lg')}<div class="v">${st.checkins}</div><div class="l">Habit-Check-ins</div></div><div class="tile" style="background:var(--surface)">${icon('trophy', 'lg')}<div class="v">${best}</div><div class="l">Beste Serie (Tage)</div></div><div class="tile" style="background:var(--surface)">${icon('focus', 'lg')}<div class="v">${st.focusMin}</div><div class="l">Fokus-Minuten</div></div></div>
        <div class="slabel">Serien-Abzeichen</div>
        <div class="dcard" style="--hc:${currentPalette().accent}"><div class="badges" style="flex-wrap:wrap;justify-content:space-between;row-gap:16px">${BADGES.map(b => { const got = best >= b.d; return `<div class="bdg ${got ? 'got' : ''}"><div class="bi">${icon(b.i, 'lg')}${got ? '' : `<span class="lock">${icon('lock')}</span>`}</div>${b.n}<small>${b.d} Tage Serie</small></div>`; }).join('')}</div></div>
        <div class="slabel">Erfolge</div>
        <div class="dcard" style="--hc:${currentPalette().accent}"><div class="badges" style="flex-wrap:wrap;justify-content:space-between;row-gap:16px">${TODO_BADGES.map(b => { const got = b.test(st); return `<div class="bdg ${got ? 'got' : ''}"><div class="bi">${icon(b.i, 'lg')}${got ? '' : `<span class="lock">${icon('lock')}</span>`}</div>${b.n}<small>${b.sub}</small></div>`; }).join('')}</div></div>
        ${hs.length ? `<div class="slabel">Deine Habits</div><div class="group">${hs.map(h => { const s = streakInfo(h); const b = BADGES.filter(x => s.best >= x.d).pop(); return `<button class="srow" data-act="ach-habit" data-id="${h.id}"><span class="hicon" style="width:36px;height:36px;border-radius:11px;background:${alpha(h.color, .16)};color:${h.color}">${icon(h.icon)}</span><div class="lbl">${esc(h.title)}<small>Aktuell ${s.cur} · Rekord ${s.best}${b ? ' · ' + b.n : ''}</small></div>${icon('chevR', 'chev')}</button>`; }).join('')}</div>` : ''}`;
      ACT['ach-habit'] = el => openHabitDetails(el.dataset.id);
    },
  });
}

/* ---------- Symbolauswahl (kategorisiert) ---------- */
function openIconPicker(current, color, onPick) {
  openSheet({
    title: 'Symbol wählen', grab: true,
    render(body, obj) {
      body.innerHTML = `<div class="icats">${HABIT_ICON_GROUPS.map((g, i) => `<button class="chip" data-act="ip-jump" data-i="${i}">${esc(g.n)}</button>`).join('')}</div>
        ${HABIT_ICON_GROUPS.map((g, i) => `<div class="slabel" id="ipg${i}">${esc(g.n)}</div><div class="iconpick" style="--hc:${color}">${g.i.map(n => `<button class="${current === n ? 'on' : ''}" data-act="ip-pick" data-n="${n}" aria-label="${n}">${icon(n)}</button>`).join('')}</div>`).join('')}`;
      ACT['ip-jump'] = el => { const t = $('#ipg' + el.dataset.i, body); body.scrollTo({ top: t.offsetTop - 70, behavior: 'smooth' }); };
      ACT['ip-pick'] = el => { $$('.iconpick button.on', body).forEach(b => b.classList.remove('on')); el.classList.add('on'); pop(el); haptic(); onPick(el.dataset.n); setTimeout(() => closeLayer(obj), 180); };
      setTimeout(() => { const on = $('.iconpick button.on', body); if (on) body.scrollTo({ top: on.offsetTop - 160 }); }, 50);
    },
  });
}
