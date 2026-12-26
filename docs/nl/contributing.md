# Bijdragen aan svgdiagram

[Hoofdhandleiding](../nl.md) · [Namen van velden en opties](./vocabulary.md) · [Engelse handleiding](../../CONTRIBUTING.md)

Bijdragen zijn welkom, vooral nieuwe diagramsjablonen, verbeteringen aan de indeling en oplossingen voor fouten.

## De ontwikkelomgeving instellen

Gebruik Node.js 22 of hoger voor de installatie. Je kunt het programma ook uitvoeren met Node.js 20.6 of hoger of met Bun. Als npm de engineversie strikt controleert, vereist een van de afhankelijke pakketten Node.js 22.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram
npm install
npm run test:quick
```

Voor dagelijkse wijzigingen bouwt de snelle testopdracht het project en controleert ze de catalogi, de SDK, de CLI en de MCP-server. Voer `npm run build` en vervolgens `npm test` uit voor alle tests. De volledige testreeks rendert ook alle vertaalde voorbeelden met maximaal twee werkprocessen en toont de voortgang per taal.

Beheerders kunnen met `npm run release:prepare` het project één keer bouwen, een pakket maken en alle tests op de uitgepakte bestanden uitvoeren. Het gecontroleerde archief en de bijbehorende SHA-256-controlesom komen in `releases/` te staan. Met `npm run release:publish -- --dry-run` bekijk je wat er wordt geüpload. De opdracht `npm run release:publish` controleert de controlesom en publiceert hetzelfde archief. Voer na iedere wijziging de voorbereiding opnieuw uit.

Gebruik React en React DOM uit dezelfde versiereeks. Voer voor een upgrade naast de Node-tests ook `NODE_ENV=production bun test test/oss.test.mjs` uit. React DOM 19.3.1 kon in productiemodus niet worden geladen met Bun 1.3.8. We hebben versie 19.2.9 getest met Bun 1.3.8 en 1.3.14.

## Een nieuw diagramsjabloon bijdragen

Elk sjabloon heeft een eigen map onder `library/<id>/`.

```text
library/<id>/
  design.json        # metagegevens id, title, description, usageNote, categories, sourceFile
  <id>.jsx           # React-component voor de SVG-indeling met imports uit "svgdiagram-ai/kit"
  stable.js          # responseSchema, validate(), systemInstruction, options, render()
  fixtures/
    canonical.json   # werkend hoofdvoorbeeld dat `node bin/svgdiagram.js design <id>` toont
    minimum.json     # kleinste toegestane aantal items
    maximum.json     # grootste toegestane aantal items, met alle velden van het schema gevuld
    long-words.json  # stresstest met lange afzonderlijke tokens
    uneven.json      # sterk uiteenlopende labellengten per item
    unicode.json     # Latijnse letters met accenten
```

### Eisen voor elk sjabloon

1. **Importeer alleen uit `"react"`, `"svgdiagram-ai/kit"` en bestanden in dezelfde map.** Importeer nooit via interne paden in `src/` of vanuit netwerkmodules.
2. **Gebruik de gedeelde veldnamen en optienamen uit [`docs/vocabulary.md`](./vocabulary.md).**
3. **Zorg dat tekst meetbaar is en nergens overlapt.** Meet labels met `measureText` en `wrapLines` uit `svgdiagram-ai/kit` om de breedte van tekstvakken te bepalen.
4. **Ondersteun het lichte en het donkere thema en alle 4 meegeleverde lettertypen.** Lees de kleuren uit `useTheme()`. Zet geen vaste hexadecimale kleurwaarden in de code die alleen in het lichte thema werken.
5. **Wijs alle ongeldige invoer af.** De functie `validate()` moet een fout geven bij iedere overtreding van `responseSchema`, waaronder `maxLength`, `minItems`, `maxItems`, `required`, `enum` en numerieke grenzen.

### Een nieuw sjabloon vertalen

De standaardtestgegevens leveren het Engelse voorbeeld. Voeg voor elke andere taal in `src/library/diagram-languages.js` de sjabloon-ID toe aan de onderstaande bestanden in `src/library/`. Elke vertaalde titelindex en elk bestand met vertaalde voorbeelden moet precies de gepubliceerde ID’s bevatten.

- Zet de sjabloonnaam in `titles/<tag>.js` en de beschrijving en gebruiksaanwijzing in `descriptions/<tag>.js`.
- Zet de vertaalde voorbeeldtitel in `example-titles/<tag>.js`. Koppel in `examples/<tag>.json` elke zichtbare tekst uit de standaardtestgegevens aan de vertaling. Neem ook de titel en ongewijzigde merknamen op. Behoud de schemasleutels, ID’s, getallen, eenheden en verwijzingen.
- Voeg nieuwe veldnamen, optielabels en labels voor keuzewaarden toe aan `fields/<tag>.js`. Gebruik `labels/<tag>.js` voor ingebouwde bijschriften en vertaal ze voordat je de tekst meet. Laat tekst die de gebruiker aanlevert ongewijzigd.

### Een taal toevoegen

- Voeg de taaltag en de weergavenaam toe aan `src/library/diagram-languages.js`. Maak de bovenstaande catalogusbestanden voor elk gepubliceerd sjabloon en gebruik dezelfde tag voor de bestandsnamen en `--language`.
- Voeg categorienamen en zoektermen toe aan `src/library/search/<tag>.js`. Importeer en registreer die woordenlijst in `src/library/search/vocabulary.js`.
- Voeg voor de CLI het bestand `bin/messages/<tag>.json` toe en laat alle tijdelijke aanduidingen intact. Zet in de README een link naar de volledig vertaalde handleiding en vermeld de taal in `SKILL.md` en `skills/svgdiagram/SKILL.md`.
- Vertaal `docs/<tag>.md`, `docs/<tag>/contributing.md` en `docs/<tag>/vocabulary.md`. Koppel de bestanden aan elkaar en voeg de taal toe aan de Engelse handleidingen. Werk bij een nieuw veld of een nieuwe optie de Engelse definities en alle vertalingen tegelijk bij. Behoud de naam, het type en de rijpositie van iedere vermelding, zodat de controle ze kan vergelijken.
- Bouw het project en voer de bovenstaande tests uit. Controleer met de nieuwe tag of je kunt zoeken, een SVG kunt opslaan en gegevens voor het renderen via een pipe kunt doorgeven. Probeer alle vier de lettertypen met lange en korte voorbeelden. Controleer de letters en het omsluitende kader.

### Je sjabloon lokaal controleren

Voer de ingebouwde controle uit voordat je een pull request opent. Vervang de voorbeeld-ID door de ID van je sjabloon en gebruik dezelfde shell voor de onderstaande voorbeeldopdrachten.

```bash
id=swot-quadrant-letter-badges-bullets
npm run check -- "$id" --language nl
```

De opdracht `npm run check` compileert je `.jsx`-sjabloon, valideert `design.json`, vergelijkt de veldnamen en opties met `docs/vocabulary.md` en controleert of `validate()` enkele ongeldige varianten van `maximum.json` afwijst. De controle rendert alle testgegevens in zowel de modus `light` als de modus `dark` met alle vier de lettertypen (`inter`, `source-sans-3`, `archivo`, `barlow-condensed`).

Bij `check` verandert `--language` alleen de taal van de meldingen. Bouw het project opnieuw nadat je een sjabloon hebt toegevoegd of de catalogus hebt vertaald. Geef dezelfde tag mee aan `design` en `render` om een vertaald voorbeeld te bekijken.

```bash
node bin/svgdiagram.js design "$id" --language nl --example > /tmp/example-nl.json
node bin/svgdiagram.js render "$id" --language nl --parameters /tmp/example-nl.json --out /tmp/preview-nl.svg
```

### Een voorbeeld renderen

Bekijk het vertaalde voorbeeld voor je het indient in de browser in de lichte en de donkere modus. Gebruik voor het Engelse origineel `--language en` met `--parameters "library/$id/fixtures/canonical.json"`.

```bash
node bin/svgdiagram.js render "$id" \
  --language nl --parameters /tmp/example-nl.json \
  --out /tmp/preview-light.svg

node bin/svgdiagram.js render "$id" \
  --language nl --parameters /tmp/example-nl.json \
  --appearance dark \
  --out /tmp/preview-dark.svg
```

Voeg aan de beschrijving van je pull request schermafbeeldingen van beide weergaven toe. Zo kunnen reviewers de typografie, witruimte en visuele balans snel beoordelen.

## Licentie

Als je een pull request indient, ga je ermee akkoord dat je bijdragen onder de [AGPL-3.0-licentie met de Output Grant](../../LICENSE) van deze repository vallen.
