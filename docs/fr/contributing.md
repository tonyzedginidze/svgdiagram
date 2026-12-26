# Contribuer à svgdiagram

[Guide en français](../fr.md) · [Vocabulaire des champs et des options](./vocabulary.md) · [Guide de contribution en anglais](../../CONTRIBUTING.md) · [Licence](../../LICENSE)

Toutes les contributions sont les bienvenues, en particulier les nouveaux modèles de diagrammes, les améliorations de mise en page et les correctifs.

## Préparer l’environnement de développement

Pour l’installation, utilisez Node.js 22 ou une version ultérieure. Le moteur fonctionne aussi avec Node.js 20.6 ou une version ultérieure, ainsi qu’avec Bun. Si npm vérifie strictement les versions requises, l’une des dépendances exige Node.js 22.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram
npm install
npm run test:quick
```

Pour le travail quotidien, le test rapide compile le projet et vérifie les catalogues, le SDK, la CLI et le serveur MCP. Pour lancer tous les tests, exécutez `npm run build` puis `npm test`. La suite complète génère aussi chaque exemple traduit avec deux fils d’exécution au maximum et affiche la progression par langue.

Pour préparer une publication, `npm run release:prepare` compile le projet, crée l’archive et exécute tous les tests sur les fichiers extraits. L’archive validée et son empreinte SHA-256 sont enregistrées dans `releases/`. Simulez la publication avec `npm run release:publish -- --dry-run`. La commande `npm run release:publish` vérifie l’empreinte et publie cette même archive. Recommencez la préparation après toute modification.

Gardez React et React DOM sur la même série de versions. Avant de les mettre à niveau, exécutez `NODE_ENV=production bun test test/oss.test.mjs` en plus des tests sous Node.js. En mode production, le chargement de React DOM 19.3.1 a échoué sous Bun 1.3.8. Nous avons vérifié que la version 19.2.9 fonctionne sous Bun 1.3.8 et 1.3.14.

## Proposer un nouveau modèle de diagramme

Chaque modèle a son propre dossier dans `library/<id>/`.

```text
library/<id>/
  design.json        # Métadonnées id, title, description, usageNote, categories et sourceFile
  <id>.jsx           # Composant React de mise en page SVG avec des imports depuis "svgdiagram-ai/kit"
  stable.js          # responseSchema, validate(), systemInstruction, options et render()
  fixtures/
    canonical.json   # Exemple principal prêt à l’emploi, affiché par la commande node bin/svgdiagram.js design <id>
    minimum.json     # Nombre minimal d’éléments autorisé
    maximum.json     # Nombre maximal d’éléments autorisé, avec tous les champs du schéma renseignés
    long-words.json  # Test de résistance aux longues chaînes sans coupure
    uneven.json      # Libellés de longueurs très différentes selon les éléments
    unicode.json     # Caractères latins accentués
```

### Respecter les règles communes à tous les modèles

1. **Limitez les imports à `"react"`, à `"svgdiagram-ai/kit"` et aux fichiers du même dossier.** N’importez jamais de modules par les chemins internes de `src/` ou depuis le réseau.
2. **Reprenez les noms de champs et d’options du [vocabulaire commun](./vocabulary.md).**
3. **Mesurez le texte pour éviter tout chevauchement.** Utilisez `measureText` et `wrapLines` de `svgdiagram-ai/kit` pour calculer l’espace nécessaire aux libellés sans avoir à estimer la largeur des blocs.
4. **Prenez en charge les thèmes clair et sombre et les quatre polices fournies.** Lisez les couleurs avec `useTheme()`. Évitez les valeurs hexadécimales codées en dur qui ne conviennent qu’au thème clair.
5. **Rejetez toute entrée invalide.** La fonction `validate()` doit lever une exception pour chaque infraction aux contraintes de `responseSchema` (`maxLength`, `minItems`, `maxItems`, `required`, `enum` et bornes numériques).

### Traduire un nouveau modèle

Le jeu de données `canonical.json` fournit l’exemple en anglais. Pour chacune des autres langues répertoriées dans `src/library/diagram-languages.js`, ajoutez l’identifiant du modèle aux fichiers suivants sous `src/library/`. L’index des titres en chinois et tous les autres fichiers de langue doivent contenir exactement les identifiants des modèles publiés.

- Placez le nom du modèle dans `titles/<tag>.js`, sa description et ses conseils d’utilisation dans `descriptions/<tag>.js`.
- Placez le titre traduit de l’exemple dans `example-titles/<tag>.js`. Dans `examples/<tag>.json`, associez chaque chaîne visible de `canonical.json` à sa traduction, y compris le titre et les noms de marque qui restent inchangés. Conservez les clés du schéma, les identifiants, les données numériques, les unités et les références.
- Ajoutez les nouveaux noms de champs et les libellés des options et de leurs choix à `fields/<tag>.js`. Placez les annotations intégrées au modèle dans `labels/<tag>.js` et traduisez-les avant de mesurer le texte. Laissez tel quel le texte fourni par l’utilisateur.

### Ajouter une langue

- Ajoutez le code de langue et le nom à afficher dans `src/library/diagram-languages.js`. Créez les fichiers de catalogue indiqués ci-dessus pour tous les modèles publiés. Utilisez le même code pour les noms de fichiers et pour `--language`.
- Ajoutez les noms de catégories et les termes de recherche dans `src/library/search/<tag>.js`. Importez et enregistrez ce vocabulaire dans `src/library/search/vocabulary.js`.
- Créez `bin/messages/<tag>.json` pour la ligne de commande et conservez tous les paramètres de substitution. Ajoutez la langue à la fois dans `SKILL.md` et dans `skills/svgdiagram/SKILL.md`.
- Traduisez intégralement le guide dans `docs/<tag>.md`, le guide de contribution dans `docs/<tag>/contributing.md` et le vocabulaire dans `docs/<tag>/vocabulary.md`. Ajoutez un lien vers le guide depuis le README, reliez les trois documents entre eux et ajoutez la langue dans les guides en anglais. Le vérificateur lit les clés et les types dans la [version anglaise de `docs/vocabulary.md`](../vocabulary.md). Quand vous ajoutez un champ ou une option, mettez à jour à la fois les définitions anglaises et toutes les traductions. Conservez chaque nom, chaque type et la position de chaque ligne pour que le vérificateur puisse les comparer.
- Réexécutez les commandes de compilation et de test ci-dessus. Avec le nouveau code de langue, vérifiez la recherche, l’enregistrement d’un SVG et le rendu avec des données transmises par un tube (`|`). Essayez les quatre polices sur des exemples courts et longs. Inspectez les caractères et le rectangle englobant.

### Valider le modèle en local

Avant d’ouvrir une pull request, lancez le vérificateur intégré depuis la racine du dépôt cloné. Remplacez l’identifiant de l’exemple par celui de votre modèle et gardez le même terminal pour les commandes d’aperçu ci-dessous.

```bash
id=swot-quadrant-letter-badges-bullets
npm run check -- "$id" --language fr
```

La commande `npm run check` appelle `node bin/svgdiagram.js check`. Le vérificateur compile le fichier `.jsx` du modèle, valide `design.json` et contrôle les noms et les types des champs et des options à partir du [vocabulaire anglais](../vocabulary.md). Il vérifie que `validate()` rejette une sélection de variantes invalides de `maximum.json`. Il effectue le rendu de chaque jeu de données de test en mode clair (`light`) et sombre (`dark`) avec chacune des quatre polices (`inter`, `source-sans-3`, `archivo`, `barlow-condensed`).

Avec `check`, l’option `--language` change uniquement la langue des messages. Relancez `npm run build` après avoir ajouté un modèle ou traduit le catalogue. Pour obtenir un aperçu de l’exemple en français, passez le même code de langue à `design` et à `render`.

```bash
node bin/svgdiagram.js design "$id" --language fr --example > /tmp/example-fr.json
node bin/svgdiagram.js render "$id" --language fr --parameters /tmp/example-fr.json --out /tmp/preview-fr.svg
```

### Examiner le rendu

Avant de soumettre votre travail, ouvrez dans un navigateur les SVG obtenus en mode clair et en mode sombre. Les commandes suivantes utilisent l’exemple en français que vous venez d’enregistrer. Pour vérifier l’exemple de référence en anglais, indiquez `--parameters "library/$id/fixtures/canonical.json"` et retirez `--language fr` dans les deux commandes.

```bash
node bin/svgdiagram.js render "$id" --language fr \
  --parameters /tmp/example-fr.json \
  --out /tmp/preview-light.svg

node bin/svgdiagram.js render "$id" --language fr \
  --parameters /tmp/example-fr.json \
  --appearance dark \
  --out /tmp/preview-dark.svg
```

Joignez une capture d’écran de chaque mode à la description de votre pull request pour faciliter l’évaluation de la typographie, des espacements et de l’équilibre visuel.

## Licence

En soumettant une pull request, vous acceptez que vos contributions soient distribuées sous la [licence AGPL-3.0 du dépôt, avec l’autorisation supplémentaire relative aux diagrammes produits (« Output Grant »)](../../LICENSE).
