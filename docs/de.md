# Diagramme mit SVG Diagram erstellen

[Englische Anleitung](../README.md) · [API-Dokumentation](https://docs.svgdiagram.ai/de/templates/) · [Lizenz](../LICENSE)

[English](../README.md) · [简体中文](./zh-Hans.md) · **Deutsch** · [Español](./es.md) · [Français](./fr.md) · [Português (Brasil)](./pt-BR.md) · [日本語](./ja.md) · [Bahasa Indonesia](./id.md) · [繁體中文](./zh-Hant.md) · [Tiếng Việt](./vi.md) · [한국어](./ko.md) · [Italiano](./it.md) · [Nederlands](./nl.md) · [Türkçe](./tr.md) · [Polski](./pl.md)

**1.073 SVG-Vorlagen in 27 Kategorien.** Dein KI-Agent wählt ein Layout und liefert den Inhalt als JSON. Auf deinem Rechner entsteht daraus eine SVG-Datei mit eingebetteten Schriften, die du direkt veröffentlichen kannst.

[Schnellstart](#eine-svg-datei-lokal-erzeugen) · [Sprachen](#sprachen-und-beispiele) · [Galerie](#vorlagengalerie) · [MCP](#mcp-einrichten) · [Agent Skill](#agent-skill) · [CLI](#cli) · [JavaScript-SDK](#javascript-sdk) · [Mitwirken](#mitwirken) · [Erweiterungen](#webeditor-und-erweiterungen)

## Warum svgdiagram?

Programmieragenten können deinen Quellcode analysieren und die Ergebnisse als JSON strukturieren. Wenn sie SVG von Hand schreiben oder ein [Mermaid-Diagramm](https://svgdiagram.ai/de/agents#difference-title) für die Veröffentlichung aufbereiten, müssen sie zusätzlich Abstände, Zeilenumbrüche und Positionen festlegen. Bei `svgdiagram` übernimmt das der Layoutalgorithmus. Er misst jede Beschriftung mit den tatsächlichen Schriftmetriken. Bei gleichen Daten und Einstellungen erhältst du immer dasselbe Ergebnis.

- Mit den **Vorlagen** zeichnest du Architekturen, isometrische Ansichten, Flussdiagramme, Zeitachsen, Roadmaps, Matrizen, Schaubilder, Trichter, Kreisläufe, Organigramme, Mindmaps, Vergleiche, anatomische Darstellungen und Landkarten.
- Nach der Installation laufen die CLI, der MCP-Server über stdio, der Agent Skill und das JavaScript-SDK **lokal**, ohne Netzwerkaufrufe und API-Schlüssel. Auch ein Browser wie Chrome im Headless-Modus ist für das Rendering nicht erforderlich.
- Der Renderer misst Texte mit **Inter, Source Sans 3, Archivo oder Barlow Condensed** und bettet nur die verwendeten Glyphen im WOFF2-Format ein. Für Bedienoberflächen gibt es Tabler-Icons, für farbige Markenlogos die Sammlung `thesvg-color`.
- Wechsle in Millisekunden zwischen den **Stilen** `clean`, `mono` und `color`, wähle den hellen (`light`) oder dunklen Modus (`dark`), gib eine eigene Palette mit Hex-Farbwerten an oder exportiere mit transparentem Hintergrund.

Du möchtest direkt im Browser arbeiten? Auf [svgdiagram.ai](https://svgdiagram.ai/de) kannst du alle Vorlagen ohne Installation und ohne Konto kostenlos durchsuchen, bearbeiten und als SVG oder PNG herunterladen.

## Eine SVG-Datei lokal erzeugen

Wie steht der Kochboxenanbieter Brightside da? Ersetze in der SWOT-Analyse eine Stärke durch deine eigene Beobachtung und vergleiche sie mit den Schwächen, Chancen und Risiken.

[Beispiel bearbeiten](https://svgdiagram.ai/de/edit/swot-quadrant-letter-badges-bullets) · [Alle deutschen Beispiele](https://svgdiagram.ai/de/templates) · [Alle deutschen Beispiele als ZIP](https://svgdiagram.ai/rest/v1/designs/pack.zip?language=de)

<a href="https://svgdiagram.ai/de/edit/swot-quadrant-letter-badges-bullets"><img src="https://svgdiagram.ai/examples/de/swot-quadrant-letter-badges-bullets.webp" width="460" alt="Die deutsche SWOT-Matrix zeigt Stärken, Schwächen, Chancen und Risiken von Brightside." /></a>

Verwende für die Installation **Node.js ab Version 22**. Der Renderer läuft auch mit Node.js ab Version 20.6 oder mit Bun. Bei strenger Versionsprüfung durch `npm` setzt eine Abhängigkeit Node.js 22 voraus.

Installiere die mehrsprachige Version in dem Verzeichnis, in dem du die CLI ausführst oder das SDK importierst. Probiere die deutsche Suche aus und speichere dann die SWOT-Analyse von Brightside als JSON und SVG.

Mit `--allow-remote=root` darf npm für diesen Befehl direkte Abhängigkeiten über URLs laden. Prüfe vorher die URLs in deinem Projekt. Für eine Neuinstallation anhand der Sperrdatei verwende unter npm 12 `npm ci --allow-remote=root`.

```bash
npm install --allow-remote=root https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz
npx svgdiagram-ai search "Flussdiagramm" --language de
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language de --example > brightside.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language de --parameters brightside.json --out brightside.svg
```

Öffne `brightside.svg` im Browser. Ändere in `brightside.json` den Eintrag `strengths.points[0]`, speichere die Datei in UTF-8 und führe den letzten Befehl erneut aus. Mit `--example` erhältst du nur die Parameter des Beispiels. Ohne diese Option zeigt `design` auch das Schema `parameterSchema`, die Feldgrenzen, Hinweise zum Formulieren und die Optionen der Vorlage an.

## Sprachen und Beispiele

Für alle 1.073 Vorlagen gibt es in jeder der 15 Sprachen einen Titel, eine Vorschau, ein bearbeitbares Beispiel und einen SVG-Download. Du kannst den Katalog auf Englisch (`en`), Chinesisch in vereinfachter Schrift (`zh-Hans`), Deutsch (`de`), Spanisch (`es`), Französisch (`fr`), brasilianischem Portugiesisch (`pt-BR`), Japanisch (`ja`), Indonesisch (`id`), traditionellem Chinesisch (`zh-Hant`), Vietnamesisch (`vi`), Koreanisch (`ko`), Italienisch (`it`), Niederländisch (`nl`), Türkisch (`tr`) und Polnisch (`pl`) durchsuchen.

- Nutze in der CLI `--language de` und im SDK oder über MCP `language: "de"`. Verwende bei der Suche, beim Abruf der Vorlage und beim Rendern dasselbe Sprachkürzel. Das SDK exportiert `DIAGRAM_LANGUAGES`, `LANGUAGE_TAGS` und `LOCALIZED_DESIGNS`.
- Zeige in `design.options` mit `option.label` den Namen der Option und mit `option.choiceLabels?.[value] ?? value` die Bezeichnung des jeweiligen Werts an. Übergib beim Rendern die ursprünglichen Schlüssel und die Werte aus `choices`.
- Die Sprache bestimmt Katalogtexte, Beispielinhalte, integrierte Beschriftungen, Datums- und Zahlenformate sowie regionale Zeichenformen. Deine Texte bleiben in ihrer ursprünglichen Sprache. Behalte JSON-Schlüssel, Vorlagen- und Icon-IDs sowie Knotenverweise bei.
- Bei gemeinsamen Han-Schriftzeichen steht `zh-Hans` für vereinfachtes Chinesisch, `zh-Hant` für traditionelles Chinesisch, `ja` für Japanisch und `ko` für Koreanisch. Ohne Sprachangabe erkennt der Renderer Japanisch an Kana, Koreanisch an Hangul und traditionelles Chinesisch an Bopomofo. Bei reinen Han-Zeichen verwendet er die vereinfachten chinesischen Formen.
- Der Renderer misst die benötigten Glyphen aus Noto Sans SC, TC, JP oder KR und bettet sie ein. Bei nicht unterstützten Buchstaben nennt die Fehlermeldung das Feld und den Unicode-Codepunkt. Prüfe im SDK unter `repairs`, welche Symbole ersetzt und welche Icons korrigiert wurden.

Danke an [KakuSVG](https://github.com/lummmmpy/KakuSVG) für die [ursprüngliche Arbeit an den CJK-Schriften](https://github.com/tonyzedginidze/svgdiagram/issues/1). Noto Sans SC, TC, JP und KR stehen unter der [SIL Open Font License](./Noto-OFL.txt).

## Vorlagengalerie

Hier siehst du zwölf der Vorlagen aus `library/`. Klicke auf eine Vorschau, um das deutsche Beispiel im Editor zu öffnen. Die ID darunter verwendest du unverändert in der CLI, über MCP und im SDK.

<table>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/de/edit/architecture-isometric-zone-platforms-service-blocks"><img src="https://svgdiagram.ai/examples/de/architecture-isometric-zone-platforms-service-blocks.webp" alt="Isometrische Plattformen zeigen den Weg einer Anfrage durch die Dienste des Onlineshops." /></a><br />
      <sub><code>architecture-isometric-zone-platforms-service-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/de/edit/architecture-layered-bands-logo-service-cards"><img src="https://svgdiagram.ai/examples/de/architecture-layered-bands-logo-service-cards.webp" alt="Pfeile verbinden die Dienste der SaaS-Plattform über vier Architekturschichten hinweg." /></a><br />
      <sub><code>architecture-layered-bands-logo-service-cards</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/de/edit/chart-isometric-prism-columns-exact-heights"><img src="https://svgdiagram.ai/examples/de/chart-isometric-prism-columns-exact-heights.webp" alt="Isometrische Säulen vergleichen die Quartalsumsätze nach Regionen." /></a><br />
      <sub><code>chart-isometric-prism-columns-exact-heights</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/de/edit/comparison-isometric-balance-beam-weighted-blocks"><img src="https://svgdiagram.ai/examples/de/comparison-isometric-balance-beam-weighted-blocks.webp" alt="Eine Waage gewichtet die Argumente für Eigenentwicklung und Kauf einer Abrechnungsplattform." /></a><br />
      <sub><code>comparison-isometric-balance-beam-weighted-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/de/edit/cycle-synchronized-rings-shared-phase-seams"><img src="https://svgdiagram.ai/examples/de/cycle-synchronized-rings-shared-phase-seams.webp" alt="Zwei Ringe zeigen, wie die Abläufe bei Kunden und Team in jeder Phase zusammenpassen." /></a><br />
      <sub><code>cycle-synchronized-rings-shared-phase-seams</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/de/edit/framework-radar-ring-quadrants-numbered-blips"><img src="https://svgdiagram.ai/examples/de/framework-radar-ring-quadrants-numbered-blips.webp" alt="Ein Technologieradar ordnet Werkzeuge und Methoden in vier Quadranten und vier Ringe ein." /></a><br />
      <sub><code>framework-radar-ring-quadrants-numbered-blips</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/de/edit/funnel-stacked-right-callouts"><img src="https://svgdiagram.ai/examples/de/funnel-stacked-right-callouts.webp" alt="Ein Verkaufstrichter erläutert rechts jeden Schritt vom ersten Besuch bis zum Abo." /></a><br />
      <sub><code>funnel-stacked-right-callouts</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/de/edit/hub-orbit-rings-icon-satellites"><img src="https://svgdiagram.ai/examples/de/hub-orbit-rings-icon-satellites.webp" alt="Die Logos der angebundenen Dienste kreisen um Acme Workspace." /></a><br />
      <sub><code>hub-orbit-rings-icon-satellites</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/de/edit/matrix-wave-arc-bands-scored-vendors"><img src="https://svgdiagram.ai/examples/de/matrix-wave-arc-bands-scored-vendors.webp" alt="Bogenförmige Bereiche gruppieren CRM-Plattformen nach Strategie und aktuellem Angebot." /></a><br />
      <sub><code>matrix-wave-arc-bands-scored-vendors</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/de/edit/matrix-risk-likelihood-impact-graded-cells-keyed-risks"><img src="https://svgdiagram.ai/examples/de/matrix-risk-likelihood-impact-graded-cells-keyed-risks.webp" alt="Eine Matrix bewertet Risiken der ERP-Migration nach Eintrittswahrscheinlichkeit und Auswirkung." /></a><br />
      <sub><code>matrix-risk-likelihood-impact-graded-cells-keyed-risks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/de/edit/cards-landscape-category-panels-logo-tiles"><img src="https://svgdiagram.ai/examples/de/cards-landscape-category-panels-logo-tiles.webp" alt="Die Logos von Anwendungen für generative KI sind nach Kategorien in Felder gruppiert." /></a><br />
      <sub><code>cards-landscape-category-panels-logo-tiles</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/de/edit/cycle-quarter-panels-stage-output-inner-loop"><img src="https://svgdiagram.ai/examples/de/cycle-quarter-panels-stage-output-inner-loop.webp" alt="Vier Phasen mit Ergebnissen zeigen, wie Kundenfeedback zu Änderungen am Service führt." /></a><br />
      <sub><code>cycle-quarter-panels-stage-output-inner-loop</code></sub>
    </td>
  </tr>
</table>

[Alle 1.073 Vorlagen im Browser durchsuchen](https://svgdiagram.ai/de/templates)

## MCP einrichten

Der lokale MCP-Server kommuniziert über die Standardein- und -ausgabe (`stdio`). Wenn du das Paket bereits installiert hast, starte `npx svgdiagram-ai mcp` im Projektordner oder hinterlege den Befehl in deinem MCP-Client.

Die folgenden Konfigurationen laden beim ersten Start die festgelegte Version 0.4.0 herunter. Anschließend läuft das Rendering lokal, ohne Konto und ohne API-Schlüssel. Wähle die Konfiguration für deinen Client.

### Claude Code

```bash
claude mcp add svgdiagram -- npx -y --allow-remote=root --package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz svgdiagram-ai mcp
```

### Antigravity

Trage den Server in `~/.gemini/config/mcp_config.json` ein.

```json
{
  "mcpServers": {
    "svgdiagram": {
      "command": "npx",
      "args": ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
    }
  }
}
```

### Codex

Ergänze `~/.codex/config.toml` um diesen Abschnitt.

```toml
[mcp_servers.svgdiagram]
command = "npx"
args = ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
```

### VS Code

Trage den Server in `.vscode/mcp.json` ein.

```json
{
  "servers": {
    "svgdiagram": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
    }
  }
}
```

### Server aus einem lokalen Klon starten

Für die Version aus dem Repository klonst du das Projekt, installierst die Abhängigkeiten und führst den Build aus.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram && npm install && npm run build
node bin/svgdiagram.js mcp
```

### Werkzeuge des lokalen MCP-Servers

| Werkzeug | Funktion |
| --- | --- |
| `list_diagram_designs` | Durchsucht alle 1.073 Vorlagen nach Struktur oder Kategorie. Ohne Filter blätterst du mit `offset` in Schritten von 25 durch den gesamten Katalog. |
| `get_diagram_design` | Liefert das genaue `parameterSchema`, Hinweise zum Formulieren, die Optionen und ein lauffähiges Beispiel. |
| `find_diagram_icons` | Findet die IDs unterstützter Tabler-Icons und Markenlogos aus `thesvg-color`. |
| `render_diagram` | Rendert lokal ein SVG. Mit `outPath` schreibt das Werkzeug die Datei direkt auf die Festplatte, ohne den SVG-Quelltext in den Kontext des Agenten zu laden. |

Mit `get_diagram_design` in MCP, `getDesign` im JS-SDK oder `design` in der CLI erhältst du die Vorlagendetails. `example` enthält bearbeitbare Beispieldaten in der gewählten Sprache. In `guidance` stehen englische Schreibhinweise für den Agenten. Füge bei `design` nach der Vorlagen-ID `--example` hinzu, um nur die Beispieldaten auszugeben.

## Agent Skill

Der mitgelieferte Skill verwendet die lokale CLI. Sobald beide installiert sind, kannst du offline arbeiten. Der Skill speichert die SVG-Datei auf deinem Rechner, ohne einen Bearbeitungslink zu erstellen. Der separate Skill [svgdiagram-skill](https://github.com/tonyzedginidze/svgdiagram-skill/blob/main/docs/de.md) sendet Diagramminhalte an svgdiagram.ai und kann einen Bearbeitungslink zurückgeben. Mit diesem Befehl installierst du den lokalen Skill.

```bash
npx skills add tonyzedginidze/svgdiagram
```

### Mit einem KI-Agenten zeichnen

Formuliere deinen Auftrag auf Deutsch. Du kannst den Dateipfad, den Diagrammtyp und den Darstellungsmodus angeben.

> Zeichne den Ablauf einer Onlinebestellung auf Deutsch. Prüfe den Bestand, bestelle fehlende Ware nach und versende die Bestellung erst nach erfolgreicher Zahlung. Bei einem Zahlungsfehler benachrichtige den Kunden. Speichere das Diagramm als bestellung.svg.

- „Zeichne die Architektur dieses Repositorys und speichere sie unter `docs/architecture.svg`.“
- „Erstelle aus diesen Versionshinweisen eine SVG-Zeitachse im dunklen Modus.“
- „Vergleiche unsere drei Optionen für die Bereitstellung in einer übersichtlichen Matrix.“

## CLI

Mit `npx svgdiagram-ai search --language de` blätterst du durch die gesamte Bibliothek. Die Empfehlungen stehen am Anfang. Jede Seite enthält bis zu 25 Vorlagen. Mit `npx svgdiagram-ai search --language de --offset 25` siehst du die Vorlagen 26 bis 50. Gib für die nächste Seite `--offset 50` an.

Suche nach einer Struktur oder Kategorie und prüfe anschließend Schema und Optionen. Die folgenden Befehle erstellen eine Datei `content.json`, die du vor dem Rendern der Architektur anpassen kannst.

```bash
# 1. Nach Struktur suchen oder nach Kategorie filtern
npx svgdiagram-ai search "Schichtenarchitektur" --language de
npx svgdiagram-ai search --category timeline --language de

# 2. Vorlage prüfen und die Beispielparameter speichern
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language de
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language de --example > content.json

# 3. IDs für Icons und Markenlogos finden
npx svgdiagram-ai icons postgresql --language de

# 4. SVG im dunklen Modus speichern
npx svgdiagram-ai render architecture-layered-bands-logo-service-cards \
  --language de \
  --parameters content.json \
  --style clean \
  --appearance dark \
  --out docs/architecture.svg
```

- Mit `--parameters -` liest du das JSON von der Standardeingabe ein. Mit `--out -` schreibst du das SVG auf die Standardausgabe.
- Mit `--title` und `--caption` legst du Titel und Bildunterschrift fest. Für `--font` stehen `inter`, `source-sans-3`, `archivo` und `barlow-condensed` zur Auswahl.
- Probiere `--palette "#2563eb,#0ea5e9,#10b981"` und `--background transparent` aus. Für den Hintergrund kannst du auch eine Farbe im Format `#RRGGBB` angeben.
- Übergib die Optionen der Vorlage mit `--options` als JSON-Objekt. Verwende die von `icons` zurückgegebenen IDs, etwa `thesvg-color:postgresql`.

## JavaScript-SDK

Nutze `svgdiagram-ai` in Dokumentationsprojekten mit VitePress, Docusaurus, Astro oder Next.js und in CI-Jobs. So kannst du deine Diagramme als JSON in Git versionieren und beim Build als SVG erzeugen. Speichere die Beispiele jeweils in einer eigenen `.mjs`-Datei und führe sie mit Node.js aus.

### In JavaScript bearbeiten

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "de";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "Wöchentlich anpassbare Menüs";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("brightside.svg", svg, "utf8");
```

### Architektur suchen und rendern

Mit `listDesigns({ language: "de", offset: 25 })` erhältst du die zweite Seite des Katalogs. Die Funktion gibt in `designs` die aktuelle Seite und in `total` die Zahl der Treffer über alle Seiten zurück. Der Standardwert für `limit` ist 25, der Höchstwert 200.

```js
import { writeFile } from "node:fs/promises";
import { getDesign, listDesigns, renderDiagram } from "svgdiagram-ai";

const language = "de";
const { designs } = await listDesigns({ language, query: "Schichtenarchitektur" });
if (!designs.length) throw new Error("Keine passende Vorlage gefunden.");
const design = designs[0].id;
const { example } = await getDesign(design, { language });

const { svg, width, height, repairs } = await renderDiagram({
  design,
  language,
  parameters: example,
  style: "clean",
  appearance: "light",
  font: "inter",
  palette: ["#2563eb", "#0ea5e9", "#10b981"],
});

await writeFile("architecture.svg", svg, "utf8");
console.log(`SVG erstellt (${width} × ${height})`);
if (repairs.length) console.warn(repairs);
```

## Mitwirken

Pull Requests für neue Vorlagen, Layoutbausteine und Fehlerkorrekturen sind willkommen. Jede Vorlage ist eine SVG-Komponente in React auf Basis von `svgdiagram-ai/kit` mit einem strengen JSON-Schema und festen, reproduzierbaren Testdaten.

Führe die folgenden Befehle im Stammverzeichnis des geklonten Repositorys aus. Ersetze `architecture-layered-bands-logo-service-cards` durch die ID deiner eigenen Vorlage, wenn du diese prüfen möchtest.

```bash
npm install
npm run build
npm run check -- architecture-layered-bands-logo-service-cards --language de
```

Der Test prüft die Vorgaben des Schemas und rendert alle Testdaten in beiden Modi mit allen vier Schriftarten. Die vollständigen Anforderungen findest du im [Leitfaden für Beiträge](./de/contributing.md) und im [Verzeichnis der Feld- und Optionsnamen](./de/vocabulary.md).

## Webeditor und Erweiterungen

Im [Webeditor](https://svgdiagram.ai/de) kannst du alle 1.073 Vorlagen durchsuchen, von Hand bearbeiten und als SVG oder PNG herunterladen. Das geht kostenlos, ohne Installation und ohne Konto.

Um Text in Pfade umzuwandeln, melde dich an und wähle im Vorlageneditor **Im Arbeitsbereich speichern** (auf kleinen Bildschirmen **Speichern**). Wähle im Arbeitsbereich **Export → Outlined SVG**. In der heruntergeladenen Datei sehen die Buchstaben genauso aus, lassen sich aber nicht mehr als Text bearbeiten. Mit einem Konto kannst du für [1 Credit](https://docs.svgdiagram.ai/de/errors/) auch ein individuelles Diagramm ohne Vorlage von der KI erstellen lassen.

- In [VS Code](https://marketplace.visualstudio.com/items?itemName=boringdystopia.svgdiagram) fügst du SVG-Diagramme neben deinen Markdown-Dateien ein und bearbeitest sie dort.
- In [Obsidian](https://community.obsidian.md/plugins/svgdiagram) durchsuchst du Vorlagen und bettest SVGs direkt in deinen Vault ein.
- In [Figma](https://www.figma.com/community/plugin/1690874167414800723) fügst du bearbeitbare Vektordiagramme direkt auf der Arbeitsfläche ein.
- In [ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6acfd788f49081918070f7044438cf0b) kannst du Vorlagen durchsuchen und im Chat Diagramme rendern.
- Die [Windows-App](https://apps.microsoft.com/detail/9NL4T562L661) bietet Offline-Vorlagen, Layouts für Tabellendaten und den Export als SVG, PNG oder PDF.
- Mit den Erweiterungen für [Chrome](https://chromewebstore.google.com/detail/svg-diagram/fbdcpmiendmdmhnikebjkcncmdlngehh) und [Microsoft Edge](https://microsoftedge.microsoft.com/addons/detail/svg-diagram/fbhlknblfbhepagamdobmjjjfbhnhmee) kannst du Vorlagen direkt im Browser durchsuchen und SVGs speichern.

## Lizenz

Die Software und ihre Vorlagen stehen unter der [GNU AGPL-3.0](../LICENSE).

**Die erzeugten Diagramme gehören dir.** Die zusätzliche Erlaubnis nach Abschnitt 7 der [Lizenz](../LICENSE) stellt klar, dass mit deinen Inhalten erzeugte Diagramme, darunter SVG- und PNG-Dateien, keine abgeleiteten Werke der Software oder ihrer Vorlagen sind. Du darfst sie für private und kommerzielle Zwecke frei verwenden, ändern und weitergeben, ohne Pflicht zur Namensnennung und ohne Copyleft-Verpflichtungen.
