# Créer des diagrammes avec SVG Diagram

[Guide en anglais](../README.md) · [Documentation de l’API](https://docs.svgdiagram.ai/templates/) · [Licence](../LICENSE)

La boulangerie a-t-elle intérêt à ouvrir un deuxième point de vente ? Dans cette analyse SWOT, remplacez un point fort par votre propre observation, puis confrontez-la aux faiblesses, aux opportunités et aux menaces.

[Modifier cet exemple](https://svgdiagram.ai/fr/edit/swot-quadrant-letter-badges-bullets) · [Voir tous les exemples en français](https://svgdiagram.ai/fr/templates?examples=1)

<img src="https://svgdiagram.ai/examples/fr/swot-quadrant-letter-badges-bullets.webp" width="460" alt="Créer des diagrammes avec SVG Diagram" />

Vous pouvez rechercher et modifier les 1 073 modèles en français. Les 30 exemples en français couvrent les 27 catégories, dont les 25 modèles proposés par défaut en ligne de commande. Les autres modèles contiennent un texte en anglais à remplacer. La modification manuelle et le téléchargement au format SVG ou PNG sont gratuits, sans inscription.

## Générer un SVG en local

Utilisez Node.js 22 ou une version ultérieure. Après installation, la recherche et le rendu s’effectuent sur votre ordinateur, sans clé API.

```bash
npm install https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.2.0/svgdiagram-ai-0.2.0.tgz
npx svgdiagram-ai search "logigramme" --language fr
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language fr --example > bakery.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language fr --parameters bakery.json --out bakery.svg
```

Ouvrez `bakery.json` en UTF-8, modifiez `strengths.points[0]`, enregistrez puis relancez la dernière commande. Sans `--example`, la commande `design` affiche aussi le schéma, les limites de longueur et les options de style.

## Modifier le contenu en JavaScript

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "fr";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "Une clientèle de quartier fidèle";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("bakery.svg", svg, "utf8");
```

Conservez les identifiants du modèle et des icônes, les clés JSON et les références entre nœuds. `language` détermine les titres, les exemples et les variantes régionales des glyphes. Votre texte reste dans sa langue d’origine. Pour du japonais écrit uniquement en kanji, précisez `ja`. Le SVG embarque les glyphes utilisés. En cas de caractère manquant, le message indique le champ et le point de code Unicode.

## Créer un diagramme avec un agent IA

Lancez `npx svgdiagram-ai mcp` dans le dossier du projet ou définissez cette commande comme serveur stdio local dans votre client MCP.

> Dessine en français le parcours d’une commande en ligne. Vérifie le stock, prévois un réapprovisionnement si nécessaire et expédie après paiement. Si le paiement échoue, préviens le client. Enregistre le résultat sous commande.svg.
