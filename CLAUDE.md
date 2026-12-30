# DoughBoi (früher SourBoi): Regeln für die Arbeit in diesem Repo

Hintergrund, Code-Landkarte und offene Punkte stehen in `HANDOVER.md`. Vor größeren Änderungen lesen.

## Projekt
- PWA ohne Build-Schritt: `index.html` (CSS, HTML, JS in einer IIFE), `sw.js`, `manifest.webmanifest`, Icons. Läuft auf GitHub Pages.
- Daten in `localStorage` unter `sourboi_v3` (alter Name, nicht umbenennen). Bei Änderungen am State-Format eine Migration schreiben, keine Nutzerdaten verlieren.
- Bei jeder Änderung, die ausgeliefert wird, `VERSION` in `sw.js` und in `index.html` gleich hochzählen. Die App startet aus dem Zwischenspeicher, ohne neue Nummer kommt kein Update an.

## Nutzer
- Leonart, arbeitet am iPhone (Safari, Home-Bildschirm). Testbreite 360 px.
- App-Texte und Antworten auf Deutsch. Direkt, keine Floskeln, keine Gedankenstriche, keine Ausrufezeichen, keine Ankündigungsphrasen.
- Lieber wenige kurze Rückfragen als ein langer Output, der nicht passt. Fehlender Kontext wird erfragt, nicht angenommen.

## Ehrlichkeit bei Rechenwerten
- Alle Backwerte (Hydration, Salz, Anstellgut, Gare, Backzeit, Saaten, Walnuss, Backverlust) sind Schätzwerte, nicht gegen eine Quelle geprüft. Das muss in der App und in jeder Antwort so benannt bleiben.
- Keine Quellen, Studien oder Zitate erfinden. Unsicherheit klar sagen ("Ich bin nicht sicher, aber...").

## Testen
- `python3 -m http.server 8765` im Repo-Ordner, dann `node tests/smoke.js` (Playwright, Chromium, 360 px).
- `node tests/start.js` (Start ohne Netz, Updates) und `node tests/umzug.js`, eigener Server.
- `smoke.js` prüft JS-Fehler, Überlauf nach rechts und die Summenprobe (Zutaten ergeben Teiggewicht) für alle Vorlagen und Gewichte.
