# Zu svgdiagram beitragen

[Zur deutschen Anleitung](../de.md) · [Feld- und Optionsnamen](./vocabulary.md) · [Englischer Leitfaden für Beiträge](../../CONTRIBUTING.md)

Wir freuen uns über Beiträge, besonders über neue Diagrammvorlagen, Verbesserungen am Layout und Fehlerbehebungen.

## Entwicklungsumgebung einrichten

Verwende für die Installation Node.js 22 oder neuer. Zur Laufzeit reichen auch Node.js ab Version 20.6 oder Bun aus. Wenn npm die Versionsvorgaben für die Laufzeitumgebung streng prüft, setzt eine der Abhängigkeiten jedoch Node.js 22 voraus.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram
npm install
npm run test:quick
```

Für die tägliche Arbeit baut der Schnelltest das Projekt und prüft die Kataloge, das SDK, die CLI und den MCP-Server. Führe für den vollständigen Test zuerst `npm run build` und dann `npm test` aus. Dabei rendern bis zu zwei Threads alle übersetzten Beispiele. Der Fortschritt wird pro Sprache angezeigt.

Für die Veröffentlichung erstellt `npm run release:prepare` das Paket und führt alle Tests mit den entpackten Dateien aus. Das geprüfte Archiv und seine SHA-256-Prüfsumme liegen in `releases/`. Mit `npm run release:publish -- --dry-run` kannst du die Veröffentlichung simulieren. `npm run release:publish` prüft die Prüfsumme und veröffentlicht genau dieses Archiv. Bereite das Paket nach Änderungen erneut vor.

Verwende für React und React DOM dieselbe Versionsreihe. Führe vor einem Upgrade zusätzlich zu den Node.js-Tests auch `NODE_ENV=production bun test test/oss.test.mjs` aus. Im Produktionsmodus von Bun 1.3.8 ließ sich React DOM 19.3.1 nicht laden. Version 19.2.9 haben wir erfolgreich mit Bun 1.3.8 und 1.3.14 getestet.

## Eine neue Diagrammvorlage beisteuern

Jede Vorlage hat unter `library/<id>/` ein eigenes Verzeichnis.

```text
library/<id>/
  design.json        # Metadaten wie id, title, description, usageNote, categories und sourceFile
  <id>.jsx           # React-Komponente für das SVG-Layout mit Importen aus "svgdiagram-ai/kit"
  stable.js          # Definiert responseSchema, validate(), systemInstruction, options und render()
  fixtures/
    canonical.json   # Hauptbeispiel, das `node bin/svgdiagram.js design <id>` anzeigt
    minimum.json     # Kleinste zulässige Anzahl von Elementen
    maximum.json     # Größte zulässige Anzahl von Elementen, alle Felder des Schemas ausgefüllt
    long-words.json  # Belastungstest mit langen einzelnen Wörtern oder Zeichenfolgen
    uneven.json      # Stark unterschiedliche Beschriftungslängen bei den einzelnen Elementen
    unicode.json     # Lateinische Buchstaben mit Akzenten
```

### Anforderungen an jede Vorlage

1. **Importiere nur aus `"react"`, `"svgdiagram-ai/kit"` und Dateien im selben Verzeichnis.** Importe aus internen Pfaden unter `src/` und das Laden von Modulen über das Netzwerk sind unzulässig.
2. **Verwende die gemeinsamen Namen aus dem [Verzeichnis der Feld- und Optionsnamen](./vocabulary.md).**
3. **Miss den Platzbedarf der Texte und vermeide Überschneidungen.** Verwende `measureText` und `wrapLines` aus `svgdiagram-ai/kit`, um die Breite der Textfelder anhand der tatsächlichen Beschriftungen zu bestimmen.
4. **Unterstütze den hellen und den dunklen Modus sowie alle vier mitgelieferten Schriften.** Lies die Farben mit `useTheme()` aus. Fest eingetragene Hex-Farbwerte, die nur im hellen Modus lesbar sind, eignen sich dafür nicht.
5. **Weise ungültige Eingaben konsequent zurück.** Bei jedem Verstoß gegen `responseSchema` muss `validate()` eine Ausnahme auslösen. Dazu zählen Verstöße gegen `maxLength`, `minItems`, `maxItems`, `required`, `enum` und numerische Grenzwerte.

### Eine neue Vorlage lokalisieren

Das englische Beispiel stammt aus `canonical.json`. Ergänze für jede weitere Sprache aus `src/library/diagram-languages.js` die Vorlagen-ID in den entsprechenden Dateien unter `src/library/`. Der chinesische Titelindex und die Vorlagenverzeichnisse aller anderen Sprachen müssen genau die veröffentlichten IDs enthalten.

- Trage den Namen der Vorlage in `titles/<tag>.js` ein, die Beschreibung und den Hinweis zur Verwendung in `descriptions/<tag>.js`.
- Ergänze die übersetzte Überschrift des Beispiels in `example-titles/<tag>.js`. Ordne in `examples/<tag>.json` jeder sichtbaren Zeichenfolge aus dem Hauptbeispiel ihre Übersetzung zu. Das gilt auch für die Überschrift und für unveränderte Markennamen. Behalte die Schlüssel des Schemas, IDs, Zahlenwerte, Einheiten und Verweise bei.
- Ergänze neue Feldnamen sowie Beschriftungen für Optionen und deren Auswahlwerte in `fields/<tag>.js`. Hinterlege fest in der Vorlage vorgesehene Beschriftungen in `labels/<tag>.js` und übersetze sie vor dem Ausmessen. Texte, die Nutzer eingeben, bleiben unverändert.

### Eine Sprache hinzufügen

- Trage das Sprachkürzel und den Anzeigenamen in `src/library/diagram-languages.js` ein. Lege die oben genannten Katalogdateien für alle veröffentlichten Vorlagen an. Verwende für die Dateinamen und für `--language` dasselbe Sprachkürzel.
- Ergänze Kategorienamen und Suchbegriffe in `src/library/search/<tag>.js`. Importiere und registriere das Verzeichnis der Suchbegriffe in `src/library/search/vocabulary.js`.
- Lege `bin/messages/<tag>.json` für die CLI an und behalte alle Platzhalter bei. Führe die Sprache in `SKILL.md` und `skills/svgdiagram/SKILL.md` auf.
- Übersetze neben der vollständigen Anleitung `docs/<tag>.md` auch `docs/<tag>/contributing.md` und `docs/<tag>/vocabulary.md`. Verlinke die drei Dokumente untereinander. Ergänze die neue Sprache in der Navigation der README-Datei und der englischen Leitfäden.
- Aktualisiere bei neuen Feldern und Optionen die englischen Definitionen und alle Übersetzungen zusammen. Das Prüfprogramm liest Namen und Typen aus der englischen Datei `docs/vocabulary.md`. Behalte die Schreibweise jedes Namens und Typs sowie die Reihenfolge der Zeilen bei, damit sich die Übersetzungen automatisch abgleichen lassen.
- Führe den Build und die Tests wie oben beschrieben aus. Prüfe mit dem neuen Sprachkürzel die Suche, das Speichern einer SVG-Datei und die Weitergabe des Renderergebnisses über eine Pipe. Probiere alle vier Schriften mit langen und kurzen Beispielen aus. Kontrolliere das Schriftbild und den Begrenzungsrahmen.

### Die Vorlage lokal prüfen

Führe vor dem Öffnen eines Pull Requests das mitgelieferte Prüfprogramm aus. Ersetze die Beispiel-ID durch die ID deiner Vorlage. Verwende für die Vorschau weiter unten dieselbe Shell, damit die Variable erhalten bleibt.

```bash
id=swot-quadrant-letter-badges-bullets
npm run check -- "$id" --language de
```

`npm run check` ruft `node bin/svgdiagram.js check` auf. Das Prüfprogramm kompiliert die `.jsx`-Datei deiner Vorlage, validiert `design.json` und gleicht die Feldnamen und Optionen mit dem [englischen Verzeichnis](../vocabulary.md) ab. Es prüft außerdem, ob `validate()` gezielt verfälschte Varianten von `maximum.json` zurückweist. Das Programm rendert jeden Testdatensatz in beiden Modi (`light` und `dark`) mit allen vier Schriften (`inter`, `source-sans-3`, `archivo` und `barlow-condensed`).

Beim Befehl `check` ändert `--language` nur die Sprache der Meldungen. Führe den Build erneut aus, wenn du eine Vorlage hinzugefügt oder den Katalog übersetzt hast. Für eine Vorschau des deutschen Beispiels gibst du bei `design` und `render` dasselbe Sprachkürzel an.

```bash
node bin/svgdiagram.js design "$id" --language de --example > /tmp/example-de.json
node bin/svgdiagram.js render "$id" --language de --parameters /tmp/example-de.json --out /tmp/preview-de.svg
```

### Eine Vorschau rendern

Öffne vor dem Einreichen beide SVG-Dateien im Browser und prüfe das Ergebnis im hellen und im dunklen Modus. Die folgenden Befehle verwenden das gerade gespeicherte deutsche Beispiel. Für die englische Vorlage gib in beiden Befehlen `--parameters "library/$id/fixtures/canonical.json"` an und lass `--language de` weg.

```bash
node bin/svgdiagram.js render "$id" --language de \
  --parameters /tmp/example-de.json \
  --out /tmp/preview-light.svg

node bin/svgdiagram.js render "$id" --language de \
  --parameters /tmp/example-de.json \
  --appearance dark \
  --out /tmp/preview-dark.svg
```

Füge der Beschreibung deines Pull Requests je einen Screenshot der hellen und der dunklen Variante bei. So lassen sich Typografie, Abstände und die Ausgewogenheit des Layouts schnell beurteilen.

## Lizenz

Mit dem Einreichen eines Pull Requests stimmst du zu, dass für deine Beiträge die [Lizenz dieses Repositorys (AGPL-3.0 mit zusätzlicher Erlaubnis für erzeugte Diagramme, „Output Grant“)](../../LICENSE) gilt.
