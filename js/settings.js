/* ============ Wochenkompass – Einstellungen, Design, Backup, Changelog ============ */
'use strict';

const CHANGELOG = [
  {
    v: '1.9.0', items: [
      ['flame', 'Habits in der Woche einklappbar: auf „Habits“ tippen. Eingeklappt zeigt die Zeile, wie viele heute erledigt sind.'],
      ['settings', 'Ganz ausblenden: Einstellungen → Allgemein → „Habits in der Woche anzeigen“.'],
    ],
  },
  {
    v: '1.8.1', items: [
      ['compass', 'Startanimation läuft jetzt bei jedem Neustart – auch wenn die App bei Habits oder Projekten startet und wenn „Bewegung reduzieren“ an ist.'],
    ],
  },
  {
    v: '1.8.0', items: [
      ['compass', 'Startanimation: Die Wochentage drehen sich beim Öffnen wie eine Kompassrose und fliegen an ihren Platz. In Einstellungen → Design auch als Farbwelle wählbar oder abschaltbar.'],
    ],
  },
  {
    v: '1.7.1', items: [
      ['grip', 'Checklisten-Punkte lassen sich nur noch innerhalb ihrer Aufgabe verschieben. Ein hängenbleibendes, schwebendes Element kann nicht mehr entstehen.'],
      ['rows', 'Backlog ziehen: Es gibt nur noch einen Griff, der dem Finger folgt.'],
      ['bolt', 'Weicheres Scrollen beim Eintragen und beim Ein- und Ausklappen der Tastatur.'],
    ],
  },
  {
    v: '1.7.0', items: [
      ['sparkles', 'Neuer Name: Wochenkompass. Alle deine Daten bleiben erhalten.'],
    ],
  },
  {
    v: '1.6.4', items: [
      ['rows', 'Eingabeleiste sitzt jetzt auf gleicher Höhe wie der Glas-Kreis. Ausgeklappte Reiter haben rechts wieder genug Abstand.'],
    ],
  },
  {
    v: '1.6.3', items: [
      ['bolt', 'Eingabeleiste neu aufgebaut: Sie schwebt jetzt unabhängig von der App und richtet sich nur nach dem sichtbaren Bereich – direkt über der Tastatur, auch beim Scrollen.'],
      ['monitor', 'Tastatur-Diagnose unter Einstellungen → Über Wochenkompass.'],
    ],
  },
  {
    v: '1.6.2', items: [
      ['bolt', 'Eingabeleiste: Position wird jetzt direkt an der Oberkante der Tastatur ausgerichtet. Verschwindet die Tastatur (z. B. beim Screenshot), fährt die Leiste wieder nach unten.'],
    ],
  },
  {
    v: '1.6.1', items: [
      ['bolt', 'Eingabeleiste sitzt mit offener Tastatur jetzt direkt über der Tastatur statt zu hoch.'],
      ['rows', 'Eingabeleiste kleiner und lässt die Tages-Reiter links frei.'],
    ],
  },
  {
    v: '1.6.0', items: [
      ['rows', 'Neue Leiste unten: links die Eingabeleiste aus Glas, rechts der Glas-Kreis für die Reiter. Antippen des Kreises zeigt die Reiter, ein Tipp daneben klappt sie wieder ein.'],
      ['bolt', 'Tastatur: Die Eingabeleiste fährt mit der Tastatur hoch, ohne dass die App verrutscht.'],
      ['arrowR', 'In Projekten und anderen Seiten: von links nach rechts wischen geht zurück.'],
      ['sparkles', 'Glas-Optik für alle Knöpfe.'],
      ['database', 'Beispieldaten zum Ausprobieren – in den Einstellungen unter „Beispiele“ wieder entfernbar.'],
    ],
  },
  {
    v: '1.5.1', items: [
      ['link', 'Links direkt in der Eingabeleiste: Beim Tippen ein Wort markieren und „Als Link“ wählen. Das Notizfeld im Todo ist weg.'],
      ['rows', 'Untere Leiste: neuer Pfeil › zum Einklappen. Der ausgewählte Reiter sitzt jetzt mittig im Glas.'],
      ['bolt', 'Tastatur: Die Eingabeleiste bleibt sichtbar und springt nicht mehr. Kleine Fenster mit Eingabefeld öffnen oben.'],
      ['grip', 'Habits verschieben: „Neuer Habit“ klappt dabei ganz zusammen.'],
    ],
  },
  {
    v: '1.5.0', items: [
      ['link', 'Links wie in Notizen: Wort markieren, „Als Link“ tippen, Adresse eingeben. Das Wort wird gelb und unterstrichen – die Adresse ist nie zu sehen. Ein Tipp öffnet die Website in Safari. Geht in Titeln und Notizen.'],
      ['rows', 'Untere Leiste einklappen: Doppeltippen auf den aktiven Reiter macht sie zum Glas-Kreis. Kreis antippen blendet sie kurz ein, Doppeltippen hält sie offen.'],
      ['columns', 'Reiter wechseln mit einem deutlichen Wisch nach links oder rechts.'],
      ['bolt', 'Tastatur: Fenster mit Eingabefeld erscheinen direkt über der Tastatur – kein Springen mehr. Viele Fehler bei Notizen und Links behoben.'],
      ['grip', 'Beim Verschieben von Habits wird „Neuer Habit“ kurz ausgeblendet.'],
    ],
  },
  {
    v: '1.4.0', items: [
      ['grip', 'Habits umsortieren: lange drücken und ziehen.'],
      ['palette', 'Mehrere Farben in einem Habit mit Legende – z. B. Training: Push rot, Pull blau, Beine grün.'],
      ['link', 'Wort-Links in Notizen: Wort markieren, „Als Link“ tippen, Adresse eingeben. Gelb unterstrichen, öffnet die Website.'],
      ['bolt', 'Tastatur: Neue Aufgaben weiter unten bleiben sichtbar; schließt du die Tastatur, klappt die Aufgabe wieder zu.'],
    ],
  },
  {
    v: '1.3.8', items: [
      ['bolt', 'Tastatur: Die App bleibt, wie sie ist – nur die Eingabeleiste gleitet mit der Tastatur nach oben. Die untere Leiste bleibt stehen.'],
    ],
  },
  {
    v: '1.3.7', items: [
      ['bolt', 'Tastatur-Verhalten überarbeitet.'],
    ],
  },
  {
    v: '1.3.6', items: [
      ['monitor', 'Leerer Streifen unten behoben: Als Home-Bildschirm-App nutzt Wochenkompass jetzt die echte Bildschirmhöhe.'],
    ],
  },
  {
    v: '1.3.5', items: [
      ['monitor', 'Wochenkompass misst die Bildschirmhöhe nach dem Tippen neu (Umgehung eines iOS-Fehlers).'],
    ],
  },
  {
    v: '1.3.4', items: [
      ['download', 'Updates: automatisch (abschaltbar) oder per Knopf „Nach Updates suchen“ in den Einstellungen.'],
      ['monitor', 'Als Home-Bildschirm-App nutzt Wochenkompass jetzt die volle Bildschirmhöhe.'],
    ],
  },
  {
    v: '1.3.3', items: [
      ['monitor', 'Die App füllt jetzt auch als Home-Bildschirm-App den ganzen Bildschirm – kein leerer Streifen mehr unten.'],
    ],
  },
  {
    v: '1.3.1', items: [
      ['sparkles', 'Neuer Name: NextUp (früher Tagwerk). Alle deine Daten bleiben erhalten.'],
    ],
  },
  {
    v: '1.3.0', items: [
      ['projects', 'Projekte verlinken: tippe „>>“ in einer Aufgabe und wähle ein Projekt. Links sind gelb, ein Tipp öffnet das Projekt.'],
      ['flag', 'Deadlines erscheinen jetzt auch in der Woche – am Fälligkeitstag, überfällige zusätzlich heute.'],
      ['x', 'Plus halten und ziehen: zurück aufs graue × und loslassen bricht ab, ohne etwas einzufügen.'],
      ['palette', 'Neue Namen für Farbpaletten und Abzeichen (Samenkorn bis Jahresring).'],
    ],
  },
  {
    v: '1.2.0', items: [
      ['projects', 'Neuer Reiter „Projekte“: Fortschrittsring, Notizen, Überschriften, Aufgaben und Stichpunkte.'],
      ['plus', 'Plus-Knopf: tippen für eine neue Aufgabe, halten und ziehen, um sie an jeder Stelle einzufügen – ganz links wird es eine Überschrift, ganz rechts ein Stichpunkt.'],
      ['list', 'Aufgaben klappen auf: Notiz, Checkliste, Wann, Deadline und Tags.'],
      ['grip', 'Alles lässt sich verschieben: lange drücken und ziehen. Überschriften nehmen ihre Aufgaben mit.'],
      ['cube', 'Bereiche, Rückblick und Schnellsuche.'],
      ['calendar', 'Aufgaben mit Datum erscheinen automatisch in deiner Woche.'],
    ],
  },
  {
    v: '1.1.0', items: [
      ['columns', 'Über die Reiterleiste links wischen: die Tage wechseln direkt mit, mit einer Animation von oben nach unten.'],
      ['inbox', 'Backlog, Aktivität und Archiv folgen beim Runterziehen deinem Finger und rasten beim Loslassen ein.'],
      ['sparkles', 'Neue schwebende Leiste unten im iOS-Glas-Look – die Inhalte laufen darunter weiter.'],
      ['bolt', 'Flüssigere Animationen überall: kein Flackern mehr beim Tageswechsel, sanftes Abhaken, Verschieben und Löschen.'],
      ['grid', 'Über 120 Habit-Symbole, sortiert nach Kategorien.'],
      ['shield', 'Kein versehentliches Zoomen oder Markieren mehr.'],
    ],
  },
  {
    v: '1.0.0', items: [
      ['columns', 'Wochenansicht mit Tages-Reitern: wische durch Mo–So, der Fortschritt steht direkt am Reiter.'],
      ['rows', 'Wochenliste: alle Tage auf einen Blick – oben rechts umschalten.'],
      ['inbox', 'Backlog, Aktivität und Archiv: zieh den Griff unter der Begrüßung nach unten.'],
      ['arrowR', 'Langes Drücken auf ein Todo: verschieben, Priorität, wiederholen, duplizieren, Fokus starten.'],
      ['repeat', 'Wiederkehrende Aufgaben für beliebige Wochentage.'],
      ['note', 'Notizen für Todos – Links werden automatisch antippbar.'],
      ['focus', 'Fokus-Timer mit Statistik, läuft auch weiter, wenn du die App schließt.'],
      ['flame', 'Habits zum Aufbauen und Aufhören – mit Check, Zähler oder freiem Wert und x Tagen pro Woche.'],
      ['bars', 'Habit-Details: Serie, Rekord, Kalender, Statistik, beste Tageszeit, Abzeichen und Historie.'],
      ['check', 'Habits direkt in der Tagesansicht der Woche abhaken.'],
      ['trophy', 'Erfolge & Abzeichen für Todos, Habits und Fokus.'],
      ['palette', 'Farbpaletten (auch eigene), Hell/Dunkel und drei Schriftarten.'],
      ['database', 'Komplett offline – Backup als Datei exportieren und importieren.'],
      ['sparkles', 'Wochenkompass sagt Hallo.'],
    ],
  },
];

function openSettings() {
  openPage({
    title: 'Einstellungen',
    render(body) {
      const arch = S.habits.filter(h => h.archived).length;
      body.innerHTML = `
        <div class="appcard" style="margin-top:6px"><img src="icons/icon-192.png" alt=""><div style="flex:1"><b>Wochenkompass</b><small>Version ${APP_VERSION} · offline</small></div></div>
        <div class="slabel">Daten</div>
        <div class="group">
          <button class="srow" data-act="set-export">${icon('download')}<div class="lbl">Backup exportieren<small>Alle Todos, Habits & Einstellungen als Datei</small></div>${icon('chevR', 'chev')}</button>
          <button class="srow" data-act="set-import">${icon('upload')}<div class="lbl">Backup importieren<small>Ersetzt die aktuellen Daten</small></div>${icon('chevR', 'chev')}</button>
        </div>
        <p class="helper">Alles bleibt nur auf diesem Gerät gespeichert. Mach ab und zu ein Backup.</p>
        <div class="slabel">Beispiele</div>
        <div class="group">
          ${hasDemo()
            ? `<button class="srow danger" data-act="demo-remove">${icon('trash')}<div class="lbl">Beispiele entfernen<small>Löscht nur die Beispiel-Einträge, deine eigenen bleiben</small></div></button>`
            : `<button class="srow" data-act="demo-add">${icon('sparkles')}<div class="lbl">Beispiele laden<small>Todos, Habits und Projekte zum Ausprobieren</small></div>${icon('chevR', 'chev')}</button>`}
        </div>
        <div class="slabel">App</div>
        <div class="group">
          <button class="srow" data-act="set-page" data-p="general">${icon('sliders')}<div class="lbl">Allgemein</div>${icon('chevR', 'chev')}</button>
          <button class="srow" data-act="set-page" data-p="rules">${icon('repeat')}<div class="lbl">Wiederkehrende Aufgaben</div><span class="val">${S.rules.length || ''}</span>${icon('chevR', 'chev')}</button>
          <button class="srow" data-act="set-page" data-p="design">${icon('palette')}<div class="lbl">Design</div>${icon('chevR', 'chev')}</button>
          <button class="srow" data-act="set-page" data-p="reminders">${icon('bell')}<div class="lbl">Erinnerungen</div>${icon('chevR', 'chev')}</button>
          <button class="srow" data-act="set-page" data-p="archived">${icon('archive')}<div class="lbl">Archivierte Habits</div><span class="val">${arch || ''}</span>${icon('chevR', 'chev')}</button>
          <button class="srow" data-act="set-changelog">${icon('clockAlert')}<div class="lbl">Changelog</div>${icon('chevR', 'chev')}</button>
          <button class="srow" data-act="set-page" data-p="about">${icon('info')}<div class="lbl">Über Wochenkompass</div>${icon('chevR', 'chev')}</button>
        </div>
        <div class="slabel">Updates</div>
        <div class="group">
          <div class="srow">${icon('download')}<div class="lbl">Automatisch aktualisieren<small>Neue Versionen werden beim Öffnen installiert</small></div>${toggleHtml('set-autoupd', S.settings.autoUpdate)}</div>
          <button class="srow" data-act="upd-check">${icon('reset')}<div class="lbl">Nach Updates suchen<small>Installiert: Version ${APP_VERSION}${UPD.status ? ' · ' + esc(UPD.status) : ''}</small></div>${icon('chevR', 'chev')}</button>
          ${UPD.available || UPD.waiting ? `<button class="srow" data-act="upd-apply" style="color:var(--accent)">${icon('sparkles')}<div class="lbl">Update jetzt installieren${UPD.latest ? ' (' + UPD.latest + ')' : ''}<small>Die App startet kurz neu, deine Daten bleiben erhalten</small></div></button>` : ''}
        </div>
        <div class="slabel">Gefahrenzone</div>
        <div class="group"><button class="srow danger" data-act="set-reset">${icon('trash')}<div class="lbl">Alle Daten löschen</div></button></div>
        <div class="madeby">mit <span class="heart">${icon('heartFill')}</span> gemacht von Kerem</div>`;
    },
  });
}
ACT['set-page'] = el => ({ general: pageGeneral, rules: pageRules, design: pageDesign, reminders: pageReminders, archived: pageArchived, about: pageAbout }[el.dataset.p])();
ACT['set-changelog'] = () => openChangelog();
CHG['set-kbdiag'] = el => { S.settings.kbDiag = el.checked; save(); kbDiag(); };
CHG['set-autoupd'] = el => { S.settings.autoUpdate = el.checked; save(); toast(el.checked ? 'Updates werden automatisch installiert' : 'Automatische Updates aus'); if (el.checked && UPD.waiting) applyUpdate(); };
ACT['upd-check'] = () => checkForUpdate();
ACT['upd-apply'] = () => applyUpdate();

/* ---------- Allgemein ---------- */
const GENERAL_TOGGLES = [
  ['showWeekend', 'Wochenende anzeigen', 'Samstag und Sonntag anzeigen'],
  ['haptics', 'Haptisches Feedback', 'Vibration bei Aktionen (iOS 18+)'],
  ['confetti', 'Konfetti', 'Kleine Feier beim Abhaken'],
  ['doneToEnd', 'Erledigte ans Ende', 'Abgehakte Todos ans Ende der Liste verschieben'],
  ['autoCap', 'Großbuchstabe am Anfang', 'Neue Aufgaben beginnen automatisch groß'],
  ['autoCarry', 'Unerledigtes übernehmen', 'Offene Todos vergangener Tage automatisch auf heute schieben'],
  ['habitsInDay', 'Habits in der Woche anzeigen', 'Habits unter den Todos jedes Tages abhaken. Aus: nur noch im Reiter Habits'],
];
function pageGeneral() {
  openPage({
    title: 'Allgemein',
    render(body) {
      body.innerHTML = `
        <div class="slabel">Anzeige</div>
        <input class="field" placeholder="Dein Name" value="${esc(S.settings.name)}" data-inp="set-name" autocomplete="given-name">
        <p class="helper">Erscheint in der Begrüßung.</p>
        <div class="slabel">Einstellungen</div>
        <div class="group">${GENERAL_TOGGLES.map(([k, l, s]) => `<div class="srow"><div class="lbl">${l}<small>${s}</small></div>${toggleHtml('set-toggle', S.settings[k], `data-k="${k}"`)}</div>`).join('')}</div>`;
    },
  });
}
CHG['set-name'] = el => { S.settings.name = el.value.trim(); save(); App.renderTop(); };
CHG['set-toggle'] = el => {
  const k = el.dataset.k; S.settings[k] = el.checked; save();
  if (k === 'haptics' && el.checked) haptic();
  if (k === 'autoCarry' && el.checked) carryOver();
  W.key = ''; App.render();
};

/* ---------- Design ---------- */
function pageDesign() {
  openPage({
    title: 'Design',
    render(body) {
      const s = S.settings;
      const row = (act, val, on, ic, label, extra = '') => `<button class="srow" data-act="${act}" data-v="${val}">${ic}<div class="lbl">${label}</div>${extra}<span class="radio ${on ? 'on' : ''}">${on ? icon('check') : ''}</span></button>`;
      body.innerHTML = `
        <div class="slabel">Erscheinungsbild</div>
        <div class="group">${row('set-theme', 'system', s.theme === 'system', icon('monitor'), 'System')}${row('set-theme', 'light', s.theme === 'light', icon('sun'), 'Hell')}${row('set-theme', 'dark', s.theme === 'dark', icon('moon'), 'Dunkel')}</div>
        <div class="slabel">Farbpalette</div>
        <div class="group">${PALETTES.map(p => row('set-pal', p.id, s.palette === p.id, `<span class="swatches">${p.c.map(c => `<i style="background:${c}"></i>`).join('')}</span>`, p.name)).join('')}
          ${row('set-pal', 'custom', s.palette === 'custom', `<span class="swatches">${s.customPalette.map(c => `<i style="background:${c}"></i>`).join('')}</span>`, 'Eigene Palette')}</div>
        ${s.palette === 'custom' ? `<div class="group" style="margin-top:10px">${s.customPalette.map((c, i) => `<div class="srow"><div class="lbl">Farbe ${i + 1}${i === 3 ? '<small>Wird auch als Akzentfarbe genutzt</small>' : ''}</div><input type="color" value="${c}" data-chg="set-cpal" data-i="${i}" style="width:44px;height:32px;border:0;background:none;padding:0"></div>`).join('')}</div>` : ''}
        <div class="slabel">Startanimation</div>
        <div class="group">${row('set-intro', 'kompass', (s.intro || 'kompass') === 'kompass', icon('compass'), 'Kompass')}${row('set-intro', 'welle', s.intro === 'welle', icon('waves'), 'Farbwelle')}${row('set-intro', 'aus', s.intro === 'aus', icon('x'), 'Aus')}</div>
        <p class="helper">Läuft beim Öffnen der App mit den Wochentagen. Antippen zeigt eine Vorschau.</p>
        <div class="slabel">Schriftart</div>
        <div class="group">${row('set-font', 'serif', s.font === 'serif', icon('type'), '<span style="font-family:var(--font-serif)">Serif</span>')}${row('set-font', 'sans', s.font === 'sans', icon('type'), '<span style="font-family:var(--font-sans)">Sans-Serif</span>')}${row('set-font', 'round', s.font === 'round', icon('type'), '<span style="font-family:var(--font-round)">Abgerundet</span>')}</div>`;
    },
  });
}
ACT['set-theme'] = el => { S.settings.theme = el.dataset.v; save(); App.applyTheme(); refreshLayers(); };
ACT['set-pal'] = el => { S.settings.palette = el.dataset.v; save(); App.applyTheme(); App.render(); refreshLayers(); };
ACT['set-intro'] = el => {
  S.settings.intro = el.dataset.v; save(); refreshLayers(); haptic();
  if (el.dataset.v !== 'aus') { closeAllLayers(); App.tab = 'week'; App.render(); setTimeout(() => playIntro(el.dataset.v), 60); }
};
ACT['set-font'] = el => { S.settings.font = el.dataset.v; save(); App.applyTheme(); refreshLayers(); };
CHG['set-cpal'] = el => { S.settings.customPalette[+el.dataset.i] = el.value; save(); App.applyTheme(); App.render(); refreshLayers(); };

/* ---------- Wiederkehrende Aufgaben ---------- */
function pageRules() {
  openPage({
    title: 'Wiederkehrende Aufgaben',
    render(body) {
      body.innerHTML = S.rules.length
        ? `<div class="group" style="margin-top:8px">${S.rules.map(r => `<button class="srow" data-act="rule-edit" data-id="${r.id}">${icon('repeat')}<div class="lbl">${esc(r.title)}<small>${r.days.length === 7 ? 'Täglich' : r.days.map(i => WD_LONG[i]).join(', ')}${r.prio ? ' · Priorität' : ''}</small></div>${icon('chevR', 'chev')}</button>`).join('')}</div>
           <div style="height:16px"></div><button class="bigbtn sec" data-act="rule-new">${icon('plus')}Neue Wiederholung</button>`
        : `<div class="empty" style="min-height:60vh">${icon('repeat')}<div style="color:var(--text);font-weight:600;font-size:16px">Keine Wiederholungen</div><div>Lege die Wiederholung bei einer Aufgabe über ihr Kontextmenü fest – oder hier direkt.</div><button class="pillbtn plain" data-act="rule-new" style="margin-top:8px">${icon('plus')}Neue Wiederholung</button></div>`;
    },
  });
}
ACT['rule-new'] = () => ruleSheet(null);
ACT['rule-edit'] = el => ruleSheet(S.rules.find(r => r.id === el.dataset.id));
function ruleSheet(rule) {
  const dr = rule ? { title: rule.title, days: rule.days.slice(), prio: !!rule.prio } : { title: '', days: [D.dow(D.today())], prio: false };
  openSheet({
    title: rule ? 'Wiederholung' : 'Neue Wiederholung', rightLabel: 'Speichern', full: false, grab: true,
    render(body) {
      const draw = () => {
        body.innerHTML = `<input class="field" id="rs-title" placeholder="Aufgabe" value="${esc(dr.title)}" data-inp="rs-title">
          <div class="slabel">Wochentage</div>${wdPickHtml(dr.days, 'rs-day', true)}
          <div class="group" style="margin-top:16px"><div class="srow">${icon('flag')}<div class="lbl">Priorität</div>${toggleHtml('rs-prio', dr.prio)}</div></div>
          ${rule ? `<div style="height:16px"></div><button class="bigbtn danger" data-act="rs-del">${icon('trash')}Wiederholung beenden</button>` : ''}`;
      };
      CHG['rs-title'] = el => { dr.title = el.value; };
      CHG['rs-prio'] = el => { dr.prio = el.checked; };
      ACT['rs-day'] = el => { const d = +el.dataset.d; dr.days = dr.days.includes(d) ? dr.days.filter(x => x !== d) : dr.days.concat(d).sort(); draw(); };
      ACT['rs-del'] = () => { closeTopLayer(); stopRule(rule.id); };
      draw();
    },
    onSave() {
      if (!dr.title.trim()) { toast('Bitte gib einen Titel ein'); return false; }
      if (!dr.days.length) { toast('Wähle mindestens einen Tag'); return false; }
      const td = D.today();
      if (rule) {
        Object.assign(rule, { title: cap(dr.title.trim()), days: dr.days, prio: dr.prio });
        S.todos.forEach(t => { if (t.ruleId === rule.id && t.date >= td && !t.done) { t.title = rule.title; t.prio = rule.prio; } });
        S.todos = S.todos.filter(t => !(t.ruleId === rule.id && t.date > td && !t.done && !dr.days.includes(D.dow(t.date))));
      } else S.rules.push({ id: uid(), title: cap(dr.title.trim()), note: '', prio: dr.prio, days: dr.days, start: td, skips: [], active: true, createdAt: Date.now() });
      save(); ensureRecurring(); App.refresh(); refreshLayers();
    },
  });
}

/* ---------- Erinnerungen (über Kalender) ---------- */
function pageReminders() {
  S.settings.remWeekly = S.settings.remWeekly || { time: '07:00', day: 0 };
  S.settings.remEvening = S.settings.remEvening || { time: '20:00', days: [0, 1, 2, 3, 4, 5, 6] };
  openPage({
    title: 'Erinnerungen',
    render(body) {
      const w = S.settings.remWeekly, e = S.settings.remEvening;
      body.innerHTML = `
        <p class="helper strong" style="margin:8px 4px 4px;line-height:1.5">Wochenkompass läuft komplett offline und ohne Server – deshalb kann die Web-App selbst keine Push-Mitteilungen schicken. Stattdessen legst du hier wiederkehrende Kalendertermine mit Alarm an. Dein iPhone erinnert dich dann zuverlässig.</p>
        <div class="slabel">Wöchentliche Planung</div>
        <div class="group">
          <div class="srow">${icon('calendar')}<div class="lbl">Tag</div><select data-chg="rem-wday" style="background:transparent;border:0;color:var(--text);font-size:15px">${WD_LONG.map((d, i) => `<option value="${i}" ${w.day === i ? 'selected' : ''}>${d}</option>`).join('')}</select></div>
          <div class="srow">${icon('clock')}<div class="lbl">Uhrzeit</div><input type="time" value="${w.time}" data-chg="rem-wtime"></div>
          <button class="srow" data-act="rem-weekly">${icon('download')}<div class="lbl">In Kalender übernehmen</div>${icon('chevR', 'chev')}</button>
        </div>
        <div class="slabel">Abendlicher Rückblick</div>
        <div class="group">
          <div class="srow" style="flex-wrap:wrap">${icon('repeat')}<div class="lbl">Tage</div>${wdPickHtml(e.days, 'rem-eday')}</div>
          <div class="srow">${icon('clock')}<div class="lbl">Uhrzeit</div><input type="time" value="${e.time}" data-chg="rem-etime"></div>
          <button class="srow" data-act="rem-evening">${icon('download')}<div class="lbl">In Kalender übernehmen</div>${icon('chevR', 'chev')}</button>
        </div>
        <p class="helper">Erinnerungen für einzelne Habits legst du im Habit-Editor an. Tipp: Falls die .ics-Datei in der Home-Bildschirm-App nicht direkt aufgeht, öffne Wochenkompass einmal in Safari und tippe dort auf „In Kalender übernehmen“.</p>`;
    },
  });
}
CHG['rem-wday'] = el => { S.settings.remWeekly.day = +el.value; save(); };
CHG['rem-wtime'] = el => { S.settings.remWeekly.time = el.value; save(); };
CHG['rem-etime'] = el => { S.settings.remEvening.time = el.value; save(); };
ACT['rem-eday'] = el => { const r = S.settings.remEvening; const d = +el.dataset.d; r.days = r.days.includes(d) ? r.days.filter(x => x !== d) : r.days.concat(d).sort(); save(); refreshLayers(); };
ACT['rem-weekly'] = () => { const w = S.settings.remWeekly; downloadIcs('Wochenkompass-Wochenplanung.ics', buildIcs([{ time: w.time, days: [w.day], title: 'Woche planen – Wochenkompass', desc: 'Nimm dir 5 Minuten und plane deine Woche in Wochenkompass.' }])); };
ACT['rem-evening'] = () => { const e = S.settings.remEvening; if (!e.days.length) { toast('Wähle mindestens einen Tag'); return; } downloadIcs('Wochenkompass-Rueckblick.ics', buildIcs([{ time: e.time, days: e.days, title: 'Tagesrückblick – Wochenkompass', desc: 'Hake deine Todos und Habits für heute ab.' }])); };

/* ---------- Archivierte Habits ---------- */
function pageArchived() {
  openPage({
    title: 'Archivierte Habits',
    render(body) {
      const list = S.habits.filter(h => h.archived);
      body.innerHTML = list.length
        ? `<div class="group" style="margin-top:8px">${list.map(h => `<div class="srow"><span class="hicon" style="width:36px;height:36px;border-radius:11px;background:${alpha(h.color, .16)};color:${h.color}">${icon(h.icon)}</span><div class="lbl">${esc(h.title)}<small>Rekord ${streakInfo(h).best} ${tagWord(streakInfo(h).best)}</small></div><button class="pillbtn plain" data-act="arch-restore" data-id="${h.id}" style="height:34px;font-size:14px">Zurückholen</button><button data-act="arch-del" data-id="${h.id}" style="color:var(--danger);padding:6px">${icon('trash')}</button></div>`).join('')}</div>`
        : `<div class="empty" style="min-height:60vh">${icon('archive')}<div>Keine archivierten Habits</div></div>`;
    },
  });
}
ACT['arch-restore'] = el => { const h = findHabit(el.dataset.id); h.archived = false; save(); App.refresh(); refreshLayers(); toast('Habit zurückgeholt'); };
ACT['arch-del'] = el => deleteHabit(findHabit(el.dataset.id));

/* ---------- Über ---------- */
function pageAbout() {
  openPage({
    title: 'Über Wochenkompass',
    render(body) {
      const st = achievementStats();
      body.innerHTML = `<div style="text-align:center;padding:30px 10px 10px"><img src="icons/icon-192.png" style="width:96px;height:96px;border-radius:24px;box-shadow:0 10px 30px rgba(0,0,0,.3)"><h2 style="font-size:28px;margin:18px 0 4px">Wochenkompass</h2><div class="muted">Version ${APP_VERSION}</div></div>
        <div class="group" style="margin-top:16px"><div class="srow">${icon('monitor')}<div class="lbl">Tastatur-Diagnose<small>Zeigt oben live die Messwerte – hilft beim Einstellen der Eingabeleiste</small></div>${toggleHtml('set-kbdiag', !!S.settings.kbDiag)}</div></div>
        <p class="helper strong" style="line-height:1.55;margin-top:20px">Wochenkompass verbindet einen ruhigen Wochenplaner für Todos mit einem Habit-Tracker für Serien. Plane deine Woche, hake Gewohnheiten ab und schau zu, wie die Heatmap wächst.</p>
        <div class="slabel">Deine Zahlen</div>
        <div class="statlist">
          <div class="statrow">${icon('checkCircle')}Todos erledigt<b>${st.done}</b></div>
          <div class="statrow">${icon('flame')}Habit-Check-ins<b>${st.checkins}</b></div>
          <div class="statrow">${icon('focus')}Fokus-Minuten<b>${st.focusMin}</b></div>
          <div class="statrow">${icon('monitor')}Anzeige<b style="font-size:12px;font-weight:500">${innerHeight}/${(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;top:0;height:100vh;width:0'; document.body.appendChild(d); const h = d.offsetHeight; d.remove(); return h; })()}/${screen.height} · ${$('#app').offsetHeight} pt${isStandalone() ? ' · Home-App' : ' · Browser'} · Tastatur ${KB.guess || '–'} · vv ${window.visualViewport ? Math.round(visualViewport.height) + '+' + Math.round(visualViewport.offsetTop) : '–'}/${Math.round(KB.vmax)}</b></div>
          <div class="statrow">${icon('database')}Speicher belegt<b>${(() => { try { return Math.round((localStorage.getItem(STORE_KEY) || '').length / 1024); } catch (e) { return 0; } })()} KB</b></div>
        </div>
        <p class="helper" style="text-align:center;margin-top:28px">Gebaut für Kerem · läuft offline · keine Tracker, keine Konten</p>`;
    },
  });
}

/* ---------- Backup ---------- */
ACT['set-export'] = () => {
  saveNow();
  const data = JSON.stringify(Object.assign({ app: 'Wochenkompass', exportedAt: new Date().toISOString(), version: APP_VERSION }, S), null, 1);
  shareOrDownload('Wochenkompass-Backup-' + D.today() + '.json', data, 'application/json');
};
ACT['set-import'] = () => {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = () => {
    const f = inp.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const d = JSON.parse(rd.result);
        if (!d || !Array.isArray(d.todos) || !Array.isArray(d.habits)) throw new Error('Format');
        confirmSheet({
          title: 'Backup importieren?', okLabel: 'Importieren', danger: false,
          text: `${plural(d.todos.length, 'Todo', 'Todos')} und ${plural(d.habits.length, 'Habit', 'Habits')} werden geladen. Deine aktuellen Daten werden ersetzt.`,
          onOk: () => {
            const base = defaults(); delete d.app; delete d.exportedAt; delete d.version;
            S = Object.assign(base, d, { settings: Object.assign(base.settings, d.settings || {}) });
            saveNow(); W.key = ''; App.applyTheme(); App.render(); refreshLayers(); toast('Backup importiert');
          },
        });
      } catch (e) { toast('Die Datei ist kein gültiges Wochenkompass-Backup'); }
    };
    rd.readAsText(f);
  };
  inp.click();
};
ACT['set-reset'] = () => confirmSheet({
  title: 'Alle Daten löschen?', text: 'Alle Todos, Habits, Check-ins und Einstellungen werden von diesem Gerät gelöscht. Das lässt sich nicht rückgängig machen.', okLabel: 'Endgültig löschen',
  onOk: () => { localStorage.removeItem(STORE_KEY); S = defaults(); S.seenVersion = APP_VERSION; saveNow(); location.reload(); },
});

/* ---------- Changelog ---------- */
function openChangelog() {
  openSheet({
    title: 'Neuigkeiten', titleLeft: true, leftLabel: null, grab: true, rightLabel: 'Fertig', onSave: () => { },
    render(body) {
      body.innerHTML = `<div class="cl">${CHANGELOG.map(c => `<h3>${c.v}</h3>${c.items.map(([i, t]) => `<div class="it">${icon(i)}<span>${esc(t)}</span></div>`).join('')}<hr>`).join('')}</div>`;
    },
  });
}
