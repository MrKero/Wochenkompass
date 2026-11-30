/* ============ Wochenkompass – Kern: Daten, Datum, Icons, UI-Bausteine ============ */
'use strict';

const APP_VERSION = '1.8.0';
const STORE_KEY = 'wochenkompass.v1';
const OLD_STORE_KEYS = ['nextup.v1', 'tagwerk.v1']; // frühere Namen der App – Daten werden beim ersten Start übernommen

/* ---------- Datum ---------- */
const WD_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const WD_LONG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const ICS_DAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

const D = {
  str(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
  parse(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); },
  today() { return D.str(new Date()); },
  add(s, n) { const d = D.parse(s); d.setDate(d.getDate() + n); return D.str(d); },
  dow(s) { return (D.parse(s).getDay() + 6) % 7; }, // 0 = Montag
  weekStart(s) { return D.add(s, -D.dow(s)); },
  diff(a, b) { return Math.round((D.parse(b) - D.parse(a)) / 86400000); }, // b - a in Tagen
  weekNo(s) {
    const d = D.parse(s); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
    const w1 = new Date(d.getFullYear(), 0, 4);
    return 1 + Math.round(((d - w1) / 86400000 - 3 + ((w1.getDay() + 6) % 7)) / 7);
  },
  long(s) { const d = D.parse(s); return WD_LONG[D.dow(s)] + ', ' + d.getDate() + '. ' + MONTHS[d.getMonth()]; },
  dm(s) { const d = D.parse(s); return d.getDate() + '. ' + MONTHS[d.getMonth()]; },
  dmy(s) { const d = D.parse(s); return d.getDate() + '. ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); },
  short(s) { const d = D.parse(s); return d.getDate() + '.' + (d.getMonth() + 1) + '.'; },
  range(ws) { const a = D.parse(ws), b = D.parse(D.add(ws, 6)); return a.getDate() + '.' + (a.getMonth() === b.getMonth() ? '' : ' ' + MONTHS_SHORT[a.getMonth()]) + ' – ' + b.getDate() + '. ' + MONTHS_SHORT[b.getMonth()]; },
  time(ts) { const d = new Date(ts); return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); },
  fromTs(ts) { return D.str(new Date(ts)); },
};

/* ---------- Hilfsfunktionen ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function linkify(s) {
  return esc(s).replace(/(https?:\/\/[^\s<]+|www\.[^\s<]+)/g, m => {
    const href = m.startsWith('http') ? m : 'https://' + m;
    return `<a href="${href}" target="_blank" rel="noopener">${m}</a>`;
  });
}
function cap(s) { return S.settings.autoCap && s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
function hexToRgb(hex) {
  let h = hex.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function lum(hex) { const [r, g, b] = hexToRgb(hex).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; }
function inkFor(hex) { return lum(hex) > .42 ? '#17161e' : '#ffffff'; }
function alpha(hex, a) { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; }

/* ---------- Paletten & Farben ---------- */
const PALETTES = [
  { id: 'salbei', name: 'Salbei', c: ['#234b47', '#5b7a5c', '#7b8f66', '#a9b593', '#d5d1a8'], accent: '#8fb07f' },
  { id: 'sand', name: 'Sand & Meer', c: ['#c99b62', '#efe3c2', '#b9d3e6', '#5dbb9b', '#2f2f35'], accent: '#5dbb9b' },
  { id: 'rose', name: 'Rosé', c: ['#c9c3bd', '#f1d3bf', '#e8a8b7', '#d9768f', '#9a6b7a'], accent: '#e08ea2' },
  { id: 'kathode', name: 'Herbstmarkt', c: ['#f08a4b', '#e2413b', '#ef9a6e', '#e7cf4d', '#3e9c7b'], accent: '#ef7d45' },
  { id: 'bubblegum', name: 'Brausepulver', c: ['#f2a65a', '#ef6f8e', '#d6338a', '#1fa7a1', '#3ed6c9'], accent: '#ef6f8e' },
  { id: 'strand', name: 'Abenddämmerung', c: ['#2b2350', '#6c3b6e', '#a36a8a', '#d6a57c', '#4e8f7a'], accent: '#d6a57c' },
  { id: 'spektral', name: 'Glut', c: ['#5a1a3a', '#a3245c', '#e0453b', '#f06b3b', '#f2933f'], accent: '#f06b3b' },
  { id: 'mitternacht', name: 'Polarnacht', c: ['#0f1b33', '#22365c', '#4e6a96', '#a9b7cf', '#e8edf5'], accent: '#7f9bd0' },
  { id: 'mono', name: 'Graphit', c: ['#2e2e33', '#55555c', '#85858c', '#b7b7bd', '#e6e6ea'], accent: '#b7b7bd' },
];
const HABIT_COLORS = ['#30d158', '#ff375f', '#0a84ff', '#d63af9', '#ffd60a', '#ff9f0a', '#ff453a', '#b98f6c', '#00c7e0', '#6e7cff', '#00d4b8'];

function currentPalette() {
  if (S.settings.palette === 'custom') { const c = S.settings.customPalette; return { id: 'custom', name: 'Eigene Palette', c, accent: c[3] }; }
  return PALETTES.find(p => p.id === S.settings.palette) || PALETTES[0];
}
function tabColor(i) { const p = currentPalette().c; return p[i % p.length]; }

/* ---------- Icons (Linien-Icons, 24er Raster) ---------- */
const ICONS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  chevL: '<path d="m15 18-6-6 6-6"/>', chevR: '<path d="m9 18 6-6-6-6"/>', chevU: '<path d="m18 15-6-6-6 6"/>', chevD: '<path d="m6 9 6 6 6-6"/>',
  gear: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  rows: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8 9h8M8 12h8M8 15h8"/>',
  columns: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16M15 4v16"/>',
  focus: '<circle cx="12" cy="5" r="2"/><path d="M12 8.5v4.5M6.5 11.5 12 13l5.5-1.5M5 19.5c2.2-2 4.3-3 7-3s4.8 1 7 3M8.5 19.5h7"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  dumbbell: '<path d="M6 5v14M18 5v14M3 8v8M21 8v8M6 12h12"/>',
  drop: '<path d="M12 2.7s-6 6.3-6 11.3a6 6 0 0 0 12 0c0-5-6-11.3-6-11.3z"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  walk: '<path d="M4 16v-2.4C4 11.5 3 10.5 3 8c0-2.7 1.5-6 4.5-6C9.4 2 10 3.8 10 5.5c0 3.1-2 5.7-2 8.7V16a2 2 0 1 1-4 0zM20 20v-2.4c0-2.1 1-3.1 1-5.6 0-2.7-1.5-6-4.5-6-1.9 0-2.5 1.8-2.5 3.5 0 3.1 2 5.7 2 8.7V20a2 2 0 1 0 4 0zM16 17h4M4 13h4"/>',
  bike: '<circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM12 17.5V14l-3-3 4-3 2 3h2"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  coffee: '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><path d="M6 2v2M10 2v2M14 2v2"/>',
  apple: '<path d="M12 7c-1.5-1.5-5-2-6.5.5S5 14.5 7 17.5s3.5 3.5 5 2.5c1.5 1 3 .5 5-2.5s1.5-7.5 0-10-5-2-5-.5z"/><path d="M12 7c0-2 1-3.5 3-4"/>',
  bed: '<path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  pen: '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
  flask: '<path d="M9 3h6M10 3v6L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 9V3"/><path d="M7 15h10"/>',
  grad: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
  code: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
  phone: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
  ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
  tv: '<rect x="2" y="7" width="20" height="15" rx="2"/><path d="m17 2-5 5-5-5"/>',
  gamepad: '<path d="M6 12h4M8 10v4M15 13h.01M18 11h.01"/><rect x="2" y="6" width="20" height="12" rx="4"/>',
  home: '<path d="M3 10l9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  mountain: '<path d="m8 3 4 8 5-5 5 15H2L8 3z"/>',
  rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/>',
  crown: '<path d="M2 19h20M3 7l4 5 5-7 5 7 4-5-2 12H5z"/>',
  medal: '<circle cx="12" cy="15" r="6"/><path d="M8.2 10 5 2h4l3 6M15.8 10 19 2h-4l-2.2 4.4"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  archive: '<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/>',
  share: '<path d="M12 2v13M8 6l4-4 4 4"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/>',
  note: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9h10M7 13h10M7 17h5"/>',
  bars: '<rect x="3" y="12" width="4" height="8" rx="1"/><rect x="10" y="8" width="4" height="12" rx="1"/><rect x="17" y="4" width="4" height="16" rx="1"/>',
  trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  calgrid: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M7.5 13h.01M10.5 13h.01M13.5 13h.01M16.5 13h.01M7.5 16.5h.01M10.5 16.5h.01M13.5 16.5h.01M16.5 16.5h.01"/>',
  grid: '<rect x="4" y="4" width="4" height="4" rx="1"/><rect x="10" y="4" width="4" height="4" rx="1"/><rect x="16" y="4" width="4" height="4" rx="1"/><rect x="4" y="10" width="4" height="4" rx="1"/><rect x="10" y="10" width="4" height="4" rx="1"/><rect x="16" y="10" width="4" height="4" rx="1"/><rect x="4" y="16" width="4" height="4" rx="1"/><rect x="10" y="16" width="4" height="4" rx="1"/><rect x="16" y="16" width="4" height="4" rx="1"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  more: '<circle cx="12" cy="12" r="10"/><path d="M7.5 12h.01M12 12h.01M16.5 12h.01" stroke-width="3"/>',
  sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  type: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  palette: '<circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.13-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.55-2.5 5.55-5.55C21.97 6.01 17.46 2 12 2z"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/>',
  arrowR: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  circle: '<circle cx="12" cy="12" r="10"/>',
  checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  plusCircle: '<circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/>',
  minus: '<path d="M5 12h14"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C9 3 12 8 12 8s3-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  play: '<path d="M6 4l14 8-14 8z"/>',
  pause: '<path d="M7 4v16M17 4v16"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  clockAlert: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
};
/* Zusätzliche Symbole für Habits */
Object.assign(ICONS, {
  run: '<circle cx="15" cy="4.5" r="2"/><path d="M9 21l2.5-5.5L14 17v4M6 11.5 9.5 8.5l4 1.5 2.5 3 3 .5M10 9.5l1.5 6"/>',
  swim: '<circle cx="17" cy="6" r="2"/><path d="M3 13l5-3 3 2 4-3M2 18c1.5 0 2.5-1 4-1s2.5 1 4 1 2.5-1 4-1 2.5 1 4 1 2.5-1 4-1"/>',
  heartPulse: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.2 12h4.3l1.5-3 2 6 1.5-3h8.3"/>',
  stopwatch: '<circle cx="12" cy="14" r="8"/><path d="M12 10v4l2 2M10 2h4M12 2v4M19 6l1.5-1.5"/>',
  scale: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7.5 10a5 5 0 0 1 9 0M12 10l1.8-2.4"/>',
  pill: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
  tooth: '<path d="M7 3c-2.5 0-4 2-4 4.5 0 3 1.5 4.5 2 7S6 21 7.5 21c2 0 1.5-5 4.5-5s2.5 5 4.5 5c1.5 0 2-4 2.5-6.5s2-4 2-7C21 5 19.5 3 17 3c-2 0-3 1-5 1S9 3 7 3z"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  yoga: '<circle cx="12" cy="5" r="2"/><path d="M12 8.5v4.5M6.5 11.5 12 13l5.5-1.5M5 19.5c2.2-2 4.3-3 7-3s4.8 1 7 3M8.5 19.5h7"/>',
  carrot: '<path d="M2.3 21.7S10 20 16 14c2-2 2-5 0-7s-5-2-7 0C3 13 2.3 21.7 2.3 21.7z"/><path d="M16 7l4.5-4.5M15 3.5 16 7l3.5 1M8 13l2 2M11 10l2 2"/>',
  salad: '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M7 11c0-3 2-5 5-5s5 2 5 5M11 6c0-2 1-3 2.5-3.5"/>',
  egg: '<path d="M12 2C8 2 5 8.5 5 14a7 7 0 0 0 14 0c0-5.5-3-12-7-12z"/>',
  fish: '<path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z"/><path d="M18 12h.01M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33"/>',
  utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/>',
  tea: '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><path d="M10 8V4.5l2.5-1"/>',
  cake: '<path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1M2 21h20M7 8v3M12 8v3M17 8v3M7 4h.01M12 4h.01M17 4h.01"/>',
  wine: '<path d="M8 22h8M12 15v7M7 2h10l-1 7a4 4 0 0 1-8 0L7 2z"/>',
  beer: '<path d="M17 11h1a3 3 0 0 1 0 6h-1M9 12v6M13 12v6M5 8v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8M5 8a2.5 2.5 0 0 1 1-5c1 0 1.5.5 2.5.5S10 2 11.5 2s2 1.5 3 1.5S16 3 17 3a2.5 2.5 0 0 1 0 5z"/>',
  cigarette: '<path d="M2 12h14v4H2zM18 12v4M21 12v4M18 8c0-2.5-2-2.5-2-5M21 8c0-2.5-2-2.5-2-5"/>',
  lollipop: '<circle cx="11" cy="11" r="8"/><path d="M11 11a2 2 0 0 0 4 0 4 4 0 0 0-8 0 6 6 0 0 0 12 0M16.6 16.6 22 22"/>',
  burger: '<path d="M4 10a8 6 0 0 1 16 0z"/><path d="M3 13.5h18M4.5 17h15a2 2 0 0 1-2 3h-11a2 2 0 0 1-2-3z"/>',
  phoneOff: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M2 2l20 20"/>',
  sunrise: '<path d="M12 2v6M4.9 10.9l1.4 1.4M2 18h2M20 18h2M17.7 12.3l1.4-1.4M22 22H2M8 6l4-4 4 4M16 18a4 4 0 0 0-8 0"/>',
  wind: '<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2M9.6 4.6A2 2 0 1 1 11 8H2M12.6 19.4A2 2 0 1 0 14 16H2"/>',
  alarm: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M5 3 2 6M22 6l-3-3"/>',
  brain: '<path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/><path d="M12 5v13"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  bath: '<path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-.5C4.68 3 4 3.68 4 4.5V17a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5M10 5 8 7M2 12h20M7 19v2M17 19v2"/>',
  bookOpen: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  languages: '<path d="m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6"/>',
  calculator: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/>',
  atom: '<circle cx="12" cy="12" r="1"/><path d="M20.2 20.2c2.04-2.03.02-7.36-4.5-11.9-4.54-4.52-9.87-6.54-11.9-4.5-2.04 2.03-.02 7.36 4.5 11.9 4.54 4.52 9.87 6.54 11.9 4.5Z"/><path d="M15.7 15.7c4.52-4.54 6.54-9.87 4.5-11.9-2.03-2.04-7.36-.02-11.9 4.5-4.52 4.54-6.54 9.87-4.5 11.9 2.03 2.04 7.36.02 11.9-4.5Z"/>',
  microscope: '<path d="M6 18h8M3 22h18M14 22a7 7 0 1 0 0-14h-1M9 14h2M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2ZM12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3"/>',
  testTube: '<path d="M14.5 2v17.5c0 1.4-1.1 2.5-2.5 2.5s-2.5-1.1-2.5-2.5V2M8.5 2h7M14.5 16h-5"/>',
  notebook: '<path d="M2 6h4M2 10h4M2 14h4M2 18h4"/><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M16 2v20"/>',
  headphones: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
  laptop: '<path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  trending: '<path d="M22 7 13.5 15.5 8.5 10.5 2 17"/><path d="M16 7h6v6"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  listChecks: '<path d="m3 7 2 2 4-4M3 17l2 2 4-4M13 6h8M13 12h8M13 18h8"/>',
  shirt: '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
  cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  sprout: '<path d="M7 20h10M10 20c5.5-2.5.8-6.4 3-10M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8zM14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>',
  washer: '<rect x="3" y="2" width="18" height="20" rx="2"/><path d="M3 6h18M7 4h.01M10 4h.01"/><circle cx="12" cy="14" r="5"/>',
  broom: '<path d="m13 11 9-9M14.6 12.6c.8.8.9 2.1.2 3L10 22l-8-8 6.4-4.8c.9-.7 2.2-.6 3 .2Z"/><path d="m6.8 10.4 6.8 6.8M5 17l1.5 1.5"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
  car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  paw: '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/>',
  piggy: '<path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z"/><path d="M2 9v1c0 1.1.9 2 2 2h1M16 11h.01"/>',
  coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18M7 6h1v4M16.71 13.88l.7.71-2.82 2.82"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8M12 17.5v-11"/>',
  euro: '<path d="M4 10h12M4 14h9M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  call: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  baby: '<path d="M9 12h.01M15 12h.01M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/>',
  guitar: '<path d="m11.9 12.1 4.5-4.5M20.1 2.3a1 1 0 0 0-1.4 0l-1.1 1.1a2 2 0 0 0-.6 1.4v1.3a2 2 0 0 1-.6 1.5 2 2 0 0 1 1.5-.6h1.3a2 2 0 0 0 1.4-.6l1.1-1.1a1 1 0 0 0 0-1.4zM6 16l2 2M8.2 9.9C8.7 8.8 9.8 8 11 8c2.8 0 5 2.2 5 5 0 1.2-.8 2.3-1.9 2.8l-.9.4A2 2 0 0 0 12 18a4 4 0 0 1-4 4c-3.3 0-6-2.7-6-6a4 4 0 0 1 4-4 2 2 0 0 0 1.8-1.2z"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>',
  scissors: '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
  puzzle: '<path d="M19.44 7.85c-.05.32.06.65.29.88l1.57 1.57c.47.47.7 1.09.7 1.7s-.23 1.24-.7 1.71l-1.61 1.61a.98.98 0 0 1-.84.28c-.47-.07-.8-.48-.97-.93a2.5 2.5 0 1 0-3.21 3.21c.45.17.86.5.93.97a.98.98 0 0 1-.28.84l-1.61 1.61a2.4 2.4 0 0 1-3.41 0l-1.57-1.57a1.03 1.03 0 0 0-.88-.29c-.49.07-.84.5-1.02.97a2.5 2.5 0 1 1-3.24-3.24c.46-.18.9-.53.97-1.02a1.03 1.03 0 0 0-.29-.88l-1.57-1.57a2.4 2.4 0 0 1 0-3.41L4.23 8.77c.24-.24.58-.35.92-.3.51.08.88.53 1.07 1.01a2.5 2.5 0 1 0 3.26-3.26c-.48-.2-.93-.56-1.01-1.07-.05-.34.06-.68.3-.92l1.53-1.53a2.4 2.4 0 0 1 3.41 0l1.57 1.57c.23.23.56.34.88.29.49-.07.84-.5 1.02-.97a2.5 2.5 0 1 1 3.24 3.24c-.46.18-.9.53-.97 1.02Z"/>',
  brush: '<path d="m9.06 11.9 8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z"/>',
  film: '<rect x="2" y="2" width="20" height="20" rx="2.18"/><path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5"/>',
  tree: '<path d="M12 2 6 10h3l-4 6h14l-4-6h3z"/><path d="M12 16v6"/>',
  flower: '<circle cx="12" cy="12" r="3"/><path d="M12 9a3 3 0 1 1 3-3M15 12a3 3 0 1 1 3 3M12 15a3 3 0 1 1-3 3M9 12a3 3 0 1 1-3-3M12 9V6M15 12h3M12 15v3M9 12H6"/>',
  tent: '<path d="M3.5 21 14 3M20.5 21 10 3M15.5 21 12 15l-3.5 6M2 21h20"/>',
  waves: '<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>',
  umbrella: '<path d="M22 12a10 10 0 0 0-20 0Z"/><path d="M12 12v8a2 2 0 0 0 4 0M12 2v1"/>',
  snowflake: '<path d="M2 12h20M12 2v20M20 16l-4-4 4-4M4 8l4 4-4 4M16 4l-4 4-4-4M8 20l4-4 4 4"/>',
  compass: '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z"/>',
  mapPin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  moonStar: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/><path d="M19 3v4M21 5h-4"/>',
  mosque: '<path d="M2 21h20M6 21v-8a6 6 0 0 1 12 0v8M12 7V4M11 4h2M10 21v-3a2 2 0 0 1 4 0v3M3 21V10l.5-2 .5 2v11M20 21V10l.5-2 .5 2v11"/>',
  beads: '<circle cx="12" cy="3.5" r="1.5"/><circle cx="17.5" cy="5.8" r="1.5"/><circle cx="19.8" cy="11" r="1.5"/><circle cx="17.5" cy="16.2" r="1.5"/><circle cx="6.5" cy="5.8" r="1.5"/><circle cx="4.2" cy="11" r="1.5"/><circle cx="6.5" cy="16.2" r="1.5"/><path d="M12 17.5v4.5M10.5 22h3"/><circle cx="12" cy="17" r="1"/>',
  hands: '<path d="M8 21v-4.5L4.5 12A2 2 0 0 1 4 10.6V5a1.5 1.5 0 0 1 3 0v4.5M7 9.5l2.5 3a2 2 0 0 1 .5 1.3V21M16 21v-4.5l3.5-4.5a2 2 0 0 0 .5-1.4V5a1.5 1.5 0 0 0-3 0v4.5M17 9.5l-2.5 3a2 2 0 0 0-.5 1.3V21"/>',
  lantern: '<path d="M9 2h6M12 2v2M8 6h8l1 2v9l-1 2H8l-1-2V8z"/><path d="M7 8h10M7 17h10M10 21h4M12 10v5"/>',
  cube: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10M3 11.5l9 4 9-4"/>',
  candle: '<path d="M9 22h6M10 10h4v12h-4zM12 2c-1 1.5-1.5 2.5-1.5 3.5a1.5 1.5 0 0 0 3 0C13.5 4.5 13 3.5 12 2z"/>',
  gem: '<path d="M6 3h12l4 6-10 13L2 9z"/><path d="M11 3 8 9l4 13 4-13-3-6M2 9h20"/>',
  infinity: '<path d="M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4Zm0 0c2 2.67 4 4 6 4a4 4 0 0 0 0-8c-2 0-4 1.33-6 4Z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  tag: '<path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><circle cx="7.5" cy="7.5" r="1.2"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/>',
  bookCheck: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="m9 9.5 2 2 4-4"/>',
  starFill: '<path fill="currentColor" stroke="none" d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
  grip: '<path d="M5 8h14M5 12h14M5 16h14"/>',
  folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  heading: '<path d="M6 4v16M18 4v16M6 12h12"/>',
  dot: '<circle cx="12" cy="12" r="3.2" fill="currentColor"/>',
  projects: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5h5" /><path d="M12 12 8.5 15.5"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  circleFill: '<circle cx="12" cy="12" r="8" fill="currentColor" stroke="none"/>',
  heartFill: '<path fill="currentColor" stroke="none" d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
});
function icon(name, cls = '') { return `<svg class="ic ${cls}" viewBox="0 0 24 24">${ICONS[name] || ICONS.star}</svg>`; }
const HABIT_ICON_GROUPS = [
  { n: 'Fitness & Gesundheit', i: ['dumbbell', 'run', 'walk', 'bike', 'swim', 'yoga', 'activity', 'heartPulse', 'heart', 'stopwatch', 'scale', 'pill', 'tooth', 'eye', 'mountain', 'trophy'] },
  { n: 'Ernährung & Trinken', i: ['drop', 'apple', 'carrot', 'salad', 'egg', 'fish', 'utensils', 'coffee', 'tea', 'cake'] },
  { n: 'Achtsamkeit & Schlaf', i: ['moon', 'bed', 'sun', 'sunrise', 'alarm', 'wind', 'brain', 'smile', 'cloud', 'bath', 'sparkles', 'leaf'] },
  { n: 'Lernen & Wissen', i: ['book', 'bookOpen', 'grad', 'flask', 'atom', 'microscope', 'testTube', 'calculator', 'languages', 'notebook', 'bulb', 'pen', 'headphones', 'globe'] },
  { n: 'Arbeit & Produktivität', i: ['briefcase', 'laptop', 'code', 'mail', 'listChecks', 'file', 'calendar', 'clock', 'target', 'trending', 'rocket', 'inbox'] },
  { n: 'Haushalt & Alltag', i: ['home', 'broom', 'washer', 'shirt', 'cart', 'sprout', 'trash', 'key', 'car', 'paw'] },
  { n: 'Finanzen', i: ['wallet', 'piggy', 'coins', 'euro', 'card', 'receipt'] },
  { n: 'Familie & Freunde', i: ['users', 'user', 'call', 'message', 'baby', 'gift'] },
  { n: 'Kreativität & Hobbys', i: ['music', 'guitar', 'mic', 'camera', 'brush', 'palette', 'scissors', 'puzzle', 'film', 'gamepad'] },
  { n: 'Natur & Draußen', i: ['tree', 'flower', 'tent', 'waves', 'umbrella', 'snowflake', 'compass', 'mapPin'] },
  { n: 'Glaube & Besinnung', i: ['moonStar', 'mosque', 'beads', 'hands', 'lantern', 'cube', 'candle'] },
  { n: 'Laster ablegen', i: ['ban', 'cigarette', 'wine', 'beer', 'lollipop', 'burger', 'phoneOff', 'phone', 'tv'] },
  { n: 'Sonstiges', i: ['star', 'flame', 'bolt', 'crown', 'medal', 'gem', 'shield', 'flag', 'infinity', 'check'] },
];
const HABIT_ICONS = HABIT_ICON_GROUPS.flatMap(g => g.i);

/* ---------- DOM-Abgleich (Morph) + FLIP: flüssige Updates ohne Flackern ---------- */
let morphAdded = null;
function keyOf(n) { return n.nodeType === 1 ? n.getAttribute('data-key') : null; }
function syncAttrs(a, b) {
  for (const at of Array.from(a.attributes)) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
  for (const at of Array.from(b.attributes)) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
}
function patchNode(a, b) {
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  if (a.hasAttribute && a.hasAttribute('data-rte')) {
    // Bearbeitbares Textfeld: während der Eingabe nie anfassen
    if (document.activeElement === a) return;
    syncAttrs(a, b);
    if (rteGet(a) !== rteGet(b)) a.innerHTML = b.innerHTML;
    return;
  }
  syncAttrs(a, b);
  const tag = a.tagName;
  if (tag === 'INPUT') {
    if (document.activeElement !== a) { if (a.type === 'checkbox' || a.type === 'radio') a.checked = b.hasAttribute('checked'); else a.value = b.getAttribute('value') || ''; }
    return;
  }
  if (tag === 'TEXTAREA') { if (document.activeElement !== a) a.value = b.textContent; return; }
  if (tag === 'svg' || tag === 'SVG') { if (a.childNodes.length !== b.childNodes.length) { a.innerHTML = b.innerHTML; return; } }
  morphChildren(a, b);
}
function morphChildren(a, b) {
  const keyed = new Map();
  for (const n of a.childNodes) { const k = keyOf(n); if (k) keyed.set(k, n); }
  let cur = a.firstChild;
  for (const nn of Array.from(b.childNodes)) {
    const k = keyOf(nn); let m = null;
    if (k) { m = keyed.get(k) || null; if (m) keyed.delete(k); }
    else if (cur && !keyOf(cur) && cur.nodeType === nn.nodeType && (nn.nodeType !== 1 || cur.tagName === nn.tagName)) m = cur;
    if (m) { if (m === cur) cur = cur.nextSibling; else a.insertBefore(m, cur); patchNode(m, nn); }
    else { a.insertBefore(nn, cur); if (k && morphAdded) morphAdded.push(nn); }
  }
  while (cur) { const nx = cur.nextSibling; a.removeChild(cur); cur = nx; }
}
function morphInto(container, html, opts = {}) {
  if (!container) return;
  if (!container.firstChild) { container.innerHTML = html; return; }
  const flip = opts.flip !== false;
  const before = new Map();
  if (flip) container.querySelectorAll('[data-key]').forEach(el => before.set(el.getAttribute('data-key'), el.getBoundingClientRect()));
  const tpl = document.createElement('template'); tpl.innerHTML = html;
  morphAdded = [];
  morphChildren(container, tpl.content);
  const added = morphAdded; morphAdded = null;
  if (opts.enter !== false) added.forEach(el => { el.classList.add('enter'); setTimeout(() => el.classList.remove('enter'), 450); });
  if (flip) container.querySelectorAll('[data-key]').forEach(el => {
    const r0 = before.get(el.getAttribute('data-key')); if (!r0) return;
    const r1 = el.getBoundingClientRect(); if (!r1.height) return;
    const dx = r0.left - r1.left, dy = r0.top - r1.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });
}
/* Element sanft ausblenden und einklappen */
function animateOut(el, cb) {
  if (!el) { cb && cb(); return; }
  const h = el.offsetHeight;
  const a = el.animate([
    { height: h + 'px', opacity: 1, transform: 'scale(1)', marginBottom: getComputedStyle(el).marginBottom },
    { height: '0px', opacity: 0, transform: 'scale(.94)', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px' },
  ], { duration: 260, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
  el.style.overflow = 'hidden'; el.style.pointerEvents = 'none';
  a.onfinish = () => cb && cb();
}
/* Kleiner „Plopp“ beim Abhaken */
function pop(el) { if (el && el.animate) el.animate([{ transform: 'scale(1)' }, { transform: 'scale(.82)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3,1.4,.5,1)' }); }

/* ---------- Kein Zoomen, kein Markieren (außer in Eingabefeldern) ---------- */
['gesturestart', 'gesturechange', 'gestureend'].forEach(n => document.addEventListener(n, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
document.addEventListener('selectstart', e => { if (!e.target.closest || !(e.target.closest('input, textarea, [contenteditable], .note-view'))) { if (!(e.target.nodeType === 3 && e.target.parentElement && e.target.parentElement.closest('input, textarea, .note-view'))) e.preventDefault(); } });

/* ---------- Speicher ---------- */
function defaults() {
  return {
    v: 1,
    settings: {
      name: '', showWeekend: true, haptics: true, confetti: true, doneToEnd: false, autoCap: true,
      autoCarry: false, habitsInDay: true, theme: 'system', palette: 'salbei',
      customPalette: ['#2b4162', '#385f71', '#f5f0f6', '#d7b377', '#8f754f'], font: 'serif',
      weekView: 'pages', habitView: 'week', summaryOpen: true, lastTab: 'week', habitFilter: 'Alle',
      focusMin: 25, autoUpdate: true, navMini: false,
    },
    todos: [], rules: [], habits: [], logs: {}, projects: [], headings: [], pnotes: [], areas: [], focusLog: [], focus: null, seenVersion: null,
  };
}
function load() {
  const base = defaults();
  try {
    let raw = localStorage.getItem(STORE_KEY);
    if (!raw) for (const k of OLD_STORE_KEYS) { raw = localStorage.getItem(k); if (raw) { localStorage.setItem(STORE_KEY, raw); localStorage.removeItem(k); break; } }
    if (raw) {
      const d = JSON.parse(raw);
      return Object.assign(base, d, { settings: Object.assign(base.settings, d.settings || {}) });
    }
  } catch (e) { console.warn('Laden fehlgeschlagen', e); }
  return base;
}
let S = load();
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
    catch (e) { toast('Speichern fehlgeschlagen – Speicher voll?'); }
  }, 120);
}
function saveNow() { clearTimeout(saveTimer); try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { } }
window.addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
if (navigator.storage && navigator.storage.persist) { navigator.storage.persist().catch(() => { }); }

/* ---------- Aktionen (Event-Delegation) ---------- */
const ACT = {};   // data-act="name"  -> ACT.name(el, ev)
const LP = {};    // data-lp="name"   -> LP.name(el)  (langes Drücken)
const CHG = {};   // data-chg="name"  -> CHG.name(el, ev) (change/input)
let suppressClick = false;

document.addEventListener('click', ev => {
  if (suppressClick) { suppressClick = false; ev.preventDefault(); ev.stopPropagation(); return; }
  const el = ev.target.closest('[data-act]');
  if (!el) return;
  const fn = ACT[el.dataset.act];
  if (fn) { fn(el, ev); }
}, true);
document.addEventListener('change', ev => { const el = ev.target.closest('[data-chg]'); if (el && CHG[el.dataset.chg]) CHG[el.dataset.chg](el, ev); });
document.addEventListener('input', ev => { const el = ev.target.closest('[data-inp]'); if (el && CHG[el.dataset.inp]) CHG[el.dataset.inp](el, ev); });
document.addEventListener('keydown', ev => {
  if (ev.key !== 'Enter') return;
  const el = ev.target.closest('[data-enter]');
  if (el && ACT[el.dataset.enter]) { ev.preventDefault(); ACT[el.dataset.enter](el, ev); }
});

/* Langes Drücken */
(function () {
  let timer = null, start = null, target = null;
  const cancel = () => { clearTimeout(timer); timer = null; if (target) target.classList.remove('pressing'); target = null; };
  document.addEventListener('pointerdown', ev => {
    const el = ev.target.closest('[data-lp]');
    if (!el || ev.target.closest('[data-nolp]')) return;
    target = el; start = { x: ev.clientX, y: ev.clientY };
    el.classList.add('pressing');
    timer = setTimeout(() => {
      const t = target; cancel();
      if (!t) return;
      suppressClick = true; setTimeout(() => { suppressClick = false; }, 600);
      haptic();
      const fn = LP[t.dataset.lp]; if (fn) fn(t);
    }, 430);
  }, { passive: true });
  document.addEventListener('pointermove', ev => { if (timer && (Math.abs(ev.clientX - start.x) > 9 || Math.abs(ev.clientY - start.y) > 9)) cancel(); }, { passive: true });
  ['pointerup', 'pointercancel', 'scroll'].forEach(n => document.addEventListener(n, () => { if (timer) cancel(); }, { passive: true, capture: true }));
  document.addEventListener('contextmenu', ev => { if (ev.target.closest('[data-lp]')) ev.preventDefault(); });
})();

/* ---------- Haptik & Konfetti ---------- */
function haptic() {
  if (!S.settings.haptics) return;
  try { document.getElementById('hapticLabel').click(); } catch (e) { }
  try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { }
}
const confetti = (function () {
  const cv = document.getElementById('confetti'); const ctx = cv.getContext('2d');
  let parts = [], raf = null;
  function resize() { const r = devicePixelRatio || 1; cv.width = innerWidth * r; cv.height = innerHeight * r; ctx.setTransform(r, 0, 0, r, 0, 0); }
  addEventListener('resize', resize); resize();
  function frame() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.life > 0);
    for (const p of parts) {
      p.vy += 0.28; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 1;
      ctx.save(); ctx.globalAlpha = Math.min(1, p.life / 25); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.c; if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.s / 2, 0, 7); ctx.fill(); } else ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      ctx.restore();
    }
    raf = parts.length ? requestAnimationFrame(frame) : null;
  }
  return function (x, y, colors, n = 34) {
    if (!S.settings.confetti) return;
    colors = colors || currentPalette().c.concat([currentPalette().accent]);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 6;
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 4, s: 5 + Math.random() * 5, c: colors[i % colors.length], rot: Math.random() * 6, vr: (Math.random() - .5) * .4, life: 55 + Math.random() * 30, round: Math.random() < .3 });
    }
    if (!raf) raf = requestAnimationFrame(frame);
  };
})();
function burstAt(el, colors) { const r = el.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top + r.height / 2, colors); }

/* ---------- Toast ---------- */
let toastEl = null, toastTimer = null;
function toast(msg, actionLabel, action) {
  if (toastEl) toastEl.remove();
  clearTimeout(toastTimer);
  toastEl = document.createElement('div'); toastEl.className = 'toast';
  toastEl.innerHTML = `<span>${esc(msg)}</span>` + (actionLabel ? `<button>${esc(actionLabel)}</button>` : '');
  if (actionLabel) toastEl.querySelector('button').onclick = () => { action(); toastEl.remove(); toastEl = null; };
  document.body.appendChild(toastEl);
  toastTimer = setTimeout(() => { if (toastEl) { toastEl.remove(); toastEl = null; } }, actionLabel ? 4500 : 2400);
}

/* ---------- Ebenen: Seiten, Sheets, Menüs ---------- */
const LAYERS = [];
function pushLayer(el, obj) { document.getElementById('layers').appendChild(el); obj.el = el; LAYERS.push(obj); return obj; }
function closeLayer(obj) {
  const i = LAYERS.indexOf(obj); if (i < 0) return;
  LAYERS.splice(i, 1);
  obj.el.classList.add('out');
  if (obj.onClose) obj.onClose();
  const a = document.activeElement; if (a && a.blur && obj.el.contains(a)) a.blur();
  setTimeout(() => obj.el.remove(), 280);
}
function closeTopLayer() { if (LAYERS.length) closeLayer(LAYERS[LAYERS.length - 1]); }
function refreshLayers() { LAYERS.forEach(l => { if (l.refresh) l.refresh(); }); }

/* Vollbild-Seite (z. B. Einstellungen, Details) */
/* Wisch von links nach rechts: Seite schließen (zurück) – folgt dem Finger */
function attachSwipeBack(el, obj) {
  let g = null;
  const EX = 'input, textarea, [data-rte], .heat, .catchips, .badges, .icats, .lifted, .seg, .vtoggle, .hstrip, [data-noswipe]';
  const back = d => {
    el.animate([{ transform: `translate3d(${d}px,0,0)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.3,1.25,.5,1)' });
    el.style.transform = ''; el.style.boxShadow = '';
  };
  el.addEventListener('touchstart', e => {
    g = null;
    if (e.touches.length !== 1 || LAYERS[LAYERS.length - 1] !== obj || e.target.closest(EX)) return;
    if (typeof SORT !== 'undefined' && SORT && (SORT.lifted || SORT.external)) return;
    const t = e.touches[0]; g = { x: t.clientX, y: t.clientY, lock: null, dx: 0, hist: [] };
  }, { passive: true });
  el.addEventListener('touchmove', e => {
    if (!g) return;
    if (typeof SORT !== 'undefined' && SORT && (SORT.lifted || SORT.external)) { if (g.lock === 'x') back(g.dx); g = null; return; }
    const t = e.touches[0]; const dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.lock) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      g.lock = dx > 0 && Math.abs(dx) > Math.abs(dy) * 1.5 ? 'x' : 'y';
      if (g.lock === 'y') { g = null; return; }
      g.x0 = t.clientX;
    }
    e.preventDefault();
    const d = Math.max(0, t.clientX - g.x0); g.dx = d;
    g.hist.push([t.clientX, performance.now()]); if (g.hist.length > 5) g.hist.shift();
    el.style.transform = `translate3d(${d}px,0,0)`; el.style.boxShadow = '-14px 0 34px rgba(0,0,0,.35)';
  }, { passive: false });
  const end = () => {
    if (!g || g.lock !== 'x') { g = null; return; }
    const h = g.hist; let v = 0; if (h.length > 1) v = (h[h.length - 1][0] - h[0][0]) / Math.max(1, h[h.length - 1][1] - h[0][1]);
    const d = g.dx, w = el.offsetWidth || innerWidth; g = null;
    suppressNextClick();
    if (d > w * .3 || (v > .45 && d > 40)) {
      el.animate([{ transform: `translate3d(${d}px,0,0)` }, { transform: `translate3d(${w}px,0,0)` }], { duration: 200, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' })
        .onfinish = () => { el.style.animation = 'none'; el.style.transform = `translate3d(${w}px,0,0)`; closeLayer(obj); haptic(); };
    } else back(d);
  };
  el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
}
function openPage({ title = '', render, right = '', left = null, onClose }) {
  const el = document.createElement('div'); el.className = 'layer-page';
  el.innerHTML = `<div class="ph">${left !== null ? left : `<button class="backbtn" data-act="layer-close">${icon('chevL', 'lg')}</button>`}<div class="title">${esc(title)}</div>${right || '<div class="spacer"></div>'}</div><div class="pbodyx"></div>`;
  const body = el.querySelector('.pbodyx');
  const obj = { onClose, body, setTitle: t => { el.querySelector('.title').textContent = t; } };
  obj.refresh = () => { const st = body.scrollTop; render(body, obj); body.scrollTop = st; };
  pushLayer(el, obj); render(body, obj);
  attachSwipeBack(el, obj);
  return obj;
}
/* Bottom-Sheet */
function openSheet({ title = '', titleLeft = false, render, leftLabel = 'Schließen', rightLabel = null, onSave, full = true, onClose, grab = false, atop = false }) {
  const el = document.createElement('div'); el.className = 'layer-sheet';
  el.innerHTML = `<div class="backdrop" data-act="layer-close"></div><div class="sheet ${full ? 'full' : ''}">${grab ? '<div class="grab"></div>' : ''}<div class="ph">${leftLabel ? `<button class="pillbtn" data-act="layer-close">${esc(leftLabel)}</button>` : (titleLeft ? '' : '<div class="spacer"></div>')}<div class="title ${titleLeft ? 'left' : ''}">${esc(title)}</div>${rightLabel ? `<button class="pillbtn" data-role="save">${esc(rightLabel)}</button>` : '<div class="spacer"></div>'}</div><div class="pbodyx"></div></div>`;
  const body = el.querySelector('.pbodyx');
  const obj = { onClose, body };
  if (rightLabel) el.querySelector('[data-role=save]').onclick = () => { if (onSave && onSave(body, obj) === false) return; closeLayer(obj); };
  const sh = el.querySelector('.sheet'), ph = el.querySelector('.ph');
  // Kleine Fenster mit Eingabefeld oben öffnen: so kann die Tastatur nichts verdecken und nichts springt
  const top = !full && (atop || /\b(text|url|number|search|email)\b/.test(Array.from(el.querySelectorAll('input')).map(i => i.type).join(' ')));
  if (top) { el.classList.add('atop'); sh.classList.add('atop'); }
  pushLayer(el, obj); render(body, obj);
  if (!top && !full && body.querySelector('input[type=text], input[type=url], input[type=number], input:not([type]), textarea, [data-rte]')) { el.classList.add('atop'); sh.classList.add('atop'); }
  // Wischen am Kopf (nach unten bzw. oben bei Fenstern oben) schließt das Sheet
  let sy = null; const dirOf = () => sh.classList.contains('atop') ? -1 : 1;
  ph.addEventListener('touchstart', e => { sy = e.touches[0].clientY; }, { passive: true });
  ph.addEventListener('touchmove', e => { if (sy === null) return; const dy = (e.touches[0].clientY - sy) * dirOf(); if (dy > 0) sh.style.transform = `translateY(${dy * dirOf()}px)`; }, { passive: true });
  ph.addEventListener('touchend', e => { if (sy === null) return; const dy = (e.changedTouches[0].clientY - sy) * dirOf(); sy = null; if (dy > 90) closeLayer(obj); else sh.style.transform = ''; });
  return obj;
}
ACT['layer-close'] = el => { const lay = LAYERS.find(l => l.el.contains(el)); if (lay) closeLayer(lay); };

/* Kontextmenü: items = [{label, icon, act:fn, danger, sep}] */
function openMenu(anchorEl, items, header) {
  const el = document.createElement('div'); el.className = 'layer-menu';
  el.innerHTML = `<div class="backdrop"></div><div class="menu">${header ? `<div class="mh">${esc(header)}</div>` : ''}${items.map((it, i) => it.sep ? '<hr>' : `<button data-i="${i}" class="${it.danger ? 'danger' : ''}">${it.color ? icon(it.icon || 'circleFill').replace('class="ic', 'style="color:' + it.color + '" class="ic') : icon(it.icon || 'circle')}<span>${esc(it.label)}</span></button>`).join('')}</div>`;
  const obj = {};
  pushLayer(el, obj);
  const menu = el.querySelector('.menu');
  const r = anchorEl ? anchorEl.getBoundingClientRect() : { left: innerWidth / 2 - 130, top: innerHeight / 3, bottom: innerHeight / 3, width: 260 };
  const mw = Math.min(300, innerWidth - 32); menu.style.width = mw + 'px';
  const mh = menu.offsetHeight;
  let top = r.bottom + 8;
  if (top + mh > innerHeight - 20) top = Math.max(16, r.top - mh - 8);
  if (top + mh > innerHeight - 20) top = Math.max(16, innerHeight - mh - 20);
  let left = clamp(r.left, 16, innerWidth - mw - 16);
  menu.style.top = top + 'px'; menu.style.left = left + 'px';
  menu.style.transformOrigin = (top < r.top ? 'bottom ' : 'top ') + 'left';
  el.querySelector('.backdrop').onclick = () => closeLayer(obj);
  menu.onclick = ev => {
    const b = ev.target.closest('button[data-i]'); if (!b) return;
    const it = items[+b.dataset.i]; closeLayer(obj);
    if (it.sync) { it.act && it.act(); return; } // synchron, damit die Tastatur aufgehen darf
    setTimeout(() => it.act && it.act(), 60);
  };
  return obj;
}

/* Kleiner Dialog mit Eingabe */
function promptSheet({ title, label, value = '', type = 'text', placeholder = '', onOk, okLabel = 'Speichern', extra = '' }) {
  openSheet({
    title, full: false, rightLabel: okLabel, grab: true, atop: /^(text|number|url)$/.test(type),
    render(body) {
      body.innerHTML = `${label ? `<div class="helper strong" style="margin:4px 4px 10px">${esc(label)}</div>` : ''}<input class="field" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${type === 'url' ? 'autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="url"' : ''}>${extra}`;
      const i = body.querySelector('input');
      if (/^(text|number|url)$/.test(type)) focusField(i); // direkt, damit iOS die Tastatur öffnet
    },
    onSave(body) { return onOk(body.querySelector('input').value, body); },
  });
}
function confirmSheet({ title, text, okLabel = 'Löschen', danger = true, onOk }) {
  openSheet({
    title, full: false, grab: true,
    render(body, obj) {
      body.innerHTML = `<p class="helper strong" style="margin:6px 4px 18px;line-height:1.5">${esc(text)}</p><button class="bigbtn ${danger ? 'danger' : ''}" data-role="ok">${esc(okLabel)}</button>`;
      body.querySelector('[data-role=ok]').onclick = () => { closeLayer(obj); onOk(); };
    },
  });
}

/* ---------- Datei teilen / herunterladen ---------- */
async function shareOrDownload(filename, text, mime) {
  const blob = new Blob([text], { type: mime });
  try {
    const file = new File([blob], filename, { type: mime });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: filename }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function downloadIcs(filename, text) {
  const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
/* Wiederkehrender Kalendertermin mit Alarm (für Erinnerungen ohne Server) */
function buildIcs(events) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wochenkompass//DE', 'CALSCALE:GREGORIAN'];
  for (const ev of events) {
    const [hh, mm] = ev.time.split(':');
    const days = ev.days && ev.days.length ? ev.days : [0, 1, 2, 3, 4, 5, 6];
    let start = D.today();
    for (let i = 0; i < 7; i++) { if (days.includes(D.dow(start))) break; start = D.add(start, 1); }
    lines.push('BEGIN:VEVENT', 'UID:' + uid() + '@wochenkompass', 'DTSTAMP:' + stamp,
      'DTSTART:' + start.replace(/-/g, '') + 'T' + hh + mm + '00', 'DURATION:PT10M',
      'RRULE:FREQ=WEEKLY;BYDAY=' + days.map(d => ICS_DAYS[d]).join(','),
      'SUMMARY:' + ev.title.replace(/[,;]/g, ' '), 'DESCRIPTION:' + (ev.desc || 'Erinnerung aus Wochenkompass').replace(/[,;]/g, ' '),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + ev.title.replace(/[,;]/g, ' '), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

/* Schalter-HTML */
function toggleHtml(chg, on, extra = '') { return `<label class="tgl"><input type="checkbox" data-chg="${chg}" ${on ? 'checked' : ''} ${extra}><span></span></label>`; }
function wdPickHtml(sel, act, big = false) { return `<div class="wdpick ${big ? 'big' : ''}">${WD_SHORT.map((w, i) => `<button type="button" class="${sel.includes(i) ? 'on' : ''}" data-act="${act}" data-d="${i}">${w}</button>`).join('')}</div>`; }
