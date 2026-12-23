# Diagramme mit SVG Diagram erstellen

[Englische Anleitung](../README.md) · [API-Dokumentation](https://docs.svgdiagram.ai/templates/) · [Lizenz](../LICENSE)

Lohnt sich ein zweiter Standort für die Bäckerei? Ersetze in der SWOT-Analyse eine Stärke durch deine eigene Beobachtung und vergleiche sie mit den Schwächen, Chancen und Risiken.

[Beispiel bearbeiten](https://svgdiagram.ai/de/edit/swot-quadrant-letter-badges-bullets) · [Alle deutschen Beispiele](https://svgdiagram.ai/de/templates?examples=1)

<img src="https://svgdiagram.ai/examples/de/swot-quadrant-letter-badges-bullets.webp" width="460" alt="Diagramme mit SVG Diagram erstellen" />

Für alle 1.073 Vorlagen gibt es deutsche Titel und eine deutsche Suche. Die 30 deutschen Beispiele decken alle 27 Kategorien und alle 25 Startvorlagen der Kommandozeile ab. Bei den übrigen Vorlagen kannst du den englischen Beispieltext ersetzen. Manuelles Bearbeiten und Herunterladen als SVG oder PNG sind kostenlos und ohne Konto möglich.

## Eine SVG-Datei lokal erzeugen

Du brauchst Node.js ab Version 22. Nach der Installation laufen Suche und Rendering lokal, ohne API-Schlüssel.

```bash
npm install https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.2.0/svgdiagram-ai-0.2.0.tgz
npx svgdiagram-ai search "Flussdiagramm" --language de
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language de --example > bakery.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language de --parameters bakery.json --out bakery.svg
```

Öffne `bakery.json` als UTF-8, ändere `strengths.points[0]` und führe den letzten Befehl erneut aus. Ohne `--example` zeigt der Befehl `design` auch das Schema, die Zeichenlimits und die Stiloptionen an.

## In JavaScript bearbeiten

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "de";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "Viele Stammkunden im Viertel";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("bakery.svg", svg, "utf8");
```

Behalte Vorlagen-IDs, JSON-Schlüssel, Knotenverweise und Symbol-IDs bei. `language` wählt Titel, Beispiele und regionale Schriftformen. Eigene Texte bleiben in ihrer Sprache. Für rein japanische Kanji gib `ja` an. Die SVG-Datei enthält die benötigten Schriftzeichen. Bei einem fehlenden Zeichen nennt die Fehlermeldung das Feld und den Unicode-Codepunkt.

## Mit einem KI-Agenten zeichnen

Starte `npx svgdiagram-ai mcp` im Projektordner oder hinterlege den Befehl im MCP-Client als lokalen stdio-Server.

> Zeichne den Ablauf einer Onlinebestellung auf Deutsch. Prüfe den Bestand, bestelle fehlende Ware nach und versende die Bestellung erst nach erfolgreicher Zahlung. Bei einem Zahlungsfehler benachrichtige den Kunden. Speichere das Diagramm als bestellung.svg.
