# Vocabulaire des champs et des options

[Guide en français](../fr.md) · [Contribuer à svgdiagram](./contributing.md) · [Vocabulaire en anglais](../vocabulary.md) · [Licence](../../LICENSE)

Les tableaux ci-dessous recensent les noms des champs de contenu et des options des modèles stables. L’IA lit ces noms dans chaque schéma de réponse. Le code et les personnes qui le relisent les retrouvent dans des centaines de modèles. Un même concept porte donc le même nom partout.

Le vérificateur lit les clés et les types dans les tableaux de la [version anglaise de `docs/vocabulary.md`](../vocabulary.md). La fonction `designVocabularyIssues` de `src/library/design-vocabulary.js` signale les noms absents du vocabulaire, les types non autorisés pour un nom et les modifications d’options communes qui dépassent le libellé et la valeur par défaut. Dans le dépôt cloné, `npm run check -- <id> --language fr` lance le vérificateur (`node bin/svgdiagram.js check`), qui rejette les modèles en infraction. Pour créer un modèle, suivez le [guide de contribution](./contributing.md). Ce vocabulaire ne traite que des noms.

## Règles

- Un nom a un seul sens. Plusieurs types sont possibles uniquement si la représentation change sans que le sens change. Par exemple, `value` est un nombre pour un tracé à l’échelle et du texte pour une valeur affichée telle quelle.
- Avant d’ajouter un nom, vérifiez si l’un des noms ci-dessous convient déjà. Si le concept est nouveau, ajoutez le nom, son type et sa définition dans la même modification que le modèle qui en a besoin. Mettez à jour le vocabulaire anglais et toutes ses traductions ensemble, sans changer l’ordre des lignes.
- Choisissez le nom des titres et libellés en fonction de leur rôle.
  - `title` est le titre d’une carte, d’un bloc ou du diagramme entier.
  - `name` est le nom propre d’une entité autonome (personne, formule, option, ensemble, couloir ou groupe).
  - `label` est un libellé court apposé sur un élément graphique autre qu’une carte (nœud, lien, barre, secteur, événement, indicateur ou axe).
- Le texte secondaire sous chacun de ces éléments s’appelle `description`, quelle que soit sa longueur. La limite et la consigne précisent la longueur attendue. Une liste de courtes précisions sous un élément s’appelle `points`.
- Nommez le champ selon son rôle dans la structure, indépendamment du sujet de l’exemple de référence. Ainsi, `branches` et `tag` conviennent mieux que `audiences` et `channel`. Réservez les noms thématiques aux modèles dont le sujet est fixe, par exemple les blocs d’une méthode connue ou les formulations à privilégier et à éviter.
- Une collection prend le nom de ses éléments au pluriel (`steps`, `nodes`, `stages`). Les rôles qui vont par deux ont chacun leur nom (`pros` et `cons`, `dos` et `donts`). L’en-tête d’un rôle ou d’une colonne suit la forme `<role>Label` (`prosLabel`, `statusLabel`).
- Les bornes d’un intervalle s’appellent `start` et `end`. Les extrémités d’un lien s’appellent `from` et `to` et font référence aux `id` des nœuds.
- Une variante choisie parmi un ensemble fixe s’appelle `kind`. La couleur qui exprime un sens s’appelle `tone`. Le texte d’un état s’appelle `status` et sa couleur figure dans `tone`.
- Reprenez telles quelles les options de style communes en décomposant les objets `DESIGN_STYLE_OPTIONS`, `LINE_STYLE_OPTIONS`, `TIMELINE_STYLE_OPTIONS`, `GRID_STYLE_OPTIONS` et `PERSON_STYLE_OPTIONS` avec l’opérateur `...`. Un modèle peut adapter le libellé pour préciser la cible de l’option (« Repères des sous-éléments ») et la valeur par défaut si la composition le justifie (un tracé sinueux sur une feuille de route se lit mieux en tirets). Les options absentes des groupes communs figurent aussi dans le tableau des options.

## Champs de contenu

| Nom | Type | Signification |
| --- | --- | --- |
| `ab` | string | Libellé de l’intersection du premier ensemble et du deuxième. |
| `aboveLabel` | string | Libellé de légende qui indique le sens d’un repère au-dessus de la ligne de référence fournie, par exemple « Déficitaire ». |
| `absoluteColumn` | boolean | Conserve la coordonnée de colonne fournie lors de la copie d’une formule. |
| `absoluteRow` | boolean | Conserve la coordonnée de ligne fournie lors de la copie d’une formule. |
| `acceptanceNumber` | integer | Nombre maximal de défauts observés qu’autorise la règle de contrôle par échantillonnage fournie. |
| `ac` | string | Libellé de l’intersection du premier ensemble et du troisième. |
| `accessSide` | string | Face de l’emprise, désignée par son orientation par rapport aux murs, à partir de laquelle s’étend la zone de maintenance. |
| `accurateWithin` | number | Distance maximale indiquée, dans l’unité commune, entre le centre de la cible et le point d’impact moyen d’un groupe pour que les tirs soient jugés justes. |
| `acquisitionCost` | number | Coût d’acquisition d’une cohorte, exprimé sur la même base que la marge sur coûts variables dégagée ensuite. |
| `active` | array | Tailles fournies des éléments d’un groupe en cours de traitement, dans l’ordre où leur traitement a commencé, à raison d’un repère par élément. |
| `activeCount` | integer | Nombre entier fourni d’unités utilisées dans un groupe, au plus égal à la capacité du groupe (`capacity`). |
| `actualCost` | number | Cumul des dépenses engagées à la date d’arrêté. |
| `actualCount` | integer | Quantité réalisée, en nombre entier, mesurée sur la même base que la quantité prévue. |
| `added` | integer | Quantité entière de travail ajoutée au périmètre pendant une période, fournie pour comparaison avec le travail achevé sur la même période. |
| `adoptionPercent` | number | Pourcentage indiqué d’utilisateurs ou de comptes visés qui utilisent une fonctionnalité. La valeur 1 représente 1 %. L’absence de valeur signifie que la fonctionnalité n’est pas encore disponible. |
| `actualMass` | number | Masse mesurée fournie pour un colis ou un paquet. |
| `ad` | string | Libellé de l’intersection du premier ensemble et du quatrième. |
| `accounts` | array | Comptes du grand livre fournis avec leurs identifiants pour un ensemble fini et complet d’écritures. |
| `accountId` | string | Référence exacte au compte du grand livre fourni sur lequel l’écriture est passée. |
| `action` | string | Action de la personne à une étape du parcours. |
| `actors` | array | Personnes ou applications clientes qui utilisent le système dans un diagramme de contexte. |
| `adapterVersion` | string | Référence exacte à la version d’adaptateur fournie dans une combinaison de versions compatibles entre elles. |
| `adapterVersions` | array | Libellés complets fournis pour l’axe des versions de l’adaptateur. |
| `addressableCount` | integer | Nombre fourni d’enregistrements sur lesquels il est possible d’agir selon la classification indiquée. |
| `ageIndex` | integer | Indice de la période de développement au sein d’une cohorte d’origine, à partir de 1. |
| `ageMonths` | integer | Nombre entier de mois indiqué depuis la création d’un élément ou depuis qu’il est en attente. |
| `ages` | array | Nombre entier de jours de traitement déjà écoulés pour chaque élément en cours, fourni dans l’ordre de la requête, à raison d’un repère par élément. |
| `agents` | array | Parties identifiées dans les données, avec un modèle déclaré de préférences en matière de ressources. |
| `ageRange` | object | Intervalle d’âges exacts fourni, sélectionné sur un axe des âges commun prédéfini. |
| `after` | object or string or number | Volet « après » d’une comparaison ou valeur « après » d’une ligne. Utilisez un nombre pour un tracé à l’échelle. |
| `afterLabel` | string | Nom du volet « après » d’un graphique avant/après, affiché dans la légende. |
| `aisle` | integer | Numéro d’une allée de stockage, à partir de 1. |
| `aisleClearance` | integer | Distance fournie entre la façade du tiroir fermé et le plan qui limite son dégagement, mesurée dans le sens d’ouverture. |
| `aisles` | integer | Nombre d’allées de stockage parallèles. |
| `aisleSpacing` | number | Distance en mètres entre les axes de deux allées voisines. |
| `alignedLabel` | string | Libellé de légende qui explique un repère aligné, par exemple « Aligné » dans la langue de la requête. |
| `aliveThrough` | integer | Dernière année fournie où la personne était encore en vie, en l’absence d’année de décès. |
| `allocations` | array | Parts identifiées d’un lot complet de ressources, fournies avec leur répartition entre les parties ou les initiatives regroupées. |
| `alternatePath` | array | Points de passage exacts, dans l’ordre, de l’itinéraire de remplacement entre les mêmes points de départ et d’arrivée. |
| `alternatives` | array | Séquences ordonnées qui s’excluent mutuellement dans une règle de grammaire fournie. Chaque séquence contient des références exactes à des symboles. |
| `angleUnit` | string | Unité fournie pour une grandeur angulaire. |
| `annualDemand` | number | Nombre d’unités de stock dont la consommation est prévue sur un an. |
| `answer` | string | Réponse inscrite sur le lien qui mène à un nœud de l’arbre de décision. |
| `answerSeconds` | number | Objectif de délai maximal en secondes avant la prise en charge d’un contact. |
| `appliedLoads` | array | Charges fournies avec leur position ou leur emprise exacte dans un modèle statique défini. |
| `area` | number | Superficie indiquée d’un étage ou d’un ensemble de locaux, dans l’unité spatiale commune. |
| `arrival` | integer or number | Instant d’arrivée fourni pour un enregistrement dans un repère temporel commun. |
| `arrivalRate` | integer or number | Nombre d’unités de travail qui arrivent par unité de temps déclarée, fourni pour un modèle de file d’attente. |
| `arrivals` | array | Heures d’arrivée fournies pour les enregistrements d’un couloir, selon une même horloge sur une seule journée. |
| `aspect` | string | Aspect comparé sur une ligne avant/après. |
| `artboard` | object | Limites fournies du plan de travail défini pour une création graphique en deux dimensions. |
| `assemblies` | array | Sous-ensembles fournis avec leurs identifiants et le nombre d’exemplaires requis pour un assemblage fini. |
| `assemblyId` | string | Référence exacte à un ensemble ou à un sous-ensemble fourni. |
| `assessments` | array | Évaluations de l’admissibilité ou du niveau de préparation des candidats, à raison d’une évaluation unique par couple rôle-candidat. |
| `asset` | object | Graphisme source fourni avec son identifiant et ses dimensions géométriques. |
| `assets` | array | Actifs financiers disponibles pour constituer un portefeuille sur un même horizon. |
| `assignedSeats` | integer | Postes de travail attribués à une équipe dans un îlot de bureaux. |
| `asOf` | string | Heure fournie au format 24 heures (`HH:MM`) à laquelle l’état des lieux a été relevé. |
| `attributes` | array | Critères de comparaison des options. |
| `atoms` | array | Atomes fournis avec leurs identifiants dans un modèle de Lewis fini prédéfini. |
| `atRiskLabel` | string | Libellé de légende des éléments jugés à risque parce qu’ils reposent sur une pièce fragile, par exemple « Tombe avec elle ». |
| `atRiskTimes` | array | Instants fournis en ordre strictement croissant à partir de 0. Ils fixent les graduations de l’axe du temps d’une courbe de survie et les moments où le tableau indique les effectifs à risque calculés. |
| `audience` | string | Public auquel s’adresse un plan ou un service cartographié. |
| `averageAssets` | number | Moyenne du total de l’actif sur la période comptable. |
| `averageEquity` | number | Capitaux propres moyens sur la période comptable, pour le même périmètre de participation que le résultat net. |
| `axis` | object | Axe unique et nommé d’un spectre, avec son libellé et ses extrémités basse et haute. |
| `averageLabel` | string | En-tête d’une ligne ou libellé d’un repère indiquant une moyenne calculée. |
| `backLabel` | string | Nom de la rangée arrière d’une disposition à deux rangées, réservée aux éléments volontairement reportés, par exemple « En attente ». |
| `backstage` | string | Activité du service qui reste invisible pour le client à une étape du parcours. |
| `ballots` | array | Bulletins de vote distincts, avec leur classement des choix et les effectifs fournis. |
| `bands` | array | Tranches d’une quantité facturée à l’usage. |
| `bandwidth` | number or integer | Demi-largeur fournie du support de lissage dans un modèle de densité donné, exprimée dans l’unité de l’axe des observations. |
| `bankTransactions` | array | Écritures de relevé bancaire fournies avec leurs groupes de rapprochement lorsque ces derniers sont explicitement connus. |
| `bars` | array | Barres d’un graphique à barres horizontales ou verticales. |
| `base` | number | Résultat fourni du scénario de référence par rapport auquel se mesurent les variations de l’analyse de sensibilité. |
| `baseCharge` | integer | Montant fixe dû avant l’application des tranches progressives de consommation. |
| `baseLabel` | string | En-tête qui nomme le scénario de référence d’une analyse de sensibilité, par exemple « Scénario de référence ». |
| `baselineCount` | integer | Nombre de mesures initiales servant à estimer les limites de référence du procédé. |
| `basket` | string | Identifiant exact du panier auquel appartient un achat enregistré. |
| `baskets` | array | Paniers ou tickets de caisse nommés qui regroupent les produits achetés ensemble. |
| `bay` | integer | Numéro de l’emplacement de prélèvement, à partir de 1 en comptant depuis l’allée transversale avant. |
| `bays` | integer | Nombre de postes de travail ou d’emplacements de stockage qui se répètent le long d’une rangée ou d’une allée. |
| `baySpacing` | number | Distance en mètres entre deux emplacements de prélèvement successifs. |
| `benefit` | integer | Bénéfice attribuable à un projet retenu, exprimé en unités entières et cumulable avec les autres bénéfices. |
| `benefitUnit` | string | Unité commune des bénéfices cumulables des projets. |
| `better` | string | Sens d’évolution favorable indiqué pour une mesure, à la hausse (`higher`) ou à la baisse (`lower`). |
| `ball` | object | Position de référence du ballon fournie en direction du but, dans l’instantané défini des positions sur le terrain. |
| `basis` | string | Indique si les valeurs du graphique sont des quantités ou des pourcentages d’un même total. |
| `bearing` | integer | Angle fourni d’où vient le vent, en degrés dans le sens horaire dans un plan défini par les axes nord et est. Par vent calme, fournissez explicitement `null`. |
| `bids` | array | Ordres identifiés du carnet d’allocation, avec prix et quantité. |
| `billedQuantity` | integer | Nombre entier d’unités facturées indiqué sur une ligne de facture rapprochée. |
| `billedUnitPrice` | number | Prix unitaire facturé indiqué sur une ligne de facture rapprochée. |
| `bleed` | number | Fond perdu indiqué sur chaque côté du visuel au-delà du format de coupe final. |
| `bonds` | array | Liaisons fournies avec leurs identifiants entre des atomes précisément désignés dans un modèle fini défini. |
| `boats` | array | Éléments représentés par des bateaux amarrés qui flottent sur un niveau de référence fourni. La valeur fournie de chaque élément détermine sa position par rapport à ce niveau. |
| `both` | integer | Effectif appartenant aux deux ensembles à la fois dans un état des lieux portant sur deux ensembles. |
| `backgroundTint` | integer or number | Composante de fond fournie pour l’un des colorants d’impression déclarés. |
| `bc` | string | Libellé de l’intersection du deuxième ensemble et du troisième. |
| `before` | object or string or number | Volet « avant » d’une comparaison ou valeur « avant » d’une ligne. Utilisez un nombre pour un tracé à l’échelle. |
| `beforeLabel` | string | Nom du volet « avant » d’un graphique avant/après, affiché dans la légende. |
| `belowLabel` | string | Libellé de légende qui indique le sens d’un repère sur la ligne de référence fournie ou au-dessous, par exemple « Rentable à ce prix ». |
| `bestFor` | string | Situation dans laquelle une option est le bon choix. |
| `billingMode` | string | Mode de facturation des tranches de consommation. |
| `birthAssignment` | string | Mention explicite fournie sur le sexe assigné à la naissance, y compris, le cas échéant, l’indication qu’aucun sexe n’a été assigné. |
| `birthYear` | integer | Année de naissance fournie pour une personne, selon le calendrier grégorien. |
| `bins` | array | Intervalles numériques fournis avec le nombre d’observations de chacun. |
| `binWidth` | integer | Largeur de chaque intervalle dans une distribution regroupée en classes de même largeur. |
| `booked` | number | Montant des ventes signées pour la période et dans la devise du rapport. |
| `bottomHeight` | integer | Hauteur fournie du bord inférieur d’un écran vertical. |
| `breakdown` | array | Décomposition fournie d’une partie d’un tout en sous-parties. Leur somme doit être exactement égale à la partie détaillée. |
| `breakdownOf` | string | Libellé exact de la partie du tout que détaille la décomposition. |
| `breakers` | array | Circuits d’un tableau de disjoncteurs, par ordre numérique, avec pour chacun la charge fournie rapportée à sa propre capacité et l’indication du déclenchement éventuel. |
| `bits` | string | Combinaison exacte de bits d’entrée dans l’ordre déclaré des variables booléennes. |
| `block` | string | Bloc prédéfini du canevas que remplit une entrée. |
| `blockers` | array | Obstacles qui, ensemble, forment une barrière. Chacun correspond à une rangée du mur, en partant de la base. |
| `blockersLabel` | string | Nom de la barrière formée par les obstacles, affiché en titre au-dessus d’eux. |
| `blocks` | array | Blocs nommés d’un canevas, chacun contenant des points, ou éléments fixes d’un cadre d’analyse précis. |
| `boardSize` | integer | Nombre fourni d’intersections sur chaque axe d’un plateau fini représenté en entier. |
| `borderWidth` | integer or number | Épaisseur fournie de la bordure du graphisme source, dans l’unité de son système de coordonnées. |
| `bottomLeft` | string | Libellé du quadrant inférieur gauche. |
| `bottomRight` | string | Libellé du quadrant inférieur droit. |
| `bottom` | integer or number | Retrait fourni par rapport au bord inférieur de la source, dans l’unité du système de coordonnées indiqué. |
| `boundary` | object | Groupe extérieur qui englobe tous les autres groupes. |
| `boxes` | array | Emprises positionnées de boîtes opaques, fournies avec la hiérarchie exacte de leurs contextes et leurs niveaux d’empilement dans la source. |
| `branches` | array | Branches qui partent d’un sujet central. |
| `branchLabel` | string | En-tête au-dessus des noms des branches. |
| `budget` | integer or number | Plafond de dépenses indiqué pour un lot, une offre admissible ou un registre d’engagements, dans l’unité de montant déclarée. |
| `buffers` | array | Marges de sécurité fournies, avec pour chacune la réserve disponible et l’exposition qui la sollicite, exprimées dans une même unité. |
| `buffer` | integer | Réserve pour imprévus déclarée en unités entières pour un plan ou un déploiement. |
| `bufferUsed` | integer | Nombre entier d’unités de la réserve pour imprévus déjà consommées à un point de contrôle. |
| `buckets` | array | Tranches plafonnées alimentées par un seul montant fourni, dans un ordre de priorité strict. Chaque tranche reçoit jusqu’à sa capacité avant que l’excédent passe à la suivante. |
| `cabinetDepth` | integer | Profondeur fournie entre le fond du meuble et sa façade fermée, dans l’axe de déplacement du tiroir. |
| `calendars` | array | Calendriers identifiés, avec les jours de la semaine normalement pris en compte, précisés un par un. |
| `callouts` | array | Libellés qui pointent vers différentes parties du sujet. |
| `candidateLabel` | string | En-tête de la colonne des candidats. |
| `candidates` | array | Choix possibles dans une décision fondée sur une notation ou un classement. |
| `candidateStarts` | array | Deux positions de départ possibles fournies avec leurs libellés pour la tâche déplaçable d’une comparaison. |
| `capitalCall` | number | Capital versé à un fonds par les investisseurs pendant la période indiquée. |
| `cards` | array | Cartes qui composent une mise en page. |
| `capacity` | integer or number | Quantité disponible d’une ressource, explicitement fournie sur la même base que les engagements. |
| `capacityLabel` | string | En-tête qui nomme la quantité disponible de la ressource explicitement indiquée. |
| `cars` | array | Cabines ou groupes d’ascenseurs fournis avec leurs noms et la liste exacte des niveaux desservis. |
| `cartonLength` | number | Longueur fournie de l’emprise du carton dans le sens de la longueur de la palette. |
| `cartonWidth` | number | Largeur fournie de l’emprise du carton dans le sens de la largeur de la palette. |
| `cashFlows` | array | Encaissements ou décaissements datés et attribués à des projets d’investissement. |
| `cashReceived` | number | Montant effectivement encaissé pendant la période pour le contrat déclaré ou pour l’ensemble du registre des règlements. |
| `caught` | integer | Nombre entier fourni d’unités qu’un filet de sécurité, un contrôle ou une règle a arrêtées, en regard des unités qui ont échappé au dispositif. |
| `ceiling` | number | Valeur limite de la réponse modélisée d’un canal soumis à saturation. |
| `censored` | integer | Sujets dont le suivi prend fin à l’âge indiqué sans que l’événement ait été observé. |
| `centerSeats` | integer | Nombre de places dans le bloc central d’une rangée. |
| `challenges` | array | Objections fournies avec leurs réponses et le rattachement précis aux arguments à l’appui. |
| `changeLabel` | string | En-tête d’un écart calculé par rapport à la période précédente, par exemple « Par rapport à juillet ». |
| `channels` | array | Canaux médiatiques nommés, avec leurs dépenses et les paramètres de leur modèle de réponse. |
| `cheap` | number | Proportion des personnes interrogées qui jugent un prix donné bon marché, y compris celles qui le jugent trop bas. |
| `checkpoints` | array | Points de contrôle enregistrés, par exemple des copies de restauration, des relevés d’état datés ou des fenêtres de prévision datées. |
| `choice` | string | Option de décision à laquelle se rattache un résultat. |
| `choices` | array | Choix de catégories fournis et rattachés à des dimensions précisément nommées. |
| `claim` | string | Proposition centrale fournie qu’examine le diagramme d’argumentation. |
| `claims` | array | Sinistres indépendants fournis, évalués selon une même règle par événement. |
| `classes` | array | Catégories de billets nommées avec leurs valeurs faciales. |
| `clientVersion` | string | Référence exacte à la version du client fournie dans une combinaison de versions compatibles entre elles. |
| `clientVersions` | array | Libellés complets fournis pour l’axe des versions du client. |
| `cliffMonths` | integer | Nombre de mois de service avant la première acquisition de droits. |
| `closePrice` | number | Cours de clôture fourni pour une séance observée. |
| `closures` | array | Dates dérogatoires fournies qui suspendent le travail normalement prévu. |
| `cohort` | string | Cohorte précise à laquelle se rapporte une observation. |
| `color` | string | Couleur d’un matériau ou d’un ingrédient représenté en coupe, sous forme de code hexadécimal à six chiffres. |
| `combinations` | array | Sélections nommées comportant exactement un choix fourni par dimension catégorielle. |
| `completed` | integer | Quantité entière de travail achevé indiquée pour une période, à déduire du travail restant. |
| `commissionPercent` | number | Taux marginal de commission sur les ventes, en pourcentage des commandes attribuées dans une tranche. |
| `commitments` | array | Besoins en ressources prévus dans les données fournies. Ils peuvent laisser une partie de la capacité inutilisée ou la dépasser. |
| `compartments` | array | Compartiments égaux de taille fixe d’un même contenant, dans l’ordre fourni, chacun avec une quantité fournie représentée par des unités dénombrables. |
| `capInsets` | object | Retraits fournis dans les coordonnées de la source qui délimitent les coins fixes et, sur chaque axe, une bande centrale étirable. |
| `categories` | array | Libellés ordonnés sur l’axe des catégories d’un graphique ou branches qui regroupent des causes. |
| `category` | string | Catégorie en surtitre d’une carte ou référence exacte à la catégorie d’une cause dénombrée. |
| `cells` | array | Cellules d’une grille, chacune positionnée par `row` et `column`. |
| `children` | array | Éléments enfants fournis, dans leur ordre d’origine. |
| `chromosomes` | array | Chromosomes homologues porteurs d’un centromère, fournis avec leurs identifiants pour illustrer un jeu complet de chromosomes. |
| `clauses` | array | Règles ordonnées fournies pour une grammaire de jetons, chacune conservant ses séquences possibles et ses bornes de répétition. |
| `classLabels` | object | Traductions facultatives de toutes les classes fixes d’un graphique de classification. |
| `cliffLabel` | string | En-tête qui nomme la limite où un état ordonné peut basculer brusquement dans le désordre, par exemple « Précipice de la complaisance ». |
| `causes` | array | Causes d’une analyse de cause à effet, regroupées par catégorie ou précisant les chemins exacts vers un événement de perte de contrôle. |
| `center` | string | Libellé au centre d’un anneau, d’une intersection ou d’un panneau de proposition de changement. |
| `cd` | string | Libellé de l’intersection du troisième ensemble et du quatrième. |
| `centerLabel` | string | En-tête qui précise ce que représente `center`, par exemple un objectif commun. |
| `championLabel` | string | En-tête qui indique le titre du vainqueur final d’un tournoi à élimination directe, par exemple « Champion ». |
| `change` | string | Variation fournie pour un indicateur, affichée telle quelle. |
| `changeovers` | array | Durées de réglage fournies pour passer d’un état de fonctionnement précis à un autre, en tenant compte du sens de transition. |
| `changes` | array | Lignes d’une comparaison avant/après. |
| `attacks` | array | Attaques musicales fournies dans l’ordre, avec leurs durées exprimées dans l’unité de temps rythmique indiquée. |
| `barres` | array | Barrés fournis, chacun indiquant les cordes précises de l’instrument couvertes par un même doigt sur une seule case. |
| `baseId` | string | Face exacte du patron qui sert de référence à l’orientation définie du pliage en polyèdre. |
| `characteristics` | array | Caractéristiques techniques fournies dont le diagramme montre les relations et les corrélations deux à deux. |
| `characteristicId` | string | Référence exacte à une caractéristique technique fournie. |
| `characteristicIds` | array | Références exactes aux caractéristiques techniques fournies qui forment une paire de corrélation sans ordre particulier. |
| `check` | object | Décision sur laquelle revient la boucle d’un processus de nouvelle tentative. |
| `checked` | boolean | Indique si une tâche est terminée. |
| `chasm` | string | Note sur le fossé qui sépare les premiers adeptes de la majorité précoce sur une courbe d’adoption. |
| `chip` | string | Texte court de la pastille d’une étape. |
| `chipKind` | string | Nature du contenu de la pastille d’une étape. |
| `code` | string | Code court d’un repère, composé d’une lettre ou d’un chiffre et désignant une entrée de `codes`. |
| `codes` | array | Légende d’une grille codée qui associe chaque code à sa signification. |
| `cohorts` | array | Groupes dont les membres ont commencé ensemble, avec pour chacun l’effectif initial et l’effectif qui reste à chaque période suivante. |
| `colorants` | array | Liste complète fournie des composantes d’encre d’impression identifiées selon le modèle de séparation indiqué. |
| `column` | integer or string | Colonne d’une cellule, donnée selon le contrat par un indice à partir de 0 ou par l’identifiant exact de la colonne fournie. |
| `committed` | number | Montant supplémentaire des affaires engagées en cours, hors ventes déjà signées. |
| `comparisonLabel` | string | Nom d’affichage exact du groupe ou de la série de comparaison fournis. |
| `comparisonValue` | number | Valeur fournie pour l’élément de comparaison au même moment et selon la même base d’observation. |
| `componentUses` | array | Quantités de composants fournies pour un exemplaire de chaque sous-ensemble identifié. |
| `containers` | array | Conteneurs identifiés, avec leur niveau, leur pile et leur destination de déchargement. |
| `contracts` | array | Accords commerciaux nommés, avec leurs dates de préavis et de renouvellement. |
| `contribution` | number | Marge sur coûts variables fournie pour le produit, dans la même unité monétaire que le chiffre d’affaires. |
| `controlCount` | integer | Effectif total observé dans le groupe témoin d’une expérience. |
| `controlSuccesses` | integer | Nombre de conversions observées dans le groupe témoin. |
| `coreRadius` | number | Rayon extérieur fourni du mandrin, sous la matière enroulée. |
| `correlation` | number | Coefficient de corrélation entre les rendements des deux actifs déclarés. |
| `cost` | integer or number | Investissement requis pour un projet indivisible ou montant total comparable d’une offre fournie. |
| `costCells` | array | Ensemble complet des coûts observés fournis pour les couples scénario-option explicitement identifiés. |
| `courses` | array | Rangs de fil visibles dans l’extrait, fournis avec leurs identifiants dans l’ordre déclaré. |
| `columnAxis` | string | Libellé de l’axe des colonnes. |
| `columns` | array | Colonnes d’un tableau ou d’une grille. |
| `components` | array | Pièces d’un assemblage ou éléments énumérés dans une couche. |
| `coefficients` | array | Coefficients linéaires fournis dans l’ordre, correspondant exactement aux variables nommées X et Y. |
| `conclusion` | object | Conclusion tirée d’un sous-ensemble des nœuds fournis, avec son libellé et les nœuds concernés dans l’ordre de parcours de la boucle. |
| `constraints` | array | Inégalités linéaires fournies avec leurs noms qui délimitent un domaine admissible continu. |
| `contours` | array | Contours fermés des cibles, fournis avec leurs identifiants selon un modèle spatial explicitement déclaré. |
| `cons` | array | Arguments en défaveur. |
| `consLabel` | string | En-tête des arguments en défaveur. |
| `consumers` | array | Nœuds qui lisent les données d’un concentrateur. |
| `contenderLabel` | string | En-tête qui nomme les éléments en concurrence pour un nombre fixe de places, par exemple « Candidats » ou « Références produit ». |
| `contenders` | array | Noms exacts fournis des éléments en concurrence pour un nombre fixe de places (`capacity`). Les éléments auxquels la requête attribue une place figurent en premier. |
| `continuation` | array | Étapes qui suivent la réussite du contrôle dans une boucle de nouvelle tentative. |
| `condition` | string | Phénotype fourni dont l’état observé chez chaque personne est expliqué par la légende. |
| `consultandId` | string | Référence exacte à la personne fournie qui sollicite une consultation. |
| `count` | integer | Nombre d’observations ou de membres fournis dans un intervalle, une cohorte, une combinaison de catégories ou une trajectoire complète. Peut aussi désigner le nombre d’unités dans une composition complète de cent unités, de jetons explicitement fournis dans une place d’un réseau de Petri, de paires d’électrons partagées dans une liaison de Lewis déclarée ou de symboles consécutifs consommés ou émis par une opération déclarée. |
| `countLabel` | string | En-tête des effectifs fournis, par exemple les effectifs initiaux à côté des lignes de cohortes. |
| `counts` | array | Nombres d’observations fournis pour des intervalles consécutifs de même largeur dans une distribution. |
| `cutoff` | integer | Dernier instant inclus pour une expédition donnée, en temps écoulé. |
| `days` | number | Nombre de jours passés dans l’état actuel. |
| `deadline` | integer | Dernier instant autorisé fourni pour achever toutes les tâches requises selon le modèle déclaré, en temps écoulé. |
| `deals` | array | Ventes conclues imputées à la même période de commissionnement, par ordre chronologique. |
| `defectPercentages` | array | Pourcentages de défauts fournis pour la population sur une échelle de 0 à 100, pour une règle d’échantillonnage fixe. |
| `deliverySite` | object | Coordonnées et libellé fournis pour la destination finale de l’envoi. |
| `demand` | integer | Demande prévue de la clientèle de passage, en unités sur une période de capacité donnée. |
| `peakDemand` | number | Pointe de demande prévue que doit absorber une ressource, fournie dans la même unité que sa capacité (`capacity`). |
| `demandLabel` | string | En-tête qui indique ce que mesurent les pointes de demande fournies, par exemple « Pic de demande prévu ». |
| `devices` | array | Équipements installés avec leur position dans la baie et leur charge électrique. |
| `dimensionUnit` | string | Unité de longueur commune indiquée pour les dimensions extérieures des colis. |
| `directDistance` | number | Distance fournie entre un point d’origine et le site de réception par l’itinéraire direct. |
| `dispatches` | array | Départs fournis avec leurs noms et leurs heures limites selon une horloge commune. |
| `displayDistance` | integer | Position horizontale fournie de l’écran sur l’axe commun d’une vue en coupe. |
| `displayPlane` | object | Positions et limites verticales de l’écran fournies dans une coupe montrant les lignes de visée. |
| `distance` | integer | Décalage arrière fourni en octets à partir de la position de sortie courante, dans un modèle de décodage par littéraux et copies. |
| `densityModel` | string | Modèle mathématique de lissage fourni explicitement, à distinguer des valeurs observées et d’une distribution de population déduite des observations. |
| `correlations` | array | Corrélations qualitatives fournies entre des paires précisément identifiées de caractéristiques techniques. |
| `coverage` | string | Déclaration explicite du caractère complet ou partiel des observations fournies et, le cas échéant, de la condition initiale. |
| `crossings` | array | Opérations locales de croisement des brins par-dessus ou par-dessous, fournies dans l’ordre de la source. |
| `crossoverLabel` | string | Libellé de la première période où les gains calculés atteignent le cumul des versements, par exemple « Les gains rattrapent les versements ». |
| `criteria` | array | Critères sur lesquels les candidats ou les options sont évalués. |
| `critical` | number | Niveau indiqué auquel une réserve qui s’accumule devient instable, sur la même échelle que son contenu. |
| `currentLabel` | string | Nom des valeurs actuelles ou évaluées fournies, par exemple celui du repère de niveau actuel dans la légende d’une échelle de maturité. |
| `currentLevel` | string | Nom exact du niveau fourni auquel un élément est actuellement évalué. |
| `currentStage` | string | Titre exact de l’étape fournie que le parcours a atteinte. |
| `currentMarker` | object | Niveau actuel exact et libellé qui le signale. |
| `cta` | string | Texte de l’appel à l’action d’une formule tarifaire. |
| `cycles` | array | Cycles d’amélioration successifs dans l’ordre chronologique, avec pour chacun sa période, le niveau atteint et la norme qui a permis de le maintenir. |
| `customerNeeds` | array | Besoins des clients fournis avec des coefficients explicites d’importance relative. |
| `cut` | object | Polygone fourni qui définit une découpe à travers toutes les épaisseurs, dans le repère de la feuille une fois pliée. |
| `dataType` | string | Type d’un champ de données tel qu’il est écrit (`uuid`, `text`, `timestamp`). |
| `date` | string | Date d’un événement, telle qu’elle est écrite. |
| `dateLabel` | string | En-tête de la colonne des dates. |
| `delta` | number | Variation d’un indicateur. |
| `deltaUnit` | string | Unité de la variation d’un indicateur. |
| `department` | string | Service dont relève un membre. |
| `deathYear` | integer | Année de décès fournie pour une personne, selon le calendrier grégorien. |
| `delay` | string | Retard fourni pour un élément, tel qu’il est écrit, par exemple « 2 sem. ». |
| `deceased` | boolean | Indique explicitement si la personne est décédée, d’après les données fournies. |
| `departure` | number | Instant de départ fourni pour un enregistrement apparié, dans un repère temporel commun. |
| `departments` | array | Services placés sous la responsabilité d’un dirigeant. |
| `denominators` | array | Effectifs totaux fournis, en correspondance terme à terme avec les numérateurs ou les catégories indexés. |
| `denominator` | integer | Nombre total d’unités fourni comme base d’une proportion exacte. La valeur explicite `null` indique que le total est inconnu. |
| `description` | string | Texte secondaire sous un titre, un nom ou un libellé. |
| `depth` | integer or number | Étendue horizontale fournie sur le deuxième axe de l’emprise au sol d’une pièce ou d’un meuble. |
| `destination` | object | Position de destination fournie pour une entrée, définie par `x` et `y` sur les mêmes axes que sa position actuelle. |
| `detailLabel` | string | En-tête qui indique ce que chaque branche adapte à partir du sujet commun. |
| `detractorsLabel` | string | Nom traduit des détracteurs du Net Promoter Score, qui attribuent une note de 0 à 6. |
| `dimensions` | array | Facteurs catégoriels nommés, avec les choix fournis pour chacun. |
| `direction` | string | Sens du mouvement. Pour un indicateur, il s’agit d’une hausse (`up`), d’une baisse (`down`) ou d’une stabilité (`unchanged`). Pour un flux secondaire, il s’agit du côté par lequel il quitte le flux principal, vers le haut (`up`) ou vers le bas (`down`). |
| `downLabel` | string | Nom de la catégorie fournie des flux qui quittent le flux principal vers le bas. |
| `distanceFromStart` | number | Distance fournie le long de la ligne entre un arrêt et le premier arrêt, dans l’unité `distanceUnit`. Elle vaut 0 au premier arrêt. |
| `distanceUnit` | string | Unité commune fournie pour les distances des itinéraires. |
| `distribution` | number | Montant reversé en numéraire aux investisseurs du fonds pendant la période. |
| `doLabel` | string | En-tête des pratiques recommandées. |
| `dontLabel` | string | En-tête des pratiques à éviter. |
| `dropLabel` | string | En-tête de la part perdue à chaque étape par rapport à la précédente, calculée et arrondie, par exemple « Perte par rapport à l’étape précédente (arrondie) ». |
| `donts` | array | Pratiques à éviter. |
| `dos` | array | Pratiques recommandées. |
| `doors` | array | Cases numérotées d’un compte à rebours, dans l’ordre, chaque case s’ouvrant une fois le travail correspondant terminé. |
| `dropped` | array | Tailles fournies des éléments abandonnés ou manqués dans un groupe, à raison d’un repère par élément. |
| `drawerDepth` | integer | Longueur fournie du tiroir dans son axe de déplacement. |
| `drawerHeight` | integer | Hauteur verticale fournie du tiroir. |
| `drawers` | array | Tiroirs d’un meuble de haut en bas, à raison d’un tiroir par catégorie, chacun avec un effectif entier fourni. |
| `drawerTravel` | integer | Déplacement demandé du tiroir, mesuré depuis sa position entièrement fermée. |
| `drawerWidth` | integer | Largeur fournie du tiroir perpendiculairement à son axe de déplacement. |
| `drivingForces` | array | Facteurs qualitatifs explicitement fournis qui favorisent un changement proposé. |
| `drivers` | array | Forces qui font tourner un volant d’inertie. |
| `driverId` | string | Identifiant exact fourni de l’organe moteur dans une transmission mécanique définie. |
| `driverLength` | integer | Longueur fournie de la contre-goupille supérieure dans l’unité spatiale déclarée. |
| `duration` | integer or number | Durée écoulée fournie pour une activité dans une unité commune. |
| `durations` | array | Durées écoulées fournies dans le même ordre que les activités mesurées. |
| `demandRate` | integer or number | Rythme de consommation fourni d’un stock modélisé, par unité de temps indiquée. |
| `deposit` | number | Montant constant fourni qui s’ajoute au début de chaque période à un solde à intérêts composés. |
| `depositLabel` | string | En-tête des sommes versées sur un compte à intérêts composés, par exemple « Vos versements ». |
| `depletionLabel` | string | En-tête qui nomme le moment calculé où une capacité s’épuise au rythme de consommation actuel, par exemple « Épuisement des heures disponibles ». |
| `durationLabel` | string | En-tête qui précise ce que représentent les durées tracées, par exemple « Nombre moyen de jours par étape ». |
| `durationUnit` | string | Unité commune exacte dans laquelle sont fournies les durées écoulées. |
| `earliest` | integer | Premier instant de fin possible fourni en temps écoulé dans une estimation à trois points. |
| `earliestDate` | string | Date de livraison au plus tôt fournie dans une fenêtre de prévision explicitement enregistrée. |
| `elapsed` | integer | Temps déjà écoulé fourni depuis le début d’une suite de durées consécutives, dans leur unité commune. |
| `earnedValue` | number | Valeur budgétée cumulée du travail réalisé à la date d’arrêté. |
| `edgeLabel` | string | Libellé de légende qui explique le lien tracé entre deux nœuds, par exemple « Intégré » ou « Comptes partagés ». |
| `edges` | array | Liens entre les nœuds. |
| `effect` | object | Problème ou résultat qu’explique une analyse de cause à effet. |
| `effectiveDate` | string | Date fournie à laquelle un événement ou un changement enregistré a pris effet. |
| `effectLabel` | string | Nom court du résultat observé dans un diagramme de cause à effet avec dénombrement. |
| `elements` | array | Membres d’un ensemble ou d’une intersection. |
| `end` | integer or number or string | Fin d’un intervalle, sous la forme d’une date telle qu’elle est écrite, d’une borne numérique ou d’un indice entier de créneau. |
| `exposure` | number | Pression ou demande fournie qui s’exerce sur une marge de sécurité ou sur les limites d’un risque, dans la même unité. |
| `exposureLabel` | string | En-tête qui indique ce que mesurent les expositions, par exemple « Baisse potentielle de l’EBITDA ». |
| `risks` | array | Risques fournis avec, pour chacun, les limites d’appétence, de tolérance et de capacité ainsi que l’exposition actuelle, selon une même mesure. |
| `appetite` | number | Limite supérieure fournie du risque qu’une organisation accepte délibérément de prendre, dans l’unité de mesure de l’exposition. |
| `tolerance` | number | Limite supérieure fournie de l’écart acceptable au-delà du niveau d’appétence pour un risque, dans l’unité de mesure de l’exposition. |
| `endLabel` | string | Nom du point d’arrivée des itinéraires, en regard du point de départ `startLabel`. |
| `endMinute` | integer | Minute de fermeture d’une plage de travail récurrente, en comptant depuis minuit en heure locale. |
| `endPercent` | number | Valeur finale d’une limite fournie en points de pourcentage, où 1 représente 1 %. |
| `energyReference` | string | Référence commune fournie pour les coordonnées d’énergie. |
| `entries` | array | Entrées d’une liste, d’une chronologie, d’un classement ou d’une échelle ordinale nommée. |
| `entrances` | array | Portillons parallèles fournis pour le passage des personnes, avec pour chacun la file d’attente actuelle, le nombre d’entrées pendant la période de comptage et l’indication d’une éventuelle fermeture. |
| `entities` | array | Entités d’un modèle de données, chacune représentée par un cadre qui énumère ses champs. |
| `endpoints` | array | Points de départ et d’arrivée fournis dans l’espace pour une liaison ou un itinéraire. |
| `entity` | string | `id` de l’entité à laquelle appartient un champ. |
| `equipment` | array | Emprises des équipements identifiés et zones de maintenance nécessaires, fournies pour un étage défini. |
| `eventCount` | integer | Nombre d’événements observés à un stade donné du suivi parmi les sujets encore à risque. |
| `eventDate` | string | Date calendaire exacte fournie à laquelle le changement nommé prend effet. |
| `eventLabel` | string | Libellé court d’un événement ou d’un changement fourni, tracé à sa limite. |
| `events` | array | Points ou intervalles explicitement délimités sur une chronologie. |
| `evidence` | string | Observation ou proposition initiale fournie à l’appui d’un argument, y compris une proposition observée dont on modélise le rapport de vraisemblance conditionnel. |
| `evidenceRecords` | array | Enregistrements fournis dont chacun précise l’unique parent dont provient son élément de preuve. |
| `excessLabel` | string | En-tête du montant calculé de dépassement de la capacité par les engagements prévus. |
| `expectedReturn` | number | Rendement attendu de l’actif en pourcentage sur l’horizon indiqué. |
| `expensive` | number | Proportion des personnes interrogées qui jugent un prix donné élevé, y compris celles qui le jugent trop élevé. |
| `experiments` | array | Tests proposés fournis avec leur rattachement exact aux solutions envisagées. |
| `expiryYear` | integer | Année civile d’expiration d’un bail. |
| `externals` | array | Systèmes extérieurs au périmètre que le système étudié utilise ou qui font appel à lui. |
| `entrants` | array | Concurrents fournis avec leurs identifiants dans un tableau de tournoi déclaré complet. |
| `electronPairs` | array | Doublets non liants fournis avec leurs identifiants, chacun rattaché à un atome précis. |
| `exclusion` | object | Zone réservée fournie, indisponible pour le texte courant selon le modèle de mise en page déclaré. |
| `eyeDistance` | integer | Position horizontale fournie d’un œil sur l’axe commun d’une vue en coupe. |
| `eyeHeight` | integer | Hauteur des yeux fournie dans une coupe montrant les lignes de visée. |
| `facings` | integer | Nombre de paquets visibles côte à côte dans une rangée d’un même produit. |
| `factor` | number | Facteur multiplicatif fourni qui s’applique à une grandeur mesurée à chaque intervalle complet. |
| `factors` | array | Facteurs internes et externes identifiés auxquels se réfèrent les stratégies proposées. |
| `faces` | array | Faces d’un polyèdre fournies avec leurs identifiants et leurs positions exactes dans les cellules du plan. |
| `failedSupplierId` | string | Référence exacte au fournisseur retiré du modèle d’affectation. |
| `failure` | string | Description du problème survenu à l’unique étape signalée comme défaillante dans un processus. |
| `firstAcceptedCount` | integer | Nombre de membres de la cohorte initiale acceptés dès le premier examen. |
| `firstCompletion` | integer | Temps écoulé fourni jusqu’à la première exécution achevée d’une action récurrente. |
| `firstDue` | integer | Première échéance fournie, mesurée depuis le début d’une plage de travail récurrent. |
| `firstOnly` | integer | Effectif appartenant exclusivement au premier ensemble à l’instant où la couverture est mesurée. |
| `floats` | array | Quantités fournies qui maintiennent un sujet à flot face à ses engagements (`commitments`), sur une même base de mesure. |
| `floor` | string | Étage précis auquel se rapporte le bail déclaré. |
| `floors` | array | Niveaux d’un bien immobilier, de bas en haut, avec leur superficie locative. |
| `focusLabel` | string | Libellé exact qui identifie l’unique observation fournie à mettre en évidence. |
| `foreignAmount` | integer | Montant notionnel en devise étrangère fourni pour le règlement visé par la comparaison. |
| `foreignUnit` | string | Nom exact de l’unité de devise étrangère dans le modèle de règlement indiqué. |
| `forwardRate` | number | Montant en monnaie nationale fourni par unité de devise étrangère pour un règlement à taux fixe défini. |
| `fragments` | array | Intervalles de brins fils fournis avec leurs identifiants aux positions déclarées sur le schéma de la fourche de réplication. |
| `fragile` | string | Nom exact de la seule pièce fournie pour laquelle le diagramme retrace les effets d’une défaillance. |
| `fragileLabel` | string | Libellé de légende de la pièce fragile fournie, par exemple « Point de défaillance unique ». |
| `formalCharge` | integer | Charge formelle fournie d’un atome selon la convention de répartition des électrons retenue pour le schéma de Lewis. |
| `frame` | string | Convention du repère d’observation fournie pour préciser à quel événement correspondent les positions observées. |
| `frames` | array | Cadres sortis d’une ruche dans l’ordre de la requête, à raison d’un cadre par équipe ou ressource, chacun avec une charge fournie en pourcentage de sa propre capacité. |
| `frictions` | array | Points de friction fournis dans l’ordre des étapes d’un parcours, au plus un par étape, chacun avec le nom de l’étape, la cause et le pourcentage d’arrivées perdues à cet endroit. |
| `finger` | integer | Numéro fourni du doigt de la main qui joue au point de contact avec un instrument. |
| `folds` | array | Plis successifs fournis dans l’ordre selon la convention de pliage de la feuille indiquée. |
| `forecastDates` | array | Dates prévisionnelles enregistrées des jalons, dans l’ordre exact des dates de suivi, à raison d’une prévision par date. |
| `gates` | array | Points de décision entre étapes consécutives, chacun précisant la décision et le critère à remplir pour passer à la suite. |
| `gears` | array | Roues dentées fournies avec leurs identifiants et leurs nombres réels de dents. |
| `grade` | string | Échelon salarial exact auquel correspond une rémunération observée pour une personne en poste. |
| `grades` | array | Échelons de rémunération ordonnés avec leurs fourchettes de salaire. |
| `grants` | array | Attributions de titres de participation avec, pour chacune, le nombre d’actions et le calendrier d’acquisition des droits. |
| `groupRate` | number | Marge nette sur coûts variables par chambre réservée au groupe envisagé. |
| `handleSeconds` | number | Durée moyenne en secondes pendant laquelle un contact présenté occupe un agent. |
| `hedgedAmount` | integer | Nombre entier fourni d’unités du montant notionnel en devise étrangère couvertes par un contrat à taux fixe. |
| `highPrice` | number | Cours maximal fourni pour la séance, dans l’unité de prix commune. |
| `holders` | array | Détenteurs actuels fournis de parts entières d’une même catégorie de titres de propriété. |
| `holdingPercent` | number | Coût annuel de possession du stock en pourcentage de la valeur unitaire. |
| `holes` | array | Éléments fournis, chacun représenté par un trou de golf. Le nombre prévu correspond au par et le nombre réalisé aux coups joués. |
| `holeRadius` | number | Rayon fourni de chaque trou circulaire dans un schéma de fixation. |
| `horizonLength` | integer | Durée fournie de la fenêtre d’un modèle à partir de l’instant zéro. |
| `horizontalRun` | integer | Distance horizontale fournie le long d’un tronçon de rampe. |
| `hubDistance` | number | Distance fournie entre le point d’origine d’un envoi et la plateforme de transbordement. |
| `hypothesis` | string | Proposition fournie que l’on compare à son complément exact dans un modèle de probabilité binaire. |
| `hypotheses` | array | Hypothèses fournies de même rang à examiner, sans les présenter comme des causes établies. |
| `fail` | string | Libellé de la branche suivie en cas d’échec d’un contrôle. |
| `feature` | string | Fonctionnalité décrite par une ligne du tableau. |
| `features` | array | Fonctionnalités d’un produit ou d’une formule, ou caractéristiques présentées sous forme de cartes. |
| `feeling` | string | Ressenti d’une personne à une étape du parcours. |
| `feelingLabel` | string | Mots qui décrivent ce ressenti. |
| `fields` | array | Champs d’un modèle de données qui précisent leur entité, ou champs ordonnés d’une trame de protocole avec les longueurs fournies. |
| `flagged` | boolean | Indique si un élément porte le repère fourni par le modèle pour le signaler. Le champ `flagLabel` en explique le sens. |
| `flagLabel` | string | Libellé de légende qui explique le signe apposé sur les éléments signalés. |
| `footer` | array | Dernière ligne d’un tableau, avec une valeur fournie par colonne, par exemple des totaux. |
| `fixedCost` | integer | Coût fixe positif ou nul fourni en sous-unités monétaires entières pour un modèle de coût donné. |
| `focus` | string | Libellé exact de l’unique partie mise en avant dans un graphique, par exemple la part affichée au centre de chaque anneau ou l’élément dont la ligne ressort dans une matrice de relations. |
| `footnote` | string | Source ou remarque sous un élément. |
| `foundCount` | integer | Nombre entier fourni d’éléments pertinents trouvés dans l’ensemble examiné. |
| `foundLabel` | string | Nom des éléments pertinents trouvés dans l’ensemble examiné, par exemple « Signalés par les règles ». |
| `foundation` | object | Socle situé sous les piliers. |
| `from` | string | Identifiant exact de l’enregistrement source d’une relation ou d’une opération déclarée. |
| `fullSupportEnd` | string | Date de fin de l’assistance complète, exclue de cette période. L’assistance de maintenance commence à cette date. |
| `extendedSupportEnd` | string | Date de fin de l’extension d’assistance payante et facultative qui suit `supportEnd` pour une version donnée. Cette date est exclue de la période d’extension. |
| `fromCardinality` | string | Nombre d’occurrences de l’entité `from` qui participent à une relation. |
| `frontLabel` | string | Nom de la rangée avant d’une disposition à deux rangées, réservée aux éléments dont on s’occupe en priorité, par exemple « Priorités du moment ». |
| `frontstage` | string | Activité du service visible par le client à une étape du parcours. |
| `growthLabel` | string | En-tête des gains que la capitalisation a ajoutés au solde en plus des versements, par exemple « Croissance du placement ». |
| `group` | string | Groupe auquel appartient un élément. |
| `goods` | array | Ressources identifiées fournies avec la totalité des quantités disponibles et leurs unités. |
| `goal` | string | But général auquel concourt un ensemble d’objectifs. |
| `goals` | array | Objectifs fournis pour lesquels des sommes sont mises de côté, chacun avec le montant atteint et la cible dans une même unité. |
| `gender` | string | Catégorie de genre explicitement fournie. |
| `gapLabel` | string | Nom de l’écart entre l’état actuel et l’état visé, affiché à côté de l’accolade qui en indique l’étendue. |
| `gaps` | array | Lacunes fournies dans la couverture d’un filet de sécurité, chacune avec l’exposition laissée sans protection et le nombre d’unités qui sont passées au travers. |
| `groups` | array | Groupes qui contiennent des éléments. |
| `handoffs` | array | Passages ordonnés entre étapes consécutives. Il y a un passage de moins que d’étapes. Chaque passage précise son nom et l’effectif perdu indiqué à cet endroit. |
| `headline` | object | Indicateur principal. |
| `hardLabel` | string | En-tête des éléments tangibles d’un cadre d’analyse qui distingue les éléments tangibles et intangibles. |
| `heat` | string | Intensité d’une cellule de grille. |
| `height` | integer or number | Étendue verticale fournie d’une forme dans l’espace, dans l’unité du système de coordonnées déclaré. |
| `heightLabel` | string | En-tête de la seconde grandeur représentée par la hauteur du solide associé à une partie, en complément de `value`, par exemple « Croissance » ou « Score de risque ». |
| `heightUnit` | string | Unité commune des valeurs `heightValue`. |
| `heightValue` | number | Seconde grandeur d’une partie, représentée à l’échelle par la hauteur du solide à partir de zéro, en complément de `value` que représente l’angle ou l’aire. |
| `hydrogens` | integer | Nombre explicite d’atomes d’hydrogène liés, affiché selon la notation chimique abrégée déclarée. |
| `forecastLabel` | string | En-tête de la période de prévision qui prolonge l’historique des valeurs réelles sur un graphique. |
| `forecast` | object | Paire qui définit une prévision, avec sa première période exacte dans `start` et le libellé affiché dans `label`. |
| `foreground` | object | Emprise fournie avec son identifiant pour le graphisme au premier plan selon l’ordre de dessin indiqué. |
| `foregroundTint` | integer or number | Composante de premier plan fournie pour l’un des colorants d’impression déclarés. |
| `hero` | object | Carte principale mise en avant. |
| `high` | string | Libellé de l’extrémité haute d’un axe. |
| `highInput` | string | Hypothèse haute fournie pour une variable d’entrée testée dans une analyse de sensibilité, par exemple « +10 % ». |
| `highValue` | number | Résultat fourni pour l’hypothèse haute d’une variable d’entrée. |
| `highlight` | object | Élément à mettre en avant et badge qu’il porte. |
| `hops` | array | Points de passage successifs d’une requête, dans l’ordre. |
| `horizon` | string | Horizon de la feuille de route auquel appartient un élément. |
| `horizons` | array | Horizons fixes d’un modèle des horizons de croissance, dans l’ordre. |
| `hourglasses` | array | Enveloppes limitées représentées côte à côte par des sabliers, chacune avec son total et la quantité consommée. |
| `hub` | object | Centre auquel se rattache tout le reste. |
| `hurdles` | array | Obstacles rencontrés dans l’ordre en chemin vers un objectif, chacun représenté par une haie dont la hauteur correspond à son score. |
| `housings` | array | Éléments suivis, chacun représenté par un boîtier de signalisation dont les voyants s’allument depuis le bas jusqu’au niveau du score. |
| `icon` | string | Identifiant d’une icône. |
| `id` | string | Identifiant auquel font référence les liens et les éléments parents. |
| `importance` | integer | Coefficient sans dimension fourni pour l’importance relative d’un besoin du client. |
| `inset` | number | Distance uniforme fournie entre le bord de coupe et la zone de sécurité, vers l’intérieur. |
| `instrument` | string | Nom fourni d’un instrument de musique à hauteur indéterminée. |
| `inbound` | boolean | Indique si le lien d’un nœud de contexte pointe vers le système. |
| `hiddenLabel` | string | Nom des éléments pertinents de l’ensemble examiné qui n’ont pas été trouvés, par exemple « Toujours non détectés ». |
| `inCount` | integer | Nombre entier fourni d’entrées dans une population au cours d’une période, par exemple les embauches ou les nouveaux clients. |
| `inLabel` | string | Nom des entrées dans une population à chaque période, par exemple « Embauches », en regard de `outLabel`. |
| `inService` | string | Libellé de l’élément fourni qu’une ressource de capacité limitée traite actuellement, distinct des éléments en attente. |
| `initiatives` | array | Travaux positionnés sur une feuille de route. |
| `input` | object | Séquence échantillonnée nommée fournie comme source d’une transformation discrète. |
| `inputs` | array | Ressources, données ou requêtes consommées par une transformation, ou entrées booléennes nommées d’une porte logique, dans l’ordre. |
| `intensity` | integer or number | Intensité physique incidente fournie selon l’unité et le modèle de propagation déclarés. |
| `intervalDays` | integer | Nombre entier de jours fourni entre deux copies consécutives conservées par un niveau de rétention. |
| `intervalLength` | integer | Durée écoulée commune à chaque intervalle de fonctionnement observé. |
| `introduced` | array | Travaux fournis qui s’ajoutent lors de la révision d’un plan ou d’un périmètre. |
| `introducedLabel` | string | En-tête des travaux ajoutés à un plan ou à un périmètre révisé. |
| `inputsLabel` | string | En-tête des entrées d’une transformation. |
| `inflows` | array | Quantités fournies qui alimentent les états d’une boucle depuis l’extérieur, avec pour chaque apport son état de destination, sa provenance et sa quantité. |
| `inflow` | number | Quantité entrante fournie pour une période, à comparer à la capacité (`capacity`) de cette même période. |
| `inflowLabel` | string | En-tête qui nomme ce qui arrive à chaque période pour comparaison avec la capacité. |
| `inlet` | object | Quantité fournie à l’entrée d’un flux linéaire avant tout retour partiel par une boucle, avec son libellé et sa description. |
| `issuedCount` | integer | Nombre total d’unités prélevées sur les lots réceptionnés disponibles selon l’ordre de sortie indiqué. |
| `issuedShares` | integer | Nombre entier fourni de parts de propriété ajoutées lors de l’émission déclarée. |
| `issues` | array | Problèmes cachés fournis, chacun avec son ampleur dans une unité commune et le nombre de mois entiers passés sans être détecté. |
| `jobs` | array | Arrivées ordonnées avec leurs durées de traitement pour un seul processeur. |
| `inviteCount` | integer | Nombre entier fourni d’invitations envoyées à une génération d’une boucle d’invitation ou de parrainage. Le champ `value` de cette génération indique le nombre d’invitations acceptées. |
| `inventoryDays` | number | Nombre moyen de jours pendant lesquels les articles restent en stock. |
| `investment` | number | Montant positif de l’investissement initial, débité au démarrage du projet. |
| `itemLabel` | string | En-tête de la colonne des éléments. |
| `items` | array | Entrées réparties entre les horizons d’une feuille de route. |
| `journalEntries` | array | Écritures de journal fournies avec leurs identifiants. Pour chacune, l’ensemble des lignes de débit et de crédit doit s’équilibrer dans le modèle déclaré. |
| `entryId` | string | Référence exacte à l’écriture de journal fournie qui contient une ligne d’imputation. |
| `itinerary` | array | Tronçons de trajet fournis dans l’ordre, sur des lignes précisément nommées, entre des références de stations. |
| `kernel` | object | Séquence de réponse échantillonnée et nommée dont on calcule le produit de convolution avec une séquence d’entrée fournie. |
| `kerf` | number | Largeur totale fournie de matière enlevée, centrée sur le tracé de coupe et exprimée dans l’unité spatiale déclarée. |
| `kind` | string | Variante choisie parmi un ensemble fixe. |
| `kindCounts` | array | Nombres entiers fournis de réponses à une enquête qui classent un élément dans chacune des catégories fixes d’une méthode, dans l’ordre des catégories. |
| `kinks` | array | Obstacles fournis dans l’ordre où un flux les rencontre, chacun arrêtant un pourcentage du flux qui lui parvient. |
| `kinds` | array | Noms et descriptions traduits fournis pour les catégories fixes d’une méthode, dans l’ordre de ces catégories. |
| `keys` | array | Profils complets fournis des hauteurs d’appui des clés, dans l’ordre initial des logements de goupilles. |
| `keyLifts` | array | Hauteurs d’appui fournies de la clé dans les logements de goupilles, dans leur ordre d’origine. |
| `keyResults` | array | Résultats clés mesurés des objectifs OKR. Chacun nomme son objectif dans `group` et précise sa valeur de départ, sa valeur actuelle et sa cible. |
| `label` | string | Texte court apposé sur un élément graphique autre qu’une carte. |
| `latestDate` | string | Date de livraison au plus tard fournie dans une fenêtre de prévision explicitement enregistrée. |
| `ledgerEntries` | array | Écritures d’encaissement du grand livre fournies avec leurs groupes de rapprochement lorsque ces derniers sont explicitement connus. |
| `leftLabel` | string | Nom du premier volet ou du volet gauche d’une comparaison par paires. |
| `leftSampleCount` | integer | Effectif de l’échantillon mesuré du côté gauche d’un segment apparié. |
| `leftSuccessCount` | integer | Nombre de réussites mesurées du côté gauche d’un segment apparié. |
| `limit` | number | Plafond de couverture fourni par événement après déduction de la part restant à charge. |
| `latest` | integer | Dernier instant de fin possible fourni en temps écoulé dans une estimation à trois points. |
| `layout` | string | Configuration exacte du mobilier ou du stock fournie pour un emplacement donné. |
| `lane` | string | Couloir dans lequel se trouve un élément. |
| `laneLabel` | string | En-tête de la colonne des couloirs. |
| `lanes` | array | Lignes d’un diagramme en couloirs. |
| `landingDepth` | integer or number | Profondeur fournie du palier supérieur d’un escalier, dans la direction horizontale de la volée. |
| `later` | string | Note sous l’horizon « Plus tard ». |
| `layer` | string | Couche à laquelle appartient un élément. |
| `layers` | array | Niveaux superposés d’un système. |
| `leader` | object | Personne à la tête d’une organisation. |
| `leadTime` | integer or number | Délai fourni entre une commande et sa réception dans un modèle de stock donné. |
| `leanPercentage` | number | Décalage latéral signé fourni entre le centre d’un élément empilé et celui de l’élément situé juste en dessous, en pourcentage de la demi-largeur de cet élément inférieur. Un décalage vers la gauche est négatif. |
| `leases` | array | Ensemble complet des locaux occupés figurant dans l’état locatif d’un bien immobilier. |
| `left` | object or integer or number | Volet gauche ou retrait fourni par rapport au bord gauche, dans l’unité du système de coordonnées déclaré. |
| `leftSupport` | integer | Position horizontale de l’appui gauche par rapport à l’origine de la plateforme. |
| `legs` | array | Tronçons de transport contigus entre points successifs de transfert de responsabilité. |
| `length` | integer or number | Longueur physique fournie d’une portée modélisée. |
| `lift` | integer | Déplacement vers le haut fourni pour une charge modélisée, dans l’unité de longueur déclarée. |
| `level` | string | Nom exact de la note ordinale fournie pour une cellule de grille. |
| `levelLabel` | string | En-tête qui précise ce qu’évaluent les niveaux d’une échelle ordinale, par exemple « Maturité », affiché au-dessus de la légende. |
| `levelNames` | array | Noms des niveaux d’une échelle ordinale. |
| `letters` | array | Termes d’un acronyme, dans l’ordre de ses lettres, chacun représenté par son initiale. |
| `levels` | array | Niveaux ordonnés d’une pyramide ou d’une échelle de maturité, ou seuils scalaires de courbes de niveau explicitement fournis. |
| `likelihoodRatio` | number | Rapport fourni des probabilités conditionnelles d’observer un indice selon que la proposition ou son complément se vérifie. |
| `ligands` | array | Substituants distincts fournis pour un même centre stéréogène tétraédrique déclaré. |
| `latitude` | number or integer | Latitude géographique fournie dans l’unité angulaire et selon le modèle de projection indiqués. |
| `lineItems` | array | Quantités et prix unitaires du devis rapprochés des quantités et prix facturés pour les lignes de facture identifiées. |
| `loadAmount` | number | Intensité d’une force ou d’un poids fourni, dans l’unité de charge déclarée. |
| `loadPercent` | number | Charge fournie en pourcentage de la capacité propre de l’élément. La valeur 100 correspond exactement à la pleine capacité et toute valeur supérieure à 100 indique une surcharge. |
| `loadLabel` | string | En-tête qui précise ce que mesurent les valeurs `loadPercent` fournies, affiché sur leur axe, par exemple « Taux d’utilisation de l’équipe ». |
| `losses` | array | Montants nommés fournis dans l’ordre de tracé, chacun réduisant le niveau de l’étape qu’il désigne. |
| `lossPercent` | integer | Pourcentage entier fourni du flux qui parvient à un obstacle et que celui-ci arrête. La valeur 20 représente 20 %. |
| `loadIntervals` | array | Plages de consommation à puissance constante fournies avec les identifiants exacts des calendriers correspondants. |
| `loadPosition` | integer | Position horizontale d’une force appliquée par rapport à l’origine de la plateforme. |
| `locations` | array | Points de service avec leurs coordonnées et la demande locale observée. |
| `lots` | array | Réceptions datées et libellées d’unités interchangeables, dans l’ordre où elles peuvent sortir du stock. |
| `longitude` | number or integer | Longitude géographique fournie dans l’unité angulaire et selon le modèle de projection indiqués. |
| `locations` | array | Lieux de travail successifs nommés, classés selon leur position le long d’une progression définie. |
| `loop` | string | Boucle à laquelle appartient une étape. |
| `loopCount` | integer | Nombre de fois indiqué où un parcours repasse au même endroit, par exemple pour des reprises, de nouvelles soumissions ou des contacts répétés. |
| `loops` | array | Boucles d’un cycle à deux boucles, y compris les séquences fermées exactes de liens orientés d’un modèle causal signé. |
| `loadUnit` | string | Unité d’une charge physique fournie, répartie ou ponctuelle selon les indications, distincte de l’unité de longueur de la portée. |
| `localTime` | integer | Instant fourni sur l’horloge locale à comparer aux phases et décalages temporels exacts déclarés, dans une même unité de temps. |
| `load` | integer | Force résistante fournie dans un modèle de levage donné. |
| `loads` | array | Charges électriques complexes fournies, en conservant les valeurs exactes de résistance et de réactance. |
| `low` | string | Libellé de l’extrémité basse d’un axe. |
| `lowInput` | string | Hypothèse basse fournie pour une variable d’entrée testée dans une analyse de sensibilité, par exemple « −10 % ». |
| `lowPrice` | number | Cours minimal fourni pour la séance, dans l’unité de prix commune. |
| `lowValue` | number | Résultat fourni pour l’hypothèse basse d’une variable d’entrée. |
| `machineSeconds` | number | Durée en secondes de fonctionnement autonome de l’équipement après le chargement manuel. |
| `manualSeconds` | number | Temps passé par un opérateur à un poste, en secondes. |
| `marks` | array | Repères codés d’une grille, chacun positionné par `row` et `column`. |
| `markValue` | integer | Nombre entier fourni de membres que représente chaque repère identique d’un graphique à unités. |
| `marginLabel` | string | Nom traduit de la marge d’une chaîne de valeur, fourni avec les noms traduits des autres groupes. |
| `marginPercent` | number | Marge fournie en pourcentage du même total que les parts des activités, où 1 représente 1 %. |
| `margin` | number | Réserve disponible fournie pour une marge de sécurité, dans la même unité que l’exposition correspondante. |
| `massUnit` | string | Unité commune fournie pour la masse réelle, la masse calculée à partir du volume et la masse facturée. |
| `majorityLabel` | string | Libellé du nombre minimal de contributeurs qui, du plus important au moins important, représentent ensemble plus de la moitié du total. Ce nombre est calculé, par exemple pour indiquer le « facteur d’autobus ». |
| `maturities` | array | Échéances d’une courbe de taux classées de la plus courte à la plus longue, chacune avec son libellé et sa durée en années dans `x`. |
| `maturity` | number | Montant du capital à rembourser pendant la période fournie pour un portefeuille fixe de dettes. |
| `maximum` | integer or number | Limite supérieure fournie de la quantité représentée. |
| `maxLeadTime` | integer | Délai maximal accepté, borne comprise, en jours entiers pour une comparaison de devis. |
| `measureLabel` | string | Nom d’affichage exact de la mesure fournie que représentent les effectifs enregistrés. |
| `members` | array | Personnes rattachées à des services, identifiants exacts des membres d’un ensemble ou personnes nommées habilitées à approuver avec leur poids dans le vote. |
| `merges` | array | Fusions fournies d’une classification hiérarchique, dans l’ordre où elles ont lieu. Chacune précise les deux membres et la distance à laquelle ils fusionnent. |
| `maxOccurs` | integer | Nombre total maximal d’occurrences autorisées d’une règle de grammaire fournie, borne comprise. |
| `midpoint` | number | Valeur de référence de la politique salariale dans une fourchette de rémunération fournie. |
| `middleLabel` | string | Libellé de la zone centrale volontairement vide entre deux extrémités pondérées, par exemple « Rien au milieu ». |
| `minimum` | integer or number | Borne inférieure fournie d’une quantité, d’un lot ouvrant droit à un tarif dégressif ou d’une tranche définie par une règle. |
| `minimumLabel` | string | Nom du minimum fourni, représenté par une ligne de seuil inférieur, par exemple « Minimum contractuel ». |
| `minimumReturn` | number | Rendement marginal minimal fourni qui justifie de poursuivre. Il se mesure en résultat obtenu par unité de dépense supplémentaire, les deux dans la même unité. La valeur 1 correspond au seuil de rentabilité. |
| `minute` | integer | Minute entière de l’horloge locale depuis minuit dans un relevé de demande observée. |
| `mostLikely` | integer | Instant de fin le plus probable fourni en temps écoulé dans une estimation à trois points. |
| `minOccurs` | integer | Nombre total minimal d’occurrences autorisées d’une règle de grammaire fournie, borne comprise. |
| `messageId` | string | Référence exacte à un message fourni. |
| `messages` | array | Messages échangés entre les participants, dans l’ordre d’envoi. |
| `measurement` | object | Libellé et éventuelle unité commune d’une série de valeurs quantitatives. |
| `metric` | string | Grandeur que mesure une quantité facturée à l’usage. |
| `metrics` | array | Indicateurs d’un tableau de statistiques ou lignes de mesures d’une analyse comparative. |
| `metronomes` | array | Éléments représentés par des métronomes pyramidaux sur une même échelle de tempo, chacun avec une cadence fournie dans une unité commune et une éventuelle cadence cible. |
| `milestones` | array | Points datés d’une chronologie ou d’une feuille de route, ou jalons ordonnés du parcours d’une équipe. |
| `model` | string | Hypothèse de modèle mathématique ou statistique fournie pour un calcul. Elle est déclarée par l’auteur et n’a pas fait l’objet d’une vérification indépendante. |
| `month` | integer | Indice mensuel d’observation en mois écoulés depuis un début déclaré. |
| `months` | array | Mois du calendrier grégorien qui recoupent la plage de dates affichée, fournis avec leurs noms. |
| `meter` | string | Chiffrage de la mesure musicale indiqué. |
| `module` | integer | Module de denture fourni pour un engrenage, égal au diamètre primitif divisé par le nombre de dents, dans l’unité de longueur déclarée. |
| `movableTask` | object | Tâche unique dont la position varie entre les calendriers proposés. |
| `movingPulleys` | integer | Nombre fourni de réas solidaires de la charge dans une famille de mouflages définie. |
| `name` | string | Nom propre d’une entité autonome. |
| `need` | string | Référence exacte à un besoin d’utilisateur ou de client fourni dans une chaîne de valeur, une matrice de relations ou une carte de Wardley. |
| `negativeCount` | integer | Nombre entier de résultats négatifs connus pour une observation ou un score fourni. |
| `negativeLabel` | string | Nom fourni de la classe négative observée dans une classification binaire. |
| `neither` | integer | Effectif qui n’appartient à aucun des deux ensembles déclarés à l’instant où la couverture est mesurée. |
| `netAssetValue` | number | Valeur résiduelle détenue dans le fonds à la clôture, sur la base de présentation retenue pour les investisseurs. |
| `netIncome` | number | Résultat net de la période déclarée, sur la même base comptable que le chiffre d’affaires. |
| `newest` | object | Unité comptabilisée la plus récente, représentée à part et incluse dans l’effectif du segment désigné par son champ `group`. |
| `newHolder` | string | Nom du détenteur qui reçoit la totalité des nouvelles parts de l’émission déclarée. |
| `normalStressX` | number | Contrainte normale signée fournie sur une face perpendiculaire à l’axe x, selon la convention tensorielle déclarée. |
| `normalStressY` | number | Contrainte normale signée fournie sur une face perpendiculaire à l’axe y, selon la convention tensorielle déclarée. |
| `next` | string | Note sous l’horizon « Ensuite ». |
| `nodes` | array | Nœuds d’un graphe, d’un arbre ou d’un diagramme. |
| `nominal` | number | Dimension nominale fournie pour une pièce ou un logement physique. |
| `motif` | object | Géométrie fournie du graphisme source, dont la position et les dimensions suivent la transformation indiquée. |
| `matches` | array | Résultats complets des rencontres fournis selon le format de tournoi déclaré et l’ordre des emplacements d’origine. |
| `matchScores` | object | Paire de scores fournis pour le résultat d’une rencontre. |
| `loserScore` | string | Résultat fourni du concurrent perdant pour une rencontre, affiché tel quel. |
| `moves` | array | Destinations possibles fournies avec leurs identifiants dans un modèle de déplacement déclaré sur un plateau fini. |
| `observations` | array | Série fournie de valeurs mesurées ou d’effectifs aux coordonnées, heures ou dates d’observation déclarées. |
| `obstacleId` | string | Référence exacte à un obstacle placé dans un plan fourni. |
| `obstacles` | array | Régions de l’espace fournies avec leurs identifiants selon la convention de collision indiquée. |
| `note` | object | Note en marge d’une étape. |
| `notes` | object | Notes explicatives regroupées par section du diagramme ou par direction. |
| `now` | string | Note sous l’horizon « Maintenant ». |
| `observationTime` | number | Instant fourni auquel est affiché l’état d’un modèle d’événements complet. |
| `observation` | string | État ou symptôme observé fourni, distinct des hypothèses formulées à son sujet. |
| `numerator` | integer | Nombre d’unités sélectionnées fourni pour une proportion exacte. La valeur explicite `null` indique que ce nombre est inconnu. |
| `objective` | object | Grandeur linéaire fournie avec son nom, à maximiser sur le domaine admissible continu. |
| `objectives` | array | Objectifs d’un arbre OKR, chacun avec un titre. |
| `offers` | array | Offres comparables fournies pour un même périmètre, avec prix et délai. |
| `offsetMinutes` | integer | Nombre entier de minutes à ajouter à l’heure UTC pour appliquer le décalage horaire local fourni pour le site. |
| `offset` | integer | Écart signé fourni entre l’horloge locale et l’heure exacte pendant une phase à décalage constant définie. |
| `onwardDistance` | number | Distance fournie du tronçon commun entre la plateforme de transbordement et la destination de l’envoi. |
| `openPrice` | number | Cours d’ouverture fourni pour une séance observée. |
| `operators` | array | Opérateurs entre les termes, soit un de moins que le nombre de termes. Les choix sont l’addition (`plus`), la soustraction (`minus`), la multiplication (`times`) et la division (`divide`). |
| `operations` | array | Opérations symboliques fournies dans l’ordre de la source, avec les règles exactes de consommation des symboles en entrée ou d’émission en sortie. |
| `opportunities` | object or array | Quadrant des opportunités ou opportunités identifiées fournies pour améliorer un résultat nommé. |
| `opportunity` | string | Amélioration possible à une étape du parcours. |
| `optionName` | string | Référence exacte à une option de décision fournie. |
| `options` | array | Choix à comparer. |
| `orbitals` | array | Niveaux d’énergie, identités et occupations fournis pour les orbitales. |
| `obstacle` | object | Obstacle spatial fourni dont un itinéraire ne peut traverser l’intérieur. |
| `orderCost` | number | Coût fixe de passation d’une commande de réapprovisionnement. |
| `orders` | array | Commandes fournies avec leur nom et l’heure exacte à laquelle elles sont prêtes, selon une horloge commune. |
| `orientation` | string | Orientation horizontale (`horizontal`) ou verticale (`vertical`) de l’emprise fixe d’un meuble sur un plan. |
| `origins` | array | Sites d’origine fournis, chacun avec son nombre d’envois et les distances à comparer. |
| `outages` | array | Heures de début et de fin fournies pour les périodes d’indisponibilité des services identifiés. |
| `outcome` | object | Point d’aboutissement d’un flux. |
| `outcomeLabel` | string | Libellé fourni pour un résultat mesuré ou pour une réussite définie et dénombrée. |
| `outcomes` | array | Ensemble exhaustif des issues aléatoires avec leurs probabilités et leurs gains pour les choix déclarés. |
| `outputs` | array | Résultats, produits ou livrables issus d’une transformation. |
| `outflows` | array | Quantités fournies qui quittent les états d’une boucle vers l’extérieur, avec pour chaque sortie son état d’origine, sa destination et sa quantité. |
| `outCount` | integer | Nombre entier fourni de sorties d’une population au cours d’une période, par exemple les départs ou les clients perdus. |
| `outLabel` | string | Nom des sorties d’une population à chaque période, par exemple « Départs », en regard de `inLabel`. |
| `outlet` | object | Quantité fournie en sortie d’un flux linéaire après ses boucles, avec son libellé et sa description. |
| `outputsLabel` | string | En-tête des sorties d’une transformation. |
| `openingBacklog` | integer or number | Charge de travail fournie en attente de traitement au début d’un modèle de file d’attente. |
| `openingLabel` | string | Nom de la colonne qui affiche le total fourni avant la première période, par exemple « Plan » ou « Départ ». |
| `opening` | object | Limites dimensionnelles fournies d’un logement physique dans un contrôle de jeu linéaire. |
| `openingStock` | integer or number | Quantité de stock fournie au début d’un cycle de gestion des stocks défini. |
| `otherCount` | integer | Nombre entier fourni de personnes qui, à un niveau donné, ne font pas partie du groupe suivi. |
| `otherLabel` | string | Nom des personnes extérieures au groupe suivi, en regard de `trackedLabel`. |
| `owners` | array | Personnes ou équipes fournies dans l’ordre de lecture, chacune avec son propre nombre d’éléments en attente. |
| `outside` | boolean | Indique si un groupe se trouve à l’extérieur du périmètre. |
| `overhangDepth` | number | Saillie horizontale fournie d’une protection solaire au-delà du plan du mur. |
| `overhangHeight` | number | Hauteur fournie du bord avant d’une protection solaire en saillie au-dessus de la base de l’ouverture protégée. |
| `overlap` | object | Partie commune à deux ensembles. |
| `overlaps` | object | Libellés des intersections deux à deux. |
| `overlapLabel` | string | En-tête de l’intersection commune calculée des intervalles ou des régions fournis. |
| `overallLabel` | string | En-tête de la part du total initial conservée au dernier niveau d’une cascade, calculée et arrondie, par exemple « TRS » (OEE). |
| `overdueLabel` | string | Libellé de légende des cellules dont l’ancienneté calculée dépasse la cible de leur ligne, par exemple « Délai du SLA dépassé ». |
| `overrides` | array | Remplacements exacts de paramètres explicitement définis à l’échelle d’un périmètre. |
| `owner` | string | Personne ou équipe responsable d’un élément. |
| `ownerLabel` | string | En-tête de la colonne des responsables. |
| `ownershipPercent` | number | Pourcentage de détention du capital après conversion intégrale des titres. |
| `packColumns` | integer | Nombre de colonnes d’emplacements unitaires par carton acheté. |
| `packRows` | integer | Nombre de rangées d’emplacements unitaires par carton acheté. |
| `painPoint` | string | Difficulté rencontrée à une étape du parcours. |
| `pages` | array | Contenu complet fourni des pages dans l’ordre de lecture, avec conservation de leurs numéros d’ordre immuables. |
| `parcels` | array | Colis d’expédition fournis avec leurs noms, leurs dimensions extérieures et leur masse réelle. |
| `parent` | string | `id` du parent d’un nœud ou d’un groupe. |
| `partialLabel` | string | Libellé de légende qui explique le repère de couverture partielle dans une cellule d’un tableau de fonctionnalités ou le repère d’alignement partiel d’un élément. |
| `parents` | array | Références exactes aux parents indiqués pour les enfants. |
| `particles` | array | États des particules externes fournis dans leur ordre d’origine. |
| `pairs` | array | Observations appariées, chacune avec deux valeurs mesurées ou deux positions à deux coordonnées sur une même base. |
| `participants` | array | Participants qui échangent des messages dans un diagramme de séquence, chacun avec sa ligne de vie. |
| `partitionX` | number | Position horizontale d’une cloison amovible mesurée depuis l’origine de l’emprise de la pièce. |
| `parts` | array | Pièces d’un assemblage ou parties d’un tout mesuré, avec les champs adaptés à cette relation. |
| `partId` | string | Référence exacte à une pièce fournie du stock ou d’un assemblage. |
| `partLabel` | string | Nom de l’unique partie mise en avant dans chaque ensemble fourni, par exemple la part de marché d’une entreprise à chaque période. |
| `pass` | string | Libellé de la branche suivie en cas de réussite d’un contrôle. |
| `passivesLabel` | string | Nom traduit des passifs du Net Promoter Score, qui attribuent une note de 7 ou 8. |
| `pattern` | string | Implicant booléen fourni, en conservant les bits fixes et les positions libres dans l’ordre déclaré des variables. |
| `payableDays` | number | Nombre moyen de jours entre l’achat et le paiement du fournisseur. |
| `payer` | string | Partie redevable des frais de transport sur un tronçon d’expédition fourni. |
| `pieces` | array | Pièces d’échecs fournies avec leurs identifiants pour décrire une position complète sur un échiquier fini. |
| `pitchRadius` | number | Distance fournie entre le centre d’un schéma de fixation et le centre de chaque trou. |
| `placements` | array | Pièces avec leurs positions exactes dans chaque plan de disposition du stock ou chaque configuration d’ajustement nominal. |
| `plannedCount` | integer | Quantité entière attendue selon le plan fourni. |
| `plannedLabel` | string | Nom de la quantité prévue ou actuelle fournie, affiché à côté de son repère, par exemple « Prévision de mai ». |
| `plannedValue` | number | Valeur budgétée cumulée du travail dont l’exécution était prévue à la date d’arrêté. |
| `platformDepth` | integer | Profondeur fournie d’une plateforme rectangulaire le long du deuxième axe. |
| `players` | array | Participants fournis avec leurs identifiants et les références déclarées des postes qu’ils peuvent occuper. |
| `people` | array | Personnes fournies que représente le modèle. |
| `period` | string | Période de facturation d’un tarif ou référence exacte à une période d’observation déclarée. |
| `periods` | array | Colonnes représentant des périodes. |
| `periodCount` | integer | Nombre entier fourni de périodes de même durée sur lesquelles s’étend une série calculée. |
| `periodLabel` | string | En-tête qui indique ce que comptent les périodes successives, par exemple « Années de service ». |
| `phases` | array | Périodes délimitées sur une chronologie. |
| `pillars` | array | Piliers d’un cadre d’analyse. |
| `plan` | integer | Indice de la formule mise en avant. |
| `plates` | array | Éléments à maintenir simultanément en mouvement, chacun représenté par une assiette en rotation dont l’inclinaison traduit la valeur fournie. |
| `platformLength` | integer | Longueur absolue de la plateforme depuis l’origine déclarée à gauche. |
| `plans` | array | Formules tarifaires. |
| `plugged` | boolean | Indique si une perte fournie a été enrayée. Une pièce de colmatage sans flux sortant signale cet état. |
| `points` | array | Courtes précisions énumérées sous un élément. |
| `pointsLabel` | string | En-tête des `points` énumérés sous chaque volet, par exemple « Points en suspens ». |
| `ports` | array | Ordre déclaré des destinations de déchargement. |
| `positiveCount` | integer | Nombre entier de résultats positifs connus pour une observation ou un score fourni. |
| `positiveLabel` | string | Nom fourni de la classe positive observée dans une classification binaire. |
| `power` | number | Puissance électrique demandée pendant un intervalle de charge, fournie en kW. |
| `powerBudget` | number | Puissance électrique utilisable en watts. |
| `preference` | number | Montant prioritaire dû contractuellement à la catégorie d’actions de préférence lors de la liquidation, avant toute distribution aux actionnaires ordinaires. |
| `preferred` | object | Résultat souhaité unique, mis en avant parmi un éventail de possibilités, avec son titre et sa description. |
| `priceUnit` | string | Unité monétaire commune fournie pour les prix et les frais. |
| `probabilities` | array | Probabilités fournies dans le même ordre que les issues correspondantes. Les hypothèses du modèle sont déclarées séparément et n’ont pas fait l’objet d’une vérification indépendante. |
| `probability` | number | Probabilité de l’issue indiquée, exprimée en pourcentage. |
| `probe` | object | Position fournie pour examiner la couverture géométrique dans le repère spatial déclaré. |
| `paths` | array | Itinéraires géométriques fournis avec leurs identifiants, en conservant les références exactes à leurs points de passage dans l’ordre. |
| `polarizers` | array | Filtres polarisants idéaux fournis avec leurs identifiants dans l’ordre de propagation, avec les rotations déclarées de leurs axes de transmission. |
| `postings` | array | Ensemble complet fourni des lignes de débit ou de crédit qui font référence à des écritures de journal et à des comptes du grand livre précis. |
| `pins` | array | Paires ordonnées de goupilles inférieures et de contre-goupilles fournies pour un cylindre modélisé. |
| `priors` | array | Probabilités a priori fournies avec leurs identifiants pour une seule proposition binaire déclarée. |
| `principal` | number | Montant emprunté fourni dans l’unité monétaire déclarée, à partir duquel est calculé un échéancier de remboursement. |
| `primer` | object | Sous-intervalle d’ARN fourni à l’extrémité 5′ déclarée d’un brin fils. |
| `priority` | integer | Rang de priorité fourni pour un ligand, de 1 pour la priorité maximale à 4 pour la plus faible. Il n’est jamais déduit du texte du libellé. |
| `poles` | array | Trois concepts de même rang placés aux sommets d’un cadre d’analyse triangulaire. |
| `position` | string | Emplacement d’un élément. |
| `positionUnit` | string | Unité commune exacte des positions et des distances fournies. |
| `prefix` | string | Devise ou signe qui précède un nombre. |
| `preciseWithin` | number | Dispersion maximale fournie des observations d’un groupe autour de leur moyenne pour que le groupe soit jugé précis, dans l’unité commune. |
| `preferenceModel` | string | Règle de préférence en matière de ressources explicitement fournie et appliquée à chacune des parties déclarées. |
| `primaryLabel` | string | Nom traduit du groupe des activités principales d’une chaîne de valeur, fourni avec les titres traduits des blocs. |
| `primaryActivities` | array | Activités principales d’une chaîne de valeur dans l’ordre où circule la valeur, chacune avec son titre et sa part fournie. |
| `price` | number or string | Prix exprimé par un nombre pour un tracé ou par du texte pour un affichage tel quel. |
| `process` | object | Transformation qui relie ses ressources d’entrée aux résultats qu’elle produit en sortie. |
| `profiles` | array | Variantes spatiales nommées auxquelles se rattachent des sections géométriques précises et ordonnées. |
| `progress` | number | Pourcentage d’avancement fourni à un point de contrôle. |
| `progressPercent` | number | Avancement exact fourni à un point de contrôle en points de pourcentage, où 1 représente 1 %. |
| `processLabel` | string | En-tête de la transformation centrale. |
| `product` | string | Identifiant exact du produit pour un achat observé. |
| `products` | array | Séries nommées de produits placées dans un assortiment ou commandées par cartons entiers. |
| `project` | string | Projet précis auquel se rattache un flux de trésorerie. |
| `projectionLabel` | string | Nom d’une projection demandée qui prolonge le rythme moyen fourni sur les périodes suivantes. |
| `producers` | array | Nœuds qui envoient des données à un concentrateur. |
| `projects` | array | Projets d’investissement concurrents sur une même base d’évaluation. |
| `promotersLabel` | string | Nom traduit des promoteurs du Net Promoter Score, qui attribuent une note de 9 ou 10. |
| `pros` | array | Arguments en faveur. |
| `prosLabel` | string | En-tête des arguments en faveur. |
| `purchases` | array | Rattachements observés des produits achetés aux différents paniers. |
| `quadrant` | string | Quadrant auquel appartient un élément. |
| `quadrants` | array or object | Les quatre quadrants d’une matrice. |
| `quantity` | integer | Nombre entier fourni d’unités consommées ou attribuées selon un modèle déclaré de tarification ou d’allocation indivisible. |
| `question` | string | Question posée lors d’un contrôle. |
| `queue` | integer | Nombre entier fourni d’éléments en attente avant une étape d’un processus ordonné. |
| `quote` | string | Propos d’une personne reproduits mot pour mot. |
| `quotedQuantity` | integer | Nombre entier d’unités indiqué dans le devis pour une ligne de facture rapprochée. |
| `quotedUnitPrice` | number | Prix unitaire indiqué dans le devis pour une ligne de facture rapprochée. |
| `quotes` | array | Citations, chacune avec le nom de la personne qui a tenu les propos. |
| `rampWidth` | integer | Largeur commune fournie des tronçons d’une rampe le long du deuxième axe. |
| `ramps` | array | Quantités fournies qui rejoignent ou quittent un flux en cours, dans l’ordre, chacune avec son libellé, sa valeur et son sens, en entrée (`in`) ou en sortie (`out`). |
| `racks` | array | Baies d’équipement côte à côte, chacune avec un nom, une hauteur utilisable en unités de rack et un budget de puissance électrique. |
| `rank` | integer | Place dans un classement. |
| `ranking` | array | Références exactes fournies dans l’ordre des préférences exprimées sur un bulletin de vote. |
| `rate` | string | Taux de conversion entre les étapes d’un entonnoir, tel qu’il est écrit. |
| `ratePercent` | number | Taux d’intérêt fourni par période de remboursement en points de pourcentage, où 1 représente 1 %. |
| `rateLabel` | string | En-tête de la part de l’étape précédente conservée à chaque étape, calculée et arrondie, par exemple « Part conservée de l’étape précédente (arrondie) ». |
| `ratings` | array | Notes obtenues pour un critère. |
| `reachRadius` | number | Rayon d’action fourni en ligne droite dans le plan à partir du point de référence d’un établissement identifié. |
| `reasons` | array | Arguments fournis à l’appui d’une thèse commune, avec les éléments de preuve précisément identifiés. |
| `receivableDays` | number | Nombre moyen de jours entre la vente et l’encaissement du paiement du client. |
| `receivedDate` | string | Date calendaire de réception fournie, utilisée comme point de départ d’un compte à rebours. |
| `recordedDate` | string | Date fournie à laquelle un événement ou un changement a été consigné dans un registre. |
| `relevantCount` | integer | Nombre entier fourni d’éléments pertinents dans l’ensemble examiné. |
| `recoveredCount` | integer | Nombre de membres renvoyés pour correction puis acceptés après reprise. |
| `recovery` | array | Étapes qui suivent l’échec du contrôle dans une boucle de nouvelle tentative. |
| `records` | array | Enregistrements de données fournis dans l’ordre avec leurs identifiants, qui sont conservés au fil d’une transformation déterministe. |
| `recoveryPointTarget` | number | Perte maximale de données jugée acceptable, en heures précédant une interruption. |
| `recoveryTimeTarget` | number | Délai maximal visé en heures pour rétablir le niveau de service déclaré. |
| `referencePath` | array | Points de passage exacts, dans l’ordre, de l’itinéraire de référence entre les mêmes points de départ et d’arrivée. |
| `regions` | array | Zones nommées et délimitées au sein d’un même espace, utilisées pour rattacher les observations à une région. |
| `relation` | string | Texte du lien entre un nœud et le système. |
| `relationKinds` | array | Types de relations déclarés entre les éléments, chacun avec un libellé et une éventuelle tonalité de couleur, auxquels les liens font référence de façon exacte. |
| `releaseDate` | string | Premier jour calendaire de prise en charge d’une version déclarée. |
| `remainingLabel` | string | En-tête d’une quantité restante calculée, par exemple la capacité inutilisée ou le travail qui reste à faire dans un périmètre défini. |
| `sourceLabel` | string | Nom de la quantité totale à l’entrée d’un flux avant le départ des flux secondaires. |
| `streams` | array | Quantités fournies qui quittent un flux le long de son parcours, dans l’ordre, chacune avec son libellé, sa valeur et son sens. |
| `total` | integer or number | Quantité totale initiale fournie d’un flux, par rapport à laquelle sont représentées ses parties. |
| `towers` | array | Efforts fournis mesurés en unités entières, chacun représenté par une tour dont la construction s’arrête au nombre réalisé par rapport au nombre prévu. |
| `upCount` | integer | Nombre entier fourni d’entrées à un niveau en provenance du niveau immédiatement inférieur pendant une période, par exemple les promotions. Le champ `inCount` correspond aux entrées depuis l’extérieur. |
| `upLabel` | string | Nom de la catégorie fournie des flux qui quittent le flux principal vers le haut. |
| `removed` | array | Travaux fournis qui sont écartés lors de la révision d’un plan ou d’un périmètre. |
| `reachedLabel` | string | Libellé de légende des éléments atteints et reconnus opérationnels avant la première défaillance d’une chaîne en série, par exemple « Répondent ». |
| `removedLabel` | string | En-tête des travaux écartés d’un plan ou d’un périmètre révisé. |
| `repeatEvery` | integer | Intervalle strictement positif fourni entre les échéances d’une tâche récurrente. |
| `repeatLabel` | string | Règle fournie de répétition d’une étape, par exemple sa fréquence ou la condition qui met fin aux répétitions. |
| `repeatStage` | string | Titre exact de l’unique étape d’un processus linéaire qui se répète avant le passage à la suite. |
| `required` | integer | Nombre entier de personnes nécessaires fourni pour une période, à comparer à l’effectif présent (`count`) pendant cette période. |
| `requirements` | array | Contrôles de préparation fournis avec les identifiants exacts de l’étape et du volet de travail concernés. |
| `response` | string | Réponse fournie à une objection ou à une contestation précise. |
| `responseScale` | number | Paramètre d’échelle des dépenses dans une courbe de réponse exponentielle. |
| `restrainingForces` | array | Facteurs qualitatifs explicitement fournis qui freinent un changement proposé. |
| `restsOn` | array | Noms exacts des pièces fournies qui soutiennent directement une pièce par le dessous. |
| `responses` | array | Nombre entier de réponses fourni pour chaque note d’une échelle d’évaluation fixe, dans l’ordre des notes. |
| `retained` | array | Travaux fournis qui passent d’un plan ou d’un périmètre antérieur à sa version révisée. |
| `retention` | number | Montant fourni qui reste à charge pour chaque événement avant application de la couverture par événement. |
| `retentionTiers` | array | Niveaux d’un calendrier de conservation par intervalle croissant. Chaque niveau conserve un nombre entier fourni de copies espacées d’un nombre fixe de jours. |
| `retainedLabel` | string | En-tête des travaux maintenus dans un plan ou un périmètre révisé. |
| `retryLabel` | string | Libellé de la flèche de retour de la boucle. |
| `retryTo` | string | `id` de l’étape à laquelle revient une nouvelle tentative. |
| `residual` | object | Cellule fournie qu’une entrée devrait occuper après traitement, définie par `row` et `column`. |
| `resources` | array | Ressources sollicitées, chacune avec sa charge actuelle fournie et la capacité qu’elle peut supporter. |
| `result` | object | Résultat produit par les termes d’une équation. |
| `reactance` | number | Partie imaginaire signée de l’impédance d’une charge électrique, telle que fournie. |
| `revisions` | array | Valeurs successives fournies pour une même cible, de la plus ancienne à la plus récente, chacune avec sa date et son motif. La dernière valeur est la valeur actuelle. |
| `reference` | object | Série de référence fournie et répétée à côté de chaque série comparée, par exemple une moyenne générale ou une prévision. |
| `referenceLine` | object | Valeur de comparaison ou seuil fourni, représenté par une ligne portant un libellé. Un graphique par classes fournit aussi les libellés de légende des repères situés sur la ligne ou au-dessous et de ceux situés au-dessus. |
| `rejectedCount` | integer | Nombre d’unités retirées de la cohorte entrante à un point d’inspection précis. |
| `receiptQuantity` | integer or number | Quantité reçue fournie pour un réapprovisionnement du stock. |
| `reorderPoint` | integer or number | Niveau de stock fourni qui déclenche une commande de réapprovisionnement dès que le stock l’atteint ou passe en dessous, selon le modèle de stock déclaré. |
| `referenceResistance` | number | Résistance électrique réelle strictement positive fournie comme référence pour normaliser les impédances de charge. |
| `radius` | integer or number | Rayon fourni à partir d’un centre déclaré, dans l’unité spatiale commune. |
| `recipients` | array | Bénéficiaires fournis avec leurs identifiants et leurs poids relatifs selon une règle d’attribution déclarée. |
| `relationships` | array | Ensemble complet fourni des relations entre les besoins des clients et les caractéristiques techniques, avec leurs intensités connues. |
| `resistance` | number | Partie réelle fournie de l’impédance d’une charge électrique. |
| `resizedSize` | object | Dimensions cibles fournies pour le même graphisme source selon le modèle de redimensionnement déclaré. |
| `returnedCount` | integer | Nombre de membres de la cohorte initiale renvoyés pour un cycle de reprise. |
| `revenue` | number | Chiffre d’affaires comptabilisé fourni pour la période et dans la devise indiquées. |
| `reviewDates` | array | Dates d’enregistrement des prévisions de jalons, dans l’ordre chronologique. |
| `reviewMonth` | integer | Nombre de mois écoulés au moment où l’on examine un calendrier global. |
| `right` | object or integer or number | Volet droit ou retrait fourni par rapport au bord droit, dans l’unité du système de coordonnées déclaré. |
| `rightLabel` | string | Nom du second volet ou du volet droit d’une comparaison par paires. |
| `rightSampleCount` | integer | Effectif de l’échantillon mesuré du côté droit d’un segment apparié. |
| `rightSuccessCount` | integer | Nombre de réussites mesurées du côté droit d’un segment apparié. |
| `rightSupport` | integer | Position horizontale de l’appui droit par rapport à l’origine de la plateforme. |
| `riserCount` | integer | Nombre de hauteurs de marche fourni pour la volée droite d’escalier à marches uniformes déclarée. |
| `riserHeight` | integer or number | Hauteur verticale fournie de chaque marche uniforme de l’escalier. |
| `ring` | integer | Anneau sur lequel se trouve un élément. |
| `rings` | array | Anneaux autour d’un noyau ou bandes concentriques qui s’élargissent à partir d’une origine ou d’un centre. |
| `riskHolder` | string | Partie qui supporte le risque lié à la marchandise pendant un déplacement fourni. |
| `role` | string | Fonction déclarée dans le contexte pour une personne, un état extérieur fourni ou un élément d’argumentation. |
| `roomDepth` | integer | Profondeur fournie du plan rectangulaire d’une pièce, dans l’unité de longueur déclarée. |
| `roomWidth` | integer | Largeur fournie du plan rectangulaire d’une pièce, dans l’unité de longueur déclarée. |
| `rotation` | integer or number | Rotation signée fournie selon une unité d’angle et une convention d’orientation explicitement déclarées. |
| `roof` | object | Toit au-dessus des piliers. |
| `rootLabel` | string | Nom de la mesure de l’investissement caché représenté par la profondeur sous la ligne du sol, par exemple « Capital investi à ce jour ». |
| `rootValue` | number | Investissement caché d’une étape, représenté à l’échelle par la profondeur sous la ligne du sol en regard de sa valeur visible (`value`). |
| `rounds` | array | Passages successifs par les mêmes étapes répétées, dans l’ordre. |
| `roundLabels` | array | Un en-tête par tour d’un tournoi à élimination directe, du premier tour à la finale. |
| `routeId` | string | Référence exacte à un itinéraire continu fourni avec son nom. |
| `routes` | array | Itinéraires physiques ou de service fournis avec leurs noms et leurs tronçons dans l’ordre, ou itinéraires de remplacement rattachés à des étapes précises d’un modèle de fiabilité. |
| `routines` | array | Activités récurrentes nommées avec leurs premières échéances et leurs intervalles de récurrence fournis. |
| `row` | integer or string | Ligne d’une cellule, donnée selon le contrat par un indice à partir de 0 ou par l’identifiant exact de la ligne fournie. |
| `rotated` | boolean | Orientation fournie par rotation d’un quart de tour qui permute les deux dimensions d’une pièce rectangulaire. |
| `rowAxis` | string | Libellé de l’axe des lignes. |
| `rows` | array | Lignes d’un tableau ou d’une grille. |
| `ruleRegions` | array | Limites rectangulaires de règles fournies sur deux axes numériques déclarés, chaque règle étant évaluée indépendamment. |
| `runtimeVersion` | string | Référence exacte à la version de l’environnement d’exécution fournie dans une combinaison de versions compatibles entre elles. |
| `runtimeVersions` | array | Libellés complets fournis pour l’axe des versions de l’environnement d’exécution. |
| `satellites` | array | Éléments disposés autour d’un centre. |
| `scale` | string | Indique si un graphique évalue par niveaux ou par scores. |
| `scenarioName` | string | Référence exacte à un scénario fourni. |
| `scopeId` | string | Référence exacte à un périmètre dans une arborescence d’héritage des paramètres. |
| `scoreMax` | integer or number | Score maximal possible. |
| `seats` | integer | Nombre réel de chaises attribuées à une table dans une disposition fournie. |
| `secondOnly` | integer | Effectif appartenant exclusivement au deuxième ensemble à l’instant où la couverture est mesurée. |
| `selectedAdapter` | string | Version exacte de l’adaptateur comparée d’un environnement d’exécution à l’autre. |
| `selectedClient` | string | Version exacte du client comparée d’un environnement d’exécution à l’autre. |
| `selectedId` | string | Identifiant exact de l’enregistrement fourni dont on met en valeur la relation mesurée. |
| `selectedLabel` | string | En-tête de l’énoncé associé à l’enregistrement sélectionné. |
| `serviceDepth` | number | Profondeur fournie d’une zone de maintenance mesurée en ligne droite vers l’extérieur à partir d’une face de l’emprise. |
| `settingId` | string | Référence exacte à un paramètre fourni. |
| `settings` | array | Paramètres identifiés avec leurs valeurs par défaut fournies au niveau du périmètre racine. |
| `settlementUnit` | string | Nom exact de la monnaie nationale utilisée pour comparer les coûts de règlement. |
| `sharePercent` | number | Part fournie d’un élément dans un tout, en pourcentage, où 1 représente 1 %. |
| `shares` | integer | Nombre entier fourni de parts de la catégorie de titres détenue par un titulaire identifié. |
| `sizeUnit` | string | Unité commune fournie pour la taille des éléments. |
| `shelf` | string | Libellé exact de la tablette où placer une série de produits. |
| `shelves` | array | Niveaux d’étagère ordonnés dans un planogramme de magasin. |
| `sideSeats` | integer | Nombre de places dans chacun des deux blocs latéraux d’une rangée. |
| `slabThickness` | integer | Épaisseur verticale fournie du matériau représenté en coupe. |
| `slackLabel` | string | Terme qui désigne le retard calculé qu’un volet de travail parallèle peut prendre sans décaler la fin, par exemple « Marge » ou « Latitude ». |
| `spend` | number | Montant dépensé sur la base monétaire commune. |
| `spotRate` | number | Montant en monnaie nationale fourni par unité de devise étrangère pour un scénario de change au comptant. |
| `stack` | integer | Position latérale de la pile dans une baie d’arrimage, à partir de 1. |
| `stacks` | integer | Nombre d’emplacements de piles sur la largeur d’une baie de conteneurs. |
| `stops` | array | Arrêts dans l’ordre d’un itinéraire de voyage fourni. |
| `strands` | array | Identifiants distincts fournis pour les brins continus d’une tresse, dans l’ordre initial. |
| `sheet` | object | Dimensions initiales fournies d’une feuille plane et unité spatiale commune exacte. |
| `scores` | array | Notes obtenues par un candidat. |
| `scenarios` | array | Conditions de fonctionnement nommées ou séries de prévisions alternatives fournies dans l’ordre déclaré. |
| `scope` | array | Total cumulé à atteindre fourni pour la fin de chaque période d’un graphique d’avancement cumulé (burn-up). Ce total peut varier d’une période à l’autre. |
| `scopeLabel` | string | En-tête qui nomme le total cumulé visé par le travail achevé dans un graphique d’avancement cumulé (burn-up). |
| `samples` | array | Observations numériques brutes fournies avec leurs identifiants et leur appartenance exacte aux groupes. |
| `sampleSize` | integer | Nombre d’observations indépendantes évaluées selon une même règle de contrôle par échantillonnage. |
| `section` | string | Section à laquelle appartient une tâche. |
| `sections` | array | Sections ordonnées d’un document ou d’un profil physique, avec leur fonction, leur contenu ou leur géométrie mesurée. |
| `setupDuration` | integer or number | Durée fournie de chaque préparation dans un modèle de travail répétitif défini. |
| `segment` | integer | Indice du segment fixe mis en évidence dans un modèle nommé. |
| `segments` | array | Secteurs d’un anneau, secteurs de même rang d’une roue schématique, segments d’une contribution additive ou d’une répartition appariant effectifs et valeurs, ou segments fixes de population d’une courbe d’adoption. |
| `selectedIndex` | integer | Indice fourni de la sortie discrète ou de l’échantillon de couverture dont le calcul est mis en évidence. |
| `sensitivities` | array | Variables d’entrée incertaines d’une analyse de sensibilité où l’on fait varier un seul paramètre à la fois, chacune avec ses hypothèses basse et haute testées et leurs résultats. |
| `series` | array | Séries de valeurs nommées d’un graphique, à raison d’une valeur par catégorie. |
| `sequences` | array | Séquences complètes de symboles fournies avec leurs identifiants, leurs rôles déclarés et leurs décalages dans la source. |
| `sequence` | string | Symboles exacts fournis dans l’ordre d’une séquence déclarée. |
| `shearStress` | number | Composante symétrique signée fournie de la contrainte de cisaillement selon la convention des faces orthogonales indiquée. |
| `shearHeight` | integer | Hauteur commune fournie de la limite entre le rotor et le stator du cylindre, au-dessus de la ligne de référence déclarée pour l’appui de la clé. |
| `serviceId` | string | Référence exacte à un service fourni. |
| `services` | array | Services représentés par des cartes ou identifiés dans les couloirs d’indisponibilité. |
| `sessionCount` | integer | Nombre entier de sessions mesurées qui commencent en haut de la page. |
| `sets` | array | Ensembles nommés, représentés par des contours qui délimitent l’appartenance ou par des lignes d’appartenance avec légende. |
| `sides` | array | Volets d’une comparaison. |
| `sites` | array | Sites fournis avec leur position et des attributs tels que des volumes mesurés ou des plages de travail exactes et des décalages par rapport à UTC. |
| `side` | string | Camp fourni d’une pièce d’échecs dans la position déclarée ou volet d’une comparaison par paires auquel appartient un élément. |
| `slopes` | array | Réserves qui s’accumulent, représentées par les pentes d’un même versant, chacune avec la quantité ajoutée par période et sa profondeur critique. |
| `slots` | array | Créneaux horaires le long du côté d’une grille de calendrier. |
| `softLabel` | string | En-tête des éléments intangibles d’un cadre d’analyse qui distingue les éléments tangibles et intangibles. |
| `solutions` | array | Solutions proposées dans les données, avec leur rattachement exact aux opportunités correspondantes. |
| `species` | string | Identifiant fourni d’un type de particule pris en charge. |
| `span` | object | Sous-intervalle fourni d’une suite de périodes, donné par les noms exacts de son début `start` et de sa fin `end`. |
| `standingPercent` | integer | Pourcentage entier fourni de la hauteur d’origine d’un élément encore debout, où 100 signifie que l’élément est intact. |
| `spins` | array | Occupations de spin fournies pour une orbitale selon la convention usuelle. |
| `spools` | array | Postes représentés par des bobines de fil, chacun avec son montant initial fourni et son solde. |
| `standard` | string | Nom de la norme, de la règle ou de la pratique qui pérennise le gain obtenu grâce à une amélioration. |
| `stage` | string | Étape à laquelle se trouve un élément. |
| `stages` | array | Étapes d’un processus, d’un cycle, d’un entonnoir ou d’un parcours. |
| `stageNames` | array | Titres traduits fournis pour les étapes fixes d’une méthode, dans l’ordre des étapes. |
| `stations` | array | Stations nommées fournies sur un schéma de trajet ou références exactes aux stations dans l’ordre de parcours d’une ligne. |
| `stackLabel` | string | Contenu d’un ensemble examiné représenté par une botte de foin, par exemple « Paiements par carte contrôlés ». |
| `stitchCount` | integer | Nombre fourni de positions de mailles dans la portion visible de chaque rang de fil déclaré. |
| `start` | integer or number or string | Début d’un intervalle, sous la forme d’une date telle qu’elle est écrite, d’une borne numérique ou d’un indice entier de créneau. |
| `startCount` | integer | Nombre d’unités initiales qui arrivent au premier point d’inspection dans une cohorte fermée. |
| `startLabel` | string | Nom du point de départ d’un itinéraire, en regard du résultat (`outcome`) auquel il aboutit. |
| `stateCode` | string | Code d’État exact à deux lettres dans l’atlas géographique déclaré. |
| `startMinute` | integer | Minute d’ouverture d’une plage de travail récurrente, en comptant depuis minuit en heure locale. |
| `startPercent` | number | Valeur initiale d’une limite fournie en points de pourcentage, où 1 représente 1 %. |
| `states` | array | États déclarés dans une machine à états ou dans une cohorte soumise à deux classifications appariées. |
| `stats` | array | Indicateurs complémentaires. |
| `status` | string | Texte de l’état. |
| `statusLabel` | string | En-tête de la colonne des états. |
| `staves` | array | Facteurs notés représentés par les douves d’un tonneau. La hauteur de chaque douve correspond à sa note, de sorte que la plus courte détermine le niveau que le tonneau peut retenir. |
| `steps` | array | Étapes d’un processus. |
| `systems` | array | Systèmes, ressources ou responsabilités auxquels des personnes ont accès, chacun avec le nombre entier fourni de titulaires. |
| `stones` | array | Pierres noires ou blanches fournies avec leurs identifiants aux intersections précises d’un plateau fini représenté en entier. |
| `strategies` | array | Actions proposées avec les références exactes aux facteurs qu’elles combinent. |
| `safetyStock` | integer or number | Quantité de réserve fournie qui est maintenue à la réception dans un modèle de stock donné. |
| `strengths` | object | Quadrant des forces. |
| `strings` | array | Ensemble complet des cordes de l’instrument, dans l’ordre, avec leur état fourni (appuyée, à vide ou étouffée). |
| `submittedCount` | integer | Effectif de la cohorte initiale à l’entrée d’un processus d’examen fourni. |
| `sunElevation` | number | Angle solaire fourni en degrés au-dessus de l’horizon dans le plan perpendiculaire au mur. |
| `supplier` | string | Identifiant exact d’un fournisseur commun à plusieurs catégories de dépenses. |
| `supplierId` | string | Référence exacte au fournisseur initialement affecté à une tâche. |
| `suppliers` | array | Fournisseurs donnés avec leurs identifiants dans un modèle de couverture par correspondance un à un. |
| `supportedCombinations` | array | Liste complète fournie des combinaisons de versions exactes dont l’utilisation simultanée est autorisée. |
| `swingLength` | integer | Portée radiale fournie d’un panneau articulé sur l’arc de débattement déclaré. |
| `tables` | array | Tables aux coordonnées exactes, avec leur emprise et leur nombre de chaises, dans un plan de salle déclaré. |
| `taktSeconds` | number | Nombre de secondes de production disponibles par unité requise. |
| `targetDate` | string | Date cible fournie pour l’objectif indépendant du jalon. |
| `tariffPeriods` | array | Intervalles de temps contigus sur une même journée avec les prix unitaires exacts fournis. |
| `thickness` | number | Épaisseur du matériau ou profondeur radiale de la construction fournie dans l’unité spatiale déclarée. |
| `threshold` | integer | Seuil numérique fourni qui définit une limite de distribution ou d’approbation. |
| `timing` | object | Ensemble complet des durées écoulées et leur unité commune. |
| `thresholds` | array | Seuils ordonnés fournis par la règle de classement des états mesurés. |
| `tiersHigh` | integer | Nombre maximal de niveaux de conteneurs que l’on peut superposer. |
| `time` | number | Instant d’observation ou d’événement sur un axe du temps commun explicitement déclaré. |
| `tooCheap` | number | Proportion des personnes interrogées qui jugent un prix donné trop bas. |
| `tooExpensive` | number | Proportion des personnes interrogées qui jugent un prix donné trop élevé. |
| `topHeight` | integer | Hauteur fournie du bord supérieur d’un écran vertical. |
| `tradedUnits` | integer | Volume de transactions fourni pour une séance de marché observée. |
| `transientRate` | number | Marge nette sur coûts variables par chambre vendue à la clientèle individuelle de passage. |
| `turns` | integer | Nombre fourni de rotations complètes dans un modèle géométrique. |
| `variantCount` | integer | Effectif total observé dans le groupe qui reçoit la variante d’une expérience. |
| `variantSuccesses` | integer | Nombre de conversions observées dans le groupe qui reçoit la variante. |
| `versions` | array | Versions matérielles ou logicielles fournies avec les bornes exactes de leur période de prise en charge. |
| `verticalRise` | integer | Dénivelé vertical fourni sur un tronçon de rampe en montée. |
| `viewpoints` | array | Positions d’observation fournies dans une coupe montrant les lignes de visée. |
| `volatility` | number | Écart type du rendement en pourcentage sur le même horizon. |
| `volumeDivisor` | number | Volume de colis fourni par unité de masse calculée à partir du volume selon la règle d’expédition déclarée. |
| `voteWeight` | integer | Poids entier des voix dont dispose une personne nommée habilitée à approuver. |
| `walkSeconds` | number | Temps de déplacement d’un opérateur en secondes après l’étape actuelle. |
| `warpEnds` | array | Fils de chaîne longitudinaux identifiés, dans l’ordre du plan d’entrecroisement local fourni. |
| `watts` | number | Charge électrique prévisionnelle déclarée en watts. |
| `weftPicks` | array | Passages transversaux du fil de trame identifiés, dans l’ordre du plan d’entrecroisement local fourni. |
| `subcauses` | array | Facteurs contributifs situés un niveau sous une cause dans une analyse de cause à effet, chacun expliquant pourquoi cette cause survient. |
| `subject` | object | Sujet décrit ou évalué. |
| `subjectLabel` | string | En-tête du sujet commun. |
| `peerLabel` | string | Nom du groupe de pairs auquel un sujet est comparé. |
| `subtext` | string | Ligne de texte sous le titre du diagramme. |
| `suffix` | string | Unité ou ordre de grandeur après un nombre. |
| `support` | string | Processus ou système interne qui contribue à la prestation du service à une étape du parcours. |
| `supportEnd` | string | Date de fin de la prise en charge déclarée d’une version, exclue de la période de prise en charge. |
| `supportLabel` | string | Nom traduit du groupe des activités de soutien d’une chaîne de valeur, fourni avec les titres traduits des blocs. |
| `supports` | array | Sources nommées dont dépend un sujet, chacune avec un montant fourni et l’indication de son état (maintenue, menacée ou perdue). |
| `supportActivities` | array | Activités de soutien d’une chaîne de valeur, du haut vers le bas de la pile, chacune avec son titre et sa part fournie. |
| `symbols` | array | Définitions exactes fournies pour les jetons littéraux ou les références opaques à des symboles non terminaux d’une grammaire de jetons. |
| `targetLabel` | string | Nom des valeurs cibles ou prévisionnelles fournies, affiché par exemple près de la cible d’une jauge ou en tête d’une colonne de prévisions. |
| `targetLevel` | string | Nom exact du niveau fourni que vise un élément. |
| `targetPeriod` | string | Catégorie exacte fournie qui fixe l’échéance du travail, signalée par un repère qui traverse le graphique. |
| `system` | object | Système étudié dans un diagramme de contexte. |
| `target` | integer or number | Quantité de référence fournie pour une valeur mesurée. |
| `targetPercent` | number | Pourcentage cible fourni d’une plage de temps, où `99.9` représente 99,9 %. L’écart par rapport à 100 constitue la marge autorisée. |
| `tieBreak` | string | Règle explicite de priorité lorsque les restes calculés d’une répartition sont exactement égaux. |
| `teeth` | integer | Nombre réel de dents fourni pour une roue dentée. |
| `tags` | array | Étiquettes en forme de pastilles apposées sur un élément. |
| `takeaways` | array | Points clés numérotés à retenir. |
| `tasks` | array | Tâches d’une liste de contrôle, d’une matrice ou d’un calendrier, ou volets de travail nommés avec leurs estimations fournies du moment de fin. |
| `terms` | array | Termes d’une expression ou d’une équation fournie, dans l’ordre de lecture de la source. |
| `text` | string | Texte d’une cellule ou d’une note. |
| `thought` | string | Pensée de la personne à une étape du parcours. |
| `threats` | object | Quadrant des menaces. |
| `tier` | integer | Indice du palier mis en évidence. |
| `tierName` | string | Nom du niveau de gamme fourni auquel appartient une offre. |
| `timeUnit` | string | Nom de l’unité de temps commune aux quantités d’un modèle temporel. |
| `timeToPlateau` | string | Délai fourni avant qu’un élément n’atteigne le plateau de productivité à grande échelle, choisi sur une échelle fixe. |
| `timeToPlateauLabel` | string | En-tête traduit fourni pour la légende du délai avant le plateau, accompagné des noms traduits des étapes. |
| `timeReference` | string | Référence temporelle commune fournie pour les événements mesurés ou les plages d’observation. |
| `timeRange` | object | Intervalle fourni sélectionné sur un axe du temps commun défini. Son début et sa fin sont donnés par les coordonnées numériques de cet axe ou par des dates calendaires exactes. |
| `timers` | array | Intervalles de temporisation fournis, rattachés à des références exactes de messages. |
| `tiers` | array | Paliers tarifaires. |
| `tiles` | array | Parties d’une carte arborescente dont les aires sont proportionnelles aux valeurs, chacune indiquant son groupe. |
| `title` | string | Titre d’une carte, d’un bloc ou du diagramme entier. |
| `to` | string | Identifiant exact de l’enregistrement cible d’une relation ou d’une opération déclarée. |
| `todayDoor` | integer | Numéro de la case du jour dans le compte à rebours, à partir de 1. |
| `toCardinality` | string | Nombre d’occurrences de l’entité `to` qui participent à une relation. |
| `tone` | string | Couleur qui exprime le sens d’un élément. |
| `topLeft` | string | Libellé du quadrant supérieur gauche. |
| `topRight` | string | Libellé du quadrant supérieur droit. |
| `tools` | array | Fonctionnalités représentées par les outils d’un même outil multifonction, chacun ouvert selon le taux d’adoption fourni. |
| `topic` | string | Sujet central d’une carte mentale. |
| `topic` | string | Canal sur lequel un producteur publie ou depuis lequel un consommateur lit des messages, affiché sur son lien. |
| `totalCount` | integer | Nombre entier fourni d’éléments dans l’ensemble examiné. |
| `totalLabel` | string | Libellé d’un total calculé. |
| `touchpoints` | array | Points de contact de la personne avec le produit à une étape du parcours. |
| `tracks` | array | Parcours parallèles composés d’étapes. |
| `trackedCount` | integer | Effectif entier fourni du groupe suivi à un niveau donné. |
| `trackedLabel` | string | Nom du groupe dont on suit la part d’un niveau à l’autre. |
| `traits` | array | Caractéristiques énumérées pour un volet. |
| `turn` | string | Camp fourni auquel revient le prochain coup dans la position déclarée sur un plateau fini. |
| `turnLabel` | string | En-tête qui nomme le camp indiqué par `turn`, dont le temps s’écoule ou dont c’est le tour de jouer, par exemple « À eux de jouer ». |
| `transitions` | array | Passages entre états, chacun d’un identifiant d’état exact à un autre, avec des effectifs dans le cas d’une cohorte appariée. |
| `unalignedLabel` | string | Libellé de légende qui explique un repère non aligné, par exemple « Mal aligné » dans la langue de la requête. |
| `unavailable` | integer | Nombre entier fourni d’unités de capacité (`capacity`) qu’un membre ne peut utiliser pendant la période, par exemple les jours de congé. |
| `unavailableLabel` | string | En-tête qui nomme les unités de capacité indisponibles, par exemple « Congés ». |
| `uncapturedLabel` | string | Libellé des observations dénombrées sous le prix ou seuil fourni le plus bas et qu’aucun palier ne couvre, par exemple « Prix hors de portée ». |
| `unknownLabel` | string | Libellé des observations indisponibles ou non précisées, à distinguer d’un zéro connu. |
| `unions` | array | Couples de parents fournis avec la liste exacte des enfants de chacun. |
| `unit` | string | Unité des valeurs. |
| `uniformLoad` | number | Intensité strictement positive fournie d’une charge uniformément répartie sur une portée modélisée. |
| `unitDuration` | integer or number | Durée de traitement fournie par unité entière dans un modèle de travail donné. |
| `unitValue` | number | Quantité fournie que représente chaque repère unitaire dénombré (jeton, pion ou bloc), avec le même préfixe et le même ordre de grandeur que les valeurs dont elle est un diviseur exact. |
| `utilizationLabel` | string | En-tête de la part calculée et arrondie d’une capacité fournie qui est utilisée ou en ligne, par exemple « En fonctionnement (arrondi) ». |
| `unitPrice` | integer or number | Montant monétaire positif ou nul fourni pour la facturation d’une unité dans une tranche de consommation ou un modèle de coût linéaire. |
| `variableCost` | integer | Coût variable unitaire positif ou nul fourni en sous-unités monétaires entières pour un modèle de coût donné. |
| `value` | integer or number or string | Quantité exprimée par un nombre ou un décompte d’unités entières pour un tracé à l’échelle, ou par du texte pour un affichage tel quel. |
| `viewportHeight` | integer | Hauteur initiale fournie de la zone d’affichage en pixels au-dessus de la ligne de flottaison de la page. |
| `valueLabel` | string | En-tête des valeurs, par exemple la grandeur représentée par la taille d’une bulle ou la période des valeurs réelles dans un graphique de prévision. |
| `values` | array | Une valeur par colonne, option, catégorie ou échantillon indexé. |
| `variables` | array | Définitions fournies dans l’ordre des variables booléennes d’entrée. |
| `verdict` | string | Conclusion d’une évaluation. |
| `vertices` | array | Sommets ordonnés fournis d’un polygone plan dans le repère déclaré. |
| `via` | string | Manière dont une requête atteint un point de passage depuis le précédent, exprimée par un protocole ou une durée sur le lien. |
| `vitalStatus` | string | Statut fourni d’une personne, en vie ou décédée, indépendamment des dates qui peuvent rester inconnues. |
| `wait` | integer or number | Temps d’attente fourni entre la fin de l’activité précédente et le début de celle-ci, dans l’unité commune des activités. |
| `wholeLabel` | string | En-tête d’un total fourni, représenté en regard d’une quantité plus petite, par exemple « Toutes les sources de données ». |
| `weakPeriod` | string | Nom exact de la période fournie dont la couche ajoutée est fragile, signalée au sein d’une accumulation. |
| `weaknesses` | object | Quadrant des faiblesses. |
| `weight` | integer | Poids fourni d’un critère dans un total pondéré, en pourcentage entier. |
| `weights` | array | Quantités nommées placées aux positions fournies dans un plan à deux axes. Chacune attire le centre pondéré calculé en proportion de sa valeur. |
| `weekdays` | array | Sept noms d’affichage fournis pour les jours de la semaine dans l’ordre du lundi au dimanche. |
| `weekdayIndex` | integer | Indice de 0 à 6 dans la séquence déclarée du lundi au dimanche. |
| `words` | array | Occurrences exactes des mots fournis, dans l’ordre de la source. Les fonctions grammaticales déclarées et les références de rattachement ne figurent que si le modèle les utilise. |
| `winner` | string | Référence exacte au concurrent pour un résultat de rencontre fourni. |
| `winnerScore` | string | Résultat fourni du vainqueur pour une rencontre, affiché tel quel. |
| `workingDaysDue` | integer | Nombre fourni de jours admissibles à compter après la réception. |
| `workingWeekdays` | array | Numéros fournis des jours de la semaine qu’un calendrier considère normalement comme travaillés. |
| `workstreamId` | string | Référence exacte à un volet de travail fourni. |
| `x` | integer or number or string | Position ou composante du déplacement sur l’axe horizontal, exprimée par un niveau nommé ou par un nombre pour un tracé à l’échelle. |
| `voltage` | integer or number | Différence de potentiel électrique fournie dans l’unité déclarée, le volt. |
| `width` | integer or number | Étendue horizontale fournie d’une forme dans l’espace ou d’une boîte de ligne après rendu, dans l’unité du système de coordonnées déclaré. |
| `workstreams` | array | Travaux parallèles identifiés, avec leur calendrier fourni de progression dans les différents lieux ordonnés. |
| `xLower` | integer | Borne horizontale inférieure fournie d’une zone d’application d’une règle sur deux axes. |
| `xUpper` | integer | Borne horizontale supérieure fournie d’une zone d’application d’une règle sur deux axes. |
| `yearIndex` | integer | Année écoulée depuis la date d’investissement, numérotée à partir de 1. |
| `yLower` | integer | Borne verticale inférieure fournie d’une zone d’application d’une règle sur deux axes. |
| `yUpper` | integer | Borne verticale supérieure fournie d’une zone d’application d’une règle sur deux axes. |
| `zIndex` | integer | Niveau d’empilement CSS fourni sous la forme d’un entier distinct de `auto`, dans le contexte d’empilement parent d’une boîte positionnée. |
| `treadDepth` | integer or number | Giron horizontal fourni de chaque marche dans la volée d’escalier déclarée. |
| `top` | integer or number | Retrait fourni par rapport au bord supérieur de la source, dans l’unité du système de coordonnées indiqué. |
| `waypoints` | array | Coordonnées spatiales fournies avec leurs identifiants, ou références exactes et ordonnées à ces coordonnées selon le contrat d’itinéraire déclaré. |
| `xAxis` | object | Axe horizontal. |
| `xReversed` | boolean | Les valeurs de l’axe horizontal augmentent vers la gauche comme dans la matrice croissance-part de marché classique. Les données et leur sens restent inchangés. |
| `xSplit` | number | Point où une ligne de séparation coupe l’axe horizontal, dans les valeurs propres à cet axe. |
| `y` | integer or number or string | Position ou composante du déplacement sur l’axe vertical, exprimée par un niveau nommé ou par un nombre pour un tracé à l’échelle. |
| `yAxis` | object | Axe vertical. |
| `zones` | array | Plages nommées fournies, représentées par des zones ombrées sur une échelle numérique. |
| `zone` | object | Unique plage fournie de valeurs adéquates sur une échelle numérique, ni trop basses ni trop élevées, avec son libellé et ses bornes `start` et `end`. |
| `ySplit` | number | Point où une ligne de séparation coupe l’axe vertical, dans les valeurs propres à cet axe. |
| `lowerQuartile` | number | 25e centile fourni d’une distribution. |
| `median` | number | Valeur médiane fournie d’une distribution. |
| `upperQuartile` | number | 75e centile fourni d’une distribution. |
| `upperMultiple` | number | Valeur maximale fournie d’une plage d’estimation à un jalon, exprimée en multiple de la valeur finale ou de référence. |
| `lowerMultiple` | number | Valeur minimale fournie d’une plage d’estimation à un jalon, exprimée en multiple de la valeur finale ou de référence. |
| `estimateMultiple` | number | Estimation fournie à un jalon, exprimée en multiple de la valeur finale ou de référence. |
| `conditions` | array | Noms ordonnés des conditions booléennes. |
| `rules` | array | Cas de décision sans chevauchement avec leurs tests et une action fournie. |
| `tests` | array | Une exigence par condition booléenne, dans l’ordre, parmi oui (`yes`), non (`no`) et indifférent (`any`). |
| `sources` | array | Noms ordonnés des origines des flux mesurés. |
| `destinations` | array | Noms ordonnés des destinations des flux mesurés. |
| `year` | string | Année d’une entrée. |
| `roles` | array | Rôles de responsabilité nommés dans une matrice RACI. |
| `assignments` | array | Lettres de responsabilité fournies dans l’ordre déclaré des rôles, ou sorties booléennes fournies associées aux combinaisons exactes de bits d’entrée. |
| `operator` | string | Opération fournie pour une porte logique ou pour la combinaison des facteurs d’un nœud dans un arbre de facteurs. Dans l’arbre, utilisez `times`, `plus`, `minus` ou `divide` pour un calcul et `none` pour une feuille. |
| `outputLabel` | string | Nom de la sortie calculée d’une porte logique. |
| `axes` | array | Dimensions numériques ordonnées avec leurs échelles fournies. |
| `driving` | array | Forces fournies qui favorisent un changement indiqué. |
| `restraining` | array | Forces fournies qui s’opposent à un changement indiqué. |
| `drivingLabel` | string | En-tête du volet des forces qui favorisent un changement indiqué. |
| `restrainingLabel` | string | En-tête du volet des forces qui s’opposent à un changement indiqué. |
| `strength` | integer | Intensité fournie d’une force ou d’une relation sous forme d’un entier sur une échelle ordinale déclarée. |
| `strengthLevels` | array | Noms fournis des niveaux d’intensité sur l’échelle ordinale, du plus faible au plus fort. |
| `placed` | boolean | Indique si une partie fournie d’un tout est en place ou manquante. |
| `placedLabel` | string | Nom affiché dans la légende pour l’état des pièces en place. |
| `missingLabel` | string | Nom affiché dans la légende pour l’état des pièces manquantes. |
| `placedCount` | integer | Nombre entier fourni d’éléments d’un groupe qui sont en place. |
| `missingCount` | integer | Nombre entier fourni d’éléments d’un groupe qui manquent encore. |
| `missed` | integer | Nombre entier fourni d’éléments d’un groupe restés de côté à l’échéance. |
| `missedLabel` | string | Nom de l’état des éléments restés de côté à l’échéance, par exemple « Ont raté le bateau ». |
| `shipped` | integer | Nombre entier fourni d’éléments d’un groupe qui ont respecté l’échéance. |
| `shippedLabel` | string | Nom de l’état des éléments qui ont respecté l’échéance, par exemple « Inclus dans la version ». |
| `doneLabel` | string | Nom affiché dans la légende pour l’état des étapes terminées. |
| `pendingLabel` | string | Nom affiché dans la légende pour l’état des étapes encore en suspens. |
| `currentMember` | string | Nom exact du membre fourni dont c’est le tour dans une rotation. |
| `availableLabel` | string | Nom affiché dans la légende pour l’état des membres disponibles pour prendre leur tour. |
| `awayLabel` | string | Nom affiché dans la légende pour l’état des membres absents lors de leur tour. |
| `threat` | string | Danger fourni qui se présente face à une série de défenses. |
| `loss` | string | Dommage fourni qui se produit lorsqu’un danger franchit toutes les défenses. |
| `lostLabel` | string | En-tête des unités perdues entre les étapes d’un entonnoir et rassemblées au même endroit, par exemple « Écartés par le filtre » ou « Non recrutés ». |
| `lossAmount` | number | Perte monétaire ou comparable fournie pour un événement unique. |
| `hazard` | object | Source potentielle de dommage fournie dans une analyse en nœud papillon. |
| `topEvent` | object | Perte de maîtrise d’un danger fournie, distincte de ses conséquences éventuelles. |
| `consequences` | array | Conséquences potentielles fournies d’un événement de perte de maîtrise. |
| `barriers` | array | Mesures de prévention ou de rétablissement fournies et affectées à des enchaînements précis de causes ou de conséquences. |
| `path` | string | Identifiant exact de l’enchaînement de causes ou de conséquences auquel appartient une barrière. |
| `times` | array | Bornes temporelles fournies dans l’ordre strictement croissant. Deux bornes consécutives délimitent chaque intervalle d’observation du signal. |
| `trajectories` | array | Parcours complets fournis de cohortes à travers toutes les étapes nommées, en conservant l’appartenance exacte aux nœuds et l’effectif sur tout le parcours. |
| `vectors` | array | Composantes cartésiennes signées d’une même grandeur, fournies avec leurs noms et tracées à une seule échelle euclidienne. |
| `flows` | array | Transferts de matière fournis entre les stocks d’accumulation et les frontières explicites du modèle, chacun identifié par sa vanne de réglage du débit. |
| `polarity` | string | Influence causale positive (`positive`) ou négative (`negative`). Si la source varie et que les autres influences restent constantes, la cible varie dans le même sens ou en sens inverse, respectivement. |
| `windowSize` | integer | Nombre fourni d’observations consécutives dans un calcul glissant portant sur les dernières observations. |
| `window` | string | Périmètre ou fenêtre de temps d’observation fournis pour l’ensemble des échanges mesurés entre pairs. |
| `windowDays` | integer | Durée fournie en jours entiers de la fenêtre temporelle à laquelle s’applique une cible ou une marge autorisée. |
| `terminals` | array | Bornes électriques d’un réseau de résistances, fournies avec leurs noms. |
| `triangles` | array | Triangles fournis d’un maillage, chacun défini par trois références exactes à des nœuds. |
| `resistors` | array | Composants identifiés de résistance strictement positive, fournis avec leurs rôles déclarés parmi ceux pris en charge dans le réseau. |
| `focalLength` | integer or number | Distance focale ou distance au plan de projection fournie pour un modèle optique idéal défini, dans l’unité spatiale commune. |
| `objectDistance` | number | Distance fournie entre l’objet et le plan optique d’une lentille mince idéale. |
| `objectHeight` | number | Hauteur fournie de l’objet au-dessus de l’axe optique, dans l’unité spatiale commune du modèle de lentille. |
| `exons` | array | Intervalles génomiques d’exons fournis ou références exactes et ordonnées d’un transcrit à ces intervalles. |
| `transcripts` | array | Isoformes complètes fournies avec la liste exacte de leurs exons dans l’ordre. |
| `strand` | string | Sens de transcription génomique fourni, positif (`plus`) ou négatif (`minus`), selon une convention de coordonnées explicitement déclarée. |
| `pressure` | integer or number | Pression fournie de l’état thermodynamique. |
| `pressureUnit` | string | Unité exacte déclarée pour la pression de l’état. |
| `volume` | integer or number | Volume physique fourni. |
| `volumeUnit` | string | Unité exacte déclarée pour le volume physique. |
| `compressionRatio` | integer or number | Rapport fourni du volume initial de gaz au volume final lors de la compression. |
| `heatPressureRatio` | integer or number | Rapport des pressions fourni pour un apport de chaleur déclaré à volume constant. |
| `policies` | array | Fragments fournis de règles de fonctionnement alternatives d’un processus. |
| `activity` | object | Unique tâche active fournie. |
| `completion` | object | Tâche fournie qui vient normalement à la suite. |
| `handler` | object | Tâche conditionnelle fournie pour le traitement d’un événement. |
| `cancelActivity` | boolean | Indique si un événement rattaché à une activité dans le modèle déclaré met fin à celle-ci. |
| `pallet` | object | Emprise rectangulaire utile fournie du support. |
| `cartons` | array | Colis rectangulaires identifiés sur une seule couche, fournis avec leurs dimensions initiales, leur position dans le plan et leur orientation. |
| `parameter` | number | Paramètre sans dimension fourni pour la construction déclarée d’une courbe. |
| `samplingRate` | integer or number | Nombre d’échantillons fourni par unité de temps pour un échantillonnage uniforme. |
| `frequency` | integer or number | Nombre de cycles fourni par unité de temps. |
| `signals` | array | Modèles analytiques de signaux fournis avec leurs identifiants. |
| `density` | integer or number | Masse par unité de volume fournie pour un matériau homogène déclaré. |
| `densityUnit` | string | Unité exacte déclarée de masse par unité de volume. |
| `baseline` | integer or number | Distance fournie entre les centres optiques des caméras dans un modèle stéréoscopique défini. |
| `backlog` | object | Étape fournie où les éléments attendent en amont d’un goulot d’étranglement, avec son libellé et le nombre entier d’éléments en attente. |
| `constraint` | object | Goulot d’étranglement fourni que franchit une file d’attente, avec son libellé et sa capacité par unité de temps déclarée. |
| `passed` | object | Étape fournie que les éléments atteignent après un goulot d’étranglement, avec son libellé et le nombre entier d’éléments qui l’ont franchi. |
| `closed` | boolean | Indique si un canal fourni ne laisse actuellement rien passer et n’a donc pas de débit. |
| `tubes` | array | Éprouvettes d’un même portoir, chacune remplie jusqu’à sa valeur fournie en regard de sa propre cible. |
| `concluded` | boolean | Indique si un essai ou un programme fourni est terminé ou toujours en cours. |
| `concludedLabel` | string | Nom de l’état terminé dans les termes de la requête, à fournir dès qu’au moins un élément est terminé. |
| `controls` | array | Dispositifs de protection nommés qui soutiennent un même sujet, chacun avec l’indication de son état intact ou rompu. |

## Options

| Nom | Type | Signification |
| --- | --- | --- |
| `accent` | color | Couleur d’accent unique définie par le thème. |
| `accents` | colors | Une couleur d’accent par volet ou par série, définie par le thème. |
| `alignment` | choice | Option commune d’alignement du texte. |
| `avatarShape` | choice | Option commune de forme de l’avatar. |
| `borderWeight` | choice | Option commune d’épaisseur de bordure des cartes. |
| `cardFill` | choice | Option commune de remplissage des cartes. |
| `cardShape` | choice | Option commune de rayon d’arrondi des angles des cartes. |
| `colors` | choice | Option commune de répartition des couleurs, avec une seule couleur d’accent ou une couleur par élément. |
| `columns` | number | Option commune qui fixe le nombre de colonnes de la grille. |
| `finish` | choice | Option commune qui détermine le rendu de la matière. |
| `iconPaint` | choice | Option commune de remplissage des icônes. |
| `iconShape` | choice | Option commune de forme du badge de l’icône. |
| `iconShell` | boolean | Option commune qui ajoute un support blanc autour du badge de l’icône. |
| `iconSize` | choice | Option commune de taille du badge de l’icône. |
| `lineStyle` | choice | Option commune de style de trait des connecteurs. |
| `lineWeight` | choice | Option commune d’épaisseur des traits. |
| `markerKind` | choice | Option commune de type de repère des jalons. |
| `markerSize` | choice | Option commune de taille des repères des jalons. |
| `palette` | colors | Option commune de palette de couleurs du style. |
| `shadow` | choice | Option commune d’ombre des cartes. |
| `spacing` | choice | Option commune d’espacement. |
| `totals` | boolean | Indique si les totaux calculés sont affichés. |
| `typography` | choice | Option commune qui règle l’échelle des tailles de caractères. |
