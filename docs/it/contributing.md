# Contribuire a svgdiagram

[Guida principale](../it.md) · [Nomi dei campi e delle opzioni](./vocabulary.md) · [Guida in inglese](../../CONTRIBUTING.md)

Accogliamo volentieri i contributi, soprattutto nuovi modelli di diagramma, miglioramenti della disposizione degli elementi e correzioni di errori.

## Preparare l’ambiente di sviluppo

Per l’installazione usa Node.js 22 o una versione successiva. Puoi eseguire il programma anche con Node.js 20.6 o successivo oppure con Bun. Quando npm applica controlli rigorosi sulla versione del motore, una delle dipendenze richiede Node.js 22.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram
npm install
npm run test:quick
```

Per le modifiche di routine, il comando di test rapido compila il progetto e verifica i cataloghi, l’SDK, la CLI e il server MCP. Per eseguire tutti i test, lancia `npm run build` seguito da `npm test`. La suite completa esegue anche il rendering di tutti gli esempi tradotti con un massimo di due processi di lavoro e mostra l’avanzamento per lingua.

Chi gestisce il progetto può eseguire `npm run release:prepare` per compilare una volta sola, creare il pacchetto ed eseguire tutti i test sui file estratti dall’archivio. L’archivio verificato e il suo checksum SHA-256 vengono salvati in `releases/`. Usa `npm run release:publish -- --dry-run` per vedere un’anteprima del caricamento. Il comando `npm run release:publish` verifica il checksum e pubblica lo stesso archivio. Ripeti la preparazione dopo ogni modifica.

Usa React e React DOM della stessa serie di versioni. Prima di aggiornarli, esegui `NODE_ENV=production bun test test/oss.test.mjs` oltre ai test con Node. In modalità di produzione, il caricamento di React DOM 19.3.1 con Bun 1.3.8 non è riuscito. Abbiamo verificato la versione 19.2.9 con Bun 1.3.8 e 1.3.14.

## Proporre un nuovo modello di diagramma

Ogni modello ha una propria cartella in `library/<id>/`.

```text
library/<id>/
  design.json        # metadati id, title, description, usageNote, categories, sourceFile
  <id>.jsx           # componente React per il layout SVG con importazioni da "svgdiagram-ai/kit"
  stable.js          # responseSchema, validate(), systemInstruction, options, render()
  fixtures/
    canonical.json   # esempio principale funzionante mostrato da `node bin/svgdiagram.js design <id>`
    minimum.json     # numero minimo di elementi ammesso
    maximum.json     # numero massimo di elementi ammesso, con tutti i campi dello schema compilati
    long-words.json  # prova di tenuta con singoli token molto lunghi
    uneven.json      # etichette di lunghezza molto diversa tra gli elementi
    unicode.json     # caratteri latini accentati
```

### Requisiti di ogni modello

1. **Importa solo da `"react"`, `"svgdiagram-ai/kit"` e dai file nella stessa cartella.** Non importare percorsi interni di `src/` né moduli dalla rete.
2. **Usa i nomi condivisi dei campi e delle opzioni elencati in [`docs/vocabulary.md`](./vocabulary.md).**
3. **Assicurati che il testo sia misurabile e non si sovrapponga.** Per determinare la larghezza dei riquadri, misura le etichette con `measureText` e `wrapLines` di `svgdiagram-ai/kit`.
4. **Supporta i temi chiaro e scuro e tutti e 4 i caratteri inclusi.** Leggi i colori da `useTheme()`. Evita di inserire nel codice valori esadecimali adatti soltanto al tema chiaro.
5. **Rifiuta tutti gli input non validi.** La funzione `validate()` deve generare un errore per ogni violazione di `responseSchema`, inclusi `maxLength`, `minItems`, `maxItems`, `required`, `enum` e i limiti numerici.

### Localizzare un nuovo modello

I dati di prova di riferimento forniscono l’esempio inglese. Per ogni altra lingua di `src/library/diagram-languages.js`, aggiungi l’ID del modello ai file indicati sotto, nella cartella `src/library/`. Ogni indice dei titoli e ogni file di esempi localizzati deve contenere esattamente gli ID pubblicati.

- Inserisci il nome del modello in `titles/<tag>.js` e la descrizione e la nota d’uso in `descriptions/<tag>.js`.
- Inserisci il titolo tradotto dell’esempio in `example-titles/<tag>.js`. In `examples/<tag>.json` associa alla traduzione ogni stringa visibile dei dati di prova di riferimento, inclusi il titolo e i nomi dei marchi che restano invariati. Conserva le chiavi dello schema, gli ID, i dati numerici, le unità e i riferimenti.
- Aggiungi i nuovi nomi dei campi e le etichette delle opzioni e delle scelte a `fields/<tag>.js`. Usa `labels/<tag>.js` per le annotazioni predefinite e traducile prima di misurare il testo. Lascia invariato il testo inserito dall’utente.

### Aggiungere una lingua

- Aggiungi il tag e il nome visualizzato a `src/library/diagram-languages.js`. Crea i file del catalogo descritti sopra per ogni modello pubblicato. Usa lo stesso tag nei nomi dei file e per `--language`.
- Aggiungi i nomi delle categorie e i termini di ricerca a `src/library/search/<tag>.js`. Importa e registra questo vocabolario in `src/library/search/vocabulary.js`.
- Aggiungi `bin/messages/<tag>.json` per la CLI, mantenendo tutti i segnaposto. Inserisci nel README un link alla guida tradotta per intero ed elenca la lingua sia in `SKILL.md` sia in `skills/svgdiagram/SKILL.md`.
- Traduci `docs/<tag>.md`, `docs/<tag>/contributing.md` e `docs/<tag>/vocabulary.md`. Collega i file tra loro e aggiungi la lingua alle guide in inglese. Quando aggiungi un campo o un’opzione, aggiorna insieme le definizioni inglesi e tutte le traduzioni. Mantieni i nomi, i tipi e le posizioni delle righe per consentire il confronto automatico.
- Esegui la compilazione e i test descritti sopra. Prova il nuovo tag durante una ricerca, il salvataggio di un SVG e un rendering con dati passati tramite pipe. Prova tutti e quattro i caratteri con esempi lunghi e brevi. Controlla sia le lettere sia il riquadro di delimitazione.

### Convalidare il modello in locale

Esegui il controllo integrato prima di aprire una pull request. Sostituisci l’ID di esempio con quello del tuo modello e usa la stessa sessione della shell per i comandi di anteprima qui sotto.

```bash
id=swot-quadrant-letter-badges-bullets
npm run check -- "$id" --language it
```

Il comando `npm run check` compila il modello `.jsx`, convalida `design.json`, confronta i nomi dei campi e le opzioni con `docs/vocabulary.md` e verifica che `validate()` rifiuti alcune varianti non valide di `maximum.json`. Esegue il rendering di tutti i dati di prova nelle modalità `light` e `dark` con tutti e quattro i caratteri (`inter`, `source-sans-3`, `archivo`, `barlow-condensed`).

Per `check`, `--language` cambia solo la lingua dei messaggi. Ricompila dopo aver aggiunto un modello o tradotto il catalogo. Per visualizzare l’anteprima di un esempio localizzato, passa lo stesso tag a `design` e `render`.

```bash
node bin/svgdiagram.js design "$id" --language it --example > /tmp/example-it.json
node bin/svgdiagram.js render "$id" --language it --parameters /tmp/example-it.json --out /tmp/preview-it.svg
```

### Generare un’anteprima

Prima di inviare la proposta, esamina l’esempio localizzato nel browser in modalità chiara e scura. Per verificare l’originale inglese, usa `--language en` insieme a `--parameters "library/$id/fixtures/canonical.json"`.

```bash
node bin/svgdiagram.js render "$id" \
  --language it --parameters /tmp/example-it.json \
  --out /tmp/preview-light.svg

node bin/svgdiagram.js render "$id" \
  --language it --parameters /tmp/example-it.json \
  --appearance dark \
  --out /tmp/preview-dark.svg
```

Allega alla descrizione della pull request una schermata del risultato in ciascuna modalità. Chi esamina la proposta potrà così valutare rapidamente la tipografia, la spaziatura e l’equilibrio visivo.

## Licenza

Inviando una pull request, accetti che ai tuoi contributi si applichi la [licenza AGPL-3.0 con la clausola Output Grant](../../LICENSE) del repository.
