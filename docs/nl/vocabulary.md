# Namen van velden en opties

[Hoofdhandleiding](../nl.md) · [Bijdragen](./contributing.md) · [Engels naslagwerk](../vocabulary.md)

Hier vind je de namen van de inhoudsvelden en opties van stabiele diagramsjablonen. Een AI-model leest deze namen in elk antwoordschema. Ontwikkelaars en reviewers komen ze in honderden sjablonen tegen. Gebruik overal dezelfde naam voor hetzelfde begrip.

De tabellen hieronder zijn een vertaling van het [Engelse naslagwerk](../vocabulary.md) dat `designVocabularyIssues` gebruikt. Voer `npm run check -- <id>` uit om `node bin/svgdiagram.js check` aan te roepen. De controle keurt onbekende namen af, net als bekende namen met een ongeldig type. Bij een gedeelde optie mag je alleen het label en de standaardwaarde wijzigen. In de [handleiding voor bijdragers](./contributing.md) lees je hoe je een sjabloon maakt.

## Regels voor naamgeving

- Geef elke naam één betekenis. Vermeld alleen meerdere typen als hetzelfde begrip verschillende vormen kan aannemen. Zo is `value` een getal als je de waarde op schaal tekent en tekst als je de waarde precies zo weergeeft als die is ingevoerd.
- Controleer eerst of er al een naam voor het begrip bestaat. Heb je een nieuwe naam nodig? Voeg die dan samen met het type en de betekenis toe in dezelfde wijziging als het sjabloon.
- Kies het veld voor een kop of label op basis van de functie ervan.
  - `title` is de titel van een kaart, een blok of het hele diagram.
  - `name` is de eigennaam van een zelfstandig onderdeel, zoals een persoon, abonnement, optie, verzameling, baan of groep.
  - `label` is een kort bijschrift bij een grafisch element dat geen kaart is, zoals een knooppunt, verbinding, staaf, sector, gebeurtenis, statistiek of as.
- Gebruik `description` voor de toelichting onder een van deze velden, ongeacht de lengte. De veldlimiet en de schrijfinstructies bepalen de lengte. Een lijst met korte toelichtingen onder een item heet `points`.
- Kies de naam op basis van de rol van het veld in de structuur. Een tak kan bijvoorbeeld een doelgroep voorstellen en een tag een kanaal. Gebruik in dat geval `branches` en `tag` in plaats van `audiences` en `channel`. Gebruik onderwerpspecifieke namen alleen voor sjablonen met een vast onderwerp, zoals de onderdelen van een bepaalde methode of formuleringen die je verkiest of vermijdt.
- Geef een verzameling de naam van de elementen in het meervoud (`steps`, `nodes`, `stages`). Geef beide rollen in een paar een eigen naam (`pros` en `cons`, `dos` en `donts`). Voor de kop boven een rol of kolom gebruik je `<role>Label`, bijvoorbeeld `prosLabel` of `statusLabel`.
- Gebruik `start` en `end` voor de grenzen van een bereik. Gebruik `from` en `to` voor de uiteinden van een verbinding en verwijs daarmee naar de `id` van elk knooppunt.
- Een variant uit een vaste verzameling heet `kind`. Een kleur die een betekenis uitdrukt heet `tone`. Gebruik `status` voor de statustekst en `tone` voor de bijbehorende kleur.
- Neem de gedeelde stijlopties van `DESIGN_STYLE_OPTIONS`, `LINE_STYLE_OPTIONS`, `TIMELINE_STYLE_OPTIONS`, `GRID_STYLE_OPTIONS` en `PERSON_STYLE_OPTIONS` ongewijzigd over met de spreadoperator. Een sjabloon mag het label aanpassen om aan te geven waarop de optie van toepassing is, bijvoorbeeld `Sub-item markers`. Ook de standaardwaarde mag anders zijn als de indeling daarom vraagt, bijvoorbeeld een stippellijn voor het kronkelende pad op een roadmap. In de optietabel staan ook de opties die buiten deze gedeelde groepen vallen.

## Inhoudsvelden

| Naam | Type | Betekenis |
| --- | --- | --- |
| `ab` | string | Label van de overlap tussen de eerste en tweede verzameling. |
| `aboveLabel` | string | Betekenis van een markering boven een opgegeven referentielijn, weergegeven in de legenda, zoals Verliesgevend. |
| `absoluteColumn` | boolean | Behoud de opgegeven kolomcoördinaat bij het kopiëren van formules. |
| `absoluteRow` | boolean | Behoud de opgegeven rijcoördinaat bij het kopiëren van formules. |
| `acceptanceNumber` | integer | Hoogste aantal waargenomen gebreken dat volgens een opgegeven regel voor acceptatiesteekproeven is toegestaan. |
| `ac` | string | Label van de overlap tussen de eerste en derde verzameling. |
| `accessSide` | string | Opgegeven, naar een wand gerichte zijde van een grondvlak van waaruit de servicezone zich uitstrekt. |
| `accurateWithin` | number | Opgegeven maximale afstand van de gemiddelde afwijking van een groep tot het middelpunt die nog als nauwkeurig geldt, in de gemeenschappelijke eenheid. |
| `acquisitionCost` | number | Acquisitie-uitgaven voor een cohort op dezelfde grondslag als de daaropvolgende bijdrage. |
| `active` | array | Opgegeven omvang van elk item van een groep dat momenteel in uitvoering is, in volgorde van aanvang, met één markering per item. |
| `activeCount` | integer | Opgegeven geheel aantal eenheden van een groep dat in gebruik is, maximaal de `capacity` van de groep. |
| `actualCost` | number | Cumulatieve uitgaven tot en met de rapportagedatum. |
| `actualCount` | integer | Gerealiseerde hoeveelheid in hele eenheden, gemeten op dezelfde grondslag als de geplande hoeveelheid. |
| `added` | integer | Opgegeven hoeveelheid werk in hele eenheden die gedurende één periode aan de projectomvang is toegevoegd, afgezet tegen het werk dat in die periode is voltooid. |
| `adoptionPercent` | number | Opgegeven percentage van de beoogde gebruikers of accounts dat een functie gebruikt, waarbij 1 staat voor 1%. Ontbreekt de waarde, dan is het percentage nog niet beschikbaar. |
| `actualMass` | number | Opgegeven gemeten massa van een pakket of verpakking. |
| `ad` | string | Label van de overlap tussen de eerste en vierde verzameling. |
| `accounts` | array | Opgegeven grootboekrekeningen met identificatie die in een volledige, eindige reeks boekingen worden gebruikt. |
| `accountId` | string | Exacte verwijzing naar de opgegeven grootboekrekening waarop wordt geboekt. |
| `action` | string | Wat de persoon in een fase van de klantreis doet. |
| `actors` | array | Personen of clients die het systeem in een contextdiagram gebruiken. |
| `adapterVersion` | string | Exacte opgegeven verwijzing naar een adapterversie in een combinatie van gelijktijdig compatibele versies. |
| `adapterVersions` | array | Opgegeven volledige labels op de as voor adapterversies. |
| `addressableCount` | integer | Opgegeven aantal records dat volgens de vermelde classificatie als adresseerbaar geldt. |
| `ageIndex` | integer | Ontwikkelingsleeftijd binnen een oorsprongscohort, geteld vanaf 1. |
| `ageMonths` | integer | Opgegeven aantal hele maanden dat een item bestaat of openstaat. |
| `ages` | array | Opgegeven aantal hele dagen dat elk momenteel lopend item in uitvoering is, met één markering per item, in de volgorde van het verzoek. |
| `agents` | array | Opgegeven partijen met identificatie en een vastgelegd model voor hun voorkeuren voor middelen. |
| `ageRange` | object | Opgegeven interval van exacte leeftijden, geselecteerd binnen een vastgelegde gemeenschappelijke leeftijdsas. |
| `after` | object or string or number | De situatie na de verandering in een vergelijking, of de eindwaarde van één rij. Bij weergave op schaal is dit een getal. |
| `afterLabel` | string | Naam van de eindsituatie in een voor-en-nagrafiek, weergegeven in de legenda. |
| `aisle` | integer | Nummer van een opslaggang, geteld vanaf 1. |
| `aisleClearance` | integer | Opgegeven afstand van het gesloten ladefront tot het vrijloopvlak, gemeten in de bewegingsrichting. |
| `aisles` | integer | Aantal evenwijdige opslaggangen. |
| `aisleSpacing` | number | Afstand in meter tussen de hartlijnen van aangrenzende gangen. |
| `alignedLabel` | string | Betekenis van een uitgelijnde markering, weergegeven in de legenda, zoals Uitgelijnd in de taal van het verzoek. |
| `aliveThrough` | integer | Laatste opgegeven jaar waarin een persoon voor zover bekend nog leefde als er geen sterfjaar is opgegeven. |
| `allocations` | array | Opgegeven aandelen met identificatie in een volledig pakket middelen, toegewezen aan partijen of gegroepeerde initiatieven. |
| `alternatePath` | array | Exacte tussenpunten in de juiste volgorde op de alternatieve route tussen de gemeenschappelijke eindpunten van de routes. |
| `alternatives` | array | Elkaar uitsluitende, geordende reeksen exacte symboolverwijzingen binnen een opgegeven grammaticaclausule. |
| `angleUnit` | string | Opgegeven eenheid van een hoekgrootheid. |
| `annualDemand` | number | Verwacht aantal voorraadeenheden dat in één jaar wordt verbruikt. |
| `answer` | string | Antwoord op de verbinding naar een knooppunt in een beslisboom. |
| `answerSeconds` | number | Beoogde maximale wachttijd in seconden voordat een contactverzoek wordt beantwoord. |
| `appliedLoads` | array | Opgegeven belastingen met exacte posities of belastingsvlakken in een vastgelegd statisch model. |
| `area` | number | Opgegeven oppervlakte van een verdieping of suite in de gemeenschappelijke ruimtelijke eenheid. |
| `arrival` | integer or number | Opgegeven aankomsttijdstip van een record op een gemeenschappelijke tijdas. |
| `arrivalRate` | integer or number | Opgegeven hoeveelheid binnenkomend werk per vastgelegde tijdseenheid in een wachtrijmodel. |
| `arrivals` | array | Opgegeven aankomsttijden van de records van één baan volgens een gemeenschappelijke klok op dezelfde dag. |
| `aspect` | string | Wat een rij in een voor-en-navergelijking vergelijkt. |
| `artboard` | object | Opgegeven grenzen van een vastgelegd tweedimensionaal ontwerpvlak. |
| `assemblies` | array | Opgegeven deelassemblages met identificatie en de exemplaren die voor één voltooide assemblage nodig zijn. |
| `assemblyId` | string | Exacte verwijzing naar een opgegeven assemblage of deelassemblage. |
| `assessments` | array | Unieke beoordelingen per combinatie van rol en kandidaat van de geschiktheid of inzetbaarheid van de kandidaat. |
| `asset` | object | Opgegeven bronafbeelding met identificatie en de bijbehorende geometrische afmetingen. |
| `assets` | array | Financiële activa die voor een portefeuille beschikbaar zijn bij een gemeenschappelijke beleggingshorizon. |
| `assignedSeats` | integer | Werkplekken die binnen een bureaucluster aan een team zijn toegewezen. |
| `asOf` | string | Opgegeven tijdstip in 24-uursnotatie, HH:MM, waarop de status is vastgelegd. |
| `attributes` | array | Kenmerken waarop de opties worden vergeleken. |
| `atoms` | array | Opgegeven atomen met identificatie in een vastgelegd eindig lewismodel. |
| `atRiskLabel` | string | Legendatekst voor de onderdelen die als risicovol zijn aangemerkt omdat ze op een kwetsbaar onderdeel rusten, zoals Valt mee om. |
| `atRiskTimes` | array | Opgegeven strikt oplopende tijdstippen vanaf 0 waarop de tijdas van een overlevingsgrafiek maatstreepjes krijgt en de afgeleide aantallen personen die nog risico lopen in een tabel worden weergegeven. |
| `audience` | string | Voor wie een plan of een in kaart gebrachte dienst bedoeld is. |
| `averageAssets` | number | Gemiddeld balanstotaal over de verslagperiode. |
| `averageEquity` | number | Gemiddeld eigen vermogen over de verslagperiode, op basis van hetzelfde eigendomsbelang als de nettowinst. |
| `axis` | object | De enige benoemde as van een spectrum, met het bijbehorende label en de lage en hoge uiteinden. |
| `averageLabel` | string | Kop van een rij of markering die een berekend gemiddelde weergeeft. |
| `backLabel` | string | Naam van de achterste rij in een indeling met twee rijen, met daarin de bewust uitgestelde items, zoals Op de lange baan. |
| `backstage` | string | Dienstverleningsactiviteit in een fase van de klantreis die voor de klant verborgen blijft. |
| `ballots` | array | Afzonderlijke stembiljetten met verschillende voorkeursrangschikkingen en de opgegeven aantallen per rangschikking. |
| `bands` | array | Intervallen van een hoeveelheid waarvoor de prijs afhangt van het gebruik. |
| `bandwidth` | number or integer | Opgegeven halve breedte van het steuninterval voor afvlakking, in de eenheid van de waarnemingsas, volgens een vastgelegd dichtheidsmodel. |
| `bankTransactions` | array | Opgegeven posten op een bankafschrift met de expliciet bekende afstemmingsgroepen, indien aanwezig. |
| `bars` | array | Staven van een staafdiagram of kolommen van een kolomdiagram. |
| `base` | number | Opgegeven uitkomst van het basisscenario ten opzichte waarvan de uitslagen in de gevoeligheidsanalyse worden gemeten. |
| `baseCharge` | integer | Vast bedrag dat verschuldigd is voordat eventuele oplopende gebruiksschijven worden toegepast. |
| `baseLabel` | string | Kop die het basisscenario van een gevoeligheidsanalyse benoemt, zoals Basisscenario. |
| `baselineCount` | integer | Aantal eerste metingen waarmee de referentiegrenzen van het proces worden geschat. |
| `basket` | string | Exacte identificatie van het winkelmandje voor een geregistreerde aankoop. |
| `baskets` | array | Benoemde winkelmandjes of kassabonnen met samen gekochte producten. |
| `bay` | integer | Orderverzamelpositie, geteld vanaf 1 vanaf de voorste dwarsgang. |
| `bays` | integer | Aantal opeenvolgende werk- of opslagposities langs een rij of gang. |
| `baySpacing` | number | Afstand in meter tussen opeenvolgende orderverzamelposities. |
| `benefit` | integer | Optelbare baten in hele eenheden die aan een geselecteerd project zijn toe te schrijven. |
| `benefitUnit` | string | Gemeenschappelijke eenheid voor optelbare projectbaten. |
| `better` | string | Opgegeven gunstige richting van een meetwaarde, hoger of lager. |
| `ball` | object | Opgegeven balreferentie in de richting van het doel in een vastgelegde momentopname van de posities op het veld. |
| `basis` | string | Of de grafiekwaarden bedragen of percentages van één geheel zijn. |
| `bearing` | integer | Opgegeven hoek in graden waaruit de wind waait, met de klok mee gemeten in een vastgelegd noord-oostvlak. Bij windstilte wordt expliciet null opgegeven. |
| `bids` | array | Orders met identificatie, prijs en hoeveelheid in een toewijzingsboek. |
| `billedQuantity` | integer | Opgegeven aantal hele eenheden dat op een gekoppelde factuurregel in rekening is gebracht. |
| `billedUnitPrice` | number | Opgegeven prijs per eenheid die op een gekoppelde factuurregel in rekening is gebracht. |
| `bleed` | number | Opgegeven afloop van het ontwerp aan elke zijde buiten het uiteindelijke snijformaat. |
| `bonds` | array | Opgegeven bindingen met identificatie tussen exact aangeduide atomen in een vastgelegd eindig model. |
| `boats` | array | Items weergegeven als afgemeerde boten die op een opgegeven referentieniveau drijven, elk afgezet tegen dat niveau aan de hand van de eigen opgegeven waarde. |
| `both` | integer | Populatie die in een momentopname van twee verzamelingen tot precies beide vastgelegde verzamelingen behoort. |
| `backgroundTint` | integer or number | Opgegeven achtergrondcomponent van één vastgelegde drukkleur. |
| `bc` | string | Label van de overlap tussen de tweede en derde verzameling. |
| `before` | object or string or number | De situatie vóór de verandering in een vergelijking, of de beginwaarde van één rij. Bij weergave op schaal is dit een getal. |
| `beforeLabel` | string | Naam van de beginsituatie in een voor-en-nagrafiek, weergegeven in de legenda. |
| `belowLabel` | string | Betekenis van een markering op of onder een opgegeven referentielijn, weergegeven in de legenda, zoals Winstgevend bij deze prijs. |
| `bestFor` | string | Wanneer een optie de juiste keuze is. |
| `billingMode` | string | Hoe gebruiksschijven in rekening worden gebracht. |
| `birthAssignment` | string | Expliciet opgegeven geslachtstoewijzing bij de geboorte, met inbegrip van een opgegeven verklaring dat er geen geslacht is toegewezen. |
| `birthYear` | integer | Opgegeven geboortejaar van een persoon volgens de gregoriaanse kalender. |
| `bins` | array | Opgegeven numerieke intervallen en het aantal waarnemingen per interval. |
| `binWidth` | integer | Breedte van elk interval in een verdeling met even brede klassen. |
| `booked` | number | Afgesloten boekingen op basis van de gerapporteerde valuta en periode. |
| `bottomHeight` | integer | Opgegeven hoogte van de onderkant van een verticaal scherm. |
| `breakdown` | array | Opgegeven subdelen van één uitgesplitst deel van een geheel, die samen precies dat deel vormen. |
| `breakdownOf` | string | Exact label van het deel van een geheel waarop de uitsplitsing betrekking heeft. |
| `breakers` | array | Stroomkringen van een groepenkast in nummervolgorde, elk met een opgegeven belasting ten opzichte van de eigen capaciteit en een aanduiding of de automaat is uitgeschakeld door overbelasting of een storing. |
| `bits` | string | Exacte combinatie van invoerbits in de vastgelegde volgorde van de booleaanse variabelen. |
| `block` | string | Welk vast blok van een canvas door een vermelding wordt gevuld. |
| `blockers` | array | Obstakels die samen één barrière vormen, elk weergegeven als één laag van een muur, van onder naar boven. |
| `blockersLabel` | string | Naam van de barrière die de obstakels samen vormen, weergegeven als kop erboven. |
| `blocks` | array | De gelabelde blokken van een canvas, elk met een aantal punten, of de vaste elementen van een benoemd raamwerk. |
| `boardSize` | integer | Opgegeven aantal snijpunten op elke as van een volledig eindig bord. |
| `borderWidth` | integer or number | Opgegeven randdikte van de bronafbeelding in de daarvoor vastgelegde coördinaateenheid. |
| `bottomLeft` | string | Label van het kwadrant linksonder. |
| `bottomRight` | string | Label van het kwadrant rechtsonder. |
| `bottom` | integer or number | Opgegeven afstand naar binnen vanaf de ondergrens van de bron in de vastgelegde coördinaateenheid. |
| `boundary` | object | De buitenste groep die alle andere groepen bevat. |
| `boxes` | array | Opgegeven, gepositioneerde grondvlakken van ondoorzichtige kaders met de exacte hiërarchie van bovenliggende contexten en stapelniveaus in de bron. |
| `branches` | array | Vertakkingen vanuit een centraal onderwerp. |
| `branchLabel` | string | Kop boven de namen van de vertakkingen. |
| `budget` | integer or number | Opgegeven bestedingslimiet voor een bundel, een aanbod dat aan de voorwaarden voldoet of een verplichtingenregister, in de vastgelegde bedragseenheid. |
| `buffers` | array | Opgegeven veiligheidsbuffers, elk met een vrije marge en de blootstelling die daarop drukt, beide in dezelfde eenheid. |
| `buffer` | integer | Voor een plan of uitrol vastgelegde reserve voor onvoorziene omstandigheden in hele eenheden. |
| `bufferUsed` | integer | Aantal hele eenheden van de reserve voor onvoorziene omstandigheden dat tot en met een meetmoment is verbruikt. |
| `buckets` | array | Begrensde niveaus die in strikte prioriteitsvolgorde uit één opgegeven hoeveelheid worden gevuld. Elk niveau wordt tot maximaal zijn capaciteit gevuld voordat het overschot naar het volgende gaat. |
| `cabinetDepth` | integer | Opgegeven lengte van de achterkant van de kast tot het gesloten front, gemeten in de schuifrichting van een lade. |
| `calendars` | array | Planningen met een identificatie en de exacte weekdagen die normaal meetellen. |
| `callouts` | array | Labels die naar delen van een onderwerp wijzen. |
| `candidateLabel` | string | Kop boven de kandidatenkolom. |
| `candidates` | array | Keuzemogelijkheden bij een beslissing op basis van scores of een rangschikking. |
| `candidateStarts` | array | Twee opgegeven startposities met labels voor de verschuifbare taak in een vergelijking. |
| `capitalCall` | number | Kapitaal dat beleggers in de vermelde periode in een fonds hebben gestort. |
| `cards` | array | Kaarten van een kaartindeling. |
| `capacity` | integer or number | Expliciet opgegeven beschikbare hoeveelheid van een middel, uitgedrukt op dezelfde basis als alle verplichtingen. |
| `capacityLabel` | string | Kop die de expliciet beschikbare hoeveelheid van een middel benoemt. |
| `cars` | array | Opgegeven liftkooien of liftgroepen met naam en de exacte verdiepingen die ze bedienen. |
| `cartonLength` | number | Opgegeven lengte van het grondvlak van de doos in de lengterichting van de pallet. |
| `cartonWidth` | number | Opgegeven breedte van het grondvlak van de doos in de breedterichting van de pallet. |
| `cashFlows` | array | Gedateerde geldontvangsten of betalingen die aan investeringsprojecten zijn toegerekend. |
| `cashReceived` | number | Werkelijk ontvangen bedrag in de periode voor het vermelde contract of het volledige afrekeningsregister. |
| `caught` | integer | Opgegeven geheel aantal getelde eenheden dat een vangnet, controlemaatregel of beleidsregel heeft tegengehouden, naast de eenheden die door de mazen zijn geglipt. |
| `ceiling` | number | Grenswaarde van de gemodelleerde respons voor een kanaal dat verzadigd raakt. |
| `censored` | integer | Personen bij wie de observatie op de opgegeven leeftijd eindigt zonder dat een gebeurtenis is waargenomen. |
| `centerSeats` | integer | Aantal zitplaatsen in het middelste blok van een rij. |
| `challenges` | array | Opgegeven bezwaren die aan specifieke onderbouwende redenen zijn gekoppeld, met de reacties erop. |
| `changeLabel` | string | Kop boven een berekende verandering ten opzichte van de vorige periode, zoals t.o.v. juli. |
| `channels` | array | Mediakanalen met naam, uitgaven en parameters voor de gemodelleerde respons. |
| `cheap` | number | Aandeel van de respondenten dat een bepaalde prijs goedkoop vindt, inclusief degenen die de prijs te goedkoop vinden. |
| `checkpoints` | array | Vastgelegde controlepunten zoals herstelkopieën, gedateerde statuswaarnemingen of gedateerde prognoseperioden. |
| `choice` | string | Keuzealternatief waarbij een uitkomst hoort. |
| `choices` | array | Opgegeven categorische alternatieven die bij specifieke benoemde dimensies horen. |
| `claim` | string | Opgegeven centrale stelling die in het argumentatieschema wordt onderzocht. |
| `claims` | array | Opgegeven onafhankelijke schadegevallen die volgens dezelfde regel per gebeurtenis worden beoordeeld. |
| `classes` | array | Ticketklassen met naam en nominale waarde. |
| `clientVersion` | string | Exacte opgegeven verwijzing naar de clientversie in een combinatie van gelijktijdig compatibele versies. |
| `clientVersions` | array | Opgegeven volledige labels op de as voor clientversies. |
| `cliffMonths` | integer | Aantal maanden in dienst voordat voor het eerst rechten onvoorwaardelijk worden. |
| `closePrice` | number | Opgegeven slotkoers van één waargenomen handelssessie. |
| `closures` | array | Opgegeven uitzonderingsdatums waarop het normaal ingeplande werk wordt stilgelegd. |
| `cohort` | string | Exact cohort waartoe een waarneming behoort. |
| `color` | string | Kleur van het fysieke materiaal of ingrediënt in een doorsnede, als zescijferlijke hexadecimale letterlijke waarde. |
| `combinations` | array | Benoemde selecties van precies één opgegeven keuze per categorische dimensie. |
| `completed` | integer | Opgegeven hoeveelheid werk in hele eenheden die in één periode is afgerond en van het openstaande werk wordt afgetrokken. |
| `commissionPercent` | number | Marginale verkoopprovisie als percentage van de toegerekende orderwaarde binnen een schijf. |
| `commitments` | array | Opgegeven geplande aanspraken op middelen, die capaciteit onbenut kunnen laten of de capaciteit kunnen overschrijden. |
| `compartments` | array | Even grote vakken van vaste afmetingen in één houder, in de opgegeven volgorde, elk met een opgegeven hoeveelheid die als afzonderlijk getelde eenheden wordt getekend. |
| `capInsets` | object | Opgegeven afstanden vanaf de randen in broncoördinaten die vaste hoekgebieden en één centrale rekbare strook per as afbakenen. |
| `categories` | array | Geordende labels langs de categorieas van een grafiek of gegroepeerde oorzaaktakken. |
| `category` | string | Categorielabel boven de titel van een kaart of exacte categorieverwijzing van een getelde oorzaak. |
| `cells` | array | Cellen van een raster, elk gepositioneerd met `row` en `column`. |
| `children` | array | Opgegeven onderliggende leden in hun oorspronkelijke volgorde. |
| `chromosomes` | array | Opgegeven records met identificatie van homologe chromosomen met een centromeer in een volledige chromosomenset ter illustratie. |
| `clauses` | array | Geordende opgegeven regels van de tokengrammatica, elk met behoud van de alternatieve reeksen en de onder- en bovengrens voor het aantal voorkomens. |
| `classLabels` | object | Optionele volledige vertalingen van de vaste klassen in een classificatiediagram. |
| `cliffLabel` | string | Kop die de grens benoemt waar een geordende toestand abrupt kan omslaan in een ongeordende toestand, zoals Afgrond van zelfgenoegzaamheid. |
| `causes` | array | Oorzaken in een oorzaak-gevolganalyse, gegroepeerd onder een categorie of met vermelding van de exacte paden naar een gebeurtenis waarbij de controle verloren gaat. |
| `center` | string | Label in het midden van een ring, overlap of paneel voor een voorgestelde wijziging. |
| `cd` | string | Label van de overlap tussen de derde en vierde verzameling. |
| `centerLabel` | string | Kop die benoemt wat `center` voorstelt, zoals een gemeenschappelijk doel. |
| `championLabel` | string | Kop die de titel van de eindwinnaar in een afvalsysteem benoemt, zoals Kampioen. |
| `change` | string | Opgegeven verandering van een meetwaarde, weergegeven zoals ingevoerd. |
| `changeovers` | array | Opgegeven omsteltijden per richting tussen specifieke bedrijfstoestanden. |
| `changes` | array | Rijen met de situatie voor en na de wijziging. |
| `attacks` | array | Opgegeven geordende muzikale inzetten met tijdsduren in de vastgelegde teleenheid. |
| `barres` | array | Opgegeven grepen waarbij één vinger specifieke snaren van een instrument op dezelfde fret indrukt. |
| `baseId` | string | Exact bronvlak dat als referentie dient voor de vastgelegde vouworiëntatie van het veelvlak. |
| `characteristics` | array | Opgegeven technische kenmerken waarvan de onderlinge relaties en paarsgewijze correlaties worden weergegeven. |
| `characteristicId` | string | Exacte verwijzing naar een opgegeven technisch kenmerk. |
| `characteristicIds` | array | Exacte verwijzingen naar de opgegeven technische kenmerken in een ongeordend correlatiepaar. |
| `check` | object | Beslissing waarop de lus voor nieuwe pogingen terugkomt. |
| `checked` | boolean | Of een taak is voltooid. |
| `chasm` | string | Toelichting op de kloof tussen de vroege gebruikers en de vroege meerderheid in een adoptiecurve. |
| `chip` | string | Korte tekst op het label van een stap. |
| `chipKind` | string | Inhoud van het label van een stap. |
| `code` | string | Korte code van een markering, bestaande uit één letter of cijfer, die een vermelding in `codes` aanduidt. |
| `codes` | array | Legenda van een gecodeerd raster met elke code en de bijbehorende betekenis. |
| `cohorts` | array | Groepen die tegelijk zijn gestart, elk met het oorspronkelijke aantal leden en de leden die in elke volgende periode behouden blijven. |
| `colorants` | array | Volledige opgegeven set drukinktcomponenten met identificatie volgens het vastgelegde kleurscheidingsmodel. |
| `column` | integer or string | Kolom van de cel, aangeduid met een index vanaf nul of de exacte opgegeven kolomidentificatie, zoals vastgelegd in het contract. |
| `committed` | number | Aanvullende toegezegde omzet in de verkooppijplijn, exclusief al geboekte omzet. |
| `comparisonLabel` | string | Exacte weergavenaam van de opgegeven vergelijkingsgroep of -reeks. |
| `comparisonValue` | number | Opgegeven waarde voor de vergelijkingsgroep of -reeks op hetzelfde tijdstip en op dezelfde waarnemingsbasis. |
| `componentUses` | array | Opgegeven onderdeelhoeveelheden per exemplaar van geïdentificeerde deelsamenstellingen. |
| `containers` | array | Containers met identificatie, laag, stapel en losbestemming. |
| `contracts` | array | Commerciële overeenkomsten met naam, opzegdatum en verlengingsdatum. |
| `contribution` | number | Opgegeven dekkingsbijdrage van het product na aftrek van de variabele kosten, in dezelfde munteenheid als de omzet. |
| `controlCount` | integer | Totaal aantal waargenomen proefpersonen in de controlegroep van een experiment. |
| `controlSuccesses` | integer | Waargenomen conversies in de controlegroep. |
| `coreRadius` | number | Opgegeven straal tot het buitenoppervlak van de kern, onder het eventueel opgewikkelde materiaal. |
| `correlation` | number | Correlatiecoëfficiënt tussen de rendementen van de twee vermelde activa. |
| `cost` | integer or number | Benodigde investering voor een ondeelbaar project of vergelijkbaar totaalbedrag van een opgegeven aanbod. |
| `costCells` | array | Volledige opgegeven reeks kostenwaarnemingen voor expliciet geïdentificeerde combinaties van scenario en optie. |
| `courses` | array | Opgegeven geïdentificeerde uitsneden van stekenrijen in de vastgelegde volgorde. |
| `columnAxis` | string | Label van de kolomas. |
| `columns` | array | Kolommen van een tabel of raster. |
| `components` | array | Onderdelen van één samenstelling of onderdelen die binnen een laag worden vermeld. |
| `coefficients` | array | Opgegeven geordende lineaire coëfficiënten die exact overeenkomen met de benoemde X- en Y-variabelen. |
| `conclusion` | object | Conclusie uit een deelverzameling van de opgegeven knooppunten, met het bijbehorende label en de betrokken knooppunten in de volgorde van de lus. |
| `constraints` | array | Opgegeven benoemde lineaire ongelijkheden die een continu toelaatbaar gebied afbakenen. |
| `contours` | array | Opgegeven geïdentificeerde gesloten doelcontouren volgens een expliciet vastgelegd ruimtelijk model. |
| `cons` | array | Tegenargumenten. |
| `consLabel` | string | Kop boven de tegenargumenten. |
| `consumers` | array | Knooppunten die gegevens uit een centraal knooppunt lezen. |
| `contenderLabel` | string | Kop die benoemt wie om een vast aantal plaatsen strijdt, zoals Kandidaten of SKU’s. |
| `contenders` | array | Exacte opgegeven namen van deelnemers die strijden om een vast aantal plaatsen `capacity`, met de door het verzoek geplaatste deelnemers voorop. |
| `continuation` | array | Stappen nadat de controle bij een nieuwe poging is geslaagd. |
| `condition` | string | Opgegeven fenotype waarvan de waargenomen status per persoon wordt gecodeerd. |
| `consultandId` | string | Exacte verwijzing naar de opgegeven persoon die advies vraagt. |
| `count` | integer | Aantal opgegeven waarnemingen of leden in een interval, cohort, categoriecombinatie of volledig traject, eenheden in een volledige samenstelling van honderd eenheden, expliciet opgegeven tokens op een plaats in een petrinet, gedeelde elektronenparen in een vastgelegde Lewisbinding of opeenvolgende symbolen die een vastgelegde bewerking verbruikt of uitvoert. |
| `countLabel` | string | Kop boven opgegeven aantallen, zoals het oorspronkelijke aantal leden naast cohortrijen. |
| `counts` | array | Opgegeven aantallen waarnemingen in opeenvolgende, even brede intervallen van een verdeling. |
| `cutoff` | integer | Uiterste verstreken tijd die nog meetelt voor een vastgelegd vertrek. |
| `days` | number | Aantal verstreken dagen in de huidige toestand. |
| `deadline` | integer | Opgegeven maximale tijd die volgens het vastgelegde model mag verstrijken voordat alle vereiste taken zijn voltooid. |
| `deals` | array | Afgesloten verkopen in chronologische volgorde die aan dezelfde provisieperiode zijn toegerekend. |
| `defectPercentages` | array | Opgegeven percentages defecte exemplaren in de populatie op de schaal van 0–100 voor een vaste steekproefregel. |
| `deliverySite` | object | Opgegeven coördinaten en label van de eindbestemming van de zending. |
| `demand` | integer | Verwacht aantal eenheden aan tijdelijke vraag in een capaciteitsperiode. |
| `peakDemand` | number | Opgegeven verwachte piekbelasting die een middel moet kunnen dragen, in dezelfde eenheid als de `capacity` ervan. |
| `demandLabel` | string | Kop die benoemt wat de opgegeven piekvragen meten, zoals Verwachte piekvraag. |
| `devices` | array | Geïnstalleerde apparatuur met posities in het rek en elektrische belasting. |
| `dimensionUnit` | string | Opgegeven gemeenschappelijke lengte-eenheid voor de buitenafmetingen van verpakkingen. |
| `directDistance` | number | Opgegeven afstand van één vertrekpunt tot de ontvangstlocatie via de rechtstreekse route. |
| `dispatches` | array | Opgegeven vertrekken met naam en uiterste tijdstippen op dezelfde tijdschaal. |
| `displayDistance` | integer | Opgegeven horizontale positie van het scherm op een gedeelde doorsnedeas. |
| `displayPlane` | object | Opgegeven locaties en verticale grenzen van een scherm in een zichtlijndoorsnede. |
| `distance` | integer | Opgegeven aantal bytes terug vanaf de huidige uitvoerpositie in een vastgelegd decodeermodel met letterlijke waarden en kopieeropdrachten. |
| `densityModel` | string | Expliciet opgegeven wiskundig afvlakkingsmodel, te onderscheiden van waargenomen waarden en een afgeleide populatieverdeling. |
| `correlations` | array | Opgegeven kwalitatieve correlaties tussen exact bepaalde paren technische kenmerken. |
| `coverage` | string | Expliciete vermelding van de volledigheid van de opgegeven waarnemingen en, indien relevant, de begintoestand. |
| `crossings` | array | Opgegeven lokale bewerkingen waarbij strengen boven of onder elkaar kruisen, in bronvolgorde. |
| `crossoverLabel` | string | Bijschrift voor de eerste periode waarin de afgeleide groei de totale inleg bereikt, zoals Groei haalt inleg in. |
| `criteria` | array | Aspecten waarop kandidaten of opties worden beoordeeld. |
| `critical` | number | Opgegeven niveau waarop een groeiende voorraad instabiel wordt, op dezelfde schaal als de opgeslagen hoeveelheid. |
| `currentLabel` | string | Naam van de opgegeven huidige of beoordeelde waarden, zoals de markering voor het huidige niveau in een legenda voor volwassenheidsniveaus. |
| `currentLevel` | string | Exacte naam van het opgegeven niveau waarop een item momenteel is ingeschaald. |
| `currentStage` | string | Exacte titel van de opgegeven fase die een traject heeft bereikt. |
| `currentMarker` | object | Het exacte huidige niveau en het bijschrift dat dit aangeeft. |
| `cta` | string | Actietekst bij een tariefniveau. |
| `cycles` | array | Opeenvolgende verbetercycli in chronologische volgorde, elk met de periode, het bereikte niveau en de norm die dat niveau borgde. |
| `customerNeeds` | array | Opgegeven klantbehoeften met expliciete wegingsfactoren voor hun relatieve belang. |
| `cut` | object | Opgegeven veelhoek die door alle lagen heen wordt uitgesneden, in het coördinatenstelsel van het volledig gevouwen vel. |
| `dataType` | string | Type van een gegevensveld, zoals geschreven (uuid, text, timestamp). |
| `date` | string | Wanneer iets gebeurt, zoals geschreven. |
| `dateLabel` | string | Kop boven de datumkolom. |
| `delta` | number | Verandering van een kengetal. |
| `deltaUnit` | string | Eenheid van de verandering van een kengetal. |
| `department` | string | Afdeling waartoe een lid behoort. |
| `deathYear` | integer | Opgegeven sterfjaar van een persoon volgens de gregoriaanse kalender. |
| `delay` | string | Opgegeven duur van de vertraging van een item, zoals geschreven, bijvoorbeeld 2 wk. |
| `deceased` | boolean | Expliciet opgegeven status die aangeeft of iemand is overleden. |
| `departure` | number | Opgegeven vertrektijdstip van een gekoppeld record op een gemeenschappelijke tijdas. |
| `departments` | array | Afdelingen die onder een leidinggevende vallen. |
| `denominators` | array | Opgegeven totaalaantallen die één op één overeenkomen met de geïndexeerde tellers of categorieën. |
| `denominator` | integer | Opgegeven totaalaantal eenheden waarop een exact aandeel is gebaseerd. Een expliciete null betekent dat het totaal onbekend is. |
| `description` | string | Secundaire tekst onder een titel, naam of label. |
| `depth` | integer or number | Opgegeven horizontale afmeting langs de tweede as van het grondvlak van een ruimte of meubelstuk. |
| `destination` | object | Opgegeven positie waarnaar een item wordt verplaatst, uitgedrukt in `x` en `y` op dezelfde assen als de huidige positie. |
| `detailLabel` | string | Kop boven wat elke vertakking van het gemeenschappelijke onderwerp aanpast. |
| `detractorsLabel` | string | Vertaalde naam van de criticasters bij de Net Promoter Score, die een score van 0 tot en met 6 geven. |
| `dimensions` | array | Benoemde categorische factoren met de bijbehorende opgegeven alternatieven. |
| `direction` | string | Richting van een verandering of stroom, bijvoorbeeld of een kengetal is gestegen, gedaald of gelijk gebleven, of dat een deelstroom de hoofdstroom naar boven of beneden verlaat. |
| `downLabel` | string | Naam van de opgegeven klasse van deelstromen die de hoofdstroom naar beneden verlaten. |
| `distanceFromStart` | number | Opgegeven afstand van een halte tot de eerste halte langs de lijn, in `distanceUnit`. Voor de eerste halte is dit 0. |
| `distanceUnit` | string | Opgegeven gemeenschappelijke eenheid voor de routeafstanden. |
| `distribution` | number | Bedrag dat in de loop van de periode in geld is terugbetaald aan fondsbeleggers. |
| `doLabel` | string | Kop boven wat je moet doen. |
| `dontLabel` | string | Kop boven wat je moet vermijden. |
| `dropLabel` | string | Kop voor het afgeleide, afgeronde aandeel dat elke fase verliest ten opzichte van de vorige, zoals Verlies t.o.v. vorige fase, afgerond. |
| `donts` | array | Wat je moet vermijden. |
| `dos` | array | Wat je moet doen. |
| `doors` | array | Genummerde vakjes in aftelvolgorde, die elk opengaan zodra het bijbehorende werk af is. |
| `dropped` | array | Opgegeven omvang van de afgevallen of gemiste items van een groep, met één markering per item. |
| `drawerDepth` | integer | Opgegeven lengte van een lade langs de schuifas. |
| `drawerHeight` | integer | Opgegeven verticale hoogte van een lade. |
| `drawers` | array | Laden van een kast van boven naar beneden, één per categorie, elk met een opgegeven geheel aantal. |
| `drawerTravel` | integer | Gevraagde verschuiving van de lade, gemeten vanaf de volledig ingeschoven positie. |
| `drawerWidth` | integer | Opgegeven breedte van de lade loodrecht op de schuifas. |
| `drivingForces` | array | Expliciet opgegeven kwalitatieve factoren die een voorgestelde verandering ondersteunen. |
| `drivers` | array | Krachten die een vliegwiel laten draaien. |
| `driverId` | string | Exact opgegeven identificatie van het aandrijvende onderdeel in een vastgelegde mechanische overbrenging. |
| `driverLength` | integer | Opgegeven lengte van de bovenste sluitstift in de vastgelegde lengte-eenheid. |
| `duration` | integer or number | Opgegeven verstreken tijd van een activiteit in één gemeenschappelijke eenheid. |
| `durations` | array | Opgegeven verstreken tijden in dezelfde volgorde als de activiteiten waarvan ze de duur meten. |
| `demandRate` | integer or number | Opgegeven verbruik van een gemodelleerde voorraad per vermelde tijdseenheid. |
| `deposit` | number | Opgegeven vast bedrag dat aan het begin van elke periode wordt toegevoegd aan een saldo met samengestelde rente. |
| `depositLabel` | string | Kop voor het geld dat wordt gestort op een saldo met samengestelde rente, zoals Je inleg. |
| `depletionLabel` | string | Kop voor het afgeleide moment waarop de capaciteit bij het huidige verbruikstempo is uitgeput, zoals Uren op. |
| `durationLabel` | string | Kop die aangeeft wat de weergegeven tijdsduren voorstellen, zoals Gemiddeld aantal dagen per fase. |
| `durationUnit` | string | Exacte gemeenschappelijke eenheid waarin de verstreken tijden zijn opgegeven. |
| `earliest` | integer | Opgegeven kortste tijd tot voltooiing in een driepuntsschatting. |
| `earliestDate` | string | Opgegeven vroegste leverdatum binnen een expliciet vastgelegde prognoseperiode. |
| `elapsed` | integer | Opgegeven tijd die al is verstreken sinds het begin van een reeks opeenvolgende tijdsduren, in hun gemeenschappelijke eenheid. |
| `earnedValue` | number | Cumulatieve begrote waarde van het werk dat tot en met de rapportagedatum is uitgevoerd. |
| `edgeLabel` | string | Betekenis van een getekende verbinding tussen knooppunten, weergegeven in de legenda, zoals Geïntegreerd of Gedeelde accounts. |
| `edges` | array | Verbindingen tussen knooppunten. |
| `effect` | object | Probleem of uitkomst die een oorzaak-gevolganalyse verklaart. |
| `effectiveDate` | string | Opgegeven datum waarop een vastgelegde gebeurtenis of wijziging van kracht werd. |
| `effectLabel` | string | Korte naam van de waargenomen uitkomst in een oorzaak-gevolgdiagram met aantallen. |
| `elements` | array | Elementen van een verzameling of doorsnede. |
| `end` | integer or number or string | Einde van een bereik, als datum zoals geschreven, numerieke grenswaarde of gehele positie-index. |
| `exposure` | number | Opgegeven druk of vraag ten opzichte van de marge van een veiligheidsbuffer of de grenzen van een risico, in dezelfde eenheid. |
| `exposureLabel` | string | Kop die aangeeft wat de blootstellingen meten, zoals EBITDA-daling bij een ongunstig scenario. |
| `risks` | array | Opgegeven risico’s, elk met grenswaarden voor risicobereidheid, risicotolerantie en risicodraagkracht en de huidige blootstelling, allemaal in dezelfde maateenheid. |
| `appetite` | number | Opgegeven bovengrens van het risico dat een organisatie actief aanvaardt, in de maateenheid van de blootstelling. |
| `tolerance` | number | Opgegeven bovengrens van de aanvaardbare afwijking boven de risicobereidheid voor een risico, in de maateenheid van de blootstelling. |
| `endLabel` | string | Naam van het eindpunt van de routes, de tegenhanger van `startLabel`. |
| `endMinute` | integer | Minuut waarop een terugkerende werkperiode eindigt, gerekend vanaf middernacht in lokale tijd. |
| `endPercent` | number | Eindwaarde van een opgegeven grens in procentpunten, waarbij 1 staat voor 1%. |
| `energyReference` | string | Opgegeven gemeenschappelijke referentie voor energiecoördinaten. |
| `entries` | array | Records van een lijst, tijdlijn, ranglijst of benoemde ordinale schaal. |
| `entrances` | array | Opgegeven parallelle doorgangen voor personen, elk met de huidige wachtrij, het aantal doorgelaten personen tijdens een telperiode en de vermelding of de doorgang gesloten is. |
| `entities` | array | Entiteiten van een gegevensmodel, elk weergegeven als een kader met een lijst van de bijbehorende velden. |
| `endpoints` | array | Opgegeven ruimtelijke begin- en eindpunten van een verbinding of route. |
| `entity` | string | `id` van de entiteit waartoe een veld behoort. |
| `equipment` | array | Opgegeven grondvlakken van geïdentificeerde apparaten en vereiste onderhoudszones op een vastgelegde verdieping. |
| `eventCount` | integer | Aantal waargenomen gebeurtenissen op een bepaald moment in de follow-up onder deelnemers die nog risico lopen. |
| `eventDate` | string | Opgegeven exacte kalenderdatum waarop de genoemde wijziging ingaat. |
| `eventLabel` | string | Kort label van een opgegeven gebeurtenis of wijziging, weergegeven op de bijbehorende grens. |
| `events` | array | Punten of expliciet begrensde intervallen op een tijdlijn. |
| `evidence` | string | Opgegeven waarneming of stelling uit een bron die een argument ondersteunt, waaronder een waargenomen stelling waarvan de voorwaardelijke aannemelijkheidsverhouding wordt gemodelleerd. |
| `evidenceRecords` | array | Opgegeven records waarvan het bewijs exact tot één direct bovenliggend record te herleiden is. |
| `excessLabel` | string | Kop voor de afgeleide hoeveelheid waarmee de geplande verplichtingen de capaciteit overschrijden. |
| `expectedReturn` | number | Verwacht rendement van een activum in procenten over de vastgelegde tijdshorizon. |
| `expensive` | number | Aandeel van de respondenten dat een bepaalde prijs duur vindt, inclusief degenen die de prijs te duur vinden. |
| `experiments` | array | Opgegeven testvoorstellen die aan exact bepaalde oplossingsvoorstellen zijn gekoppeld. |
| `expiryYear` | integer | Kalenderjaar waarin een huurovereenkomst afloopt. |
| `externals` | array | Systemen buiten het onderzochte systeem die het gebruikt of die het aanroepen. |
| `entrants` | array | Opgegeven geïdentificeerde deelnemers aan een toernooischema dat als volledig is aangemerkt. |
| `electronPairs` | array | Opgegeven geïdentificeerde vrije elektronenparen die aan exact bepaalde atomen zijn gekoppeld. |
| `exclusion` | object | Opgegeven gereserveerd gebied dat in een vastgelegd tekststroommodel niet beschikbaar is voor inline tekst. |
| `eyeDistance` | integer | Opgegeven horizontale positie van een oog op een gedeelde doorsnedeas. |
| `eyeHeight` | integer | Opgegeven ooghoogte in een zichtlijndoorsnede. |
| `facings` | integer | Aantal zichtbare verpakkingen naast elkaar in een rij van hetzelfde product. |
| `factor` | number | Opgegeven factor waarmee een gemeten grootheid per volledig interval wordt vermenigvuldigd. |
| `factors` | array | Geïdentificeerde interne en externe factoren waarnaar voorgestelde strategieën verwijzen. |
| `faces` | array | Opgegeven geïdentificeerde panelen die de zijvlakken van een veelvlak vormen, op exacte celposities in het vlak. |
| `failedSupplierId` | string | Exacte verwijzing naar de leverancier die uit het toewijzingsmodel is verwijderd. |
| `failure` | string | Wat er misging in de enige procesfase die als defect is gemarkeerd. |
| `firstAcceptedCount` | integer | Aantal leden van het oorspronkelijke cohort dat bij de eerste beoordeling is goedgekeurd. |
| `firstCompletion` | integer | Opgegeven verstreken tijd tot de eerste voltooiing van een terugkerende handeling. |
| `firstDue` | integer | Eerste opgegeven uiterste tijdstip, gemeten vanaf het begin van een periode voor terugkerend werk. |
| `firstOnly` | integer | Populatie die in een momentopname van de dekking uitsluitend tot de eerste verzameling behoort. |
| `floats` | array | Opgegeven bedragen die een onderwerp overeind houden tegenover de bijbehorende `commitments`, allemaal op dezelfde grondslag. |
| `floor` | string | Exacte verdieping waarop de vastgelegde huurovereenkomst betrekking heeft. |
| `floors` | array | Verdiepingen van een pand van beneden naar boven, met hun verhuurbare oppervlakten. |
| `focusLabel` | string | Exact label van de ene opgegeven waarneming die moet worden benadrukt. |
| `foreignAmount` | integer | Opgegeven nominaal bedrag in vreemde valuta dat binnen een vastgelegde vergelijking moet worden afgewikkeld. |
| `foreignUnit` | string | Exacte naam van één eenheid van een vreemde valuta in een vermeld afwikkelingsmodel. |
| `forwardRate` | number | Opgegeven bedrag in binnenlandse valuta per eenheid buitenlandse valuta voor een vastgelegde afwikkeling tegen een vaste wisselkoers. |
| `fragments` | array | Opgegeven intervallen van dochterstrengen met een identificatiecode op de vastgelegde schematische posities van de replicatievork. |
| `fragile` | string | Exacte naam van het ene opgegeven onderdeel waarvan het diagram de gevolgen van uitval in beeld brengt. |
| `fragileLabel` | string | Legendatekst voor het opgegeven kwetsbare onderdeel, zoals Enig kritiek uitvalpunt. |
| `formalCharge` | integer | Opgegeven atoomlading volgens een vastgelegde conventie voor de verdeling van elektronen in een Lewisstructuur. |
| `frame` | string | Opgegeven conventie voor het waarnemingsstelsel die aangeeft bij welke gebeurtenis de posities worden waargenomen. |
| `frames` | array | Ramen die in de volgorde van het verzoek uit een bijenkast zijn getild, één per team of middel, elk met een opgegeven belasting als percentage van de eigen capaciteit. |
| `frictions` | array | Opgegeven knelpunten in een traject, in fasevolgorde en maximaal één per fase, met per knelpunt de fase, de oorzaak en het percentage van de binnenkomende deelnemers dat daar afhaakt. |
| `finger` | integer | Opgegeven nummer van de vinger van de speelhand bij een contactpunt op een instrument. |
| `folds` | array | Opgegeven vouwen in een vel, in volgorde volgens de vastgelegde vouwconventie. |
| `forecastDates` | array | Vastgelegde verwachte mijlpaaldatums die in exact dezelfde volgorde één op één overeenkomen met de rapportagedatums. |
| `gates` | array | Beslismomenten tussen opeenvolgende fasen, elk met de beslissing en het criterium om door te gaan. |
| `gears` | array | Opgegeven tandwielen met een identificatiecode en hun werkelijke aantal tanden. |
| `grade` | string | Exacte salarisschaal bij een salariswaarneming voor een huidige functiehouder. |
| `grades` | array | Salarisschalen in volgorde, met bijbehorende salarisbereiken. |
| `grants` | array | Aandelentoekenningen met per toekenning het aantal aandelen en het schema voor de onvoorwaardelijke verwerving ervan. |
| `groupRate` | number | Nettobijdrage per kamer die aan een voorgestelde groep is toegewezen. |
| `handleSeconds` | number | Gemiddelde tijd in seconden dat een aangeboden contact één medewerker bezighoudt. |
| `hedgedAmount` | integer | Opgegeven aantal hele eenheden van een nominaal bedrag in buitenlandse valuta dat door een contract met een vaste wisselkoers is gedekt. |
| `highPrice` | number | Opgegeven hoogste koers van de handelssessie in de gemeenschappelijke prijseenheid. |
| `holders` | array | Opgegeven bestaande houders van hele eenheden van één categorie eigendomsrechten. |
| `holdingPercent` | number | Jaarlijkse voorraadkosten als percentage van de waarde per eenheid. |
| `holes` | array | Opgegeven items die elk als één golfhole worden getekend, met het geplande aantal als par en het werkelijke aantal als slagen. |
| `holeRadius` | number | Opgegeven straal van elk rond gat in een montagepatroon. |
| `horizonLength` | integer | Opgegeven duur van een modelvenster vanaf tijdstip nul. |
| `horizontalRun` | integer | Opgegeven horizontale afstand over één deel van een hellingbaan. |
| `hubDistance` | number | Opgegeven afstand van het vertrekpunt van een zending tot het overslagknooppunt. |
| `hypothesis` | string | Opgegeven stelling die in een binair kansmodel tegenover haar exacte complement staat. |
| `hypotheses` | array | Opgegeven gelijkwaardige stellingen om te onderzoeken, zonder te stellen dat het vaststaande oorzaken zijn. |
| `fail` | string | Label van het pad dat wordt gevolgd als een controle mislukt. |
| `feature` | string | De eigenschap die een tabelrij beschrijft. |
| `features` | array | Eigenschappen van een product, abonnement of kaartindeling. |
| `feeling` | string | Hoe de persoon zich in een fase van het traject voelt. |
| `feelingLabel` | string | Woorden die dat gevoel beschrijven. |
| `fields` | array | Velden van een gegevensmodel met de naam van hun entiteit, of velden van een protocolframe in volgorde met opgegeven lengtes. |
| `flagged` | boolean | Of een item de opgegeven vlagmarkering van het ontwerp heeft, zoals toegelicht in `flagLabel`. |
| `flagLabel` | string | Betekenis van de vlagmarkering op gemarkeerde items, weergegeven in de legenda. |
| `footer` | array | Slotrij van een tabel met één opgegeven waarde per kolom, zoals totalen. |
| `fixedCost` | integer | Opgegeven niet-negatieve vaste kosten in hele monetaire subeenheden voor een vastgelegd kostenmodel. |
| `focus` | string | Exact label van het ene onderdeel dat een grafiek uitlicht, zoals het aandeel in het midden van elk ringdiagram of het item waarvan een relatiematrix de rij markeert. |
| `footnote` | string | Bron of opmerking onder een item. |
| `foundCount` | integer | Opgegeven geheel aantal relevante items dat in een doorzochte verzameling is gevonden. |
| `foundLabel` | string | Aanduiding van de gevonden relevante items in een doorzochte verzameling, zoals Door de regels gemarkeerd. |
| `foundation` | object | De basis onder de pijlers. |
| `from` | string | Exacte identificatiecode van het bronrecord voor een relatie of vastgelegde bewerking. |
| `fullSupportEnd` | string | Einddatum van de volledige ondersteuning. Deze dag telt niet mee en is de eerste dag van de onderhoudsondersteuning. |
| `extendedSupportEnd` | string | Einddatum van de optionele betaalde verlengde ondersteuning die volgt op `supportEnd` van een versie. Deze dag telt niet mee. |
| `fromCardinality` | string | Aantal instanties van de entiteit `from` dat aan een relatie deelneemt. |
| `frontLabel` | string | Naam van de voorste rij in een indeling met twee rijen, met de items waaraan nu actief wordt gewerkt, zoals Hoge prioriteit. |
| `frontstage` | string | Dienstverleningsactiviteit die in een fase van het traject zichtbaar is voor de klant. |
| `growthLabel` | string | Kop die aangeeft hoeveel het saldo door het rente-op-rente-effect boven de inleg is gegroeid, zoals Beleggingsgroei. |
| `group` | string | De groep waartoe een item behoort. |
| `goods` | array | Opgegeven middelen met een identificatiecode, de volledige beschikbare hoeveelheden en de bijbehorende eenheden. |
| `goal` | string | Het overkoepelende doel waaraan een reeks doelstellingen bijdraagt. |
| `goals` | array | Opgegeven doelen waarvoor bedragen worden gereserveerd, elk met het bereikte bedrag en het streefbedrag in één gemeenschappelijke eenheid. |
| `gender` | string | Expliciet opgegeven gendercategorie. |
| `gapLabel` | string | Naam van de afstand tussen de huidige en de gewenste toestand, weergegeven naast de haak die deze afstand overspant. |
| `gaps` | array | Opgegeven gaten in de dekking van een vangnet, elk met het risico dat ongedekt blijft en het aantal eenheden dat erdoorheen is gekomen. |
| `groups` | array | Groepen die items bevatten. |
| `handoffs` | array | Overdrachten tussen opeenvolgende fasen, in volgorde en één minder dan het aantal fasen, elk met de naam van de overdracht en het opgegeven aantal dat daarbij verloren ging. |
| `headline` | object | Het belangrijkste kerncijfer. |
| `hardLabel` | string | Kop die de harde elementen benoemt van een raamwerk dat zijn elementen in een harde en een zachte groep verdeelt. |
| `heat` | string | Intensiteit van een rastercel. |
| `height` | integer or number | Opgegeven verticale afmeting van een ruimtelijke vorm in de vastgelegde coördinateneenheid. |
| `heightLabel` | string | Kop die de tweede grootheid benoemt die de hoogte van het ruimtelijke lichaam van een onderdeel naast de `value` weergeeft, zoals Groei of Risicoscore. |
| `heightUnit` | string | Gemeenschappelijke eenheid van alle waarden van `heightValue`. |
| `heightValue` | number | Tweede grootheid van een onderdeel, vanaf nul op schaal weergegeven als de hoogte van het ruimtelijke lichaam, naast de `value` die de hoek of oppervlakte weergeeft. |
| `hydrogens` | integer | Expliciet aantal gebonden waterstofatomen, weergegeven in de vastgelegde verkorte chemische notatie. |
| `forecastLabel` | string | Kop boven het prognosegedeelte van een grafiek die een reeks historische werkelijke waarden voortzet. |
| `forecast` | object | Prognoseaanduiding met twee bij elkaar horende gegevens, de exacte eerste periode als `start` en het weergegeven `label` ervan. |
| `foreground` | object | Opgegeven vlak met een identificatiecode dat de bovenste illustratie volgens de vastgelegde tekenconventie inneemt. |
| `foregroundTint` | integer or number | Opgegeven voorgrondcomponent van één vastgelegde drukkleurstof. |
| `hero` | object | De uitgelichte hoofdkaart. |
| `high` | string | Label aan het uiteinde van een as met de hoogste waarden. |
| `highInput` | string | Opgegeven hoge instelling van een invoervariabele die in een gevoeligheidsanalyse wordt getest, zoals +10%. |
| `highValue` | number | Opgegeven uitkomst bij de hoge instelling van een invoervariabele. |
| `highlight` | object | Welk item wordt uitgelicht en welke badge het draagt. |
| `hops` | array | Punten die een verzoek in volgorde doorloopt. |
| `horizon` | string | De tijdshorizon van de roadmap waarin een item valt. |
| `horizons` | array | De vaste horizonten van een groeihorizonnenmodel, in volgorde. |
| `hourglasses` | array | Begrensde tegoeden die naast elkaar als zandlopers worden getekend, elk met het totaal en de verbruikte hoeveelheid. |
| `hub` | object | Het centrale punt waarmee al het overige verbonden is. |
| `hurdles` | array | Obstakels in de volgorde waarin ze op weg naar een doel worden tegengekomen, elk getekend als een horde met de hoogte van de bijbehorende score. |
| `housings` | array | Gevolgde items, elk getekend als een seinbehuizing met lampen die van onderaf tot aan de bijbehorende score branden. |
| `icon` | string | Pictogram-ID. |
| `id` | string | Identificatiecode waarnaar verbindingslijnen en bovenliggende elementen verwijzen. |
| `importance` | integer | Opgegeven dimensieloze wegingsfactor voor het relatieve belang van een klantbehoefte. |
| `inset` | number | Opgegeven uniforme afstand vanaf de snijrand naar binnen tot aan het veilige gebied. |
| `instrument` | string | Opgegeven naam van een muziekinstrument zonder vaste toonhoogte. |
| `inbound` | boolean | Of de verbinding van een contextknooppunt naar het systeem wijst. |
| `hiddenLabel` | string | Aanduiding van de relevante items die in een doorzochte verzameling niet zijn gevonden, zoals Nog onopgemerkt. |
| `inCount` | integer | Opgegeven geheel aantal dat in één periode aan een populatie is toegevoegd, zoals nieuwe medewerkers of geworven klanten. |
| `inLabel` | string | Naam van wat er elke periode aan een populatie wordt toegevoegd, zoals Nieuwe medewerkers, de tegenhanger van `outLabel`. |
| `inService` | string | Label van het opgegeven item dat een middel met beperkte capaciteit nu verwerkt, los van de items die ervoor in de wachtrij staan. |
| `initiatives` | array | Werkitems op een roadmap. |
| `input` | object | Benoemde reeks monsterwaarden die als bron voor een discrete transformatie is opgegeven. |
| `inputs` | array | Middelen, gegevens of verzoeken die een transformatie verbruikt, of benoemde booleaanse ingangen van een poort in volgorde. |
| `intensity` | integer or number | Opgegeven invallende fysische intensiteit volgens een vastgelegde eenheid en een vastgelegd voortplantingsmodel. |
| `intervalDays` | integer | Opgegeven geheel aantal dagen tussen opeenvolgende kopieën die een bewaarniveau behoudt. |
| `intervalLength` | integer | Gelijke verstreken tijdsduur voor elk waargenomen bedrijfsinterval. |
| `introduced` | array | Opgegeven werkzaamheden die bij een herziening van een plan of projectomvang zijn toegevoegd. |
| `introducedLabel` | string | Kop die de werkzaamheden benoemt die aan een herzien plan of een herziene projectomvang zijn toegevoegd. |
| `inputsLabel` | string | Kop boven de invoer van een transformatie. |
| `inflows` | array | Opgegeven hoeveelheden die van buiten een lus de toestanden ervan binnenstromen, telkens met de toestand, de herkomst en de hoeveelheid. |
| `inflow` | number | Opgegeven hoeveelheid die in één periode binnenkomt, afgezet tegen de `capacity` van die periode. |
| `inflowLabel` | string | Kop die benoemt wat er elke periode binnenkomt in verhouding tot de capaciteit. |
| `inlet` | object | De opgegeven hoeveelheid die een lineaire stroom binnenkomt voordat een lus een deel ervan terugvoert, met het bijbehorende label en de beschrijving. |
| `issuedCount` | integer | Totaal aantal eenheden dat volgens de opgegeven uitgiftevolgorde uit de beschikbare ontvangstpartijen is genomen. |
| `issuedShares` | integer | Opgegeven aantal hele eigendomseenheden dat bij de vastgelegde uitgifte is toegevoegd. |
| `issues` | array | Opgegeven verborgen problemen, elk met de omvang in één gemeenschappelijke eenheid en het aantal hele maanden dat het probleem verborgen is gebleven. |
| `jobs` | array | Binnenkomende taken in volgorde van aankomst, met verwerkingstijden voor één processor. |
| `inviteCount` | integer | Opgegeven geheel aantal uitnodigingen dat naar één generatie van een uitnodigings- of doorverwijzingslus is verstuurd en waarvan het in `value` vermelde aantal is geaccepteerd. |
| `inventoryDays` | number | Gemiddeld aantal dagen dat goederen op voorraad blijven. |
| `investment` | number | Positieve initiële kapitaaluitgave die bij aanvang van het project wordt afgeschreven. |
| `itemLabel` | string | Kop boven de itemkolom. |
| `items` | array | Records die aan tijdshorizonten van de roadmap zijn toegewezen. |
| `journalEntries` | array | Opgegeven journaalposten met een identificatiecode waarvan alle debet- en creditboekingen binnen het vastgelegde model in evenwicht zijn. |
| `entryId` | string | Exacte verwijzing naar de opgegeven journaalpost die een boeking bevat. |
| `itinerary` | array | Opgegeven reisetappes in volgorde langs exact benoemde routes tussen stationsverwijzingen. |
| `kernel` | object | Benoemde reeks bemonsterde responswaarden waarop een convolutie met een opgegeven invoerreeks wordt uitgevoerd. |
| `kerf` | number | Opgegeven volledige breedte van de strook verwijderd materiaal, gecentreerd op het snijpad en uitgedrukt in de vastgelegde ruimtelijke eenheid. |
| `kind` | string | Een variant uit een vaste verzameling. |
| `kindCounts` | array | Opgegeven gehele aantallen enquêteantwoorden die één item in elk van de vaste categorieën van een raamwerk indelen, in categorievolgorde. |
| `kinks` | array | Opgegeven blokkades in één stroom, in de volgorde waarin de stroom ze tegenkomt. Elke blokkade houdt een percentage tegen van de stroom die haar bereikt. |
| `kinds` | array | Opgegeven vertaalde namen en beschrijvingen van de vaste soorten binnen een raamwerk, in de volgorde van de soorten. |
| `keys` | array | Opgegeven volledige steunprofielen van de sleutels, in de oorspronkelijke kamervolgorde. |
| `keyLifts` | array | Opgegeven steunhoogten van de sleutel in de oorspronkelijke volgorde van de stiftkamers. |
| `keyResults` | array | Gemeten kernresultaten van OKR-doelstellingen, elk met de bijbehorende doelstelling in `group` en de beginwaarde, huidige waarde en streefwaarde. |
| `label` | string | Korte tekst op een markering die geen kaart is. |
| `latestDate` | string | Opgegeven uiterste leverdatum binnen een expliciet vastgelegde prognoseperiode. |
| `ledgerEntries` | array | Opgegeven ontvangstboekingen in het grootboek, met expliciet bekende afstemmingsgroepen indien aanwezig. |
| `leftLabel` | string | Naam van de eerste of linkerkant van een paarsgewijze vergelijking. |
| `leftSampleCount` | integer | Gemeten aantal steekproefeenheden aan de linkerkant van één gepaard segment. |
| `leftSuccessCount` | integer | Aantal gemeten successen aan de linkerkant van één gepaard segment. |
| `limit` | number | Opgegeven maximale dekking per gebeurtenis na aftrek van het eigen behoud. |
| `latest` | integer | Opgegeven langste tijd tot voltooiing in een driepuntsschatting. |
| `layout` | string | Exacte opgegeven meubel- of voorraadconfiguratie waartoe een plaatsing behoort. |
| `lane` | string | Baan waarin een item staat. |
| `laneLabel` | string | Kop boven de kolom met banen. |
| `lanes` | array | Rijen van een zwembaanindeling. |
| `landingDepth` | integer or number | Opgegeven diepte van een bovenbordes in de horizontale richting van de trapvlucht. |
| `later` | string | Opmerking onder de latere tijdshorizon. |
| `layer` | string | Laag waarin een item zich bevindt. |
| `layers` | array | Gestapelde niveaus van een systeem. |
| `leader` | object | Persoon aan het hoofd van een organisatie. |
| `leadTime` | integer or number | Opgegeven tijd tussen bestelling en ontvangst in een gespecificeerd voorraadmodel. |
| `leanPercentage` | number | Opgegeven zijdelingse afwijking met teken van het midden van een gestapeld item ten opzichte van het midden van het onderliggende item, als percentage van de halve breedte van dat onderliggende item. Negatieve waarden geven een afwijking naar links aan. |
| `leases` | array | Alle verhuurde eenheden in het huuroverzicht van een pand. |
| `left` | object or integer or number | Linkerkant of opgegeven inspringing vanaf de linkergrens in de gespecificeerde coördinaateenheid. |
| `leftSupport` | integer | Horizontale positie van het linkersteunpunt ten opzichte van de oorsprong van het platform. |
| `legs` | array | Aaneensluitende transportbewegingen tussen opeenvolgende overdrachtspunten. |
| `length` | integer or number | Opgegeven fysieke lengte van een gemodelleerde overspanning. |
| `lift` | integer | Opgegeven opwaartse verplaatsing van een gemodelleerde last in de gespecificeerde lengte-eenheid. |
| `level` | string | Exacte naam van de opgegeven ordinale beoordeling van een rastercel. |
| `levelLabel` | string | Kop boven de legenda van een ordinale schaal die aangeeft wat de niveaus beoordelen, bijvoorbeeld Volwassenheid. |
| `levelNames` | array | Namen van de niveaus van een ordinale schaal. |
| `letters` | array | Termen van een acroniem in de volgorde waarin je het spelt, elk weergegeven met de beginletter. |
| `levels` | array | Geordende niveaus van een piramide of volwassenheidsschaal, of expliciet opgegeven scalaire drempelwaarden voor contourlijnen. |
| `likelihoodRatio` | number | Opgegeven verhouding tussen de voorwaardelijke kans op het bewijs als een bewering waar is en diezelfde kans als het complement van de bewering waar is. |
| `ligands` | array | Opgegeven onderling verschillende substituenten aan één gespecificeerd tetraëdrisch stereogeen centrum. |
| `latitude` | number or integer | Opgegeven geografische breedte in de gespecificeerde hoekeenheid en volgens het gespecificeerde projectiemodel. |
| `lineItems` | array | Aan elkaar gekoppelde geoffreerde en gefactureerde hoeveelheden en eenheidsprijzen voor geïdentificeerde factuurregels. |
| `loadAmount` | number | Grootte van een opgegeven kracht of gewicht in de gespecificeerde belastingseenheid. |
| `loadPercent` | number | Opgegeven belasting als percentage van de eigen capaciteit van een item. Bij 100 is de capaciteit precies bereikt en boven 100 is het item overbelast. |
| `loadLabel` | string | Kop op de as van de opgegeven `loadPercent`-waarden die aangeeft wat ze meten, bijvoorbeeld Bezettingsgraad van het team. |
| `losses` | array | Opgegeven benoemde hoeveelheden die elk het niveau van de vermelde fase verlagen, weergegeven in de opgegeven volgorde. |
| `lossPercent` | integer | Opgegeven geheel percentage van de bij een blokkade aankomende stroom dat de blokkade tegenhoudt, waarbij 20 staat voor 20%. |
| `loadIntervals` | array | Opgegeven tijdvakken met constant vermogensverbruik, gekoppeld aan de exacte identificatoren van de bijbehorende schema’s. |
| `loadPosition` | integer | Horizontale positie van een uitgeoefende kracht ten opzichte van de oorsprong van het platform. |
| `locations` | array | Dienstverleningslocaties met coördinaten en waargenomen lokale vraag. |
| `lots` | array | Gedateerde en gelabelde ontvangsten van onderling uitwisselbare eenheden, in de volgorde waarin ze kunnen worden uitgegeven. |
| `longitude` | number or integer | Opgegeven geografische lengte in de gespecificeerde hoekeenheid en volgens het gespecificeerde projectiemodel. |
| `locations` | array | Benoemde opeenvolgende werklocaties, gerangschikt naar hun positie in een gespecificeerd verloop. |
| `loop` | string | Lus waartoe een fase behoort. |
| `loopCount` | integer | Opgegeven aantal keren dat een route hetzelfde traject opnieuw doorloopt (herstelrondes, herindieningen, herhaalcontacten). |
| `loops` | array | Lussen van een cyclus met twee lussen, inclusief de exacte gesloten reeksen gerichte verbindingen van een causaal model met tekens. |
| `loadUnit` | string | Eenheid van een opgegeven fysieke belasting, verdeeld of geconcentreerd zoals gespecificeerd, die verschilt van de lengte-eenheid van de overspanning. |
| `localTime` | integer | Opgegeven lokale klokcoördinaat die wordt getoetst aan gespecificeerde fasen met exacte tijdstippen en tijdsverschillen, allemaal in dezelfde tijdseenheid. |
| `load` | integer | Opgegeven tegenwerkende kracht in een gespecificeerd hijsmodel. |
| `loads` | array | Opgegeven complexe elektrische belastingen met behoud van de exacte weerstands- en reactantiewaarden. |
| `low` | string | Label aan het lage uiteinde van een as. |
| `lowInput` | string | Opgegeven lage instelling van een invoervariabele die in een gevoeligheidsanalyse wordt getest, bijvoorbeeld -10%. |
| `lowPrice` | number | Opgegeven laagste koers van de handelssessie in de gemeenschappelijke prijseenheid. |
| `lowValue` | number | Opgegeven uitkomst bij de lage instelling van een invoervariabele. |
| `machineSeconds` | number | Tijd in seconden dat de apparatuur na handmatig laden zonder toezicht werkt. |
| `manualSeconds` | number | Tijd in seconden die een bediener aan een werkstation besteedt. |
| `marks` | array | Gecodeerde markeringen in een raster, elk geplaatst op basis van `row` en `column`. |
| `markValue` | integer | Opgegeven geheel aantal leden dat elke identieke markering in een eenhedendiagram vertegenwoordigt. |
| `marginLabel` | string | Vertaalde naam van de marge van een waardeketen, opgegeven samen met de andere vertaalde groepsnamen. |
| `marginPercent` | number | Opgegeven marge als percentage van hetzelfde geheel als de aandelen van de activiteiten, waarbij 1 staat voor 1%. |
| `margin` | number | Opgegeven resterende ruimte in een veiligheidsbuffer, in dezelfde eenheid als de blootstelling. |
| `massUnit` | string | Opgegeven gemeenschappelijke eenheid voor de werkelijke massa, de volumetrische massa en de gefactureerde massa. |
| `majorityLabel` | string | Naam van het berekende minimale aantal grootste houders dat samen meer dan de helft van het geheel bezit, bijvoorbeeld Busfactor. |
| `maturities` | array | Looptijden van een rentecurve van kort naar lang, elk met een label en de looptijd in jaren als `x`. |
| `maturity` | number | Hoofdsom van de verplichtingen uit een vaste portefeuille die binnen de opgegeven periode vervallen. |
| `maximum` | integer or number | Opgegeven bovengrens van de weergegeven grootheid. |
| `maxLeadTime` | integer | Maximale geaccepteerde levertijd in hele dagen bij een offertevergelijking, inclusief de grenswaarde. |
| `measureLabel` | string | Exacte weergavenaam van de opgegeven maatstaf die de geregistreerde aantallen vertegenwoordigen. |
| `members` | array | Personen op afdelingen, exacte identificatoren van elementen in een verzameling of bij naam genoemde goedkeurders met stemgewichten. |
| `merges` | array | Opgegeven samenvoegingen bij hiërarchische clustering, in de volgorde waarin ze plaatsvinden, elk met de namen van de twee samengevoegde elementen en de afstand waarop ze worden samengevoegd. |
| `maxOccurs` | integer | Maximaal toegestaan totaal aantal keren dat een opgegeven grammaticaclausule mag voorkomen, inclusief de grenswaarde. |
| `midpoint` | number | Beleidsmatige referentiewaarde binnen een opgegeven salarisschaal. |
| `middleLabel` | string | Bijschrift bij het bewust leeggelaten midden tussen twee gewogen uiteinden, bijvoorbeeld Niets in het midden. |
| `minimum` | integer or number | Opgegeven ondergrens van een hoeveelheid, een partij voor een staffelprijs of een beleidsbandbreedte. |
| `minimumLabel` | string | Naam van het opgegeven minimum dat als ondergrenslijn wordt weergegeven, bijvoorbeeld Convenantminimum. |
| `minimumReturn` | number | Opgegeven laagste marginale opbrengst waarbij doorgaan nog loont, uitgedrukt als extra opbrengst per eenheid extra uitgaven in dezelfde eenheid (bij 1 zijn opbrengst en kosten gelijk). |
| `minute` | integer | Geheel aantal minuten sinds middernacht volgens de lokale klok in een registratie van de waargenomen vraag. |
| `mostLikely` | integer | Opgegeven meest waarschijnlijke tijd tot voltooiing in een driepuntsschatting. |
| `minOccurs` | integer | Minimaal toegestaan totaal aantal keren dat een opgegeven grammaticaclausule moet voorkomen, inclusief de grenswaarde. |
| `messageId` | string | Exacte verwijzing naar een opgegeven bericht. |
| `messages` | array | Berichten tussen deelnemers, in de volgorde waarin ze worden verzonden. |
| `measurement` | object | Label en optionele gemeenschappelijke eenheid voor een reeks kwantitatieve waarden. |
| `metric` | string | Wat een grootheid meet waarvoor op basis van gebruik wordt afgerekend. |
| `metrics` | array | Statistieken van een statistiekenindeling of de gemeten rijen van een benchmark. |
| `metronomes` | array | Items die als piramidevormige metronomen op één gemeenschappelijke temposchaal worden weergegeven, elk met het opgegeven tempo in dezelfde eenheid en een optioneel streeftempo. |
| `milestones` | array | Gedateerde punten op een tijdlijn of routekaart, of de geordende mijlpalen van een teamtraject. |
| `model` | string | Opgegeven wiskundige of statistische modelaanname voor een berekening. De auteur heeft de aanname opgegeven en deze is niet onafhankelijk geverifieerd. |
| `month` | integer | Index van een maandelijkse waarneming, geteld in verstreken maanden vanaf een gespecificeerd beginpunt. |
| `months` | array | Opgegeven benoemde maanden van de gregoriaanse kalender die geheel of gedeeltelijk binnen het weergegeven datumbereik vallen. |
| `meter` | string | Gespecificeerde muzikale maatsoort. |
| `module` | integer | Opgegeven tandwielmodulus, de steekcirkeldiameter per tand in de gespecificeerde lengte-eenheid. |
| `movableTask` | object | Eén taak waarvan de plaatsing verschilt tussen de opgegeven mogelijke planningen. |
| `movingPulleys` | integer | Opgegeven aantal aan de last bevestigde katrolschijven in een gespecificeerde familie van inscheringspatronen. |
| `name` | string | Eigennaam van iets dat op zichzelf bestaat. |
| `need` | string | Exacte verwijzing naar een opgegeven gebruikers- of klantbehoefte in een waardeketen, relatiematrix of Wardley-kaart. |
| `negativeCount` | integer | Geheel aantal bekende negatieve uitkomsten bij één opgegeven waarneming of score. |
| `negativeLabel` | string | Opgegeven naam van de waargenomen negatieve klasse in een binaire classificatie. |
| `neither` | integer | Populatie die bij een momentopname van de dekking buiten beide gespecificeerde verzamelingen valt. |
| `netAssetValue` | number | Restwaarde aan het einde van de periode die in het fonds blijft, volgens de rapportagegrondslag voor beleggers. |
| `netIncome` | number | Nettowinst over de gespecificeerde verslagperiode, op dezelfde boekhoudkundige grondslag als de omzet. |
| `newest` | object | De ene meest recente getelde eenheid, afzonderlijk van de samenstelling weergegeven en meegeteld in het segment dat in `group` staat. |
| `newHolder` | string | Naam van de houder die bij de gespecificeerde uitgifte alle nieuwe eenheden ontvangt. |
| `normalStressX` | number | Opgegeven normaalspanning met teken op een vlak loodrecht op de x-as, volgens de gespecificeerde tensorconventie. |
| `normalStressY` | number | Opgegeven normaalspanning met teken op een vlak loodrecht op de y-as, volgens de gespecificeerde tensorconventie. |
| `next` | string | Opmerking onder de volgende tijdshorizon. |
| `nodes` | array | Knopen van een graaf, boom of diagram. |
| `nominal` | number | Opgegeven nominale maat van een onderdeel of fysieke sleuf. |
| `motif` | object | Opgegeven geometrie van de bronafbeelding waarvan de positie en afmetingen de gespecificeerde transformatie volgen. |
| `matches` | array | Opgegeven volledige wedstrijduitslagen in de gespecificeerde toernooischemavorm en in de volgorde van de posities in het bronschema. |
| `matchScores` | object | De twee opgegeven scores van één wedstrijduitslag. |
| `loserScore` | string | Opgegeven resultaat van de verliezende deelnemer in één wedstrijd, weergegeven zoals geschreven. |
| `moves` | array | Opgegeven geïdentificeerde mogelijke bestemmingen in een gespecificeerd eindig model voor zetten op een speelbord. |
| `observations` | array | Een opgegeven reeks meetwaarden of aantallen op vastgelegde waarnemingscoördinaten, tijdstippen of datums. |
| `obstacleId` | string | Exacte verwijzing naar een obstakel in een opgegeven plan. |
| `obstacles` | array | Opgegeven, geïdentificeerde ruimtelijke gebieden waarvoor de vastgelegde botsingsregels gelden. |
| `note` | object | Een kanttekening naast een stap. |
| `notes` | object | Toelichtingen gegroepeerd per diagramsectie of richting. |
| `now` | string | Opmerking onder de tijdshorizon Nu. |
| `observationTime` | number | Opgegeven tijdstip waarop de toestand van een volledig gebeurtenismodel wordt weergegeven. |
| `observation` | string | Opgegeven waargenomen toestand of symptoom, onderscheiden van hypothesen daarover. |
| `numerator` | integer | Opgegeven aantal geselecteerde eenheden binnen een exact aandeel. Een expliciete null betekent dat het geselecteerde aantal onbekend is. |
| `objective` | object | Opgegeven, benoemde lineaire grootheid die over het continue toegelaten gebied moet worden gemaximaliseerd. |
| `objectives` | array | Doelstellingen van een OKR-boom, elk met een titel. |
| `offers` | array | Opgegeven vergelijkbare aanbiedingen met prijs en levertijd voor dezelfde omvang van het werk. |
| `offsetMinutes` | integer | Gehele minuten die bij UTC worden opgeteld om het opgegeven lokale tijdsverschil van de locatie toe te passen. |
| `offset` | integer | Opgegeven afwijking met teken van de lokale klok ten opzichte van de exacte tijd binnen een vastgelegde fase met constante afwijking. |
| `onwardDistance` | number | Opgegeven gemeenschappelijke routeafstand van het overslagpunt tot de bestemming van de zending. |
| `openPrice` | number | Opgegeven openingskoers van één waargenomen handelssessie. |
| `operators` | array | Operatoren tussen termen, één minder dan het aantal termen. Mogelijke operatoren zijn plus, min, maal en gedeeld door. |
| `operations` | array | Opgegeven symbolische bewerkingen in bronvolgorde, met exact vastgelegde regels voor het verbruiken van brongegevens of het genereren van uitvoer. |
| `opportunities` | object or array | Het kansenkwadrant of opgegeven, geïdentificeerde kansen om een benoemd resultaat te verbeteren. |
| `opportunity` | string | Wat een fase van de klantreis kan verbeteren. |
| `optionName` | string | Exacte verwijzing naar één opgegeven beslisoptie. |
| `options` | array | Keuzes die worden vergeleken. |
| `orbitals` | array | Opgegeven energieniveaus, identiteiten en bezettingen van orbitalen. |
| `obstacle` | object | Opgegeven ruimtelijke barrière waarvan een route het binnengebied niet mag betreden. |
| `orderCost` | number | Vaste kosten voor het plaatsen van één aanvulbestelling. |
| `orders` | array | Opgegeven, benoemde orderrecords met exacte tijdstippen van gereedheid op een gemeenschappelijke tijdschaal. |
| `orientation` | string | Horizontale of verticale plaatsing van het vaste grondvlak van een meubelstuk op een plattegrond. |
| `origins` | array | Opgegeven herkomstlocaties, elk met een aantal zendingen en de te vergelijken afstanden. |
| `outages` | array | Opgegeven begin- en eindtijden van perioden waarin geïdentificeerde diensten niet beschikbaar waren. |
| `outcome` | object | Waar een stroom eindigt. |
| `outcomeLabel` | string | Opgegeven label voor een gemeten resultaat of een gedefinieerd succes dat wordt meegeteld. |
| `outcomes` | array | Alle mogelijke toevalsuitkomsten met kansen en uitbetalingen voor de vastgelegde keuzes. |
| `outputs` | array | Resultaten, producten of op te leveren zaken die uit een transformatie voortkomen. |
| `outflows` | array | Opgegeven hoeveelheden die vanuit de toestanden van een lus naar buiten stromen, telkens met de toestand van herkomst, de bestemming en de hoeveelheid. |
| `outCount` | integer | Opgegeven geheel aantal personen dat in één periode uit een populatie is gestroomd, zoals vertrekkers of afgehaakte klanten. |
| `outLabel` | string | Naam van wat elke periode uit een populatie stroomt, zoals Vertrekkers, als tegenhanger van `inLabel`. |
| `outlet` | object | De opgegeven hoeveelheid die een lineaire stroom na de lussen verlaat, met bijbehorend label en beschrijving. |
| `outputsLabel` | string | Kop boven de resultaten van een transformatie. |
| `openingBacklog` | integer or number | Opgegeven hoeveelheid werk die bij de start van een wachtrijmodel op verwerking wacht. |
| `openingLabel` | string | Naam van de kolom met het opgegeven totaal vóór de eerste periode, zoals Plan of Start. |
| `opening` | object | Opgegeven maatgrenzen van een fysieke sleuf bij een lineaire spelingscontrole. |
| `openingStock` | integer or number | Opgegeven voorraad aan het begin van een vastgelegde voorraadcyclus. |
| `otherCount` | integer | Opgegeven geheel aantal personen buiten de gevolgde groep op één niveau. |
| `otherLabel` | string | Naam voor alle personen buiten de gevolgde groep, als tegenhanger van `trackedLabel`. |
| `owners` | array | Opgegeven personen of teams in leesvolgorde, elk met een eigen aantal wachtende items. |
| `outside` | boolean | Of een groep zich buiten de begrenzing bevindt. |
| `overhangDepth` | number | Opgegeven horizontale afstand waarover een zonwerende overstek voorbij het muurvlak uitsteekt. |
| `overhangHeight` | number | Opgegeven hoogte van de voorrand van een zonwerende overstek boven de onderkant van de beschaduwde opening. |
| `overlap` | object | Het gemeenschappelijke deel van twee verzamelingen. |
| `overlaps` | object | Labels van de paarsgewijze overlappingen. |
| `overlapLabel` | string | Kop die de berekende gemeenschappelijke doorsnede van opgegeven intervallen of gebieden benoemt. |
| `overallLabel` | string | Kop die het berekende, afgeronde aandeel van het begintotaal benoemt dat op het laatste niveau van een cascade overblijft, zoals OEE. |
| `overdueLabel` | string | Legendatekst voor cellen waarvan de berekende ouderdom de streefwaarde van hun rij overschrijdt, zoals SLA overschreden. |
| `overrides` | array | Exacte vervangingen van instellingen die expliciet voor een toepassingsgebied zijn vastgelegd. |
| `owner` | string | Persoon of team dat eindverantwoordelijk is voor een item. |
| `ownerLabel` | string | Kop boven de kolom met verantwoordelijken. |
| `ownershipPercent` | number | Eigendomspercentage op basis van het aandelenkapitaal na volledige conversie. |
| `packColumns` | integer | Aantal kolommen met eenheidsposities per ingekochte doos. |
| `packRows` | integer | Aantal rijen met eenheidsposities per ingekochte doos. |
| `painPoint` | string | Wat problemen oplevert in een fase van de klantreis. |
| `pages` | array | Volledige opgegeven pagina-inhoud in leesvolgorde, met behoud van de onveranderlijke volgnummers. |
| `parcels` | array | Opgegeven, benoemde verzendpakketten met buitenmaten en werkelijke massa. |
| `parent` | string | `id` van het bovenliggende element van een knooppunt of groep. |
| `partialLabel` | string | Betekenis van een gedeeltelijke markering in de legenda, voor een cel die gedeeltelijke ondersteuning aangeeft in een functietabel of voor een gedeeltelijk uitgelijnd element. |
| `parents` | array | Exacte verwijzingen naar de opgegeven bovenliggende elementen van onderliggende elementen. |
| `particles` | array | Opgegeven toestanden van externe deeltjes in hun oorspronkelijke volgorde. |
| `pairs` | array | Gekoppelde waarnemingen met twee meetwaarden of twee posities op twee assen op dezelfde grondslag. |
| `participants` | array | Partijen die berichten uitwisselen in een sequentiediagram, elk met een levenslijn. |
| `partitionX` | number | Horizontale positie van een verwijderbare scheidingswand ten opzichte van de oorsprong van het grondvlak. |
| `parts` | array | Onderdelen van een samenstelling of een gemeten geheel, met de velden die bij die relatie horen. |
| `partId` | string | Exacte verwijzing naar een opgegeven voorraad- of assemblageonderdeel. |
| `partLabel` | string | Naam van het ene deel dat in elk opgegeven geheel wordt uitgelicht, zoals het marktaandeel van een bedrijf in elke periode. |
| `pass` | string | Label van het pad dat wordt gevolgd als een controle slaagt. |
| `passivesLabel` | string | Vertaalde naam van de passieven bij een Net Promoter Score, die een 7 of 8 geven. |
| `pattern` | string | Opgegeven booleaanse implicant, met behoud van vaste bits en vrije posities in de vastgelegde variabelenvolgorde. |
| `payableDays` | number | Gemiddeld aantal dagen tussen aankoop en betaling aan de leverancier. |
| `payer` | string | Partij die de vervoerskosten voor een opgegeven deeltraject van een zending verschuldigd is. |
| `pieces` | array | Opgegeven, geïdentificeerde schaakstukken die samen een volledige stelling op een eindig bord vormen. |
| `pitchRadius` | number | Opgegeven afstand van het middelpunt van een montagepatroon tot het middelpunt van elk gat. |
| `placements` | array | Exact gepositioneerde onderdelen in elke indeling van het voorraadmateriaal of elke nominale passingsconfiguratie. |
| `plannedCount` | integer | Geheel aantal dat volgens het opgegeven plan wordt verwacht. |
| `plannedLabel` | string | Naam van de opgegeven geplande of huidige hoeveelheid, weergegeven naast de bijbehorende markering, zoals Plan voor mei. |
| `plannedValue` | number | Cumulatieve begrote waarde van het werk dat tot en met de rapportagedatum stond gepland. |
| `platformDepth` | integer | Opgegeven diepte van een rechthoekig platform langs de tweede as. |
| `players` | array | Opgegeven, geïdentificeerde deelnemers en hun vastgelegde verwijzingen naar posities waarvoor ze in aanmerking komen. |
| `people` | array | Opgegeven personen die in het ontwerp worden afgebeeld. |
| `period` | string | Factureringsperiode van een prijs of exacte verwijzing naar een vastgelegde waarnemingsperiode. |
| `periods` | array | Tijdkolommen. |
| `periodCount` | integer | Opgegeven geheel aantal gelijke perioden waarover een afgeleide reeks loopt. |
| `periodLabel` | string | Kop die benoemt wat de opeenvolgende perioden tellen, zoals Dienstjaren. |
| `phases` | array | Tijdvakken op een tijdlijn. |
| `pillars` | array | Pijlers van een raamwerk. |
| `plan` | integer | Welk abonnement wordt uitgelicht. |
| `plates` | array | Gelijktijdige items die elk in beweging worden gehouden, weergegeven als draaiende borden waarvan de hellingshoek de opgegeven waarde aangeeft. |
| `platformLength` | integer | Absolute lengte van het platform vanaf de vastgelegde oorsprong aan de linkerkant. |
| `plans` | array | Prijsabonnementen. |
| `plugged` | boolean | Of een opgegeven verlies is gestopt, weergegeven als een pleister zonder uitstroom. |
| `points` | array | Korte ondersteunende formuleringen die onder een item worden opgesomd. |
| `pointsLabel` | string | Kop boven de `points` die onder elke kant worden opgesomd, zoals Openstaande punten. |
| `ports` | array | Vastgelegde volgorde van de losbestemmingen. |
| `positiveCount` | integer | Geheel aantal bekende positieve uitkomsten bij één opgegeven waarneming of score. |
| `positiveLabel` | string | Opgegeven naam van de waargenomen positieve klasse in een binaire classificatie. |
| `power` | number | Opgegeven elektrisch vermogensverbruik in kW tijdens een belastingsinterval. |
| `powerBudget` | number | Beschikbaar elektrisch vermogen in watt. |
| `preference` | number | Contractuele liquidatiepreferentie die aan de preferente aandelenklasse verschuldigd is vóór uitkering aan gewone aandeelhouders. |
| `preferred` | object | De ene gewenste uitkomst die uit een reeks alternatieven wordt uitgelicht, met titel en beschrijving. |
| `priceUnit` | string | Opgegeven gemeenschappelijke munteenheid voor prijzen en kosten. |
| `probabilities` | array | Opgegeven kansen in dezelfde volgorde als de bijbehorende uitkomsten. De modelaannames worden afzonderlijk vastgelegd en niet onafhankelijk geverifieerd. |
| `probability` | number | Kans op de genoemde uitkomst, uitgedrukt als percentage. |
| `probe` | object | Opgegeven positie voor de geometrische dekkingscontrole in het vastgelegde ruimtelijke coördinatenstelsel. |
| `paths` | array | Opgegeven, geïdentificeerde geometrische routes met behoud van de exacte verwijzingen naar routepunten en hun volgorde. |
| `polarizers` | array | Opgegeven, geïdentificeerde ideale polarisatiefilters in voortplantingsvolgorde, met vastgelegde draaihoeken van de transmissieassen. |
| `postings` | array | Opgegeven volledige debet- of creditboekingsregels met exacte verwijzingen naar journaalposten en grootboekrekeningen. |
| `pins` | array | Opgegeven geordende paren van onderstiften en bovenstiften in een gemodelleerde cilinder. |
| `priors` | array | Opgegeven, geïdentificeerde a-priorikansen voor één vastgelegde binaire propositie. |
| `principal` | number | Opgegeven geleend bedrag in de vastgelegde munteenheid, waaruit een aflossingsschema wordt afgeleid. |
| `primer` | object | Opgegeven RNA-deelinterval aan het vastgelegde vijfprime-uiteinde van een dochterstreng. |
| `priority` | integer | Opgegeven prioriteit van een ligand, met één als hoogste en vier als laagste prioriteit. Wordt nooit afgeleid uit de labeltekst. |
| `poles` | array | De drie gelijkwaardige begrippen op de hoekpunten van een driehoekig raamwerk. |
| `position` | string | Waar een item zich bevindt. |
| `positionUnit` | string | Exacte gemeenschappelijke eenheid van de opgegeven posities en afstanden. |
| `prefix` | string | Valuta of markering vóór een getal. |
| `preciseWithin` | number | Opgegeven maximale spreiding van de waarnemingen van een groep rond hun gemiddelde die nog als nauwkeurig geldt, in de gemeenschappelijke eenheid. |
| `preferenceModel` | string | Expliciet opgegeven regel voor de voorkeur voor middelen die op elke vastgelegde partij wordt toegepast. |
| `primaryLabel` | string | Vertaalde naam van de groep primaire activiteiten van een waardeketen, opgegeven samen met de vertaalde bloktitels. |
| `primaryActivities` | array | Primaire activiteiten van een waardeketen in de volgorde van de waardestroom, elk met een titel en het opgegeven aandeel. |
| `price` | number or string | Prijs als getal in een grafiek of als tekst bij letterlijke weergave. |
| `process` | object | De transformatie die de invoermiddelen met de uitvoerresultaten verbindt. |
| `profiles` | array | Benoemde ruimtelijke alternatieven waartoe exact gespecificeerde geometrische secties in een vaste volgorde behoren. |
| `progress` | number | Opgegeven voltooiingspercentage bij een controlepunt. |
| `progressPercent` | number | Exact opgegeven mate van voltooiing bij een controlepunt in procentpunten, waarbij 1 staat voor 1%. |
| `processLabel` | string | Kop boven de centrale transformatie. |
| `product` | string | Exacte productidentiteit bij een waargenomen aankoop. |
| `products` | array | Benoemde productreeksen die in een assortiment zijn opgenomen of per volle doos zijn besteld. |
| `project` | string | Het exacte project waartoe een kasstroom behoort. |
| `projectionLabel` | string | Naam van een gevraagde prognose die een opgegeven gemiddeld tempo doortrekt naar latere perioden. |
| `producers` | array | Knooppunten die naar een centraal knooppunt verzenden. |
| `projects` | array | Concurrerende investeringsprojecten met dezelfde waarderingsgrondslag. |
| `promotersLabel` | string | Vertaalde benaming voor de promotors van een Net Promoter Score, die een 9 of 10 geven. |
| `pros` | array | Argumenten voor. |
| `prosLabel` | string | Kop boven de argumenten voor. |
| `purchases` | array | Waargenomen verbanden tussen gekochte producten en de winkelmandjes waarin ze zaten. |
| `quadrant` | string | Het kwadrant waarin een item zich bevindt. |
| `quadrants` | array or object | De vier kwadranten van een matrix. |
| `quantity` | integer | Opgegeven aantal hele eenheden dat volgens een gespecificeerd prijsmodel of een model voor ondeelbare toewijzing is verbruikt of toegewezen. |
| `question` | string | De vraag die bij een controle wordt gesteld. |
| `queue` | integer | Opgegeven geheel aantal items dat vóór een fase van een proces met een vaste volgorde wacht. |
| `quote` | string | De woorden van een spreker, letterlijk geciteerd. |
| `quotedQuantity` | integer | Opgegeven aantal hele eenheden in de offerte voor een gekoppelde factuurregel. |
| `quotedUnitPrice` | number | Opgegeven offerteprijs per eenheid voor een gekoppelde factuurregel. |
| `quotes` | array | Citaten, elk met de bijbehorende spreker. |
| `rampWidth` | integer | Opgegeven gemeenschappelijke breedte van de secties van een helling langs de tweede as. |
| `ramps` | array | Opgegeven hoeveelheden die in volgorde aan een lopende stroom worden toegevoegd of eraan worden onttrokken, elk met een label, waarde en richting (in of uit). |
| `racks` | array | Naast elkaar geplaatste apparatuurkasten, elk met een naam, bruikbare hoogte in rackeenheden en vermogensbudget. |
| `rank` | integer | Plaats in een ranglijst. |
| `ranking` | array | Opgegeven exacte verwijzingen die in de opgegeven volgorde de voorkeuren op één stembiljet weergeven. |
| `rate` | string | Conversiepercentage tussen trechterfasen, zoals geschreven. |
| `ratePercent` | number | Opgegeven rentepercentage per betaalperiode in procentpunten, waarbij 1 staat voor 1%. |
| `rateLabel` | string | Kop die het afgeleide, afgeronde aandeel benoemt dat elke fase uit de vorige fase behoudt, zoals Behouden uit de vorige fase, afgerond. |
| `ratings` | array | Scores voor één criterium. |
| `reachRadius` | number | Opgegeven hemelsbreed bereik in het vlak vanaf een geïdentificeerd ankerpunt van een voorziening. |
| `reasons` | array | Opgegeven argumenten voor een gemeenschappelijke stelling, met exact geïdentificeerd bewijsmateriaal. |
| `receivableDays` | number | Gemiddeld aantal dagen tussen de verkoop en de ontvangst van de betaling van de klant. |
| `receivedDate` | string | Opgegeven kalenderdatum van ontvangst waarop het aftellen begint. |
| `recordedDate` | string | Opgegeven datum waarop een gebeurtenis of wijziging in een register is vastgelegd. |
| `relevantCount` | integer | Opgegeven geheel aantal relevante items binnen een doorzochte verzameling. |
| `recoveredCount` | integer | Aantal teruggestuurde leden dat na herbewerking alsnog is goedgekeurd. |
| `recovery` | array | Stappen nadat een controle bij een nieuwe poging mislukt. |
| `records` | array | Opgegeven gegevensrecords met een eigen identiteit die in de opgegeven volgorde een deterministische transformatie doorlopen. |
| `recoveryPointTarget` | number | Beoogd maximumaantal uren voorafgaand aan een verstoring waarover gegevens verloren kunnen gaan. |
| `recoveryTimeTarget` | number | Beoogd maximumaantal uren om het gespecificeerde serviceniveau te herstellen. |
| `referencePath` | array | Exacte tussenpunten in volgorde op de referentieroute tussen de gemeenschappelijke eindpunten van de routes. |
| `regions` | array | Benoemde, afgebakende gebieden binnen een gemeenschappelijk ruimtelijk veld waaraan waarnemingen worden toegewezen. |
| `relation` | string | Wat de verbinding tussen een knooppunt en het systeem uitdrukt. |
| `relationKinds` | array | Gespecificeerde relatietypen tussen items waarnaar verbindingslijnen exact verwijzen, elk met een label en een optionele tint. |
| `releaseDate` | string | Eerste kalenderdag waarop een gespecificeerde versie wordt ondersteund. |
| `remainingLabel` | string | Kop die een afgeleide resterende hoeveelheid benoemt, zoals ongebruikte capaciteit of nog openstaand werk binnen een afgebakende opdracht. |
| `sourceLabel` | string | Naam van het geheel dat een stroom binnenkomt voordat de deelstromen eruit wegvloeien. |
| `streams` | array | Opgegeven hoeveelheden die in volgorde langs het verloop van een stroom wegvloeien, elk met een label, waarde en richting. |
| `total` | integer or number | Opgegeven totale beginhoeveelheid van een stroom ten opzichte waarvan de delen worden getekend. |
| `towers` | array | Opgegeven inspanningen in hele eenheden, elk weergegeven als één toren die is opgebouwd tot het werkelijke aantal ten opzichte van het geplande aantal. |
| `upCount` | integer | Opgegeven geheel aantal dat in één periode vanuit het direct onderliggende niveau naar dit niveau is doorgestroomd, zoals bij promoties, als tegenhanger van `inCount` voor instroom van buitenaf. |
| `upLabel` | string | Naam van de opgegeven categorie deelstromen die een stroom naar boven verlaten. |
| `removed` | array | Opgegeven werk dat bij herziening van een plan of de omvang van het werk vervalt. |
| `reachedLabel` | string | Legendatekst voor de onderdelen die een seriële keten vóór de eerste storing bereikt en die blijken te werken, zoals Reagerend. |
| `removedLabel` | string | Kop die het werk benoemt dat bij herziening van een plan of de omvang van het werk vervalt. |
| `repeatEvery` | integer | Opgegeven positief interval tussen de tijdstippen waarop een terugkerende routine moet worden uitgevoerd. |
| `repeatLabel` | string | Opgegeven regel voor de herhaling van een fase, bijvoorbeeld hoe vaak of tot aan welke voorwaarde. |
| `repeatStage` | string | Exacte titel van de enige fase van een lineair proces die zich herhaalt voordat het proces verdergaat. |
| `required` | integer | Opgegeven geheel aantal personen dat in een periode nodig is, vergeleken met het aanwezige aantal `count` in die periode. |
| `requirements` | array | Opgegeven controles op gereedheid die aan exact geïdentificeerde fasen en werkstromen zijn gekoppeld. |
| `response` | string | Opgegeven reactie op een specifiek bezwaar of een specifieke tegenwerping. |
| `responseScale` | number | Schaalparameter voor de uitgaven in een exponentiële responscurve. |
| `restrainingForces` | array | Expliciet opgegeven kwalitatieve factoren die een voorgestelde verandering tegenhouden. |
| `restsOn` | array | Exacte namen van de opgegeven, direct onderliggende onderdelen waarop een onderdeel rust. |
| `responses` | array | Opgegeven geheel aantal antwoorden per score op een vaste beoordelingsschaal, in scorevolgorde. |
| `retained` | array | Opgegeven werk dat uit een eerder plan of een eerdere werkafbakening wordt voortgezet in de herziene versie. |
| `retention` | number | Opgegeven bedrag dat per gebeurtenis voor eigen rekening blijft voordat de dekking per gebeurtenis wordt toegepast. |
| `retentionTiers` | array | Niveaus van een bewaarschema in volgorde van toenemend interval, waarbij elk niveau een opgegeven geheel aantal kopieën met een vast aantal dagen ertussen bewaart. |
| `retainedLabel` | string | Kop die het werk benoemt dat in een herzien plan of een herziene werkafbakening wordt voortgezet. |
| `retryLabel` | string | Label van de teruglooppijl. |
| `retryTo` | string | `id` van de stap waarnaar een nieuwe poging terugkeert. |
| `residual` | object | Opgegeven cel waarin een vermelding na behandeling naar verwachting terechtkomt, aangeduid met `row` en `column`. |
| `resources` | array | Belaste middelen, elk met een opgegeven huidige belasting en de capaciteit die het middel aankan. |
| `result` | object | Het resultaat van de termen van een vergelijking. |
| `reactance` | number | Opgegeven imaginaire component van een elektrische belastingsimpedantie, inclusief teken. |
| `revisions` | array | Opgegeven opeenvolgende waarden van één doel, de oudste eerst, elk met de bijbehorende datum en reden. De laatste waarde is de huidige. |
| `reference` | object | Opgegeven vergelijkingsreeks die naast elke vergeleken reeks wordt herhaald, zoals een algemeen gemiddelde of een planning. |
| `referenceLine` | object | Opgegeven vergelijkingswaarde of drempelwaarde die als een lijn met een label wordt getekend. Bij een grafiek met klassen worden ook de legendalabels opgegeven voor markeringen op of onder de lijn en voor markeringen erboven. |
| `rejectedCount` | integer | Aantal eenheden dat bij een gespecificeerd controlepunt uit het binnenkomende cohort is verwijderd. |
| `receiptQuantity` | integer or number | Opgegeven hoeveelheid die bij een voorraadaanvulling is ontvangen. |
| `reorderPoint` | integer or number | Opgegeven voorraadniveau waarbij of waaronder volgens een gespecificeerd voorraadmodel een aanvulbestelling wordt geplaatst. |
| `referenceResistance` | number | Opgegeven positieve reële elektrische referentieweerstand waarmee belastingsimpedanties worden genormaliseerd. |
| `radius` | integer or number | Opgegeven straal vanaf een gespecificeerd middelpunt in de gemeenschappelijke ruimtelijke eenheid. |
| `recipients` | array | Opgegeven geïdentificeerde ontvangers en relatieve gewichten volgens een gespecificeerde verdeelregel. |
| `relationships` | array | Alle opgegeven relaties tussen klantbehoeften en technische kenmerken, met bekende relatiesterktes. |
| `resistance` | number | Opgegeven reële component van een elektrische belastingsimpedantie. |
| `resizedSize` | object | Opgegeven doelafmetingen van dezelfde bronafbeelding volgens het gespecificeerde model voor formaatwijziging. |
| `returnedCount` | integer | Aantal leden van het oorspronkelijke cohort dat voor één ronde herbewerking is teruggestuurd. |
| `revenue` | number | Opgegeven verantwoorde omzet voor de vermelde periode en in de vermelde valuta. |
| `reviewDates` | array | Datums waarop prognoses voor mijlpalen zijn vastgelegd, in chronologische volgorde. |
| `reviewMonth` | integer | Aantal verstreken maanden waarna een overkoepelende planning wordt beoordeeld. |
| `right` | object or integer or number | De rechterkant of een opgegeven inspringing vanaf de rechtergrens in de gespecificeerde coördinaateenheid. |
| `rightLabel` | string | Naam van de tweede kant of rechterkant van een paarsgewijze vergelijking. |
| `rightSampleCount` | integer | Gemeten aantal steekproefelementen aan de rechterkant van één gepaard segment. |
| `rightSuccessCount` | integer | Aantal gemeten successen aan de rechterkant van één gepaard segment. |
| `rightSupport` | integer | Horizontale positie van het rechtersteunpunt ten opzichte van de oorsprong van het platform. |
| `riserCount` | integer | Opgegeven aantal optredes in de gespecificeerde rechte trapsteek met gelijke treden. |
| `riserHeight` | integer or number | Opgegeven verticale hoogte van elke gelijke optrede van de trap. |
| `ring` | integer | De ring waarop een item zich bevindt. |
| `rings` | array | Ringen rond een centraal knooppunt of concentrische banden die vanaf een oorsprong of middelpunt breder worden. |
| `riskHolder` | string | Partij die tijdens een opgegeven verplaatsing het risico voor de lading draagt. |
| `role` | string | Gespecificeerde functie van een persoon, opgegeven externe toestand of onderdeel van een argument binnen de betreffende context. |
| `roomDepth` | integer | Opgegeven diepte van de rechthoekige plattegrond van een ruimte in de daarvoor gespecificeerde lengte-eenheid. |
| `roomWidth` | integer | Opgegeven breedte van de rechthoekige plattegrond van een ruimte in de daarvoor gespecificeerde lengte-eenheid. |
| `rotation` | integer or number | Opgegeven rotatie inclusief teken volgens een expliciet gespecificeerde hoekeenheid en oriëntatieconventie. |
| `roof` | object | De bovenkant boven de pijlers. |
| `rootLabel` | string | Naam van de maatstaf voor de verborgen investering die als diepte onder een grondlijn wordt getekend, zoals Tot nu toe geïnvesteerd kapitaal. |
| `rootValue` | number | Verborgen investering van een fase, op schaal getekend als diepte onder een grondlijn naast de zichtbare `value` van die fase. |
| `rounds` | array | Opeenvolgende doorlopen van dezelfde terugkerende fasen, in volgorde. |
| `roundLabels` | array | Eén kop per ronde van een afvalsysteem, van de eerste ronde tot en met de finale. |
| `routeId` | string | Exacte verwijzing naar een opgegeven, benoemde, aaneengesloten route. |
| `routes` | array | Opgegeven benoemde dienst- of fysieke routes met behoud van de volgorde van hun secties, of alternatieve routes die bij exact gespecificeerde betrouwbaarheidsfasen horen. |
| `routines` | array | Benoemde terugkerende activiteiten met de opgegeven eerste uitvoeringstijdstippen en herhalingsintervallen. |
| `row` | integer or string | Rij van een cel, aangeduid met een index vanaf nul of de exacte opgegeven rijidentiteit, zoals vastgelegd in het contract. |
| `rotated` | boolean | Opgegeven plaatsing met een kwartslag draaiing waardoor de twee afmetingen van een rechthoekig onderdeel worden verwisseld. |
| `rowAxis` | string | Label van de rijas. |
| `rows` | array | Rijen van een tabel of raster. |
| `ruleRegions` | array | Opgegeven rechthoekige grenzen van afzonderlijk geëvalueerde regels op twee gedeclareerde numerieke assen. |
| `runtimeVersion` | string | Exacte opgegeven verwijzing naar een runtimeversie in een combinatie van gelijktijdig compatibele versies. |
| `runtimeVersions` | array | Opgegeven volledige labels op de as voor runtimeversies. |
| `satellites` | array | Items rond een centraal knooppunt. |
| `scale` | string | Of een grafiek beoordelingen weergeeft in niveaus of scores. |
| `scenarioName` | string | Exacte verwijzing naar één opgegeven scenario. |
| `scopeId` | string | Exacte verwijzing naar een bereik in een overervingsboom voor instellingen. |
| `scoreMax` | integer or number | De hoogst mogelijke score. |
| `seats` | integer | Werkelijk aantal stoelen dat in een opgegeven indeling aan één tafel is toegewezen. |
| `secondOnly` | integer | Aantal elementen dat in een momentopname van de dekking uitsluitend tot de tweede verzameling behoort. |
| `selectedAdapter` | string | Exacte adapterversie die voor verschillende runtimes wordt vergeleken. |
| `selectedClient` | string | Exacte clientversie die voor verschillende runtimes wordt vergeleken. |
| `selectedId` | string | Exacte identificatiecode van het opgegeven record waarvan de gemeten relatie wordt benadrukt. |
| `selectedLabel` | string | Kop boven de uitspraak die aan het geselecteerde record is gekoppeld. |
| `serviceDepth` | number | Opgegeven afstand waarover een servicezone vanaf een zijde van het grondvlak recht naar buiten reikt. |
| `settingId` | string | Exacte verwijzing naar één opgegeven instelling. |
| `settings` | array | Instellingen met een identificatiecode en hun opgegeven standaardwaarden op het hoogste bereikniveau. |
| `settlementUnit` | string | Exacte naam van de binnenlandse valuta waarmee de afwikkelingskosten worden vergeleken. |
| `sharePercent` | number | Opgegeven procentueel aandeel van één deel in een geheel, waarbij 1 staat voor 1%. |
| `shares` | integer | Opgegeven aantal hele eenheden van de eigendomsklasse van een geïdentificeerde houder. |
| `sizeUnit` | string | Opgegeven gemeenschappelijke maateenheid voor de grootte van items. |
| `shelf` | string | Exact label van het schap waarop een reeks producten komt te staan. |
| `shelves` | array | Geordende schapniveaus in een winkelplanogram. |
| `sideSeats` | integer | Aantal zitplaatsen in elk van de twee zijblokken van een rij. |
| `slabThickness` | integer | Opgegeven verticale dikte van het getekende materiaal in een doorsnede. |
| `slackLabel` | string | Term voor de berekende tijd waarmee een parallelle werkstroom kan uitlopen zonder de eindtijd te verschuiven, zoals speling of tijdsbuffer. |
| `spend` | number | Besteed bedrag op de gemeenschappelijke monetaire grondslag. |
| `spotRate` | number | Opgegeven bedrag in binnenlandse valuta per eenheid vreemde valuta voor één spotkoersscenario. |
| `stack` | integer | Dwarse stapelpositie in een stuwvak, genummerd vanaf één. |
| `stacks` | integer | Aantal stapelposities over de breedte van een containervak. |
| `stops` | array | Haltes in de volgorde van een opgegeven reisplan. |
| `strands` | array | Opgegeven afzonderlijke identificaties van doorlopende vlechtstrengen in de oorspronkelijke volgorde. |
| `sheet` | object | Opgegeven oorspronkelijke afmetingen van de vlakke plaat en de exacte gemeenschappelijke lengte-eenheid. |
| `scores` | array | Scores van een kandidaat. |
| `scenarios` | array | Opgegeven benoemde bedrijfsomstandigheden of alternatieve prognosereeksen in de gedeclareerde volgorde. |
| `scope` | array | Opgegeven cumulatief totaal dat aan het einde van elke periode in een burn-upgrafiek moet zijn bereikt en per periode kan veranderen. |
| `scopeLabel` | string | Kop die het cumulatieve totaal benoemt waar het voltooide werk in een burn-upgrafiek naartoe groeit. |
| `samples` | array | Opgegeven ruwe numerieke waarnemingen met elk een identificatiecode en exacte groepsindeling. |
| `sampleSize` | integer | Aantal onafhankelijke waarnemingen dat volgens één regel voor acceptatiesteekproeven wordt beoordeeld. |
| `section` | string | De sectie waartoe een taak behoort. |
| `sections` | array | Geordende secties binnen een document of fysiek profiel, met hun doel, inhoud of gemeten geometrie. |
| `setupDuration` | integer or number | Opgegeven duur van elke instelbeurt in een gedeclareerd model voor herhaald werk. |
| `segment` | integer | Welk vast segment van een benoemd model wordt uitgelicht. |
| `segments` | array | Delen van een ringdiagram, gelijkwaardige sectoren van een schematisch wiel, segmenten van een optelbare bijdrage of een mix van gekoppelde aantallen en waarden, of de vaste bevolkingssegmenten van een adoptiecurve. |
| `selectedIndex` | integer | Opgegeven index van de discrete uitvoer of de dekkingssteekproef waarvan de berekening wordt uitgelicht. |
| `sensitivities` | array | Onzekere invoervariabelen van een gevoeligheidsanalyse waarbij telkens één variabele verandert, elk met de geteste lage en hoge instelling en de bijbehorende uitkomsten. |
| `series` | array | Benoemde waardereeksen van een grafiek, met één waarde per categorie. |
| `sequences` | array | Opgegeven volledige symboolreeksen met elk een identificatiecode, gedeclareerde rol en verschuiving ten opzichte van de bronpositie. |
| `sequence` | string | Exacte opgegeven symbolen van één gedeclareerde reeks in de opgegeven volgorde. |
| `shearStress` | number | Opgegeven symmetrische schuifspanningscomponent met teken volgens de gedeclareerde conventie voor onderling loodrechte vlakken. |
| `shearHeight` | integer | Opgegeven gemeenschappelijke hoogte van de grens tussen cilinderkern en behuizing boven de gedeclareerde basislijn van de sleutelsteun. |
| `serviceId` | string | Exacte verwijzing naar een opgegeven dienst. |
| `services` | array | Diensten die als kaarten worden weergegeven of op storingsbanen worden aangeduid. |
| `sessionCount` | integer | Geheel aantal gemeten sessies dat bovenaan de pagina begint. |
| `sets` | array | Benoemde verzamelingen, weergegeven met begrenzingen die het lidmaatschap aangeven of met lidmaatschapsrijen met een sleutel. |
| `sides` | array | De kanten van een vergelijking. |
| `sites` | array | Opgegeven locaties met hun ligging en kenmerken zoals gemeten volumes of exacte werktijdvensters en UTC-afwijkingen. |
| `side` | string | Opgegeven kleur van een schaakstuk in de gedeclareerde bordstelling, of de kant van een paarsgewijze vergelijking waartoe een item behoort. |
| `slopes` | array | Toenemende voorraden, weergegeven als hellingen van één heuvel, elk met één toegevoegde hoeveelheid per periode en een kritieke diepte. |
| `slots` | array | Tijdvakken langs de zijkant van een kalenderraster. |
| `softLabel` | string | Kop die de zachte elementen benoemt van een raamwerk dat zijn elementen in harde en zachte groepen verdeelt. |
| `solutions` | array | Opgegeven oplossingsvoorstellen die aan exact aangeduide kansen zijn gekoppeld. |
| `species` | string | Opgegeven ondersteunde deeltjessoort. |
| `span` | object | Een opgegeven deelbereik van geordende perioden, uitgedrukt met de exacte namen van `start` en `end`. |
| `standingPercent` | integer | Opgegeven geheel percentage van een item dat ten opzichte van de intacte toestand nog overeind staat, waarbij 100 voor intact staat. |
| `spins` | array | Opgegeven conventionele spinbezettingen van een orbitaal. |
| `spools` | array | Posten weergegeven als garenklossen, elk met de opgegeven oorspronkelijke hoeveelheid en de resterende hoeveelheid. |
| `standard` | string | De benoemde norm, regel of werkwijze die de behaalde verbetering borgt. |
| `stage` | string | De fase waarin een item zich bevindt. |
| `stages` | array | Fasen van een proces, cyclus, trechter of traject. |
| `stageNames` | array | Opgegeven vertaalde koppen voor de vaste fasen van een raamwerk, in fasevolgorde. |
| `stations` | array | Opgegeven benoemde stations in een schematische reisweergave, of exacte stationsverwijzingen in de volgorde waarin de route wordt afgelegd. |
| `stackLabel` | string | Wat de doorzochte verzameling bevat die als hooiberg wordt weergegeven, zoals gecontroleerde kaartbetalingen. |
| `stitchCount` | integer | Opgegeven aantal bijgesneden lusposities in elke gedeclareerde stekenrij. |
| `start` | integer or number or string | Begin van een bereik, als datum in de oorspronkelijke schrijfwijze, numerieke grenswaarde of gehele tijdvakindex. |
| `startCount` | integer | Aantal oorspronkelijke eenheden van een gesloten cohort dat bij het eerste controlepunt aankomt. |
| `startLabel` | string | Naam van het beginpunt van een route, de tegenhanger van de `outcome` die de route bereikt. |
| `stateCode` | string | Exacte tweeletterige sleutel van een deelstaat in de gedeclareerde geografische atlas. |
| `startMinute` | integer | Lokale minuut gerekend vanaf middernacht waarop een terugkerend werktijdvenster begint. |
| `startPercent` | number | Beginwaarde van een opgegeven grens in procentpunten, waarbij 1 staat voor 1%. |
| `states` | array | Gedeclareerde toestanden in een toestandsmachine of een cohort met gepaarde classificaties. |
| `stats` | array | Ondersteunende statistieken. |
| `status` | string | Statustekst. |
| `statusLabel` | string | Kop boven de statuskolom. |
| `staves` | array | Beoordeelde factoren weergegeven als duigen van een vat, elk zo hoog als de bijbehorende score, zodat de kortste duig het maximale vulniveau bepaalt. |
| `steps` | array | Stappen van een proces. |
| `systems` | array | Systemen, middelen of verantwoordelijkheden waartoe personen toegang hebben, elk met het opgegeven gehele aantal toegangshouders. |
| `stones` | array | Opgegeven zwarte of witte stenen met elk een identificatiecode op exacte snijpunten van een volledig, eindig speelbord. |
| `strategies` | array | Voorgestelde acties met exacte verwijzingen naar de factoren die ze combineren. |
| `safetyStock` | integer or number | Opgegeven reservehoeveelheid die bij ontvangst wordt aangehouden in een gedeclareerd voorraadmodel. |
| `strengths` | object | Het kwadrant met sterke punten. |
| `strings` | array | Alle snaren van een instrument op volgorde, met per snaar de opgegeven toestand ingedrukt, open of gedempt. |
| `submittedCount` | integer | Omvang van het oorspronkelijke cohort dat een opgegeven beoordelingsproces ingaat. |
| `sunElevation` | number | Opgegeven zonnehoek in graden boven de horizon in het vlak loodrecht op de muur. |
| `supplier` | string | Exacte leveranciersidentiteit die voor meerdere uitgavencategorieën geldt. |
| `supplierId` | string | Exacte verwijzing naar de leverancier die oorspronkelijk aan een taak was toegewezen. |
| `suppliers` | array | Opgegeven leveranciers met elk een identificatiecode in een gedeclareerd een-op-eendekkingsmodel. |
| `supportedCombinations` | array | Volledige opgegeven lijst van toegestane combinaties van exacte versies die gelijktijdig worden gebruikt. |
| `swingLength` | integer | Opgegeven radiaal bereik van een scharnierend paneel over een gedeclareerde draaiboog. |
| `tables` | array | Tafels op exacte coördinaten met hun grondvlakken en aantallen stoelen in een gedeclareerde ruimte-indeling. |
| `taktSeconds` | number | Beschikbare productietijd in seconden per vereiste eenheid. |
| `targetDate` | string | Opgegeven streefdatum voor het onafhankelijke mijlpaaldoel. |
| `tariffPeriods` | array | Aaneengesloten tijdsintervallen met exacte opgegeven eenheidsprijzen binnen één dagcyclus. |
| `thickness` | number | Opgegeven materiaaldikte of radiale constructiediepte in de gedeclareerde lengte-eenheid. |
| `threshold` | integer | Opgegeven numerieke drempelwaarde die een verdelings- of goedkeuringsgrens bepaalt. |
| `timing` | object | Volledige verstreken tijdsduren en hun gemeenschappelijke eenheid. |
| `thresholds` | array | Geordende beleidsgrenzen die zijn opgegeven om gemeten toestanden te classificeren. |
| `tiersHigh` | integer | Maximaal aantal verticaal ondersteunde containerlagen. |
| `time` | number | Tijdstip van een waarneming of gebeurtenis op een gemeenschappelijke, expliciet gedeclareerde tijdlijn. |
| `tooCheap` | number | Aandeel van de respondenten dat een bepaalde prijs te laag vindt. |
| `tooExpensive` | number | Aandeel van de respondenten dat een bepaalde prijs te hoog vindt. |
| `topHeight` | integer | Opgegeven hoogte van de bovenkant van een verticale presentatieopstelling. |
| `tradedUnits` | integer | Opgegeven handelsvolume tijdens een waargenomen handelssessie. |
| `transientRate` | number | Nettobijdrage per kamer die aan individuele gasten wordt verkocht. |
| `turns` | integer | Opgegeven aantal volledige omwentelingen in een geometrisch model. |
| `variantCount` | integer | Totaal aantal waargenomen proefpersonen in de variantgroep van een experiment. |
| `variantSuccesses` | integer | Waargenomen conversies in de variantgroep. |
| `versions` | array | Opgegeven hardware- of softwareversies met exacte ondersteuningsgrenzen. |
| `verticalRise` | integer | Opgegeven verticale stijging over één deel van een hellingbaan. |
| `viewpoints` | array | Opgegeven waarnemingsposities in een doorsnede met zichtlijnen. |
| `volatility` | number | Standaardafwijking van het rendement in procenten over dezelfde tijdshorizon. |
| `volumeDivisor` | number | Opgegeven pakketvolume per eenheid volumegewicht volgens een gedeclareerde verzendregel. |
| `voteWeight` | integer | Geheel stemgewicht waarover een bij naam genoemde goedkeurder beschikt. |
| `walkSeconds` | number | Verplaatsingstijd van de operator in seconden na de huidige stap. |
| `warpEnds` | array | Geordende kettingdraden met elk een identificatiecode in een opgegeven lokaal bindingsplan. |
| `watts` | number | Gedeclareerde elektrische belasting in watt voor de planning. |
| `weftPicks` | array | Geordende inslagen met elk een identificatiecode in een opgegeven lokaal bindingsplan. |
| `subcauses` | array | Bijdragende factoren één niveau onder een oorzaak in een oorzaak-gevolganalyse, die elk verklaren waarom die oorzaak optreedt. |
| `subject` | object | Wat wordt beschreven of beoordeeld. |
| `subjectLabel` | string | Kop boven het gemeenschappelijke onderwerp. |
| `peerLabel` | string | Naam van de referentiegroep waarmee een onderwerp wordt vergeleken. |
| `subtext` | string | Regel onder de diagramtitel. |
| `suffix` | string | Eenheid of orde van grootte na een getal. |
| `support` | string | Intern proces of systeem dat de dienstverlening in een fase van de klantreis ondersteunt. |
| `supportEnd` | string | Einddatum van de opgegeven ondersteuningsperiode voor een versie. Deze dag telt niet mee. |
| `supportLabel` | string | Vertaalde naam van de groep ondersteunende activiteiten in een waardeketen, opgegeven samen met de vertaalde bloktitels. |
| `supports` | array | Benoemde bronnen waarvan één onderwerp afhankelijk is, elk met een opgegeven hoeveelheid en de aanduiding of de bron nog beschikbaar is, gevaar loopt of verloren is gegaan. |
| `supportActivities` | array | Ondersteunende activiteiten van een waardeketen van boven naar beneden in de stapel, elk met een titel en een opgegeven aandeel. |
| `symbols` | array | Exact opgegeven symbooldefinities van een tokengrammatica, in de vorm van letterlijke tokens of ondoorzichtige verwijzingen naar niet-terminale symbolen. |
| `targetLabel` | string | Naam van de opgegeven streef- of planwaarden, bijvoorbeeld naast de streefwaarde op een meter of boven een plankolom. |
| `targetLevel` | string | Exacte naam van het opgegeven niveau waarnaar een item streeft. |
| `targetPeriod` | string | Exact opgegeven categorie waarin het werk uiterlijk klaar moet zijn, gemarkeerd over de hele grafiek. |
| `system` | object | Het systeem waarover een contextdiagram gaat. |
| `target` | integer or number | Opgegeven referentiehoeveelheid voor een meetwaarde. |
| `targetPercent` | number | Opgegeven streefpercentage van een tijdvenster, waarbij de JSON-waarde `99.9` staat voor 99,9%. Het verschil met 100 is de toegestane marge. |
| `tieBreak` | string | Expliciete voorrangsregel voor exact gelijke berekende restwaarden bij de verdeling. |
| `teeth` | integer | Opgegeven werkelijk aantal tanden van een tandwiel. |
| `tags` | array | Pilvormige tags bij een item. |
| `takeaways` | array | Genummerde kernpunten. |
| `tasks` | array | Taken van een checklist, matrix of planning, of benoemde werkstromen met opgegeven schattingen van de eindtijd. |
| `terms` | array | Onderdelen van een opgegeven uitdrukking of vergelijking, in de leesvolgorde van de bron. |
| `text` | string | Tekst van een cel of notitie. |
| `thought` | string | Wat de persoon denkt in een fase van de klantreis. |
| `threats` | object | Het kwadrant met bedreigingen. |
| `tier` | integer | Het niveau dat wordt uitgelicht. |
| `tierName` | string | Naam van het opgegeven niveau binnen het assortiment waartoe een aanbod behoort. |
| `timeUnit` | string | Benoemde gemeenschappelijke tijdseenheid voor hoeveelheden in een tijdsmodel. |
| `timeToPlateau` | string | Opgegeven tijd totdat een item op grote schaal productief wordt ingezet, gekozen uit een vaste schaal. |
| `timeToPlateauLabel` | string | Opgegeven vertaalde kop van de legenda voor de tijd tot het productiviteitsplateau, opgegeven samen met de vertaalde fasenamen. |
| `timeReference` | string | Opgegeven gemeenschappelijk referentiepunt voor de tijdcoördinaten van gemeten gebeurtenissen of observatieperioden. |
| `timeRange` | object | Opgegeven tijdsinterval binnen een vastgelegde gemeenschappelijke tijdas. Begin en einde gebruiken de numerieke coördinaten van die as of exacte kalenderdatums. |
| `timers` | array | Opgegeven timerintervallen die aan exacte berichtverwijzingen zijn gekoppeld. |
| `tiers` | array | Prijsniveaus. |
| `tiles` | array | Delen van een boomkaart waarvan de oppervlakte evenredig is met de waarde, elk met de naam van de bijbehorende groep. |
| `title` | string | Kop van een kaart, een blok of het hele diagram. |
| `to` | string | Exacte identificatiecode van het doelrecord voor een relatie of vastgelegde bewerking. |
| `todayDoor` | integer | Nummer van het aftelvakje voor de huidige dag, geteld vanaf één. |
| `toCardinality` | string | Aantal instanties van de entiteit `to` dat aan een relatie deelneemt. |
| `tone` | string | Semantische kleur van een item. |
| `topLeft` | string | Label van het kwadrant linksboven. |
| `topRight` | string | Label van het kwadrant rechtsboven. |
| `tools` | array | Functies weergegeven als gereedschappen van één multitool, elk uitgeklapt naar rato van de opgegeven adoptiegraad. |
| `topic` | string | Het centrale onderwerp van een mindmap. |
| `topic` | string | Het kanaal waarop een producent publiceert of waaruit een consument leest, weergegeven op de bijbehorende verbinding. |
| `totalCount` | integer | Opgegeven geheel aantal items in een doorzochte verzameling. |
| `totalLabel` | string | Label van een berekend totaal. |
| `touchpoints` | array | Waar de persoon in een fase van de klantreis in contact komt met het product. |
| `tracks` | array | Parallelle reeksen stappen. |
| `trackedCount` | integer | Opgegeven geheel aantal leden van de gevolgde groep op één niveau. |
| `trackedLabel` | string | Naam van de groep waarvan het aandeel over de verschillende niveaus wordt gevolgd. |
| `traits` | array | Kenmerken die voor één kant worden vermeld. |
| `turn` | string | Opgegeven partij die aan zet is in de vastgelegde stelling op een eindig bord. |
| `turnLabel` | string | Kop die de opgegeven `turn` benoemt, de partij van wie de klok nu loopt of die nu aan zet is, bijvoorbeeld Tegenstander aan zet. |
| `transitions` | array | Overgangen tussen toestanden, elk van de ene exacte toestands-ID naar de andere, met aantallen voor een gematcht cohort. |
| `unalignedLabel` | string | Betekenis van een niet-uitgelijnde (verkeerd uitgelijnde) markering, weergegeven in de legenda, bijvoorbeeld Verkeerd uitgelijnd in de taal van het verzoek. |
| `unavailable` | integer | Opgegeven hele eenheden van de `capacity` van een lid die in de periode niet beschikbaar zijn, zoals verlofdagen. |
| `unavailableLabel` | string | Kop die de niet-beschikbare capaciteitseenheden benoemt, bijvoorbeeld Verlof. |
| `uncapturedLabel` | string | Bijschrift voor getelde waarnemingen onder de laagste opgegeven prijs of drempelwaarde die in geen enkel niveau vallen, bijvoorbeeld Te duur. |
| `unknownLabel` | string | Weergavelabel voor niet-beschikbare of niet-gespecificeerde waarnemingen, te onderscheiden van een bekende nulwaarde. |
| `unions` | array | Opgegeven ouderparen met de exacte aanduiding van de kinderen die bij elk paar horen. |
| `unit` | string | Eenheid van de waarden. |
| `uniformLoad` | number | Opgegeven positieve grootte van een gelijkmatig over een gemodelleerde overspanning verdeelde belasting. |
| `unitDuration` | integer or number | Opgegeven verwerkingstijd per hele eenheid in een vastgelegd werkmodel. |
| `unitValue` | number | Opgegeven hoeveelheid die één getelde eenheidsmarkering (een fiche, speelstuk of blok) vertegenwoordigt, met hetzelfde voorvoegsel en dezelfde orde van grootte als de waarden die er zonder rest door deelbaar zijn. |
| `utilizationLabel` | string | Kop voor het berekende, afgeronde aandeel van een opgegeven capaciteit dat in gebruik of online is, bijvoorbeeld In bedrijf, afgerond. |
| `unitPrice` | integer or number | Opgegeven niet-negatief geldbedrag dat per eenheid in rekening wordt gebracht binnen een verbruiksschijf of een lineair kostenmodel. |
| `variableCost` | integer | Opgegeven niet-negatieve variabele kosten per eenheid in hele monetaire subeenheden voor een vastgelegd kostenmodel. |
| `value` | integer or number or string | De hoeveelheid, als getal of aantal hele eenheden bij weergave op schaal en als tekst bij letterlijke weergave. |
| `viewportHeight` | integer | Opgegeven beginhoogte van het zichtbare paginagebied boven de vouw, in pixels. |
| `valueLabel` | string | Kop boven de waarden, bijvoorbeeld wat de grootte van een bel aangeeft of het werkelijke bereik van een prognose. |
| `values` | array | Eén waarde per kolom, optie, categorie of geïndexeerd meetpunt. |
| `variables` | array | Opgegeven definities van booleaanse invoervariabelen in de aangegeven volgorde. |
| `verdict` | string | De conclusie van een beoordeling. |
| `vertices` | array | Opgegeven hoekpunten van een vlakke veelhoek in de aangegeven volgorde en in het vastgelegde coördinatenstelsel. |
| `via` | string | Hoe een verzoek van de vorige stap naar de huidige stap komt, weergegeven als protocol of tijd op de bijbehorende verbinding. |
| `vitalStatus` | string | Opgegeven status van een persoon als levend of overleden, ongeacht of datums onbekend zijn. |
| `wait` | integer or number | Opgegeven wachttijd tussen het einde van de vorige activiteit en het begin van deze activiteit, in de gemeenschappelijke eenheid van de activiteiten. |
| `wholeLabel` | string | Kop die een opgegeven totale hoeveelheid benoemt die tegenover een kleinere hoeveelheid wordt weergegeven, bijvoorbeeld Alle gegevensbronnen. |
| `weakPeriod` | string | Exacte naam van de opgegeven periode waarvan de toegevoegde laag kwetsbaar is, gemarkeerd binnen een cumulatieve weergave. |
| `weaknesses` | object | Het kwadrant met zwakke punten. |
| `weight` | integer | Opgegeven aandeel van een criterium in een gewogen totaal, uitgedrukt als een geheel percentage. |
| `weights` | array | Benoemde hoeveelheden op opgegeven posities in een vlak met twee assen, die elk het berekende gewogen middelpunt naar zich toe trekken naar rato van hun grootte. |
| `weekdays` | array | Zeven opgegeven weergavenamen van de weekdagen in de volgorde van maandag tot en met zondag. |
| `weekdayIndex` | integer | Index van nul tot en met zes in de vastgelegde volgorde van maandag tot en met zondag. |
| `words` | array | Exact opgegeven woordvoorkomens in de volgorde van de bron. Vastgelegde grammaticale rollen en verwijzingen naar syntactische aanhechtingspunten zijn alleen aanwezig als het model ze gebruikt. |
| `winner` | string | Exacte verwijzing naar de deelnemer die volgens de opgegeven wedstrijduitslag heeft gewonnen. |
| `winnerScore` | string | Opgegeven resultaat van de winnaar in één wedstrijd, letterlijk weergegeven. |
| `workingDaysDue` | integer | Opgegeven aantal dagen dat na ontvangst moet worden meegeteld en aan de voorwaarden voldoet. |
| `workingWeekdays` | array | Opgegeven volgnummers van de weekdagen die een kalender normaal als werkdagen telt. |
| `workstreamId` | string | Exacte verwijzing naar een opgegeven werkstroom. |
| `x` | integer or number or string | Positie of verplaatsingscomponent op de horizontale as, als benoemd niveau of als getal bij weergave op schaal. |
| `voltage` | integer or number | Opgegeven elektrisch potentiaalverschil in de vastgelegde eenheid volt. |
| `width` | integer or number | Opgegeven horizontale afmeting van een ruimtelijke vorm of een gerenderd regelkader in de daarvoor vastgelegde coördinaateenheid. |
| `workstreams` | array | Parallelle werkzaamheden met elk een identificatiecode en een opgegeven planning langs locaties in de aangegeven volgorde. |
| `xLower` | integer | Opgegeven horizontale ondergrens van een regelgebied met twee assen. |
| `xUpper` | integer | Opgegeven horizontale bovengrens van een regelgebied met twee assen. |
| `yearIndex` | integer | Verstreken jaar vanaf de investeringsdatum, geteld vanaf één. |
| `yLower` | integer | Opgegeven verticale ondergrens van een regelgebied met twee assen. |
| `yUpper` | integer | Opgegeven verticale bovengrens van een regelgebied met twee assen. |
| `zIndex` | integer | Opgegeven geheel CSS-stapelniveau met een andere waarde dan auto, binnen de bovenliggende stapelcontext van een gepositioneerd kader. |
| `treadDepth` | integer or number | Opgegeven horizontale aantrede van elke afzonderlijke trede in de vastgelegde trapsteek. |
| `top` | integer or number | Opgegeven afstand naar binnen vanaf de bovenrand van de bron, in de vastgelegde coördinaateenheid. |
| `waypoints` | array | Opgegeven ruimtelijke coördinaten met identificatiecodes of exacte verwijzingen naar die coördinaten in de volgorde die het vastgelegde routecontract voorschrijft. |
| `xAxis` | object | De horizontale as. |
| `xReversed` | boolean | De waarden op de horizontale as lopen naar links op, zoals in de klassieke groei-marktaandeelmatrix. De gegevens en hun betekenis blijven gelijk. |
| `xSplit` | number | Het snijpunt van een scheidingslijn met de horizontale as, uitgedrukt in de waarden van die as. |
| `y` | integer or number or string | Positie of verplaatsingscomponent op de verticale as, als benoemd niveau of als getal bij weergave op schaal. |
| `yAxis` | object | De verticale as. |
| `zones` | array | Opgegeven benoemde bereiken die op een numerieke schaal met arcering worden aangegeven. |
| `zone` | object | Het enige opgegeven juiste bereik van een numerieke schaal, niet te laag en niet te hoog, met het bijbehorende label en de grenzen `start` en `end`. |
| `ySplit` | number | Het snijpunt van een scheidingslijn met de verticale as, uitgedrukt in de waarden van die as. |
| `lowerQuartile` | number | Opgegeven 25e percentiel van een verdeling. |
| `median` | number | Opgegeven middelste waarde van een verdeling. |
| `upperQuartile` | number | Opgegeven 75e percentiel van een verdeling. |
| `upperMultiple` | number | Opgegeven hoogste waarde van een schattingsbereik bij een mijlpaal, als veelvoud van de eind- of referentiewaarde. |
| `lowerMultiple` | number | Opgegeven laagste waarde van een schattingsbereik bij een mijlpaal, als veelvoud van de eind- of referentiewaarde. |
| `estimateMultiple` | number | Opgegeven schatting die bij een mijlpaal is gemaakt, als veelvoud van de eind- of referentiewaarde. |
| `conditions` | array | Namen van booleaanse voorwaarden in de aangegeven volgorde. |
| `rules` | array | Niet-overlappende beslisgevallen met toetsen en een opgegeven actie. |
| `tests` | array | Eén vereiste per booleaanse voorwaarde in de aangegeven volgorde, met als mogelijkheden ja, nee of om het even. |
| `sources` | array | Namen van de bronnen van gemeten stromen in de aangegeven volgorde. |
| `destinations` | array | Namen van de bestemmingen van gemeten stromen in de aangegeven volgorde. |
| `year` | string | Het jaar van een vermelding. |
| `roles` | array | Benoemde verantwoordelijkheidsrollen in een RACI-matrix. |
| `assignments` | array | Opgegeven verantwoordelijkheidsletters in de vastgelegde rolvolgorde, of opgegeven booleaanse uitvoerwaarden die aan exacte combinaties van invoerbits zijn toegewezen. |
| `operator` | string | Eén opgegeven bewerking, een logische poort of de manier waarop een knooppunt in een factorenboom zijn factoren combineert (vermenigvuldigen, optellen, aftrekken, delen, geen bewerking voor een blad). |
| `outputLabel` | string | Naam van de berekende uitvoer van een logische poort. |
| `axes` | array | Geordende numerieke dimensies met de bijbehorende opgegeven schalen. |
| `driving` | array | Opgegeven krachten die een beschreven verandering bevorderen. |
| `restraining` | array | Opgegeven krachten die een beschreven verandering tegenwerken. |
| `drivingLabel` | string | Kop voor de kant met krachten die een beschreven verandering bevorderen. |
| `restrainingLabel` | string | Kop voor de kant met krachten die een beschreven verandering tegenwerken. |
| `strength` | integer | Opgegeven sterkte van een kracht of relatie als geheel getal op een vastgelegde ordinale schaal. |
| `strengthLevels` | array | Opgegeven namen van de ordinale sterkteniveaus, met het zwakste eerst. |
| `placed` | boolean | Of een opgegeven onderdeel van een geheel op zijn plaats zit of ontbreekt. |
| `placedLabel` | string | Naam van de status van onderdelen die op hun plaats zitten, weergegeven in de legenda. |
| `missingLabel` | string | Naam van de status van ontbrekende onderdelen, weergegeven in de legenda. |
| `placedCount` | integer | Opgegeven aantal onderdelen van een groep dat op zijn plaats zit, als geheel getal. |
| `missingCount` | integer | Opgegeven aantal onderdelen van een groep dat nog ontbreekt, als geheel getal. |
| `missed` | integer | Opgegeven aantal items van een groep dat bij het verstrijken van een deadline achterbleef, als geheel getal. |
| `missedLabel` | string | Naam van de status van items die bij het verstrijken van een deadline achterbleven, zoals De boot gemist. |
| `shipped` | integer | Opgegeven aantal items van een groep dat de deadline haalde, als geheel getal. |
| `shippedLabel` | string | Naam van de status van items die de deadline haalden, zoals In de release. |
| `doneLabel` | string | Naam van de status van afgeronde stappen, weergegeven in de legenda. |
| `pendingLabel` | string | Naam van de status van nog openstaande stappen, weergegeven in de legenda. |
| `currentMember` | string | Exacte naam van het opgegeven lid dat nu aan de beurt is in een roulatiesysteem. |
| `availableLabel` | string | Naam van de status van leden die beschikbaar zijn om hun beurt te nemen, weergegeven in de legenda. |
| `awayLabel` | string | Naam van de status van leden die tijdens hun beurt afwezig zijn, weergegeven in de legenda. |
| `threat` | string | Het opgegeven gevaar dat op een reeks verdedigingslinies afkomt. |
| `loss` | string | De opgegeven schade die ontstaat zodra een gevaar alle verdedigingslinies is gepasseerd. |
| `lostLabel` | string | Kop voor de op één plek verzamelde eenheden die tussen de fasen van een trechter afvallen, zoals Uitgefilterd of Niet aangenomen. |
| `lossAmount` | number | Opgegeven geldelijk of vergelijkbaar verlies dat met één gebeurtenis samenhangt. |
| `hazard` | object | De opgegeven bron van mogelijke schade in een vlinderdasanalyse. |
| `topEvent` | object | Het opgegeven verlies van controle over een gevaar, onderscheiden van de uiteindelijke gevolgen ervan. |
| `consequences` | array | Opgegeven mogelijke uitkomsten van een gebeurtenis waarbij de controle verloren gaat. |
| `barriers` | array | Opgegeven preventie- of herstelmaatregelen die aan exacte oorzaak- of gevolgtrajecten zijn toegewezen. |
| `path` | string | Exacte identificatiecode van het oorzaak- of gevolgtraject waartoe een barrière behoort. |
| `times` | array | Opgegeven tijdsgrenzen in strikt stijgende volgorde. Aangrenzende grenzen bakenen elk waarnemingsinterval van het signaal af. |
| `trajectories` | array | Opgegeven volledige cohorttrajecten door alle benoemde fasen, met behoud van de exacte knooppunttoewijzing en het aantal over het hele traject. |
| `vectors` | array | Opgegeven benoemde cartesische componenten met teken van één gemeenschappelijke grootheid, getekend op één euclidische schaal. |
| `flows` | array | Opgegeven materiaalstromen tussen accumulatievoorraden en expliciete modelgrenzen, elk aangeduid met de bijbehorende debietregelklep. |
| `polarity` | string | Opgegeven positieve of negatieve causale invloed. Bij een verandering van de bron verandert het doel in dezelfde of tegengestelde richting, terwijl de overige invloeden gelijk blijven. |
| `windowSize` | integer | Opgegeven aantal opeenvolgende waarnemingen in een terugkijkende berekening. |
| `window` | string | Opgegeven gemeenschappelijk waarnemingsbereik of tijdvenster voor gemeten uitwisselingen tussen gelijkwaardige deelnemers. |
| `windowDays` | integer | Opgegeven duur van het tijdvenster waarvoor een doel of toegestane hoeveelheid geldt, in hele dagen. |
| `terminals` | array | Opgegeven benoemde elektrische aansluitpunten van een weerstandsnetwerk. |
| `triangles` | array | Opgegeven samenstellingen van driehoeken in een driehoeksnet, elk met drie exacte knooppuntverwijzingen. |
| `resistors` | array | Opgegeven weerstanden met een identificatiecode, een positieve weerstandswaarde en de bijbehorende vastgelegde ondersteunde netwerkrollen. |
| `focalLength` | integer or number | Opgegeven brandpuntsafstand of afstand tot het projectievlak in een vastgelegd ideaal optisch model, uitgedrukt in de gemeenschappelijke lengte-eenheid. |
| `objectDistance` | number | Opgegeven afstand van het voorwerp tot het optische vlak van een ideale dunne lens. |
| `objectHeight` | number | Opgegeven hoogte van het voorwerp boven de optische as in de gemeenschappelijke lengte-eenheid van het lensmodel. |
| `exons` | array | Opgegeven genomische exonintervallen, of de exacte geordende verwijzingen van een transcript naar die intervallen. |
| `transcripts` | array | Opgegeven volledige isovormen met de exacte exons in de vastgelegde volgorde. |
| `strand` | string | Opgegeven genomische transcriptierichting, plus of min, volgens een expliciet vastgelegde coördinatenconventie. |
| `pressure` | integer or number | Opgegeven druk van de thermodynamische toestand. |
| `pressureUnit` | string | Exact vastgelegde eenheid voor de druk van de toestand. |
| `volume` | integer or number | Opgegeven fysiek volume. |
| `volumeUnit` | string | Exact vastgelegde eenheid voor het fysieke volume. |
| `compressionRatio` | integer or number | Opgegeven verhouding van het beginvolume tot het eindvolume van het gas bij compressie. |
| `heatPressureRatio` | integer or number | Opgegeven drukverhouding vóór en na een vastgelegde warmtetoevoer bij constant volume. |
| `policies` | array | Opgegeven alternatieve fragmenten van procesbeleid. |
| `activity` | object | Eén opgegeven actieve taak. |
| `completion` | object | Opgegeven normale vervolgtaak. |
| `handler` | object | Opgegeven voorwaardelijke taak voor gebeurtenisafhandeling. |
| `cancelActivity` | boolean | Of een vastgelegde gekoppelde gebeurtenis de bijbehorende activiteit beëindigt. |
| `pallet` | object | Opgegeven rechthoekig bruikbaar draagvlak. |
| `cartons` | array | Opgegeven rechthoekige verpakkingen met identificatiecode in één laag, met oorspronkelijke afmetingen, plaatsing in het vlak en oriëntatie. |
| `parameter` | number | Opgegeven dimensieloze parameter van een vastgelegde krommeconstructie. |
| `samplingRate` | integer or number | Opgegeven constant aantal monsters per tijdseenheid. |
| `frequency` | integer or number | Opgegeven aantal cycli per tijdseenheid. |
| `signals` | array | Opgegeven analytische signaalmodellen met identificatiecode. |
| `density` | integer or number | Opgegeven massa per volume-eenheid van een vastgelegd homogeen materiaal. |
| `densityUnit` | string | Exact vastgelegde eenheid voor massa per volume-eenheid. |
| `baseline` | integer or number | Opgegeven afstand tussen de optische middelpunten van de camera's in een vastgelegd stereomodel. |
| `backlog` | object | Opgegeven fase waarin items vóór een knelpunt wachten, met het bijbehorende label en het aantal wachtende items als geheel getal. |
| `constraint` | object | Opgegeven knelpunt waar een wachtrij doorheen gaat, met het bijbehorende label en de capaciteit per vastgelegde tijdseenheid. |
| `passed` | object | Opgegeven fase die items na een knelpunt bereiken, met het bijbehorende label en het aantal gepasseerde items als geheel getal. |
| `closed` | boolean | Of een opgegeven kanaal momenteel niets doorlaat en dus geen debiet heeft. |
| `tubes` | array | Buizen in één rek, elk gevuld tot de opgegeven waarde ten opzichte van de eigen streefwaarde. |
| `concluded` | boolean | Of een opgegeven proef of programma is beëindigd of nog loopt. |
| `concludedLabel` | string | Naam van de beëindigde status in de bewoordingen van het verzoek, opgegeven als ten minste één item is beëindigd. |
| `controls` | array | Benoemde veiligheidsvoorzieningen die samen één onderwerp overeind houden, elk met een aanduiding of de voorziening intact of doorgesneden is. |

## Opties

| Naam | Type | Betekenis |
| --- | --- | --- |
| `accent` | color | De enige accentkleur, ingevuld door het thema. |
| `accents` | colors | Eén accentkleur per kant of reeks, ingevuld door het thema. |
| `alignment` | choice | Gedeelde instelling voor tekstuitlijning. |
| `avatarShape` | choice | Gedeelde instelling voor de avatarvorm. |
| `borderWeight` | choice | Gedeelde instelling voor de dikte van de kaartrand. |
| `cardFill` | choice | Gedeelde instelling voor de kaartvulling. |
| `cardShape` | choice | Gedeelde instelling voor de hoekstraal van kaarten. |
| `colors` | choice | Gedeelde instelling voor één accentkleur of een kleur per item. |
| `columns` | number | Gedeelde instelling voor het aantal rasterkolommen. |
| `finish` | choice | Gedeelde instelling voor het materiaal. |
| `iconPaint` | choice | Gedeelde instelling voor de pictogramvulling. |
| `iconShape` | choice | Gedeelde instelling voor de vorm van de pictogrambadge. |
| `iconShell` | boolean | Gedeelde instelling voor de witte omlijsting rond de pictogrambadge. |
| `iconSize` | choice | Gedeelde instelling voor de grootte van de pictogrambadge. |
| `lineStyle` | choice | Gedeelde instelling voor het streeppatroon van verbindingslijnen. |
| `lineWeight` | choice | Gedeelde instelling voor de lijndikte. |
| `markerKind` | choice | Gedeelde instelling voor de mijlpaalmarkering. |
| `markerSize` | choice | Gedeelde instelling voor de grootte van de mijlpaalmarkering. |
| `palette` | colors | Gedeelde instelling voor het stijlpalet. |
| `shadow` | choice | Gedeelde instelling voor de kaartschaduw. |
| `spacing` | choice | Gedeelde instelling voor de tussenruimte. |
| `totals` | boolean | Of afgeleide totalen worden weergegeven. |
| `typography` | choice | Gedeelde instelling voor de typografische schaal. |
