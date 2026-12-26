# Diagrammen tekenen met SVG Diagram

[English](../README.md) · [简体中文](./zh-Hans.md) · [Deutsch](./de.md) · [Español](./es.md) · [Français](./fr.md) · [Português (Brasil)](./pt-BR.md) · [日本語](./ja.md) · [Bahasa Indonesia](./id.md) · [繁體中文](./zh-Hant.md) · [Tiếng Việt](./vi.md) · [한국어](./ko.md) · [Italiano](./it.md) · **Nederlands** · [Türkçe](./tr.md) · [Polski](./pl.md)

[API-documentatie](https://docs.svgdiagram.ai/nl/templates/) · [Licentie](../LICENSE) · [Bijdragen](./nl/contributing.md) · [Namen van velden en opties](./nl/vocabulary.md)

**1.073 SVG-sjablonen in 27 categorieën.** Je AI-agent kiest een indeling en levert de gegevens aan als JSON. De lokale renderer maakt er een zelfstandig vectordiagram van met ingesloten lettertypen.

[Waarom SVG Diagram?](#waarom-svg-diagram) · [Lokaal een SVG maken](#lokaal-een-svg-maken) · [Talen en voorbeelden](#talen-en-voorbeelden) · [Sjablonengalerij](#sjablonengalerij) · [MCP instellen](#mcp-instellen) · [Skill voor je agent](#skill-voor-je-agent) · [CLI](#cli) · [JavaScript SDK](#javascript-sdk) · [Bijdragen](#bijdragen) · [Webeditor en integraties](#webeditor-en-integraties) · [Licentie](#licentie)

## Waarom SVG Diagram?

Een programmeeragent kan je repository lezen en de architectuur beschrijven. Als je zelf een SVG schrijft of een [Mermaid-diagram](https://svgdiagram.ai/nl/agents#difference-title) klaarmaakt voor publicatie, moet je ook de positie van de onderdelen, de tussenruimte en de regelafbrekingen bepalen. SVG Diagram meet elk label in het gekozen lettertype en plaatst het automatisch. Met dezelfde inhoud en instellingen krijg je steeds hetzelfde diagram.

- De **sjablonen** omvatten systeemarchitecturen, isometrische weergaven, stroomdiagrammen, tijdlijnen, roadmaps, matrices, grafieken, trechters, cycli, organogrammen, mindmaps, vergelijkingen, anatomische illustraties en kaarten.
- De CLI, de MCP-server met stdio, de agentskill en de JavaScript SDK werken na installatie **lokaal**. Voor het renderen heb je geen netwerkverbinding, API-sleutel of headless browser nodig.
- De renderer meet de tekst in **Inter, Source Sans 3, Archivo of Barlow Condensed** en sluit alleen de gebruikte tekens in als WOFF2. Kies pictogrammen van Tabler of originele merklogo's uit `thesvg-color`.
- Kies `clean`, `mono` of `color` in de lichte of donkere modus. Je kunt een kleurenpalet met hexadecimale codes instellen en het diagram exporteren met een transparante achtergrond.

Werk je liever in de browser? [Bekijk, bewerk en download een SVG of PNG](https://svgdiagram.ai/nl). Dat kan gratis, zonder account of installatie.

## Lokaal een SVG maken

Probeer de SWOT-analyse van Brightside, een start-up die maaltijdboxen levert. Vervang een sterk punt door je eigen observatie en vergelijk de sterke en zwakke punten, kansen en bedreigingen.

[Dit voorbeeld bewerken](https://svgdiagram.ai/nl/edit/swot-quadrant-letter-badges-bullets) · [Alle sjablonen](https://svgdiagram.ai/nl/templates) · [Alle voorbeelden als één ZIP-bestand downloaden](https://svgdiagram.ai/rest/v1/designs/pack.zip?language=nl)

<a href="https://svgdiagram.ai/nl/edit/swot-quadrant-letter-badges-bullets"><img src="https://svgdiagram.ai/examples/nl/swot-quadrant-letter-badges-bullets.webp" width="460" alt="De SWOT-matrix toont de sterke en zwakke punten, kansen en bedreigingen van Brightside." /></a>

Gebruik **Node.js 22 of hoger** voor de installatie. De renderer werkt ook met Node.js 20.6 of hoger en Bun. Als npm de vereiste versies van de runtime strikt controleert, vereist een van de afhankelijkheden Node.js 22.

Installeer de meertalige versie in de map waarin je de CLI gaat uitvoeren of de SDK gaat importeren. Probeer de lokale zoekfunctie en sla vervolgens de SWOT-analyse op als JSON en SVG.

Met de optie `--allow-remote=root` mag npm voor deze opdracht directe afhankelijkheden via een URL ophalen. Controleer eerst de URL's in je project. Gebruik in npm 12 de opdracht `npm ci --allow-remote=root` voor een schone installatie vanuit het lockbestand.

```bash
npm install --allow-remote=root https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz
npx svgdiagram-ai search "Stroomschema" --language nl
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language nl --example > brightside.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language nl --parameters brightside.json --out brightside.svg
```

Open `brightside.svg` in je browser. Wijzig `strengths.points[0]` in `brightside.json`, sla het bestand op in UTF-8 en voer de laatste opdracht opnieuw uit. Met `--example` krijg je alleen de gegevens. Zonder die optie toont `design` ook `parameterSchema`, de limieten per veld, schrijfinstructies en de opties van het sjabloon.

## Talen en voorbeelden

Elk sjabloon heeft in alle 15 talen een titel, een voorvertoning, een bewerkbaar voorbeeld en een downloadbare SVG. Je kunt in elk van de volgende talen zoeken.

| Taal | Code |
| --- | --- |
| English | `en` |
| 简体中文 | `zh-Hans` |
| Deutsch | `de` |
| Español | `es` |
| Français | `fr` |
| Português (Brasil) | `pt-BR` |
| 日本語 | `ja` |
| Bahasa Indonesia | `id` |
| 繁體中文 | `zh-Hant` |
| Tiếng Việt | `vi` |
| 한국어 | `ko` |
| Italiano | `it` |
| Nederlands | `nl` |
| Türkçe | `tr` |
| Polski | `pl` |

- Gebruik `--language nl` in de CLI en `language: "nl"` in de SDK of via MCP. Gebruik dezelfde taalcode voor het zoeken, het ophalen van sjabloongegevens en het renderen. De SDK exporteert `DIAGRAM_LANGUAGES`, `LANGUAGE_TAGS` en `LOCALIZED_DESIGNS`.
- Gebruik in `design.options` voor elke optie de tekst van `option.label` en voor elke keuze `option.choiceLabels?.[value] ?? value`. Stuur bij het renderen de oorspronkelijke sleutels en de waarden uit `choices` mee.
- De taal bepaalt de catalogustekst, voorbeelden, ingebouwde labels, datum- en getalnotatie en regionale tekenvormen. Je eigen tekst blijft in de oorspronkelijke taal. Laat JSON-sleutels, sjabloon-ID's, pictogram-ID's en verwijzingen tussen knooppunten intact.
- Voor Han-tekens die in meerdere talen voorkomen, kies je `zh-Hans` voor vereenvoudigd Chinees, `zh-Hant` voor traditioneel Chinees, `ja` voor Japans of `ko` voor Koreaans. Zonder taalcode herkent de renderer Japans aan kana, Koreaans aan hangul en traditioneel Chinees aan bopomofo. Bij uitsluitend Han-tekens is de standaard vereenvoudigd Chinees.
- De renderer meet de gebruikte tekens uit Noto Sans SC, TC, JP of KR en sluit ze in. Bij een niet-ondersteund teken krijg je de veldnaam en het Unicode-codepunt. Controleer `repairs` in de SDK om te zien welke symbolen zijn vervangen en welke pictogrammen zijn gecorrigeerd.

Met dank aan [KakuSVG](https://github.com/lummmmpy/KakuSVG) voor [de eerste ondersteuning van CJK-lettertypen](https://github.com/tonyzedginidze/svgdiagram/issues/1). Noto Sans SC, TC, JP en KR worden verspreid onder de [SIL Open Font License](./Noto-OFL.txt).

## Sjablonengalerij

Deze twaalf voorbeelden komen uit `library/`. Klik op een voorvertoning om het voorbeeld in de editor te openen. Neem de ID eronder letterlijk over in de CLI, MCP of de SDK.

<table>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/nl/edit/architecture-isometric-zone-platforms-service-blocks"><img src="https://svgdiagram.ai/examples/nl/architecture-isometric-zone-platforms-service-blocks.webp" alt="Isometrische platforms laten zien welke diensten van een webwinkel een verzoek verwerken." /></a><br />
      <sub><code>architecture-isometric-zone-platforms-service-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/nl/edit/architecture-layered-bands-logo-service-cards"><img src="https://svgdiagram.ai/examples/nl/architecture-layered-bands-logo-service-cards.webp" alt="Pijlen verbinden de diensten van een SaaS-platform over vier architectuurlagen." /></a><br />
      <sub><code>architecture-layered-bands-logo-service-cards</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/nl/edit/chart-isometric-prism-columns-exact-heights"><img src="https://svgdiagram.ai/examples/nl/chart-isometric-prism-columns-exact-heights.webp" alt="Isometrische kolommen vergelijken de kwartaalomzet per regio." /></a><br />
      <sub><code>chart-isometric-prism-columns-exact-heights</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/nl/edit/comparison-isometric-balance-beam-weighted-blocks"><img src="https://svgdiagram.ai/examples/nl/comparison-isometric-balance-beam-weighted-blocks.webp" alt="Een weegschaal vergelijkt de argumenten voor het zelf ontwikkelen en het inkopen van een facturatieplatform." /></a><br />
      <sub><code>comparison-isometric-balance-beam-weighted-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/nl/edit/cycle-synchronized-rings-shared-phase-seams"><img src="https://svgdiagram.ai/examples/nl/cycle-synchronized-rings-shared-phase-seams.webp" alt="Twee ringen laten zien hoe de activiteiten van klant en team in elke fase op elkaar aansluiten." /></a><br />
      <sub><code>cycle-synchronized-rings-shared-phase-seams</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/nl/edit/framework-radar-ring-quadrants-numbered-blips"><img src="https://svgdiagram.ai/examples/nl/framework-radar-ring-quadrants-numbered-blips.webp" alt="Een technologieradar verdeelt hulpmiddelen en methoden over vier kwadranten en vier ringen." /></a><br />
      <sub><code>framework-radar-ring-quadrants-numbered-blips</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/nl/edit/funnel-stacked-right-callouts"><img src="https://svgdiagram.ai/examples/nl/funnel-stacked-right-callouts.webp" alt="Een verkooptrechter toont elke stap van het eerste bezoek tot het afsluiten van een abonnement." /></a><br />
      <sub><code>funnel-stacked-right-callouts</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/nl/edit/hub-orbit-rings-icon-satellites"><img src="https://svgdiagram.ai/examples/nl/hub-orbit-rings-icon-satellites.webp" alt="De logo's van gekoppelde diensten staan in een cirkel rond Acme Workspace." /></a><br />
      <sub><code>hub-orbit-rings-icon-satellites</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/nl/edit/matrix-wave-arc-bands-scored-vendors"><img src="https://svgdiagram.ai/examples/nl/matrix-wave-arc-bands-scored-vendors.webp" alt="Gebogen banden groeperen CRM-platforms op basis van hun strategie en huidige aanbod." /></a><br />
      <sub><code>matrix-wave-arc-bands-scored-vendors</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/nl/edit/matrix-risk-likelihood-impact-graded-cells-keyed-risks"><img src="https://svgdiagram.ai/examples/nl/matrix-risk-likelihood-impact-graded-cells-keyed-risks.webp" alt="Een matrix beoordeelt de risico's van een ERP-migratie op kans en impact." /></a><br />
      <sub><code>matrix-risk-likelihood-impact-graded-cells-keyed-risks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/nl/edit/cards-landscape-category-panels-logo-tiles"><img src="https://svgdiagram.ai/examples/nl/cards-landscape-category-panels-logo-tiles.webp" alt="Vakken groeperen de logo's van toepassingen voor generatieve AI per categorie." /></a><br />
      <sub><code>cards-landscape-category-panels-logo-tiles</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/nl/edit/cycle-quarter-panels-stage-output-inner-loop"><img src="https://svgdiagram.ai/examples/nl/cycle-quarter-panels-stage-output-inner-loop.webp" alt="Vier fasen en hun resultaten tonen hoe feedback van klanten leidt tot aanpassingen in de dienstverlening." /></a><br />
      <sub><code>cycle-quarter-panels-stage-output-inner-loop</code></sub>
    </td>
  </tr>
</table>

[Alle 1.073 sjablonen in de browser bekijken](https://svgdiagram.ai/nl/templates)

## MCP instellen

De lokale MCP-server gebruikt standaardinvoer en standaarduitvoer (`stdio`). Voer na installatie van het pakket `npx svgdiagram-ai mcp` uit vanuit de projectmap of stel die opdracht in je MCP-client in.

Bij de eerste keer opstarten downloaden deze configuraties versie 0.4.0. Daarna render je lokaal, zonder account of API-sleutel. Kies de configuratie voor je client.

### Claude Code

```bash
claude mcp add svgdiagram -- npx -y --allow-remote=root --package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz svgdiagram-ai mcp
```

### Antigravity

Voeg de server toe aan `~/.gemini/config/mcp_config.json`.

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

Voeg deze sectie toe aan `~/.codex/config.toml`.

```toml
[mcp_servers.svgdiagram]
command = "npx"
args = ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
```

### VS Code

Voeg de server toe aan `.vscode/mcp.json`.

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

### De server starten vanuit de broncode

Kloon de repository, installeer de afhankelijkheden en bouw het pakket.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram && npm install && npm run build
node bin/svgdiagram.js mcp
```

### Lokale MCP-hulpmiddelen

| Hulpmiddel | Gebruik |
| --- | --- |
| `list_diagram_designs` | Doorzoek alle 1.073 sjablonen op structuur of categorie. Laat de filters weg en verhoog `offset` telkens met 25 om de pagina's achter elkaar te bekijken. |
| `get_diagram_design` | Haal het exacte `parameterSchema`, de schrijfinstructies, opties en een werkend voorbeeld op. |
| `find_diagram_icons` | Zoek de ID's van ondersteunde Tabler-pictogrammen en merklogo's uit `thesvg-color`. |
| `render_diagram` | Render lokaal een SVG. Stel `outPath` in om het bestand rechtstreeks op schijf te schrijven en de SVG-code buiten de context van de agent te houden. |

Vraag de sjabloongegevens op met `get_diagram_design` via MCP, `getDesign` in de JS SDK of `design` in de CLI. Het veld `example` bevat bewerkbare gegevens in de gekozen taal. In `guidance` staan Engelstalige schrijfinstructies voor de agent. Voeg bij `design` na de sjabloon-ID `--example` toe om alleen de voorbeeldgegevens weer te geven.

## Skill voor je agent

De meegeleverde skill gebruikt de lokale CLI. Na installatie van beide kun je offline werken. De skill slaat de SVG op je computer op zonder een bewerkingslink aan te maken. De afzonderlijke [svgdiagram-skill](https://github.com/tonyzedginidze/svgdiagram-skill/blob/main/docs/nl.md) stuurt de inhoud van het diagram naar svgdiagram.ai en kan een bewerkingslink teruggeven. Voer de volgende opdracht uit om de lokale skill te installeren.

```bash
npx skills add tonyzedginidze/svgdiagram
```

### Je agent om een diagram vragen

Schrijf je verzoek in je eigen taal. Je kunt het bestandspad, het soort diagram en de weergave opgeven.

> Teken een stroomdiagram voor een online bestelling. Controleer de voorraad, bestel ontbrekende artikelen bij en verzend de bestelling pas na een geslaagde betaling. Breng de klant op de hoogte als de betaling mislukt. Sla het diagram op als `order.svg`.

- Teken de architectuur van deze repository en sla het diagram op in `docs/architecture.svg`.
- Zet deze releaseopmerkingen om in een tijdlijn in donkere modus en sla die op als SVG.
- Vergelijk onze drie opties voor de uitrol in een matrix.

## CLI

Voer `npx svgdiagram-ai search --language nl` uit om alle sjablonen te bekijken, met de uitgelichte sjablonen voorop. Elke pagina bevat maximaal 25 sjablonen. Gebruik `npx svgdiagram-ai search --language nl --offset 25` voor sjablonen 26 tot en met 50. Geef voor de volgende pagina `--offset 50` op.

Zoek op structuur of categorie en controleer het schema en de opties. De volgende opdrachten maken `content.json` aan. Je kunt dit bestand bewerken voordat je het architectuurdiagram rendert.

```bash
# 1. Zoek op structuur of filter op categorie
npx svgdiagram-ai search "Systeemarchitectuur" --language nl
npx svgdiagram-ai search --category timeline --language nl

# 2. Bekijk het sjabloon en sla de voorbeeldparameters op
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language nl
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language nl --example > content.json

# 3. Zoek de ID's van pictogrammen en merklogo's
npx svgdiagram-ai icons postgresql --language nl

# 4. Sla de SVG op in de donkere modus
npx svgdiagram-ai render architecture-layered-bands-logo-service-cards \
  --language nl \
  --parameters content.json \
  --style clean \
  --appearance dark \
  --out docs/architecture.svg
```

- Lees JSON uit de standaardinvoer met `--parameters -`. Schrijf de SVG naar de standaarduitvoer met `--out -`.
- Stel de titel en het bijschrift in met `--title` en `--caption`. Kies met `--font` uit `inter`, `source-sans-3`, `archivo` en `barlow-condensed`.
- Probeer `--palette "#2563eb,#0ea5e9,#10b981"` en `--background transparent`. Je kunt ook een achtergrondkleur in de vorm `#RRGGBB` opgeven.
- Geef de sjabloonopties als JSON-object mee via `--options`. Gebruik de exacte ID's die `icons` teruggeeft, zoals `thesvg-color:postgresql`.

## JavaScript SDK

Gebruik `svgdiagram-ai` in documentatieprojecten met VitePress, Docusaurus, Astro of Next.js, of in je CI-pijplijn. Houd de inhoud van je diagrammen als JSON bij in Git en maak de SVG's tijdens het bouwen. Sla elk voorbeeld op in een eigen `.mjs`-bestand en voer dat uit met Node.js.

### Een voorbeeld in JavaScript bewerken

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "nl";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "Aanpasbare weekmenu’s";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("brightside.svg", svg, "utf8");
```

### Een architectuurdiagram zoeken en renderen

Gebruik `listDesigns({ language: "nl", offset: 25 })` voor de tweede pagina van de catalogus. De functie geeft de huidige pagina terug in `designs` en het aantal overeenkomsten op alle pagina's samen in `total`. De standaardwaarde van `limit` is 25 en het maximum is 200.

```js
import { writeFile } from "node:fs/promises";
import { getDesign, listDesigns, renderDiagram } from "svgdiagram-ai";

const language = "nl";
const { designs } = await listDesigns({ language, query: "Systeemarchitectuur" });
if (!designs.length) throw new Error("Geen passend sjabloon gevonden.");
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
console.log({ width, height });
if (repairs.length) console.warn(repairs);
```

## Bijdragen

Pull requests voor nieuwe sjablonen, onderdelen van de indeling en bugfixes zijn welkom. Elk sjabloon bestaat uit een React-component voor SVG op basis van `svgdiagram-ai/kit`, een strikt JSON-schema en reproduceerbare testgegevens.

Voer deze opdrachten uit in de hoofdmap van je lokale kopie van de repository. Vervang `architecture-layered-bands-logo-service-cards` door de ID van je sjabloon om je eigen werk te testen.

```bash
npm install
npm run build
npm run check -- architecture-layered-bands-logo-service-cards --language nl
```

De controle valideert het schema en rendert elk testbestand in beide modi met alle vier de lettertypen. In de [handleiding voor bijdragers](./nl/contributing.md) en de [lijst met veld- en optienamen](./nl/vocabulary.md) staan alle vereisten.

## Webeditor en integraties

In de [webeditor](https://svgdiagram.ai/nl) kun je alle 1.073 sjablonen bekijken, de inhoud aanpassen en SVG- of PNG-bestanden downloaden. Je hebt geen installatie of account nodig en het gebruik is gratis.

Om tekst om te zetten naar paden, meld je je aan en sla je het diagram vanuit de sjablooneditor op in je werkruimte. Kies in de werkruimte **Export → Outlined SVG**. Zo behouden letters hun vorm als je het bestand in andere apps opent. Je kunt ze daarna niet meer als tekst bewerken. Met een account kun je ook voor [één credit](https://docs.svgdiagram.ai/nl/errors/) door AI een eigen diagram zonder sjabloon laten maken.

- Voeg in [VS Code](https://marketplace.visualstudio.com/items?itemName=boringdystopia.svgdiagram) SVG-diagrammen toe naast je Markdown-bestanden en bewerk ze daar.
- Bekijk sjablonen en voeg SVG's rechtstreeks in je [Obsidian](https://community.obsidian.md/plugins/svgdiagram)-kluis in.
- Plaats bewerkbare vectordiagrammen op het canvas in [Figma](https://www.figma.com/community/plugin/1690874167414800723).
- Bekijk sjablonen en render diagrammen tijdens een gesprek met [ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6acfd788f49081918070f7044438cf0b).
- De [Windows-app](https://apps.microsoft.com/detail/9NL4T562L661) biedt offline sjablonen, indelingen voor tabelgegevens en export naar SVG, PNG en PDF.
- Bekijk sjablonen in je browser en sla SVG's op met de extensies voor [Chrome](https://chromewebstore.google.com/detail/svg-diagram/fbdcpmiendmdmhnikebjkcncmdlngehh) en [Microsoft Edge](https://microsoftedge.microsoft.com/addons/detail/svg-diagram/fbhlknblfbhepagamdobmjjjfbhnhmee).

## Licentie

De software en de bijbehorende sjablonen vallen onder de [GNU AGPL-3.0](../LICENSE).

**De diagrammen die je maakt zijn van jou.** De aanvullende toestemming in artikel 7 van de [licentie](../LICENSE) verduidelijkt dat diagrammen die je met je eigen inhoud genereert, inclusief SVG's en PNG's, geen afgeleide werken van de software of de sjablonen zijn. Je mag ze vrij gebruiken, aanpassen en verspreiden voor persoonlijke en commerciële doeleinden, zonder naamsvermelding of copyleftverplichtingen.
