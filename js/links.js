/* ============ NextUp – Projekt-Links in Aufgaben (mit „>>“) ============
   Gespeichert wird [[p:ID]]. Angezeigt wird der aktuelle Projektname (gelb, unterstrichen).
   Ist das Projekt gelöscht, steht dort „Link entfernt“. In Eingabefeldern erscheint ⟪Projektname⟫. */
'use strict';

const LINK_RE = /\[\[p:([a-z0-9]+)\]\]/g;
const LINKMAP = {}; // Anzeigename -> Projekt-ID (für die Rückumwandlung beim Speichern)
function linkTitle(id) { const p = (S.projects || []).find(x => x.id === id); return p ? (p.title || 'Neues Projekt') : null; }
/* HTML mit klickbaren Projekt-Links */
function richText(s) {
  return esc(s).replace(LINK_RE, (m, id) => {
    const t = linkTitle(id);
    return t ? `<span class="plink" data-act="plink" data-pid="${id}">${esc(t)}</span>` : `<span class="plink dead" data-act="plink" data-pid="${id}">Link entfernt</span>`;
  });
}
/* Reiner Text (Suche, Teilen, Fokus) */
function plainText(s) { return String(s || '').replace(LINK_RE, (m, id) => linkTitle(id) || 'Link entfernt'); }
/* Für Eingabefelder: [[p:ID]] -> ⟪Name⟫ */
function linkToEdit(s) {
  return String(s || '').replace(LINK_RE, (m, id) => { const t = linkTitle(id) || 'Link entfernt'; LINKMAP[t] = id; return '⟪' + t + '⟫'; });
}
/* Beim Speichern: ⟪Name⟫ -> [[p:ID]] (unbekannte Namen bleiben normaler Text) */
function editToLink(s) {
  return String(s || '').replace(/⟪([^⟫\n]+)⟫/g, (m, name) => {
    let id = LINKMAP[name];
    if (!id) { const p = (S.projects || []).find(x => (x.title || '').trim().toLowerCase() === name.trim().toLowerCase()); if (p) id = p.id; }
    return id ? `[[p:${id}]]` : name;
  });
}
ACT.plink = el => {
  const id = el.dataset.pid; const p = (S.projects || []).find(x => x.id === id);
  if (!p) { toast('Dieses Projekt wurde gelöscht'); return; }
  haptic();
  const open = LAYERS.filter(l => !l.isProject);
  open.slice().reverse().forEach(l => closeLayer(l));
  const pj = LAYERS.find(l => l.isProject);
  if (pj) { closeLayer(pj); setTimeout(() => openProject(id), 320); }
  else setTimeout(() => openProject(id), open.length ? 300 : 0);
};

/* Vorschlagsmenü: in Feldern mit data-links startet „>>“ die Projektauswahl */
let linkPop = null;
function closeLinkPop() { if (linkPop) { linkPop.remove(); linkPop = null; } }
document.addEventListener('input', e => {
  const el = e.target; if (!el.matches || !el.matches('[data-links]')) return;
  const pos = el.selectionStart || 0; const before = el.value.slice(0, pos);
  const m = before.match(/>>([^>⟪⟫\n]{0,40})$/);
  if (!m) { closeLinkPop(); return; }
  const q = m[1].trim().toLowerCase();
  const list = (S.projects || []).filter(p => !p.done && (p.title || '').toLowerCase().includes(q)).sort((a, b) => (a.title || '').localeCompare(b.title || '')).slice(0, 6);
  closeLinkPop();
  const pop = document.createElement('div'); pop.className = 'linkpop';
  pop.innerHTML = `<div class="lph">${icon('projects')}Projekt verlinken</div>` + (list.length
    ? list.map(p => `<button data-pid="${p.id}"><span class="dot" style="background:${projColor(p)}"></span>${esc(p.title || 'Neues Projekt')}</button>`).join('')
    : `<div class="lpe">${S.projects && S.projects.length ? 'Kein passendes Projekt' : 'Noch keine Projekte angelegt'}</div>`);
  const host = el.parentElement; if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  host.appendChild(pop); linkPop = pop;
  const r = el.getBoundingClientRect();
  if (r.top < 260) pop.classList.add('below');
  // Tippen auf einen Vorschlag: Eingabefeld behält den Fokus (Tastatur bleibt offen)
  pop.addEventListener('pointerdown', ev => ev.preventDefault());
  pop.addEventListener('click', ev => {
    const b = ev.target.closest('button[data-pid]'); if (!b) return;
    ev.stopPropagation();
    const name = linkTitle(b.dataset.pid); LINKMAP[name] = b.dataset.pid;
    const start = pos - m[0].length;
    const ins = '⟪' + name + '⟫ ';
    el.value = el.value.slice(0, start) + ins + el.value.slice(pos);
    const c = start + ins.length; el.setSelectionRange(c, c);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    closeLinkPop(); haptic(); el.focus();
  });
});
document.addEventListener('focusout', e => { if (e.target.matches && e.target.matches('[data-links]')) setTimeout(() => { if (!document.activeElement || !document.activeElement.matches('[data-links]')) closeLinkPop(); }, 120); });
