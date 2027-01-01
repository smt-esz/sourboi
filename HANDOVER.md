# DoughBoi (früher SourBoi): Übergabe für die Arbeit im GitHub-Repo

Stand: 11.12.2026. Diese Datei gehört ins Repo (Wurzel). Sie erklärt, was DoughBoi (früher SourBoi) ist, was schon gebaut wurde, wie der Code funktioniert, was Leonart nicht gefällt und was als Nächstes passieren soll. Zum Weiterarbeiten: Repo mit Claude Code verbinden, diese Datei lesen lassen, dann den Abschnitt "Auftrag" abarbeiten.

## 1. Was DoughBoi ist

Eine Sauerteig-App als Pendant zu DoughBoi (Leonarts Pizzateig-App). Gleiche Optik und gleiche Logik, aber für Sauerteig: Starter ansetzen und füttern, Probleme lösen, Brot planen.

Technik: eine einzige `index.html` (Vanilla JS, HTML, CSS in einer IIFE), dazu `sw.js`, `manifest.webmanifest` und drei Icons (`icon-180.png`, `icon-192.png`, `icon-512.png`). Läuft als PWA auf GitHub Pages, wird auf dem iPhone auf den Home-Bildschirm gelegt. Kein Build-Schritt, keine Abhängigkeiten außer Google Fonts (Permanent Marker, Space Grotesk).

Daten liegen in `localStorage` unter `sourboi_v3` (alter Key `sourboi_v2` wird einmalig migriert). Es gibt kein Backend.

## 2. Nutzer und Randbedingungen (Leonart)

- Sprache der App und aller Antworten: Deutsch, direkt, ohne Floskeln, ohne Gedankenstriche, keine Ausrufezeichen, keine Ankündigungsphrasen. Bei Unsicherheit klar sagen ("Ich bin nicht sicher, aber..."). Nichts erfinden, keine Quellen erfinden.
- Er arbeitet am Handy (iPhone, Safari, Home-Bildschirm-App). Breite zum Testen: 360 px.
- Arbeitszeitfenster (Standard): 06:00 bis 07:00 morgens und 16:00 bis 21:00 abends. Wunsch für die Fertig-Zeit des Brotes: 17:00 bis 19:00.
- Mehle, die er hat: Weizen 550, Weizen Vollkorn, Roggen Vollkorn. Weizen 00 nur für Pizza (soll im Brot nicht vorkommen). Roggenmehl 1150 hat er nicht (in der App abschaltbar, Standard aus).
- Füttern mit Rest: Er schöpft ab, lässt einen Rest im Glas und füllt auf. Weizen: 50 g Mehl + 50 g Wasser + Rest. Roggen: 40 g Mehl + 50 g Wasser + Rest ("80 zu 100"), also ca. 125 % Hydration. Wie viel Rest im Glas bleibt und wie lange der Starter bis zum Höhepunkt braucht, weiß er nicht. Die App nimmt 20 g Rest, Weizen 8 Std., Roggen 6 Std. als Schätzwerte und lässt ihn die Reifezeit per Knopf "Jetzt backbereit" messen.
- Wunschbrot: richtig luftiges, weiches Sauerteigbrot mit offener Krume. Außerdem Vollkorn-Saatenbrot, Walnussbrot (15 bis 20 % Walnuss), helleres und dunkleres Mischbrot, Roggenbrot.
- Verwandte App: DoughBoi (Pizzateig-Rechner). Dort funktionierten Optimal-Knopf und Arbeitsfenster aus seiner Sicht besser. Seine Vorliebe: Zielzeit wählen und die flexiblen Phasen (vor allem die Kühlschrankzeit) passen sich an, bis die Handgriffe in seine Fenster fallen. Timer laufen über Endzeitpunkte (Uhrzeit), nicht über Zähler.
- Deployment: Dateien direkt ins GitHub-Repo, GitHub Pages. Der Download von `sw.js` aus dem Chat hat bei ihm einmal nicht funktioniert, deshalb ist ein Arbeiten direkt im Repo der richtige Weg.

## 3. Design (aus dem ursprünglichen Konzept)

- Positionierung: reiferer großer Bruder von DoughBoi. Urban Fermentation, Artisan Bakery, Streetart.
- Farben: Flour White `#FAF6EE`, Sour Amber `#D97706`, Crust Brown `#3B1E08`, Bubble Mint `#14B8A6`, Charcoal `#18181B`. Warnrot `#B91C1C`.
- Schrift: Logo 'Permanent Marker', UI 'Space Grotesk' 700.
- Form: Neo-Brutalismus, 3 bis 4 px Ränder, harte Schlagschatten, Sticker-Badges.
- Icon (seit v22): schlafender Teig auf rotem Grund und Holztisch, nach einer Vorlage von Leonart. Der Teig allein liegt als `dough.png` in der Kopfzeile. Icons: `icon-512.png`, `icon-192.png`, `icon-180.png` im Repo (mit ca. 14 % Rand für iOS).
- Leonart will das Design und den Funktionsumfang jetzt neu denken (siehe "Auftrag"). Die Farben und das Icon sind vermutlich Ausgangspunkt, das Layout nicht.

## 4. Aktueller Funktionsstand (Version v6)

Vier Tabs: Starter, Füttern, Problem?, Rezepte (Brot, Verwerfen, Pizza-Brücke).

**Starter**
- Mehrere Starter mit eigenem Namen und Typ (Weizen, Roggen, Dinkel, Sonstiges mit eigenem Label).
- Hinzufügen: von null (mehrtägiger Ansetzen-Ablauf Tag 1 bis ca. 14 mit Checkliste), "schon aktiv" (überspringt Ansetzen), "umgezüchtet aus bestehendem Starter" (kürzere Eingewöhnung, ca. 3 bis 4 Tage).
- Schimmel-Sicherheitshinweis: erkennen und wegwerfen statt retten.

**Füttern**
- Pro Starter: Lagerung (Raumtemperatur oder Kühlschrank), Raumtemperatur, Rest im Glas (g), Mehl frisch (g), Wasser frisch (g), "Backbereit nach" (Std. bei 22 °C), Knopf "Jetzt gefüttert", Knopf "Jetzt backbereit, Zeit merken" (speichert die gemessene Reifezeit, auf 22 °C umgerechnet).
- Live-Status seit der letzten Fütterung (frisch, aktiv, Peak, überreif). Schwellen relativ zur Reifezeit: 0,25 / 0,7 / 1,3 mal Reifezeit.
- Im Kühlschrank: Fütterung alle 5 bis 7 Tage, Rückzähler.
- Feed-Historie (letzte 5).

**Problem?** eingebettete Troubleshooting-Akkordeons plus Schimmelkarte.

**Rezepte > Brot** (Konfigurator)
- Vorlagen: Weizenbrot, Luftiges Weißbrot, Helles Mischbrot, Dunkles Mischbrot, Roggenbrot, Vollkornbrot, Vollkorn-Saatenbrot, Walnussbrot. Eigene Vorlagen speichern und löschen (`state.presets`).
- Eingaben: Gewicht (fertig gebacken, 500/750/1000 g oder frei), Roggenanteil (Regler), Vollkornanteil (Regler), Charakter (luftig und weich / ausgewogen / kräftig und dicht), Meine Mehle (Schalter), Sauerteig-Auswahl, Saaten (Leinsamen, Sonnenblumenkerne, Kürbiskerne, Sesam), Walnüsse. Feintuning: Backform (Auto/Topf/Kasten), Hydration anpassen (±10 Punkte), Walnussanteil, Backverlust.
- Rezeptkarte mit Mengen (Gramm), Teiggewicht, Mehl und Wasser gesamt, Salz, TA-Wert.
- Zeitplan: Modus "Fertig um" (rückwärts) oder "Gefüttert um" (vorwärts), Knopf "Zeitplan berechnen", Knopf "Phasen an meine Fenster anpassen", Knopf "Nächsten optimalen Termin finden", Hinweisbox, Schrittliste mit Uhrzeit und Wochentag (auf 5 Minuten gerundet), Faltentimer (30 Min, Endzeitpunkt gespeichert, optional iOS-Shortcut `SourBoi Timer`), Zeitplan kopieren.
- Arbeitszeitfenster: Liste mit beliebig vielen Fenstern plus Fertig-Wunschfenster.

**Rezepte > Verwerfen:** Pfannkuchen und Cracker aus Discard. **Pizza-Brücke:** Sauerteig-Menge für DoughBoi-Pizza.

## 5. Code-Landkarte (`index.html`)

Grobe Reihenfolge in der Datei: CSS, HTML aller Tabs, ein `<script>` mit einer IIFE.

State (`localStorage`):
```
state = {
  starters[], activeStarterId,
  workWindows[{start,end}], finishWin{start,end},
  foldCount, foldTimerEnd, scheduleMode ('rueckwaerts'|'vorwaerts'),
  presets[], flours{wv,rv,rh},
  bread{ weight, rye, whole, starterId, seeds, seedKinds[], nuts, nutPct,
         form('auto'|'topf'|'kasten'), feel('luftig'|'normal'|'kraeftig'),
         hydAdj, loss, presetId }
}
starter = { id, name, type, typeLabel, origin, parentId, parentName, ansetzenLog,
            starterActive, lastFeed, feedHistory[], storageMode, roomTemp,
            restG, feedFlour, feedWater, peakH, (feedRatio, starterAmount: veraltet, ungenutzt) }
```
Wichtige Funktionen:
- `deriveBread(b)`: leitet aus Roggenanteil, Vollkornanteil, Charakter und Mehlvorrat alle Parameter ab (Hydration, Salz, Anstellgut-Anteil, Falten, Stockgare, Stückgare, Backform, Backzeit).
- `computeRecipe()`: Bäckerprozente bezogen auf Gesamtmehl F (inklusive Mehl im Anstellgut). Teig = Backgewicht / (1 minus Backverlust). `F = Teig / (1 + Hydration + Salz + Saaten + Quellwasser + Nüsse)`. Anstellgut S = Anteil mal F, Hydration des Starters = Wasser/Mehl der Fütterung (Weizen 100 %, Roggen 125 %). Mehl und Wasser des Anstellguts werden von den Rezeptmengen abgezogen (Mehl vom passenden Getreide).
- `feedAmounts(starter, need)`: skaliert die Fütterung hoch, wenn das Rezept mehr Anstellgut braucht als eine Standardfütterung hergibt (frische Menge muss mindestens so groß sein wie die entnommene).
- `durationSpec`, `planOffsets`, `buildPlan`: flexible Phasen (Wartezeit auf den Starter, Stockgare, Stückgare) als [min, Standard, max], Temperaturfaktor `22 / Raumtemperatur`, Schlüsselzeitpunkte in Stunden ab dem Füttern, Schrittliste mit Beschreibungen.
- `criticalMoments`, `missesFor`: Handgriffe, die in ein Fenster fallen müssen (Füttern, Mischen, jedes Falten, Formen, Ofen anheizen, Einschieben, Herausnehmen).
- `adaptPhases` (Zeit vorgegeben, Phasen verschieben), `searchStart` (frühester Start in 3 Stufen: alles in Fenstern plus Fertig im Wunschfenster, dann alles in Fenstern, dann Backende darf draußen sein), `bestCompromise` (wenigste Verstöße, wenn nichts passt).
- UI: `renderStarterList`, `renderDetail`, `renderFuettern`, `tickClock`, `renderBreadConfig`, `renderRecipe`, `renderPlan`, `renderFold`.

Service Worker: Cache-Name `sourboi-cache-v8`, Netzwerk zuerst, Cache nur als Offline-Fallback. Früher war der Worker cache-first, dadurch kamen Updates nicht an. Das ist behoben. Bei größeren Änderungen den Cache-Namen trotzdem hochzählen.

## 6. Rechenwerte (ab v9: Grundteige aus Quellen)

Bis v8 kamen alle Werte aus einer Formel (Roggen- und Vollkornanteil). Seit v9 gibt es vier feste Grundteige (`BASES` in `index.html`), jeder nach einem gelesenen Rezept:

| Teig | Quelle | Wasser* | Salz | Abweichung |
|---|---|---|---|---|
| Weißer Teig (85 % W550, 15 % Weizenvollkorn) | Jo Semola, Tartine-Sauerteigbrot | 70 % | 1,9 % | Dinkelvollkorn durch Weizenvollkorn ersetzt |
| Heller Mischteig (80 % W550, 20 % Roggenvollkorn) | Plötzblog, Rustikales Weizenmischbrot | 74 % | 2,2 % | Sauerteig 1:1:1 statt 0,5 % Anstellgut bei 28 °C |
| Vollkornteig (60 % Roggenvollkorn, 40 % Weizenvollkorn) | Plötzblog, Roggenvollkornmischbrot 60/40 | 90 % | 2 % | Weizenschrot-Brühstück durch Weizenvollkornmehl ersetzt, Wasser von ca. 98 auf 90 % gesenkt (Schätzung, ungetestet) |
| Roggenteig (100 % Roggenvollkorn, Goldsaft) | Jo Semola, Roggenvollkorn-Sauerteigbrot | 79 % | 2,3 % | keine |

*Wasser zu Gesamtmehl, Sauerteig und Anstellgut mitgerechnet. Weizenteige halten 4 Punkte als Restwasser zurück ("nach Gefühl").

Geschätzt bleiben: Umrechnung auf andere Gewichte, Backzeit (Quelle mal (Gewicht/Referenz)^0,4), Zeiten bei anderer Raumtemperatur (22/Raumtemperatur), Walnüsse 15 % vom Mehl, Saaten 12 % mit Quellstück, Backverlust 12 %, Handarbeitsminuten.

Rückmeldung nach dem Backen: Mehl nachgegeben, Wasser extra, Restwasser genommen. Daraus wird die tatsächliche Hydration gerechnet und als Korrektur pro Grundteig gespeichert (`state.corr`, Punkte, ±10). Verlauf in `state.bakeLog`.

## 7. Getestet und wie

Headless mit Playwright (Chromium, 360 px, lokal per `python3 -m http.server`): Summenprobe (Zutaten ergeben Teiggewicht, alle Vorlagen mal Gewichte mal Starter, 0 Abweichungen), Überlauf nach rechts, Vorlagen speichern und laden, Mehlschalter, Optimal-Knopf, Fenster hinzufügen und löschen, Peak-Knopf. Skripte lagen im alten Container unter `/tmp` und sind weg. Beim Weiterarbeiten neu anlegen und ins Repo (z. B. `tests/`) legen.

Nachtrag 11.12.2026: `tests/smoke.js` neu angelegt (JS-Fehler, Überlauf in allen Tabs, Summenprobe für alle Vorlagen mal 500/750/1000 g, ohne Starter). Vorlagen speichern, Mehlschalter, Optimal-Knopf, Fenster und Peak-Knopf sind noch nicht wieder abgedeckt.

## 8. Was Leonart nicht gefällt (Rückmeldung vom 11.12.2026)

Sinngemäß: Er benutzt die App jetzt und sie gefällt ihm noch gar nicht. Es muss viel umgebaut werden.

1. **Layout gefällt nicht.**
2. **Zu viel Scrollen.** Besonders im Brot-Tab: Vorlagen, Konfigurator, Rezeptkarte, Fenster und Zeitplan liegen untereinander auf einer Seite (ca. 4700 px Höhe bei 360 px Breite).
3. **Schwer zu bedienen**, viele Dinge sind "murksig".
4. **Infos und Details fehlen.** Beispiel: Er will das Rezept mit der Dauer jedes Schrittes sehen, unabhängig von eingegebenen Terminen. Derzeit zeigt die App nur Uhrzeiten, er muss selbst zurückrechnen, wie lange was dauert.
5. Er will die App mehr nutzen und sie "richtig gut benutzerfreundlich" haben. Danach sollen Design und Zielgenauigkeit (was die App können soll und wie sie aussieht) neu gedacht werden.
6. Er kommt mit dem Arbeiten im Chat nicht gut klar, der Arbeitsstand wird nicht gespeichert. Deshalb jetzt Repo.

## 9. Auftrag für die Arbeit im Repo

Reihenfolge, die ich vorschlage. Vor dem Umbau Leonart kurz die Punkte unter "Rückfragen" stellen, er mag lieber wenige kurze Fragen als einen langen Output, der nicht passt.

**Schritt 0: Repo einrichten**
- Die aktuellen Dateien (v6) ins Repo legen, committen. `HANDOVER.md` dazu. Falls sich im Repo noch eine ältere `index.html` befindet, ist die v6 aus dem Chat maßgeblich.
- Eine `CLAUDE.md` mit den Regeln aus Abschnitt 2 und der Warnung zu den Schätzwerten anlegen.
- Tests als Skript ins Repo (siehe Abschnitt 7).

**Schritt 1: Rezept zuerst, ohne Termine**
- Eigene Ansicht "Ablauf" mit allen Schritten und Dauern: Füttern, Wartezeit bis Höhepunkt, Autolyse, Mischen, Falten (jeweils 30 Min Abstand), Stockgare, Formen, Stückgare (mit Ort und Dauer), Ofen vorheizen, Backen, Auskühlen. Pro Schritt: Dauer, Gesamtzeit ab Start, Kurzbeschreibung. Das ist die Grundlage. Termine (rückwärts, vorwärts, Optimal) setzen darauf auf und sind optional.
- Ergebnis auch als kompakte Übersicht ("Gesamtdauer: x Std. y Min, davon Handarbeit z Min").

**Schritt 2: Navigation und Layout neu**
- Das Scrollen im Brot-Tab beseitigen. Idee: Unter-Ansichten oder ein Ablauf in Schritten (Brot wählen, Rezept, Ablauf, Termin) statt einer langen Seite. Konfigurator einklappbar mit einer Zusammenfassung in einer Zeile. Fenster und Fertig-Wunsch in Einstellungen verschieben, nicht mitten in den Brot-Ablauf.
- Eine Hauptaktion pro Ansicht. Große Tippflächen, möglichst wenig Tippen.
- Die Starter-Pflege (Füttern) braucht einen schnellen Weg: Startseite mit Status des aktiven Starters und einem Knopf "Jetzt gefüttert".

**Schritt 3: Zeitplan-Logik klarer**
- Vorschlag Leonart (aus DoughBoi): Zielzeit wählen, App passt die flexiblen Phasen an. Das ist als `adaptPhases` da, ist aber für ihn noch nicht verständlich genug. Im Ergebnis soll klar stehen, welche Phase wie lang gewählt wurde und warum ein Handgriff außerhalb eines Fensters liegt.
- Optimal-Knopf: Ergebnis erklärbarer machen, Standardwerte der Fenster prüfen lassen.

**Schritt 4: Design und Funktionsumfang neu denken**
- Gemeinsam mit Leonart entscheiden, was die App wirklich können soll (Kernfunktionen, was raus kann), dann Design neu (neo-brutalistische Linie beibehalten oder verändern).

**Schritt 5: Danach** Reifezeit des Starters aus echten Messungen (Historie der "backbereit"-Zeiten, Mittelwert statt Überschreiben), Ergebnis eines Bäckens speichern ("lief gut", Backverlust, Notizen) und daraus eine Vorlage machen.

### Rückfragen an Leonart (kurz stellen)
- Welche Ansicht nutzt er am häufigsten, und was will er in den ersten 10 Sekunden nach dem Öffnen sehen oder tun?
- Soll der Ablauf eher ein Schritt-für-Schritt-Modus beim Backen sein (aktueller Schritt groß, nächster klein) oder eine Gesamtübersicht? Vermutlich beides.
- Welche Funktionen nutzt er gar nicht und können weg?

### Antworten von Leonart (11.12.2026)
- Erste 10 Sekunden nach dem Öffnen: alles davon, also Starter-Status mit "Jetzt gefüttert", das laufende Brot (aktueller Schritt) und ein schneller Weg zum Brot planen.
- Ablauf: beides, Gesamtübersicht mit Dauern und ein Backmodus (aktueller Schritt groß, nächster klein).
- Was weg kann: nicht beantwortet. Bis zur Klärung bleibt alles drin.

### Erledigt
- Schritt 0 (11.12.2026): `HANDOVER.md`, `CLAUDE.md`, `tests/smoke.js`.
- Schritt 1 (11.12.2026, v7): Brot-Seite in drei Unteransichten geteilt (Rezept, Ablauf, Termin, Umschalter klebt oben). Neue Ansicht "Ablauf" (`buildFlow`, `renderFlow`): alle Schritte mit Zeit ab Füttern, Dauer, Spanne der flexiblen Phasen, Handarbeit (✋), Details per Tipp. Oben Gesamtdauer bis fertig gebacken, Handarbeit, Zahl der Handgriffe, Auskühlen. Rechnet mit den Standarddauern, nicht mit einem angepassten Termin. Handarbeitsminuten (`HAND`) sind grobe Schätzwerte. Noch offen aus Schritt 1: Backmodus.

- v8 (11.12.2026): komplette Neugestaltung nach dem Vorbild Futterassi (Repo `smt-esz/futterassi`). Reiter Heute, Brot, Starter, Mehr. Detailseiten auf ganzem Bildschirm mit Zurück, Umschalter statt langer Seiten, Aktionsknöpfe unten, dunkler Backmodus (Zurück/Weiter, Countdown zum nächsten Schritt, Falt-Timer, "Mache ich jetzt, Rest verschieben"). Termin erklärt gewählte Phasen und Handgriffe außerhalb der Fenster. Eigene Dialoge statt confirm/prompt. Neuer State: `plan`, `bake`. Rechenlogik aus v7 unverändert.
- Vorschau: Artefakt "SourBoi Arbeitsstand", Slug `d11c7c42-49a0-404b-b38e-6acaa59b1ec3`. Nach jedem Arbeitsschritt mit publish_files neu veröffentlichen (index.html, sw.js, manifest, Icons), erst danach nach `main`.

- v9 (11.12.2026): Formel-Rezepte ersetzt durch Grundteige aus Quellen (Abschnitt 6). Brot-Reiter ist jetzt ein Konfigurator: Zusätze (Pur, Walnüsse, Saaten) filtern die passenden Teige ("passt gut"), dann Teig und Gewicht wählen. Rezept in Sauerteig und Hauptteig getrennt, mit Restwasser, Quelle und Hilfe "Teig zu nass oder zu fest". Der Brotablauf startet mit "Sauerteig ansetzen" (Anstellgut aus dem Glas plus Mehl und Wasser in eine Schüssel), nicht mehr mit dem Füttern des Glases. Beim weißen Teig Fermentolyse wie bei Jo Semola (1 Std. ohne Salz, dann Salz und Restwasser). Nach "Backen beenden" kommt die Rückmeldeseite. "Meine Mehle" entfällt, die Teige sind auf W550, Weizenvollkorn und Roggenvollkorn festgelegt. Migration: alte Brote und eigene Vorlagen werden per Roggen- und Vollkornanteil einem Grundteig zugeordnet.
- v9, Starter-Ablauf nach Leonart (11.12.2026): Starter steht im Kühlschrank, zum Backen rausnehmen und füttern, am Höhepunkt in den Teig, Rest zurück in den Kühlschrank. Starter-Karte: im Kühlschrank "Raus und gefüttert" / "Gefüttert, bleibt kalt", bei Raumtemperatur "Jetzt gefüttert", "Ist am Höhepunkt" (misst Reifezeit), "Benutzt, Rest in den Kühlschrank". Beim Anlegen eines aktiven Starters wird gefragt, wo er steht. Brotablauf startet wieder mit "Starter füttern" (Glas, mit Rest). Weiß und hell: Starter vom Höhepunkt geht direkt in den Teig (`sour.direct`). Vollkorn und Roggen: Starter vom Höhepunkt geht in eine eigene Sauerteigstufe (`r.pre` = Reifezeit des Starters vor dem Sauerteig).
- v9, Starter im Rezept (11.12.2026): Starterauswahl oben im Brot-Reiter und im Rezept (`starterPicker`), mit Kurzstatus. Das Rezept rechnet mit Hydration, Fütterung (Rest, Mehl, Wasser), Reifezeit, Raumtemperatur und Lagerort des gewählten Starters. `starterAdvice` empfiehlt pro Teig einen Startertyp (`rec`, `recWhy`): Weiß und hell Weizen, Vollkorn und Roggen Roggen. Quelle für hell und Vollkorn: Anstellgut im Original. Für Weiß und Roggen nennt Jo Semola keinen Typ, die Empfehlung ist gängiges Bäckerwissen und so gekennzeichnet. Bei Abweichung: Knopf "Mit X backen", wenn ein passender Starter da ist, sonst "umzüchten". In der Auswahl ist der passende Starter mit ✓ markiert.
- Recherche: Jo Semola (josemola.de, Leonart mag den Stil), Plötzblog. brotdoc.com ist in der Umgebung nicht freigegeben (nur www.brotdoc.com, leitet aber auf brotdoc.com um).

- v13 (28.12.2026): erste Stufe der Zusammenführung mit DoughBoi. App heißt jetzt DoughBoi, Look aus DoughBoi (Stein, Ziegelrot, Serifen, Navigation unten) mit den Bleistiftzeichnungen aus SourBoi. Reiter Jetzt, Teige, Gläser, Mehr. Neuer Kochmodus nach Futterassi: ein Handgriff pro Bildschirm, Mengen je Schritt (`stepItems`), Übersicht und Zutaten oben, dazwischen eigene Pausen-Ansicht. Uhrzeiten hängen am Abhaken (`anchorStep`), flexible Phasen und feste Pausen sind per − und + änderbar (`pauseAdj`). Einstieg mitten im Ablauf (`startOptions`, `pageStart`). iPhone-Timer über einen Kurzbefehl, Standardname `Timer` (`state.shortcut`), gleicher Aufruf wie in DoughBoi. Der Kochmodus trägt Füttern und Kühlschrank beim Starter ein. Backen ist in Einschieben und Deckel ab geteilt.

- v14 (28.12.2026): Planung beim Brot neu. Die Terminseite (Rückwärts, Optimal, Fertig-Wunsch) ist weg. Stattdessen: Einstieg wählen (`pageStart`), dann "Wann passt es dir?" (`pageWhen`) mit Jetzt, Später, Feste Zeit. `planVariants` variiert nur die Phasen mit Spielraum, `planOptions` zeigt je Tageszeit den besten Ablauf (höchstens drei), `planBlocks` fasst Handgriffe zu Terminen zusammen, `betterStart` schlägt einen späteren Beginn vor. Nachts (23 bis 5 Uhr) zählt fünffach. Zeiten getrennt für Arbeitstage (`workWindows`) und freie Tage (`freeWindows`), `workDays` legt die Wochentage fest, `dayTypes` schaltet einzelne Tage um. Dazu handschriftliche Lernnotizen zu jedem Handgriff und jeder Pause (`learnNotes`), allgemeines Bäckerwissen ohne Einzelquelle.

- v15 (28.12.2026): Kochmodus zusammengelegt und Pizza eingebaut.
  - Hauptschritte statt Einzelhandgriffe: Brot hat höchstens 5, Pizza 3 bis 4. Falten, Ofen einschalten, Deckel ab und "aus dem Kühlschrank" sind `subs` der Pause davor (`groupRows`, `bk.subs`, `ACT.subTick`). Die Planung (`planVariants`) rechnet weiter mit allen Handgriffen (`o.flat`, `x.fi`).
  - Der Ofen heizt bei allen Broten in den letzten 45 Min der Gare, vorher kam das bei Kühlschrank-Broten obendrauf. Quellstück wird mit dem Füttern oder dem Sauerteig angesetzt.
  - Pizza: `pizzaFlow` (Mengen, Schritte, Notizen), `pizzaAt` (Zeiten), `pizzaWhen` (Planung vom Essen rückwärts), `keepEat` (Kühlschrankzeit gleicht Verschiebungen aus). Mengen und Dauern aus `smt-esz/doughboi` übernommen. Neu dazu: Starter füttern als erster Schritt bei Sauerteig-Pizza.
  - Mehrere Teige: `state.bake` ist der geöffnete, `state.parked` die anderen. Laufende Teige aus v12 bis v14 werden nach der Uhr einsortiert (`bk.v`).
  - Nachts zählt jetzt 23 bis 6 Uhr.

- v16 (28.12.2026): Zeit läuft nur noch auf Knopfdruck. Neue Phase `ready` zwischen "Erledigt" und Pause: Dauer und Endzeit sind sichtbar und einstellbar, `ACT.timeStart` startet die Uhr. `bk.ran` merkt gestartete Pausen, `viewData` rechnet die Anzeige ab jetzt, solange die Uhr steht. Der Link "Zeit und iPhone-Timer starten" macht beides. Datums- und Zeitfelder mittig.

- v17 (28.12.2026), Gesamtprüfung: fertiges Brot steht sofort im Verlauf (`finishBake`), die Rückmeldung ergänzt nur. Rohdaten werden vor dem ersten v17-Start nach `sourboi_v3_vor_v17` kopiert, unlesbare nach `sourboi_v3_defekt`. Der Service Worker löscht nur noch eigene Caches und merkt sich keine Fehlerseiten.

- v18 (28.12.2026), nach Leonarts Video: "Erledigt" führt immer zur Ruhezeit dieses Schritts (`ready`), mit Dauer, "Davon schon vorbei" (`ACT.pastAdj`, `bk.from`, `setSince`) und Rest. Der Titel bleibt auch nach Ablauf bei der Ruhezeit, der nächste Schritt steht nur als Ausblick da. In der laufenden Pause liegen dieselben Regler hinter "Zeit anpassen".

- v18 außerdem: Pizza-Essenszeiten `state.pizzaWin` (Standard 17 bis 19 Uhr, unter "Deine Zeiten"). `pizzaSlot` legt "Am frühesten" in dieses Fenster. Eine genaue Uhrzeit darf davon abweichen.

- v18 außerdem: `endBake` (von "Jetzt" und aus der Übersicht) fragt fertig, abbrechen oder weitermachen. Abbrechen verwirft ohne Verlaufseintrag, mit Rückgängig. Die Rückmeldung (`pageResult`) gilt für Brot und Pizza, lässt sich unter "Zuletzt gebacken" nachtragen und passt auf Wunsch das Wasser an (`resultCorr`, `corr` bzw. `pizza.adj`). Handvoll Mehl = 30 g ist geschätzt.

- v18 außerdem: Verschieben im laufenden Teig (`shiftStage` Texte und Grenzen, `shiftPlan` rechnet auf einer Kopie, `pageShift`, `bk.shift`). Liegt das Ziel in der Rezeptspanne, bleibt der Teig stehen, sonst Kühlschrank mit eigenem Handgriff "Aus dem Kühlschrank nehmen". Grenzen stammen aus Suchauszügen (King Arthur Baking 12 Std. Vorteig, The Perfect Loaf 4 bis 24 Std. Teigruhe, Cook's Illustrated 12 bis 24 Std. geformt), die Seiten selbst wurden nicht gelesen. Roggen, Poolish, Blech: Einschätzung.

- v19: Baukasten mit freier Mehlmischung (`FLOURS`, `parseMix`, `mixKey`, `baseFor`, `mixBuilder`, `setShare`). Die Mischung steht als Text in `bread.base` ("mix:dh70,rv30|kasten"), deshalb funktionieren Rezepte, Verlauf, laufende Teige und Wasser-Korrektur ohne Zusatzfelder. Ablauf vom Grundteig mit ähnlichem Roggenanteil, Wasser über `abs` je Mehl geschätzt. Eigene Mehle in `state.shelf`. Nach dem Backen als festes Rezept speicherbar (`savePreset` mit "log"). Kochmodus jetzt hell wie der Rest. Überschriften ohne Serifen (Systemschrift), Eckzahlen über den Zutaten (`keyfig`).
- Hefe: `state.yeast` (trocken/frisch) schaltet die Hefeteige um, Umrechner unter Mehr (`pageYeast`). Faktor 3, übliche Faustregel (7 g Päckchen = 21 g frisch).
- v20: Logbuch (`pageLog`: Gebacken und Gläser, unter Mehr und Teige), Einträge änderbar und löschbar (`pageRound`, `replaceRound`, `logDelete`), Nachtragen (`logAdd`). `bakeLog` hält 500 Einträge. Ereignisse, die ein Teig ins Glas schreibt, tragen `bk`; "War nur ein Test" nimmt sie über `dropMarks` zurück (`bk.jar` = Glas vorher). Zeichnungen wachsen mit (`trayArt`, `sheetArt`, `breadArt` als `.hero-art`).
- v20: Zeitfenster dürfen bis 00:00 oder über Mitternacht gehen (`isInWorkWindow`, `pizzaSlot`).
- v26: Hungriges Glas meldet sich mit Sprechblase auf "Jetzt", unter "Gläser" und in der Glas-Ansicht (`hungryAt`, `isHungry`, `hungryHtml`). Schwellen sind Richtwerte: Kühlschrank 7 Tage, Raumtemperatur 1 Tag (frühestens überreif), ab der doppelten Zeit deutlicher. Hungrige Gläser stehen auf "Jetzt" oben.
- v25: Start aus dem Zwischenspeicher statt Netzwerk zuerst (vorher blieb der Bildschirm leer, bis GitHub antwortete). `sw.js` übernimmt ein Update nur, wenn `index.html` dieselbe `VERSION` trägt. Kein automatisches Neuladen (Wunsch von Leonart): Knopf "Nach neuer Version suchen" unter Mehr (`ACT.update`), sonst lädt das Update im Hintergrund und gilt beim nächsten Öffnen. Startbilder in `start/` (am iPhone ungeprüft).
- v24: Echte Zeiten je Pause (`noteTime` beim Beenden, `bk.times`, im Logbuch-Eintrag `times: [{k, h, def, min, max}]` in Stunden). Anzeige in der Rückmeldung (`timesHtml`, `timeHint` = Vermutung), beim Einstellen der Pause (`lastTime`). Kochmodus: `.ck-now` steht fest über dem scrollenden Teil, rot heißt "du bist dran". Scrollleiste im Kochmodus ausgeblendet. Leonart will keine Erinnerungen oder Kalendereinträge, der Timer reicht.
- v21: `render` ersetzt ein geöffnetes Eingabefeld nicht mehr (`setHtml`, `openField`). iOS meldet `change` bei jeder Auswahl im Kalender, ein ersetztes Feld schließt ihn und verliert die Auswahl. Neue Bereiche immer über `setHtml` zeichnen.
- v21: Datensicherung (`pageBackup`, unter Mehr). Datei `{app, version, at, data}` über das Teilen-Menü, sonst Download. `readBackup` prüft vor dem Ersetzen, `replaceAll` legt den alten Stand unter `sourboi_v3_vorher` ab. `sourboi_v3_probe`: startet die App mit der Sicherung nicht, holt `rollback` den alten Stand zurück. Neue State-Felder mit Prüfung in `readBackup` ergänzen, wenn ein falscher Typ die App stoppen könnte. Hinweis auf "Jetzt" ab 3 ungesicherten Logbuch-Einträgen (danach ab 5).
- Geplant: Hefeteige aus Leonarts Rezepten (Pita, Baguette, Kräuterfaltbrot), die Rezepte liefert er.

### Entscheidungen von Leonart (28.12.2026)
- Der Rahmen steht fest: Kopfzeile, Reiter und Knöpfe bleiben an ihrer Stelle, gescrollt wird nur der Inhalt. Im Kochmodus liegt der iPhone-Timer immer direkt über den Knöpfen (`slot`). Der Test misst die Positionen.
- Der Starter wird passend zum Rezept gewählt (`autoStarter`), eine Wahl von Hand gilt nur für dieses Mal.
- Kein Pizza-Frühstück: automatische Vorschläge nur zur Pizzazeit.
- Ruhezeiten müssen auch rückwirkend beginnen können ("davon schon 1 Std. vorbei, bleiben 8,5").
- Keine Ruhezeit startet automatisch. Dauer und Endzeit immer zusammen zeigen, beides anpassbar.
- Zu viele kleine Einzelschritte im Kochmodus stören. Was in eine Ruhezeit passt, gehört in die Pause und bekommt keinen eigenen Schritt.
- Pizza wird vom Essen rückwärts geplant, Brot vom Moment, in dem man loslegt.
- Blechpizza bleibt beim Hefeteig. Sauerteig wäre eine spätere Option. Fund aus einer Suche, Seite selbst nicht gelesen (Host gesperrt): brotdoc.com, "Sauerteig-Pizza: Rezept für Pizzateig ohne Hefe", 02.08.2020, für den Stein. Ein geprüftes Blechrezept nur mit Sauerteig wurde nicht gefunden.
- Notizen zum Mitlernen (woran erkenne ich es, was passiert gerade, warum) gefallen ihm und gehören auch in die Pizzateige.
- Eine App für alle Teige: Brot, Pizza mit Poolish, Pizza mit Sauerteig, Blechpizza. Keine Kuchen. Name DoughBoi. Futterassi bleibt eigenständig.
- Poolish nur für Pizza.
- Pizzateig-Rechnung aus der alten DoughBoi-App unverändert übernehmen. Laut Leonart stammt sie aus der Ooni-App und funktioniert gut. In den Code von DoughBoi ist keine Quelle eingetragen.
- Offen: Test am iPhone, Übernahme auf `main`, danach die alte DoughBoi-App ablösen.
- Alte DoughBoi-App bleibt online, bis die Pizzateige hier laufen.

### Rückmeldung 11.12.2026: Rezepte stimmen nicht
Leonart hat ein Brot nach den Vorgaben der App angesetzt und musste deutlich Weizenmehl nachgeben, der Teig war also zu nass. Vermutlich ist die Hydration für Weizen 550 zu hoch (Luftiges Weißbrot rechnet mit 77 %). Wunsch: keine Formel-Rezepte mehr, sondern recherchierte, erprobte Rezepte, die zuverlässig gelingen, und eine klare Anleitung, wie man ein Rezept anpasst. Nachtrag: Es war das luftige Weißbrot (77 %), mit Weizenstarter, etwa 50 g Mehl nachgegeben, also ca. 70 %. Ergebnis sehr gut (groß, aufgegangen, lecker).

## 10. Bekannte Schwächen und offene Punkte

- Die Grundteige sind Quellrezepte, aber die Umrechnung (Gewicht, Temperatur, Zusätze) ist geschätzt. Vollkornteig ist eine eigene Abwandlung und ungetestet. Walnuss- und Saatenanteil haben keine Quelle.
- Die Quellen backen oft wärmer (Sauerteig 28 °C, Teig 27 °C). Bei kühler Küche dauert alles länger, die App rechnet nur grob mit der Raumtemperatur.
- Wenn die Fenster 6 bis 7 und 16 bis 21 Uhr sind, finden die Suchfunktionen oft nur Kompromisse (Falten, Formen und Backende müssen alle in ein Fenster fallen). Beispiel: Luftiges Weißbrot mit Kühlschrankgare liefert Einschieben um 7:45, also außerhalb.
- Der Roggenstarter (6 Std.) passt kaum in die Fenster, weil Mischen am Mittag nicht möglich ist. Das ist ein Hinweis, den die App erklären sollte.
- Der iPhone-Timer braucht einen Kurzbefehl (Standardname `Timer`, Minuten als Text), den Leonart selbst anlegen muss. Ob es ihn schon gibt, ist offen. Am iPhone nicht getestet.
- Veraltete Felder `feedRatio` und `starterAmount` stehen noch im Starter-Objekt (nur wegen alter Daten). Beim Umbau mit Migration aufräumen.
- Die Pizza-Brücke ist nicht auf die neuen Rest-Fütterungsdaten abgestimmt.
- Nach dem Hochladen einer neuen Version kam bei Leonart zeitweise noch die alte (Service-Worker-Cache, jetzt Netzwerk zuerst). Wenn das wieder passiert: App komplett schließen und neu öffnen, im Zweifel vom Home-Bildschirm löschen und neu hinzufügen (Daten im `localStorage` können dabei verloren gehen, vorher notieren).

## Umzug auf den Namen doughboi (vorbereitet mit v23, noch nicht ausgeführt)

Ziel: App unter `smt-esz.github.io/doughboi/`. Reihenfolge:
1. Leonart macht in der App eine Sicherung.
2. Repo `doughboi` (alte Pizza-App) in `doughboi-alt` umbenennen, später archivieren. Nicht löschen.
3. Repo `sourboi` in `doughboi` umbenennen. In den Einstellungen unter Pages prüfen, ob `main` noch ausgewählt ist.
4. Neues öffentliches Repo `smt-esz.github.io` anlegen, Ordner `umzug/sourboi/` als `sourboi/` hineinlegen, Pages einschalten. Kein neues Repo `sourboi` anlegen: laut GitHub-Doku enden dann die Weiterleitungen des umbenannten Repos.
5. Neue Adresse in Safari öffnen, zum Home-Bildschirm, Sicherung einspielen, erst dann die alte App löschen.
6. Danach `umzug/` hier entfernen und in `HANDOVER.md` die Adressen anpassen.

GitHub leitet Repo-Links nach dem Umbenennen weiter, Pages-Adressen nicht (docs.github.com, "Renaming a repository"). Dass `smt-esz.github.io/sourboi/` aus dem Repo `smt-esz.github.io` kommt, sobald kein Repo `sourboi` mehr existiert, ist erwartet, aber nicht ausprobiert.
`localStorage` bleibt bei `sourboi_v3`. Test: `node tests/umzug.js`.
