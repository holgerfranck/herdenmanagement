# Herdenmanagement

Schlanke Offline-Web-App (PWA) für Schaf- und Ziegenhaltung. Läuft komplett im Browser, ohne Server; Daten liegen lokal (localStorage) und werden per JSON-Datei gesichert.

## Funktionen (MVP)
- Bestand: Tiere erfassen (Ohrmarke, Abstammung, Zugang/Abgang), Suche, CSV-Export
- Herden
- Lammungen: legt lebende Lämmer automatisch als Tiere mit Mutter/Vater an
- Bestandsbuch Arzneimittel mit Wartezeit-Berechnung
- Bestandsregister je Jahr (Druck/PDF), orientiert an § 37 ViehVerkV
- Statistik: Ablammergebnis, TSK-Altersklassen zum Stichtag
- Betriebsdaten, Datensicherung/Einspielen

## Starten
`python3 -m http.server` im Ordner, dann http://localhost:8000 öffnen. Für die Nutzung auf Handy/Tablet auf einen beliebigen statischen Webspace (z. B. GitHub Pages) legen und „Zum Startbildschirm hinzufügen“.

## Test
`node test.js`

## Lizenz
„Herdenmanagement“ von Holger Franck. Code lizenziert unter GPL-3.0-or-later (https://www.gnu.org/licenses/gpl-3.0.html), Dokumentation und Texte unter CC BY-SA 4.0 International (https://creativecommons.org/licenses/by-sa/4.0/deed.de).
