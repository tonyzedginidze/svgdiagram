# Disegnare diagrammi con SVG Diagram

[English](../README.md) · [简体中文](./zh-Hans.md) · [Deutsch](./de.md) · [Español](./es.md) · [Français](./fr.md) · [Português (Brasil)](./pt-BR.md) · [日本語](./ja.md) · [Bahasa Indonesia](./id.md) · [繁體中文](./zh-Hant.md) · [Tiếng Việt](./vi.md) · [한국어](./ko.md) · **Italiano** · [Nederlands](./nl.md) · [Türkçe](./tr.md) · [Polski](./pl.md)

[Documentazione dell’API](https://docs.svgdiagram.ai/it/templates/) · [Licenza](../LICENSE) · [Come contribuire](./it/contributing.md) · [Nomi dei campi e delle opzioni](./it/vocabulary.md)

**1073 modelli SVG in 27 categorie.** Il tuo agente IA sceglie una disposizione e fornisce i dati in formato JSON. Il motore di rendering locale crea un diagramma vettoriale autonomo con i caratteri incorporati.

[Perché SVG Diagram?](#perché-svg-diagram) · [Creare un SVG in locale](#creare-un-svg-in-locale) · [Lingue ed esempi](#lingue-ed-esempi) · [Galleria dei modelli](#galleria-dei-modelli) · [Configurare MCP](#configurare-mcp) · [Skill per agenti](#skill-per-agenti) · [CLI](#cli) · [JavaScript SDK](#javascript-sdk) · [Come contribuire](#come-contribuire) · [Editor web e integrazioni](#editor-web-e-integrazioni) · [Licenza](#licenza)

## Perché SVG Diagram?

Un agente di programmazione può leggere il tuo repository e descriverne l’architettura. Se scrivi a mano un SVG o prepari un [diagramma Mermaid](https://svgdiagram.ai/it/agents#difference-title) per la pubblicazione, devi anche scegliere la posizione degli elementi, la spaziatura e i punti in cui andare a capo. SVG Diagram misura ogni etichetta con il carattere effettivamente utilizzato e la posiziona in automatico. A parità di contenuti e impostazioni ottieni sempre lo stesso diagramma.

- Tra i **modelli** trovi architetture di sistema, viste isometriche, diagrammi di flusso, linee temporali, piani di sviluppo, matrici, grafici, imbuti, cicli, organigrammi, mappe mentali, confronti, diagrammi anatomici e mappe geografiche.
- Dopo l’installazione, la CLI, il server MCP con trasporto stdio, la skill per agenti e l’SDK JavaScript funzionano **in locale**. Per il rendering non servono una connessione di rete, una chiave API o un browser senza interfaccia grafica.
- Il motore misura il testo in **Inter, Source Sans 3, Archivo o Barlow Condensed** e incorpora in formato WOFF2 solo i glifi utilizzati. Puoi scegliere le icone Tabler o i loghi originali dei marchi dalla raccolta `thesvg-color`.
- Scegli `clean`, `mono` o `color` in modalità chiara o scura. Puoi impostare una tavolozza con colori in formato esadecimale ed esportare il diagramma con lo sfondo trasparente.

Preferisci lavorare nel browser? [Sfoglia i modelli, modificali e scarica un SVG o un PNG](https://svgdiagram.ai/it) gratis, senza account né installazione.

## Creare un SVG in locale

Prova l’analisi SWOT di Brightside, una startup che vende kit per la preparazione dei pasti. Sostituisci un punto di forza con una tua osservazione e confronta punti di forza, punti deboli, opportunità e minacce.

[Modifica questo esempio](https://svgdiagram.ai/it/edit/swot-quadrant-letter-badges-bullets) · [Tutti i modelli](https://svgdiagram.ai/it/templates) · [Scarica tutti gli esempi in un unico file ZIP](https://svgdiagram.ai/rest/v1/designs/pack.zip?language=it)

<a href="https://svgdiagram.ai/it/edit/swot-quadrant-letter-badges-bullets"><img src="https://svgdiagram.ai/examples/it/swot-quadrant-letter-badges-bullets.webp" width="460" alt="La matrice SWOT mostra i punti di forza, i punti deboli, le opportunità e le minacce per Brightside." /></a>

Per l’installazione usa **Node.js 22 o una versione successiva**. Il motore di rendering funziona anche con Node.js 20.6 o versioni successive e con Bun. Quando npm applica controlli rigorosi sulle versioni dell’ambiente di esecuzione, una delle dipendenze richiede Node.js 22.

Installa la versione multilingue nella cartella da cui eseguirai la CLI o importerai l’SDK. Prova la ricerca locale e poi salva l’analisi SWOT in formato JSON e SVG.

L’opzione `--allow-remote=root` consente a npm di scaricare le dipendenze dirette specificate tramite URL per questo comando. Prima controlla gli URL nel tuo progetto. Con npm 12 usa `npm ci --allow-remote=root` per un’installazione pulita a partire dal file di blocco delle dipendenze.

```bash
npm install --allow-remote=root https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz
npx svgdiagram-ai search "Diagramma di flusso" --language it
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language it --example > brightside.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language it --parameters brightside.json --out brightside.svg
```

Apri `brightside.svg` nel browser. Modifica `strengths.points[0]` in `brightside.json`, salva il file in UTF-8 ed esegui di nuovo l’ultimo comando. Con `--example` ottieni solo i dati. Senza questa opzione `design` mostra anche `parameterSchema`, i limiti dei campi, le indicazioni per scrivere il testo e le opzioni del modello.

## Lingue ed esempi

Ogni modello ha un titolo, un’anteprima, un esempio modificabile e un file SVG da scaricare in tutte le 15 lingue. Puoi effettuare ricerche in una qualsiasi delle lingue riportate di seguito.

| Lingua | Codice |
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

- Usa `--language it` nella CLI e `language: "it"` nell’SDK o con MCP. Mantieni lo stesso codice per la ricerca, i dettagli del modello e il rendering. L’SDK esporta `DIAGRAM_LANGUAGES`, `LANGUAGE_TAGS` e `LOCALIZED_DESIGNS`.
- In `design.options` mostra `option.label` per ogni opzione e `option.choiceLabels?.[value] ?? value` per ogni scelta. Per il rendering invia le chiavi originali e i valori presenti in `choices`.
- La lingua determina il testo del catalogo, gli esempi, le etichette integrate, il formato di date e numeri e le varianti regionali dei glifi. Il tuo testo rimane nella lingua originale. Mantieni inalterate le chiavi JSON, gli ID dei modelli e delle icone e i riferimenti tra i nodi.
- Per i caratteri Han condivisi da più lingue scegli `zh-Hans` per il cinese semplificato, `zh-Hant` per il cinese tradizionale, `ja` per il giapponese o `ko` per il coreano. Se non specifichi la lingua, il motore riconosce il giapponese dai kana, il coreano dall’hangul e il cinese tradizionale dal bopomofo. Se ci sono solo caratteri Han, il motore usa il cinese semplificato.
- Il motore misura e incorpora i glifi di Noto Sans SC, TC, JP o KR utilizzati dal tuo testo. Se un carattere non è supportato, segnala il nome del campo e il punto di codice Unicode. Controlla `repairs` nell’SDK per vedere i simboli sostituiti e le icone corrette.

Grazie a [KakuSVG](https://github.com/lummmmpy/KakuSVG) per il [lavoro iniziale sui caratteri CJK](https://github.com/tonyzedginidze/svgdiagram/issues/1). Noto Sans SC, TC, JP e KR sono distribuiti con licenza [SIL Open Font License](./Noto-OFL.txt).

## Galleria dei modelli

Questi dodici esempi provengono da `library/`. Seleziona un’anteprima per aprirla nell’editor. Nella CLI, in MCP o nell’SDK usa l’ID riportato sotto l’anteprima senza modificarlo.

<table>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/it/edit/architecture-isometric-zone-platforms-service-blocks"><img src="https://svgdiagram.ai/examples/it/architecture-isometric-zone-platforms-service-blocks.webp" alt="Piattaforme isometriche tracciano il percorso di una richiesta tra i servizi di un negozio online." /></a><br />
      <sub><code>architecture-isometric-zone-platforms-service-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/it/edit/architecture-layered-bands-logo-service-cards"><img src="https://svgdiagram.ai/examples/it/architecture-layered-bands-logo-service-cards.webp" alt="Le frecce collegano i servizi di una piattaforma SaaS distribuiti su quattro livelli architetturali." /></a><br />
      <sub><code>architecture-layered-bands-logo-service-cards</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/it/edit/chart-isometric-prism-columns-exact-heights"><img src="https://svgdiagram.ai/examples/it/chart-isometric-prism-columns-exact-heights.webp" alt="Le colonne isometriche confrontano i ricavi trimestrali per regione." /></a><br />
      <sub><code>chart-isometric-prism-columns-exact-heights</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/it/edit/comparison-isometric-balance-beam-weighted-blocks"><img src="https://svgdiagram.ai/examples/it/comparison-isometric-balance-beam-weighted-blocks.webp" alt="Una bilancia mette a confronto i motivi per sviluppare una piattaforma di fatturazione o acquistarne una." /></a><br />
      <sub><code>comparison-isometric-balance-beam-weighted-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/it/edit/cycle-synchronized-rings-shared-phase-seams"><img src="https://svgdiagram.ai/examples/it/cycle-synchronized-rings-shared-phase-seams.webp" alt="Due anelli mostrano come si coordinano le attività del cliente e del team in ogni fase." /></a><br />
      <sub><code>cycle-synchronized-rings-shared-phase-seams</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/it/edit/framework-radar-ring-quadrants-numbered-blips"><img src="https://svgdiagram.ai/examples/it/framework-radar-ring-quadrants-numbered-blips.webp" alt="Un radar tecnologico dispone strumenti e metodi in quattro quadranti e quattro anelli." /></a><br />
      <sub><code>framework-radar-ring-quadrants-numbered-blips</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/it/edit/funnel-stacked-right-callouts"><img src="https://svgdiagram.ai/examples/it/funnel-stacked-right-callouts.webp" alt="Un imbuto di vendita illustra le tappe dalla prima visita alla sottoscrizione di un abbonamento." /></a><br />
      <sub><code>funnel-stacked-right-callouts</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/it/edit/hub-orbit-rings-icon-satellites"><img src="https://svgdiagram.ai/examples/it/hub-orbit-rings-icon-satellites.webp" alt="I loghi dei servizi collegati sono disposti attorno ad Acme Workspace." /></a><br />
      <sub><code>hub-orbit-rings-icon-satellites</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/it/edit/matrix-wave-arc-bands-scored-vendors"><img src="https://svgdiagram.ai/examples/it/matrix-wave-arc-bands-scored-vendors.webp" alt="Fasce curve raggruppano le piattaforme CRM per strategia e offerta attuale." /></a><br />
      <sub><code>matrix-wave-arc-bands-scored-vendors</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/it/edit/matrix-risk-likelihood-impact-graded-cells-keyed-risks"><img src="https://svgdiagram.ai/examples/it/matrix-risk-likelihood-impact-graded-cells-keyed-risks.webp" alt="Una matrice valuta i rischi della migrazione ERP in base alla probabilità e all’impatto." /></a><br />
      <sub><code>matrix-risk-likelihood-impact-graded-cells-keyed-risks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/it/edit/cards-landscape-category-panels-logo-tiles"><img src="https://svgdiagram.ai/examples/it/cards-landscape-category-panels-logo-tiles.webp" alt="I riquadri raggruppano per categoria i loghi delle applicazioni di IA generativa." /></a><br />
      <sub><code>cards-landscape-category-panels-logo-tiles</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/it/edit/cycle-quarter-panels-stage-output-inner-loop"><img src="https://svgdiagram.ai/examples/it/cycle-quarter-panels-stage-output-inner-loop.webp" alt="Quattro fasi e i relativi risultati mostrano come i commenti dei clienti portino a modifiche del servizio." /></a><br />
      <sub><code>cycle-quarter-panels-stage-output-inner-loop</code></sub>
    </td>
  </tr>
</table>

[Sfoglia tutti i 1073 modelli nel browser](https://svgdiagram.ai/it/templates)

## Configurare MCP

Il server MCP locale usa i flussi standard di ingresso e uscita (`stdio`). Dopo aver installato il pacchetto, esegui `npx svgdiagram-ai mcp` dalla cartella del progetto o configura il comando nel client MCP.

Al primo avvio queste configurazioni scaricano la versione 0.4.0. Il rendering avviene poi in locale, senza account né chiave API. Scegli la configurazione per il tuo client.

### Claude Code

```bash
claude mcp add svgdiagram -- npx -y --allow-remote=root --package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz svgdiagram-ai mcp
```

### Antigravity

Aggiungi il server a `~/.gemini/config/mcp_config.json`.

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

Aggiungi questa sezione a `~/.codex/config.toml`.

```toml
[mcp_servers.svgdiagram]
command = "npx"
args = ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
```

### VS Code

Aggiungi il server a `.vscode/mcp.json`.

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

### Avviare il server dal codice sorgente

Clona il repository, installa le dipendenze e compila il pacchetto.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram && npm install && npm run build
node bin/svgdiagram.js mcp
```

### Strumenti MCP locali

| Strumento | Funzione |
| --- | --- |
| `list_diagram_designs` | Cerca tra tutti i 1073 modelli per struttura o categoria. Per sfogliare le pagine, ometti i filtri e aumenta `offset` di 25 alla volta. |
| `get_diagram_design` | Ottieni lo schema `parameterSchema` esatto, le indicazioni per scrivere il testo, le opzioni e un esempio funzionante. |
| `find_diagram_icons` | Trova gli ID delle icone Tabler supportate e dei loghi dei marchi disponibili in `thesvg-color`. |
| `render_diagram` | Crea un SVG in locale. Imposta `outPath` per scrivere il file direttamente su disco ed evitare di inserire il codice SVG nel contesto dell’agente. |

Consulta i dettagli del modello con `get_diagram_design` tramite MCP, `getDesign` nell’SDK JS o `design` nella CLI. Il campo `example` contiene dati modificabili nella lingua scelta. Il campo `guidance` contiene le istruzioni di scrittura in inglese per l’agente. Aggiungi `--example` dopo l’ID del modello nel comando `design` per stampare solo i dati di esempio.

## Skill per agenti

La skill inclusa usa la CLI locale. Dopo aver installato entrambe, puoi lavorare offline. La skill salva l’SVG sul computer senza creare un link per la modifica. La skill separata [svgdiagram-skill](https://github.com/tonyzedginidze/svgdiagram-skill/blob/main/docs/it.md) invia il contenuto del diagramma a svgdiagram.ai e può restituire un link per modificarlo. Per installare la skill locale, esegui questo comando.

```bash
npx skills add tonyzedginidze/svgdiagram
```

### Chiedere un diagramma a un agente

Scrivi la richiesta nella tua lingua. Puoi specificare il percorso del file, il tipo di diagramma e l’aspetto.

> Disegna il diagramma di flusso di un ordine online. Verifica le scorte, riordina gli articoli mancanti e spedisci solo dopo la conferma del pagamento. Se il pagamento non va a buon fine, avvisa il cliente. Salva il diagramma come `order.svg`.

- Disegna l’architettura di questo repository e salvala in `docs/architecture.svg`.
- Trasforma queste note di rilascio in una linea temporale in modalità scura in formato SVG.
- Confronta le nostre tre opzioni di distribuzione in una matrice.

## CLI

Esegui `npx svgdiagram-ai search --language it` per sfogliare tutti i modelli, partendo da quelli in evidenza. Ogni pagina contiene fino a 25 modelli. Usa `npx svgdiagram-ai search --language it --offset 25` per i modelli dal 26 al 50. Per la pagina successiva imposta `--offset 50`.

Cerca per struttura o categoria e controlla lo schema e le opzioni. I comandi seguenti creano il file `content.json`, che puoi modificare prima di generare il diagramma dell’architettura.

```bash
# 1. Cerca per struttura o filtra per categoria
npx svgdiagram-ai search "Architettura di sistema" --language it
npx svgdiagram-ai search --category timeline --language it

# 2. Esamina il modello e salva i parametri di esempio
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language it
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language it --example > content.json

# 3. Trova gli ID delle icone e dei loghi dei marchi
npx svgdiagram-ai icons postgresql --language it

# 4. Salva l’SVG in modalità scura
npx svgdiagram-ai render architecture-layered-bands-logo-service-cards \
  --language it \
  --parameters content.json \
  --style clean \
  --appearance dark \
  --out docs/architecture.svg
```

- Leggi il JSON dallo standard input con `--parameters -`. Scrivi l’SVG sullo standard output con `--out -`.
- Imposta il titolo e la didascalia con `--title` e `--caption`. Seleziona `inter`, `source-sans-3`, `archivo` o `barlow-condensed` con `--font`.
- Prova `--palette "#2563eb,#0ea5e9,#10b981"` e `--background transparent`. Puoi anche impostare il colore di sfondo in formato `#RRGGBB`.
- Passa le opzioni del modello come oggetto JSON con `--options`. Usa gli ID esatti restituiti da `icons`, ad esempio `thesvg-color:postgresql`.

## JavaScript SDK

Usa `svgdiagram-ai` nei progetti di documentazione con VitePress, Docusaurus, Astro o Next.js, oppure nella tua pipeline CI. Tieni traccia dei contenuti dei diagrammi in Git come file JSON e crea gli SVG in fase di compilazione. Salva ogni esempio in un file `.mjs` separato ed eseguilo con Node.js.

### Modificare un esempio in JavaScript

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "it";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "Menu settimanali personalizzabili";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("brightside.svg", svg, "utf8");
```

### Cercare e generare un diagramma di architettura

Usa `listDesigns({ language: "it", offset: 25 })` per la seconda pagina del catalogo. La funzione restituisce la pagina corrente in `designs` e il numero di corrispondenze su tutte le pagine in `total`. Il valore predefinito di `limit` è 25, il massimo è 200.

```js
import { writeFile } from "node:fs/promises";
import { getDesign, listDesigns, renderDiagram } from "svgdiagram-ai";

const language = "it";
const { designs } = await listDesigns({ language, query: "Architettura di sistema" });
if (!designs.length) throw new Error("Nessun modello corrispondente trovato.");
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

## Come contribuire

Accettiamo pull request per nuovi modelli, componenti di impaginazione e correzioni di errori. Ogni modello comprende un componente React SVG realizzato con `svgdiagram-ai/kit`, uno schema JSON rigoroso e dati di prova riproducibili.

Esegui questi comandi dalla cartella principale della tua copia del repository. Sostituisci `architecture-layered-bands-logo-service-cards` con l’ID del tuo modello per verificarlo.

```bash
npm install
npm run build
npm run check -- architecture-layered-bands-logo-service-cards --language it
```

Lo strumento verifica lo schema e genera ogni esempio di prova in entrambe le modalità con tutti e quattro i caratteri. Consulta la [guida per chi contribuisce](./it/contributing.md) e l’[elenco dei nomi dei campi e delle opzioni](./it/vocabulary.md) per tutti i requisiti.

## Editor web e integrazioni

Usa l’[editor web](https://svgdiagram.ai/it) per sfogliare tutti i 1073 modelli, modificare il contenuto e scaricare file SVG o PNG. Non servono installazione, account o pagamento.

Per convertire il testo in tracciati, accedi e salva il diagramma nella tua area di lavoro dall’editor dei modelli. Nell’area di lavoro scegli **Export → Outlined SVG**. In questo modo le lettere mantengono la stessa forma quando apri il file in altre app, ma non puoi più modificarle come testo. Con un account puoi anche spendere [un credito](https://docs.svgdiagram.ai/it/errors/) per far generare all’IA un diagramma personalizzato senza modello.

- Inserisci e modifica diagrammi SVG accanto ai file Markdown in [VS Code](https://marketplace.visualstudio.com/items?itemName=boringdystopia.svgdiagram).
- Sfoglia i modelli e incorpora gli SVG direttamente nel tuo archivio di [Obsidian](https://community.obsidian.md/plugins/svgdiagram).
- Inserisci diagrammi vettoriali modificabili sull’area di disegno di [Figma](https://www.figma.com/community/plugin/1690874167414800723).
- Sfoglia i modelli e genera diagrammi in una conversazione con [ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6acfd788f49081918070f7044438cf0b).
- L’[app per Windows](https://apps.microsoft.com/detail/9NL4T562L661) offre modelli offline, impaginazioni per dati tabellari ed esportazione in SVG, PNG e PDF.
- Sfoglia i modelli nel browser e salva gli SVG con le estensioni per [Chrome](https://chromewebstore.google.com/detail/svg-diagram/fbdcpmiendmdmhnikebjkcncmdlngehh) e [Microsoft Edge](https://microsoftedge.microsoft.com/addons/detail/svg-diagram/fbhlknblfbhepagamdobmjjjfbhnhmee).

## Licenza

Il software e i suoi modelli sono distribuiti con licenza [GNU AGPL-3.0](../LICENSE).

**I diagrammi che crei sono tuoi.** L’autorizzazione aggiuntiva della sezione 7 della [licenza](../LICENSE) chiarisce che i diagrammi generati a partire dai tuoi contenuti, inclusi i file SVG e PNG, non sono opere derivate dal software o dai suoi modelli. Puoi usarli, modificarli e distribuirli liberamente per scopi personali e commerciali, senza obblighi di attribuzione o di copyleft.
