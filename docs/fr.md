# Créer des diagrammes avec SVG Diagram

[Guide en anglais](../README.md) · [Documentation de l’API](https://docs.svgdiagram.ai/fr/templates/) · [Licence](../LICENSE)

[English](../README.md) · [简体中文](./zh-Hans.md) · [Deutsch](./de.md) · [Español](./es.md) · **Français** · [Português (Brasil)](./pt-BR.md) · [日本語](./ja.md) · [Bahasa Indonesia](./id.md) · [繁體中文](./zh-Hant.md) · [Tiếng Việt](./vi.md) · [한국어](./ko.md) · [Italiano](./it.md) · [Nederlands](./nl.md) · [Türkçe](./tr.md) · [Polski](./pl.md)

**1 073 modèles de diagrammes SVG dans 27 catégories.** Votre agent IA choisit une mise en page et rédige le contenu en JSON. Le moteur produit sur votre ordinateur un SVG prêt à publier, avec les polices intégrées.

[Premiers pas](#générer-un-svg-en-local) · [Langues](#langues-et-exemples) · [Galerie](#galerie-de-modèles) · [MCP](#configurer-mcp) · [Compétence pour agents](#compétence-pour-agents) · [CLI](#ligne-de-commande) · [SDK JavaScript](#sdk-javascript) · [Contribuer](#contribuer) · [Extensions](#éditeur-web-et-extensions)

## Pourquoi svgdiagram ?

Les agents de programmation savent analyser un dépôt et structurer des données. Pour dessiner un SVG à la main ou préparer un [diagramme Mermaid](https://svgdiagram.ai/fr/agents#difference-title) pour la publication, il leur faut aussi positionner les éléments, prévoir les retours à la ligne et ajuster les espacements. Avec `svgdiagram`, le moteur de mise en page mesure chaque libellé à partir des métriques réelles de la police. À données et options identiques, le rendu reste le même.

- **Les modèles** vous permettent de représenter une architecture, une vue isométrique, un logigramme, une chronologie, une feuille de route, une matrice, un graphique, un entonnoir, un cycle, un organigramme, une carte mentale, une comparaison, un schéma anatomique ou une carte géographique.
- Après installation, la ligne de commande, le serveur MCP sur stdio, la compétence pour agents et le SDK JavaScript **fonctionnent en local**, sans appel réseau ni clé API. Le rendu ne nécessite aucun navigateur, pas même Chrome en mode headless.
- Le moteur mesure le texte avec **Inter, Source Sans 3, Archivo ou Barlow Condensed** et incorpore les glyphes utilisés au format WOFF2. Vous disposez des icônes d’interface Tabler et des logos en couleurs de la collection `thesvg-color`.
- En quelques millisecondes, **changez de style** (`clean`, `mono` ou `color`), passez du mode clair (`light`) au mode sombre (`dark`), définissez une palette en hexadécimal ou choisissez un fond transparent.

Vous préférez un éditeur visuel sans installation ? Sur [svgdiagram.ai](https://svgdiagram.ai/fr), vous pouvez parcourir et modifier tous les modèles, puis télécharger vos diagrammes en SVG ou en PNG, gratuitement et sans compte.

## Générer un SVG en local

Quels sont les atouts de Brightside, une entreprise de paniers à cuisiner ? Dans son analyse SWOT, remplacez un point fort par votre propre observation, puis comparez-la aux faiblesses, aux opportunités et aux menaces.

[Modifier cet exemple](https://svgdiagram.ai/fr/edit/swot-quadrant-letter-badges-bullets) · [Voir tous les exemples en français](https://svgdiagram.ai/fr/templates) · [Télécharger tous les exemples en français (ZIP)](https://svgdiagram.ai/rest/v1/designs/pack.zip?language=fr)

<a href="https://svgdiagram.ai/fr/edit/swot-quadrant-letter-badges-bullets"><img src="https://svgdiagram.ai/examples/fr/swot-quadrant-letter-badges-bullets.webp" width="460" alt="Matrice SWOT en français présentant les forces, faiblesses, opportunités et menaces de Brightside." /></a>

Pour l’installation, utilisez **Node.js 22 ou une version ultérieure**. Le moteur s’exécute dès Node.js 20.6 et fonctionne aussi avec Bun. Si `npm` vérifie strictement les versions requises, l’une des dépendances exige Node.js 22.

Installez la version multilingue dans le dossier où vous exécuterez la CLI ou importerez le SDK. Essayez la recherche en français, puis enregistrez et dessinez l’exemple SWOT de Brightside.

Pour cette commande, `--allow-remote=root` autorise npm à télécharger les dépendances directes depuis leurs URL. Vérifiez d’abord les URL du projet. Avec npm 12, exécutez `npm ci --allow-remote=root` pour réinstaller les dépendances à partir du fichier de verrouillage.

```bash
npm install --allow-remote=root https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz
npx svgdiagram-ai search "logigramme" --language fr
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language fr --example > brightside.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language fr --parameters brightside.json --out brightside.svg
```

Ouvrez `brightside.svg` dans votre navigateur. Modifiez `strengths.points[0]` dans `brightside.json`, enregistrez le fichier en UTF-8 et relancez la dernière commande. L’option `--example` extrait uniquement les paramètres de l’exemple. Sans cette option, `design` affiche aussi le schéma `parameterSchema`, les limites des champs, les conseils de rédaction et les options du modèle.

## Langues et exemples

Les 1 073 modèles disposent d’un titre, d’un aperçu, d’un exemple modifiable et d’un SVG téléchargeable dans chacune des 15 langues. La recherche fonctionne en anglais (`en`), chinois simplifié (`zh-Hans`), allemand (`de`), espagnol (`es`), français (`fr`), portugais du Brésil (`pt-BR`), japonais (`ja`), indonésien (`id`), chinois traditionnel (`zh-Hant`), vietnamien (`vi`), coréen (`ko`), italien (`it`), néerlandais (`nl`), turc (`tr`) et polonais (`pl`).

- Utilisez `--language fr` avec la CLI et `language: "fr"` avec le SDK ou MCP. Gardez la même langue pour la recherche, la consultation du modèle et le rendu. Le SDK expose `DIAGRAM_LANGUAGES`, `LANGUAGE_TAGS` et `LOCALIZED_DESIGNS`.
- Dans `design.options`, affichez le nom de chaque option avec `option.label` et ses valeurs avec `option.choiceLabels?.[value] ?? value`. Lors du rendu, envoyez les clés d’origine et les valeurs de `choices`.
- La langue détermine les textes du catalogue, les exemples, les libellés intégrés, le format des dates et des nombres ainsi que les variantes régionales des glyphes. Votre contenu reste dans sa langue d’origine. Conservez les clés JSON, les identifiants des modèles et des icônes et les références entre nœuds.
- Pour les caractères han communs à plusieurs langues, choisissez `zh-Hans` pour le chinois simplifié, `zh-Hant` pour le chinois traditionnel, `ja` pour le japonais ou `ko` pour le coréen. Sans indication de langue, le moteur reconnaît le japonais aux kana, le coréen au hangeul et le chinois traditionnel au bopomofo. Si le texte ne contient que des caractères han, il utilise les formes du chinois simplifié.
- Le moteur mesure et incorpore les glyphes de Noto Sans SC, TC, JP ou KR nécessaires à votre texte. Pour une lettre non prise en charge, le message d’erreur indique le nom du champ et le point de code Unicode. Avec le SDK, consultez `repairs` pour repérer les substitutions de symboles et les corrections d’icônes.

Merci à [KakuSVG](https://github.com/lummmmpy/KakuSVG) pour [le travail initial sur les polices CJK](https://github.com/tonyzedginidze/svgdiagram/issues/1). Noto Sans SC, TC, JP et KR sont distribuées sous [licence SIL Open Font License](./Noto-OFL.txt).

## Galerie de modèles

Voici douze des modèles fournis dans `library/`. Sélectionnez une image pour ouvrir l’exemple en français dans l’éditeur. L’identifiant sous chaque image s’utilise tel quel avec la CLI, MCP et le SDK.

<table>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/fr/edit/architecture-isometric-zone-platforms-service-blocks"><img src="https://svgdiagram.ai/examples/fr/architecture-isometric-zone-platforms-service-blocks.webp" alt="Des plateformes isométriques montrent le trajet d’une requête entre les services de la boutique en ligne." /></a><br />
      <sub><code>architecture-isometric-zone-platforms-service-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/fr/edit/architecture-layered-bands-logo-service-cards"><img src="https://svgdiagram.ai/examples/fr/architecture-layered-bands-logo-service-cards.webp" alt="Les flèches relient les services de la plateforme SaaS répartis sur quatre couches." /></a><br />
      <sub><code>architecture-layered-bands-logo-service-cards</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/fr/edit/chart-isometric-prism-columns-exact-heights"><img src="https://svgdiagram.ai/examples/fr/chart-isometric-prism-columns-exact-heights.webp" alt="Les hauteurs des colonnes isométriques comparent les chiffres d’affaires trimestriels par région." /></a><br />
      <sub><code>chart-isometric-prism-columns-exact-heights</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/fr/edit/comparison-isometric-balance-beam-weighted-blocks"><img src="https://svgdiagram.ai/examples/fr/comparison-isometric-balance-beam-weighted-blocks.webp" alt="Une balance pondère les arguments pour développer ou acheter une plateforme de facturation." /></a><br />
      <sub><code>comparison-isometric-balance-beam-weighted-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/fr/edit/cycle-synchronized-rings-shared-phase-seams"><img src="https://svgdiagram.ai/examples/fr/cycle-synchronized-rings-shared-phase-seams.webp" alt="Deux anneaux alignent les activités des clients et de l’équipe à chaque phase du service." /></a><br />
      <sub><code>cycle-synchronized-rings-shared-phase-seams</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/fr/edit/framework-radar-ring-quadrants-numbered-blips"><img src="https://svgdiagram.ai/examples/fr/framework-radar-ring-quadrants-numbered-blips.webp" alt="Un radar technologique situe les outils et méthodes dans quatre quadrants et quatre anneaux." /></a><br />
      <sub><code>framework-radar-ring-quadrants-numbered-blips</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/fr/edit/funnel-stacked-right-callouts"><img src="https://svgdiagram.ai/examples/fr/funnel-stacked-right-callouts.webp" alt="Un entonnoir de vente détaille à droite chaque étape de la visite à l’abonnement." /></a><br />
      <sub><code>funnel-stacked-right-callouts</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/fr/edit/hub-orbit-rings-icon-satellites"><img src="https://svgdiagram.ai/examples/fr/hub-orbit-rings-icon-satellites.webp" alt="Les logos des intégrations se répartissent en orbite autour d’Acme Workspace." /></a><br />
      <sub><code>hub-orbit-rings-icon-satellites</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/fr/edit/matrix-wave-arc-bands-scored-vendors"><img src="https://svgdiagram.ai/examples/fr/matrix-wave-arc-bands-scored-vendors.webp" alt="Une matrice à bandes en arc situe les plateformes CRM selon leur stratégie et leur offre actuelle." /></a><br />
      <sub><code>matrix-wave-arc-bands-scored-vendors</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/fr/edit/matrix-risk-likelihood-impact-graded-cells-keyed-risks"><img src="https://svgdiagram.ai/examples/fr/matrix-risk-likelihood-impact-graded-cells-keyed-risks.webp" alt="Une grille croise probabilité et impact des risques liés à la migration d’un ERP." /></a><br />
      <sub><code>matrix-risk-likelihood-impact-graded-cells-keyed-risks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/fr/edit/cards-landscape-category-panels-logo-tiles"><img src="https://svgdiagram.ai/examples/fr/cards-landscape-category-panels-logo-tiles.webp" alt="Des panneaux regroupent les logos d’applications d’IA générative par catégorie." /></a><br />
      <sub><code>cards-landscape-category-panels-logo-tiles</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/fr/edit/cycle-quarter-panels-stage-output-inner-loop"><img src="https://svgdiagram.ai/examples/fr/cycle-quarter-panels-stage-output-inner-loop.webp" alt="Quatre étapes relient les retours des clients aux améliorations du service et aux résultats attendus." /></a><br />
      <sub><code>cycle-quarter-panels-stage-output-inner-loop</code></sub>
    </td>
  </tr>
</table>

[Parcourir les 1 073 modèles dans le navigateur](https://svgdiagram.ai/fr/templates)

## Configurer MCP

Le serveur MCP local communique par l’entrée et la sortie standard (`stdio`). Si le paquet est installé, lancez `npx svgdiagram-ai mcp` dans le dossier du projet ou indiquez cette commande dans votre client MCP.

Les configurations suivantes téléchargent la version 0.4.0 au premier lancement. Le rendu s’effectue ensuite en local, sans compte ni clé API. Utilisez la configuration qui correspond à votre client.

### Claude Code

```bash
claude mcp add svgdiagram -- npx -y --allow-remote=root --package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz svgdiagram-ai mcp
```

### Antigravity

Ajoutez le serveur dans `~/.gemini/config/mcp_config.json`.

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

Ajoutez cette section à `~/.codex/config.toml`.

```toml
[mcp_servers.svgdiagram]
command = "npx"
args = ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
```

### VS Code

Déclarez le serveur dans `.vscode/mcp.json`.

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

### Lancer le serveur depuis un clone local

Pour exécuter la version du dépôt, clonez le projet, installez les dépendances et compilez les sources.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram && npm install && npm run build
node bin/svgdiagram.js mcp
```

### Outils du serveur MCP local

| Outil | Fonction |
| --- | --- |
| `list_diagram_designs` | Parcourt les 1 073 modèles ou effectue une recherche par structure ou catégorie. Utilisez `offset` pour avancer par pages de 25 résultats. |
| `get_diagram_design` | Fournit le schéma exact `parameterSchema`, les conseils de rédaction, les options et un exemple prêt à utiliser. |
| `find_diagram_icons` | Recherche les identifiants des icônes d’interface Tabler et des logos de marques `thesvg-color`. |
| `render_diagram` | Crée un SVG en local. Indiquez `outPath` pour écrire directement le fichier sur le disque et éviter de charger le code SVG dans le contexte de l’agent. |

Consultez les détails du modèle avec `get_diagram_design` dans MCP, `getDesign` dans le SDK JS ou `design` dans la CLI. Le champ `example` contient des données d’exemple modifiables dans la langue choisie. Le champ `guidance` donne à l’agent des consignes de rédaction en anglais. Pour extraire uniquement les données d’exemple avec `design`, ajoutez `--example` après l’identifiant du modèle.

## Compétence pour agents

La compétence fournie utilise la CLI locale. Une fois les deux installées, vous pouvez travailler hors ligne et enregistrer le SVG sur disque, sans créer de lien de modification. L’autre compétence, [svgdiagram-skill](https://github.com/tonyzedginidze/svgdiagram-skill/blob/main/docs/fr.md), envoie le contenu du diagramme à svgdiagram.ai et peut renvoyer un lien de modification. La commande suivante installe la compétence locale.

```bash
npx skills add tonyzedginidze/svgdiagram
```

### Créer un diagramme avec un agent IA

Donnez votre consigne en français. Vous pouvez préciser le fichier de sortie, le type de diagramme et le mode d’affichage.

> Dessine en français le parcours d’une commande en ligne. Vérifie le stock, prévois un réapprovisionnement si nécessaire et expédie après paiement. Si le paiement échoue, préviens le client. Enregistre le résultat sous commande.svg.

- « Représente l’architecture de ce dépôt et enregistre le diagramme dans `docs/architecture.svg`. »
- « Transforme ces notes de version en une chronologie SVG en mode sombre. »
- « Compare nos trois options de déploiement dans une matrice épurée. »

## Ligne de commande

Parcourez tout le catalogue avec `npx svgdiagram-ai search --language fr`. Notre sélection apparaît en premier. Chaque page contient jusqu’à 25 modèles. Pour les modèles 26 à 50, lancez `npx svgdiagram-ai search --language fr --offset 25`. Passez ensuite à `--offset 50` pour la page suivante.

Cherchez une structure ou une catégorie, puis examinez le schéma et les options. Les commandes suivantes produisent un fichier `content.json` que vous pouvez adapter avant de dessiner l’architecture.

```bash
# 1. Rechercher une structure ou filtrer par catégorie
npx svgdiagram-ai search "architecture en couches" --language fr
npx svgdiagram-ai search --category timeline --language fr

# 2. Examiner le modèle et enregistrer les paramètres de l’exemple
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language fr
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language fr --example > content.json

# 3. Trouver les identifiants des icônes et des logos
npx svgdiagram-ai icons postgresql --language fr

# 4. Enregistrer un SVG en mode sombre
npx svgdiagram-ai render architecture-layered-bands-logo-service-cards \
  --language fr \
  --parameters content.json \
  --style clean \
  --appearance dark \
  --out docs/architecture.svg
```

- Utilisez `--parameters -` pour lire le JSON sur l’entrée standard et `--out -` pour écrire le SVG sur la sortie standard.
- `--title` et `--caption` définissent le titre et la légende. `--font` accepte `inter`, `source-sans-3`, `archivo` ou `barlow-condensed`.
- Utilisez par exemple `--palette "#2563eb,#0ea5e9,#10b981"` et `--background transparent`. Le fond accepte aussi une couleur au format `#RRGGBB`.
- Passez les options propres au modèle sous forme d’objet JSON avec `--options`. Reprenez les identifiants d’icônes renvoyés par `icons`, par exemple `thesvg-color:postgresql`.

## SDK JavaScript

Utilisez `svgdiagram-ai` dans vos projets de documentation VitePress, Docusaurus, Astro ou Next.js et dans vos tâches d’intégration continue (CI). Vous pouvez suivre les modifications du JSON dans Git et recréer les SVG à chaque compilation. Enregistrez chaque exemple dans son propre fichier `.mjs` et exécutez-le avec Node.js.

### Modifier le contenu en JavaScript

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "fr";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "Menus personnalisables chaque semaine";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("brightside.svg", svg, "utf8");
```

### Rechercher une architecture et la dessiner

Pour obtenir la deuxième page du catalogue, appelez `listDesigns({ language: "fr", offset: 25 })`. La fonction renvoie `designs` pour la page demandée et `total` pour l’ensemble des résultats. Par défaut, `limit` vaut 25. Sa valeur maximale est de 200.

```js
import { writeFile } from "node:fs/promises";
import { getDesign, listDesigns, renderDiagram } from "svgdiagram-ai";

const language = "fr";
const { designs } = await listDesigns({ language, query: "architecture en couches" });
if (!designs.length) throw new Error("Aucun modèle correspondant.");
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
console.log(`SVG créé (${width} × ${height})`);
if (repairs.length) console.warn(repairs);
```

## Contribuer

Les contributions sont bienvenues, en particulier les nouveaux modèles, les composants de mise en page et les correctifs. Chaque modèle est un composant SVG en React fondé sur `svgdiagram-ai/kit`, avec un schéma JSON strict et des jeux de données de test déterministes.

À la racine du dépôt cloné, lancez les commandes suivantes. Pour vérifier votre propre modèle, remplacez `architecture-layered-bands-logo-service-cards` par son identifiant.

```bash
npm install
npm run build
npm run check -- architecture-layered-bands-logo-service-cards --language fr
```

Le contrôle vérifie les contraintes du schéma et le rendu des jeux de test dans les deux modes avec les quatre polices. Consultez [le guide de contribution](./fr/contributing.md) et le [vocabulaire des champs et options](./fr/vocabulary.md) avant de proposer une modification.

## Éditeur web et extensions

L’[éditeur web](https://svgdiagram.ai/fr) permet de parcourir les 1 073 modèles, de les modifier à la main et de les télécharger en SVG ou en PNG gratuitement, sans installation ni compte.

Pour convertir le texte en tracés, connectez-vous, choisissez **Enregistrer dans mon espace** (**Enregistrer** sur petit écran) dans l’éditeur de modèles, puis **Export → Outlined SVG** dans votre espace. Les lettres conservent leur aspect, mais vous ne pouvez plus les modifier comme du texte dans le fichier téléchargé. Avec un compte, vous pouvez aussi demander à l’IA de créer un diagramme sur mesure, hors modèle, pour [1 crédit](https://docs.svgdiagram.ai/fr/errors/).

- [VS Code](https://marketplace.visualstudio.com/items?itemName=boringdystopia.svgdiagram) permet d’insérer et de modifier des diagrammes SVG à côté de vos fichiers Markdown.
- [Obsidian](https://community.obsidian.md/plugins/svgdiagram) permet de parcourir les modèles et d’intégrer des SVG dans votre coffre.
- [Figma](https://www.figma.com/community/plugin/1690874167414800723) insère des diagrammes vectoriels modifiables sur votre canevas.
- [ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6acfd788f49081918070f7044438cf0b) permet de parcourir les modèles et de créer des diagrammes dans une conversation.
- L’[application Windows](https://apps.microsoft.com/detail/9NL4T562L661) propose des modèles hors connexion, des mises en page pour les données de tableur et l’export en SVG, PNG et PDF.
- Les extensions [Chrome](https://chromewebstore.google.com/detail/svg-diagram/fbdcpmiendmdmhnikebjkcncmdlngehh) et [Microsoft Edge](https://microsoftedge.microsoft.com/addons/detail/svg-diagram/fbhlknblfbhepagamdobmjjjfbhnhmee) permettent de parcourir les modèles et d’enregistrer des SVG directement depuis le navigateur.

## Licence

Le moteur et les modèles sont distribués sous [licence GNU AGPL-3.0](../LICENSE).

**Les diagrammes produits vous appartiennent.** L’autorisation supplémentaire prévue à la section 7 de la [licence](../LICENSE) précise que les diagrammes créés avec vos contenus, notamment en SVG et PNG, ne constituent pas des œuvres dérivées du logiciel ou de ses modèles. Vous pouvez les utiliser, les modifier et les distribuer librement à des fins personnelles ou commerciales, sans obligation d’attribution ni de copyleft.
