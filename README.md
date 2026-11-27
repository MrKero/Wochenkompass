# Wochenkompass

**Wochenplaner, Habit-Tracker und Projekte in einer App – komplett offline, ohne Konto, ohne Cloud.**

Wochenkompass ist eine Web-App für das iPhone (läuft aber in jedem modernen Browser). Du planst deine Woche Tag für Tag, baust Gewohnheiten mit Serien auf und zerlegst große Vorhaben in Projekte mit Überschriften, Aufgaben und Checklisten. Alles bleibt auf deinem Gerät.

<p align="center">
  <img src="docs/screenshot-woche.png" width="200" alt="Wochenansicht">
  <img src="docs/screenshot-habits.png" width="200" alt="Habits">
  <img src="docs/screenshot-projekte.png" width="200" alt="Projektübersicht">
  <img src="docs/screenshot-aufgabe.png" width="200" alt="Aufgeklappte Aufgabe">
</p>

## Funktionen

### Woche
- Ein Reiter pro Wochentag – mit dem Finger über die Reiterleiste wischen wechselt den Tag
- Todos anlegen, abhaken, verschieben, wiederholen (beliebige Wochentage), Priorität, Notizen mit Links
- Projekte verlinken: `>>` tippen und ein Projekt auswählen – der Link ist gelb und öffnet das Projekt
- Websites verlinken wie in Notizen: Wort markieren, „Als Link“ – das Wort wird gelb unterstrichen und öffnet die Seite in Safari
- Untere Leiste einklappbar zum Glas-Kreis, Reiter wechseln per Wisch
- Deadlines erscheinen am Fälligkeitstag (überfällige zusätzlich heute)
- Backlog, Aktivität (Heatmap) und Archiv zum Herunterziehen
- Fokus-Timer mit Statistik

### Habits
- Aufbauen oder Aufhören, als Check, Zähler oder freier Wert
- Flexibles Ziel: x Tage pro Woche
- Serie, Rekord, Kalender, Verlauf, beste Tageszeit, Ziele mit Belohnung
- Wachstums-Abzeichen von *Samenkorn* (3 Tage) bis *Jahresring* (365 Tage)
- Über 130 Symbole in Kategorien

### Projekte
- Fortschrittsring, Notizen, Überschriften, Aufgaben und Stichpunkte
- Aufgaben klappen auf: Notiz, Checkliste, Wann (erscheint dann in der Woche), Deadline, Tags
- Plus-Knopf: tippen = neue Aufgabe · halten und ziehen = an beliebiger Stelle einfügen (ganz links = Überschrift, ganz rechts = Stichpunkt, zurück aufs × = abbrechen)
- Alles per langem Drücken sortierbar – Überschriften nehmen ihre Aufgaben mit
- Bereiche, Rückblick (Erledigtes) und Schnellsuche

### Allgemein
- Hell/Dunkel, mehrere Farbpaletten (auch eigene), drei Schriftarten
- Haptisches Feedback (iOS 18+), flüssige Animationen
- Backup als Datei exportieren und importieren
- Erinnerungen über Kalendertermine (.ics), da die App ohne Server auskommt

## Installation

1. Die Dateien in ein eigenes Repository hochladen.
2. Unter **Settings → Pages** als Quelle den Branch `main` und den Ordner `/ (root)` wählen.
3. Die angezeigte Adresse in **Safari** auf dem iPhone öffnen.
4. **Teilen → Zum Home-Bildschirm** – fertig. Danach funktioniert Wochenkompass auch offline.

Lokal ausprobieren:

```bash
python3 -m http.server 8000
# dann http://localhost:8000 öffnen
```

## Daten & Datenschutz

Alle Daten liegen im `localStorage` deines Browsers. Es gibt keine Konten, keine Tracker und keine Server-Verbindung. Wechselst du das Gerät oder löschst Safari-Daten, sind die Daten weg – mach daher ab und zu ein Backup unter **Einstellungen → Backup exportieren**.

## Aufbau

```
index.html            Grundgerüst
styles.css            Design (Hell/Dunkel, Paletten, Animationen)
manifest.webmanifest  App-Infos für den Home-Bildschirm
sw.js                 Service Worker (Offline-Nutzung)
icons/                App-Icons
js/core.js            Datum, Speicher, Symbole, Bausteine (Sheets, Menüs, Animationen)
js/sortable.js        Ziehen & Sortieren, Plus-Knopf
js/links.js           Projekt-Links mit >>
js/rte.js             Textfelder mit Wort-Links
js/week.js            Woche, Backlog, Aktivität, Archiv, Fokus
js/habits.js          Habits, Serien, Statistik, Abzeichen
js/projects.js        Projekte, Überschriften, Checklisten, Rückblick, Suche
js/settings.js        Einstellungen, Design, Backup, Neuigkeiten
js/app.js             Navigation und Start
```

Reines HTML, CSS und JavaScript – keine Abhängigkeiten, kein Build-Schritt.

## Rechte

© 2026 Kerem – alle Rechte vorbehalten. Du kannst dir den Code hier ansehen und die App über GitHub Pages benutzen; eine Weiterverwendung des Codes ist ohne Erlaubnis nicht gestattet.

Die Symbole sind teilweise an [Lucide](https://lucide.dev) angelehnt (ISC-Lizenz). Details in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

---

Mit ♥ gemacht von Kerem.
