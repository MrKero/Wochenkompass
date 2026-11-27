/* ============ Wochenkompass – Textfelder mit Links (wie in Apple Notizen) ============
   Titel und Notizen von Aufgaben sind bearbeitbare Textfelder (contenteditable).
   Ein verlinktes Wort bleibt beim Bearbeiten ein gelbes, unterstrichenes Wort –
   die Adresse selbst ist nie zu sehen. Gespeichert wird weiterhin als Text:
   [Wort](https://…) für Website-Links und [[p:ID]] für Projekt-Links. */
'use strict';

const EDIT_SEL = 'input, textarea, [data-rte]';
const IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/* Gespeicherter Text -> HTML für das Eingabefeld */
function rteHtml(s) {
  s = String(s || '');
  const plain = t => esc(t).replace(LINK_RE, (x, id) => {
    const n = linkTitle(id);
    return `<span class="plink${n ? '' : ' dead'}" contenteditable="false" data-act="plink" data-pid="${id}">${esc(n || 'Link entfernt')}</span>`;
  }).replace(/\n/g, '<br>');
  let out = '', last = 0, m;
  MDLINK_RE.lastIndex = 0;
  while ((m = MDLINK_RE.exec(s))) {
    out += plain(s.slice(last, m.index));
    out += `<a class="ulink" href="${esc(hrefOf(m[2]))}" data-act="ulink">${esc(m[1])}</a>`;
    last = m.index + m[0].length;
  }
  out += plain(s.slice(last));
  if (/\n$/.test(s)) out += '<br>';
  return out;
}
/* Eingabefeld -> gespeicherter Text */
function rteGet(root) {
  let out = '';
  const nl = () => { if (out && !out.endsWith('\n')) out += '\n'; };
  const walk = n => {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) { out += c.data.replace(/\u00a0/g, ' ').replace(/[\u200b\uFEFF]/g, ''); continue; }
      if (c.nodeType !== 1) continue;
      const tag = c.tagName;
      if (tag === 'BR') { out += '\n'; continue; }
      if (c.classList.contains('plink') && c.getAttribute('data-pid')) { out += `[[p:${c.getAttribute('data-pid')}]]`; continue; }
      if (tag === 'A' && c.getAttribute('href')) {
        const t = c.textContent.replace(/\u00a0/g, ' ').replace(/[\u200b\uFEFF\[\]\n]/g, '');
        if (t.trim()) out += `[${t}](${c.getAttribute('href')})`; else out += t;
        continue;
      }
      if (tag === 'DIV' || tag === 'P') {
        nl();
        if (c.childNodes.length === 1 && c.firstChild.nodeName === 'BR') continue;
        walk(c); continue;
      }
      walk(c);
    }
  };
  walk(root);
  if (root.lastChild && root.lastChild.nodeName === 'BR') out = out.replace(/\n$/, '');
  if (root.getAttribute && root.hasAttribute('data-single')) out = out.replace(/\n+/g, ' ');
  return out;
}
/* Wert eines beliebigen Feldes */
function fieldVal(el) { return el && el.matches && el.matches('[data-rte]') ? rteGet(el) : (el ? el.value : ''); }
function rteSet(el, s) { el.innerHTML = rteHtml(s); }
/* Feld-HTML erzeugen */
function rteField({ cls = '', value = '', ph = '', inp = '', single = false, links = true, enter = '', attrs = '' }) {
  return `<div class="rte ${cls}" contenteditable="true" data-rte ${single ? 'data-single' : ''} ${links ? 'data-links' : ''} ${inp ? `data-inp="${inp}"` : ''} ${enter ? `data-enter="${enter}" enterkeyhint="next"` : ''} data-ph="${esc(ph)}" autocapitalize="sentences" spellcheck="true" ${attrs}>${rteHtml(value)}</div>`;
}
/* Cursor ans Ende setzen */
function caretToEnd(el) {
  try { const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e) { }
}
function focusField(el) {
  if (!el) return;
  if (document.activeElement !== el && typeof smartFocus === 'function') { smartFocus(el); return; }
  try { el.focus({ preventScroll: true }); } catch (x) { el.focus(); }
  if (el.matches('[data-rte]')) caretToEnd(el);
  else if (el.setSelectionRange && typeof el.value === 'string') { const l = el.value.length; try { el.setSelectionRange(l, l); } catch (x) { } }
}

/* Leeres Feld wirklich leeren (für den Platzhalter) */
document.addEventListener('input', e => {
  const el = e.target; if (!el.matches || !el.matches('[data-rte]')) return;
  if (!el.textContent.replace(/[\u200b\s]/g, '') && !el.querySelector('.plink') && el.innerHTML !== '') el.innerHTML = '';
}, true);
/* Zeilenumbruch: <br> statt <div>, einzeilige Felder ohne Umbruch */
document.addEventListener('beforeinput', e => {
  const el = e.target.closest && e.target.closest('[data-rte]'); if (!el) return;
  if (e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak') {
    e.preventDefault();
    if (el.hasAttribute('data-single')) return; // Enter-Aktion übernimmt data-enter
    document.execCommand('insertLineBreak');
  }
  // Formatierungen (fett, kursiv …) gibt es hier nicht
  if (/^format/.test(e.inputType)) e.preventDefault();
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  const el = e.target.closest && e.target.closest('[data-rte][data-single]');
  if (el && !el.hasAttribute('data-enter')) { e.preventDefault(); el.blur(); }
});
/* Einfügen nur als reiner Text */
document.addEventListener('paste', e => {
  const el = e.target.closest && e.target.closest('[data-rte]'); if (!el) return;
  e.preventDefault();
  let t = (e.clipboardData || window.clipboardData).getData('text/plain') || '';
  if (el.hasAttribute('data-single')) t = t.replace(/\s*\n\s*/g, ' ');
  document.execCommand('insertText', false, t);
});

/* ---------- Links öffnen ---------- */
function openUrl(u) {
  if (!u) return;
  haptic();
  // In der Home-Bildschirm-App direkt in Safari öffnen (iOS 17+)
  if (IS_IOS && typeof isStandalone === 'function' && isStandalone()) { location.href = 'x-safari-' + u; return; }
  const w = window.open(u, '_blank', 'noopener'); if (!w) location.href = u;
}
ACT.ulink = (el, e) => { if (e) { e.preventDefault(); e.stopPropagation(); } openUrl(el.getAttribute('href')); };

/* Tippen auf ein Feld: ohne Hochscrollen fokussieren, Cursor an die getippte Stelle.
   Tippen auf einen Link im Feld öffnet ihn (wie in Notizen). */
let rteTouch = null;
document.addEventListener('touchstart', e => {
  const el = e.target.closest && e.target.closest('[data-rte]');
  rteTouch = el ? { el, x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null;
}, { passive: true });
document.addEventListener('touchend', e => {
  const st = rteTouch; rteTouch = null; if (!st) return;
  const tc = e.changedTouches[0];
  if (Math.abs(tc.clientX - st.x) > 10 || Math.abs(tc.clientY - st.y) > 10 || Date.now() - st.t > 450) return; // gescrollt / lange gedrückt
  const link = e.target.closest && e.target.closest('a.ulink, .plink');
  if (link && st.el.contains(link)) {
    e.preventDefault();
    if (link.matches('a.ulink')) openUrl(link.getAttribute('href')); else ACT.plink(link);
    return;
  }
  if (document.activeElement === st.el) return; // bereits aktiv: iOS setzt den Cursor selbst
  e.preventDefault();
  let r = null;
  try { r = document.caretRangeFromPoint ? document.caretRangeFromPoint(tc.clientX, tc.clientY) : null; } catch (x) { }
  if (!(r && st.el.contains(r.startContainer))) r = null;
  if (typeof smartFocus === 'function') smartFocus(st.el, r);
  else { st.el.focus(); if (r) { const s = getSelection(); s.removeAllRanges(); s.addRange(r); } else caretToEnd(st.el); }
}, { passive: false });
/* Maus/Desktop: Klick auf Link im Feld öffnet ihn ebenfalls (ACT.ulink über data-act) */

/* ---------- „>>“ Projekt-Link in Textfeldern ---------- */
function rteLinkQuery(el) {
  const s = getSelection(); if (!s.rangeCount || !s.isCollapsed) return null;
  const n = s.anchorNode; if (!n || n.nodeType !== 3 || !el.contains(n)) return null;
  const before = n.data.slice(0, s.anchorOffset);
  const m = before.match(/>>([^>\n]{0,40})$/); if (!m) return null;
  return { node: n, end: s.anchorOffset, len: m[0].length, q: m[1] };
}
function rteInsertProject(el, info, pid) {
  const name = linkTitle(pid); if (!name) return;
  const r = document.createRange();
  r.setStart(info.node, info.end - info.len); r.setEnd(info.node, info.end); r.deleteContents();
  const span = document.createElement('span'); span.className = 'plink'; span.contentEditable = 'false';
  span.dataset.act = 'plink'; span.dataset.pid = pid; span.textContent = name;
  const sp = document.createTextNode('\u00a0');
  r.insertNode(sp); r.insertNode(span);
  const c = document.createRange(); c.setStartAfter(sp); c.collapse(true);
  const s = getSelection(); s.removeAllRanges(); s.addRange(c);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

/* ---------- Wort markieren -> „Als Link“ ---------- */
function rteSelInfo() {
  const s = getSelection(); if (!s.rangeCount) return null;
  const r = s.getRangeAt(0);
  const el = r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer.closest('[data-rte]') : r.commonAncestorContainer.parentElement && r.commonAncestorContainer.parentElement.closest('[data-rte]');
  if (!el || document.activeElement !== el) return null;
  const inLink = n => { const e = n && (n.nodeType === 1 ? n : n.parentElement); return e ? e.closest('a.ulink') : null; };
  const a = inLink(r.startContainer) || inLink(r.endContainer);
  const has = !r.collapsed && /\S/.test(r.toString());
  if (!has && !a) return null;
  return { el, range: r.cloneRange(), anchor: a, has };
}
/* Wort-Link in einem Feld setzen, ändern oder entfernen */
function rteMakeLink(info) {
  const el = info.el, inp = el.dataset.inp;
  const r = info.range.cloneRange();
  // Bestehende Links ganz einschließen
  const grow = (n, start) => { const e = n && (n.nodeType === 1 ? n : n.parentElement); const a = e && e.closest('a.ulink'); if (a && el.contains(a)) { if (start) r.setStartBefore(a); else r.setEndAfter(a); } };
  grow(r.startContainer, true); grow(r.endContainer, false);
  if (r.collapsed && info.anchor) r.selectNode(info.anchor);
  // Markierung als Zeichen im Text merken
  const m1 = document.createTextNode('\uE000'), m2 = document.createTextNode('\uE001');
  const re = r.cloneRange(); re.collapse(false); re.insertNode(m2);
  const rs = r.cloneRange(); rs.collapse(true); rs.insertNode(m1);
  const marked = rteGet(el); m1.remove(); m2.remove(); el.normalize();
  const i1 = marked.indexOf('\uE000'), i2 = marked.indexOf('\uE001');
  if (i1 < 0 || i2 < i1) return;
  const inner = marked.slice(i1 + 1, i2);
  if (/\[\[p:/.test(inner)) { toast('Projekt-Links können nicht zusätzlich verlinkt werden'); return; }
  const old = (() => { MDLINK_RE.lastIndex = 0; const m = MDLINK_RE.exec(inner); return m ? hrefOf(m[2]) : ''; })();
  const label = inner.replace(MDLINK_RE, '$1').replace(/\n/g, ' ');
  const lead = label.match(/^\s*/)[0], trail = label.match(/\s*$/)[0], word = label.trim();
  if (!word) return;
  linkPill(false);
  const apply = url => {
    const nv = marked.slice(0, i1) + lead + (url ? `[${word}](${url})` : word) + trail + marked.slice(i2 + 1);
    let tgt = el.isConnected ? el : (inp ? document.querySelector(`[data-rte][data-inp="${inp}"]`) : null);
    if (!tgt) return;
    rteSet(tgt, nv);
    const fn = inp && CHG[inp]; if (fn) fn(tgt, {});
    haptic();
    // weiter schreiben: Cursor zurück ins Feld (Tastatur bleibt offen)
    focusField(tgt);
  };
  promptSheet({
    title: old ? 'Link bearbeiten' : 'Link hinzufügen',
    label: old ? `„${word}“ – leer lassen, um den Link zu entfernen` : `„${word}“ verlinken mit:`,
    value: old, placeholder: 'https://…', type: 'url', okLabel: old ? 'Fertig' : 'Verlinken',
    onOk: v => {
      let url = v.trim();
      if (!url) { if (old) { apply(''); toast('Link entfernt'); } return old ? undefined : false; }
      if (!/^https?:\/\//i.test(url)) url = 'https://' + url.replace(/^\/+/, '');
      if (/\s/.test(url) || !/\.[a-z]{2,}|localhost/i.test(url)) { toast('Das sieht nicht nach einer Webadresse aus'); return false; }
      apply(url);
    },
  });
}

let LASTSEL = null, pillEl = null;
document.addEventListener('selectionchange', () => {
  const info = rteSelInfo();
  if (info) LASTSEL = info;
  linkPill(info ? (info.anchor && !info.has ? 'edit' : 'new') : false);
});
function linkPill(mode) {
  if (!pillEl) {
    pillEl = document.createElement('button'); pillEl.className = 'linkpill';
    pillEl.addEventListener('pointerdown', e => e.preventDefault()); // Markierung & Tastatur bleiben
    pillEl.addEventListener('click', e => { e.stopPropagation(); if (LASTSEL && LASTSEL.el.isConnected) rteMakeLink(LASTSEL); });
    document.body.appendChild(pillEl);
  }
  if (mode) pillEl.innerHTML = icon('link') + `<span>${mode === 'edit' ? 'Link bearbeiten' : 'Als Link'}</span>`;
  pillEl.classList.toggle('show', !!mode);
}
/* Link-Knopf in der Werkzeugleiste */
ACT['word-link'] = () => {
  const info = rteSelInfo() || (LASTSEL && LASTSEL.el.isConnected ? LASTSEL : null);
  if (!info) { toast('Markiere zuerst ein Wort im Text'); return; }
  rteMakeLink(info);
};
/* Knöpfe mit data-keepfocus nehmen dem Textfeld nicht den Fokus (Markierung bleibt erhalten) */
document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('[data-keepfocus]')) e.preventDefault(); });
