/* ============ Wochenkompass – Beispieldaten zum Ausprobieren ============
   Alles, was hier angelegt wird, trägt demo: true und lässt sich in den
   Einstellungen mit einem Tipp wieder entfernen. Eigene Einträge bleiben unberührt. */
'use strict';

function hasDemo() {
  return ['todos', 'habits', 'projects', 'headings', 'pnotes', 'areas', 'rules'].some(k => (S[k] || []).some(x => x.demo));
}

function seedDemo() {
  if (hasDemo()) return false;
  const td = D.today(), ws = D.weekStart(td);
  const day = i => D.add(ws, i);
  const ago = n => D.add(td, -n);
  const id = () => uid();
  // Vergangene Tage sind erledigt, damit nichts als „abgelaufen“ erscheint
  const T = (title, date, extra = {}) => {
    if (date && date < td && extra.done === undefined) Object.assign(extra, { done: true, doneAt: Date.now() - 864e5 });
    return newTodo(title, date, Object.assign({ demo: true }, extra));
  };

  /* ---------- Bereiche & Projekte ---------- */
  const aStud = { id: id(), title: 'Studium', order: 1, demo: true };
  const aHome = { id: id(), title: 'Zuhause', order: 2, demo: true };
  S.areas.push(aStud, aHome);
  const pBA = { id: id(), title: 'Bachelorarbeit', note: 'Thema & Betreuung im [Institutsportal](https://www.rwth-aachen.de) nachlesen. Zitieren mit [Zotero](https://www.zotero.org).', areaId: aStud.id, color: null, deadline: D.add(td, 45), done: false, doneAt: null, createdAt: Date.now(), order: 1, demo: true };
  const pPC = { id: id(), title: 'Gaming-PC bauen', note: 'Teileliste vergleichen auf [Geizhals](https://geizhals.de).', areaId: aHome.id, color: null, deadline: null, done: false, doneAt: null, createdAt: Date.now(), order: 2, demo: true };
  const pUm = { id: id(), title: 'Umzug', note: '', areaId: aHome.id, color: null, deadline: D.add(td, 12), done: false, doneAt: null, createdAt: Date.now(), order: 3, demo: true };
  const pChem = { id: id(), title: 'Klausur Physikalische Chemie', note: 'Altklausuren im [Moodle](https://moodle.org) durchrechnen.', areaId: aStud.id, color: null, deadline: D.add(td, 20), done: false, doneAt: null, createdAt: Date.now(), order: 4, demo: true };
  S.projects.push(pBA, pPC, pUm, pChem);

  const H = (p, title, order) => { const h = { id: id(), projectId: p.id, title, order, archived: false, demo: true }; S.headings.push(h); return h; };
  const PT = (p, h, title, porder, extra = {}) => T(title, extra.date || null, Object.assign({ projectId: p.id, headingId: h ? h.id : null, porder, checklist: [], tags: [] }, extra));
  const ck = (...items) => items.map(([text, done]) => ({ id: uid(), text, done: !!done }));
  const NOTE = (p, h, text, porder) => S.pnotes.push({ id: id(), projectId: p.id, headingId: h ? h.id : null, porder, text, demo: true });

  // Bachelorarbeit
  NOTE(pBA, null, 'Abgabe als PDF und gebunden (2×)', 0);
  const h1 = H(pBA, 'Recherche', 1), h2 = H(pBA, 'Schreiben', 2), h3 = H(pBA, 'Abgabe', 3);
  PT(pBA, h1, 'Literaturliste anlegen', 1, { done: true, doneAt: Date.now() - 864e5 * 3 });
  PT(pBA, h1, 'Paper zu [Faserrecycling](https://scholar.google.de) lesen', 2, { note: 'Mindestens 5 aktuelle Quellen (ab 2020).', checklist: ck(['Quelle 1', true], ['Quelle 2', true], ['Quelle 3'], ['Quelle 4'], ['Quelle 5']), tags: ['Lesen'] });
  PT(pBA, h1, 'Gespräch mit Betreuer vorbereiten', 3, { date: D.add(td, 3), deadline: D.add(td, 3), prio: true });
  PT(pBA, h2, 'Gliederung erstellen', 1, { date: td });
  PT(pBA, h2, 'Einleitung schreiben', 2, { checklist: ck(['Motivation'], ['Zielsetzung'], ['Aufbau der Arbeit']) });
  PT(pBA, h2, 'Methodik-Kapitel', 3, { tags: ['Schreiben'] });
  PT(pBA, h3, 'Korrekturlesen lassen', 1);
  PT(pBA, h3, 'Druckerei beauftragen', 2, { deadline: D.add(td, 40) });

  // Gaming-PC
  const g1 = H(pPC, 'Teile', 1), g2 = H(pPC, 'Zusammenbau', 2);
  PT(pPC, g1, 'Gehäuse bei [Fractal](https://www.fractal-design.com) aussuchen', 1, { done: true, doneAt: Date.now() - 864e5 });
  PT(pPC, g1, 'Grafikkarte bestellen', 2, { note: 'Preis beobachten, Limit 600 €.', tags: ['Einkauf'] });
  PT(pPC, g1, 'Lüfter bei [Amazon](https://www.amazon.de) bestellen', 3, { date: D.add(td, 1), tags: ['Einkauf'] });
  PT(pPC, g2, 'Mainboard & CPU einbauen', 1, { checklist: ck(['CPU einsetzen'], ['Wärmeleitpaste'], ['Kühler montieren']) });
  PT(pPC, g2, 'Windows installieren', 2);
  NOTE(pPC, g2, 'Anleitung: YouTube-Video vom Hersteller', 3);

  // Umzug
  PT(pUm, null, 'Umzugskartons besorgen', 1, { date: td, prio: true });
  PT(pUm, null, 'Nachsendeauftrag stellen', 2, { deadline: D.add(td, 7), note: 'Online bei der [Post](https://www.deutschepost.de).' });
  PT(pUm, null, 'Helfer fragen', 3, { checklist: ck(['Ali', true], ['Murat'], ['Jonas']) });
  PT(pUm, null, 'Wohnungsübergabe', 4, { date: D.add(td, 12) });

  // Klausur
  const c1 = H(pChem, 'Themen', 1);
  PT(pChem, c1, 'Thermodynamik wiederholen', 1, { done: true, doneAt: Date.now() - 864e5 * 2 });
  PT(pChem, c1, 'Kinetik: Übungsblatt 4–6', 2, { date: D.add(td, 2) });
  PT(pChem, c1, 'Elektrochemie zusammenfassen', 3);
  PT(pChem, null, 'Altklausur 2024 rechnen', 4, { date: D.add(td, 4), deadline: D.add(td, 18) });

  /* ---------- Woche ---------- */
  T('Wochenplanung machen', day(0));
  T('Laborprotokoll fertigstellen', day(1), { prio: true });
  T('Bei [Amazon](https://www.amazon.de) Druckerpatronen bestellen', day(1));
  T('Sport: Gym', day(2));
  T('[[p:' + pBA.id + ']] Gliederung an Betreuer schicken', D.add(td, 1));
  T('Mama anrufen', td);
  T('Wäsche waschen', td, { done: true, doneAt: Date.now() - 36e5 });
  T('Rezept auf [Chefkoch](https://www.chefkoch.de) raussuchen', td, { note: 'Für Sonntag, 4 Personen' });
  T('Fahrrad zur Werkstatt bringen', D.add(td, 2));
  T('Freunde treffen', D.add(td, 3));
  T('Einkaufen: Milch, Brot, Eier', D.add(td, 1));
  // Backlog
  T('Buch „Atomic Habits“ lesen', null);
  T('Steuererklärung vorbereiten', null, { prio: true });
  T('Neue Laufschuhe ansehen', null);
  // Wiederkehrend
  const r = { id: id(), title: 'Pflanzen gießen', note: '', prio: false, days: [0, 3], start: ws, skips: [], active: true, createdAt: Date.now(), demo: true };
  S.rules.push(r);
  ensureRecurring(ws);
  S.todos.filter(t => t.ruleId === r.id).forEach(t => { t.demo = true; if (t.date < td) { t.done = true; t.doneAt = Date.now() - 864e5; } });

  /* ---------- Habits ---------- */
  const base = { desc: '', categories: [], reminders: [], goal: { target: 0, reward: '' }, archived: false, demo: true, createdAt: Date.now() };
  const hTrain = Object.assign({}, base, { id: id(), title: 'Training', icon: 'dumbbell', color: '#ff453a', type: 'build', perWeek: 4, tracking: 'check', goalPerDay: 1, unit: '', valueGoal: 0, start: ago(70), order: 1,
    categories: ['Fitness'], variants: [{ id: 'v1', name: 'Push', color: '#ff453a' }, { id: 'v2', name: 'Pull', color: '#0a84ff' }, { id: 'v3', name: 'Beine', color: '#30d158' }] });
  const hRead = Object.assign({}, base, { id: id(), title: 'Lesen', icon: 'book', color: '#ffd60a', type: 'build', perWeek: 7, tracking: 'check', goalPerDay: 1, unit: '', valueGoal: 0, start: ago(70), order: 2, categories: ['Lernen'] });
  const hWater = Object.assign({}, base, { id: id(), title: 'Wasser trinken', icon: 'drop', color: '#64d2ff', type: 'build', perWeek: 7, tracking: 'count', goalPerDay: 8, unit: 'Gläser', valueGoal: 0, start: ago(70), order: 3, categories: ['Gesundheit'] });
  const hRun = Object.assign({}, base, { id: id(), title: 'Laufen', icon: 'run', color: '#bf5af2', type: 'build', perWeek: 3, tracking: 'value', goalPerDay: 1, unit: 'km', valueGoal: 5, start: ago(70), order: 4, categories: ['Fitness'] });
  const hSugar = Object.assign({}, base, { id: id(), title: 'Kein Zucker', icon: 'shield', color: '#ff9f0a', type: 'quit', perWeek: 7, tracking: 'check', goalPerDay: 1, unit: '', valueGoal: 0, start: ago(40), order: 5, categories: ['Gesundheit'] });
  const hMed = Object.assign({}, base, { id: id(), title: 'Meditieren', icon: 'brain', color: '#30d158', type: 'build', perWeek: 5, tracking: 'check', goalPerDay: 1, unit: '', valueGoal: 0, start: ago(70), order: 6, categories: ['Achtsamkeit'] });
  S.habits.push(hTrain, hRead, hWater, hRun, hSugar, hMed);
  // Pseudozufall, damit es natürlich aussieht, aber immer gleich
  let seed = 7; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const L = h => (S.logs[h.id] = S.logs[h.id] || {});
  const hour = () => Date.now() - Math.floor(rnd() * 864e5 * .4);
  for (let i = 1; i <= 70; i++) {
    const d = ago(i), dw = D.dow(d);
    if ([0, 1, 3, 4].includes(dw) && rnd() < .85) L(hTrain)[d] = { v: 1, t: hour(), c: ['v1', 'v2', 'v1', 'v3', 'v2'][dw] || 'v1' };
    if (rnd() < .8) L(hRead)[d] = { v: 1, t: hour() };
    L(hWater)[d] = { v: 5 + Math.floor(rnd() * 5), t: hour() };
    if ([1, 3, 5].includes(dw) && rnd() < .8) L(hRun)[d] = { v: Math.round((3 + rnd() * 5) * 10) / 10, t: hour() };
    if (rnd() < .65) L(hMed)[d] = { v: 1, t: hour() };
  }
  L(hSugar)[ago(18)] = { v: 1, t: Date.now() - 864e5 * 18, note: 'Geburtstagskuchen 🎂' };
  L(hWater)[td] = { v: 3, t: Date.now() };
  save();
  return true;
}

function removeDemo() {
  const hids = S.habits.filter(h => h.demo).map(h => h.id);
  const pids = S.projects.filter(p => p.demo).map(p => p.id);
  const rids = S.rules.filter(r => r.demo).map(r => r.id);
  S.todos = S.todos.filter(t => !t.demo && !rids.includes(t.ruleId) && !(t.projectId && pids.includes(t.projectId)));
  S.habits = S.habits.filter(h => !h.demo); hids.forEach(id => { delete S.logs[id]; });
  S.projects = S.projects.filter(p => !p.demo);
  S.headings = S.headings.filter(h => !h.demo && !pids.includes(h.projectId));
  S.pnotes = S.pnotes.filter(n => !n.demo && !pids.includes(n.projectId));
  S.areas = S.areas.filter(a => !a.demo);
  S.projects.forEach(p => { if (p.areaId && !S.areas.some(a => a.id === p.areaId)) p.areaId = null; });
  S.rules = S.rules.filter(r => !r.demo);
  save();
}

ACT['demo-add'] = () => {
  if (!seedDemo()) { toast('Beispiele sind schon da'); return; }
  haptic(); W.key = ''; App.render(); refreshLayers(); toast('Beispiele geladen');
};
ACT['demo-remove'] = () => confirmSheet({
  title: 'Beispiele entfernen?', text: 'Alle Beispiel-Todos, -Habits, -Projekte und -Bereiche werden gelöscht. Deine eigenen Einträge bleiben erhalten.', okLabel: 'Beispiele entfernen',
  onOk: () => { removeDemo(); haptic(); W.key = ''; App.render(); refreshLayers(); toast('Beispiele entfernt'); },
});
