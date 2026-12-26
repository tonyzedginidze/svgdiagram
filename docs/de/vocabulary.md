# Feld- und Optionsnamen

[Zur deutschen Anleitung](../de.md) · [Leitfaden für Beiträge](./contributing.md) · [Englisches Verzeichnis](../vocabulary.md)

Dieses Verzeichnis legt die Namen der Inhaltsfelder und Optionen für stabile Diagrammvorlagen fest. Ein Modell liest diese Namen in jedem Antwortschema. Auch bei der Entwicklung und Prüfung vieler verschiedener Vorlagen müssen sie eindeutig sein. Deshalb trägt derselbe Begriff überall denselben Namen.

Die folgenden Tabellen sind die deutsche Fassung des [englischen Verzeichnisses](../vocabulary.md), aus dem `designVocabularyIssues` die Vorgaben liest. Mit `npm run check -- <id>` rufst du das Prüfprogramm `node bin/svgdiagram.js check` auf. Die Prüfung schlägt fehl, wenn eine Vorlage einen unbekannten Namen oder einen für diesen Namen nicht aufgeführten Typ verwendet. Das gilt auch, wenn sie bei einer gemeinsamen Option mehr als die Beschriftung und den Standardwert ändert. Wie du eine Vorlage erstellst, erfährst du im [Leitfaden für Beiträge](./contributing.md).

## Regeln für die Benennung

- Jeder Name hat genau eine Bedeutung. Mehrere Typen sind nur dann zulässig, wenn dieselbe Angabe verschiedene Formen annehmen kann. So ist `value` eine Zahl, wenn der Wert maßstabsgetreu dargestellt wird, und Text, wenn der Wert in seiner ursprünglichen Schreibweise erscheint.
- Prüfe zuerst, ob es für den Begriff schon einen passenden Namen gibt. Nur wenn keiner zutrifft, ergänze den neuen Namen mitsamt Typ und Bedeutung in derselben Änderung wie die Vorlage, die ihn benötigt.
- Wähle für Überschriften, Namen und Beschriftungen das Feld, das der jeweiligen Funktion entspricht.
  - `title` ist die Überschrift einer Karte, eines Blocks oder des gesamten Diagramms.
  - `name` ist der Name einer eigenständigen Einheit, etwa einer Person, eines Tarifs, einer Option, einer Menge, einer Bahn oder einer Gruppe.
  - `label` ist die kurze Beschriftung eines grafischen Elements, das keine Karte ist, etwa eines Knotens, einer Kante, eines Balkens, eines Segments, eines Ereignisses, einer Kennzahl oder einer Achse.
- Erläuternder Text unter einer solchen Angabe heißt unabhängig von seiner Länge `description`. Die zulässige Länge bestimmen die Feldgrenze und die Eingabeanweisung. Kurze Erläuterungen, die als Liste unter einem Eintrag stehen, heißen `points`.
- Benenne ein Feld nach seiner Rolle in der Struktur. Wenn im Hauptbeispiel etwa Zielgruppen als Zweige und ein Kanal als Schlagwort erscheinen, heißen die Felder `branches` und `tag`. Die themenspezifischen Namen `audiences` und `channel` wären hier zu eng gefasst. Ein themenspezifischer Name passt nur bei Vorlagen mit festem Thema, etwa bei Bausteinen eines bestimmten Modells oder bei empfohlenen und zu vermeidenden Formulierungen.
- Eine Sammlung trägt den Plural der enthaltenen Elemente (`steps`, `nodes`, `stages`). Paare bekommen jeweils eigene Rollennamen (`pros` und `cons`, `dos` und `donts`). Die Überschrift einer Rolle oder Spalte heißt `<role>Label`, etwa `prosLabel` oder `statusLabel`.
- Die Grenzen eines Bereichs heißen `start` und `end`. Anfang und Ende einer Kante heißen `from` und `to` und verweisen auf die `id` der jeweiligen Knoten.
- Eine Variante aus einer festen Auswahl heißt `kind`. Eine Farbe mit inhaltlicher Bedeutung heißt `tone`. Ein Statustext steht in `status`, die zugehörige Farbe in `tone`.
- Übernimm die gemeinsamen Stiloptionen mit dem Spread-Operator unverändert aus `DESIGN_STYLE_OPTIONS`, `LINE_STYLE_OPTIONS`, `TIMELINE_STYLE_OPTIONS`, `GRID_STYLE_OPTIONS` und `PERSON_STYLE_OPTIONS`. Eine Vorlage darf nur die Beschriftung und den Standardwert anpassen. Die Beschriftung kann erklären, worauf die Option in dieser Vorlage wirkt, etwa `Sub-item markers` für die Markierungen von Unterpunkten. Ein anderer Standardwert kann dem Layout zugutekommen, etwa ein gestrichelter Pfad für eine kurvenreiche Roadmap. Die Tabelle [Optionen](#optionen) enthält auch die Optionen, die in keiner dieser gemeinsamen Gruppen vorkommen.

## Inhaltsfelder

| Name | Typ | Bedeutung |
| --- | --- | --- |
| `ab` | string | Beschriftung der Schnittmenge der ersten und zweiten Menge. |
| `aboveLabel` | string | Legendeneintrag für Markierungen oberhalb der vorgegebenen Bezugslinie, etwa „Verlustbringend“. |
| `absoluteColumn` | boolean | Gibt an, ob der angegebene Spaltenbezug beim Kopieren der Formel unverändert bleibt. |
| `absoluteRow` | boolean | Gibt an, ob der angegebene Zeilenbezug beim Kopieren der Formel unverändert bleibt. |
| `acceptanceNumber` | integer | Höchste Zahl beobachteter Fehler, die der vorgegebene Stichprobenplan bei der Annahmeprüfung zulässt. |
| `ac` | string | Beschriftung der Schnittmenge der ersten und dritten Menge. |
| `accessSide` | string | Der angegebenen Wand zugewandte Seite der Stellfläche. Von dieser Seite erstreckt sich die Wartungsfläche nach außen. |
| `accurateWithin` | number | Größter noch als genau geltender Abstand der mittleren Trefferlage einer Gruppe vom Zentrum, in der gemeinsamen Einheit. |
| `acquisitionCost` | number | Aufwand für die Gewinnung einer Kohorte, auf derselben Berechnungsgrundlage wie der spätere Deckungsbeitrag. |
| `active` | array | Angegebene Größen der in Bearbeitung befindlichen Elemente einer Gruppe, in der Reihenfolge des Arbeitsbeginns, mit je einer Markierung pro Element. |
| `activeCount` | integer | Zahl der belegten Einheiten einer Gruppe, als ganze Zahl bis höchstens `capacity`. |
| `actualCost` | number | Bis zum Stichtag aufgelaufene tatsächliche Kosten. |
| `actualCount` | integer | Tatsächlich erreichte ganzzahlige Menge auf derselben Messgrundlage wie der Planwert. |
| `added` | integer | In einem Zeitraum zum Arbeitsumfang hinzugekommene ganzzahlige Arbeitsmenge, der im selben Zeitraum erledigten Arbeit gegenübergestellt. |
| `adoptionPercent` | number | Anteil der vorgesehenen Nutzer oder Konten, die eine Funktion nutzen. 1 steht für 1 %. Fehlt der Wert, ist die Funktion noch nicht verfügbar. |
| `actualMass` | number | Gemessene Masse eines Päckchens oder Pakets. |
| `ad` | string | Beschriftung der Schnittmenge der ersten und vierten Menge. |
| `accounts` | array | Eindeutig gekennzeichnete Sachkonten, die in einem vollständigen, endlichen Satz von Buchungen vorkommen. |
| `accountId` | string | Eindeutiger Verweis auf das angegebene Sachkonto, auf dem gebucht wird. |
| `action` | string | Handlung der Person an einer Station der Customer Journey. |
| `actors` | array | Personen oder Clients, die das System in einem Kontextdiagramm nutzen. |
| `adapterVersion` | string | Eindeutiger Verweis auf die angegebene Adapterversion in einer Kombination gleichzeitig kompatibler Versionen. |
| `adapterVersions` | array | Vollständige Liste der Beschriftungen für die Achse der Adapterversionen. |
| `addressableCount` | integer | Anzahl der Datensätze aus dem Gesamtbestand, die nach der angegebenen Einteilung als bearbeitbar gelten. |
| `ageIndex` | integer | Mit 1 beginnender Index des Entwicklungsalters innerhalb einer Ursprungskohorte. |
| `ageMonths` | integer | Anzahl ganzer Monate, die ein Eintrag bereits besteht oder aussteht. |
| `ages` | array | Bisherige Bearbeitungsdauer jedes laufenden Vorgangs in ganzen Tagen, mit je einer Markierung in der Reihenfolge der Anfrage. |
| `agents` | array | Eindeutig gekennzeichnete Beteiligte, für die ein Modell der Ressourcenpräferenzen angegeben ist. |
| `ageRange` | object | Nach exaktem Alter ausgewähltes Intervall auf einer vorgegebenen gemeinsamen Altersachse. |
| `after` | object or string or number | Die Nachher-Seite eines Vergleichs oder der Nachher-Wert einer Zeile. Bei maßstabsgetreuer Darstellung ist der Wert eine Zahl. |
| `afterLabel` | string | Bezeichnung der Nachher-Seite in der Legende eines Vorher-nachher-Diagramms. |
| `aisle` | integer | Nummer eines Lagergangs, beginnend bei 1. |
| `aisleClearance` | integer | Angegebener Abstand von der Front der geschlossenen Schublade bis zur Begrenzung des Freiraums in Auszugsrichtung. |
| `aisles` | integer | Anzahl paralleler Lagergänge. |
| `aisleSpacing` | number | Abstand zwischen den Mittellinien benachbarter Lagergänge in Metern. |
| `alignedLabel` | string | Legendeneintrag für eine ausgerichtete Markierung, etwa „Ausgerichtet“ in der Sprache der Anfrage. |
| `aliveThrough` | integer | Letztes angegebenes Jahr, in dem eine Person nachweislich noch lebte, falls kein Todesjahr angegeben ist. |
| `allocations` | array | Eindeutig gekennzeichnete Anteile eines vollständigen Ressourcenpakets, die Beteiligten oder Gruppen von Initiativen zugeordnet sind. |
| `alternatePath` | array | Exakte Folge der Wegpunkte auf der Alternativroute zwischen den gemeinsamen Endpunkten beider Routen. |
| `alternatives` | array | Geordnete Folgen eindeutiger Symbolverweise, die sich innerhalb einer angegebenen Grammatikregel gegenseitig ausschließen. |
| `angleUnit` | string | Angegebene Einheit einer Winkelgröße. |
| `annualDemand` | number | Erwarteter Jahresverbrauch in Bestandseinheiten. |
| `answer` | string | Antwort auf der Kante, die zu einem Knoten im Entscheidungsbaum führt. |
| `answerSeconds` | number | Angestrebte maximale Wartezeit in Sekunden bis zur Beantwortung einer Kontaktanfrage. |
| `appliedLoads` | array | Angegebene Lasten mit genauen Angriffspunkten oder Aufstandsflächen im festgelegten statischen Modell. |
| `area` | number | Angegebene Fläche eines Geschosses oder einer Raumeinheit in der gemeinsamen Flächeneinheit. |
| `arrival` | integer or number | Angegebener Ankunftszeitpunkt eines Eintrags auf einer gemeinsamen Zeitskala. |
| `arrivalRate` | integer or number | Angegebene Menge eingehender Arbeit je festgelegter Zeiteinheit in einem Warteschlangenmodell. |
| `arrivals` | array | Angegebene Ankunftszeiten der Einträge einer Bahn auf einer gemeinsamen Uhrzeitskala desselben Tages. |
| `aspect` | string | Merkmal, das in einer Zeile des Vorher-nachher-Vergleichs betrachtet wird. |
| `artboard` | object | Angegebene Begrenzungen der zweidimensionalen Zeichenfläche. |
| `assemblies` | array | Eindeutig gekennzeichnete Unterbaugruppen und ihre benötigten Stückzahlen pro fertiger Baugruppe. |
| `assemblyId` | string | Eindeutiger Verweis auf eine angegebene Baugruppe oder Unterbaugruppe. |
| `assessments` | array | Jeweils eindeutige Beurteilung der Eignung oder Einsatzbereitschaft für jede Kombination aus Rolle und Kandidat. |
| `asset` | object | Eindeutig gekennzeichnete Ausgangsgrafik mit ihren geometrischen Abmessungen. |
| `assets` | array | Finanzanlagen, die einem Portfolio für denselben Anlagehorizont zur Verfügung stehen. |
| `assignedSeats` | integer | Anzahl der Arbeitsplätze in einer Tischgruppe, die einem Team zugewiesen sind. |
| `asOf` | string | Uhrzeit der Statusaufnahme im 24-Stunden-Format `HH:MM`. |
| `attributes` | array | Merkmale, anhand derer die Optionen verglichen werden. |
| `atoms` | array | Eindeutig gekennzeichnete Atome in einem vorgegebenen endlichen Lewis-Modell. |
| `atRiskLabel` | string | Legendeneintrag für Teile, die aufgrund ihrer Abhängigkeit von einem instabilen Teil als gefährdet gelten, etwa „Fällt mit aus“. |
| `atRiskTimes` | array | Streng aufsteigende Zeitpunkte ab 0, an denen die Zeitachse der Überlebenskurve markiert wird. Für jeden Zeitpunkt steht die berechnete Größe der noch unter Risiko stehenden Gruppe in einer Tabelle. |
| `audience` | string | Zielgruppe eines Plans oder einer dargestellten Dienstleistung. |
| `averageAssets` | number | Durchschnittliche Bilanzsumme im Berichtszeitraum. |
| `averageEquity` | number | Durchschnittliches Eigenkapital im Berichtszeitraum, bezogen auf denselben Eigentümerkreis wie der Jahresüberschuss. |
| `axis` | object | Einzige benannte Achse eines Spektrums mit Beschriftung sowie unterem und oberem Ende. |
| `averageLabel` | string | Überschrift einer Zeile oder Beschriftung einer Markierung für einen berechneten Durchschnitt. |
| `backLabel` | string | Bezeichnung der hinteren Reihe eines zweireihigen Layouts mit bewusst zurückgestellten Einträgen, etwa „Aufgeschoben“. |
| `backstage` | string | Für den Kunden unsichtbare Serviceaktivität an einer Station der Customer Journey. |
| `ballots` | array | Unterschiedliche Stimmzettel mit Rangfolge und der jeweils angegebenen Anzahl. |
| `bands` | array | Mengenbereiche für eine nutzungsabhängig abgerechnete Größe. |
| `bandwidth` | number or integer | Halbe Breite des Trägerintervalls des Glättungskerns im angegebenen Dichtemodell, in der Einheit der Beobachtungsachse. |
| `bankTransactions` | array | Angegebene Kontoauszugsposten einschließlich ausdrücklich bekannter Zuordnungen zu Abstimmungsgruppen, sofern vorhanden. |
| `bars` | array | Balken oder Säulen eines Balken- oder Säulendiagramms. |
| `base` | number | Vorgegebenes Ergebnis des Basisfalls, von dem aus die Ausschläge der Sensitivitätsanalyse gemessen werden. |
| `baseCharge` | integer | Fester Geldbetrag, der vor Anwendung der gestaffelten Nutzungstarife anfällt. |
| `baseLabel` | string | Überschrift für den Basisfall einer Sensitivitätsanalyse, etwa „Basisfall“. |
| `baselineCount` | integer | Anzahl der anfänglichen Messungen, aus denen die Referenzgrenzen des Prozesses geschätzt werden. |
| `basket` | string | Eindeutige Kennung des Warenkorbs eines erfassten Einkaufs. |
| `baskets` | array | Benannte Warenkörbe oder Kassenbons mit gemeinsam gekauften Produkten. |
| `bay` | integer | Nummer des Entnahmeplatzes, vom vorderen Quergang aus mit 1 beginnend gezählt. |
| `bays` | integer | Anzahl gleichartiger Arbeits- oder Lagerplätze entlang einer Reihe oder eines Gangs. |
| `baySpacing` | number | Abstand zwischen aufeinanderfolgenden Entnahmeplätzen in Metern. |
| `benefit` | integer | Dem ausgewählten Projekt zurechenbarer Nutzen in ganzen Einheiten, der sich mit dem Nutzen weiterer Projekte addieren lässt. |
| `benefitUnit` | string | Gemeinsame Einheit für den summierbaren Nutzen der Projekte. |
| `better` | string | Vorgegebene günstige Richtung einer Kennzahl, also höhere (`higher`) oder niedrigere (`lower`) Werte. |
| `ball` | object | Position des Balls, die in der angegebenen Momentaufnahme der Spielfeldaufstellung als Bezugspunkt in Richtung Tor dient. |
| `basis` | string | Gibt an, ob das Diagramm absolute Beträge oder Prozentanteile eines Ganzen zeigt. |
| `bearing` | integer | Angegebener Winkel der Windherkunft in Grad, im Uhrzeigersinn in einer festgelegten Nord-Ost-Ebene gemessen. Bei Windstille ist ausdrücklich `null` anzugeben. |
| `bids` | array | Eindeutig gekennzeichnete Gebote im Auftragsbuch für die Zuteilung, jeweils mit Preis und Menge. |
| `billedQuantity` | integer | In der zugeordneten Rechnungsposition berechnete Menge in ganzen Einheiten. |
| `billedUnitPrice` | number | In der zugeordneten Rechnungsposition berechneter Preis je Einheit. |
| `bleed` | number | Angegebener Beschnitt, um den die Druckvorlage auf jeder Seite über das Endformat hinausragt. |
| `bonds` | array | Eindeutig gekennzeichnete Bindungen zwischen genau bezeichneten Atomen eines vorgegebenen endlichen Modells. |
| `boats` | array | Als vertäute Boote an einem vorgegebenen Bezugspegel dargestellte Elemente. Die Lage jedes Boots relativ zum Pegel ergibt sich aus dem jeweils angegebenen Wert. |
| `both` | integer | Anzahl der Elemente, die bei einer Momentaufnahme zweier Mengen genau diesen beiden Mengen angehören. |
| `backgroundTint` | integer or number | Angegebener Anteil einer bestimmten Druckfarbe im Hintergrund. |
| `bc` | string | Beschriftung der Schnittmenge der zweiten und dritten Menge. |
| `before` | object or string or number | Die Vorher-Seite eines Vergleichs oder der Vorher-Wert einer Zeile. Bei maßstabsgetreuer Darstellung ist der Wert eine Zahl. |
| `beforeLabel` | string | Bezeichnung der Vorher-Seite in der Legende eines Vorher-nachher-Diagramms. |
| `belowLabel` | string | Legendeneintrag für Markierungen auf oder unterhalb der vorgegebenen Bezugslinie, etwa „Bei diesem Preis profitabel“. |
| `bestFor` | string | Angabe, wann sich eine Option besonders gut eignet. |
| `billingMode` | string | Verfahren zur Abrechnung der Nutzungsstufen. |
| `birthAssignment` | string | Ausdrückliche Angabe zur Geschlechtszuweisung bei der Geburt, einschließlich der Angabe, dass keine Zuweisung erfolgte. |
| `birthYear` | integer | Angegebenes Geburtsjahr einer Person nach dem gregorianischen Kalender. |
| `bins` | array | Angegebene Zahlenintervalle mit der jeweiligen Anzahl von Beobachtungen. |
| `binWidth` | integer | Breite jedes Intervalls einer in gleich breite Klassen eingeteilten Verteilung. |
| `booked` | number | Wert der abgeschlossenen Aufträge in der angegebenen Währung und für den Berichtszeitraum. |
| `bottomHeight` | integer | Angegebene Höhe der Unterkante einer senkrechten Anzeige. |
| `breakdown` | array | Angegebene Unterteile eines einzeln aufgeschlüsselten Anteils am Ganzen. Ihre Summe muss genau diesem Anteil entsprechen. |
| `breakdownOf` | string | Exakte Beschriftung des Anteils am Ganzen, der weiter aufgeschlüsselt wird. |
| `breakers` | array | Stromkreise eines Sicherungsverteilers in nummerierter Reihenfolge, jeweils mit angegebener Last im Verhältnis zur eigenen Belastungsgrenze und der Angabe, ob die Sicherung ausgelöst hat. |
| `bits` | string | Exakte Kombination der Eingangsbits in der festgelegten Reihenfolge der booleschen Variablen. |
| `block` | string | Festes Feld eines Canvas, in das ein Eintrag gehört. |
| `blockers` | array | Hindernisse, die gemeinsam eine Barriere bilden. Jedes entspricht einer von unten nach oben eingezeichneten Mauerschicht. |
| `blockersLabel` | string | Bezeichnung der aus den Hindernissen gebildeten Barriere als gemeinsame Überschrift. |
| `blocks` | array | Beschriftete Felder eines Canvas mit den jeweiligen Stichpunkten oder feste Bestandteile eines benannten Modells. |
| `boardSize` | integer | Angegebene Anzahl der Schnittpunkte je Achse eines vollständigen, endlichen Spielbretts. |
| `borderWidth` | integer or number | Angegebene Rahmenstärke der Ausgangsgrafik in der festgelegten Koordinateneinheit. |
| `bottomLeft` | string | Beschriftung des Quadranten unten links. |
| `bottomRight` | string | Beschriftung des Quadranten unten rechts. |
| `bottom` | integer or number | Angegebener Abstand vom unteren Rand der Ausgangsgrafik nach innen, in der festgelegten Koordinateneinheit. |
| `boundary` | object | Äußerste Gruppe, in der alle anderen Gruppen liegen. |
| `boxes` | array | Positionierte Grundflächen undurchsichtiger Rechtecke mit genauer Hierarchie der übergeordneten Kontexte und den ursprünglichen Stapelebenen. |
| `branches` | array | Zweige, die vom zentralen Thema ausgehen. |
| `branchLabel` | string | Überschrift über den Namen der Zweige. |
| `budget` | integer or number | Vorgegebene Ausgabenobergrenze für ein Paket, ein infrage kommendes Angebot oder ein Verzeichnis von Verpflichtungen, in der festgelegten Betragseinheit. |
| `buffers` | array | Angegebene Sicherheitspuffer mit jeweiligem Spielraum und der darauf wirkenden Belastung, beide in derselben Einheit. |
| `buffer` | integer | Für einen Plan oder eine Einführung vorgesehene Reserve in ganzen Einheiten. |
| `bufferUsed` | integer | Bis zu einem Kontrollpunkt in Anspruch genommene Reserve in ganzen Einheiten. |
| `buckets` | array | Begrenzte Stufen, auf die ein angegebener Betrag streng nach Priorität verteilt wird. Jede Stufe nimmt bis zu ihrer Kapazitätsgrenze auf, erst dann fließt der Rest in die nächste. |
| `cabinetDepth` | integer | Angegebener Abstand von der Schrankrückseite zur geschlossenen Front entlang der Auszugsachse einer Schublade. |
| `calendars` | array | Eindeutig gekennzeichnete Kalender mit genauen Angaben zu den Wochentagen, die üblicherweise mitzählen. |
| `callouts` | array | Beschriftungen mit Verweisen auf einzelne Teile des dargestellten Gegenstands. |
| `candidateLabel` | string | Überschrift der Spalte mit den Kandidaten. |
| `candidates` | array | Wahlmöglichkeiten bei einer Entscheidung nach Punktzahl oder Rangfolge. |
| `candidateStarts` | array | Zwei vorgegebene, beschriftete Startpositionen der verschiebbaren Aufgabe im Vergleich. |
| `capitalCall` | number | Kapital, das Anleger im angegebenen Zeitraum in einen Fonds eingezahlt haben. |
| `cards` | array | Karten eines Kartenlayouts. |
| `capacity` | integer or number | Ausdrücklich angegebene verfügbare Menge einer Ressource auf derselben Bezugsgrundlage wie die Verpflichtungen. |
| `capacityLabel` | string | Überschrift für die ausdrücklich angegebene verfügbare Ressourcenmenge. |
| `cars` | array | Benannte Aufzugskabinen oder Aufzugsgruppen mit genauer Angabe der jeweils bedienten Stockwerke. |
| `cartonLength` | number | Angegebene Länge der Kartongrundfläche in Längsrichtung der Palette. |
| `cartonWidth` | number | Angegebene Breite der Kartongrundfläche quer zur Palette. |
| `cashFlows` | array | Datierte Ein- oder Auszahlungen, die Investitionsprojekten zugeordnet sind. |
| `cashReceived` | number | Im angegebenen Zeitraum tatsächlich eingegangene Zahlungen für den genannten Vertrag oder die gesamte Abrechnung. |
| `caught` | integer | Zahl der erfassten Einheiten, die ein Sicherheitsnetz, eine Kontrolle oder eine Regelung abgefangen hat. Der ganzzahlige Wert steht neben der Zahl der Einheiten, die durch die Lücken gelangt sind. |
| `ceiling` | number | Grenzwert der modellierten Wirkung eines Kanals bei Sättigung. |
| `censored` | integer | Anzahl der Personen, deren Beobachtung im angegebenen Alter endet, ohne dass ein Ereignis beobachtet wurde. |
| `centerSeats` | integer | Anzahl der Sitzplätze im mittleren Block einer Reihe. |
| `challenges` | array | Angegebene Einwände gegen jeweils genau bezeichnete stützende Gründe und die Antworten auf diese Einwände. |
| `changeLabel` | string | Überschrift für die berechnete Veränderung gegenüber dem vorangegangenen Zeitraum, etwa „Gegenüber Juli“. |
| `channels` | array | Benannte Medienkanäle mit Ausgaben und Parametern der modellierten Wirkung. |
| `cheap` | number | Anteil der Befragten, die einen bestimmten Preis günstig oder zu günstig finden. |
| `checkpoints` | array | Erfasste Kontrollpunkte, etwa Sicherungskopien für eine Wiederherstellung, datierte Statusaufnahmen oder datierte Prognosezeiträume. |
| `choice` | string | Entscheidungsalternative, zu der ein Ergebnis gehört. |
| `choices` | array | Angegebene kategoriale Alternativen mit eindeutiger Zuordnung zu benannten Dimensionen. |
| `claim` | string | Vorgegebene zentrale These, die im Argumentationsdiagramm untersucht wird. |
| `claims` | array | Angegebene unabhängige Schadenfälle, die nach derselben Regel je Schadenereignis bewertet werden. |
| `classes` | array | Benannte Ticketklassen mit den jeweiligen Nennwerten. |
| `clientVersion` | string | Eindeutiger Verweis auf die angegebene Clientversion in einer Kombination gleichzeitig kompatibler Versionen. |
| `clientVersions` | array | Vollständige Liste der Beschriftungen für die Achse der Clientversionen. |
| `cliffMonths` | integer | Anzahl der Dienstmonate bis zum erstmaligen Erwerb unverfallbarer Ansprüche. |
| `closePrice` | number | Angegebener Schlusskurs einer beobachteten Handelssitzung. |
| `closures` | array | Angegebene Ausnahmetage, an denen die regulär vorgesehene Arbeit ruht. |
| `cohort` | string | Eindeutige Zuordnung einer Beobachtung zu ihrer Kohorte. |
| `color` | string | Tatsächliche Farbe eines Materials oder einer Zutat im Schnittbild als sechsstelliger Hex-Farbwert. |
| `combinations` | array | Benannte Kombinationen aus genau einer der angegebenen Wahlmöglichkeiten je kategorialer Dimension. |
| `completed` | integer | In einem Zeitraum erledigte ganzzahlige Arbeitsmenge, die von der noch offenen Arbeit abgezogen wird. |
| `commissionPercent` | number | Provisionssatz für zusätzliche Verkäufe in Prozent des Auftragsvolumens, das innerhalb einer Stufe angerechnet wird. |
| `commitments` | array | Angegebener geplanter Ressourcenbedarf. Er kann die Kapazität teilweise ungenutzt lassen oder überschreiten. |
| `compartments` | array | Gleich große Fächer eines Behälters mit festen Abmessungen in der angegebenen Reihenfolge. Die angegebene Menge je Fach wird in abzählbaren Einheiten dargestellt. |
| `capInsets` | object | Angegebene Randabstände in den Koordinaten der Ausgangsgrafik, die feste Eckbereiche und je Achse ein mittleres dehnbares Band bestimmen. |
| `categories` | array | Geordnete Beschriftungen entlang der Kategorieachse eines Diagramms oder gruppierte Ursachenzweige. |
| `category` | string | Kategorie als kleine Überschrift über einer Karte oder eindeutiger Verweis auf die Kategorie einer gezählten Ursache. |
| `cells` | array | Zellen eines Rasters, jeweils durch `row` und `column` positioniert. |
| `children` | array | Angegebene Zuordnungen der Kinder in ihrer ursprünglichen Reihenfolge. |
| `chromosomes` | array | Eindeutig gekennzeichnete Datensätze zu homologen Chromosomen mit Zentromer in einem vollständigen beispielhaften Chromosomensatz. |
| `clauses` | array | Angegebene Regeln einer Token-Grammatik in ihrer Reihenfolge, jeweils mit unveränderten alternativen Folgen und Grenzen für die Häufigkeit des Auftretens. |
| `classLabels` | object | Optionale vollständige Übersetzungen der festen Klassen eines Klassifikationsdiagramms. |
| `cliffLabel` | string | Überschrift für die Grenze, an der ein geordneter Zustand abrupt in einen ungeordneten kippen kann, etwa „Kipppunkt der Selbstzufriedenheit“. |
| `causes` | array | Ursachen in einer Ursache-Wirkungs-Analyse, nach Kategorien gruppiert oder mit genauen Pfaden zu einem Kontrollverlust. |
| `center` | string | Beschriftung in der Mitte eines Rings, einer Überlappung oder eines Bereichs für einen Änderungsvorschlag. |
| `cd` | string | Beschriftung der Schnittmenge der dritten und vierten Menge. |
| `centerLabel` | string | Überschrift, die den Inhalt von `center` bezeichnet, etwa ein gemeinsames Ziel. |
| `championLabel` | string | Überschrift mit dem Titel des Gesamtsiegers eines K.-o.-Turniers, etwa „Meister“. |
| `change` | string | Angegebene Veränderung einer Kennzahl in ihrer ursprünglichen Schreibweise. |
| `changeovers` | array | Angegebene richtungsabhängige Rüstzeiten zwischen genau bezeichneten Betriebszuständen. |
| `changes` | array | Zeilen eines Vorher-nachher-Vergleichs. |
| `attacks` | array | Angegebene Folge musikalischer Toneinsätze mit Dauern in der festgelegten Zählzeiteinheit. |
| `barres` | array | Angegebene Griffe, bei denen ein Finger genau bezeichnete Instrumentensaiten an einem Bund überspannt. |
| `baseId` | string | Eindeutig bezeichnete Ausgangsfläche, an der sich die festgelegte Faltrichtung des Polyeders orientiert. |
| `characteristics` | array | Angegebene technische Merkmale, deren Beziehungen und paarweise Korrelationen dargestellt werden. |
| `characteristicId` | string | Eindeutiger Verweis auf ein angegebenes technisches Merkmal. |
| `characteristicIds` | array | Eindeutige Verweise auf die angegebenen technischen Merkmale eines ungeordneten Korrelationspaars. |
| `check` | object | Entscheidung, zu der ein Ablauf bei einem erneuten Versuch zurückkehrt. |
| `checked` | boolean | Gibt an, ob eine Aufgabe erledigt ist. |
| `chasm` | string | Hinweis zur Lücke zwischen frühen Anwendern und der frühen Mehrheit in einer Adoptionskurve. |
| `chip` | string | Kurzer Text auf der Plakette eines Schritts. |
| `chipKind` | string | Art des Inhalts der Plakette eines Schritts. |
| `code` | string | Kurzcode einer Markierung aus genau einem Buchstaben oder einer Ziffer, der auf einen Eintrag in `codes` verweist. |
| `codes` | array | Legende eines codierten Rasters mit jedem Code und seiner Bedeutung. |
| `cohorts` | array | Gruppen mit gemeinsamem Startzeitpunkt, jeweils mit ihrer anfänglichen Mitgliederzahl und der Zahl der in jedem späteren Zeitraum verbliebenen Mitglieder. |
| `colorants` | array | Vollständiger Satz eindeutig gekennzeichneter Druckfarbenkomponenten nach dem festgelegten Farbseparationsmodell. |
| `column` | integer or string | Spalte einer Zelle, je nach Vorgabe ein bei 0 beginnender Index oder eine exakt angegebene Spaltenkennung. |
| `committed` | number | Zusätzliches verbindlich zugesagtes Geschäftsvolumen in der Vertriebspipeline, ohne die bereits abgeschlossenen Aufträge. |
| `comparisonLabel` | string | Exakter Anzeigename der angegebenen Vergleichsgruppe oder Vergleichsreihe. |
| `comparisonValue` | number | Angegebener Wert der Vergleichsgröße zum selben Zeitpunkt und auf derselben Beobachtungsgrundlage. |
| `componentUses` | array | Angegebener Bedarf an Komponenten pro Exemplar der jeweiligen gekennzeichneten Unterbaugruppe. |
| `containers` | array | Eindeutig gekennzeichnete Container mit Stapellage, Stapelposition und Entladeziel. |
| `contracts` | array | Benannte Geschäftsverträge mit Kündigungs- und Verlängerungsterminen. |
| `contribution` | number | Angegebener Deckungsbeitrag des Produkts nach Abzug der variablen Kosten, in derselben Geldeinheit wie der Umsatz. |
| `controlCount` | integer | Gesamtzahl der beobachteten Versuchspersonen in der Kontrollgruppe eines Experiments. |
| `controlSuccesses` | integer | Anzahl der beobachteten Conversions in der Kontrollgruppe. |
| `coreRadius` | number | Angegebener Außenradius des Kerns unterhalb des aufgewickelten Materials. |
| `correlation` | number | Korrelationskoeffizient der Renditen der beiden angegebenen Finanzanlagen. |
| `cost` | integer or number | Benötigte Investition für ein unteilbares Projekt oder vergleichbarer Gesamtbetrag eines angegebenen Angebots. |
| `costCells` | array | Vollständige Kostenangaben für alle ausdrücklich gekennzeichneten Kombinationen aus Szenario und Option. |
| `courses` | array | Eindeutig gekennzeichnete, im Ausschnitt dargestellte Maschenreihen in der festgelegten Reihenfolge. |
| `columnAxis` | string | Beschriftung der Spaltenachse. |
| `columns` | array | Spalten einer Tabelle oder eines Rasters. |
| `components` | array | Teile einer Baugruppe oder innerhalb einer Schicht aufgeführte Bestandteile. |
| `coefficients` | array | Angegebene lineare Koeffizienten in der genauen Reihenfolge der benannten X- und Y-Variablen. |
| `conclusion` | object | Schlussfolgerung aus einer Teilmenge der angegebenen Knoten mit Beschriftung und zugehörigen Knoten in der Reihenfolge des Kreislaufs. |
| `constraints` | array | Angegebene benannte lineare Ungleichungen, die einen kontinuierlichen zulässigen Bereich festlegen. |
| `contours` | array | Eindeutig gekennzeichnete geschlossene Zielkonturen in einem ausdrücklich festgelegten räumlichen Modell. |
| `cons` | array | Gegenargumente. |
| `consLabel` | string | Überschrift über den Gegenargumenten. |
| `consumers` | array | Knoten, die Daten von einer zentralen Verteilstelle lesen. |
| `contenderLabel` | string | Überschrift für die Gruppe, die um eine feste Zahl von Plätzen konkurriert, etwa „Kandidaten“ oder „Artikel (SKUs)“. |
| `contenders` | array | Exakt angegebene Namen der Kandidaten, die um die in `capacity` festgelegte Zahl von Plätzen konkurrieren. Die in der Anfrage bereits ausgewählten Kandidaten stehen zuerst. |
| `continuation` | array | Schritte nach einer erfolgreichen Prüfung in einer Wiederholungsschleife. |
| `condition` | string | Angegebener Phänotyp, dessen beobachteter Status für alle Personen anhand derselben Legende dargestellt wird. |
| `consultandId` | string | Eindeutiger Verweis auf die angegebene ratsuchende Person. |
| `count` | integer | Anzahl der angegebenen Beobachtungen oder Mitglieder in einem Intervall, einer Kohorte, einer Kategorienkombination oder einem vollständigen Verlauf. Je nach Modell auch die Anzahl der Einheiten in einer vollständigen Aufteilung von hundert Einheiten, der ausdrücklich angegebenen Marken an einer Stelle eines Petrinetzes, der gemeinsamen Elektronenpaare einer angegebenen Lewis-Bindung oder der aufeinanderfolgenden Symbole, die eine festgelegte Operation einliest oder ausgibt. |
| `countLabel` | string | Überschrift über den angegebenen Zählwerten, etwa der anfänglichen Mitgliederzahl neben den Kohortenzeilen. |
| `counts` | array | Angegebene Beobachtungszahlen in aufeinanderfolgenden, gleich breiten Intervallen einer Verteilung. |
| `cutoff` | integer | Spätester noch berücksichtigter Annahmezeitpunkt für eine festgelegte Abfahrt, gemessen ab Beginn. |
| `days` | number | Anzahl der im aktuellen Zustand vergangenen Tage. |
| `deadline` | integer | Spätester vorgegebener Zeitpunkt ab Beginn, bis zu dem alle nach dem festgelegten Modell erforderlichen Aufgaben abgeschlossen sein müssen. |
| `deals` | array | Abgeschlossene Verkäufe in zeitlicher Reihenfolge, die demselben Provisionszeitraum zugerechnet werden. |
| `defectPercentages` | array | Vorgegebene Fehleranteile der Grundgesamtheit in Prozent auf der Skala von 0 bis 100 für eine feste Stichprobenregel. |
| `deliverySite` | object | Angegebene Koordinaten und Beschriftung des endgültigen Lieferziels. |
| `demand` | integer | Erwartete Nachfrage von Einzelgästen in Buchungseinheiten für einen Zeitraum der Kapazitätsplanung. |
| `peakDemand` | number | Prognostizierte Spitzenlast, die eine Ressource tragen muss, in derselben Einheit wie `capacity`. |
| `demandLabel` | string | Überschrift für die durch die angegebenen Spitzenwerte gemessene Größe, etwa „Prognostizierter Spitzenbedarf“. |
| `devices` | array | Installierte Geräte mit ihren Positionen im Rack und ihrer elektrischen Last. |
| `dimensionUnit` | string | Gemeinsame Längeneinheit für die Außenmaße von Paketen. |
| `directDistance` | number | Angegebene Entfernung vom Ausgangsort zur Empfangsstelle auf dem direkten Weg. |
| `dispatches` | array | Benannte Abfahrten mit den jeweiligen Annahmeschlusszeiten auf einer gemeinsamen Zeitskala. |
| `displayDistance` | integer | Angegebene horizontale Position der Anzeige auf einer gemeinsamen Achse der Schnittansicht. |
| `displayPlane` | object | Angegebene Positionen und vertikale Grenzen einer Anzeige im Schnitt entlang der Sichtlinie. |
| `distance` | integer | Angegebener Rückverweis in Bytes ab der aktuellen Ausgabeposition in einem festgelegten Decodiermodell mit Literalen und Kopieranweisungen. |
| `densityModel` | string | Ausdrücklich vorgegebenes mathematisches Glättungsmodell, getrennt von den Beobachtungswerten und einer daraus geschätzten Verteilung der Grundgesamtheit. |
| `correlations` | array | Angegebene qualitative Korrelationen zwischen genau bezeichneten Paaren technischer Merkmale. |
| `coverage` | string | Ausdrückliche Angabe zur Vollständigkeit der gelieferten Beobachtungen und gegebenenfalls zum Anfangszustand. |
| `crossings` | array | Angegebene einzelne Über- und Unterkreuzungen von Strängen in der Reihenfolge der Vorlage. |
| `crossoverLabel` | string | Beschriftung des ersten Zeitraums, in dem der berechnete Wertzuwachs die Summe der Einzahlungen erreicht, etwa „Wertzuwachs holt Einzahlungen ein“. |
| `criteria` | array | Kriterien, nach denen Kandidaten oder Optionen bewertet werden. |
| `critical` | number | Vorgegebener Füllstand, bei dem ein sich füllender Speicher instabil wird, auf derselben Skala wie sein Inhalt. |
| `currentLabel` | string | Bezeichnung der angegebenen aktuellen oder bewerteten Werte, etwa der Ist-Markierung in einer Reifegradlegende. |
| `currentLevel` | string | Exakte Bezeichnung der angegebenen Stufe, auf der ein Element derzeit eingestuft ist. |
| `currentStage` | string | Exakter Titel der Station, die auf einer vorgegebenen Customer Journey erreicht wurde. |
| `currentMarker` | object | Genaue aktuelle Stufe und die Beschriftung, die sie kennzeichnet. |
| `cta` | string | Text des Handlungsaufrufs einer Preisstufe. |
| `cycles` | array | Aufeinanderfolgende Verbesserungszyklen in zeitlicher Reihenfolge mit Zeitraum, erreichtem Niveau und dem Standard, der dieses Niveau sicherte. |
| `customerNeeds` | array | Angegebene Kundenbedürfnisse mit ausdrücklicher Gewichtung ihrer relativen Bedeutung. |
| `cut` | object | Vorgegebenes Polygon für einen Schnitt durch alle Lagen im Koordinatensystem des fertig gefalteten Blatts. |
| `dataType` | string | Typ eines Datenfeldes in der angegebenen Schreibweise, etwa `uuid`, `text` oder `timestamp`. |
| `date` | string | Zeitpunkt eines Ereignisses in der angegebenen Schreibweise. |
| `dateLabel` | string | Überschrift der Datumsspalte. |
| `delta` | number | Veränderung einer Kennzahl. |
| `deltaUnit` | string | Einheit der Veränderung einer Kennzahl. |
| `department` | string | Abteilung, zu der ein Mitglied gehört. |
| `deathYear` | integer | Angegebenes Todesjahr einer Person nach dem gregorianischen Kalender. |
| `delay` | string | Angegebene Verspätung eines verzögerten Eintrags in der ursprünglichen Schreibweise, etwa „2 wk“ für zwei Wochen. |
| `deceased` | boolean | Ausdrückliche Angabe, ob eine Person verstorben ist. |
| `departure` | number | Angegebener Abgangszeitpunkt eines zugeordneten Eintrags auf einer gemeinsamen Zeitskala. |
| `departments` | array | Abteilungen, die einer Führungskraft unterstehen. |
| `denominators` | array | Angegebene Gesamtzahlen, die den indizierten Zählern oder Kategorien jeweils einzeln zugeordnet sind. |
| `denominator` | integer | Angegebene Gesamtzahl der Einheiten als Bezugsgröße eines exakten Anteils. Ein ausdrücklich gesetztes `null` bedeutet, dass die Gesamtzahl unbekannt ist. |
| `description` | string | Erläuternder Text unter einer Überschrift, einem Namen oder einer Beschriftung. |
| `depth` | integer or number | Angegebene horizontale Ausdehnung entlang der zweiten Achse des Grundrisses eines Raums oder der Stellfläche eines Möbelstücks. |
| `destination` | object | Angegebene Zielposition eines Eintrags mit `x` und `y` auf denselben Achsen wie seine aktuelle Position. |
| `detailLabel` | string | Überschrift für den Teil des gemeinsamen Themas, den jeder Zweig individuell anpasst. |
| `detractorsLabel` | string | Übersetzte Bezeichnung der Kritiker beim Net Promoter Score, die 0 bis 6 Punkte vergeben. |
| `dimensions` | array | Benannte kategoriale Faktoren mit ihren angegebenen Alternativen. |
| `direction` | string | Richtung einer Veränderung oder eines Abzweigs. Eine Kennzahl steigt (`up`), fällt (`down`) oder bleibt gleich (`unchanged`). Ein Teilstrom zweigt nach oben (`up`) oder unten (`down`) ab. |
| `downLabel` | string | Bezeichnung der angegebenen Klasse von Teilströmen, die nach unten vom Hauptstrom abzweigen. |
| `distanceFromStart` | number | Angegebene Entfernung einer Haltestelle von der ersten Haltestelle entlang ihrer Linie in `distanceUnit`. Für die erste Haltestelle gilt 0. |
| `distanceUnit` | string | Gemeinsame Einheit der angegebenen Streckenlängen. |
| `distribution` | number | Im Berichtszeitraum an die Fondsanleger ausgezahlter Geldbetrag. |
| `doLabel` | string | Überschrift über den empfohlenen Handlungen. |
| `dontLabel` | string | Überschrift über den zu vermeidenden Handlungen. |
| `dropLabel` | string | Überschrift für den berechneten, gerundeten Anteil, der gegenüber der jeweiligen Vorstufe verloren geht, etwa „Verlust gegenüber der Vorstufe, gerundet“. |
| `donts` | array | Dinge, die zu vermeiden sind. |
| `dos` | array | Empfohlene Handlungen. |
| `doors` | array | Nummerierte Türchen eines Countdowns in ihrer Reihenfolge. Jedes öffnet sich, sobald die zugehörige Arbeit erledigt ist. |
| `dropped` | array | Angegebene Größen der verworfenen oder verpassten Elemente einer Gruppe mit je einer Markierung pro Element. |
| `drawerDepth` | integer | Angegebene Länge einer Schublade entlang ihrer Auszugsachse. |
| `drawerHeight` | integer | Angegebene vertikale Höhe einer Schublade. |
| `drawers` | array | Schubladen eines Schranks von oben nach unten, eine pro Kategorie und jeweils mit dem angegebenen ganzzahligen Zählwert. |
| `drawerTravel` | integer | Gewünschter Auszugsweg der Schublade ab der vollständig eingeschobenen Position. |
| `drawerWidth` | integer | Angegebene Breite einer Schublade senkrecht zu ihrer Auszugsachse. |
| `drivingForces` | array | Ausdrücklich angegebene qualitative Faktoren, die eine vorgeschlagene Änderung begünstigen. |
| `drivers` | array | Kräfte, die ein Schwungrad antreiben. |
| `driverId` | string | Eindeutige Kennung des antreibenden Bauteils in einem vorgegebenen mechanischen Getriebe. |
| `driverLength` | integer | Angegebene Länge des oberen Gehäusestifts eines Schlosses in der festgelegten Längeneinheit. |
| `duration` | integer or number | Angegebene Dauer einer Aktivität in der gemeinsamen Zeiteinheit. |
| `durations` | array | Angegebene Zeitspannen in derselben Reihenfolge wie die Aktivitäten, deren Dauer sie messen. |
| `demandRate` | integer or number | Angegebener Verbrauch eines modellierten Bestands je festgelegter Zeiteinheit. |
| `deposit` | number | Gleichbleibender angegebener Betrag, der zu Beginn jedes Zeitraums auf ein Guthaben mit Zinseszins eingezahlt wird. |
| `depositLabel` | string | Überschrift für die auf ein Guthaben mit Zinseszins eingezahlten Beträge, etwa „Deine Einzahlungen“. |
| `depletionLabel` | string | Überschrift für den berechneten Zeitpunkt, zu dem eine Kapazität bei den aktuellen Verbrauchsraten erschöpft ist, etwa „Stunden aufgebraucht“. |
| `durationLabel` | string | Überschrift zur Bedeutung der dargestellten Zeitspannen, etwa „Durchschnittliche Tage pro Phase“. |
| `durationUnit` | string | Genaue gemeinsame Einheit der angegebenen Zeitspannen. |
| `earliest` | integer | Angegebener frühestmöglicher Abschlusszeitpunkt ab Beginn bei einer Dreipunktschätzung. |
| `earliestDate` | string | Angegebenes frühestes Lieferdatum in einem ausdrücklich erfassten Prognosezeitraum. |
| `elapsed` | integer | Seit Beginn aufeinanderfolgender Zeitspannen bereits verstrichene Zeit in der gemeinsamen Einheit. |
| `earnedValue` | number | Kumulierter Fertigstellungswert, also der budgetierte Wert der bis zum Stichtag tatsächlich erbrachten Arbeit. |
| `edgeLabel` | string | Legendeneintrag zur Bedeutung einer gezeichneten Verbindung zwischen Knoten, etwa „Integriert“ oder „Gemeinsame Konten“. |
| `edges` | array | Verbindungen zwischen Knoten. |
| `effect` | object | Problem oder Ergebnis, das eine Ursache-Wirkungs-Analyse erklärt. |
| `effectiveDate` | string | Angegebenes Datum, an dem ein erfasstes Ereignis oder eine Änderung wirksam wurde. |
| `effectLabel` | string | Kurzbezeichnung des beobachteten Ergebnisses in einem Ursache-Wirkungs-Diagramm mit Häufigkeitsangaben. |
| `elements` | array | Elemente einer Menge oder Schnittmenge. |
| `end` | integer or number or string | Ende eines Bereichs als Datum in der angegebenen Schreibweise, numerischer Grenzwert oder ganzzahliger Positionsindex. |
| `exposure` | number | Angegebene Belastung oder Beanspruchung im Verhältnis zum Spielraum eines Sicherheitspuffers oder zu den Grenzen eines Risikos, in derselben Einheit. |
| `exposureLabel` | string | Überschrift für die durch die Risikopositionen gemessene Größe, etwa „EBITDA-Rückgang im Negativszenario“. |
| `risks` | array | Angegebene Risiken mit ihren jeweiligen Grenzen für Risikoappetit, Risikotoleranz und Risikotragfähigkeit sowie der aktuellen Risikoposition in einem gemeinsamen Maß. |
| `appetite` | number | Angegebene Obergrenze des Risikos, das eine Organisation bewusst eingeht, in der Maßeinheit der Risikoposition. |
| `tolerance` | number | Angegebene Obergrenze der über den Risikoappetit hinaus noch akzeptablen Abweichung, in der Maßeinheit der Risikoposition. |
| `endLabel` | string | Bezeichnung des Routenziels als Gegenstück zu `startLabel`. |
| `endMinute` | integer | Ende eines wiederkehrenden Arbeitszeitfensters in Minuten seit Mitternacht nach Ortszeit. |
| `endPercent` | number | Endwert einer angegebenen Grenze in Prozentpunkten. 1 steht für 1 %. |
| `energyReference` | string | Angegebener gemeinsamer Bezugspunkt für Energiekoordinaten. |
| `entries` | array | Einträge einer Liste, einer Zeitachse, einer Rangfolge oder einer benannten Ordinalskala. |
| `entrances` | array | Angegebene parallele Personendurchgänge mit der aktuell wartenden Personenzahl, der Zahl der im Zählzeitraum eingelassenen Personen und der Angabe, ob der Durchgang geschlossen ist. |
| `entities` | array | Entitäten eines Datenmodells, jeweils als Kasten mit einer Liste ihrer Felder dargestellt. |
| `endpoints` | array | Angegebene räumliche Anfangs- und Endpunkte einer Verbindung oder Route. |
| `entity` | string | `id` der Entität, zu der ein Feld gehört. |
| `equipment` | array | Eindeutig gekennzeichnete Stellflächen von Geräten und die jeweils benötigten Wartungsflächen auf einem vorgegebenen Grundriss. |
| `eventCount` | integer | Anzahl der zu einem bestimmten Nachbeobachtungszeitpunkt beobachteten Ereignisse bei Personen, die noch unter Risiko standen. |
| `eventDate` | string | Genaues Kalenderdatum, an dem die benannte Änderung wirksam wird. |
| `eventLabel` | string | Kurze Beschriftung eines angegebenen Ereignisses oder einer Änderung an der jeweiligen Zeitgrenze. |
| `events` | array | Zeitpunkte oder ausdrücklich begrenzte Intervalle auf einer Zeitachse. |
| `evidence` | string | Angegebene Beobachtung oder Ausgangsaussage, die ein Argument stützt. Dazu zählt auch eine beobachtete Aussage, deren bedingtes Likelihood-Verhältnis modelliert wird. |
| `evidenceRecords` | array | Angegebene Nachweisdatensätze mit eindeutiger Herkunft aus jeweils genau einem übergeordneten Datensatz. |
| `excessLabel` | string | Überschrift für den berechneten Betrag, um den die geplanten Verpflichtungen die Kapazität überschreiten. |
| `expectedReturn` | number | Erwartete Rendite einer Finanzanlage in Prozent für den festgelegten Anlagehorizont. |
| `expensive` | number | Anteil der Befragten, die einen bestimmten Preis teuer oder zu teuer finden. |
| `experiments` | array | Vorgeschlagene Tests mit eindeutiger Zuordnung zum jeweiligen Lösungsvorschlag. |
| `expiryYear` | integer | Kalenderjahr, in dem ein Mietvertrag ausläuft. |
| `externals` | array | Systeme außerhalb des betrachteten Systems, die es verwendet oder die es aufrufen. |
| `entrants` | array | Eindeutig gekennzeichnete Teilnehmer eines vorgegebenen vollständigen Turnierbaums. |
| `electronPairs` | array | Angegebene, eindeutig gekennzeichnete freie Elektronenpaare mit genauer Zuordnung zu den jeweiligen Atomen. |
| `exclusion` | object | Vorgegebener reservierter Bereich, in dem das festgelegte Textflussmodell keinen Fließtext zulässt. |
| `eyeDistance` | integer | Angegebene horizontale Position eines Auges auf einer gemeinsamen Achse der Schnittansicht. |
| `eyeHeight` | integer | Angegebene Augenhöhe im Schnitt entlang der Sichtlinie. |
| `facings` | integer | Anzahl sichtbarer, nebeneinander angeordneter Packungen in einer Produktreihe. |
| `factor` | number | Angegebener Faktor, um den sich eine Messgröße je vollständigem Intervall verändert. |
| `factors` | array | Eindeutig gekennzeichnete interne und externe Faktoren, auf die sich die vorgeschlagenen Strategien beziehen. |
| `faces` | array | Eindeutig gekennzeichnete Seitenflächen eines Polyeders an genau angegebenen Zellenpositionen in der Ebene. |
| `failedSupplierId` | string | Eindeutiger Verweis auf den aus dem Zuordnungsmodell entfernten Lieferanten. |
| `failure` | string | Beschreibung des Fehlers in der einzigen als gestört markierten Phase eines Prozesses. |
| `firstAcceptedCount` | integer | Anzahl der Mitglieder der ursprünglichen Kohorte, die schon bei der ersten Prüfung zugelassen wurden. |
| `firstCompletion` | integer | Angegebene Zeit ab Beginn bis zum ersten Abschluss einer wiederkehrenden Handlung. |
| `firstDue` | integer | Erster angegebener Fälligkeitszeitpunkt ab Beginn eines Zeitfensters für wiederkehrende Arbeiten. |
| `firstOnly` | integer | Anzahl der Elemente, die bei einer Momentaufnahme der Abdeckung ausschließlich der ersten Menge angehören. |
| `floats` | array | Angegebene Ressourcenmengen, die zur Erfüllung der Verpflichtungen (`commitments`) zur Verfügung stehen, alle auf derselben Bezugsgrundlage. |
| `floor` | string | Eindeutige Bezeichnung des Geschosses, für das der angegebene Mietvertrag gilt. |
| `floors` | array | Geschosse einer Immobilie von unten nach oben mit ihren vermietbaren Flächen. |
| `focusLabel` | string | Exakte Beschriftung, die genau die eine hervorzuhebende Beobachtung kennzeichnet. |
| `foreignAmount` | integer | Angegebener Nennbetrag in Fremdwährung, der im festgelegten Vergleich zu begleichen ist. |
| `foreignUnit` | string | Genaue Bezeichnung einer Fremdwährungseinheit im festgelegten Abrechnungsmodell. |
| `forwardRate` | number | Angegebener Betrag in Inlandswährung je Fremdwährungseinheit bei einer Abrechnung zum vereinbarten Festkurs. |
| `fragments` | array | Eindeutig gekennzeichnete Abschnitte der Tochterstränge an den festgelegten schematischen Positionen der Replikationsgabel. |
| `fragile` | string | Exakter Name des einen angegebenen Teils, dessen Ausfall das Diagramm nachzeichnet. |
| `fragileLabel` | string | Legendeneintrag für das angegebene ausfallgefährdete Teil, etwa „Einzelne kritische Fehlerquelle“. |
| `formalCharge` | integer | Angegebene Ladung eines Atoms nach der festgelegten Konvention zur Elektronenzuordnung in der Lewis-Darstellung. |
| `frame` | string | Vorgabe zur Wahl des Beobachtungszeitpunkts. Sie legt fest, bei welchem Ereignis die Positionen erfasst werden. |
| `frames` | array | Aus dem Bienenstock gehobene Wabenrähmchen in der Reihenfolge der Anfrage, eines je Team oder Ressource und jeweils mit der angegebenen Auslastung in Prozent der eigenen Kapazität. |
| `frictions` | array | Hürden entlang einer Customer Journey in der Reihenfolge der Stationen, höchstens eine je Station. Jede Hürde nennt die Station, die Ursache und den Prozentsatz der dort eintreffenden Personen, die an dieser Stelle abspringen. |
| `finger` | integer | Angegebene Nummer des Fingers der Spielhand an einer Kontaktstelle des Instruments. |
| `folds` | array | Angegebene Abfolge der Faltungen eines Blatts nach der festgelegten Faltkonvention. |
| `forecastDates` | array | Erfasste voraussichtliche Meilensteintermine in genau derselben Reihenfolge wie die zugehörigen Berichtstermine, jeweils einer pro Berichtstermin. |
| `gates` | array | Entscheidungspunkte zwischen aufeinanderfolgenden Phasen mit der jeweiligen Entscheidung und dem Kriterium für den Übergang in die nächste Phase. |
| `gears` | array | Eindeutig gekennzeichnete Zahnräder mit ihren tatsächlichen Zähnezahlen. |
| `grade` | string | Genaue Vergütungsstufe zum erfassten Gehalt einer Person, die eine bestimmte Stelle innehat. |
| `grades` | array | Geordnete Vergütungsstufen mit ihren Gehaltsspannen. |
| `grants` | array | Beteiligungszusagen mit den jeweiligen Aktienzahlen und Zeitplänen für den Erwerb unverfallbarer Ansprüche. |
| `groupRate` | number | Nettodeckungsbeitrag je Zimmer, das einer vorgesehenen Gruppe zugeteilt wird. |
| `handleSeconds` | number | Mittlere Zeit in Sekunden, die eine eingehende Kontaktanfrage eine Servicekraft bindet. |
| `hedgedAmount` | integer | Angegebene Anzahl ganzer Einheiten eines Fremdwährungsnennbetrags, die durch einen Vertrag zum Festkurs abgesichert sind. |
| `highPrice` | number | Angegebener Höchstkurs der Handelssitzung in der gemeinsamen Preiseinheit. |
| `holders` | array | Angegebene bisherige Inhaber ganzer Anteile derselben Anteilsklasse. |
| `holdingPercent` | number | Jährliche Lagerhaltungskosten in Prozent des Werts einer Einheit. |
| `holes` | array | Jeweils als Golfloch dargestellte Einträge. Die geplante Anzahl entspricht dem Par, die tatsächliche der Schlagzahl. |
| `holeRadius` | number | Angegebener Radius jedes runden Lochs eines Befestigungslochbilds. |
| `horizonLength` | integer | Angegebene Dauer eines Modellzeitfensters ab dem Zeitpunkt null. |
| `horizontalRun` | integer | Angegebene waagerechte Strecke eines Rampenabschnitts. |
| `hubDistance` | number | Angegebene Entfernung vom Versandort zum Umschlagzentrum. |
| `hypothesis` | string | Angegebene Aussage, die in einem binären Wahrscheinlichkeitsmodell ihrem exakten Gegenereignis gegenübergestellt wird. |
| `hypotheses` | array | Vorgegebene gleichrangige Hypothesen zur Untersuchung, ohne sie als erwiesene Ursachen darzustellen. |
| `fail` | string | Beschriftung des Pfads bei einer fehlgeschlagenen Prüfung. |
| `feature` | string | Merkmal, das eine Tabellenzeile beschreibt. |
| `features` | array | Merkmale eines Produkts, eines Tarifs oder eines Kartenlayouts. |
| `feeling` | string | Gefühlslage der Person an einer Station der Customer Journey. |
| `feelingLabel` | string | Verbale Beschreibung dieser Gefühlslage. |
| `fields` | array | Felder eines Datenmodells mit Angabe der zugehörigen Entität oder geordnete Felder eines Protokollrahmens mit den angegebenen Längen. |
| `flagged` | boolean | Gibt an, ob ein Element die in der Vorlage vorgesehene und durch `flagLabel` erläuterte Markierung trägt. |
| `flagLabel` | string | Legendeneintrag zur Bedeutung der Kennzeichnung markierter Elemente. |
| `footer` | array | Abschlusszeile einer Tabelle mit je einem vorgegebenen Wert pro Spalte, etwa einer Summe. |
| `fixedCost` | integer | Angegebene nicht negative Fixkosten in ganzen Untereinheiten der Währung für das festgelegte Kostenmodell. |
| `focus` | string | Exakte Beschriftung des einen hervorgehobenen Teils eines Diagramms, etwa des Anteils in der Mitte jedes Ringdiagramms oder des Elements, dessen Zeile in einer Beziehungsmatrix hervorgehoben wird. |
| `footnote` | string | Quellenangabe oder Anmerkung unter einem Eintrag. |
| `foundCount` | integer | Anzahl der in der durchsuchten Menge gefundenen relevanten Elemente, als ganze Zahl angegeben. |
| `foundLabel` | string | Bezeichnung der in der durchsuchten Menge gefundenen relevanten Elemente, etwa „Von den Regeln erkannt“. |
| `foundation` | object | Fundament unter den Säulen. |
| `from` | string | Eindeutige Kennung des Ausgangsdatensatzes einer Beziehung oder einer festgelegten Operation. |
| `fullSupportEnd` | string | Datum, ab dem der vollständige Support nicht mehr gilt und der Wartungssupport beginnt. |
| `extendedSupportEnd` | string | Datum, ab dem der optionale kostenpflichtige erweiterte Support nicht mehr gilt. Er schließt sich an `supportEnd` der jeweiligen Version an. |
| `fromCardinality` | string | Anzahl der Exemplare der Entität `from`, die an einer Beziehung beteiligt sind. |
| `frontLabel` | string | Bezeichnung der vorderen Reihe eines zweireihigen Layouts mit den derzeit vorrangig bearbeiteten Elementen, etwa „In Arbeit“. |
| `frontstage` | string | Für den Kunden sichtbare Serviceaktivität an einer Station der Customer Journey. |
| `growthLabel` | string | Überschrift für den durch Zinseszins über die Einzahlungen hinaus entstandenen Teil eines Guthabens, etwa „Wertzuwachs der Anlage“. |
| `group` | string | Gruppe, zu der ein Element gehört. |
| `goods` | array | Eindeutig gekennzeichnete Ressourcen mit ihren gesamten verfügbaren Mengen und den jeweiligen Einheiten. |
| `goal` | string | Übergeordnetes Ziel, dem eine Reihe von Einzelzielen dient. |
| `goals` | array | Angegebene Ziele, für die Beträge zurückgelegt werden, jeweils mit dem bisher erreichten Betrag und dem Zielbetrag in einer gemeinsamen Einheit. |
| `gender` | string | Ausdrücklich angegebene Geschlechtskategorie. |
| `gapLabel` | string | Bezeichnung des Abstands zwischen Ist- und Sollzustand neben der Klammer, die diesen Abstand überspannt. |
| `gaps` | array | Angegebene Lücken in der Abdeckung eines Sicherheitsnetzes mit dem jeweils verbleibenden Risiko und der Anzahl der Einheiten, die durch die Lücke gelangt sind. |
| `groups` | array | Gruppen, die Elemente enthalten. |
| `handoffs` | array | Geordnete Übergaben zwischen aufeinanderfolgenden Phasen, jeweils mit Bezeichnung und angegebener Verlustzahl. Es gibt eine Übergabe weniger als Phasen. |
| `headline` | object | Wichtigste Kennzahl. |
| `hardLabel` | string | Überschrift für die harten Faktoren eines Modells, das seine Elemente in harte und weiche Faktoren unterteilt. |
| `heat` | string | Intensität einer Rasterzelle. |
| `height` | integer or number | Angegebene vertikale Ausdehnung einer räumlichen Form in der festgelegten Koordinateneinheit. |
| `heightLabel` | string | Überschrift der zweiten Größe, die neben `value` durch die Höhe des jeweiligen Körpers dargestellt wird, etwa „Wachstum“ oder „Risikowert“. |
| `heightUnit` | string | Gemeinsame Einheit aller Angaben in `heightValue`. |
| `heightValue` | number | Zweite Größe eines Teils, maßstabsgetreu als Höhe seines Körpers ab null dargestellt. Winkel oder Fläche zeigen gleichzeitig `value`. |
| `hydrogens` | integer | Ausdrücklich angegebene Anzahl gebundener Wasserstoffatome in der festgelegten chemischen Kurzschreibweise. |
| `forecastLabel` | string | Überschrift über dem Prognosezeitraum eines Diagramms, das vergangene Ist-Werte in die Zukunft fortschreibt. |
| `forecast` | object | Zusammengehörige Angaben zur Prognose mit dem genauen ersten Zeitraum in `start` und der angezeigten Beschriftung in `label`. |
| `foreground` | object | Eindeutig gekennzeichnete Fläche des nach der festgelegten Zeichenreihenfolge zuoberst liegenden Grafikelements. |
| `foregroundTint` | integer or number | Angegebener Anteil einer bestimmten Druckfarbe im Vordergrund. |
| `hero` | object | Hervorgehobene Hauptkarte. |
| `high` | string | Beschriftung des oberen Skalenendes einer Achse. |
| `highInput` | string | Angegebener oberer Testwert einer Eingangsgröße in einer Sensitivitätsanalyse, etwa +10 %. |
| `highValue` | number | Angegebenes Ergebnis beim oberen Testwert einer Eingangsgröße. |
| `highlight` | object | Hervorgehobenes Element und die Plakette, die es trägt. |
| `hops` | array | Stationen einer Anfrage in ihrer Reihenfolge. |
| `horizon` | string | Planungshorizont einer Roadmap, dem ein Eintrag zugeordnet ist. |
| `horizons` | array | Die im Wachstumsmodell fest vorgegebenen Planungshorizonte in ihrer Reihenfolge. |
| `hourglasses` | array | Begrenzte Kontingente, die nebeneinander als Sanduhren dargestellt werden, jeweils mit Gesamtmenge und bereits verbrauchter Menge. |
| `hub` | object | Mittelpunkt, mit dem alle übrigen Elemente verbunden sind. |
| `hurdles` | array | Hindernisse in der Reihenfolge, in der sie auf dem Weg zum Ziel auftreten. Jedes wird als Hürde dargestellt, deren Höhe seiner Punktzahl entspricht. |
| `housings` | array | Beobachtete Elemente, jeweils als Signalgehäuse dargestellt, dessen Lampen von unten bis zur jeweiligen Punktzahl leuchten. |
| `icon` | string | Kennung des Icons. |
| `id` | string | Kennung, auf die Kanten und übergeordnete Elemente verweisen. |
| `importance` | integer | Angegebenes dimensionsloses Gewicht für die relative Bedeutung eines Kundenbedürfnisses. |
| `inset` | number | Angegebener gleichmäßiger Abstand von der Schnittkante nach innen bis zum Sicherheitsbereich. |
| `instrument` | string | Angegebenes, namentlich bezeichnetes Musikinstrument ohne bestimmte Tonhöhe. |
| `inbound` | boolean | Gibt an, ob die Verbindung eines Kontextknotens auf das System zeigt. |
| `hiddenLabel` | string | Bezeichnung der in der durchsuchten Menge nicht gefundenen relevanten Elemente, etwa „Noch unentdeckt“. |
| `inCount` | integer | Zugänge in einem Zeitraum als ganze Zahl, etwa die Zahl der Neueinstellungen oder der neu gewonnenen Kunden. |
| `inLabel` | string | Bezeichnung der Zugänge eines Bestands pro Zeitraum, etwa „Neueinstellungen“, als Gegenstück zu `outLabel`. |
| `inService` | string | Beschriftung des Eintrags, den eine begrenzte Ressource gerade bearbeitet, getrennt von den auf sie wartenden Einträgen. |
| `initiatives` | array | Arbeitsvorhaben, die auf einer Roadmap eingeordnet sind. |
| `input` | object | Benannte Folge von Abtastwerten, die als Ausgangsdaten einer diskreten Transformation angegeben ist. |
| `inputs` | array | Ressourcen, Daten oder Anfragen, die eine Transformation verarbeitet, oder geordnete, benannte boolesche Eingänge eines Logikgatters. |
| `intensity` | integer or number | Angegebene einfallende physikalische Intensität in der festgelegten Einheit und nach dem angegebenen Ausbreitungsmodell. |
| `intervalDays` | integer | Angegebene Anzahl ganzer Tage zwischen aufeinanderfolgenden Kopien, die eine Aufbewahrungsstufe behält. |
| `intervalLength` | integer | Einheitliche Dauer jedes beobachteten Betriebsintervalls. |
| `introduced` | array | Angegebene Arbeit, die bei der Überarbeitung eines Plans oder des Arbeitsumfangs hinzukommt. |
| `introducedLabel` | string | Überschrift für die bei der Überarbeitung eines Plans oder des Arbeitsumfangs hinzugekommene Arbeit. |
| `inputsLabel` | string | Überschrift über den Eingaben einer Transformation. |
| `inflows` | array | Angegebene Zuflüsse von außen in die Zustände eines Kreislaufs, jeweils mit Zielzustand, Herkunft und Menge. |
| `inflow` | number | Angegebener Zufluss in einem Zeitraum, der Kapazität (`capacity`) desselben Zeitraums gegenübergestellt. |
| `inflowLabel` | string | Überschrift für die je Zeitraum eintreffende Menge im Verhältnis zur Kapazität. |
| `inlet` | object | Angegebene Eingangsmenge eines linearen Flusses, bevor eine Schleife einen Teil davon zurückführt, mit Beschriftung und Beschreibung. |
| `issuedCount` | integer | Gesamtzahl der nach der festgelegten Entnahmereihenfolge aus den verfügbaren Zugangschargen entnommenen Einheiten. |
| `issuedShares` | integer | Angegebene Anzahl ganzer Anteile, die bei der festgelegten Ausgabe hinzukommen. |
| `issues` | array | Angegebene verborgene Probleme, jeweils mit Größe in einer gemeinsamen Einheit und der Anzahl ganzer Monate, die das Problem verborgen geblieben ist. |
| `jobs` | array | Aufträge in der Reihenfolge ihres Eintreffens mit den jeweiligen Bearbeitungszeiten für eine einzige Verarbeitungseinheit. |
| `inviteCount` | integer | Zahl der an eine Generation eines Einladungs- oder Empfehlungskreislaufs versandten Einladungen, als ganze Zahl angegeben. `value` gibt an, wie viele davon angenommen wurden. |
| `inventoryDays` | number | Durchschnittliche Lagerdauer in Tagen. |
| `investment` | number | Positiver Betrag der anfänglichen Investition, der bei Projektbeginn abgebucht wird. |
| `itemLabel` | string | Überschrift der Spalte mit den Einträgen. |
| `items` | array | Einträge, die den Planungshorizonten einer Roadmap zugeordnet sind. |
| `journalEntries` | array | Eindeutig gekennzeichnete Buchungssätze, deren vollständige Soll- und Habenbuchungen sich im festgelegten Modell ausgleichen. |
| `entryId` | string | Eindeutiger Verweis auf den angegebenen Buchungssatz, der eine Buchung enthält. |
| `itinerary` | array | Angegebene Reiseabschnitte in ihrer Reihenfolge auf genau benannten Strecken zwischen den referenzierten Stationen. |
| `kernel` | object | Benannte Folge von Abtastwerten einer Antwortfunktion, die mit einer angegebenen Eingangsfolge gefaltet wird. |
| `kerf` | number | Angegebene Gesamtbreite des Materialabtrags in der festgelegten Längeneinheit, mittig zum Schnittpfad. |
| `kind` | string | Variante aus einer festen Auswahl. |
| `kindCounts` | array | Zahl der Umfrageantworten, die dasselbe Element jeweils einer der festen Kategorien eines Modells zuordnen. Die Werte sind ganze Zahlen in der Reihenfolge der Kategorien. |
| `kinks` | array | Angegebene Hindernisse entlang eines Flusses in der Reihenfolge, in der er auf sie trifft. Jedes hält einen Prozentsatz des bei ihm eintreffenden Flusses auf. |
| `kinds` | array | Angegebene übersetzte Namen und Beschreibungen der festen Kategorien eines Modells in ihrer Reihenfolge. |
| `keys` | array | Vollständige angegebene Höhenprofile der Schlüssel in der ursprünglichen Reihenfolge der Stiftkammern. |
| `keyLifts` | array | Angegebene Auflagehöhen des Schlüssels in den Stiftkammern in ihrer ursprünglichen Reihenfolge. |
| `keyResults` | array | Gemessene Schlüsselergebnisse der OKR-Ziele, jeweils mit dem zugehörigen Ziel in `group` sowie Anfangswert, aktuellem Wert und Zielwert. |
| `label` | string | Kurzer Text auf einem grafischen Element, das keine Karte ist. |
| `latestDate` | string | Angegebenes spätestes Lieferdatum in einem ausdrücklich erfassten Prognosezeitraum. |
| `ledgerEntries` | array | Angegebene Zahlungseingänge im Hauptbuch einschließlich ausdrücklich bekannter Zuordnungen zu Abstimmungsgruppen, sofern vorhanden. |
| `leftLabel` | string | Bezeichnung der ersten oder linken Seite eines paarweisen Vergleichs. |
| `leftSampleCount` | integer | Gemessener Stichprobenumfang auf der linken Seite eines Segmentpaars. |
| `leftSuccessCount` | integer | Anzahl gemessener Erfolge auf der linken Seite eines Segmentpaars. |
| `limit` | number | Vorgegebene Höchstentschädigung je Schadenereignis nach Abzug des Selbstbehalts. |
| `latest` | integer | Angegebener spätestmöglicher Abschlusszeitpunkt ab Beginn bei einer Dreipunktschätzung. |
| `layout` | string | Eindeutig angegebene Möbel- oder Bestandsanordnung, zu der eine Platzierung gehört. |
| `lane` | string | Bahn, in der sich ein Element befindet. |
| `laneLabel` | string | Überschrift der Spalte mit den Bahnen. |
| `lanes` | array | Zeilen eines Swimlane-Diagramms. |
| `landingDepth` | integer or number | Angegebene Ausdehnung des oberen Treppenpodests in horizontaler Laufrichtung der Treppe. |
| `later` | string | Anmerkung unter dem späteren Planungshorizont. |
| `layer` | string | Schicht, in der sich ein Element befindet. |
| `layers` | array | Übereinanderliegende Ebenen eines Systems. |
| `leader` | object | Person an der Spitze einer Organisation. |
| `leadTime` | integer or number | Angegebene Zeit zwischen Bestellung und Wareneingang im festgelegten Bestandsmodell. |
| `leanPercentage` | number | Angegebener seitlicher Versatz der Mitte eines gestapelten Elements gegenüber der Mitte des darunterliegenden Elements, in Prozent der halben Breite des unteren Elements. Negative Werte bedeuten einen Versatz nach links. |
| `leases` | array | Vollständige Liste der belegten Mieteinheiten im Mietverzeichnis einer Immobilie. |
| `left` | object or integer or number | Linke Seite oder angegebener Abstand vom linken Rand nach innen in der festgelegten Koordinateneinheit. |
| `leftSupport` | integer | Horizontale Position des linken Auflagers relativ zum Ursprung der Plattform. |
| `legs` | array | Lückenlos aufeinanderfolgende Transporte zwischen jeweils benachbarten Übergabepunkten. |
| `length` | integer or number | Angegebene physische Länge einer modellierten Spannweite. |
| `lift` | integer | Angegebene Aufwärtsverschiebung einer modellierten Last in der festgelegten Längeneinheit. |
| `level` | string | Exakte Bezeichnung der angegebenen ordinalen Bewertungsstufe einer Rasterzelle. |
| `levelLabel` | string | Überschrift über der Legende einer Ordinalskala, die das bewertete Merkmal benennt, etwa „Reifegrad“. |
| `levelNames` | array | Namen der Stufen einer Ordinalskala. |
| `letters` | array | Begriffe eines Akronyms in der Reihenfolge der Buchstaben, jeweils durch ihren Anfangsbuchstaben dargestellt. |
| `levels` | array | Geordnete Stufen einer Pyramide oder Reifegradskala oder ausdrücklich angegebene skalare Schwellenwerte für Konturlinien. |
| `likelihoodRatio` | number | Angegebenes Verhältnis der bedingten Wahrscheinlichkeiten eines Befunds unter einer Aussage und unter deren Gegenannahme. |
| `ligands` | array | Angegebene unterschiedliche Substituenten an einem festgelegten tetraedrischen stereogenen Zentrum. |
| `latitude` | number or integer | Angegebene geografische Breite in der festgelegten Winkeleinheit und gemäß dem festgelegten Projektionsmodell. |
| `lineItems` | array | Einander zugeordnete Mengen und Stückpreise aus Angebot und Rechnung für eindeutig gekennzeichnete Rechnungspositionen. |
| `loadAmount` | number | Betrag einer angegebenen Kraft oder Gewichtskraft in der festgelegten Lasteinheit. |
| `loadPercent` | number | Angegebene Last in Prozent der eigenen Kapazität eines Elements. 100 bedeutet volle Auslastung, ein Wert über 100 bedeutet Überlastung. |
| `loadLabel` | string | Achsenüberschrift für die Größe, die die angegebenen Werte von `loadPercent` messen, etwa „Teamauslastung“. |
| `losses` | array | Benannte Verlustbeträge in der angegebenen Reihenfolge. Jeder verringert den Stand der jeweils genannten Stufe. |
| `lossPercent` | integer | Angegebener ganzzahliger Prozentsatz des an einem Hindernis eintreffenden Flusses, den es aufhält. 20 steht für 20 %. |
| `loadIntervals` | array | Angegebene Zeiträume mit konstanter Leistungsaufnahme, jeweils mit eindeutiger Zuordnung zum Zeitplan. |
| `loadPosition` | integer | Horizontale Position der angreifenden Kraft relativ zum Ursprung der Plattform. |
| `locations` | array | Servicestandorte mit Koordinaten und beobachteter Nachfrage vor Ort. |
| `lots` | array | Datierte und beschriftete Zugänge austauschbarer Einheiten in der Reihenfolge, in der sie entnommen werden können. |
| `longitude` | number or integer | Angegebene geografische Länge in der festgelegten Winkeleinheit und gemäß dem festgelegten Projektionsmodell. |
| `locations` | array | Benannte aufeinanderfolgende Arbeitsorte, geordnet nach ihrer Position entlang eines vorgegebenen Verlaufs. |
| `loop` | string | Schleife, zu der eine Phase gehört. |
| `loopCount` | integer | Angegebene Anzahl von Wiederholungen eines Wegs, etwa Nachbearbeitungsrunden, erneute Einreichungen oder wiederholte Kontaktaufnahmen. |
| `loops` | array | Die beiden Schleifen eines Kreislaufs, einschließlich der genauen geschlossenen Folgen gerichteter Kanten eines Kausalmodells mit Vorzeichen. |
| `loadUnit` | string | Einheit einer angegebenen physikalischen Last, die je nach Vorgabe als Strecken- oder Einzellast wirkt. Sie ist von der Längeneinheit der Spannweite zu unterscheiden. |
| `localTime` | integer | Angegebener Zeitpunkt auf der lokalen Uhr, der mit den festgelegten zeitgenauen Phasen und Verschiebungen in einer gemeinsamen Zeiteinheit abgeglichen wird. |
| `load` | integer | Angegebene Widerstandskraft eines festgelegten Hebemodells. |
| `loads` | array | Angegebene komplexe elektrische Lasten mit unveränderten exakten Werten für Wirkwiderstand und Blindwiderstand. |
| `low` | string | Beschriftung des unteren Skalenendes einer Achse. |
| `lowInput` | string | Angegebener unterer Testwert einer Eingangsgröße in einer Sensitivitätsanalyse, etwa -10 %. |
| `lowPrice` | number | Angegebener Tiefstkurs der Handelssitzung in der gemeinsamen Preiseinheit. |
| `lowValue` | number | Angegebenes Ergebnis beim unteren Testwert einer Eingangsgröße. |
| `machineSeconds` | number | Unbeaufsichtigte Maschinenlaufzeit in Sekunden nach manueller Beschickung. |
| `manualSeconds` | number | Zeit in Sekunden, die eine Bedienperson an einer Station verbringt. |
| `marks` | array | Codierte Markierungen eines Rasters, jeweils durch `row` und `column` positioniert. |
| `markValue` | integer | Anzahl der Mitglieder, für die jedes gleichartige Symbol eines Einheitendiagramms steht, als ganze Zahl angegeben. |
| `marginLabel` | string | Übersetzte Bezeichnung der Gewinnspanne einer Wertkette, zusammen mit den anderen übersetzten Gruppenbezeichnungen angegeben. |
| `marginPercent` | number | Angegebene Marge in Prozent derselben Gesamtgröße, auf die sich die Anteile der Aktivitäten beziehen. 1 steht für 1 %. |
| `margin` | number | Angegebener Spielraum eines Sicherheitspuffers in derselben Einheit wie seine Belastung. |
| `massUnit` | string | Gemeinsame Einheit für tatsächliches Gewicht, Volumengewicht und abgerechnetes Gewicht. |
| `majorityLabel` | string | Bezeichnung der berechneten Mindestzahl der größten Anteilsinhaber, deren gemeinsame Anteile mehr als die Hälfte des Ganzen ausmachen, etwa „Bus-Faktor“. |
| `maturities` | array | Laufzeiten einer Zinskurve von der kürzesten bis zur längsten, jeweils mit Beschriftung und Laufzeit in Jahren als `x`. |
| `maturity` | number | Im angegebenen Zeitraum fälliger Kapitalbetrag eines festen Bestands an Verbindlichkeiten. |
| `maximum` | integer or number | Angegebene Obergrenze der dargestellten Größe. |
| `maxLeadTime` | integer | Längste im Angebotsvergleich noch akzeptierte Lieferzeit in ganzen Tagen, einschließlich des Grenzwerts. |
| `measureLabel` | string | Exakter Anzeigename der durch die erfassten Zählwerte dargestellten Messgröße. |
| `members` | array | Personen in Abteilungen, genaue Kennungen der Elemente einer Menge oder namentlich genannte Genehmigungsberechtigte mit ihren Stimmgewichten. |
| `merges` | array | Angegebene Zusammenführungen einer hierarchischen Clusteranalyse in zeitlicher Reihenfolge. Jede benennt die beiden beteiligten Elemente und den Abstand, bei dem sie zusammengeführt werden. |
| `maxOccurs` | integer | Höchste zulässige Gesamtzahl der Vorkommen einer angegebenen Grammatikregel. Der Grenzwert ist eingeschlossen. |
| `midpoint` | number | In den Vergütungsrichtlinien festgelegter Referenzwert innerhalb einer angegebenen Gehaltsspanne. |
| `middleLabel` | string | Beschriftung der bewusst frei gelassenen Mitte zwischen zwei gewichteten Enden, etwa „Mitte bleibt leer“. |
| `minimum` | integer or number | Angegebene Untergrenze einer Größe, einer Losgröße für eine Preisstaffel oder eines durch eine Richtlinie festgelegten Bereichs. |
| `minimumLabel` | string | Bezeichnung des angegebenen, als untere Grenzlinie dargestellten Mindestwerts, etwa „Vertraglicher Mindestwert“. |
| `minimumReturn` | number | Angegebener niedrigster Grenzertrag, bei dem sich eine Fortsetzung lohnt, als zusätzlicher Ertrag je Einheit zusätzlicher Ausgaben in derselben Einheit. 1 entspricht der Gewinnschwelle. |
| `minute` | integer | Ganze Minuten seit Mitternacht nach Ortszeit in einem erfassten Nachfragedatensatz. |
| `mostLikely` | integer | Angegebener wahrscheinlichster Abschlusszeitpunkt ab Beginn bei einer Dreipunktschätzung. |
| `minOccurs` | integer | Niedrigste zulässige Gesamtzahl der Vorkommen einer angegebenen Grammatikregel. Der Grenzwert ist eingeschlossen. |
| `messageId` | string | Eindeutiger Verweis auf eine angegebene Nachricht. |
| `messages` | array | Nachrichten zwischen Beteiligten in der Reihenfolge des Versands. |
| `measurement` | object | Beschriftung und optionale gemeinsame Einheit einer quantitativen Wertreihe. |
| `metric` | string | Größe, deren Nutzung abgerechnet wird. |
| `metrics` | array | Kennzahlen eines Kennzahlenlayouts oder Messwertzeilen eines Leistungsvergleichs. |
| `metronomes` | array | Elemente in Form von Pyramidenmetronomen auf einer gemeinsamen Temposkala, jeweils mit angegebenem Tempo in einheitlichem Maß und optionalem Zieltempo. |
| `milestones` | array | Datierte Punkte einer Zeitachse oder Roadmap oder geordnete Meilensteine auf der Strecke eines Teams. |
| `model` | string | Angegebene mathematische oder statistische Modellannahme für eine Berechnung. Sie stammt vom Verfasser und wurde nicht unabhängig geprüft. |
| `month` | integer | Index der monatlichen Beobachtungen seit einem festgelegten Beginn. |
| `months` | array | Angegebene, namentlich bezeichnete Monate des gregorianischen Kalenders, die sich mit dem dargestellten Datumsbereich überschneiden. |
| `meter` | string | Festgelegte musikalische Taktart. |
| `module` | integer | Angegebener Modul eines Zahnrads, also der Teilkreisdurchmesser geteilt durch die Zähnezahl, in der festgelegten Längeneinheit. |
| `movableTask` | object | Die eine Aufgabe, deren Position sich zwischen den vorgeschlagenen Zeitplänen ändert. |
| `movingPulleys` | integer | Angegebene Anzahl der an der Last befestigten Rollen bei einer vorgegebenen Art der Seilführung. |
| `name` | string | Eigenname einer eigenständigen Einheit. |
| `need` | string | Eindeutiger Verweis auf ein angegebenes Nutzer- oder Kundenbedürfnis in einer Wertkette, einer Beziehungsmatrix oder einer Wardley Map. |
| `negativeCount` | integer | Anzahl bekannter negativer Ergebnisse bei einer angegebenen Beobachtung oder Punktzahl, als ganze Zahl angegeben. |
| `negativeLabel` | string | Angegebene Bezeichnung der beobachteten negativen Klasse einer binären Klassifikation. |
| `neither` | integer | Anzahl der Elemente, die bei einer Momentaufnahme der Abdeckung keiner der beiden festgelegten Mengen angehören. |
| `netAssetValue` | number | Am Ende des Berichtszeitraums im Fonds verbliebener Restwert auf der Grundlage der Anlegerberichterstattung. |
| `netIncome` | number | Nettoergebnis für den angegebenen Berichtszeitraum auf derselben Rechnungslegungsgrundlage wie der Umsatz. |
| `newest` | object | Die einzelne zuletzt gezählte Einheit. Sie wird getrennt von der Gesamtverteilung dargestellt und in dem durch `group` bezeichneten Segment mitgezählt. |
| `newHolder` | string | Name des Inhabers, der bei der festgelegten Ausgabe sämtliche neuen Anteile erhält. |
| `normalStressX` | number | Angegebene vorzeichenbehaftete Normalspannung auf einer zur x-Achse senkrechten Fläche nach der festgelegten Tensorkonvention. |
| `normalStressY` | number | Angegebene vorzeichenbehaftete Normalspannung auf einer zur y-Achse senkrechten Fläche nach der festgelegten Tensorkonvention. |
| `next` | string | Anmerkung unter dem nächsten Planungshorizont. |
| `nodes` | array | Knoten eines Graphen, Baums oder Diagramms. |
| `nominal` | number | Angegebenes Nennmaß eines Bauteils oder einer physischen Aussparung. |
| `motif` | object | Angegebene Geometrie der Ausgangsgrafik, deren Position und Ausdehnung sich nach der festgelegten Transformation richten. |
| `matches` | array | Vollständige angegebene Wettkampfergebnisse im festgelegten Turnierformat und in der ursprünglichen Reihenfolge der Startplätze. |
| `matchScores` | object | Die beiden angegebenen Punktzahlen eines Wettkampfergebnisses. |
| `loserScore` | string | Angegebenes Ergebnis des unterlegenen Teilnehmers eines Wettkampfs in seiner ursprünglichen Schreibweise. |
| `moves` | array | Eindeutig gekennzeichnete mögliche Zielfelder in einem festgelegten endlichen Modell für Spielzüge auf einem Brett. |
| `observations` | array | Angegebene Reihe von Mess- oder Zählwerten an festgelegten Beobachtungskoordinaten, zu bestimmten Uhrzeiten oder an bestimmten Kalendertagen. |
| `obstacleId` | string | Eindeutiger Verweis auf ein Hindernis in einem angegebenen Plan. |
| `obstacles` | array | Eindeutig gekennzeichnete räumliche Bereiche gemäß der festgelegten Kollisionsregel. |
| `note` | object | Randnotiz neben einem Schritt. |
| `notes` | object | Erläuterungen, nach Diagrammabschnitt oder Richtung gruppiert. |
| `now` | string | Anmerkung unter dem aktuellen Planungshorizont. |
| `observationTime` | number | Angegebener Zeitpunkt, zu dem der Zustand eines vollständigen Ereignismodells dargestellt wird. |
| `observation` | string | Angegebener beobachteter Zustand oder beobachtetes Symptom, getrennt von den zugehörigen Hypothesen. |
| `numerator` | integer | Angegebene Anzahl ausgewählter Einheiten für einen exakten Anteil. Ein ausdrücklich gesetztes `null` bedeutet, dass diese Anzahl unbekannt ist. |
| `objective` | object | Angegebene benannte lineare Größe, die über dem kontinuierlichen zulässigen Bereich maximiert werden soll. |
| `objectives` | array | Ziele eines OKR-Baums, jeweils mit Titel. |
| `offers` | array | Angegebene vergleichbare Angebote mit Preis und Lieferzeit für denselben Leistungsumfang. |
| `offsetMinutes` | integer | Ganze Minuten, die zur UTC addiert werden und damit den angegebenen Ortszeitversatz des Standorts bestimmen. |
| `offset` | integer | Angegebene vorzeichenbehaftete Abweichung der lokalen Uhr von der exakten Zeit innerhalb einer festgelegten Phase mit konstantem Versatz. |
| `onwardDistance` | number | Angegebene Länge der gemeinsamen Strecke vom Umschlagzentrum zum Lieferziel. |
| `openPrice` | number | Angegebener Eröffnungskurs einer beobachteten Handelssitzung. |
| `operators` | array | Operatoren zwischen den Termen, einer weniger als die Anzahl der Terme. Zulässig sind Addition (`plus`), Subtraktion (`minus`), Multiplikation (`times`) und Division (`divide`). |
| `operations` | array | Angegebene symbolische Operationen in der ursprünglichen Reihenfolge mit genauen Regeln für das Einlesen von Eingabesymbolen oder das Ausgeben von Symbolen. |
| `opportunities` | object or array | Chancenquadrant oder angegebene, eindeutig gekennzeichnete Möglichkeiten, ein benanntes Ergebnis zu verbessern. |
| `opportunity` | string | Möglichkeit zur Verbesserung einer Station der Customer Journey. |
| `optionName` | string | Eindeutiger Verweis auf eine der angegebenen Entscheidungsoptionen. |
| `options` | array | Wahlmöglichkeiten, die verglichen werden. |
| `orbitals` | array | Angegebene Energieniveaus, Kennungen und Besetzungen der Orbitale. |
| `obstacle` | object | Vorgegebenes räumliches Hindernis, in dessen Inneres eine Route nicht führen darf. |
| `orderCost` | number | Fixkosten für die Aufgabe einer einzelnen Nachbestellung. |
| `orders` | array | Benannte Aufträge mit genauem Zeitpunkt der Bereitstellung auf einer gemeinsamen Zeitskala. |
| `orientation` | string | Waagerechte (`horizontal`) oder senkrechte (`vertical`) Ausrichtung der unveränderlichen Stellfläche eines Möbelstücks im Grundriss. |
| `origins` | array | Angegebene Ausgangsorte mit der jeweiligen Anzahl von Sendungen und den Entfernungen für den Vergleich. |
| `outages` | array | Angegebene Anfangs- und Endzeiten der Ausfälle eindeutig gekennzeichneter Dienste. |
| `outcome` | object | Endpunkt eines Ablaufs. |
| `outcomeLabel` | string | Angegebene Beschriftung für ein gemessenes Ergebnis oder einen festgelegten, gezählten Erfolg. |
| `outcomes` | array | Vollständige Liste der möglichen Zufallsergebnisse mit Wahrscheinlichkeiten und Auszahlungen für die festgelegten Wahlmöglichkeiten. |
| `outputs` | array | Ergebnisse, Produkte oder Liefergegenstände, die aus einer Transformation hervorgehen. |
| `outflows` | array | Angegebene Abflüsse aus den Zuständen eines Kreislaufs nach außen, jeweils mit Ausgangszustand, Ziel und Menge. |
| `outCount` | integer | Abgänge in einem Zeitraum als ganze Zahl, etwa die Zahl der ausgeschiedenen Beschäftigten oder der abgewanderten Kunden. |
| `outLabel` | string | Bezeichnung der Abgänge eines Bestands pro Zeitraum, etwa „Austritte“, als Gegenstück zu `inLabel`. |
| `outlet` | object | Angegebene Menge, die einen linearen Fluss nach seinen Schleifen verlässt, mit Beschriftung und Beschreibung. |
| `outputsLabel` | string | Überschrift über den Ausgaben einer Transformation. |
| `openingBacklog` | integer or number | Angegebene Arbeit, die zu Beginn eines Warteschlangenmodells auf Bearbeitung wartet. |
| `openingLabel` | string | Bezeichnung der Spalte mit der angegebenen Gesamtmenge vor dem ersten Zeitraum, etwa „Plan“ oder „Start“. |
| `opening` | object | Angegebene Maßgrenzen einer physischen Aussparung bei der Prüfung des Spiels in einer Richtung. |
| `openingStock` | integer or number | Angegebener Anfangsbestand eines festgelegten Lagerzyklus. |
| `otherCount` | integer | Zahl aller Personen außerhalb der beobachteten Gruppe auf einer bestimmten Ebene, als ganze Zahl angegeben. |
| `otherLabel` | string | Bezeichnung aller Personen außerhalb der beobachteten Gruppe als Gegenstück zu `trackedLabel`. |
| `owners` | array | Angegebene Personen oder Teams in Lesereihenfolge, jeweils mit der eigenen Anzahl wartender Vorgänge. |
| `outside` | boolean | Gibt an, ob eine Gruppe außerhalb der Begrenzung liegt. |
| `overhangDepth` | number | Angegebene waagerechte Ausladung eines Sonnenschutzüberstands über die Wandebene hinaus. |
| `overhangHeight` | number | Angegebene Höhe der Vorderkante eines Sonnenschutzüberstands über der Unterkante der beschatteten Öffnung. |
| `overlap` | object | Gemeinsamer Teil zweier Mengen. |
| `overlaps` | object | Beschriftungen der paarweisen Schnittmengen. |
| `overlapLabel` | string | Überschrift für die berechnete gemeinsame Schnittmenge der angegebenen Intervalle oder Bereiche. |
| `overallLabel` | string | Überschrift für den berechneten, gerundeten Anteil der Ausgangsmenge, der auf der letzten Stufe einer Kaskade verbleibt, etwa „OEE“. |
| `overdueLabel` | string | Legendeneintrag für Zellen, deren berechnetes Alter den Zielwert ihrer Zeile überschreitet, etwa „SLA-Frist überschritten“. |
| `overrides` | array | Genaue Ersatzwerte für Einstellungen, die für einen Geltungsbereich ausdrücklich festgelegt sind. |
| `owner` | string | Person oder Team mit Verantwortung für einen Eintrag. |
| `ownerLabel` | string | Überschrift der Spalte mit den Verantwortlichen. |
| `ownershipPercent` | number | Beteiligungsquote in Prozent unter Annahme der vollständigen Umwandlung aller Anteile. |
| `packColumns` | integer | Anzahl der Spalten mit Plätzen für einzelne Einheiten je gekauftem Karton. |
| `packRows` | integer | Anzahl der Reihen mit Plätzen für einzelne Einheiten je gekauftem Karton. |
| `painPoint` | string | Problem, auf das eine Person an einer Station der Customer Journey stößt. |
| `pages` | array | Vollständige angegebene Seiteninhalte in Lesereihenfolge unter Beibehaltung der unveränderlichen Ordnungsnummern. |
| `parcels` | array | Benannte Versandpakete mit Außenmaßen und tatsächlicher Masse. |
| `parent` | string | `id` des einem Knoten oder einer Gruppe übergeordneten Elements. |
| `partialLabel` | string | Legendeneintrag für eine teilweise Erfüllung in der Zelle einer Merkmalstabelle oder für ein teilweise ausgerichtetes Element. |
| `parents` | array | Eindeutige Verweise auf die angegebenen Eltern der Kinder. |
| `particles` | array | Angegebene Zustände externer Teilchen in ihrer ursprünglichen Reihenfolge. |
| `pairs` | array | Zusammengehörige Paare von Beobachtungen mit zwei Messwerten oder zwei Positionen auf einem zweiachsigen Koordinatensystem, jeweils auf derselben Bezugsgrundlage. |
| `participants` | array | Beteiligte, die in einem Sequenzdiagramm Nachrichten austauschen, jeweils mit einer Lebenslinie. |
| `partitionX` | number | Horizontale Position einer herausnehmbaren Raumtrennwand relativ zum Ursprung des Grundrisses. |
| `parts` | array | Teile einer Baugruppe oder eines gemessenen Ganzen mit den für die jeweilige Beziehung passenden Feldern. |
| `partId` | string | Eindeutiger Verweis auf ein angegebenes Bestands- oder Baugruppenteil. |
| `partLabel` | string | Bezeichnung des in jeder angegebenen Gesamtmenge einzeln hervorgehobenen Teils, etwa des Marktanteils eines Unternehmens in jedem Zeitraum. |
| `pass` | string | Beschriftung des Pfads bei einer bestandenen Prüfung. |
| `passivesLabel` | string | Übersetzte Bezeichnung der Passiven beim Net Promoter Score, die 7 oder 8 Punkte vergeben. |
| `pattern` | string | Angegebener boolescher Implikant mit unveränderten festen Bits und frei belegbaren Stellen in der festgelegten Variablenreihenfolge. |
| `payableDays` | number | Durchschnittliche Anzahl der Tage vom Kauf bis zur Zahlung an den Lieferanten. |
| `payer` | string | Partei, die für die Frachtkosten eines angegebenen Transportabschnitts aufkommt. |
| `pieces` | array | Eindeutig gekennzeichnete Schachfiguren einer vollständig angegebenen Stellung auf einem endlichen Schachbrett. |
| `pitchRadius` | number | Angegebener Abstand vom Mittelpunkt eines Befestigungslochbilds zum Mittelpunkt jedes Lochs. |
| `placements` | array | Teile mit exakter Position in jeder Materialbelegung oder Anordnung zur Prüfung der Nennpassung. |
| `plannedCount` | integer | Nach dem angegebenen Plan erwartete ganzzahlige Menge. |
| `plannedLabel` | string | Bezeichnung der angegebenen geplanten oder aktuellen Menge neben ihrer Markierung, etwa „Plan für Mai“. |
| `plannedValue` | number | Kumulierter Planwert der bis zum Stichtag vorgesehenen Arbeit. |
| `platformDepth` | integer | Angegebene Tiefe einer rechteckigen Plattform entlang der zweiten Achse. |
| `players` | array | Eindeutig gekennzeichnete Teilnehmer mit Verweisen auf die für sie jeweils zugelassenen Positionen. |
| `people` | array | Angegebene Personen, die die Vorlage darstellt. |
| `period` | string | Abrechnungszeitraum eines Preises oder eindeutiger Verweis auf einen festgelegten Beobachtungszeitraum. |
| `periods` | array | Spalten für die einzelnen Zeiträume. |
| `periodCount` | integer | Anzahl der gleich langen Zeiträume, über die sich eine berechnete Reihe erstreckt, als ganze Zahl angegeben. |
| `periodLabel` | string | Überschrift für die Größe, die in aufeinanderfolgenden Zeiträumen gezählt wird, etwa „Dienstjahre“. |
| `phases` | array | Zeitspannen auf einer Zeitachse. |
| `pillars` | array | Säulen eines Modells. |
| `plan` | integer | Nummer des hervorgehobenen Tarifs. |
| `plates` | array | Gleichzeitig in Bewegung gehaltene Elemente, jeweils als rotierender Teller dargestellt, dessen Neigung den angegebenen Wert anzeigt. |
| `platformLength` | integer | Gesamtlänge der Plattform ab dem festgelegten Ursprung auf der linken Seite. |
| `plans` | array | Preistarife. |
| `plugged` | boolean | Gibt an, ob ein angegebener Verlust gestoppt wurde. In diesem Fall erscheint ein Flicken ohne weiteren Abfluss. |
| `points` | array | Kurze Erläuterungen, die als Liste unter einem Eintrag stehen. |
| `pointsLabel` | string | Überschrift über den auf jeder Seite aufgeführten Stichpunkten (`points`), etwa „Offene Punkte“. |
| `ports` | array | Festgelegte Reihenfolge der Entladeziele. |
| `positiveCount` | integer | Anzahl bekannter positiver Ergebnisse bei einer angegebenen Beobachtung oder Punktzahl, als ganze Zahl angegeben. |
| `positiveLabel` | string | Angegebene Bezeichnung der beobachteten positiven Klasse einer binären Klassifikation. |
| `power` | number | Angegebener elektrischer Leistungsbedarf in kW während eines Lastintervalls. |
| `powerBudget` | number | Nutzbare elektrische Leistung in Watt. |
| `preference` | number | Vertraglich festgelegte Liquidationspräferenz der Vorzugsanteile, die vor einer Ausschüttung auf die Stammanteile zu bedienen ist. |
| `preferred` | object | Das eine gewünschte Ergebnis, das mit Titel und Beschreibung aus mehreren Alternativen hervorgehoben wird. |
| `priceUnit` | string | Angegebene gemeinsame Geldeinheit für Preise und Gebühren. |
| `probabilities` | array | Angegebene Wahrscheinlichkeiten in derselben Reihenfolge wie die zugehörigen Ergebnisse. Modellannahmen werden getrennt angegeben und nicht unabhängig überprüft. |
| `probability` | number | Wahrscheinlichkeit des angegebenen Ergebnisses in Prozent. |
| `probe` | object | Angegebener geometrischer Prüfpunkt für die Abdeckung im festgelegten räumlichen Koordinatensystem. |
| `paths` | array | Eindeutig gekennzeichnete geometrische Routen, deren genaue Folge von Wegpunktverweisen erhalten bleibt. |
| `polarizers` | array | Eindeutig gekennzeichnete ideale Polarisationsfilter in Ausbreitungsrichtung mit den festgelegten Drehwinkeln der Durchlassachsen. |
| `postings` | array | Vollständige angegebene Soll- oder Habenbuchungen mit eindeutigen Verweisen auf Buchungssätze und Sachkonten. |
| `pins` | array | Geordnete Paare aus unterem Kernstift und oberem Gehäusestift in einem modellierten Schließzylinder. |
| `priors` | array | Eindeutig gekennzeichnete A-priori-Wahrscheinlichkeiten für eine festgelegte binäre Aussage. |
| `principal` | number | Angegebener Kreditbetrag in der festgelegten Geldeinheit, aus dem der Tilgungsplan abgeleitet wird. |
| `primer` | object | Angegebener RNA-Abschnitt am festgelegten 5′-Ende eines Tochterstrangs. |
| `priority` | integer | Angegebene Priorität eines Liganden. 1 ist die höchste und 4 die niedrigste Priorität. Die Priorität wird nie aus der Beschriftung abgeleitet. |
| `poles` | array | Drei gleichrangige Begriffe an den Ecken eines Dreiecksmodells. |
| `position` | string | Position eines Elements. |
| `positionUnit` | string | Genaue gemeinsame Einheit der angegebenen Positionen und Entfernungen. |
| `prefix` | string | Währungszeichen oder sonstiges Zeichen vor einer Zahl. |
| `preciseWithin` | number | Größte noch als präzise geltende Streuung der Beobachtungen einer Gruppe um ihren Mittelwert, in der gemeinsamen Einheit. |
| `preferenceModel` | string | Ausdrücklich angegebene Regel für Ressourcenpräferenzen, die für alle festgelegten Beteiligten gilt. |
| `primaryLabel` | string | Übersetzte Bezeichnung der Gruppe der Primäraktivitäten einer Wertkette, zusammen mit den übersetzten Blocküberschriften angegeben. |
| `primaryActivities` | array | Primäraktivitäten einer Wertkette in der Reihenfolge des Wertflusses, jeweils mit Titel und angegebenem Anteil. |
| `price` | number or string | Preis als Zahl bei grafischer Darstellung oder als Text bei Wiedergabe in der angegebenen Schreibweise. |
| `process` | object | Transformation, die die eingesetzten Ressourcen mit den erzielten Ergebnissen verbindet. |
| `profiles` | array | Benannte räumliche Alternativen, denen genau festgelegte, geordnete Geometrieabschnitte zugeordnet sind. |
| `progress` | number | Angegebener Fertigstellungsgrad in Prozent an einem Kontrollpunkt. |
| `progressPercent` | number | Exakt angegebener Fertigstellungsgrad an einem Kontrollpunkt in Prozentpunkten. 1 steht für 1 %. |
| `processLabel` | string | Überschrift über der zentralen Transformation. |
| `product` | string | Eindeutige Produktkennung eines beobachteten Einkaufs. |
| `products` | array | Benannte Produktreihen, die in einem Sortiment angeordnet oder in ganzen Kartons bestellt werden. |
| `project` | string | Eindeutige Zuordnung eines Zahlungsstroms zu einem Projekt. |
| `projectionLabel` | string | Bezeichnung einer angeforderten Hochrechnung, die das angegebene durchschnittliche Tempo für spätere Zeiträume fortschreibt. |
| `producers` | array | Knoten, die Daten an eine zentrale Verteilstelle senden. |
| `projects` | array | Konkurrierende Investitionsprojekte auf gemeinsamer Bewertungsgrundlage. |
| `promotersLabel` | string | Übersetzte Bezeichnung der Promotoren beim Net Promoter Score, die 9 oder 10 Punkte vergeben. |
| `pros` | array | Argumente dafür. |
| `prosLabel` | string | Überschrift über den Argumenten dafür. |
| `purchases` | array | Beobachtete Zuordnungen gekaufter Produkte zu Warenkörben. |
| `quadrant` | string | Quadrant, in dem sich ein Element befindet. |
| `quadrants` | array or object | Die vier Quadranten einer Matrix. |
| `quantity` | integer | Angegebene ganze Einheiten, die nach einem festgelegten Preismodell verbraucht oder nach einem Modell für unteilbare Einheiten zugeteilt werden. |
| `question` | string | Frage, die bei einer Prüfung gestellt wird. |
| `queue` | integer | Zahl der vor einer Phase eines geordneten Prozesses wartenden Elemente, als ganze Zahl angegeben. |
| `quote` | string | Wörtlich wiedergegebene Aussage einer Person. |
| `quotedQuantity` | integer | Angegebene ganze Einheiten im Angebot zur jeweils zugeordneten Rechnungsposition. |
| `quotedUnitPrice` | number | Angebotener Preis je Einheit für eine zugeordnete Rechnungsposition. |
| `quotes` | array | Zitate mit Angabe der Person, von der sie jeweils stammen. |
| `rampWidth` | integer | Angegebene gemeinsame Breite aller Rampenabschnitte entlang der zweiten Achse. |
| `ramps` | array | Angegebene Mengen, die einem laufenden Strom zu- oder aus ihm abfließen, in ihrer Reihenfolge und jeweils mit Beschriftung, Wert und Richtung (`in` für Zufluss oder `out` für Abfluss). |
| `racks` | array | Nebeneinanderstehende Geräteschränke, jeweils mit Name, nutzbarer Höhe in Höheneinheiten und verfügbarer elektrischer Leistung. |
| `rank` | integer | Platz in einer Rangliste. |
| `ranking` | array | Angegebene geordnete Folge eindeutiger Verweise, die die Präferenzen auf einem Stimmzettel ausdrückt. |
| `rate` | string | Konversionsrate zwischen den Stufen eines Trichters in der angegebenen Schreibweise. |
| `ratePercent` | number | Angegebener Zinssatz je Zahlungszeitraum in Prozentpunkten. 1 steht für 1 %. |
| `rateLabel` | string | Überschrift für den berechneten, gerundeten Anteil, der auf jeder Stufe von der jeweiligen Vorstufe erhalten bleibt, etwa „Von der Vorstufe übernommen, gerundet“. |
| `ratings` | array | Punktbewertungen für ein Kriterium. |
| `reachRadius` | number | Angegebene geradlinige Reichweite in der Ebene ab dem eindeutig bezeichneten Bezugspunkt einer Einrichtung. |
| `reasons` | array | Angegebene Argumente für eine gemeinsame These mit genau bezeichneten Belegen. |
| `receivableDays` | number | Durchschnittliche Anzahl der Tage vom Verkauf bis zum Zahlungseingang vom Kunden. |
| `receivedDate` | string | Angegebenes Kalenderdatum des Eingangs, an dem ein Countdown beginnt. |
| `recordedDate` | string | Angegebenes Datum, an dem ein Ereignis oder eine Änderung in einem Register erfasst wurde. |
| `relevantCount` | integer | Anzahl relevanter Elemente in einer durchsuchten Menge, als ganze Zahl angegeben. |
| `recoveredCount` | integer | Anzahl der zurückgeschickten Mitglieder, die nach einer Nachbearbeitung zugelassen wurden. |
| `recovery` | array | Schritte nach einer fehlgeschlagenen Prüfung in einer Wiederholungsschleife. |
| `records` | array | Geordnete Datensätze mit eigener Kennung, die eine deterministische Transformation durchlaufen. |
| `recoveryPointTarget` | number | Maximale Zeitspanne in Stunden unmittelbar vor einer Störung, für die nach dem angestrebten Wiederherstellungsziel ein Datenverlust zulässig ist. |
| `recoveryTimeTarget` | number | Angestrebte maximale Dauer in Stunden bis zur Wiederherstellung des festgelegten Serviceniveaus. |
| `referencePath` | array | Exakte Folge der Wegpunkte auf der Referenzroute zwischen den gemeinsamen Endpunkten beider Routen. |
| `regions` | array | Benannte, abgegrenzte Bereiche einer gemeinsamen Fläche, denen Beobachtungen zugeordnet werden. |
| `relation` | string | Beschriftung der Verbindung zwischen einem Knoten und dem System. |
| `relationKinds` | array | Festgelegte Arten von Beziehungen zwischen Elementen mit Beschriftung und optionalem Farbton, auf die Kanten eindeutig verweisen. |
| `releaseDate` | string | Erster Kalendertag des Supports für eine festgelegte Version. |
| `remainingLabel` | string | Überschrift für die berechnete Restmenge, etwa ungenutzte Kapazität oder noch offene Arbeit im Verhältnis zum Gesamtumfang. |
| `sourceLabel` | string | Bezeichnung der Gesamtmenge am Eingang eines Flusses vor der Abzweigung seiner Teilströme. |
| `streams` | array | Angegebene Mengen, die entlang eines Flusses in ihrer Reihenfolge abzweigen, jeweils mit Beschriftung, Wert und Richtung. |
| `total` | integer or number | Angegebene Gesamtmenge zu Beginn eines Flusses, zu der seine Teile ins Verhältnis gesetzt werden. |
| `towers` | array | Angegebene Vorhaben, deren Fortschritt in ganzen Einheiten gezählt wird. Jedes wird als Turm dargestellt, der bis zur Ist-Anzahl im Verhältnis zur geplanten Anzahl aufgebaut ist. |
| `upCount` | integer | Ganzzahlige Angabe, wie viele Personen in einem Zeitraum von der unmittelbar darunterliegenden Ebene aufgestiegen sind, etwa durch Beförderungen. Die externen Zugänge stehen dagegen in `inCount`. |
| `upLabel` | string | Bezeichnung der angegebenen Klasse von Teilströmen, die nach oben vom Hauptstrom abzweigen. |
| `removed` | array | Angegebene Arbeit, die bei der Überarbeitung eines Plans oder des Arbeitsumfangs entfällt. |
| `reachedLabel` | string | Legendeneintrag für die Teile, die eine serielle Kette vor dem ersten Ausfall erreicht und als funktionsfähig erkennt, etwa „Antwortet“. |
| `removedLabel` | string | Überschrift für die Arbeit, die bei der Überarbeitung eines Plans oder des Arbeitsumfangs entfällt. |
| `repeatEvery` | integer | Angegebenes positives Zeitintervall zwischen den Fälligkeitsterminen einer wiederkehrenden Tätigkeit. |
| `repeatLabel` | string | Angegebene Regel zur Wiederholung einer Phase, etwa zur Häufigkeit oder zu der Bedingung, bei deren Eintritt die Wiederholung endet. |
| `repeatStage` | string | Exakter Titel der einen Phase eines linearen Prozesses, die sich vor dem Übergang zur nächsten Phase wiederholt. |
| `required` | integer | Benötigte Personenzahl für einen Zeitraum, als ganze Zahl angegeben und mit der Zahl der Anwesenden (`count`) verglichen. |
| `requirements` | array | Angegebene Prüfungen der Einsatzbereitschaft mit eindeutiger Zuordnung zu Phasen und Arbeitssträngen. |
| `response` | string | Angegebene Antwort auf einen bestimmten Einwand oder eine konkrete Gegenposition. |
| `responseScale` | number | Skalenparameter für die Ausgaben einer exponentiellen Wirkungskurve. |
| `restrainingForces` | array | Ausdrücklich angegebene qualitative Faktoren, die eine vorgeschlagene Änderung hemmen. |
| `restsOn` | array | Genaue Namen der unmittelbar darunterliegenden Teile, auf denen ein Teil steht. |
| `responses` | array | Zahl der Antworten je Punktwert einer festen Bewertungsskala. Die Werte sind ganze Zahlen in der Reihenfolge der Punktwerte. |
| `retained` | array | Angegebene Arbeit, die aus einem früheren Plan oder Arbeitsumfang in die überarbeitete Fassung übernommen wird. |
| `retention` | number | Angegebener Selbstbehalt je Schadenereignis, bevor die jeweilige Versicherungsdeckung greift. |
| `retentionTiers` | array | Stufen eines Aufbewahrungsplans in der Reihenfolge wachsender Zeitabstände. Je Stufe sind die Zahl der aufzubewahrenden Kopien als ganze Zahl und der feste Abstand zwischen den Kopien in Tagen angegeben. |
| `retainedLabel` | string | Überschrift für die in einen überarbeiteten Plan oder Arbeitsumfang übernommene Arbeit. |
| `retryLabel` | string | Beschriftung des zurückführenden Pfeils einer Schleife. |
| `retryTo` | string | `id` des Schritts, zu dem ein erneuter Versuch zurückkehrt. |
| `residual` | object | Durch `row` und `column` angegebene Zelle, in der sich ein Eintrag nach der Behandlung voraussichtlich befindet. |
| `resources` | array | Beanspruchte Ressourcen, jeweils mit angegebener aktueller Last und maximaler Belastbarkeit. |
| `result` | object | Ergebnis der Terme einer Gleichung. |
| `reactance` | number | Angegebener vorzeichenbehafteter Imaginärteil einer elektrischen Lastimpedanz. |
| `revisions` | array | Aufeinanderfolgende Werte für dasselbe Ziel, jeweils mit Datum und Begründung. Der älteste Wert steht zuerst, der letzte ist der aktuelle Zielwert. |
| `reference` | object | Angegebene Vergleichsreihe, die neben jeder zu vergleichenden Reihe wiederholt wird, etwa ein Gesamtdurchschnitt oder Plan. |
| `referenceLine` | object | Angegebener Vergleichs- oder Schwellenwert als beschriftete Linie. Bei einer Klasseneinteilung werden zusätzlich Legendeneinträge für Markierungen auf oder unterhalb sowie oberhalb der Linie angegeben. |
| `rejectedCount` | integer | Anzahl der Einheiten, die an einem bestimmten Prüfpunkt aus der eintreffenden Kohorte ausgesondert wurden. |
| `receiptQuantity` | integer or number | Angegebene Menge, die bei einer Bestandsauffüllung eingegangen ist. |
| `reorderPoint` | integer or number | Angegebener Lagerbestand, bei dessen Erreichen oder Unterschreiten im festgelegten Bestandsmodell eine Nachbestellung ausgelöst wird. |
| `referenceResistance` | number | Angegebener positiver reeller elektrischer Bezugswiderstand zur Normierung von Lastimpedanzen. |
| `radius` | integer or number | Angegebener Radius eines Kreises ab einem festgelegten Mittelpunkt in der gemeinsamen Längeneinheit. |
| `recipients` | array | Eindeutig gekennzeichnete Empfänger und relative Gewichte gemäß einer festgelegten Verteilungsregel. |
| `relationships` | array | Vollständige angegebene Beziehungen zwischen Kundenbedürfnissen und technischen Merkmalen mit bekannten Beziehungsstärken. |
| `resistance` | number | Angegebener Realteil einer elektrischen Lastimpedanz. |
| `resizedSize` | object | Angegebene Zielabmessungen derselben Ausgangsgrafik gemäß dem festgelegten Modell zur Größenänderung. |
| `returnedCount` | integer | Anzahl der Mitglieder der ursprünglichen Kohorte, die in eine Nachbearbeitungsrunde geschickt wurden. |
| `revenue` | number | Angegebener erfasster Umsatz für den festgelegten Zeitraum und in der festgelegten Währung. |
| `reviewDates` | array | Daten der Erfassung von Meilensteinprognosen in zeitlicher Reihenfolge. |
| `reviewMonth` | integer | Monat seit Beginn, in dem ein zusammengefasster Zeitplan überprüft wird. |
| `right` | object or integer or number | Rechte Seite oder angegebener Abstand vom rechten Rand nach innen in der festgelegten Koordinateneinheit. |
| `rightLabel` | string | Bezeichnung der zweiten oder rechten Seite eines paarweisen Vergleichs. |
| `rightSampleCount` | integer | Gemessener Stichprobenumfang auf der rechten Seite eines Segmentpaars. |
| `rightSuccessCount` | integer | Anzahl gemessener Erfolge auf der rechten Seite eines Segmentpaars. |
| `rightSupport` | integer | Horizontale Position des rechten Auflagers relativ zum Ursprung der Plattform. |
| `riserCount` | integer | Angegebene Anzahl der Steigungen eines festgelegten gleichmäßigen geraden Treppenlaufs. |
| `riserHeight` | integer or number | Angegebene vertikale Höhe jeder gleichmäßigen Treppensteigung. |
| `ring` | integer | Ring, auf dem sich ein Element befindet. |
| `rings` | array | Ringe um einen Mittelpunkt oder konzentrische Bänder, die sich von einem Ursprung oder Mittelpunkt aus erweitern. |
| `riskHolder` | string | Partei, die während eines angegebenen Transportabschnitts das Risiko für die Fracht trägt. |
| `role` | string | Festgelegte Funktion einer Person, eines angegebenen externen Zustands oder eines Argumentationsbestandteils im jeweiligen Kontext. |
| `roomDepth` | integer | Angegebene Tiefe eines rechteckigen Raumgrundrisses in der festgelegten Längeneinheit. |
| `roomWidth` | integer | Angegebene Breite eines rechteckigen Raumgrundrisses in der festgelegten Längeneinheit. |
| `rotation` | integer or number | Angegebene Drehung mit Vorzeichen gemäß der ausdrücklich festgelegten Winkeleinheit und Orientierungskonvention. |
| `roof` | object | Dach über den Säulen. |
| `rootLabel` | string | Bezeichnung der verborgenen Investitionsgröße, die als Tiefe unterhalb einer Bodenlinie dargestellt wird, etwa „Bisher investiertes Kapital“. |
| `rootValue` | number | Verborgene Investition einer Phase, die neben dem sichtbaren Wert (`value`) maßstabsgetreu als Tiefe unterhalb einer Bodenlinie dargestellt wird. |
| `rounds` | array | Aufeinanderfolgende Durchläufe durch dieselben wiederkehrenden Phasen in ihrer Reihenfolge. |
| `roundLabels` | array | Eine Überschrift je Runde eines K.-o.-Turniers von der ersten Runde bis zum Finale. |
| `routeId` | string | Eindeutiger Verweis auf eine angegebene benannte durchgehende Route. |
| `routes` | array | Benannte Servicerouten oder räumliche Wege mit Abschnitten in ihrer ursprünglichen Reihenfolge oder alternative Routen mit eindeutiger Zuordnung zu den Stufen eines Zuverlässigkeitsmodells. |
| `routines` | array | Benannte wiederkehrende Tätigkeiten mit den angegebenen ersten Fälligkeitszeitpunkten und Wiederholungsintervallen. |
| `row` | integer or string | Zeile einer Zelle, je nach Vorgabe ein bei 0 beginnender Index oder eine exakt angegebene Zeilenkennung. |
| `rotated` | boolean | Gibt an, ob ein rechteckiges Teil um eine Vierteldrehung versetzt platziert wird, sodass seine beiden Abmessungen vertauscht sind. |
| `rowAxis` | string | Beschriftung der Zeilenachse. |
| `rows` | array | Zeilen einer Tabelle oder eines Rasters. |
| `ruleRegions` | array | Angegebene rechteckige Geltungsbereiche von Regeln, die auf zwei festgelegten numerischen Achsen unabhängig voneinander ausgewertet werden. |
| `runtimeVersion` | string | Eindeutiger Verweis auf die angegebene Version der Laufzeitumgebung in einer Kombination gleichzeitig kompatibler Versionen. |
| `runtimeVersions` | array | Vollständige Liste der Beschriftungen für die Versionsachse der Laufzeitumgebung. |
| `satellites` | array | Elemente um einen Mittelpunkt. |
| `scale` | string | Gibt an, ob im Diagramm nach Stufen oder nach Punktzahlen bewertet wird. |
| `scenarioName` | string | Eindeutiger Verweis auf eines der angegebenen Szenarien. |
| `scopeId` | string | Eindeutiger Verweis auf einen Geltungsbereich im Vererbungsbaum der Einstellungen. |
| `scoreMax` | integer or number | Höchstmögliche Punktzahl. |
| `seats` | integer | Tatsächliche Anzahl der einem Tisch zugewiesenen Stühle in einem angegebenen Sitzplan. |
| `secondOnly` | integer | Anzahl der Elemente, die bei einer Momentaufnahme der Abdeckung ausschließlich der zweiten Menge angehören. |
| `selectedAdapter` | string | Genaue Adapterversion, die über mehrere Laufzeitumgebungen hinweg verglichen wird. |
| `selectedClient` | string | Genaue Clientversion, die über mehrere Laufzeitumgebungen hinweg verglichen wird. |
| `selectedId` | string | Eindeutige Kennung des angegebenen Datensatzes, dessen gemessene Beziehung hervorgehoben wird. |
| `selectedLabel` | string | Überschrift über der Aussage zum ausgewählten Datensatz. |
| `serviceDepth` | number | Angegebene Tiefe einer Wartungsfläche, geradlinig von einer Seite der Stellfläche nach außen gemessen. |
| `settingId` | string | Eindeutiger Verweis auf eine der angegebenen Einstellungen. |
| `settings` | array | Eindeutig gekennzeichnete Einstellungen mit den angegebenen Standardwerten im obersten Geltungsbereich. |
| `settlementUnit` | string | Genauer Name der Inlandswährung, in der die Abrechnungskosten verglichen werden. |
| `sharePercent` | number | Angegebener prozentualer Anteil eines Teils am Ganzen. 1 steht für 1 %. |
| `shares` | integer | Angegebene Anzahl ganzer Anteile eines eindeutig bezeichneten Inhabers in seiner Anteilsklasse. |
| `sizeUnit` | string | Gemeinsame Einheit der angegebenen Elementgrößen. |
| `shelf` | string | Exakte Beschriftung des Regalbodens, auf dem eine Produktreihe platziert wird. |
| `shelves` | array | Geordnete Regalebenen im Planogramm eines Einzelhandelsgeschäfts. |
| `sideSeats` | integer | Anzahl der Sitzplätze in jedem der beiden Seitenblöcke einer Reihe. |
| `slabThickness` | integer | Angegebene vertikale Dicke des im Schnitt gezeichneten Materials. |
| `slackLabel` | string | Bezeichnung der berechneten Zeit, um die sich ein paralleler Arbeitsstrang ohne Verschiebung des Endtermins verzögern kann, etwa „Pufferzeit“ oder „Spielraum“. |
| `spend` | number | Ausgegebener Betrag auf der gemeinsamen Währungsbasis. |
| `spotRate` | number | Angegebener Betrag in Inlandswährung je Fremdwährungseinheit für ein Kassakursszenario. |
| `stack` | integer | Seitliche Position eines Stapels in einer Staubucht, beginnend bei 1. |
| `stacks` | integer | Anzahl der nebeneinanderliegenden Stapelplätze in einer Containerbucht. |
| `stops` | array | Geordnete Haltestellen eines angegebenen Reiseverlaufs. |
| `strands` | array | Eindeutige Kennungen der durchgehenden Stränge eines Geflechts in ihrer Anfangsreihenfolge. |
| `sheet` | object | Angegebene ursprüngliche Abmessungen eines ebenen Blatts und genaue gemeinsame Längeneinheit. |
| `scores` | array | Punktzahlen eines Kandidaten. |
| `scenarios` | array | Angegebene benannte Betriebsbedingungen oder alternative Prognosereihen in der festgelegten Reihenfolge. |
| `scope` | array | Vorgegebene kumulierte Zielmenge zum Ende jedes Zeitraums in einem Burn-up-Diagramm. Sie kann sich von Zeitraum zu Zeitraum ändern. |
| `scopeLabel` | string | Überschrift für die kumulierte Gesamtmenge, der sich die erledigte Arbeit in einem Burn-up-Diagramm annähert. |
| `samples` | array | Eindeutig gekennzeichnete numerische Rohbeobachtungen mit genauer Gruppenzuordnung. |
| `sampleSize` | integer | Anzahl der unabhängigen Beobachtungen, die nach derselben Stichprobenregel zur Annahmeprüfung ausgewertet werden. |
| `section` | string | Abschnitt, zu dem eine Aufgabe gehört. |
| `sections` | array | Geordnete Abschnitte eines Dokuments oder eines physischen Profils mit Zweck, Inhalt oder gemessener Geometrie. |
| `setupDuration` | integer or number | Angegebene Dauer jedes Rüstvorgangs in einem festgelegten Modell für wiederkehrende Arbeiten. |
| `segment` | integer | Kennzeichnung des hervorgehobenen festen Segments eines benannten Modells. |
| `segments` | array | Segmente eines Ringdiagramms, gleichrangige Sektoren eines schematischen Rads, Teilbeiträge zu einer Summe, Segmente einer gemeinsamen Mengen- und Wertverteilung oder feste Bevölkerungsgruppen einer Adoptionskurve. |
| `selectedIndex` | integer | Angegebener Index eines diskreten Ausgabewerts oder einer Abdeckungsstichprobe. Er legt fest, welche Berechnung hervorgehoben wird. |
| `sensitivities` | array | Unsichere Eingangsgrößen einer Sensitivitätsanalyse, bei der jeweils eine Größe verändert wird, mit ihren unteren und oberen Testwerten sowie den jeweiligen Ergebnissen. |
| `series` | array | Benannte Datenreihen eines Diagramms mit je einem Wert pro Kategorie. |
| `sequences` | array | Vollständige, eindeutig gekennzeichnete Symbolfolgen mit festgelegten Rollen und Startversätzen in der Quelle. |
| `sequence` | string | Exakte Zeichen in der angegebenen Reihenfolge einer festgelegten Symbolfolge. |
| `shearStress` | number | Angegebene symmetrische Schubspannungskomponente mit Vorzeichen gemäß der festgelegten Konvention für zueinander senkrechte Flächen. |
| `shearHeight` | integer | Angegebene gemeinsame Höhe der Trennlinie zwischen Zylinderkern und Gehäuse über der festgelegten Bezugslinie der Schlüsselauflage. |
| `serviceId` | string | Eindeutiger Verweis auf einen angegebenen Dienst. |
| `services` | array | Dienste, die als Karten dargestellt oder auf Bahnen für Ausfallzeiten gekennzeichnet werden. |
| `sessionCount` | integer | Zahl der gemessenen Sitzungen, die am Seitenanfang beginnen, als ganze Zahl angegeben. |
| `sets` | array | Benannte Mengen, dargestellt durch umschließende Grenzen oder Zeilen mit einer Legende zur Mengenzugehörigkeit. |
| `sides` | array | Seiten eines Vergleichs. |
| `sites` | array | Angegebene Standorte mit ihrer Lage und Eigenschaften wie gemessenen Volumina oder genauen Arbeitszeitfenstern und UTC-Versätzen. |
| `side` | string | Angegebene Spielpartei einer Schachfigur in der festgelegten Stellung oder Seite eines paarweisen Vergleichs, zu der ein Element gehört. |
| `slopes` | array | Sich füllende Speicher, dargestellt als Hänge eines Hügels, jeweils mit einer pro Zeitraum hinzukommenden Menge und einer kritischen Tiefe. |
| `slots` | array | Zeitfenster am Seitenrand eines Kalenderrasters, von oben nach unten angeordnet. |
| `softLabel` | string | Überschrift für die weichen Faktoren eines Modells, das seine Elemente in harte und weiche Faktoren unterteilt. |
| `solutions` | array | Angegebene Lösungsvorschläge mit eindeutiger Zuordnung zu Verbesserungsmöglichkeiten. |
| `species` | string | Angegebene Teilchenart aus der Menge der unterstützten Arten. |
| `span` | object | Angegebener Teilbereich geordneter Zeiträume mit den exakten Namen des ersten (`start`) und letzten Zeitraums (`end`). |
| `standingPercent` | integer | Angegebener ganzzahliger Prozentsatz des ursprünglich intakten Elements, der noch steht. 100 bedeutet unversehrt. |
| `spins` | array | Angegebene konventionelle Spinbesetzungen eines Orbitals. |
| `spools` | array | Als Garnrollen dargestellte Positionen, jeweils mit der angegebenen Ausgangsmenge und der verbleibenden Menge. |
| `standard` | string | Bezeichnung des Standards, der Regel oder der Vorgehensweise zur Sicherung einer erreichten Verbesserung. |
| `stage` | string | Phase, in der sich ein Element befindet. |
| `stages` | array | Phasen eines Prozesses, eines Kreislaufs, eines Trichters oder einer Customer Journey. |
| `stageNames` | array | Angegebene übersetzte Überschriften der festen Phasen eines Modells in ihrer Reihenfolge. |
| `stations` | array | Angegebene benannte Stationen einer schematischen Reise oder genaue Stationsverweise in der Reihenfolge, in der eine Route durchlaufen wird. |
| `stackLabel` | string | Bezeichnung des Inhalts einer als Heuhaufen dargestellten durchsuchten Menge, etwa „Geprüfte Kartenzahlungen“. |
| `stitchCount` | integer | Angegebene Anzahl der im Ausschnitt enthaltenen Maschenpositionen je festgelegter Maschenreihe. |
| `start` | integer or number or string | Anfang eines Bereichs als Datum in der angegebenen Schreibweise, numerischer Grenzwert oder ganzzahliger Positionsindex. |
| `startCount` | integer | Anzahl der ursprünglichen Einheiten einer geschlossenen Kohorte beim Eintreffen am ersten Prüfpunkt. |
| `startLabel` | string | Bezeichnung des Ausgangspunkts einer Route als Gegenstück zum erreichten Ziel (`outcome`). |
| `stateCode` | string | Exakte aus zwei Buchstaben bestehende Kennung eines Bundesstaats im festgelegten geografischen Atlas. |
| `startMinute` | integer | Beginn eines wiederkehrenden Arbeitszeitfensters in Minuten seit Mitternacht nach Ortszeit. |
| `startPercent` | number | Anfangswert einer angegebenen Grenze in Prozentpunkten. 1 steht für 1 %. |
| `states` | array | Festgelegte Zustände eines Zustandsautomaten oder einer Kohorte mit paarweiser Klassifikation. |
| `stats` | array | Ergänzende Kennzahlen. |
| `status` | string | Statustext. |
| `statusLabel` | string | Überschrift der Statusspalte. |
| `staves` | array | Bewertete Faktoren, dargestellt als Fassdauben mit einer Höhe entsprechend ihrer jeweiligen Punktzahl. Die kürzeste Daube bestimmt den möglichen Füllstand des Fasses. |
| `steps` | array | Schritte eines Prozesses. |
| `systems` | array | Systeme, Ressourcen oder Zuständigkeiten, zu denen Personen Zugang haben. Für jeden Eintrag ist die Zahl der Berechtigten als ganze Zahl angegeben. |
| `stones` | array | Eindeutig gekennzeichnete schwarze oder weiße Steine auf genau angegebenen Schnittpunkten eines vollständigen endlichen Spielbretts. |
| `strategies` | array | Vorgeschlagene Maßnahmen mit eindeutigen Verweisen auf die Faktoren, die sie miteinander verbinden. |
| `safetyStock` | integer or number | Angegebene Reserve, die im festgelegten Bestandsmodell beim Wareneingang noch vorhanden ist. |
| `strengths` | object | Quadrant der Stärken. |
| `strings` | array | Vollständige geordnete Liste der Instrumentensaiten mit dem jeweils angegebenen Zustand „gegriffen“, „leer“ oder „gedämpft“. |
| `submittedCount` | integer | Größe der ursprünglichen Kohorte beim Eintritt in einen angegebenen Prüfprozess. |
| `sunElevation` | number | Angegebener Sonnenstand in Grad über dem Horizont in der Ebene senkrecht zur Wand. |
| `supplier` | string | Eindeutige, über alle Ausgabenkategorien hinweg einheitliche Lieferantenkennung. |
| `supplierId` | string | Eindeutiger Verweis auf den Lieferanten, der einer Aufgabe ursprünglich zugewiesen war. |
| `suppliers` | array | Eindeutig gekennzeichnete Lieferanten in einem festgelegten Abdeckungsmodell mit Eins-zu-eins-Zuordnung. |
| `supportedCombinations` | array | Vollständige angegebene Liste der zulässigen Kombinationen exakt bezeichneter, gleichzeitig eingesetzter Versionen. |
| `swingLength` | integer | Angegebene radiale Reichweite eines schwenkbaren Flügels im festgelegten Schwenkbereich. |
| `tables` | array | Tische an genau angegebenen Koordinaten mit ihren Stellflächen und Stuhlzahlen in einem festgelegten Raumplan. |
| `taktSeconds` | number | Verfügbare Produktionszeit in Sekunden je benötigter Einheit. |
| `targetDate` | string | Angegebenes Zieldatum für das unabhängige Meilensteinziel. |
| `tariffPeriods` | array | Lückenlos aufeinanderfolgende Zeitintervalle mit genau angegebenen Preisen pro Einheit auf der Zeitskala eines Tages. |
| `thickness` | number | Angegebene Materialstärke oder radiale Aufbautiefe in der festgelegten Längeneinheit. |
| `threshold` | integer | Angegebener numerischer Schwellenwert, der eine Grenze für eine Verteilung oder Genehmigung festlegt. |
| `timing` | object | Vollständige Angaben zu den verstrichenen Zeitspannen und ihrer gemeinsamen Einheit. |
| `thresholds` | array | Geordnete, durch eine Richtlinie vorgegebene Grenzwerte zur Klassifikation gemessener Zustände. |
| `tiersHigh` | integer | Höchstzahl der übereinander tragbaren Containerlagen. |
| `time` | number | Zeitpunkt einer Beobachtung oder eines Ereignisses auf einer gemeinsamen, ausdrücklich festgelegten Zeitachse. |
| `tooCheap` | number | Anteil der Befragten, die einen bestimmten Preis zu günstig finden. |
| `tooExpensive` | number | Anteil der Befragten, die einen bestimmten Preis zu teuer finden. |
| `topHeight` | integer | Angegebene Höhe der Oberkante einer senkrechten Anzeige. |
| `tradedUnits` | integer | Angegebenes Handelsvolumen einer beobachteten Handelssitzung. |
| `transientRate` | number | Nettodeckungsbeitrag je an Einzelgäste verkauftem Zimmer. |
| `turns` | integer | Angegebene Anzahl vollständiger Umdrehungen in einem geometrischen Modell. |
| `variantCount` | integer | Gesamtzahl der beobachteten Versuchspersonen in der Variantengruppe eines Experiments. |
| `variantSuccesses` | integer | Anzahl der beobachteten Conversions in der Variantengruppe. |
| `versions` | array | Angegebene Hardware- oder Softwareversionen mit genauen zeitlichen Grenzen des Supports. |
| `verticalRise` | integer | Angegebener Höhengewinn entlang eines Rampenabschnitts. |
| `viewpoints` | array | Angegebene Beobachtungspositionen im Schnitt entlang der Sichtlinie. |
| `volatility` | number | Standardabweichung der Rendite in Prozent für denselben Anlagehorizont. |
| `volumeDivisor` | number | Vorgegebenes Paketvolumen je Einheit Volumengewicht nach der festgelegten Versandregel. |
| `voteWeight` | integer | Ganzzahliges Stimmgewicht, über das eine namentlich genannte genehmigungsberechtigte Person verfügt. |
| `walkSeconds` | number | Wegezeit der Bedienperson in Sekunden nach dem aktuellen Schritt. |
| `warpEnds` | array | Geordnete, eindeutig gekennzeichnete Kettfäden in Längsrichtung in einem angegebenen Ausschnitt eines Bindungsplans. |
| `watts` | number | Festgelegte elektrische Last in Watt für die Planung. |
| `weftPicks` | array | Geordnete, eindeutig gekennzeichnete quer verlaufende Schusseinträge in einem angegebenen Ausschnitt eines Bindungsplans. |
| `subcauses` | array | Mitwirkende Faktoren eine Ebene unterhalb einer Ursache in einer Ursache-Wirkungs-Analyse, die jeweils erklären, warum diese Ursache auftritt. |
| `subject` | object | Gegenstand der Beschreibung oder Beurteilung. |
| `subjectLabel` | string | Überschrift über dem gemeinsamen Gegenstand. |
| `peerLabel` | string | Bezeichnung der Vergleichsgruppe, an der der betrachtete Gegenstand gemessen wird. |
| `subtext` | string | Zeile unter dem Diagrammtitel. |
| `suffix` | string | Einheit oder Größenordnung nach einer Zahl. |
| `support` | string | Interner Prozess oder internes System, das die Leistungserbringung an einer Station der Customer Journey unterstützt. |
| `supportEnd` | string | Datum, ab dem der für eine Version angegebene Support nicht mehr gilt. |
| `supportLabel` | string | Übersetzte Bezeichnung der Gruppe der unterstützenden Aktivitäten einer Wertkette, zusammen mit den übersetzten Blocküberschriften angegeben. |
| `supports` | array | Benannte Quellen, von denen der betrachtete Gegenstand abhängt, jeweils mit dem angegebenen Betrag und der Angabe, ob die Quelle noch besteht, gefährdet oder weggefallen ist. |
| `supportActivities` | array | Unterstützende Aktivitäten einer Wertkette von oben nach unten, jeweils mit Titel und angegebenem Anteil. |
| `symbols` | array | Exakte Definitionen einer Token-Grammatik für literale Token oder für Verweise auf Nichtterminale, deren innere Struktur nicht ausgewertet wird. |
| `targetLabel` | string | Bezeichnung der angegebenen Ziel- oder Planwerte, etwa neben der Zielmarke einer Messanzeige oder über einer Planspalte. |
| `targetLevel` | string | Exakte Bezeichnung der angegebenen Stufe, die ein Element erreichen soll. |
| `targetPeriod` | string | Exakt angegebene Kategorie, bis zu der die Arbeit fällig ist, durch eine Markierung quer durch das Diagramm gekennzeichnet. |
| `system` | object | System, das ein Kontextdiagramm beschreibt. |
| `target` | integer or number | Angegebene Bezugsgröße für einen Messwert. |
| `targetPercent` | number | Angegebener Zielanteil eines Zeitfensters in Prozent. Der Eingabewert `99.9` steht für 99,9 %. Die Differenz zu 100 ist der zulässige Spielraum. |
| `tieBreak` | string | Ausdrücklich festgelegte Vorrangregel für den Fall, dass die berechneten Zuteilungsreste genau gleich sind. |
| `teeth` | integer | Angegebene tatsächliche Zähnezahl eines Zahnrads. |
| `tags` | array | Abgerundete Schlagwortetiketten an einem Element. |
| `takeaways` | array | Nummerierte Kernaussagen. |
| `tasks` | array | Aufgaben einer Checkliste, Matrix oder Zeitplanung oder benannte Arbeitsstränge mit angegebenen Schätzungen ihrer Abschlusszeiten. |
| `terms` | array | Bestandteile eines angegebenen Ausdrucks oder einer Gleichung in der ursprünglichen Lesereihenfolge. |
| `text` | string | Text einer Zelle oder Notiz. |
| `thought` | string | Gedanken der Person an einer Station der Customer Journey. |
| `threats` | object | Quadrant der Bedrohungen. |
| `tier` | integer | Kennzeichnung der hervorgehobenen Stufe. |
| `tierName` | string | Bezeichnung der angegebenen Stufe einer Produktreihe, der ein Angebot angehört. |
| `timeUnit` | string | Benannte gemeinsame Zeiteinheit für die Größen eines zeitlichen Modells. |
| `timeToPlateau` | string | Zeit bis zum Erreichen des Produktivitätsplateaus im breiten Einsatz, angegeben auf einer festen Skala. |
| `timeToPlateauLabel` | string | Übersetzte Überschrift der Legende zur Dauer bis zum Erreichen des Produktivitätsplateaus, zusammen mit den übersetzten Phasennamen angegeben. |
| `timeReference` | string | Angegebener gemeinsamer zeitlicher Bezugspunkt für gemessene Ereignisse oder Beobachtungszeiträume. |
| `timeRange` | object | Ausgewähltes Intervall auf einer vorgegebenen gemeinsamen Zeitachse. Anfang und Ende sind als numerische Koordinaten dieser Achse oder als genaue Kalenderdaten angegeben. |
| `timers` | array | Angegebene Zeitgeberintervalle mit eindeutigen Verweisen auf die zugehörigen Nachrichten. |
| `tiers` | array | Preisstufen. |
| `tiles` | array | Flächenproportionale Teile einer Treemap, jeweils mit Angabe der zugehörigen Gruppe. |
| `title` | string | Überschrift einer Karte, eines Blocks oder des gesamten Diagramms. |
| `to` | string | Eindeutige Kennung des Zieldatensatzes einer Beziehung oder einer festgelegten Operation. |
| `todayDoor` | integer | Nummer des Countdown-Türchens für den aktuellen Tag, beginnend bei 1. |
| `toCardinality` | string | Anzahl der Exemplare der Entität `to`, die an einer Beziehung beteiligt sind. |
| `tone` | string | Farbe eines Elements mit inhaltlicher Bedeutung. |
| `topLeft` | string | Beschriftung des Quadranten oben links. |
| `topRight` | string | Beschriftung des Quadranten oben rechts. |
| `tools` | array | Als Werkzeuge eines Multifunktionswerkzeugs dargestellte Funktionen, jeweils entsprechend dem angegebenen Nutzungsanteil ausgeklappt. |
| `topic` | string | Zentrales Thema einer Mindmap. |
| `topic` | string | Kanal, in dem ein Produzent veröffentlicht oder aus dem ein Konsument liest, als Beschriftung der jeweiligen Verbindung. |
| `totalCount` | integer | Gesamtzahl der Elemente in einer durchsuchten Menge, als ganze Zahl angegeben. |
| `totalLabel` | string | Beschriftung einer berechneten Summe. |
| `touchpoints` | array | Berührungspunkte der Person mit dem Produkt an einer Station der Customer Journey. |
| `tracks` | array | Parallele Bahnen mit Schritten. |
| `trackedCount` | integer | Mitgliederzahl der beobachteten Gruppe auf einer bestimmten Ebene, als ganze Zahl angegeben. |
| `trackedLabel` | string | Bezeichnung der Gruppe, deren Anteil über mehrere Ebenen hinweg verfolgt wird. |
| `traits` | array | Für eine Seite aufgeführte Merkmale. |
| `turn` | string | Angegebene Spielpartei, die in der festgelegten Stellung auf einem endlichen Spielbrett am Zug ist. |
| `turnLabel` | string | Überschrift für die durch `turn` angegebene Spielpartei, deren Uhr gerade läuft oder die am Zug ist, etwa „Gegenseite am Zug“. |
| `transitions` | array | Übergänge zwischen Zuständen, jeweils von einer genau bezeichneten Zustands-ID zu einer anderen, bei einer zugeordneten Kohorte mit Häufigkeitsangaben. |
| `unalignedLabel` | string | Legendeneintrag für eine falsch ausgerichtete Markierung, etwa „Fehlausrichtung“ in der Sprache der Anfrage. |
| `unavailable` | integer | Angegebene ganze Einheiten der Kapazität (`capacity`) eines Mitglieds, die im Zeitraum nicht zur Verfügung stehen, etwa Urlaubstage. |
| `unavailableLabel` | string | Überschrift für die nicht nutzbaren Kapazitätseinheiten, etwa „Urlaub“. |
| `uncapturedLabel` | string | Beschriftung der gezählten Beobachtungen unterhalb des niedrigsten angegebenen Preises oder Schwellenwerts, die keine Stufe erfasst, etwa „Preis zu hoch“. |
| `unknownLabel` | string | Anzeigetext für nicht verfügbare oder nicht angegebene Beobachtungen zur Unterscheidung vom bekannten Wert null. |
| `unions` | array | Angegebene Elternpaare mit genauer Zuordnung der jeweiligen Kinder. |
| `unit` | string | Einheit der Werte. |
| `uniformLoad` | number | Angegebener positiver Betrag einer Last, die gleichmäßig über eine modellierte Spannweite wirkt. |
| `unitDuration` | integer or number | Angegebene Bearbeitungsdauer je ganzer Einheit in einem festgelegten Arbeitsmodell. |
| `unitValue` | number | Angegebener Betrag, für den ein einzelnes Zählsymbol steht, etwa ein Chip, eine Marke oder ein Block. Er hat dasselbe Präfix und dieselbe Größenordnung wie die Werte, die er ohne Rest teilt. |
| `utilizationLabel` | string | Überschrift für den berechneten, gerundeten Anteil der angegebenen Kapazität, der genutzt wird oder online ist, etwa „In Betrieb, gerundet“. |
| `unitPrice` | integer or number | Angegebener nicht negativer Geldbetrag, der je Einheit innerhalb einer Nutzungsstufe oder eines linearen Kostenmodells berechnet wird. |
| `variableCost` | integer | Angegebene nicht negative variable Kosten je Einheit in ganzen Untereinheiten der Währung für ein festgelegtes Kostenmodell. |
| `value` | integer or number or string | Größe als Zahl oder Anzahl ganzer Einheiten bei maßstabsgetreuer Darstellung, als Text bei Wiedergabe in der angegebenen Schreibweise. |
| `viewportHeight` | integer | Angegebene Höhe des beim Seitenaufruf ohne Scrollen sichtbaren Bereichs in Pixeln. |
| `valueLabel` | string | Überschrift über den Werten, etwa zur Bedeutung der Blasengröße oder zum tatsächlichen Zeitraum einer Prognose. |
| `values` | array | Je ein Wert pro Spalte, Option, Kategorie oder indizierter Stichprobe. |
| `variables` | array | Angegebene Definitionen boolescher Eingänge in ihrer Reihenfolge. |
| `verdict` | string | Schlussfolgerung einer Beurteilung. |
| `vertices` | array | Geordnete Eckpunkte eines ebenen Polygons im festgelegten Koordinatensystem. |
| `via` | string | Protokoll oder Zeitangabe für den Weg einer Anfrage von der vorherigen zur aktuellen Station, als Beschriftung der Verbindung. |
| `vitalStatus` | string | Angegebener Lebensstatus einer Person, lebend oder verstorben, unabhängig davon, ob die zugehörigen Daten bekannt sind. |
| `wait` | integer or number | Angegebene Wartezeit zwischen dem Ende der vorherigen und dem Beginn der aktuellen Aktivität in der gemeinsamen Zeiteinheit der Aktivitäten. |
| `wholeLabel` | string | Überschrift für die angegebene Gesamtmenge, die einer kleineren Menge gegenübergestellt wird, etwa „Alle Datenquellen“. |
| `weakPeriod` | string | Exakter Name des angegebenen Zeitraums, dessen neu hinzugekommene Schicht anfällig ist und innerhalb der Anhäufung markiert wird. |
| `weaknesses` | object | Quadrant der Schwächen. |
| `weight` | integer | Angegebener ganzzahliger prozentualer Anteil eines Kriteriums an einer gewichteten Gesamtsumme. |
| `weights` | array | Benannte Mengen an angegebenen Positionen einer Ebene mit zwei Achsen. Jede zieht den berechneten Schwerpunkt proportional zu ihrer Größe in ihre Richtung. |
| `weekdays` | array | Sieben angegebene Anzeigenamen der Wochentage von Montag bis Sonntag. |
| `weekdayIndex` | integer | Index von 0 bis 6 in der festgelegten Reihenfolge von Montag bis Sonntag. |
| `words` | array | Exakte Wortvorkommen in der Reihenfolge der Quelle. Angaben zu grammatischen Rollen und Verweise auf Bezugswörter sind nur enthalten, wenn das Modell sie verwendet. |
| `winner` | string | Eindeutiger Verweis auf den siegreichen Teilnehmer eines angegebenen Wettkampfergebnisses. |
| `winnerScore` | string | Angegebenes Ergebnis des Siegers eines Wettkampfs in seiner ursprünglichen Schreibweise. |
| `workingDaysDue` | integer | Angegebene Anzahl der anrechenbaren Tage, die nach Eingang zu zählen sind. |
| `workingWeekdays` | array | Angegebene Ordnungszahlen der Wochentage, die in einem Kalender üblicherweise als Arbeitstage zählen. |
| `workstreamId` | string | Eindeutiger Verweis auf einen angegebenen Arbeitsstrang. |
| `x` | integer or number or string | Position oder Verschiebungskomponente auf der horizontalen Achse als benannte Stufe oder bei maßstabsgetreuer Darstellung als Zahl. |
| `voltage` | integer or number | Angegebene elektrische Potenzialdifferenz in Volt. |
| `width` | integer or number | Angegebene horizontale Ausdehnung einer räumlichen Form oder eines gerenderten Zeilenrahmens in der festgelegten Koordinateneinheit. |
| `workstreams` | array | Eindeutig gekennzeichnete parallele Arbeitsstränge mit einem angegebenen Zeitplan für aufeinanderfolgende Arbeitsorte. |
| `xLower` | integer | Angegebene untere Grenze eines zweiachsigen Regelbereichs auf der horizontalen Achse. |
| `xUpper` | integer | Angegebene obere Grenze eines zweiachsigen Regelbereichs auf der horizontalen Achse. |
| `yearIndex` | integer | Seit dem Investitionsdatum verstrichenes Jahr, beginnend bei 1. |
| `yLower` | integer | Angegebene untere Grenze eines zweiachsigen Regelbereichs auf der vertikalen Achse. |
| `yUpper` | integer | Angegebene obere Grenze eines zweiachsigen Regelbereichs auf der vertikalen Achse. |
| `zIndex` | integer | Angegebene ganzzahlige CSS-Stapelebene eines positionierten Rechtecks im übergeordneten Stapelkontext. `auto` ist ausgeschlossen. |
| `treadDepth` | integer or number | Angegebene waagerechte Auftrittstiefe jeder einzelnen Stufe des festgelegten Treppenlaufs. |
| `top` | integer or number | Angegebener Abstand vom oberen Rand der Ausgangsgrafik nach innen, in der festgelegten Koordinateneinheit. |
| `waypoints` | array | Eindeutig gekennzeichnete räumliche Koordinaten oder geordnete eindeutige Verweise darauf gemäß den festgelegten Vorgaben für die Route. |
| `xAxis` | object | Horizontale Achse. |
| `xReversed` | boolean | Gibt an, ob die Werte der horizontalen Achse wie in der klassischen Marktwachstums-Marktanteils-Matrix nach links zunehmen. Die Daten und ihre Bedeutung bleiben unverändert. |
| `xSplit` | number | Schnittpunkt einer Trennlinie mit der horizontalen Achse, ausgedrückt als Wert auf dieser Achse. |
| `y` | integer or number or string | Position oder Verschiebungskomponente auf der vertikalen Achse als benannte Stufe oder bei maßstabsgetreuer Darstellung als Zahl. |
| `yAxis` | object | Vertikale Achse. |
| `zones` | array | Angegebene benannte Bereiche, die auf einer numerischen Skala schattiert dargestellt werden. |
| `zone` | object | Der eine vorgegebene passende Bereich einer numerischen Skala zwischen zu niedrigen und zu hohen Werten, mit Beschriftung und den Grenzen `start` und `end`. |
| `ySplit` | number | Schnittpunkt einer Trennlinie mit der vertikalen Achse, ausgedrückt als Wert auf dieser Achse. |
| `lowerQuartile` | number | Angegebenes 25. Perzentil einer Verteilung. |
| `median` | number | Angegebener Median einer Verteilung. |
| `upperQuartile` | number | Angegebenes 75. Perzentil einer Verteilung. |
| `upperMultiple` | number | Angegebener Höchstwert eines Schätzbereichs an einem Meilenstein als Vielfaches des End- oder Referenzwerts. |
| `lowerMultiple` | number | Angegebener Mindestwert eines Schätzbereichs an einem Meilenstein als Vielfaches des End- oder Referenzwerts. |
| `estimateMultiple` | number | Angegebene Schätzung an einem Meilenstein als Vielfaches des End- oder Referenzwerts. |
| `conditions` | array | Geordnete Namen boolescher Bedingungen. |
| `rules` | array | Überschneidungsfreie Entscheidungsfälle mit Prüfbedingungen und jeweils einer angegebenen Aktion. |
| `tests` | array | Je eine Vorgabe „ja“ (`yes`), „nein“ (`no`) oder „beliebig“ (`any`) pro boolescher Bedingung in der festgelegten Reihenfolge. |
| `sources` | array | Geordnete Namen der Ausgangspunkte gemessener Flüsse. |
| `destinations` | array | Geordnete Namen der Ziele gemessener Flüsse. |
| `year` | string | Jahr eines Eintrags. |
| `roles` | array | Benannte Zuständigkeitsrollen einer RACI-Matrix. |
| `assignments` | array | Angegebene Kürzel für die Zuständigkeiten in der festgelegten Rollenreihenfolge oder vorgegebene boolesche Ausgaben mit eindeutiger Zuordnung zu Kombinationen von Eingangsbits. |
| `operator` | string | Angegebene Operation eines booleschen Gatters oder Rechenart, mit der ein Knoten eines Treiberbaums seine Einflussgrößen verknüpft. Zulässig sind Multiplikation (`times`), Addition (`plus`), Subtraktion (`minus`) und Division (`divide`). Bei einem Blatt ist `none` anzugeben. |
| `outputLabel` | string | Bezeichnung des berechneten Ausgangswerts eines booleschen Gatters. |
| `axes` | array | Geordnete numerische Dimensionen mit ihren angegebenen Skalen. |
| `driving` | array | Angegebene Kräfte, die eine bestimmte Änderung begünstigen. |
| `restraining` | array | Angegebene Kräfte, die einer bestimmten Änderung entgegenwirken. |
| `drivingLabel` | string | Überschrift für die Seite der Kräfte, die eine bestimmte Änderung begünstigen. |
| `restrainingLabel` | string | Überschrift für die Seite der Kräfte, die einer bestimmten Änderung entgegenwirken. |
| `strength` | integer | Angegebene ganzzahlige Stärke einer Kraft oder Beziehung auf einer festgelegten Ordinalskala. |
| `strengthLevels` | array | Angegebene Bezeichnungen der ordinalen Stärkestufen, beginnend mit der schwächsten. |
| `placed` | boolean | Gibt an, ob ein vorgegebener Teil eines Ganzen an seinem Platz ist oder fehlt. |
| `placedLabel` | string | Bezeichnung des Zustands vorhandener Teile in der Legende. |
| `missingLabel` | string | Bezeichnung des Zustands fehlender Teile in der Legende. |
| `placedCount` | integer | Zahl der Elemente einer Gruppe, die an ihrem Platz sind, als ganze Zahl angegeben. |
| `missingCount` | integer | Zahl der noch fehlenden Elemente einer Gruppe, als ganze Zahl angegeben. |
| `missed` | integer | Zahl der Elemente einer Gruppe, die bei Fristablauf unberücksichtigt blieben, als ganze Zahl angegeben. |
| `missedLabel` | string | Bezeichnung für den Zustand von Elementen, die den Stichtag verpasst haben, etwa „Anschluss verpasst“. |
| `shipped` | integer | Zahl der Elemente einer Gruppe, die fristgerecht aufgenommen wurden, als ganze Zahl angegeben. |
| `shippedLabel` | string | Bezeichnung für den Zustand von Elementen, die die Frist eingehalten haben, etwa „In der Veröffentlichung enthalten“. |
| `doneLabel` | string | Bezeichnung des Zustands erledigter Schritte in der Legende. |
| `pendingLabel` | string | Bezeichnung des Zustands noch offener Schritte in der Legende. |
| `currentMember` | string | Exakter Name des angegebenen Mitglieds, das in einem Turnus gerade an der Reihe ist. |
| `availableLabel` | string | Legendeneintrag für Mitglieder, die zur Verfügung stehen, wenn sie an der Reihe sind. |
| `awayLabel` | string | Legendeneintrag für Mitglieder, die abwesend sind, wenn sie an der Reihe sind. |
| `threat` | string | Angegebene Gefahr, die auf eine Reihe von Schutzmaßnahmen trifft. |
| `loss` | string | Angegebener Schaden, der entsteht, wenn eine Gefahr alle Schutzmaßnahmen überwindet. |
| `lostLabel` | string | Gemeinsame Überschrift für die zwischen den Stufen eines Trichters ausgeschiedenen und an einer Stelle zusammengefassten Einheiten, etwa „Herausgefiltert“ oder „Nicht eingestellt“. |
| `lossAmount` | number | Angegebener finanzieller oder vergleichbarer Verlust durch ein einzelnes Ereignis. |
| `hazard` | object | Angegebene Quelle eines möglichen Schadens in einer Bow-Tie-Analyse. |
| `topEvent` | object | Angegebener Verlust der Kontrolle über eine Gefahr, getrennt von den späteren Folgen. |
| `consequences` | array | Angegebene mögliche Folgen eines Kontrollverlusts. |
| `barriers` | array | Angegebene Maßnahmen zur Prävention oder Wiederherstellung mit eindeutiger Zuordnung zu Ursachen- oder Folgenpfaden. |
| `path` | string | Eindeutige Kennung des Ursachen- oder Folgenpfads, zu dem eine Barriere gehört. |
| `times` | array | Angegebene streng ansteigende Zeitgrenzen. Je zwei benachbarte Grenzen bestimmen ein Beobachtungsintervall des Signals. |
| `trajectories` | array | Vollständige Verläufe von Kohorten durch alle benannten Phasen. Die genaue Zuordnung zu den Knoten und die Anzahl der Mitglieder bleiben für jeden vollständigen Verlauf erhalten. |
| `vectors` | array | Angegebene benannte kartesische Komponenten derselben Größe mit Vorzeichen, dargestellt in einem gemeinsamen euklidischen Maßstab. |
| `flows` | array | Angegebene Materialflüsse zwischen Beständen und ausdrücklich festgelegten Modellgrenzen, jeweils durch das Ventil für die Flussrate gekennzeichnet. |
| `polarity` | string | Angegebener positiver (`positive`) oder negativer (`negative`) kausaler Einfluss. Bei sonst unveränderten Einflüssen ändert sich die Zielgröße in derselben oder in der entgegengesetzten Richtung wie die Ausgangsgröße. |
| `windowSize` | integer | Angegebene Anzahl aufeinanderfolgender Beobachtungen für eine rückblickende gleitende Berechnung. |
| `window` | string | Vorgegebener gemeinsamer Beobachtungsumfang oder gemeinsames Zeitfenster für den gemessenen Austausch unter Gleichrangigen. |
| `windowDays` | integer | Angegebene Dauer des Zeitfensters in ganzen Tagen, für das ein Ziel oder ein zulässiges Kontingent gilt. |
| `terminals` | array | Angegebene benannte elektrische Anschlüsse eines Widerstandsnetzwerks. |
| `triangles` | array | Angegebene Zuordnungen zu Dreiecken eines Netzes mit jeweils drei eindeutigen Knotenverweisen. |
| `resistors` | array | Eindeutig gekennzeichnete Widerstände mit positiven Widerstandswerten und den jeweils festgelegten unterstützten Rollen im Netzwerk. |
| `focalLength` | integer or number | Angegebene Brennweite oder Entfernung der Projektionsebene in einem festgelegten idealen optischen Modell und in der gemeinsamen Längeneinheit. |
| `objectDistance` | number | Angegebener Abstand des Gegenstands von der optischen Ebene einer idealen dünnen Linse. |
| `objectHeight` | number | Angegebene Höhe des Gegenstands über der optischen Achse in der gemeinsamen Längeneinheit des Linsenmodells. |
| `exons` | array | Angegebene genomische Exonintervalle oder genaue, geordnete Verweise eines Transkripts auf diese Intervalle. |
| `transcripts` | array | Angegebene vollständige Isoformen mit genauer Zuordnung und Reihenfolge der Exons. |
| `strand` | string | Angegebene genomische Transkriptionsrichtung (`plus` oder `minus`) nach einer ausdrücklich festgelegten Koordinatenkonvention. |
| `pressure` | integer or number | Angegebener Druck eines thermodynamischen Zustands. |
| `pressureUnit` | string | Genaue festgelegte Einheit des Zustandsdrucks. |
| `volume` | integer or number | Angegebenes physikalisches Volumen. |
| `volumeUnit` | string | Genaue festgelegte Einheit des physikalischen Volumens. |
| `compressionRatio` | integer or number | Angegebenes Verhältnis von Anfangs- zu Endvolumen eines Gases bei der Verdichtung. |
| `heatPressureRatio` | integer or number | Angegebenes Druckverhältnis bei einer festgelegten Wärmezufuhr unter konstantem Volumen. |
| `policies` | array | Angegebene alternative Ausschnitte aus Prozessregeln. |
| `activity` | object | Die einzelne angegebene aktive Aufgabe. |
| `completion` | object | Angegebene reguläre Folgeaufgabe. |
| `handler` | object | Angegebene bedingte Aufgabe zur Behandlung eines Ereignisses. |
| `cancelActivity` | boolean | Gibt an, ob ein festgelegtes angeheftetes Ereignis die zugehörige Aktivität beendet. |
| `pallet` | object | Angegebene nutzbare rechteckige Auflagefläche. |
| `cartons` | array | Eindeutig gekennzeichnete rechteckige Pakete in einer einzigen Lage mit ursprünglichen Abmessungen, Position in der Ebene und Ausrichtung. |
| `parameter` | number | Angegebener dimensionsloser Parameter einer festgelegten Kurvenkonstruktion. |
| `samplingRate` | integer or number | Angegebene konstante Anzahl von Abtastungen je Zeiteinheit. |
| `frequency` | integer or number | Angegebene Anzahl der Schwingungen je Zeiteinheit. |
| `signals` | array | Eindeutig gekennzeichnete analytische Signalmodelle. |
| `density` | integer or number | Angegebene Masse je Volumeneinheit eines festgelegten homogenen Materials. |
| `densityUnit` | string | Genau festgelegte Einheit der Masse je Volumeneinheit. |
| `baseline` | integer or number | Angegebener Abstand zwischen den optischen Zentren der Kameras in einem festgelegten Stereomodell. |
| `backlog` | object | Angegebene Phase, in der Einträge vor einem Engpass warten, mit Beschriftung und ganzzahliger Anzahl der wartenden Einträge. |
| `constraint` | object | Angegebener Engpass, den eine Warteschlange durchläuft, mit Beschriftung und Kapazität je festgelegter Zeiteinheit. |
| `passed` | object | Angegebene Phase, die Einträge nach einem Engpass erreichen, mit Beschriftung und ganzzahliger Anzahl der bereits durchgelaufenen Einträge. |
| `closed` | boolean | Gibt an, ob ein angegebener Kanal derzeit nichts durchlässt und daher keine Durchsatzrate hat. |
| `tubes` | array | Gefäße eines Gestells, jeweils bis zum angegebenen Wert im Verhältnis zum eigenen Zielwert gefüllt. |
| `concluded` | boolean | Gibt an, ob ein angegebener Versuch oder ein Programm beendet ist oder noch läuft. |
| `concludedLabel` | string | Bezeichnung des abgeschlossenen Zustands in der Ausdrucksweise der Anfrage. Sie wird angegeben, sobald mindestens ein Eintrag abgeschlossen ist. |
| `controls` | array | Benannte Schutzvorkehrungen, die einen gemeinsamen Gegenstand tragen, jeweils mit der Angabe, ob sie intakt oder durchtrennt sind. |

## Optionen

| Name | Typ | Bedeutung |
| --- | --- | --- |
| `accent` | color | Einzelne Akzentfarbe, die das Designschema vorgibt. |
| `accents` | colors | Je eine Akzentfarbe pro Seite oder Datenreihe, vorgegeben vom Designschema. |
| `alignment` | choice | Gemeinsame Option für die Textausrichtung. |
| `avatarShape` | choice | Gemeinsame Option für die Form des Avatars. |
| `borderWeight` | choice | Gemeinsame Option für die Rahmenstärke der Karten. |
| `cardFill` | choice | Gemeinsame Option für die Füllung der Karten. |
| `cardShape` | choice | Gemeinsame Option für den Eckenradius der Karten. |
| `colors` | choice | Gemeinsame Option für eine Akzentfarbe oder eine eigene Farbe je Element. |
| `columns` | number | Gemeinsame Option für die Spaltenzahl des Rasters. |
| `finish` | choice | Gemeinsame Option für das Material. |
| `iconPaint` | choice | Gemeinsame Option für die Füllung der Icons. |
| `iconShape` | choice | Gemeinsame Option für die Form der Icon-Plakette. |
| `iconShell` | boolean | Gemeinsame Option für die weiße Trägerfläche um die Icon-Plakette. |
| `iconSize` | choice | Gemeinsame Option für die Größe der Icon-Plakette. |
| `lineStyle` | choice | Gemeinsame Option für die Strichelung der Verbindungslinien. |
| `lineWeight` | choice | Gemeinsame Option für die Linienstärke. |
| `markerKind` | choice | Gemeinsame Option für die Art der Meilensteinmarkierung. |
| `markerSize` | choice | Gemeinsame Option für die Größe der Meilensteinmarkierung. |
| `palette` | colors | Gemeinsame Option für die Farbpalette des Stils. |
| `shadow` | choice | Gemeinsame Option für den Schatten der Karten. |
| `spacing` | choice | Gemeinsame Option für die Abstände. |
| `totals` | boolean | Gibt an, ob die berechneten Summen angezeigt werden. |
| `typography` | choice | Gemeinsame Option für die Abstufung der Schriftgrößen. |
