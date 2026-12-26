# Nomi dei campi e delle opzioni

[Guida principale](../it.md) · [Come contribuire](./contributing.md) · [Riferimento in inglese](../vocabulary.md)

Qui trovi i nomi dei campi di contenuto e delle opzioni dei modelli di diagramma stabili. Un modello di IA legge questi nomi in ogni schema di risposta. Chi sviluppa e verifica i diagrammi li incontra in centinaia di modelli. Usa ovunque lo stesso nome per lo stesso concetto.

Le tabelle riportano la traduzione del [riferimento in inglese](../vocabulary.md) usato da `designVocabularyIssues`. Esegui `npm run check -- <id>` per richiamare `node bin/svgdiagram.js check`. Il controllo rifiuta i nomi assenti dal riferimento, i nomi già elencati con un tipo non ammesso e le modifiche a un’opzione condivisa che vanno oltre l’etichetta e il valore predefinito. La [guida per chi contribuisce](./contributing.md) spiega come creare un modello.

## Regole per la scelta dei nomi

- Assegna un solo significato a ogni nome. Elenca più tipi solo quando forme diverse esprimono lo stesso concetto. Un `value` è un numero quando lo rappresenti in scala e un testo quando lo mostri come è stato scritto.
- Prima di aggiungere un nome, verifica se ne esiste già uno che esprime il concetto. Se serve un nome nuovo, aggiungilo con il tipo e il significato nella stessa modifica che introduce il modello.
- Scegli il campo per un titolo o un’etichetta in base alla sua funzione.
  - `title` è il titolo di una scheda, di un blocco o dell’intero diagramma.
  - `name` è il nome proprio di un’entità autonoma, come una persona, un piano, un’opzione, un insieme, una corsia o un gruppo.
  - `label` è una breve etichetta su un elemento grafico diverso da una scheda, come un nodo, un arco, una barra, uno spicchio, un evento, un dato statistico o un asse.
- Per il testo secondario sotto uno di questi campi usa `description`, a prescindere dalla lunghezza. Il limite del campo e le istruzioni di scrittura ne determinano la lunghezza. Usa `points` per brevi frasi di supporto elencate sotto una voce.
- Scegli il nome in base al ruolo del campo nella struttura. Per esempio, un ramo può rappresentare un segmento di pubblico e un tag può indicare un canale. In questo caso usa `branches` e `tag` invece di `audiences` e `channel`. Riserva i nomi legati all’argomento ai modelli con un tema fisso, come i blocchi di una metodologia specifica o le espressioni da preferire e da evitare.
- Usa il plurale degli elementi per il nome della raccolta (`steps`, `nodes`, `stages`). Assegna un nome a ciascun ruolo di una coppia (`pros` e `cons`, `dos` e `donts`). Per l’intestazione di un ruolo o di una colonna usa `<role>Label`, ad esempio `prosLabel` o `statusLabel`.
- Indica gli estremi di un intervallo con `start` e `end`. Per gli estremi di un arco usa `from` e `to`, con un riferimento all’`id` di ciascun nodo.
- Per una variante appartenente a un insieme fisso usa `kind`. Per un colore che comunica un significato usa `tone`. Usa `status` per il testo dello stato e `tone` per il colore associato.
- Importa senza modifiche le opzioni di stile condivise da `DESIGN_STYLE_OPTIONS`, `LINE_STYLE_OPTIONS`, `TIMELINE_STYLE_OPTIONS`, `GRID_STYLE_OPTIONS` e `PERSON_STYLE_OPTIONS` con l’operatore spread. Il modello può cambiare l’etichetta per specificare cosa controlla l’opzione, ad esempio `Sub-item markers`. Può cambiare il valore predefinito quando la disposizione degli elementi lo richiede, ad esempio per tratteggiare il percorso di una roadmap curvilinea. La tabella delle opzioni comprende anche quelle che non rientrano nei gruppi condivisi.

## Campi di contenuto

| Nome | Tipo | Significato |
| --- | --- | --- |
| `ab` | string | Etichetta dell’intersezione tra il primo e il secondo insieme. |
| `aboveLabel` | string | Significato di un indicatore sopra la linea di riferimento fornita, riportato in legenda, ad esempio In perdita. |
| `absoluteColumn` | boolean | Mantieni invariata la coordinata di colonna fornita durante la copia della formula. |
| `absoluteRow` | boolean | Mantieni invariata la coordinata di riga fornita durante la copia della formula. |
| `acceptanceNumber` | integer | Numero massimo di difetti osservati ammesso dalla regola di campionamento per accettazione fornita. |
| `ac` | string | Etichetta dell’intersezione tra il primo e il terzo insieme. |
| `accessSide` | string | Lato fornito della sagoma in pianta, orientato rispetto alle pareti, da cui si estende la zona di servizio. |
| `accurateWithin` | number | Distanza massima fornita tra il centro e il punto medio degli impatti di un gruppo affinché il gruppo sia ancora considerato accurato, nell’unità comune. |
| `acquisitionCost` | number | Spesa di acquisizione di una coorte, calcolata sulla stessa base del margine di contribuzione successivo. |
| `active` | array | Dimensioni fornite degli elementi di un gruppo attualmente in lavorazione, nell’ordine di avvio, con un indicatore per elemento. |
| `activeCount` | integer | Numero intero fornito di unità in uso in un gruppo, al massimo pari alla sua `capacity`. |
| `actualCost` | number | Spesa cumulativa sostenuta entro la data di rendicontazione. |
| `actualCount` | integer | Quantità intera realizzata, misurata sulla stessa base di quella pianificata. |
| `added` | integer | Quantità intera fornita di lavoro aggiunto all’ambito di attività in un periodo, confrontata con il lavoro completato nello stesso periodo. |
| `adoptionPercent` | number | Percentuale fornita degli utenti o degli account destinatari che utilizzano una funzionalità, dove 1 rappresenta l’1%. Se assente, la percentuale non è ancora disponibile. |
| `actualMass` | number | Massa misurata fornita di un collo o di un pacco. |
| `ad` | string | Etichetta dell’intersezione tra il primo e il quarto insieme. |
| `accounts` | array | Conti di mastro forniti, ciascuno con un identificativo, utilizzati da un insieme finito e completo di registrazioni contabili. |
| `accountId` | string | Riferimento esatto al conto di mastro fornito su cui viene effettuata una registrazione. |
| `action` | string | Azione compiuta dalla persona in una fase del percorso. |
| `actors` | array | Persone o client che utilizzano il sistema in un diagramma di contesto. |
| `adapterVersion` | string | Riferimento esatto fornito alla versione dell’adattatore in una combinazione di versioni compatibili simultaneamente. |
| `adapterVersions` | array | Etichette complete fornite per l’asse delle versioni dell’adattatore. |
| `addressableCount` | integer | Numero fornito di record del sottoinsieme classificato come indirizzabile secondo la classificazione indicata. |
| `ageIndex` | integer | Età di sviluppo all’interno di una coorte di origine, con indice a partire da 1. |
| `ageMonths` | integer | Numero fornito di mesi interi da cui un elemento esiste o è in sospeso. |
| `ages` | array | Numero fornito di giorni interi di lavorazione per ciascun elemento attualmente in corso, con un indicatore per elemento, nell’ordine della richiesta. |
| `agents` | array | Soggetti forniti, ciascuno con un identificativo e un modello dichiarato di preferenza per le risorse. |
| `ageRange` | object | Intervallo fornito di età esatte selezionato su un asse comune delle età dichiarato. |
| `after` | object or string or number | Lato del confronto relativo al dopo o valore di una riga relativo al dopo, numerico se rappresentato in scala. |
| `afterLabel` | string | Nome del lato relativo al dopo in un grafico prima/dopo, riportato in legenda. |
| `aisle` | integer | Corsia di stoccaggio numerata a partire da 1. |
| `aisleClearance` | integer | Distanza fornita dal frontale del cassetto chiuso al piano di rispetto, misurata lungo la direzione di scorrimento. |
| `aisles` | integer | Numero di corsie di stoccaggio parallele. |
| `aisleSpacing` | number | Distanza in metri tra gli assi centrali di corsie adiacenti. |
| `alignedLabel` | string | Significato di un indicatore allineato, riportato in legenda, ad esempio Allineato nella lingua della richiesta. |
| `aliveThrough` | integer | Ultimo anno fornito in cui la persona risultava in vita, se non viene fornito l’anno di morte. |
| `allocations` | array | Quote fornite di un insieme completo di risorse, ciascuna con un identificativo, assegnate a soggetti o a iniziative raggruppate. |
| `alternatePath` | array | Punti di passaggio esatti, in ordine, sul percorso alternativo tra gli estremi comuni ai percorsi. |
| `alternatives` | array | Sequenze ordinate e mutuamente esclusive di riferimenti esatti a simboli all’interno di una clausola grammaticale fornita. |
| `angleUnit` | string | Unità di misura fornita per una grandezza angolare. |
| `annualDemand` | number | Numero previsto di unità di magazzino consumate in un anno. |
| `answer` | string | Risposta sull’arco entrante in un nodo dell’albero decisionale. |
| `answerSeconds` | number | Tempo massimo di attesa previsto come obiettivo, in secondi, prima di rispondere a un contatto. |
| `appliedLoads` | array | Carichi forniti con posizioni o impronte esatte in un modello statico dichiarato. |
| `area` | number | Superficie fornita di un piano o di un gruppo di locali, nell’unità spaziale comune. |
| `arrival` | integer or number | Istante di arrivo fornito per un record, espresso in una coordinata temporale comune. |
| `arrivalRate` | integer or number | Tasso di arrivo del lavoro fornito per unità di tempo dichiarata in un modello di coda. |
| `arrivals` | array | Orari di arrivo forniti per i record di una corsia, riferiti allo stesso giorno e allo stesso sistema orario. |
| `aspect` | string | Aspetto confrontato in una riga prima/dopo. |
| `artboard` | object | Limiti forniti dell’area piana dichiarata per l’elaborato grafico. |
| `assemblies` | array | Sottoassiemi forniti, ciascuno con un identificativo e il numero di copie necessarie per un assieme finito. |
| `assemblyId` | string | Riferimento esatto a un assieme o sottoassieme fornito. |
| `assessments` | array | Valutazioni univoche dell’idoneità o del grado di preparazione per ciascuna coppia ruolo–candidato. |
| `asset` | object | Grafica di origine fornita con il relativo identificativo e le dimensioni geometriche. |
| `assets` | array | Attività finanziarie disponibili per un portafoglio su un orizzonte temporale comune. |
| `assignedSeats` | integer | Postazioni di lavoro assegnate a un gruppo di lavoro all’interno di un blocco di scrivanie. |
| `asOf` | string | Ora fornita nel formato a 24 ore HH:MM in cui è stato rilevato lo stato. |
| `attributes` | array | Attributi in base ai quali si confrontano le opzioni. |
| `atoms` | array | Atomi forniti, ciascuno con un identificativo, in un modello di Lewis finito dichiarato. |
| `atRiskLabel` | string | Dicitura in legenda per le parti individuate come a rischio perché poggiano su una parte fragile, ad esempio Cade insieme a essa. |
| `atRiskTimes` | array | Istanti forniti in ordine strettamente crescente a partire da 0, in corrispondenza dei quali si tracciano le tacche sull’asse temporale di un grafico di sopravvivenza e si riportano in tabella i conteggi calcolati dei soggetti a rischio. |
| `audience` | string | Destinatari di un piano o di un servizio rappresentato nella mappa. |
| `averageAssets` | number | Valore medio del totale delle attività nel periodo di rendicontazione. |
| `averageEquity` | number | Patrimonio netto medio nel periodo di rendicontazione, riferito alla stessa quota di pertinenza dell’utile netto. |
| `axis` | object | Unico asse denominato di uno spettro, con la relativa etichetta e gli estremi inferiore e superiore. |
| `averageLabel` | string | Intestazione di una riga o di un indicatore che rappresenta una media calcolata. |
| `backLabel` | string | Nome della fila posteriore di una disposizione su due file, riservata agli elementi volutamente rinviati, ad esempio In secondo piano. |
| `backstage` | string | Attività di servizio che si svolge in una fase del percorso senza essere visibile al cliente. |
| `ballots` | array | Record distinti delle schede di voto con preferenze ordinate e relativi conteggi forniti. |
| `bands` | array | Intervalli di una quantità fatturata in base all’utilizzo. |
| `bandwidth` | number or integer | Semilarghezza fornita del supporto di lisciamento, espressa nell’unità dell’asse delle osservazioni secondo il modello di densità dichiarato. |
| `bankTransactions` | array | Movimenti forniti dell’estratto conto bancario con i gruppi di riconciliazione esplicitamente noti, se presenti. |
| `bars` | array | Barre di un grafico a barre o a colonne. |
| `base` | number | Risultato fornito dello scenario di base rispetto al quale si misurano le variazioni nell’analisi di sensibilità. |
| `baseCharge` | integer | Importo fisso dovuto prima di applicare eventuali scaglioni progressivi di utilizzo. |
| `baseLabel` | string | Intestazione che identifica lo scenario di base di un’analisi di sensibilità, ad esempio Scenario di base. |
| `baselineCount` | integer | Numero di misurazioni iniziali utilizzate per stimare i limiti di riferimento del processo. |
| `basket` | string | Identificativo esatto del carrello relativo a un acquisto registrato. |
| `baskets` | array | Carrelli o scontrini con un nome, relativi a prodotti acquistati insieme. |
| `bay` | integer | Posizione di prelievo numerata a partire da 1, contando dalla corsia trasversale anteriore. |
| `bays` | integer | Numero di postazioni di lavoro o posizioni di stoccaggio ripetute lungo un blocco o una corsia. |
| `baySpacing` | number | Distanza in metri tra posizioni di prelievo successive. |
| `benefit` | integer | Beneficio additivo espresso in unità intere attribuibile a un progetto selezionato. |
| `benefitUnit` | string | Unità di misura comune dei benefici additivi dei progetti. |
| `better` | string | Direzione favorevole fornita per una metrica, verso valori più alti o più bassi. |
| `ball` | object | Riferimento fornito per la posizione del pallone in direzione della porta in una rilevazione dichiarata delle posizioni in campo. |
| `basis` | string | Indica se i valori del grafico sono quantità o percentuali di un unico totale. |
| `bearing` | integer | Angolo di provenienza del vento fornito in gradi, misurato in senso orario su un piano nord/est dichiarato. In caso di calma, il valore è esplicitamente null. |
| `bids` | array | Ordini con identificativo, prezzo e quantità in un registro di allocazione. |
| `billedQuantity` | integer | Numero intero fornito di unità addebitate su una riga di fattura abbinata. |
| `billedUnitPrice` | number | Prezzo unitario fornito addebitato su una riga di fattura abbinata. |
| `bleed` | number | Estensione fornita dell’elaborato grafico oltre la linea di rifilo finale su ogni lato. |
| `bonds` | array | Legami forniti, ciascuno con un identificativo, tra atomi specificati esattamente in un modello finito dichiarato. |
| `boats` | array | Elementi rappresentati come imbarcazioni ormeggiate che galleggiano su un livello di riferimento fornito, ciascuna posizionata rispetto a tale livello in base al proprio valore fornito. |
| `both` | integer | Popolazione appartenente esattamente a entrambi gli insiemi dichiarati in una rilevazione relativa a due insiemi. |
| `backgroundTint` | integer or number | Componente di sfondo fornita per uno dei coloranti di stampa dichiarati. |
| `bc` | string | Etichetta dell’intersezione tra il secondo e il terzo insieme. |
| `before` | object or string or number | Lato del confronto relativo al prima o valore di una riga relativo al prima, numerico se rappresentato in scala. |
| `beforeLabel` | string | Nome del lato relativo al prima in un grafico prima/dopo, riportato in legenda. |
| `belowLabel` | string | Significato di un indicatore sulla linea di riferimento fornita o al di sotto di essa, riportato in legenda, ad esempio Redditizio a questo prezzo. |
| `bestFor` | string | Circostanze in cui un’opzione è la scelta giusta. |
| `billingMode` | string | Modalità di fatturazione degli scaglioni di utilizzo. |
| `birthAssignment` | string | Indicazione esplicita fornita del sesso assegnato alla nascita, compresa l’eventuale dichiarazione che non è stato assegnato alcun sesso. |
| `birthYear` | integer | Anno di nascita fornito per una persona secondo il calendario gregoriano. |
| `bins` | array | Intervalli numerici forniti e relativi conteggi delle osservazioni. |
| `binWidth` | integer | Ampiezza di ciascun intervallo in una distribuzione suddivisa in intervalli di uguale ampiezza. |
| `booked` | number | Valore degli ordini acquisiti e confermati, espresso nella valuta e per il periodo indicati. |
| `bottomHeight` | integer | Altezza fornita del bordo inferiore di un espositore verticale. |
| `breakdown` | array | Sottoparti fornite in cui è suddivisa una parte del totale, la cui somma corrisponde esattamente a quella parte. |
| `breakdownOf` | string | Etichetta esatta della parte del totale a cui si riferisce la scomposizione. |
| `breakers` | array | Circuiti di un quadro elettrico in ordine numerico, ciascuno con il carico fornito rapportato alla propria capacità e l’indicazione dell’eventuale scatto dell’interruttore. |
| `bits` | string | Combinazione esatta dei bit di ingresso nell’ordine dichiarato delle variabili booleane. |
| `block` | string | Blocco fisso dell’area di lavoro occupato da una voce. |
| `blockers` | array | Ostacoli che insieme formano un’unica barriera, ciascuno rappresentato come un corso di muratura, a partire dalla base. |
| `blockersLabel` | string | Nome della barriera formata dagli ostacoli, riportato come intestazione sopra di essi. |
| `blocks` | array | Blocchi etichettati di un’area di lavoro, ciascuno contenente dei punti, oppure elementi fissi di uno schema di riferimento denominato. |
| `boardSize` | integer | Numero fornito di intersezioni su ciascun asse di una tavola di gioco finita e completa. |
| `borderWidth` | integer or number | Spessore fornito del bordo della grafica di origine, espresso nell’unità dichiarata per le sue coordinate. |
| `bottomLeft` | string | Etichetta del quadrante in basso a sinistra. |
| `bottomRight` | string | Etichetta del quadrante in basso a destra. |
| `bottom` | integer or number | Rientro fornito rispetto al limite inferiore dell’originale, espresso nell’unità dichiarata per le coordinate. |
| `boundary` | object | Gruppo esterno che contiene tutti gli altri gruppi. |
| `boxes` | array | Ingombri forniti di riquadri opachi posizionati, con la gerarchia esatta dei contesti di appartenenza e i livelli di sovrapposizione originali. |
| `branches` | array | Rami che si diramano da un argomento centrale. |
| `branchLabel` | string | Intestazione sopra i nomi dei rami. |
| `budget` | integer or number | Limite di spesa fornito per un pacchetto, un’offerta ammissibile o un registro degli impegni, espresso nell’unità dichiarata per gli importi. |
| `buffers` | array | Riserve di sicurezza fornite, ciascuna con un margine disponibile e l’esposizione che grava su di esso, espressi nella stessa unità di misura. |
| `buffer` | integer | Riserva per imprevisti dichiarata in unità intere per un piano o un’implementazione. |
| `bufferUsed` | integer | Unità intere della riserva per imprevisti utilizzate fino a un punto di controllo. |
| `buckets` | array | Fasce con un limite massimo, riempite in rigoroso ordine di priorità a partire da un unico importo fornito. Ciascuna fascia assorbe fino alla propria capacità prima di trasferire l’eccedenza alla successiva. |
| `cabinetDepth` | integer | Lunghezza fornita dal retro del mobile al frontale chiuso lungo l’asse di scorrimento di un cassetto. |
| `calendars` | array | Calendari identificati con i giorni esatti della settimana che di norma vengono conteggiati. |
| `callouts` | array | Etichette che indicano parti di un soggetto. |
| `candidateLabel` | string | Intestazione della colonna dei candidati. |
| `candidates` | array | Opzioni di una decisione basata su punteggi o su una graduatoria. |
| `candidateStarts` | array | Due posizioni iniziali fornite, ciascuna con un’etichetta, per l’attività spostabile in un confronto. |
| `capitalCall` | number | Capitale versato dagli investitori in un fondo durante il periodo indicato. |
| `cards` | array | Schede di una disposizione a schede. |
| `capacity` | integer or number | Quantità disponibile di una risorsa, fornita esplicitamente ed espressa sulla stessa base degli impegni. |
| `capacityLabel` | string | Intestazione che identifica la quantità disponibile della risorsa indicata esplicitamente. |
| `cars` | array | Cabine o gruppi di ascensori forniti, con i rispettivi nomi e i piani esatti che servono. |
| `cartonLength` | number | Lunghezza fornita della base del cartone nella direzione longitudinale del pallet. |
| `cartonWidth` | number | Larghezza fornita della base del cartone nella direzione trasversale del pallet. |
| `cashFlows` | array | Incassi o pagamenti con data, attribuiti a progetti di investimento. |
| `cashReceived` | number | Somma effettivamente incassata durante il periodo per il contratto dichiarato o per l’intero registro delle liquidazioni. |
| `caught` | integer | Numero intero fornito delle unità conteggiate che una rete di sicurezza, un controllo o una politica ha bloccato, affiancato al numero di quelle sfuggite attraverso le falle. |
| `ceiling` | number | Valore limite della risposta prevista dal modello per un canale soggetto a saturazione. |
| `censored` | integer | Soggetti per i quali l’osservazione termina all’età specificata senza che sia stato osservato alcun evento. |
| `centerSeats` | integer | Numero di posti nel blocco centrale di una fila. |
| `challenges` | array | Obiezioni fornite, collegate alle specifiche argomentazioni a sostegno della tesi, con le rispettive risposte. |
| `changeLabel` | string | Intestazione della variazione calcolata rispetto al periodo precedente, ad esempio rispetto a luglio. |
| `channels` | array | Canali di comunicazione con nome, spesa e parametri del modello di risposta. |
| `cheap` | number | Quota dei partecipanti al sondaggio che ritengono un dato prezzo basso, compresi quelli che lo ritengono troppo basso. |
| `checkpoints` | array | Punti di controllo registrati, come copie di ripristino, rilevazioni dello stato con data o finestre di previsione con data. |
| `choice` | string | Alternativa decisionale a cui appartiene un esito. |
| `choices` | array | Alternative categoriali fornite, associate a specifiche dimensioni identificate per nome. |
| `claim` | string | Tesi centrale fornita, esaminata nel diagramma argomentativo. |
| `claims` | array | Casi di perdita indipendenti forniti, valutati secondo una regola comune applicata a ciascun evento. |
| `classes` | array | Classi di biglietti con nome e valore nominale. |
| `clientVersion` | string | Riferimento esatto fornito alla versione del client in una combinazione di versioni compatibili simultaneamente. |
| `clientVersions` | array | Etichette complete fornite per l’asse delle versioni del client. |
| `cliffMonths` | integer | Mesi di servizio prima della prima maturazione dei diritti. |
| `closePrice` | number | Prezzo di chiusura fornito per una singola seduta osservata. |
| `closures` | array | Date di eccezione fornite in cui si sospende il lavoro normalmente previsto. |
| `cohort` | string | Coorte esatta di un’osservazione. |
| `color` | string | Colore del materiale fisico o dell’ingrediente rappresentato in sezione, espresso come valore letterale esadecimale a sei cifre. |
| `combinations` | array | Selezioni con nome che comprendono esattamente una delle opzioni fornite per ciascuna dimensione categoriale. |
| `completed` | integer | Quantità di lavoro completata in un periodo, fornita in unità intere e sottratta al lavoro ancora in sospeso. |
| `commissionPercent` | number | Provvigione marginale sulle vendite, espressa in percentuale degli ordini acquisiti attribuiti alla fascia. |
| `commitments` | array | Fabbisogni pianificati di risorse forniti, che possono lasciare inutilizzata parte della capacità o superarla. |
| `compartments` | array | Suddivisioni uguali di dimensioni fisse di un unico contenitore, nell’ordine fornito, ciascuna con una quantità fornita rappresentata da unità conteggiate singolarmente. |
| `capInsets` | object | Rientri forniti nelle coordinate di origine che definiscono regioni angolari fisse e una fascia centrale estensibile su ciascun asse. |
| `categories` | array | Etichette ordinate lungo l’asse delle categorie di un grafico o rami di cause raggruppati. |
| `category` | string | Categoria riportata sopra il titolo di una scheda o riferimento esatto alla categoria di una causa conteggiata. |
| `cells` | array | Celle di una griglia, ciascuna posizionata tramite `row` e `column`. |
| `children` | array | Appartenenze dei nodi figli fornite nell’ordine originale. |
| `chromosomes` | array | Record forniti dei cromosomi omologhi identificati e dotati di centromero in un corredo cromosomico completo a scopo illustrativo. |
| `clauses` | array | Clausole ordinate fornite per la grammatica dei token, ciascuna con le proprie sequenze alternative e i propri limiti di occorrenza invariati. |
| `classLabels` | object | Traduzioni complete facoltative delle classi fisse di un grafico di classificazione. |
| `cliffLabel` | string | Intestazione che identifica la soglia oltre la quale uno stato ordinato può precipitare bruscamente nel disordine, ad esempio Precipizio dell’autocompiacimento. |
| `causes` | array | Cause di un’analisi causa-effetto, raggruppate sotto una categoria o associate a percorsi specifici che conducono a un evento di perdita di controllo. |
| `center` | string | Etichetta visualizzata al centro di un anello, di una sovrapposizione o di un riquadro dedicato alla modifica proposta. |
| `cd` | string | Etichetta della sovrapposizione tra il terzo e il quarto insieme. |
| `centerLabel` | string | Intestazione che indica cosa rappresenta `center`, ad esempio un obiettivo comune. |
| `championLabel` | string | Intestazione che indica il titolo del vincitore assoluto di un torneo a eliminazione diretta, ad esempio Campione. |
| `change` | string | Variazione fornita per una metrica, visualizzata così com’è scritta. |
| `changeovers` | array | Tempi di attrezzaggio forniti per il passaggio da uno specifico stato operativo a un altro, distinti per direzione. |
| `changes` | array | Righe di confronto prima/dopo. |
| `attacks` | array | Attacchi musicali forniti in ordine, con durate espresse nell’unità di pulsazione dichiarata. |
| `barres` | array | Barré forniti, ciascuno eseguito con un solo dito su corde specifiche dello strumento in corrispondenza di un unico tasto. |
| `baseId` | string | Faccia di origine esatta che funge da riferimento per l’orientamento di piegatura dichiarato del poliedro. |
| `characteristics` | array | Caratteristiche tecniche fornite di cui vengono mostrate le relazioni e le correlazioni a coppie. |
| `characteristicId` | string | Riferimento esatto a una caratteristica tecnica fornita. |
| `characteristicIds` | array | Riferimenti esatti alle caratteristiche tecniche fornite che formano una coppia non ordinata ai fini della correlazione. |
| `check` | object | Decisione a cui torna il flusso a ogni nuovo tentativo. |
| `checked` | boolean | Indica se un’attività è completata. |
| `chasm` | string | Nota sul divario tra i primi adottanti e la maggioranza iniziale in una curva di adozione. |
| `chip` | string | Breve testo del contrassegno di un passaggio. |
| `chipKind` | string | Tipo di contenuto del contrassegno di un passaggio. |
| `code` | string | Codice breve di un simbolo, costituito da una sola lettera o cifra, che identifica una voce di `codes`. |
| `codes` | array | Legenda di una griglia codificata, con ciascun codice e il relativo significato. |
| `cohorts` | array | Gruppi che hanno iniziato nello stesso momento, ciascuno con il numero iniziale di membri e quelli che conserva in ogni periodo successivo. |
| `colorants` | array | Insieme completo fornito delle componenti di inchiostro da stampa identificate secondo il modello di separazione dichiarato. |
| `column` | integer or string | Colonna della cella, indicata da un indice a base zero o dall’identificativo esatto fornito per la colonna, come dichiarato nel contratto. |
| `committed` | number | Valore aggiuntivo delle opportunità di vendita confermate, esclusi gli ordini già acquisiti. |
| `comparisonLabel` | string | Nome visualizzato esatto del gruppo o della serie di confronto forniti. |
| `comparisonValue` | number | Valore fornito per il termine di confronto nello stesso momento e sulla stessa base di osservazione. |
| `componentUses` | array | Quantità di componenti fornite per ciascun esemplare dei sottoassiemi identificati. |
| `containers` | array | Container identificati con livello, pila e destinazione di scarico. |
| `contracts` | array | Accordi commerciali con nome e date di preavviso e rinnovo. |
| `contribution` | number | Margine di contribuzione fornito per il prodotto al netto dei costi variabili, espresso nella stessa unità monetaria dei ricavi. |
| `controlCount` | integer | Numero totale di soggetti osservati nel gruppo di controllo di un esperimento. |
| `controlSuccesses` | integer | Conversioni osservate nel gruppo di controllo. |
| `coreRadius` | number | Raggio fornito della superficie esterna dell’anima, sotto l’eventuale materiale avvolto. |
| `correlation` | number | Coefficiente di correlazione tra i rendimenti delle due attività finanziarie dichiarate. |
| `cost` | integer or number | Investimento richiesto da un progetto indivisibile o importo totale comparabile di un’offerta fornita. |
| `costCells` | array | Insieme completo delle rilevazioni di costo fornite per le coppie scenario–opzione identificate esplicitamente. |
| `courses` | array | Occorrenze identificate e ritagliate dei ranghi di maglia fornite nell’ordine dichiarato. |
| `columnAxis` | string | Etichetta dell’asse delle colonne. |
| `columns` | array | Colonne di una tabella o di una griglia. |
| `components` | array | Parti di un unico assieme o parti elencate all’interno di uno strato. |
| `coefficients` | array | Coefficienti lineari ordinati forniti, corrispondenti esattamente alle variabili X e Y indicate per nome. |
| `conclusion` | object | Conclusione tratta da un sottoinsieme dei nodi forniti, con la relativa etichetta e i nodi che ne fanno parte nell’ordine di percorrenza del ciclo. |
| `constraints` | array | Disequazioni lineari con nome fornite per definire un dominio ammissibile continuo. |
| `contours` | array | Contorni chiusi identificati dei bersagli, forniti secondo un modello spaziale dichiarato esplicitamente. |
| `cons` | array | Argomenti a sfavore. |
| `consLabel` | string | Intestazione degli argomenti a sfavore. |
| `consumers` | array | Nodi che leggono dati da un nodo centrale. |
| `contenderLabel` | string | Intestazione che indica chi concorre per un numero fisso di posti, ad esempio Candidati o SKU. |
| `contenders` | array | Nomi esatti forniti dei concorrenti per un numero fisso di posti definito da `capacity`, con quelli a cui la richiesta assegna un posto elencati per primi. |
| `continuation` | array | Passaggi successivi al superamento della verifica di un nuovo tentativo. |
| `condition` | string | Fenotipo fornito il cui stato osservato è indicato per ciascuna persona secondo una legenda comune. |
| `consultandId` | string | Riferimento esatto alla persona fornita che richiede la consulenza. |
| `count` | integer | Numero di osservazioni o membri forniti in un intervallo, una coorte, una combinazione di categorie o una traiettoria completa, di unità in una composizione completa di cento unità, di gettoni forniti esplicitamente in un posto di una rete di Petri, di coppie di elettroni condivise in un legame di Lewis dichiarato o di simboli consecutivi consumati o emessi da un’operazione dichiarata. |
| `countLabel` | string | Intestazione dei conteggi forniti, ad esempio Membri iniziali accanto alle righe delle coorti. |
| `counts` | array | Conteggi forniti delle osservazioni in intervalli consecutivi di uguale ampiezza di una distribuzione. |
| `cutoff` | integer | Limite superiore incluso del tempo trascorso per una partenza dichiarata. |
| `days` | number | Giorni trascorsi nello stato attuale. |
| `deadline` | integer | Tempo massimo fornito entro il quale completare tutte le attività richieste secondo il modello dichiarato, misurato dall’istante iniziale. |
| `deals` | array | Vendite concluse in ordine cronologico, attribuite allo stesso periodo di calcolo delle provvigioni. |
| `defectPercentages` | array | Percentuali di difettosità della popolazione fornite sulla scala 0–100 per una regola di campionamento fissa. |
| `deliverySite` | object | Coordinate ed etichetta fornite per la destinazione finale della spedizione. |
| `demand` | integer | Unità previste di domanda transitoria in un periodo di capacità. |
| `peakDemand` | number | Picco previsto fornito che una risorsa deve sostenere, espresso nella stessa unità di misura della sua `capacity`. |
| `demandLabel` | string | Intestazione che indica cosa misurano i picchi di domanda forniti, ad esempio Picco di domanda previsto. |
| `devices` | array | Apparecchiature installate con posizioni nel rack e carico elettrico. |
| `dimensionUnit` | string | Unità di misura lineare comune fornita per le dimensioni esterne degli imballaggi. |
| `directDistance` | number | Distanza fornita da un punto di origine al sito di ricezione lungo il percorso diretto. |
| `dispatches` | array | Partenze con nome fornite, con orari limite riferiti allo stesso orologio. |
| `displayDistance` | integer | Posizione orizzontale fornita dello schermo su un asse comune della sezione. |
| `displayPlane` | object | Posizioni e limiti verticali forniti per uno schermo in una sezione delle linee di vista. |
| `distance` | integer | Scostamento all’indietro in byte, fornito rispetto alla posizione di uscita corrente in un modello dichiarato di decodifica per valori letterali e copie. |
| `densityModel` | string | Modello matematico di smussamento fornito esplicitamente, distinto dai valori osservati e da una distribuzione della popolazione dedotta per inferenza. |
| `correlations` | array | Correlazioni qualitative fornite tra coppie esatte di caratteristiche tecniche. |
| `coverage` | string | Dichiarazione esplicita della completezza delle osservazioni fornite e, se pertinente, della condizione iniziale. |
| `crossings` | array | Operazioni locali fornite di incrocio dei fili con passaggio sopra o sotto, nell’ordine di origine. |
| `crossoverLabel` | string | Didascalia del primo periodo in cui la crescita calcolata raggiunge l’importo dei versamenti effettuati, ad esempio La crescita supera i versamenti. |
| `criteria` | array | Criteri in base ai quali si valutano i candidati o le opzioni. |
| `critical` | number | Livello fornito al quale un sistema di accumulo diventa instabile, espresso sulla stessa scala della quantità accumulata. |
| `currentLabel` | string | Nome dei valori correnti o valutati forniti, ad esempio l’indicazione del livello attuale nella legenda di una scala di maturità. |
| `currentLevel` | string | Nome esatto del livello fornito assegnato a un elemento nella valutazione attuale. |
| `currentStage` | string | Titolo esatto della fase fornita raggiunta in un percorso. |
| `currentMarker` | object | Livello attuale esatto e didascalia che lo contrassegna. |
| `cta` | string | Testo dell’invito all’azione per un piano tariffario. |
| `cycles` | array | Cicli di miglioramento successivi in ordine cronologico, ciascuno con il relativo periodo, il livello raggiunto e lo standard che ha permesso di mantenerlo. |
| `customerNeeds` | array | Esigenze dei clienti fornite con i relativi pesi espliciti di importanza relativa. |
| `cut` | object | Poligono fornito che definisce un taglio passante nel sistema di coordinate del foglio dopo l’ultima piegatura. |
| `dataType` | string | Tipo di un campo dati, così come scritto (uuid, text, timestamp). |
| `date` | string | Data o momento in cui accade qualcosa, così come scritto. |
| `dateLabel` | string | Intestazione della colonna delle date. |
| `delta` | number | Variazione di un indicatore. |
| `deltaUnit` | string | Unità di misura della variazione di un indicatore. |
| `department` | string | Reparto a cui appartiene un membro. |
| `deathYear` | integer | Anno di morte di una persona fornito secondo il calendario gregoriano. |
| `delay` | string | Entità del ritardo fornita per un elemento in ritardo, così come scritta, ad esempio 2 sett. |
| `deceased` | boolean | Indicazione esplicita fornita del fatto che una persona sia deceduta o meno. |
| `departure` | number | Istante di partenza fornito per un record abbinato, espresso in una coordinata temporale comune. |
| `departments` | array | Reparti che fanno capo a un responsabile. |
| `denominators` | array | Conteggi totali forniti in corrispondenza biunivoca con i numeratori o le categorie indicizzati. |
| `denominator` | integer | Numero totale di unità fornito come base per una quota esatta. Un valore null esplicito indica che il totale è sconosciuto. |
| `description` | string | Testo secondario sotto un titolo, un nome o un’etichetta. |
| `depth` | integer or number | Estensione orizzontale fornita lungo il secondo asse dell’ingombro in pianta di un locale o di un arredo. |
| `destination` | object | Posizione di destinazione fornita per una voce, espressa tramite `x` e `y` sugli stessi assi della posizione attuale. |
| `detailLabel` | string | Intestazione che indica quale aspetto del soggetto comune viene adattato da ciascun ramo. |
| `detractorsLabel` | string | Nome tradotto dei detrattori del Net Promoter Score, che assegnano un punteggio da 0 a 6 inclusi. |
| `dimensions` | array | Fattori categoriali con nome e relative alternative fornite. |
| `direction` | string | Direzione del cambiamento o del movimento, che indica se un indicatore è aumentato, diminuito o rimasto invariato oppure se una corrente si dirama da un flusso verso l’alto o verso il basso. |
| `downLabel` | string | Nome della classe fornita di correnti che si diramano da un flusso verso il basso. |
| `distanceFromStart` | number | Distanza fornita di una fermata dalla prima fermata lungo la stessa linea, espressa in `distanceUnit`. Vale 0 per la prima fermata. |
| `distanceUnit` | string | Unità di misura fornita comune alle distanze del percorso. |
| `distribution` | number | Importo restituito in denaro agli investitori del fondo durante il periodo. |
| `doLabel` | string | Intestazione delle cose da fare. |
| `dontLabel` | string | Intestazione delle cose da evitare. |
| `dropLabel` | string | Intestazione che indica la quota calcolata e arrotondata persa a ogni fase rispetto alla precedente, ad esempio Perdita rispetto alla fase precedente, arrotondata. |
| `donts` | array | Cose da evitare. |
| `dos` | array | Cose da fare. |
| `doors` | array | Caselle numerate di un conto alla rovescia, in ordine, ciascuna da aprire una volta completato il relativo lavoro. |
| `dropped` | array | Dimensioni fornite degli elementi di un gruppo scartati o mancati, con un segno per ciascun elemento. |
| `drawerDepth` | integer | Lunghezza fornita di un cassetto lungo il suo asse di traslazione. |
| `drawerHeight` | integer | Altezza verticale fornita di un cassetto. |
| `drawers` | array | Cassetti di un mobile dall’alto verso il basso, uno per categoria, ciascuno con un conteggio intero fornito. |
| `drawerTravel` | integer | Traslazione richiesta del cassetto, misurata a partire dalla posizione completamente chiusa. |
| `drawerWidth` | integer | Larghezza fornita del cassetto, perpendicolare al suo asse di scorrimento. |
| `drivingForces` | array | Fattori qualitativi forniti esplicitamente a sostegno di un cambiamento proposto. |
| `drivers` | array | Forze che fanno girare un volano. |
| `driverId` | string | Identità esatta fornita del componente motore in una trasmissione meccanica dichiarata. |
| `driverLength` | integer | Lunghezza fornita del controperno superiore, espressa nell’unità di lunghezza dichiarata. |
| `duration` | integer or number | Tempo trascorso fornito per un’attività, espresso in un’unica unità comune. |
| `durations` | array | Tempi trascorsi forniti nello stesso ordine delle attività di cui misurano la durata. |
| `demandRate` | integer or number | Tasso di consumo fornito per una scorta rappresentata nel modello, per unità di tempo indicata. |
| `deposit` | number | Importo costante fornito da aggiungere all’inizio di ogni periodo a un saldo a capitalizzazione composta. |
| `depositLabel` | string | Intestazione che indica le somme versate su un saldo a capitalizzazione composta, ad esempio I tuoi versamenti. |
| `depletionLabel` | string | Intestazione che indica il momento calcolato in cui si esaurirà la capacità ai ritmi di consumo attuali, ad esempio Esaurimento delle ore disponibili. |
| `durationLabel` | string | Intestazione che indica cosa rappresentano le durate raffigurate, ad esempio Giorni medi per fase. |
| `durationUnit` | string | Unità comune esatta in cui sono fornite le durate trascorse. |
| `earliest` | integer | Tempo minimo fornito dall’inizio al completamento in una stima a tre punti. |
| `earliestDate` | string | Prima data di consegna possibile fornita in un intervallo di previsione registrato esplicitamente. |
| `elapsed` | integer | Tempo già trascorso dall’inizio di una serie di durate consecutive, fornito nella loro unità comune. |
| `earnedValue` | number | Valore cumulativo previsto a budget per il lavoro svolto entro la data di rendicontazione. |
| `edgeLabel` | string | Significato di un collegamento tracciato tra nodi, riportato in legenda, ad esempio Integrato o Account condivisi. |
| `edges` | array | Collegamenti tra nodi. |
| `effect` | object | Problema o risultato spiegato da un’analisi di causa ed effetto. |
| `effectiveDate` | string | Data fornita in cui un evento o una modifica registrati hanno avuto effetto. |
| `effectLabel` | string | Nome breve del risultato osservato in un diagramma di causa ed effetto con conteggi. |
| `elements` | array | Elementi di un insieme o di un’intersezione. |
| `end` | integer or number or string | Estremo finale di un intervallo, espresso come data così come scritta, limite numerico o indice intero di una posizione. |
| `exposure` | number | Pressione o domanda fornita rispetto al margine di una riserva di sicurezza o ai limiti di un rischio, espressa nella stessa unità di misura. |
| `exposureLabel` | string | Intestazione che indica cosa misurano le esposizioni, ad esempio Impatto negativo sull’EBITDA. |
| `risks` | array | Rischi forniti, ciascuno con i propri limiti di propensione, tolleranza e capacità di assunzione del rischio e con l’esposizione attuale, tutti espressi in un’unica unità di misura comune. |
| `appetite` | number | Limite superiore fornito del rischio che un’organizzazione accetta attivamente, espresso nell’unità di misura dell’esposizione. |
| `tolerance` | number | Limite superiore fornito della variazione accettabile oltre la soglia di propensione al rischio, espresso nell’unità di misura dell’esposizione. |
| `endLabel` | string | Nome del punto di arrivo dei percorsi, corrispondente a `startLabel` per la partenza. |
| `endMinute` | integer | Minuto a partire dalla mezzanotte locale in cui termina una fascia lavorativa ricorrente. |
| `endPercent` | number | Valore finale di un limite fornito, espresso in punti percentuali, dove 1 rappresenta l’1%. |
| `energyReference` | string | Riferimento comune fornito per le coordinate energetiche. |
| `entries` | array | Voci di un elenco, di una cronologia, di una classifica o di una scala ordinale con nome. |
| `entrances` | array | Varchi paralleli forniti attraverso cui passano le persone, ciascuno con la coda attualmente in attesa, il numero di persone ammesse nell’intervallo di conteggio e l’indicazione di eventuale chiusura. |
| `entities` | array | Entità di un modello di dati, ciascuna rappresentata da un riquadro che ne elenca i campi. |
| `endpoints` | array | Punti spaziali di partenza e di arrivo forniti per un collegamento o un percorso. |
| `entity` | string | `id` dell’entità a cui appartiene un campo. |
| `equipment` | array | Ingombri in pianta delle attrezzature identificate e relative zone di servizio necessarie, forniti per un piano dichiarato. |
| `eventCount` | integer | Eventi osservati a una determinata età di follow-up tra i soggetti ancora a rischio. |
| `eventDate` | string | Data di calendario esatta fornita in cui entra in vigore la modifica indicata. |
| `eventLabel` | string | Etichetta breve di un evento o di una modifica forniti, visualizzata in corrispondenza del relativo limite temporale. |
| `events` | array | Punti o intervalli delimitati esplicitamente su una linea temporale. |
| `evidence` | string | Osservazione o proposizione di partenza fornita a sostegno di un’argomentazione, inclusa una proposizione osservata di cui si modella il rapporto di verosimiglianza condizionale. |
| `evidenceRecords` | array | Record forniti con indicazione esatta della provenienza delle evidenze da un unico record padre. |
| `excessLabel` | string | Intestazione che indica di quanto gli impegni pianificati superano la capacità in base al calcolo effettuato. |
| `expectedReturn` | number | Rendimento atteso dell’attività finanziaria in percentuale sull’orizzonte dichiarato. |
| `expensive` | number | Quota degli intervistati che considerano un dato prezzo elevato, inclusi quelli che lo considerano troppo elevato. |
| `experiments` | array | Prove proposte fornite e associate a specifiche soluzioni proposte. |
| `expiryYear` | integer | Anno solare in cui scade un contratto di locazione. |
| `externals` | array | Sistemi esterni al sistema in esame che quest’ultimo utilizza o che lo invocano. |
| `entrants` | array | Concorrenti identificati forniti per un tabellone di torneo dichiarato completo. |
| `electronPairs` | array | Coppie identificate di elettroni non leganti fornite e associate ad atomi specifici. |
| `exclusion` | object | Regione riservata fornita, non disponibile per il testo in linea in un modello di flusso dichiarato. |
| `eyeDistance` | integer | Posizione orizzontale fornita di un occhio su un asse comune della sezione. |
| `eyeHeight` | integer | Altezza fornita dell’occhio in una sezione delle linee di vista. |
| `facings` | integer | Numero di confezioni adiacenti visibili in una fila dello stesso prodotto. |
| `factor` | number | Fattore di variazione moltiplicativo fornito per una grandezza misurata per ogni intervallo completo. |
| `factors` | array | Fattori interni ed esterni identificati a cui fanno riferimento le strategie proposte. |
| `faces` | array | Pannelli identificati delle facce di un poliedro, forniti nelle posizioni esatte delle celle sul piano. |
| `failedSupplierId` | string | Riferimento esatto al fornitore rimosso dal modello di assegnazione. |
| `failure` | string | Problema verificatosi nell’unica fase che il processo contrassegna come non funzionante. |
| `firstAcceptedCount` | integer | Membri della coorte originaria che hanno superato la prima verifica. |
| `firstCompletion` | integer | Tempo trascorso fornito fino al primo completamento di un’azione ricorrente. |
| `firstDue` | integer | Prima scadenza fornita, misurata dall’inizio di una finestra di lavoro ricorrente. |
| `firstOnly` | integer | Popolazione appartenente esclusivamente al primo insieme in un’istantanea della copertura. |
| `floats` | array | Importi forniti che consentono a un soggetto di restare a galla a fronte dei suoi `commitments`, espressi su una base comune. |
| `floor` | string | Piano esatto a cui si riferisce il contratto di locazione dichiarato. |
| `floors` | array | Piani di un immobile dal basso verso l’alto, con le rispettive superfici locabili. |
| `focusLabel` | string | Etichetta esatta che identifica l’unica osservazione fornita da evidenziare. |
| `foreignAmount` | integer | Importo nominale fornito in valuta estera da regolare nell’ambito di un confronto dichiarato. |
| `foreignUnit` | string | Nome esatto di un’unità di valuta estera in un modello di regolamento specificato. |
| `forwardRate` | number | Importo fornito in valuta nazionale per unità di valuta estera per un regolamento al tasso fisso dichiarato. |
| `fragments` | array | Intervalli identificati dei filamenti figli forniti in corrispondenza delle posizioni dichiarate nello schema della forcella di replicazione. |
| `fragile` | string | Nome esatto dell'unico componente fornito di cui il diagramma traccia il guasto. |
| `fragileLabel` | string | Dicitura in legenda per il componente fragile fornito, ad esempio Punto singolo di guasto. |
| `formalCharge` | integer | Carica dell'atomo fornita secondo la convenzione di Lewis dichiarata per l'assegnazione degli elettroni. |
| `frame` | string | Convenzione di riferimento per l'osservazione fornita, che identifica l'evento in cui si osservano le posizioni. |
| `frames` | array | Telaini estratti dal corpo di un'arnia nell'ordine della richiesta, uno per squadra o risorsa, ciascuno con il carico fornito in percentuale della propria capacità. |
| `frictions` | array | Punti di attrito forniti lungo un percorso ordinato, nell'ordine delle fasi, al massimo uno per fase, ciascuno con l'indicazione della fase, della causa e della percentuale di arrivi persi in quel punto. |
| `finger` | integer | Numero fornito del dito della mano che suona in un punto di contatto con lo strumento. |
| `folds` | array | Pieghe del foglio fornite in ordine secondo la convenzione di piegatura dichiarata. |
| `forecastDates` | array | Date previste per il raggiungimento del traguardo, registrate in corrispondenza biunivoca con le date di rendicontazione e nello stesso identico ordine. |
| `gates` | array | Punti decisionali tra fasi consecutive, ciascuno con l'indicazione della decisione e del criterio per passare alla fase successiva. |
| `gears` | array | Ruote dentate identificate fornite con il rispettivo numero effettivo di denti. |
| `grade` | string | Livello retributivo esatto per una rilevazione della retribuzione di chi ricopre la posizione. |
| `grades` | array | Livelli retributivi ordinati con le rispettive fasce salariali. |
| `grants` | array | Assegnazioni di partecipazioni azionarie, ciascuna con il proprio numero di azioni e calendario di maturazione. |
| `groupRate` | number | Margine di contribuzione netto per camera assegnata a un gruppo proposto. |
| `handleSeconds` | number | Tempo medio in secondi durante il quale un contatto offerto occupa un operatore. |
| `hedgedAmount` | integer | Numero intero fornito di unità del valore nozionale in valuta estera coperte da un contratto a tasso fisso. |
| `highPrice` | number | Prezzo massimo della sessione fornito nell'unità di prezzo comune. |
| `holders` | array | Detentori attuali forniti di unità intere di un'unica classe di partecipazioni. |
| `holdingPercent` | number | Costo annuo di mantenimento delle scorte espresso in percentuale del valore unitario. |
| `holes` | array | Elementi forniti, ciascuno rappresentato come una buca da golf con il conteggio previsto come par e quello effettivo come numero di colpi. |
| `holeRadius` | number | Raggio fornito di ciascun foro circolare in uno schema di foratura per il montaggio. |
| `horizonLength` | integer | Durata fornita della finestra temporale del modello a partire dal tempo zero. |
| `horizontalRun` | integer | Distanza orizzontale fornita lungo un tratto di rampa. |
| `hubDistance` | number | Distanza fornita dal luogo di origine di una spedizione al centro di trasbordo. |
| `hypothesis` | string | Proposizione fornita, messa a confronto con il suo esatto complemento in un modello probabilistico binario. |
| `hypotheses` | array | Proposizioni di pari livello fornite per essere esaminate, senza affermare che siano cause accertate. |
| `fail` | string | Etichetta del percorso seguito in caso di esito negativo di una verifica. |
| `feature` | string | Caratteristica descritta da una riga della tabella. |
| `features` | array | Caratteristiche di un prodotto, di un piano o di una disposizione a schede. |
| `feeling` | string | Stato d'animo della persona in una fase del percorso. |
| `feelingLabel` | string | Parole che descrivono quello stato d'animo. |
| `fields` | array | Campi di un modello di dati con l'indicazione dell'entità di appartenenza, oppure campi ordinati di una trama di protocollo con le lunghezze fornite. |
| `flagged` | boolean | Indica se un elemento reca il contrassegno fornito per il modello grafico, spiegato da `flagLabel`. |
| `flagLabel` | string | Significato del contrassegno sugli elementi contrassegnati, riportato in legenda. |
| `footer` | array | Riga conclusiva di una tabella con un valore fornito per colonna, ad esempio i totali. |
| `fixedCost` | integer | Costo fisso non negativo fornito in sottomultipli interi dell'unità monetaria per il modello di costo dichiarato. |
| `focus` | string | Etichetta esatta dell'unica parte che il grafico mette in risalto, ad esempio la quota mostrata al centro di ciascun grafico ad anello o l'elemento di cui una matrice delle relazioni evidenzia la riga. |
| `footnote` | string | Fonte o nota sotto un elemento. |
| `foundCount` | integer | Numero intero fornito di elementi pertinenti trovati nell'insieme esaminato. |
| `foundLabel` | string | Descrizione degli elementi pertinenti trovati nell'insieme esaminato, ad esempio Segnalati dalle regole. |
| `foundation` | object | Base sotto i pilastri. |
| `from` | string | Identificatore esatto del record di origine di una relazione o di un'operazione dichiarata. |
| `fullSupportEnd` | string | Data di fine del supporto completo, esclusa dal relativo periodo, a partire dalla quale inizia il supporto di manutenzione. |
| `extendedSupportEnd` | string | Data di fine del supporto esteso facoltativo a pagamento, esclusa dal relativo periodo, che segue `supportEnd` di una versione. |
| `fromCardinality` | string | Numero di istanze dell'entità `from` che partecipano a una relazione. |
| `frontLabel` | string | Nome della prima fila di una disposizione su due file, che contiene gli elementi a cui si sta dando priorità, ad esempio In primo piano. |
| `frontstage` | string | Attività del servizio visibile al cliente in una fase del percorso. |
| `growthLabel` | string | Intestazione che indica quanto la capitalizzazione composta ha aggiunto al saldo oltre ai versamenti, ad esempio Crescita dell'investimento. |
| `group` | string | Gruppo a cui appartiene un elemento. |
| `goods` | array | Risorse identificate fornite con le rispettive quantità totali disponibili e unità di misura. |
| `goal` | string | Finalità generale a cui concorre un insieme di obiettivi. |
| `goals` | array | Obiettivi forniti per i quali si accantonano somme, ciascuno con l'importo raggiunto e quello da raggiungere espressi in un'unica unità comune. |
| `gender` | string | Categoria di genere fornita esplicitamente. |
| `gapLabel` | string | Nome della distanza tra lo stato attuale e quello desiderato, mostrato accanto alla parentesi che ne indica l'estensione. |
| `gaps` | array | Lacune fornite nella copertura di una rete di sicurezza, ciascuna con l'indicazione dell'esposizione che lascia scoperta e del numero di unità che l'hanno attraversata. |
| `groups` | array | Gruppi che contengono elementi. |
| `handoffs` | array | Passaggi di consegne tra fasi consecutive, in ordine e in numero inferiore di uno rispetto alle fasi, ciascuno con il nome del passaggio e il conteggio fornito delle perdite in quel punto. |
| `headline` | object | Dato statistico principale. |
| `hardLabel` | string | Intestazione che identifica gli elementi strutturali di un modello di riferimento che distingue tra elementi strutturali e immateriali. |
| `heat` | string | Intensità di una cella della griglia. |
| `height` | integer or number | Estensione verticale fornita di una forma nello spazio, espressa nell'unità dichiarata per le sue coordinate. |
| `heightLabel` | string | Intestazione che identifica la seconda grandezza rappresentata dall'altezza del solido di una parte oltre al suo `value`, ad esempio Crescita o Punteggio di rischio. |
| `heightUnit` | string | Unità di misura comune ai valori di `heightValue`. |
| `heightValue` | number | Seconda grandezza di una parte, rappresentata in scala dall'altezza del relativo solido a partire da zero, accanto a `value` rappresentato dall'angolo o dall'area. |
| `hydrogens` | integer | Numero esplicito di atomi di idrogeno legati, mostrato nella notazione chimica abbreviata dichiarata. |
| `forecastLabel` | string | Intestazione sopra il periodo di previsione di un grafico che prosegue una serie storica di dati effettivi. |
| `forecast` | object | Coppia di dati che identifica la previsione, con il primo periodo esatto come `start` e la relativa etichetta visualizzata come `label`. |
| `foreground` | object | Area identificata fornita, occupata dall'elemento grafico in primo piano secondo la convenzione di disegno dichiarata. |
| `foregroundTint` | integer or number | Componente di primo piano fornita per un singolo colorante di stampa dichiarato. |
| `hero` | object | Scheda principale in evidenza. |
| `high` | string | Etichetta dell'estremità superiore di un asse. |
| `highInput` | string | Impostazione alta fornita per un parametro di ingresso esaminato in un'analisi di sensibilità, ad esempio +10%. |
| `highValue` | number | Risultato fornito in corrispondenza dell'impostazione alta di un parametro di ingresso. |
| `highlight` | object | Elemento messo in evidenza e distintivo che reca. |
| `hops` | array | Tappe percorse da una richiesta, in ordine. |
| `horizon` | string | Orizzonte temporale della tabella di marcia in cui rientra un elemento. |
| `horizons` | array | Orizzonti fissi di un modello degli orizzonti di crescita, in ordine. |
| `hourglasses` | array | Dotazioni limitate rappresentate come clessidre affiancate, ciascuna con il totale e la quantità utilizzata. |
| `hub` | object | Centro a cui si collega tutto il resto. |
| `hurdles` | array | Ostacoli incontrati in ordine lungo il percorso verso un obiettivo, ciascuno rappresentato come una barriera di altezza pari al suo punteggio. |
| `housings` | array | Elementi monitorati, ciascuno rappresentato come un segnalatore luminoso con le lampade accese dal basso fino al livello corrispondente al suo punteggio. |
| `icon` | string | Identificatore dell'icona. |
| `id` | string | Identificatore a cui fanno riferimento gli archi e i nodi genitore. |
| `importance` | integer | Peso adimensionale fornito per l'importanza relativa di un'esigenza del cliente. |
| `inset` | number | Distanza uniforme fornita dal bordo di rifilo verso l'interno fino all'area di sicurezza. |
| `instrument` | string | Strumento musicale a suono indeterminato fornito con il suo nome. |
| `inbound` | boolean | Indica se il collegamento di un nodo di contesto è diretto verso il sistema. |
| `hiddenLabel` | string | Descrizione degli elementi pertinenti non trovati nell'insieme esaminato, ad esempio Ancora non rilevati. |
| `inCount` | integer | Numero intero fornito di nuovi ingressi in una popolazione durante un periodo, ad esempio assunzioni o clienti acquisiti. |
| `inLabel` | string | Nome di ciò che entra in una popolazione in ogni periodo, ad esempio Assunzioni, corrispondente a `outLabel` per le uscite. |
| `inService` | string | Etichetta dell'elemento fornito che una risorsa a capacità limitata sta servendo, distinto dagli elementi in coda per la stessa risorsa. |
| `initiatives` | array | Attività collocate in una tabella di marcia. |
| `input` | object | Sequenza campionata con un nome, fornita come origine di una trasformazione discreta. |
| `inputs` | array | Risorse, dati o richieste consumati da una trasformazione, oppure ingressi booleani ordinati di una porta logica, ciascuno con un nome. |
| `intensity` | integer or number | Intensità fisica incidente fornita secondo l'unità di misura e il modello di propagazione dichiarati. |
| `intervalDays` | integer | Numero intero fornito di giorni tra copie consecutive conservate da un livello di conservazione. |
| `intervalLength` | integer | Durata comune di ciascun intervallo operativo osservato. |
| `introduced` | array | Attività fornite aggiunte in occasione della revisione di un piano o dell'ambito di lavoro. |
| `introducedLabel` | string | Intestazione che identifica le attività aggiunte a un piano o a un ambito di lavoro rivisto. |
| `inputsLabel` | string | Intestazione sopra gli ingressi di una trasformazione. |
| `inflows` | array | Quantità fornite che entrano negli stati di un ciclo dall'esterno, ciascuna con l'indicazione dello stato di destinazione, della provenienza e dell'entità. |
| `inflow` | number | Quantità fornita in arrivo in un periodo, confrontata con `capacity` dello stesso periodo. |
| `inflowLabel` | string | Intestazione che identifica ciò che arriva in ogni periodo rispetto a una capacità. |
| `inlet` | object | Quantità fornita che entra in un flusso lineare prima che un ciclo ne reimmetta una parte, con la relativa etichetta e descrizione. |
| `issuedCount` | integer | Numero totale di unità prelevate dai lotti in entrata disponibili secondo l'ordine di prelievo specificato. |
| `issuedShares` | integer | Numero intero fornito di unità di partecipazione aggiunte con l'emissione dichiarata. |
| `issues` | array | Problemi nascosti forniti, ciascuno con la dimensione espressa in un'unica unità comune e il numero di mesi interi da cui è nascosto. |
| `jobs` | array | Arrivi ordinati con i rispettivi tempi di servizio per un unico processore. |
| `inviteCount` | integer | Numero intero fornito di inviti inviati a una generazione di un ciclo di inviti o segnalazioni, di cui `value` indica quanti sono stati accettati. |
| `inventoryDays` | number | Numero medio di giorni di giacenza delle scorte. |
| `investment` | number | Esborso iniziale di capitale positivo, addebitato all'avvio del progetto. |
| `itemLabel` | string | Intestazione sopra la colonna degli elementi. |
| `items` | array | Record collocati negli orizzonti temporali della tabella di marcia. |
| `journalEntries` | array | Scritture contabili identificate fornite, per ciascuna delle quali il totale di tutte le registrazioni in dare eguaglia quello di tutte le registrazioni in avere nel modello dichiarato. |
| `entryId` | string | Riferimento esatto alla scrittura contabile fornita che contiene una registrazione. |
| `itinerary` | array | Tratte di viaggio fornite in ordine su percorsi identificati dal nome esatto tra stazioni indicate tramite riferimenti. |
| `kernel` | object | Sequenza di risposta campionata con un nome, sottoposta a convoluzione con una sequenza di ingresso fornita. |
| `kerf` | number | Larghezza totale fornita della fascia di materiale asportato, centrata sul tracciato di taglio ed espressa nell'unità spaziale dichiarata. |
| `kind` | string | Variante appartenente a un insieme fisso. |
| `kindCounts` | array | Numeri interi forniti delle risposte a un sondaggio che classificano uno stesso elemento in ciascuna delle tipologie fisse di un modello di riferimento, nell'ordine delle tipologie. |
| `kinks` | array | Ostacoli forniti lungo un unico flusso, nell'ordine in cui il flusso li incontra, ciascuno dei quali arresta una percentuale del flusso che lo raggiunge. |
| `kinds` | array | Nomi e descrizioni tradotti forniti per le tipologie fisse di un quadro di riferimento, nell'ordine delle tipologie. |
| `keys` | array | Profili completi di sostegno dei perni forniti per le chiavi, nell'ordine originale delle camere. |
| `keyLifts` | array | Altezze di sostegno dei perni fornite per la chiave, nell'ordine originale delle camere dei perni. |
| `keyResults` | array | Risultati chiave misurati degli obiettivi OKR, ciascuno con il nome del proprio obiettivo in `group` e i valori iniziale, attuale e desiderato. |
| `label` | string | Breve testo su un segno grafico diverso da una scheda. |
| `latestDate` | string | Data di consegna più tarda fornita per un intervallo di previsione registrato esplicitamente. |
| `ledgerEntries` | array | Registrazioni di incasso fornite per il libro contabile, con i gruppi di riconciliazione esplicitamente noti, se presenti. |
| `leftLabel` | string | Nome del primo lato o del lato sinistro di un confronto a coppie. |
| `leftSampleCount` | integer | Numero di campioni rilevato sul lato sinistro di un singolo segmento di confronto a coppie. |
| `leftSuccessCount` | integer | Numero di successi rilevati sul lato sinistro di un singolo segmento di confronto a coppie. |
| `limit` | number | Massimale di copertura per evento fornito al netto della ritenzione. |
| `latest` | integer | Tempo massimo fornito per il completamento a partire dall'inizio in una stima a tre punti. |
| `layout` | string | Configurazione esatta degli arredi o delle scorte fornita a cui appartiene un posizionamento. |
| `lane` | string | Corsia in cui si trova un elemento. |
| `laneLabel` | string | Intestazione della colonna delle corsie. |
| `lanes` | array | Righe di una disposizione a corsie. |
| `landingDepth` | integer or number | Profondità fornita del pianerottolo superiore di una scala, misurata nella direzione orizzontale della rampa. |
| `later` | string | Nota sotto l'orizzonte temporale più lontano. |
| `layer` | string | Strato in cui si trova un elemento. |
| `layers` | array | Livelli sovrapposti di un sistema. |
| `leader` | object | Persona al vertice di un'organizzazione. |
| `leadTime` | integer or number | Tempo fornito che intercorre tra un ordine e il suo ricevimento nel modello di gestione delle scorte dichiarato. |
| `leanPercentage` | number | Scostamento laterale con segno fornito per il centro di un elemento impilato rispetto al centro dell'elemento sottostante, espresso in percentuale della metà della larghezza di quest'ultimo. I valori negativi indicano uno scostamento verso sinistra. |
| `leases` | array | Insieme completo delle unità immobiliari occupate nel prospetto delle locazioni di un immobile. |
| `left` | object or integer or number | Lato sinistro o rientro fornito rispetto al bordo sinistro, espresso nell'unità dichiarata per le coordinate. |
| `leftSupport` | integer | Posizione orizzontale del supporto sinistro rispetto all'origine della piattaforma. |
| `legs` | array | Tratte di trasporto contigue tra punti di passaggio di consegne successivi. |
| `length` | integer or number | Lunghezza fisica fornita per una campata del modello. |
| `lift` | integer | Spostamento verso l'alto fornito per un carico del modello, espresso nell'unità di lunghezza dichiarata. |
| `level` | string | Nome esatto della valutazione ordinale fornita per una cella della griglia. |
| `levelLabel` | string | Intestazione visualizzata sopra la legenda di una scala ordinale che indica cosa valutano i livelli della scala, ad esempio Maturità. |
| `levelNames` | array | Nomi dei livelli di una scala ordinale. |
| `letters` | array | Termini di un acronimo nell'ordine in cui si scrive, ciascuno rappresentato dalla propria iniziale. |
| `levels` | array | Livelli ordinati di una piramide o di una scala di maturità, oppure soglie scalari fornite esplicitamente per le curve di livello. |
| `likelihoodRatio` | number | Rapporto fornito tra le probabilità condizionate di osservare l'evidenza data una proposizione e data la sua negazione. |
| `ligands` | array | Sostituenti distinti forniti per un singolo centro stereogenico tetraedrico dichiarato. |
| `latitude` | number or integer | Latitudine geografica fornita secondo l'unità angolare e il modello di proiezione dichiarati. |
| `lineItems` | array | Quantità e prezzi unitari preventivati e fatturati, abbinati per le righe di fattura identificate. |
| `loadAmount` | number | Intensità di una forza o di un peso forniti, espressa nell'unità di carico dichiarata. |
| `loadPercent` | number | Carico fornito in percentuale della capacità dell'elemento stesso, dove 100 indica il raggiungimento esatto della capacità e un valore superiore a 100 indica un sovraccarico. |
| `loadLabel` | string | Intestazione visualizzata sull'asse dei valori `loadPercent` forniti che indica cosa misurano, ad esempio Utilizzo del personale del gruppo. |
| `losses` | array | Importi forniti con il rispettivo nome, rappresentati nell'ordine fornito, ciascuno dei quali riduce il livello della fase che indica. |
| `lossPercent` | integer | Percentuale intera fornita del flusso in arrivo che un ostacolo arresta, dove 20 significa 20%. |
| `loadIntervals` | array | Intervalli di tempo forniti in cui la potenza assorbita è costante, associati agli identificativi esatti delle rispettive pianificazioni. |
| `loadPosition` | integer | Posizione orizzontale di una forza applicata rispetto all'origine della piattaforma. |
| `locations` | array | Punti di erogazione del servizio con coordinate e domanda locale osservata. |
| `lots` | array | Entrate in magazzino di unità intercambiabili, con data ed etichetta, nell'ordine in cui le unità possono essere prelevate. |
| `longitude` | number or integer | Longitudine geografica fornita secondo l'unità angolare e il modello di proiezione dichiarati. |
| `locations` | array | Postazioni di lavoro consecutive con il rispettivo nome, ordinate in base alla posizione lungo la progressione dichiarata. |
| `loop` | string | Circuito a cui appartiene una fase. |
| `loopCount` | integer | Numero fornito di volte in cui un percorso ripassa sullo stesso tratto (cicli di rilavorazione, nuovi invii, contatti ripetuti). |
| `loops` | array | Circuiti di un ciclo a due circuiti, comprese le sequenze chiuse esatte di archi orientati di un modello causale con segni. |
| `loadUnit` | string | Unità di misura di un carico fisico fornito, distribuito o concentrato come dichiarato, distinta dall'unità di lunghezza della campata. |
| `localTime` | integer | Coordinata temporale locale fornita da confrontare con le fasi a orari esatti e gli scostamenti dichiarati, tutti espressi nella stessa unità di tempo. |
| `load` | integer | Forza resistente fornita per il modello di sollevamento dichiarato. |
| `loads` | array | Carichi elettrici complessi forniti, con i valori esatti di resistenza e reattanza invariati. |
| `low` | string | Etichetta dell'estremità inferiore di un asse. |
| `lowInput` | string | Impostazione bassa fornita per un parametro di ingresso esaminato in un'analisi di sensibilità, ad esempio -10%. |
| `lowPrice` | number | Prezzo minimo della seduta fornito nell'unità di prezzo comune. |
| `lowValue` | number | Risultato fornito in corrispondenza dell'impostazione bassa di un parametro di ingresso. |
| `machineSeconds` | number | Tempo di funzionamento dell'apparecchiatura senza supervisione dopo il caricamento manuale, in secondi. |
| `manualSeconds` | number | Tempo trascorso da un operatore presso una postazione, in secondi. |
| `marks` | array | Segni grafici codificati di una griglia, ciascuno posizionato tramite `row` e `column`. |
| `markValue` | integer | Numero intero fornito di membri rappresentati da ciascuno dei segni grafici identici di un grafico a unità. |
| `marginLabel` | string | Nome tradotto del margine di una catena del valore, fornito insieme agli altri nomi tradotti dei gruppi. |
| `marginPercent` | number | Margine fornito in percentuale dello stesso totale a cui si riferiscono le quote delle attività, dove 1 rappresenta l'1%. |
| `margin` | number | Margine disponibile fornito per una riserva di sicurezza, espresso nella stessa unità della relativa esposizione. |
| `massUnit` | string | Unità di misura comune fornita per la massa effettiva, volumetrica e fatturata. |
| `majorityLabel` | string | Nome del conteggio calcolato che indica il numero minimo di detentori con le quote maggiori la cui quota complessiva supera la metà del totale, ad esempio Fattore autobus. |
| `maturities` | array | Scadenze di una curva dei tassi ordinate dalla più breve alla più lunga, ciascuna con un'etichetta e la relativa durata in anni in `x`. |
| `maturity` | number | Capitale in scadenza nel periodo fornito per un portafoglio fisso di obbligazioni. |
| `maximum` | integer or number | Limite superiore fornito per la quantità rappresentata. |
| `maxLeadTime` | integer | Tempo massimo di consegna accettato nel confronto tra preventivi, espresso in giorni interi, estremo incluso. |
| `measureLabel` | string | Nome esatto da visualizzare per la misura fornita rappresentata dai conteggi registrati. |
| `members` | array | Persone appartenenti ai reparti, identificativi esatti dei membri di un insieme oppure nomi dei responsabili dell'approvazione con i rispettivi pesi di voto. |
| `merges` | array | Fusioni fornite per un raggruppamento gerarchico, nell'ordine in cui avvengono, ciascuna con i nomi dei due membri e la distanza alla quale si uniscono. |
| `maxOccurs` | integer | Numero massimo totale di occorrenze consentite di una clausola grammaticale fornita, estremo incluso. |
| `midpoint` | number | Valore di riferimento stabilito dalla politica retributiva all'interno di una fascia salariale fornita. |
| `middleLabel` | string | Didascalia della parte centrale lasciata intenzionalmente vuota tra due estremità ponderate, ad esempio Nulla al centro. |
| `minimum` | integer or number | Limite inferiore fornito per una quantità, un lotto a cui si applica uno scaglione di prezzo o una fascia definita da una politica. |
| `minimumLabel` | string | Nome del minimo fornito, rappresentato da una linea di soglia inferiore, ad esempio Minimo contrattuale. |
| `minimumReturn` | number | Rendimento marginale minimo fornito oltre il quale conviene proseguire, espresso come risultato ottenuto per unità di spesa aggiuntiva nella stessa unità di misura (1 indica il pareggio). |
| `minute` | integer | Numero intero di minuti trascorsi dalla mezzanotte locale in una registrazione della domanda osservata. |
| `mostLikely` | integer | Tempo modale fornito per il completamento a partire dall'inizio in una stima a tre punti. |
| `minOccurs` | integer | Numero minimo totale di occorrenze consentite di una clausola grammaticale fornita, estremo incluso. |
| `messageId` | string | Riferimento esatto a un messaggio fornito. |
| `messages` | array | Messaggi tra i partecipanti, nell'ordine di invio. |
| `measurement` | object | Etichetta e unità di misura comune facoltativa per una serie di valori quantitativi. |
| `metric` | string | Ciò che misura una quantità tariffata in base all'uso. |
| `metrics` | array | Statistiche di una disposizione dedicata alle statistiche o righe di misurazioni di una prova comparativa. |
| `metronomes` | array | Elementi rappresentati come metronomi piramidali su una scala di tempo musicale comune, ciascuno con la frequenza fornita nella stessa unità di misura e una frequenza obiettivo facoltativa. |
| `milestones` | array | Punti con data su una linea temporale o un piano di sviluppo, oppure tappe ordinate del percorso di un gruppo di lavoro. |
| `model` | string | Ipotesi fornita sul modello matematico o statistico usato per un calcolo, dichiarata dall'autore e non verificata in modo indipendente. |
| `month` | integer | Indice mensile dell'osservazione, calcolato a partire dalla data di inizio dichiarata. |
| `months` | array | Mesi del calendario gregoriano forniti con il rispettivo nome che si sovrappongono anche solo in parte all'intervallo di date visualizzato. |
| `meter` | string | Indicazione di tempo musicale dichiarata. |
| `module` | integer | Modulo fornito della dentatura di un ingranaggio, pari al diametro primitivo diviso per il numero di denti, espresso nell'unità di lunghezza dichiarata. |
| `movableTask` | object | Singola attività la cui collocazione varia tra le pianificazioni candidate fornite. |
| `movingPulleys` | integer | Numero fornito di pulegge fissate al carico nella famiglia dichiarata di configurazioni di rinvio della fune. |
| `name` | string | Nome proprio di un'entità autonoma. |
| `need` | string | Riferimento esatto a un'esigenza fornita di un utente o di un cliente in una catena del valore, una matrice delle relazioni o una mappa di Wardley. |
| `negativeCount` | integer | Numero intero di esiti negativi noti per una singola osservazione o un singolo punteggio forniti. |
| `negativeLabel` | string | Nome fornito per la classe negativa osservata in una classificazione binaria. |
| `neither` | integer | Popolazione che non appartiene a nessuno dei due insiemi dichiarati in un'istantanea della copertura. |
| `netAssetValue` | number | Valore residuo detenuto nel fondo alla chiusura, calcolato secondo i criteri di rendicontazione agli investitori. |
| `netIncome` | number | Utile netto del periodo di rendicontazione dichiarato, calcolato secondo gli stessi criteri contabili dei ricavi. |
| `newest` | object | Singola unità conteggiata più recente, rappresentata separatamente dalla composizione complessiva e conteggiata nel segmento indicato dal suo `group`. |
| `newHolder` | string | Nome del detentore che riceve tutte le nuove unità dell'emissione dichiarata. |
| `normalStressX` | number | Tensione normale con segno fornita per una faccia perpendicolare all'asse x, secondo la convenzione tensoriale dichiarata. |
| `normalStressY` | number | Tensione normale con segno fornita per una faccia perpendicolare all'asse y, secondo la convenzione tensoriale dichiarata. |
| `next` | string | Nota sotto l'orizzonte temporale successivo. |
| `nodes` | array | Nodi di un grafo, di un albero o di un diagramma. |
| `nominal` | number | Dimensione nominale fornita per un componente o un alloggiamento fisico. |
| `motif` | object | Geometria grafica di origine fornita, la cui posizione e le cui dimensioni seguono la trasformazione dichiarata. |
| `matches` | array | Risultati completi degli incontri forniti nel formato di tabellone dichiarato e nell'ordine delle posizioni di origine. |
| `matchScores` | object | Coppia di punteggi forniti per il risultato di un singolo incontro. |
| `loserScore` | string | Risultato fornito per il concorrente sconfitto in un singolo incontro, visualizzato così come è stato scritto. |
| `moves` | array | Destinazioni candidate fornite con i rispettivi identificativi in un modello finito dichiarato di movimento sul tabellone. |
| `observations` | array | Serie fornita di valori misurati o conteggi in corrispondenza delle coordinate, degli orari o delle date di osservazione dichiarati. |
| `obstacleId` | string | Riferimento esatto a un ostacolo collocato in una planimetria fornita. |
| `obstacles` | array | Regioni spaziali identificate fornite secondo la convenzione di collisione dichiarata. |
| `note` | object | Nota a margine di un passaggio. |
| `notes` | object | Note esplicative raggruppate per sezione o direzione del diagramma. |
| `now` | string | Nota sotto l’orizzonte temporale del presente. |
| `observationTime` | number | Istante fornito in cui viene mostrato lo stato di un modello di eventi completo. |
| `observation` | string | Condizione o sintomo osservato fornito, distinto dalle ipotesi formulate al riguardo. |
| `numerator` | integer | Numero fornito di unità selezionate in una quota esatta. Un valore null esplicito indica che il numero di unità selezionate è sconosciuto. |
| `objective` | object | Grandezza lineare fornita con un nome, da massimizzare sul dominio ammissibile continuo. |
| `objectives` | array | Obiettivi di un albero OKR, ciascuno con un titolo. |
| `offers` | array | Offerte comparabili fornite per lo stesso ambito, con prezzi e tempi di consegna. |
| `offsetMinutes` | integer | Minuti interi aggiunti all’UTC per ottenere lo scostamento orario locale fornito per il sito. |
| `offset` | integer | Scostamento con segno fornito dell’orologio locale rispetto all’ora esatta durante una fase dichiarata a scostamento costante. |
| `onwardDistance` | number | Distanza fornita del tratto di percorso comune dal centro di trasbordo alla destinazione della spedizione. |
| `openPrice` | number | Prezzo di apertura fornito per una sessione osservata. |
| `operators` | array | Operatori tra i termini, in numero pari a quello dei termini meno uno, scelti tra più, meno, per e diviso. |
| `operations` | array | Operazioni simboliche fornite nell’ordine della sorgente, con semantica esatta di consumo della sorgente o di emissione dei risultati. |
| `opportunities` | object or array | Quadrante delle opportunità oppure opportunità identificate fornite per migliorare un risultato specificato per nome. |
| `opportunity` | string | Ciò che potrebbe migliorare una fase del percorso. |
| `optionName` | string | Riferimento esatto a una delle opzioni decisionali fornite. |
| `options` | array | Alternative messe a confronto. |
| `orbitals` | array | Livelli energetici, identità e occupazioni degli orbitali forniti. |
| `obstacle` | object | Barriera spaziale fornita al cui interno un percorso non può entrare. |
| `orderCost` | number | Costo fisso di emissione di un singolo ordine di riapprovvigionamento. |
| `orders` | array | Dati forniti degli ordini, ciascuno con un nome e un istante esatto di disponibilità su una base temporale comune. |
| `orientation` | string | Orientamento orizzontale o verticale dell’ingombro fisso di un mobile su una planimetria. |
| `origins` | array | Siti di origine forniti, ciascuno con il numero di spedizioni e le distanze da confrontare. |
| `outages` | array | Orari forniti di inizio e fine dei periodi di indisponibilità dei servizi identificati. |
| `outcome` | object | Punto in cui termina un flusso. |
| `outcomeLabel` | string | Etichetta fornita per un risultato misurato o per un successo definito e conteggiato. |
| `outcomes` | array | Insieme esaustivo degli esiti casuali con probabilità e guadagni associati alle scelte dichiarate. |
| `outputs` | array | Risultati, prodotti o elementi da consegnare generati da una trasformazione. |
| `outflows` | array | Quantità fornite che escono dagli stati di un ciclo verso l’esterno del ciclo, ciascuna con indicazione dello stato di origine, della destinazione e dell’entità. |
| `outCount` | integer | Numero intero fornito di soggetti usciti da una popolazione durante un periodo, ad esempio dipendenti cessati o clienti persi. |
| `outLabel` | string | Nome della categoria di soggetti che escono da una popolazione in ogni periodo, ad esempio Dipendenti cessati, controparte di `inLabel`. |
| `outlet` | object | Quantità fornita in uscita da un flusso lineare dopo i suoi cicli, con etichetta e descrizione. |
| `outputsLabel` | string | Intestazione sopra i risultati di una trasformazione. |
| `openingBacklog` | integer or number | Quantità di lavoro fornita in attesa di essere servita all’avvio di un modello di coda. |
| `openingLabel` | string | Nome della colonna che mostra il totale fornito prima del primo periodo, ad esempio Piano o Inizio. |
| `opening` | object | Limiti dimensionali forniti per un’apertura fisica in una verifica del gioco lineare. |
| `openingStock` | integer or number | Quantità di scorte fornita all’inizio di un ciclo di magazzino dichiarato. |
| `otherCount` | integer | Numero intero fornito di tutte le persone esterne al gruppo monitorato a un determinato livello. |
| `otherLabel` | string | Nome della categoria che comprende tutte le persone esterne al gruppo monitorato, controparte di `trackedLabel`. |
| `owners` | array | Persone o gruppi di lavoro forniti in ordine di lettura, ciascuno con il proprio conteggio degli elementi in attesa. |
| `outside` | boolean | Indica se un gruppo si trova all’esterno del confine. |
| `overhangDepth` | number | Proiezione orizzontale fornita di una schermatura solare aggettante oltre il piano della parete. |
| `overhangHeight` | number | Altezza fornita del bordo anteriore di una schermatura solare aggettante rispetto alla base dell’apertura ombreggiata. |
| `overlap` | object | Parte comune a due insiemi. |
| `overlaps` | object | Etichette delle sovrapposizioni a coppie. |
| `overlapLabel` | string | Intestazione che identifica l’intersezione comune ricavata dagli intervalli o dalle regioni forniti. |
| `overallLabel` | string | Intestazione che identifica la quota calcolata e arrotondata del totale iniziale conservata all’ultimo livello di una cascata, ad esempio OEE. |
| `overdueLabel` | string | Dicitura della legenda per le celle che, in base al calcolo, superano l’anzianità obiettivo della rispettiva riga, ad esempio Oltre lo SLA. |
| `overrides` | array | Sostituzioni esatte delle impostazioni definite esplicitamente per un ambito. |
| `owner` | string | Persona o gruppo di lavoro responsabile di un elemento. |
| `ownerLabel` | string | Intestazione della colonna del responsabile. |
| `ownershipPercent` | number | Percentuale di partecipazione al capitale calcolata ipotizzando la conversione integrale dei titoli convertibili. |
| `packColumns` | integer | Numero di colonne di posizioni per le singole unità in ogni confezione acquistata. |
| `packRows` | integer | Numero di righe di posizioni per le singole unità in ogni confezione acquistata. |
| `painPoint` | string | Ciò che crea difficoltà in una fase del percorso. |
| `pages` | array | Contenuti completi delle pagine forniti in ordine di lettura, mantenendo invariati i rispettivi numeri d’ordine. |
| `parcels` | array | Colli di spedizione forniti, ciascuno con nome, dimensioni esterne e massa effettiva. |
| `parent` | string | `id` del genitore di un nodo o di un gruppo. |
| `partialLabel` | string | Significato di un contrassegno di parzialità, visualizzato nella legenda per una cella di una tabella delle funzionalità con supporto parziale o per un elemento parzialmente allineato. |
| `parents` | array | Riferimenti esatti ai genitori forniti per gli elementi figli. |
| `particles` | array | Stati forniti delle particelle esterne nell’ordine originale. |
| `pairs` | array | Osservazioni appaiate con due valori misurati o due posizioni su due assi, con lo stesso riferimento. |
| `participants` | array | Parti che si scambiano messaggi in un diagramma di sequenza, ciascuna con una linea di vita. |
| `partitionX` | number | Posizione orizzontale di un divisorio rimovibile misurata dall’origine dell’ingombro in pianta. |
| `parts` | array | Parti di un assieme o di un insieme misurato, con i campi appropriati al tipo di relazione. |
| `partId` | string | Riferimento esatto a un componente fornito delle scorte o di un assieme. |
| `partLabel` | string | Nome dell’unica parte evidenziata in ciascun totale fornito, ad esempio la quota di mercato di un’azienda in ogni periodo. |
| `pass` | string | Etichetta del percorso seguito in caso di esito positivo di una verifica. |
| `passivesLabel` | string | Nome tradotto dei passivi del Net Promoter Score, che assegnano un punteggio di 7 o 8. |
| `pattern` | string | Implicante booleano fornito, con i bit fissi e le posizioni libere mantenuti nell’ordine dichiarato delle variabili. |
| `payableDays` | number | Numero medio di giorni tra l’acquisto e il pagamento al fornitore. |
| `payer` | string | Parte tenuta a sostenere le spese di trasporto per una tratta di spedizione fornita. |
| `pieces` | array | Pezzi degli scacchi identificati forniti che costituiscono una posizione completa su una scacchiera finita. |
| `pitchRadius` | number | Distanza fornita dal centro dello schema di montaggio al centro di ciascun foro. |
| `placements` | array | Parti con posizioni esatte in ciascuno schema di disposizione sul materiale di partenza o configurazione di accoppiamento nominale. |
| `plannedCount` | integer | Quantità intera prevista dal piano fornito. |
| `plannedLabel` | string | Nome della quantità pianificata o attuale fornita, visualizzato accanto al relativo indicatore, ad esempio Piano di maggio. |
| `plannedValue` | number | Valore cumulativo a preventivo del lavoro programmato entro la data di rendicontazione. |
| `platformDepth` | integer | Profondità fornita di una piattaforma rettangolare lungo il secondo asse. |
| `players` | array | Partecipanti identificati forniti e relativi riferimenti dichiarati alle posizioni che possono occupare. |
| `people` | array | Persone fornite rappresentate nel disegno. |
| `period` | string | Periodo di fatturazione di un prezzo o riferimento esatto a un periodo di osservazione dichiarato. |
| `periods` | array | Colonne temporali. |
| `periodCount` | integer | Numero intero fornito di periodi di uguale durata coperti da una serie derivata. |
| `periodLabel` | string | Intestazione che indica cosa si conta nei periodi ordinati, ad esempio Anni di servizio. |
| `phases` | array | Intervalli su una linea temporale. |
| `pillars` | array | Pilastri di un quadro di riferimento. |
| `plan` | integer | Piano evidenziato. |
| `plates` | array | Elementi mantenuti in movimento contemporaneamente, ciascuno rappresentato da un piatto rotante la cui inclinazione indica il valore fornito. |
| `platformLength` | integer | Lunghezza assoluta della piattaforma misurata dall’origine dichiarata a sinistra. |
| `plans` | array | Piani tariffari. |
| `plugged` | boolean | Indica se una perdita fornita è stata arrestata, nel qual caso viene rappresentata da una toppa senza flusso in uscita. |
| `points` | array | Brevi frasi di supporto elencate sotto un elemento. |
| `pointsLabel` | string | Intestazione sopra i `points` elencati sotto ciascun lato, ad esempio Questioni aperte. |
| `ports` | array | Ordine dichiarato delle destinazioni di scarico. |
| `positiveCount` | integer | Numero intero di esiti positivi noti per una singola osservazione o un singolo punteggio fornito. |
| `positiveLabel` | string | Nome fornito della classe positiva osservata in una classificazione binaria. |
| `power` | number | Potenza elettrica richiesta in kW fornita per un intervallo di carico. |
| `powerBudget` | number | Potenza elettrica disponibile per il carico, in watt. |
| `preference` | number | Importo contrattuale spettante in via prioritaria alla classe di azioni privilegiate in caso di liquidazione, prima della distribuzione agli azionisti ordinari. |
| `preferred` | object | Unico esito desiderato, con titolo e descrizione, evidenziato tra una serie di alternative. |
| `priceUnit` | string | Unità monetaria comune fornita per prezzi e addebiti. |
| `probabilities` | array | Probabilità fornite nello stesso ordine dei rispettivi esiti. Le ipotesi del modello sono dichiarate separatamente e non sono verificate in modo indipendente. |
| `probability` | number | Probabilità dell’esito indicato espressa in percentuale. |
| `probe` | object | Posizione fornita per la verifica della copertura geometrica nel sistema di coordinate spaziali dichiarato. |
| `paths` | array | Percorsi geometrici identificati forniti, con i riferimenti esatti ai punti di passaggio mantenuti nell’ordine indicato. |
| `polarizers` | array | Filtri polarizzatori ideali identificati forniti in ordine di propagazione, con le rotazioni dichiarate degli assi di trasmissione. |
| `postings` | array | Movimenti completi in dare o in avere forniti con riferimenti esatti alle registrazioni del libro giornale e ai conti di mastro. |
| `pins` | array | Coppie ordinate di pistoncini inferiori e contropistoncini fornite per il cilindro rappresentato nel modello. |
| `priors` | array | Probabilità a priori identificate fornite per una singola proposizione binaria dichiarata. |
| `principal` | number | Importo preso in prestito fornito nell’unità monetaria dichiarata, da cui si ricava un piano di rimborso. |
| `primer` | object | Sottointervallo di RNA fornito all’estremità cinque primo dichiarata di un filamento figlio. |
| `priority` | integer | Priorità fornita del ligando, con uno come priorità massima e quattro come minima. Non viene mai dedotta dal testo dell’etichetta. |
| `poles` | array | I tre concetti di pari livello ai vertici di uno schema triangolare. |
| `position` | string | Posizione di un elemento. |
| `positionUnit` | string | Unità di misura comune esatta delle posizioni e delle distanze fornite. |
| `prefix` | string | Valuta o contrassegno che precede un numero. |
| `preciseWithin` | number | Massima dispersione fornita delle osservazioni di un gruppo intorno alla loro media ancora compatibile con il criterio di precisione, espressa nell’unità comune. |
| `preferenceModel` | string | Regola esplicita fornita sulle preferenze relative alle risorse, applicata a ciascuna parte dichiarata. |
| `primaryLabel` | string | Nome tradotto del gruppo delle attività primarie di una catena del valore, fornito insieme ai titoli tradotti dei blocchi. |
| `primaryActivities` | array | Attività primarie di una catena del valore nell’ordine del flusso di valore, ciascuna con il proprio titolo e la quota fornita. |
| `price` | number or string | Prezzo espresso come numero se rappresentato in un grafico o come testo se visualizzato così come scritto. |
| `process` | object | Trasformazione che collega le risorse in ingresso ai risultati in uscita. |
| `profiles` | array | Alternative spaziali con nome a cui appartengono sezioni geometriche esatte e ordinate. |
| `progress` | number | Percentuale di completamento fornita per un punto di controllo. |
| `progressPercent` | number | Valore esatto di completamento fornito per un punto di controllo, espresso in punti percentuali, dove 1 rappresenta l’1%. |
| `processLabel` | string | Intestazione sopra la trasformazione centrale. |
| `product` | string | Identità esatta del prodotto per un acquisto osservato. |
| `products` | array | Serie di prodotti con nome inserite in un assortimento o ordinate a cartoni interi. |
| `project` | string | Progetto esatto a cui appartiene un flusso di cassa. |
| `projectionLabel` | string | Nome di una proiezione richiesta che estende ai periodi successivi un ritmo medio fornito. |
| `producers` | array | Nodi che inviano dati a un nodo centrale. |
| `projects` | array | Progetti di investimento concorrenti valutati secondo criteri comuni. |
| `promotersLabel` | string | Nome tradotto dei promotori del Net Promoter Score, che assegnano un punteggio di 9 o 10. |
| `pros` | array | Punti a favore. |
| `prosLabel` | string | Intestazione sopra i punti a favore. |
| `purchases` | array | Appartenenze osservate dei prodotti acquistati ai carrelli. |
| `quadrant` | string | Quadrante in cui si trova un elemento. |
| `quadrants` | array or object | I quattro quadranti di una matrice. |
| `quantity` | integer | Numero intero fornito di unità consumate o assegnate secondo un modello dichiarato di determinazione dei prezzi o di assegnazione di unità indivisibili. |
| `question` | string | Domanda posta da una verifica. |
| `queue` | integer | Numero intero fornito di elementi in attesa prima di una fase di un processo ordinato. |
| `quote` | string | Parole pronunciate da una persona, riportate alla lettera. |
| `quotedQuantity` | integer | Numero intero di unità indicato nel preventivo e fornito per una riga di fattura abbinata. |
| `quotedUnitPrice` | number | Prezzo unitario preventivato fornito per una riga di fattura abbinata. |
| `quotes` | array | Citazioni, ciascuna con il nome di chi l’ha pronunciata. |
| `rampWidth` | integer | Larghezza comune delle sezioni di una rampa lungo il secondo asse, fornita in ingresso. |
| `ramps` | array | Quantità fornite che si aggiungono a un flusso in corso o ne escono, in ordine, ciascuna con etichetta, valore e direzione (in entrata o in uscita). |
| `racks` | array | Armadi per apparecchiature affiancati, ciascuno con nome, altezza utile in unità rack e potenza disponibile. |
| `rank` | integer | Posizione in una classifica. |
| `ranking` | array | Riferimenti esatti forniti in ordine che esprimono le preferenze di una singola scheda di voto. |
| `rate` | string | Tasso di conversione tra le fasi dell’imbuto, così come scritto. |
| `ratePercent` | number | Tasso di interesse fornito per ciascun periodo di pagamento, espresso in punti percentuali, dove 1 rappresenta l’1%. |
| `rateLabel` | string | Intestazione che indica la quota calcolata e arrotondata che ciascuna fase conserva della precedente, ad esempio Quota mantenuta dalla fase precedente, arrotondata. |
| `ratings` | array | Punteggi relativi a un singolo criterio. |
| `reachRadius` | number | Raggio d’azione in linea retta sul piano fornito a partire da un punto di riferimento identificato di una struttura. |
| `reasons` | array | Argomenti forniti a sostegno di una tesi comune, con elementi di prova identificati con precisione. |
| `receivableDays` | number | Numero medio di giorni tra la vendita e l’incasso del pagamento dal cliente. |
| `receivedDate` | string | Data di calendario fornita per la ricezione, usata come inizio di un conto alla rovescia. |
| `recordedDate` | string | Data fornita in cui un evento o una modifica è stato annotato in un registro. |
| `relevantCount` | integer | Numero intero fornito di elementi pertinenti nell’insieme in cui è stata eseguita la ricerca. |
| `recoveredCount` | integer | Elementi restituiti e successivamente approvati dopo la rilavorazione. |
| `recovery` | array | Passaggi successivi all’esito negativo di una verifica per un nuovo tentativo. |
| `records` | array | Record di dati forniti in ordine, ciascuno con una propria identità, sottoposti a una trasformazione deterministica. |
| `recoveryPointTarget` | number | Numero massimo di ore precedenti a un’interruzione per cui si accetta il rischio di perdita dei dati come obiettivo di ripristino. |
| `recoveryTimeTarget` | number | Numero massimo di ore fissato come obiettivo per ripristinare il livello di servizio dichiarato. |
| `referencePath` | array | Punti di passaggio esatti e ordinati lungo il percorso di riferimento tra gli estremi comuni ai percorsi. |
| `regions` | array | Aree delimitate con nome all’interno di un campo spaziale comune, usate per attribuire le osservazioni. |
| `relation` | string | Testo del collegamento tra un nodo e il sistema. |
| `relationKinds` | array | Tipi di relazione dichiarati tra gli elementi, ciascuno con un’etichetta e una tonalità facoltativa, a cui gli archi fanno riferimento in modo esatto. |
| `releaseDate` | string | Primo giorno di calendario del periodo di supporto di una versione dichiarata. |
| `remainingLabel` | string | Intestazione che indica una quantità residua calcolata, ad esempio la capacità inutilizzata o il lavoro ancora da completare rispetto all’ambito previsto. |
| `sourceLabel` | string | Nome dell’insieme che entra in un flusso prima che se ne diramino i flussi in uscita. |
| `streams` | array | Quantità fornite che escono da un flusso lungo il suo percorso, in ordine, ciascuna con etichetta, valore e direzione. |
| `total` | integer or number | Quantità totale iniziale fornita per un flusso, rispetto alla quale sono rappresentate le sue parti. |
| `towers` | array | Attività fornite e quantificate in unità intere, ciascuna rappresentata da una torre costruita fino al livello raggiunto dal conteggio effettivo rispetto a quello pianificato. |
| `upCount` | integer | Numero intero fornito di elementi passati a un livello da quello immediatamente inferiore durante un periodo, ad esempio per promozione, corrispondente a `inCount` per gli ingressi dall’esterno. |
| `upLabel` | string | Nome della categoria fornita di flussi che si diramano verso l’alto da un flusso principale. |
| `removed` | array | Lavoro fornito che viene escluso in seguito alla revisione di un piano o di un ambito. |
| `reachedLabel` | string | Dicitura della legenda per le parti che una catena in serie raggiunge e trova funzionanti prima del primo guasto, ad esempio Rispondono. |
| `removedLabel` | string | Intestazione che indica il lavoro escluso da un piano o da un ambito rivisto. |
| `repeatEvery` | integer | Intervallo positivo fornito tra le scadenze di un’attività ricorrente. |
| `repeatLabel` | string | Regola fornita che specifica come si ripete una fase, ad esempio con quale frequenza o fino al verificarsi di quale condizione. |
| `repeatStage` | string | Titolo esatto dell’unica fase di un processo lineare che si ripete prima che il processo prosegua. |
| `required` | integer | Numero intero fornito di persone necessarie in un periodo, confrontato con il numero `count` di persone presenti nello stesso periodo. |
| `requirements` | array | Verifiche di preparazione fornite e associate alle identità esatte delle fasi e dei filoni di lavoro. |
| `response` | string | Risposta fornita a un’obiezione o a una contestazione specifica. |
| `responseScale` | number | Parametro di scala della spesa in una curva di risposta esponenziale. |
| `restrainingForces` | array | Fattori qualitativi forniti esplicitamente che ostacolano un cambiamento proposto. |
| `restsOn` | array | Nomi esatti delle parti fornite immediatamente sottostanti su cui poggia una parte. |
| `responses` | array | Numero intero di risposte fornito per ciascun punteggio di una scala di valutazione fissa, in ordine di punteggio. |
| `retained` | array | Lavoro fornito che prosegue nella versione rivista di un piano o di un ambito precedente. |
| `retention` | number | Importo fornito che resta a carico dell’assicurato per ciascun evento prima dell’applicazione della copertura per evento. |
| `retentionTiers` | array | Livelli di un piano di conservazione in ordine crescente di intervallo, ciascuno dei quali conserva un numero intero fornito di copie distanziate di un numero fisso di giorni. |
| `retainedLabel` | string | Intestazione che indica il lavoro che prosegue in un piano o in un ambito rivisto. |
| `retryLabel` | string | Etichetta della freccia di ritorno. |
| `retryTo` | string | `id` del passaggio a cui si torna per un nuovo tentativo. |
| `residual` | object | Cella fornita che una voce dovrebbe occupare dopo il trattamento, individuata da `row` e `column`. |
| `resources` | array | Risorse sottoposte a carico, ciascuna con il carico attuale fornito e la capacità di carico. |
| `result` | object | Risultato prodotto dai termini di un’equazione. |
| `reactance` | number | Componente immaginaria con segno fornita per l’impedenza di un carico elettrico. |
| `revisions` | array | Valori successivi forniti per un unico obiettivo, dal più vecchio al più recente, ciascuno con data e motivo. L’ultimo è quello attuale. |
| `reference` | object | Serie di confronto fornita e ripetuta accanto a ciascuna serie confrontata, ad esempio una media complessiva o un piano. |
| `referenceLine` | object | Valore di confronto o soglia fornito e rappresentato da una linea con etichetta. Un grafico con classificazione include anche le etichette della legenda per i segni sulla linea o al di sotto di essa e per quelli al di sopra. |
| `rejectedCount` | integer | Numero di unità escluse dal gruppo in arrivo a un punto di ispezione specificato. |
| `receiptQuantity` | integer or number | Quantità ricevuta fornita per un rifornimento delle scorte. |
| `reorderPoint` | integer or number | Livello di scorte fornito al raggiungimento del quale o al di sotto del quale si effettua un ordine di rifornimento nel modello di gestione delle scorte dichiarato. |
| `referenceResistance` | number | Resistenza elettrica di riferimento reale e positiva fornita per normalizzare le impedenze di carico. |
| `radius` | integer or number | Estensione radiale fornita a partire da un centro dichiarato, espressa nell’unità di misura spaziale comune. |
| `recipients` | array | Destinatari identificati e relativi pesi forniti secondo una regola di assegnazione dichiarata. |
| `relationships` | array | Insieme completo delle relazioni fornite tra esigenze dei clienti e caratteristiche tecniche, con intensità note. |
| `resistance` | number | Componente reale fornita per l’impedenza di un carico elettrico. |
| `resizedSize` | object | Dimensioni di destinazione fornite per la stessa grafica di origine secondo il modello di ridimensionamento dichiarato. |
| `returnedCount` | integer | Elementi del gruppo originario inviati a un unico ciclo di rilavorazione. |
| `revenue` | number | Ricavi contabilizzati forniti per il periodo e nella valuta indicati. |
| `reviewDates` | array | Date in ordine cronologico in cui sono state registrate le previsioni relative ai traguardi. |
| `reviewMonth` | integer | Mese trascorso dall’inizio in cui viene riesaminato un calendario aggregato. |
| `right` | object or integer or number | Lato destro o rientro fornito rispetto al bordo destro, espresso nell’unità di misura dichiarata per le coordinate. |
| `rightLabel` | string | Nome del secondo lato o del lato destro di un confronto a coppie. |
| `rightSampleCount` | integer | Numero di campioni misurati sul lato destro di un singolo segmento di una coppia. |
| `rightSuccessCount` | integer | Numero di successi misurati sul lato destro di un singolo segmento di una coppia. |
| `rightSupport` | integer | Posizione orizzontale del supporto destro rispetto all’origine della piattaforma. |
| `riserCount` | integer | Numero di alzate fornito per la rampa di scale rettilinea e uniforme dichiarata. |
| `riserHeight` | integer or number | Altezza fornita per ciascuna alzata uniforme della scala. |
| `ring` | integer | Anello su cui si trova un elemento. |
| `rings` | array | Anelli attorno a un nodo centrale o fasce concentriche che si allargano a partire da un’origine o da un centro. |
| `riskHolder` | string | Soggetto che si assume il rischio relativo al carico durante una movimentazione fornita. |
| `role` | string | Funzione dichiarata nel contesto per una persona, uno stato esterno fornito o una componente di un’argomentazione. |
| `roomDepth` | integer | Profondità fornita della pianta rettangolare di un locale, espressa nell’unità di lunghezza dichiarata. |
| `roomWidth` | integer | Larghezza fornita della pianta rettangolare di un locale, espressa nell’unità di lunghezza dichiarata. |
| `rotation` | integer or number | Rotazione con segno fornita secondo un’unità di misura angolare e una convenzione di orientamento dichiarate esplicitamente. |
| `roof` | object | Copertura sopra i pilastri. |
| `rootLabel` | string | Nome della misura dell’investimento nascosto rappresentata come profondità sotto la linea del terreno, ad esempio Capitale investito fino a oggi. |
| `rootValue` | number | Investimento nascosto di una fase, rappresentato in scala come profondità sotto la linea del terreno accanto al relativo `value` visibile. |
| `rounds` | array | Passaggi successivi attraverso le stesse fasi ricorrenti, in ordine. |
| `roundLabels` | array | Un’intestazione per ciascun turno di un tabellone a eliminazione diretta, dal primo turno alla finale. |
| `routeId` | string | Riferimento esatto a un percorso continuo con nome fornito in ingresso. |
| `routes` | array | Percorsi fisici o di servizio con nome forniti mantenendo l’ordine delle rispettive sezioni, oppure percorsi alternativi appartenenti a fasi di affidabilità identificate con precisione. |
| `routines` | array | Attività ricorrenti con nome, con le rispettive prime scadenze e gli intervalli di ricorrenza forniti. |
| `row` | integer or string | Riga della cella indicata da un indice a partire da zero o dall’identità esatta della riga fornita, come dichiarato nel contratto. |
| `rotated` | boolean | Posizionamento fornito con rotazione di un quarto di giro che scambia le due dimensioni di una parte rettangolare. |
| `rowAxis` | string | Etichetta dell’asse delle righe. |
| `rows` | array | Righe di una tabella o di una griglia. |
| `ruleRegions` | array | Limiti rettangolari forniti per regole valutate indipendentemente su due assi numerici dichiarati. |
| `runtimeVersion` | string | Riferimento esatto alla versione dell'ambiente di esecuzione fornita in una combinazione di compatibilità simultanea. |
| `runtimeVersions` | array | Etichette complete fornite per l'asse delle versioni dell'ambiente di esecuzione. |
| `satellites` | array | Elementi disposti attorno a un nodo centrale. |
| `scale` | string | Indica se il grafico esprime le valutazioni per livelli o per punteggi. |
| `scenarioName` | string | Riferimento esatto a uno degli scenari forniti. |
| `scopeId` | string | Riferimento esatto a un ambito nell'albero di ereditarietà delle impostazioni. |
| `scoreMax` | integer or number | Punteggio massimo possibile. |
| `seats` | integer | Numero effettivo di sedie assegnate a un tavolo nella disposizione fornita. |
| `secondOnly` | integer | Popolazione appartenente esclusivamente al secondo insieme in un'istantanea della copertura. |
| `selectedAdapter` | string | Versione esatta dell'adattatore confrontata tra diversi ambienti di esecuzione. |
| `selectedClient` | string | Versione esatta del client confrontata tra diversi ambienti di esecuzione. |
| `selectedId` | string | Identificatore esatto del record fornito di cui si evidenzia la relazione misurata. |
| `selectedLabel` | string | Intestazione sopra l'enunciato associato al record selezionato. |
| `serviceDepth` | number | Estensione rettilinea fornita di una zona di servizio verso l'esterno a partire da un lato dell'ingombro in pianta. |
| `settingId` | string | Riferimento esatto a una delle impostazioni fornite. |
| `settings` | array | Impostazioni identificate con i rispettivi valori predefiniti forniti per l'ambito radice. |
| `settlementUnit` | string | Nome esatto della valuta nazionale usata per confrontare i costi di regolamento. |
| `sharePercent` | number | Quota percentuale fornita di una parte rispetto al totale, dove 1 rappresenta l'1%. |
| `shares` | integer | Numero intero fornito di unità della classe di partecipazione di un titolare identificato. |
| `sizeUnit` | string | Unità di misura comune fornita per le dimensioni degli elementi. |
| `shelf` | string | Etichetta esatta del ripiano su cui viene disposta una serie di prodotti. |
| `shelves` | array | Livelli dei ripiani in ordine in un planogramma di vendita al dettaglio. |
| `sideSeats` | integer | Numero di posti in ciascuno dei due blocchi laterali di una fila. |
| `slabThickness` | integer | Spessore verticale fornito del materiale rappresentato in sezione. |
| `slackLabel` | string | Termine che indica il ritardo ammissibile calcolato per un flusso di lavoro parallelo senza posticipare la data di fine, ad esempio margine o riserva. |
| `spend` | number | Importo speso espresso sulla base monetaria comune. |
| `spotRate` | number | Importo fornito in valuta nazionale per unità di valuta estera in uno scenario di cambio a pronti. |
| `stack` | integer | Posizione laterale della pila in una baia di stivaggio, con numerazione a partire da 1. |
| `stacks` | integer | Numero di posizioni per le pile lungo la larghezza di una baia per container. |
| `stops` | array | Tappe in ordine nell'itinerario di viaggio fornito. |
| `strands` | array | Identificativi distinti forniti per i fili continui della treccia, nell'ordine iniziale. |
| `sheet` | object | Dimensioni originali del foglio piano e unità di misura spaziale comune esatta, fornite in ingresso. |
| `scores` | array | Punteggi di un candidato. |
| `scenarios` | array | Condizioni operative con nome o serie di previsioni alternative fornite nell'ordine dichiarato. |
| `scope` | array | Totale cumulativo fornito da raggiungere alla fine di ciascun periodo di un grafico burn-up, che può variare da un periodo all'altro. |
| `scopeLabel` | string | Intestazione che indica il totale cumulativo verso cui avanza il lavoro completato in un grafico burn-up. |
| `samples` | array | Osservazioni numeriche grezze identificate, fornite con l'indicazione esatta del gruppo di appartenenza. |
| `sampleSize` | integer | Numero di osservazioni indipendenti valutate secondo una singola regola di campionamento per accettazione. |
| `section` | string | Sezione a cui appartiene un'attività. |
| `sections` | array | Sezioni in ordine all'interno di un documento o di un profilo fisico, con la rispettiva finalità, il contenuto o la geometria misurata. |
| `setupDuration` | integer or number | Durata fornita di ciascuna preparazione in un modello dichiarato di lavoro ripetitivo. |
| `segment` | integer | Indica quale segmento fisso di un modello con nome è evidenziato. |
| `segments` | array | Settori di un grafico ad anello, settori di pari livello di una ruota schematica, segmenti di un contributo additivo o di una composizione a coppie di conteggi e valori, oppure segmenti fissi della popolazione in una curva di adozione. |
| `selectedIndex` | integer | Indice fornito del risultato discreto o del campione di copertura di cui si evidenzia il calcolo. |
| `sensitivities` | array | Dati di ingresso incerti di un'analisi di sensibilità che varia un fattore alla volta, ciascuno con i valori basso e alto verificati e i rispettivi risultati. |
| `series` | array | Sequenze di valori con nome di un grafico, con un valore per categoria. |
| `sequences` | array | Sequenze complete e identificate di simboli fornite con i ruoli e gli scostamenti nell'origine dichiarati. |
| `sequence` | string | Simboli esatti forniti nell'ordine di una sequenza dichiarata. |
| `shearStress` | number | Componente simmetrica con segno della tensione tangenziale, fornita secondo la convenzione dichiarata per le facce ortogonali. |
| `shearHeight` | integer | Altezza comune fornita della superficie di separazione tra rotore e statore rispetto alla linea di base dichiarata di appoggio della chiave. |
| `serviceId` | string | Riferimento esatto a un servizio fornito. |
| `services` | array | Servizi rappresentati come schede o identificati nelle corsie delle interruzioni. |
| `sessionCount` | integer | Numero intero di sessioni misurate in cui l'accesso alla pagina avviene dalla sua sommità. |
| `sets` | array | Insiemi con nome, rappresentati mediante contorni che ne delimitano gli elementi o righe di appartenenza identificate da una chiave. |
| `sides` | array | Termini di un confronto. |
| `sites` | array | Siti forniti con la relativa posizione e attributi quali volumi misurati o intervalli di lavoro esatti e scostamenti rispetto all'UTC. |
| `side` | string | Colore fornito a cui appartiene un pezzo degli scacchi nella posizione dichiarata sulla scacchiera, oppure lato di un confronto a coppie a cui appartiene un elemento. |
| `slopes` | array | Depositi ad accumulo rappresentati come pendii di una stessa collina, ciascuno con una quantità aggiunta per periodo e la propria profondità critica. |
| `slots` | array | Fasce orarie disposte lungo il lato della griglia di un calendario. |
| `softLabel` | string | Intestazione che indica gli elementi immateriali di un quadro di riferimento che distingue tra elementi materiali e immateriali. |
| `solutions` | array | Soluzioni proposte fornite con riferimenti esatti alle opportunità a cui sono associate. |
| `species` | string | Identità fornita della particella, tra quelle supportate. |
| `span` | object | Sottointervallo fornito di periodi ordinati, espresso tramite i nomi esatti di `start` e `end`. |
| `standingPercent` | integer | Percentuale intera fornita della parte di un elemento ancora in piedi rispetto allo stato integro, dove 100 indica che l'elemento è integro. |
| `spins` | array | Occupazioni di spin convenzionali fornite per un orbitale. |
| `spools` | array | Voci rappresentate come rocchetti di filo, ciascuna con la quantità iniziale fornita e quella residua. |
| `standard` | string | Nome dello standard, della regola o della pratica che mantiene il beneficio ottenuto con un miglioramento. |
| `stage` | string | Fase in cui si trova un elemento. |
| `stages` | array | Fasi di un processo, di un ciclo, di un imbuto o di un percorso. |
| `stageNames` | array | Intestazioni tradotte fornite per le fasi fisse di un quadro di riferimento, nell'ordine delle fasi. |
| `stations` | array | Stazioni con nome fornite per uno schema di viaggio, oppure riferimenti esatti alle stazioni nell'ordine di percorrenza dell'itinerario. |
| `stackLabel` | string | Contenuto dell'insieme in cui si effettua la ricerca, rappresentato come un pagliaio, ad esempio pagamenti con carta sottoposti a controllo. |
| `stitchCount` | integer | Numero fornito di posizioni delle maglie incluse nel ritaglio di ciascun rango di maglia dichiarato. |
| `start` | integer or number or string | Inizio di un intervallo, espresso come data così come scritta, limite numerico o indice intero di una posizione. |
| `startCount` | integer | Numero di unità originarie di una coorte chiusa che arrivano al primo punto di controllo. |
| `startLabel` | string | Nome del punto di partenza di un percorso, corrispondente all'`outcome` che il percorso raggiunge. |
| `stateCode` | string | Chiave esatta di due lettere dello Stato nell'atlante geografico dichiarato. |
| `startMinute` | integer | Minuto di apertura di un intervallo di lavoro ricorrente, calcolato dalla mezzanotte locale. |
| `startPercent` | number | Valore iniziale di un limite fornito, espresso in punti percentuali, dove 1 rappresenta l'1%. |
| `states` | array | Stati dichiarati in una macchina a stati o in una coorte con classificazioni appaiate. |
| `stats` | array | Statistiche di supporto. |
| `status` | string | Testo dello stato. |
| `statusLabel` | string | Intestazione della colonna dello stato. |
| `staves` | array | Fattori valutati mediante punteggi e rappresentati come doghe di una botte, ciascuna alta quanto il proprio punteggio, così che la più corta determina il livello che la botte può contenere. |
| `steps` | array | Passaggi di un processo. |
| `systems` | array | Sistemi, risorse o responsabilità a cui le persone hanno accesso, ciascuno con il numero intero fornito di titolari dell'accesso. |
| `stones` | array | Pietre nere o bianche identificate, fornite con le posizioni esatte agli incroci di un tavoliere completo di dimensioni finite. |
| `strategies` | array | Azioni proposte con riferimenti esatti ai fattori che combinano. |
| `safetyStock` | integer or number | Quantità di riserva fornita da mantenere al ricevimento della merce in un modello di gestione delle scorte dichiarato. |
| `strengths` | object | Quadrante dei punti di forza. |
| `strings` | array | Elenco completo e ordinato delle corde dello strumento con gli stati forniti di corda premuta, a vuoto o smorzata. |
| `submittedCount` | integer | Dimensione della coorte originaria che entra nel processo di revisione fornito. |
| `sunElevation` | number | Angolo solare fornito in gradi sopra l'orizzonte nel piano perpendicolare alla parete. |
| `supplier` | string | Identità esatta del fornitore comune a più categorie di spesa. |
| `supplierId` | string | Riferimento esatto al fornitore originariamente assegnato a un'attività. |
| `suppliers` | array | Fornitori identificati forniti per un modello dichiarato di copertura uno a uno. |
| `supportedCombinations` | array | Elenco completo fornito delle combinazioni ammesse di versioni esatte utilizzabili simultaneamente. |
| `swingLength` | integer | Estensione radiale fornita di un pannello incernierato lungo l'arco di rotazione dichiarato. |
| `tables` | array | Tavoli con coordinate esatte, ingombri in pianta e numero di sedie nella disposizione dichiarata di una sala. |
| `taktSeconds` | number | Secondi di produzione disponibili per unità richiesta. |
| `targetDate` | string | Data obiettivo fornita per il traguardo indipendente. |
| `tariffPeriods` | array | Intervalli temporali contigui con i prezzi unitari esatti forniti, riferiti a un'unica scala oraria giornaliera. |
| `thickness` | number | Spessore del materiale o profondità radiale della struttura forniti nell'unità di misura spaziale dichiarata. |
| `threshold` | integer | Valore soglia numerico fornito che definisce un limite di distribuzione o di approvazione. |
| `timing` | object | Durate complete dei tempi trascorsi e relativa unità di misura comune. |
| `thresholds` | array | Limiti ordinati previsti dalla politica adottata e forniti per classificare gli stati misurati. |
| `tiersHigh` | integer | Numero massimo di livelli di container sostenibili in verticale. |
| `time` | number | Istante dell'osservazione o dell'evento su una linea temporale comune dichiarata esplicitamente. |
| `tooCheap` | number | Quota degli intervistati che considerano un determinato prezzo troppo basso. |
| `tooExpensive` | number | Quota degli intervistati che considerano un determinato prezzo troppo alto. |
| `topHeight` | integer | Altezza fornita del bordo superiore di un espositore verticale. |
| `tradedUnits` | integer | Volume di scambi fornito per una sessione di mercato osservata. |
| `transientRate` | number | Margine di contribuzione netto per camera venduta alla clientela individuale di passaggio. |
| `turns` | integer | Numero fornito di rotazioni complete in un modello geometrico. |
| `variantCount` | integer | Numero totale di soggetti osservati nel gruppo della variante di un esperimento. |
| `variantSuccesses` | integer | Conversioni osservate nel gruppo della variante. |
| `versions` | array | Versioni hardware o software fornite con i limiti esatti del supporto. |
| `verticalRise` | integer | Dislivello verticale fornito superato lungo un tratto di rampa. |
| `viewpoints` | array | Posizioni di osservazione fornite in una sezione che rappresenta le linee di vista. |
| `volatility` | number | Deviazione standard dei rendimenti espressa in percentuale sullo stesso orizzonte temporale. |
| `volumeDivisor` | number | Volume del collo fornito per unità di massa volumetrica secondo una regola di spedizione dichiarata. |
| `voteWeight` | integer | Peso di voto intero controllato da un responsabile dell'approvazione indicato per nome. |
| `walkSeconds` | number | Tempo di spostamento dell'operatore in secondi dopo il passaggio corrente. |
| `warpEnds` | array | Fili longitudinali identificati e ordinati nello schema locale di intreccio fornito. |
| `watts` | number | Carico elettrico di progetto dichiarato in watt. |
| `weftPicks` | array | Passate trasversali di filo identificate e ordinate nello schema locale di intreccio fornito. |
| `subcauses` | array | Fattori che contribuiscono a una causa e si trovano un livello sotto di essa in un'analisi causa-effetto, ciascuno dei quali spiega perché si verifica quella causa. |
| `subject` | object | Ciò che viene descritto o valutato. |
| `subjectLabel` | string | Intestazione sopra il soggetto comune. |
| `peerLabel` | string | Nome del gruppo di pari usato come riferimento per valutare un soggetto. |
| `subtext` | string | Riga sotto il titolo del diagramma. |
| `suffix` | string | Unità o ordine di grandezza dopo un numero. |
| `support` | string | Processo o sistema interno che supporta l’erogazione del servizio in una fase del percorso. |
| `supportEnd` | string | Data di fine del supporto dichiarato per una versione, esclusa. |
| `supportLabel` | string | Nome tradotto del gruppo di attività di supporto di una catena del valore, fornito insieme ai titoli tradotti dei blocchi. |
| `supports` | array | Fonti con nome da cui dipende un soggetto, ciascuna con la quantità fornita e l’indicazione se è ancora disponibile, a rischio o perduta. |
| `supportActivities` | array | Attività di supporto di una catena del valore, dall’alto verso il basso, ciascuna con il proprio titolo e la quota fornita. |
| `symbols` | array | Definizioni esatte fornite per una grammatica di token, sotto forma di token letterali o riferimenti opachi a simboli non terminali. |
| `targetLabel` | string | Nome dei valori obiettivo o pianificati forniti, ad esempio accanto all’obiettivo di un indicatore o sopra una colonna dei valori pianificati. |
| `targetLevel` | string | Nome esatto del livello fornito che un elemento mira a raggiungere. |
| `targetPeriod` | string | Categoria esatta fornita entro cui il lavoro deve essere completato, contrassegnata trasversalmente sul grafico. |
| `system` | object | Sistema oggetto di un diagramma di contesto. |
| `target` | integer or number | Quantità di riferimento fornita per un valore misurato. |
| `targetPercent` | number | Percentuale obiettivo fornita per una finestra temporale, dove il valore JSON `99.9` corrisponde al 99,9%. La differenza rispetto a 100 rappresenta il margine consentito. |
| `tieBreak` | string | Criterio esplicito di precedenza in caso di resti calcolati esattamente uguali nella ripartizione. |
| `teeth` | integer | Numero effettivo di denti fornito per una ruota dentata. |
| `tags` | array | Etichette a forma di pillola su un elemento. |
| `takeaways` | array | Punti chiave numerati. |
| `tasks` | array | Attività di una lista di controllo, di una matrice o di un programma, oppure filoni di lavoro con nome e stime fornite dei tempi di completamento. |
| `terms` | array | Parti di un’espressione o di un’equazione fornita, nell’ordine di lettura originale. |
| `text` | string | Testo di una cella o di una nota. |
| `thought` | string | Ciò che la persona pensa in una fase del percorso. |
| `threats` | object | Quadrante delle minacce. |
| `tier` | integer | Livello evidenziato. |
| `tierName` | string | Nome del livello fornito della gamma a cui appartiene un’offerta. |
| `timeUnit` | string | Nome dell’unità di tempo comune alle quantità di un modello temporale. |
| `timeToPlateau` | string | Tempo fornito, scelto da una scala fissa, necessario perché una voce raggiunga la fase di produttività diffusa. |
| `timeToPlateauLabel` | string | Intestazione tradotta fornita per la legenda del tempo necessario a raggiungere il plateau, insieme ai nomi tradotti delle fasi. |
| `timeReference` | string | Riferimento comune fornito per le coordinate temporali di eventi misurati o intervalli di osservazione. |
| `timeRange` | object | Intervallo temporale fornito, selezionato su un asse temporale comune dichiarato. L’inizio e la fine sono espressi nelle coordinate numeriche di tale asse o con date di calendario esatte. |
| `timers` | array | Intervalli dei temporizzatori forniti, associati a riferimenti esatti ai messaggi. |
| `tiers` | array | Fasce tariffarie. |
| `tiles` | array | Parti di una mappa ad albero con area proporzionale al valore, ciascuna con il nome del proprio gruppo. |
| `title` | string | Intestazione di una scheda, di un blocco o dell’intero diagramma. |
| `to` | string | Identificatore esatto del record di destinazione di una relazione o di un’operazione dichiarata. |
| `todayDoor` | integer | Numero, a partire da uno, della casella del conto alla rovescia corrispondente al giorno corrente. |
| `toCardinality` | string | Numero di istanze dell’entità `to` che partecipano a una relazione. |
| `tone` | string | Colore semantico di un elemento. |
| `topLeft` | string | Etichetta del quadrante in alto a sinistra. |
| `topRight` | string | Etichetta del quadrante in alto a destra. |
| `tools` | array | Funzionalità rappresentate come utensili di un unico attrezzo multiuso, ciascuno aperto in proporzione al grado di adozione fornito. |
| `topic` | string | Argomento centrale di una mappa mentale. |
| `topic` | string | Canale su cui un produttore pubblica o da cui un consumatore legge, indicato sul relativo collegamento. |
| `totalCount` | integer | Numero intero fornito di elementi nell’insieme in cui è stata effettuata la ricerca. |
| `totalLabel` | string | Etichetta di un totale calcolato. |
| `touchpoints` | array | Punti in cui la persona entra in contatto con il prodotto in una fase del percorso. |
| `tracks` | array | Sequenze parallele di passaggi. |
| `trackedCount` | integer | Numero intero fornito di membri del gruppo monitorato a un determinato livello. |
| `trackedLabel` | string | Nome del gruppo di cui si segue la quota nei vari livelli. |
| `traits` | array | Caratteristiche elencate per un lato. |
| `turn` | string | Parte a cui spetta la mossa, fornita per la posizione dichiarata su un tavoliere di dimensioni finite. |
| `turnLabel` | string | Intestazione che identifica il `turn` fornito, ossia la parte il cui tempo sta scorrendo o a cui spetta la mossa, ad esempio Tocca a loro. |
| `transitions` | array | Passaggi tra stati, ciascuno dall’identificatore esatto di uno stato a quello di un altro, con conteggi relativi a una coorte abbinata. |
| `unalignedLabel` | string | Significato di un contrassegno di mancato allineamento, mostrato in legenda, ad esempio Disallineato nella lingua della richiesta. |
| `unavailable` | integer | Numero intero fornito di unità della `capacity` di un membro inutilizzabili nel periodo, ad esempio i giorni di ferie. |
| `unavailableLabel` | string | Intestazione che identifica le unità di capacità inutilizzabili, ad esempio Ferie. |
| `uncapturedLabel` | string | Didascalia per le osservazioni conteggiate al di sotto del prezzo o della soglia minima forniti, escluse da tutte le fasce, ad esempio Esclusi per il prezzo. |
| `unknownLabel` | string | Etichetta visualizzata per le osservazioni non disponibili o non specificate, distinta da quella di uno zero accertato. |
| `unions` | array | Coppie di genitori fornite, con l’indicazione esatta dei figli di ciascuna coppia. |
| `unit` | string | Unità di misura dei valori. |
| `uniformLoad` | number | Intensità positiva fornita di un carico distribuito uniformemente su una campata modellata. |
| `unitDuration` | integer or number | Durata di lavorazione fornita per ogni unità intera in un modello di lavoro dichiarato. |
| `unitValue` | number | Quantità fornita rappresentata da un singolo simbolo di conteggio (una fiche, un gettone o un blocco), con lo stesso prefisso e lo stesso ordine di grandezza dei valori che divide senza resto. |
| `utilizationLabel` | string | Intestazione della quota calcolata e arrotondata della capacità fornita che è in uso o in linea, ad esempio In funzione, valore arrotondato. |
| `unitPrice` | integer or number | Importo monetario non negativo fornito, addebitato per unità in una fascia di utilizzo o in un modello di costo lineare. |
| `variableCost` | integer | Costo variabile unitario non negativo fornito per un modello di costo dichiarato, espresso in un numero intero di sottomultipli dell’unità monetaria. |
| `value` | integer or number or string | Quantità espressa come numero o conteggio di unità intere se rappresentata in scala, come testo se visualizzata così com’è scritta. |
| `viewportHeight` | integer | Altezza iniziale fornita in pixel dell’area visibile della pagina prima dello scorrimento. |
| `valueLabel` | string | Intestazione sopra i valori, ad esempio ciò che rappresenta la dimensione di una bolla o l’intervallo effettivo di una previsione. |
| `values` | array | Un valore per ogni colonna, opzione, categoria o campione indicizzato. |
| `variables` | array | Definizioni ordinate fornite per gli ingressi booleani. |
| `verdict` | string | Conclusione di una valutazione. |
| `vertices` | array | Vertici ordinati forniti per un poligono piano nel sistema di coordinate dichiarato. |
| `via` | string | Protocollo o tempo che indica come una richiesta raggiunge un passaggio dal precedente, mostrato sul relativo collegamento. |
| `vitalStatus` | string | Stato fornito che indica se una persona è in vita o deceduta, indipendentemente da eventuali date sconosciute. |
| `wait` | integer or number | Tempo di attesa fornito tra la fine dell’attività precedente e l’inizio di quella corrente, nell’unità di misura comune alle attività. |
| `wholeLabel` | string | Intestazione che identifica una quantità totale fornita, rappresentata a confronto con una quantità minore, ad esempio Tutte le fonti di dati. |
| `weakPeriod` | string | Nome esatto del periodo fornito il cui strato aggiuntivo è fragile, contrassegnato all’interno di un accumulo. |
| `weaknesses` | object | Quadrante dei punti deboli. |
| `weight` | integer | Quota percentuale fornita di un criterio nel totale ponderato, espressa come numero intero. |
| `weights` | array | Quantità con nome collocate nelle posizioni fornite su un piano a due assi, ciascuna delle quali attira il centro ponderato calcolato in proporzione al proprio valore. |
| `weekdays` | array | Sette nomi dei giorni della settimana forniti per la visualizzazione, in ordine da lunedì a domenica. |
| `weekdayIndex` | integer | Indice da zero a sei inclusi nella sequenza dichiarata da lunedì a domenica. |
| `words` | array | Occorrenze esatte delle parole fornite, nell’ordine originale. I ruoli grammaticali e i riferimenti di dipendenza dichiarati sono presenti solo quando il modello li utilizza. |
| `winner` | string | Riferimento esatto al concorrente per il risultato fornito di una gara. |
| `winnerScore` | string | Risultato fornito del vincitore di una gara, visualizzato così com’è scritto. |
| `workingDaysDue` | integer | Numero fornito di giorni validi da conteggiare dopo la ricezione. |
| `workingWeekdays` | array | Numeri ordinali forniti dei giorni della settimana che un calendario considera normalmente lavorativi. |
| `workstreamId` | string | Riferimento esatto a un filone di lavoro fornito. |
| `x` | integer or number or string | Posizione o componente dello spostamento sull’asse orizzontale, espressa come livello con nome o come numero se rappresentata in scala. |
| `voltage` | integer or number | Differenza di potenziale elettrico fornita, espressa in volt come dichiarato. |
| `width` | integer or number | Estensione orizzontale fornita di una forma nello spazio o del riquadro di una riga renderizzata, nell’unità di misura dichiarata per le coordinate. |
| `workstreams` | array | Filoni di lavoro paralleli identificati, con una pianificazione fornita che segue una sequenza ordinata di luoghi. |
| `xLower` | integer | Limite orizzontale inferiore fornito di una regione definita da una regola su due assi. |
| `xUpper` | integer | Limite orizzontale superiore fornito di una regione definita da una regola su due assi. |
| `yearIndex` | integer | Anno trascorso dalla data dell’investimento, con numerazione a partire da uno. |
| `yLower` | integer | Limite verticale inferiore fornito di una regione definita da una regola su due assi. |
| `yUpper` | integer | Limite verticale superiore fornito di una regione definita da una regola su due assi. |
| `zIndex` | integer | Livello di sovrapposizione CSS fornito come numero intero non automatico nel contesto di sovrapposizione padre di un riquadro posizionato. |
| `treadDepth` | integer or number | Profondità orizzontale fornita della pedata di ogni singolo gradino della rampa di scale dichiarata. |
| `top` | integer or number | Rientro fornito rispetto al bordo superiore dell’originale, nell’unità di misura dichiarata per le coordinate. |
| `waypoints` | array | Coordinate spaziali fornite e identificate oppure riferimenti esatti e ordinati a tali coordinate secondo il contratto dichiarato per il percorso. |
| `xAxis` | object | Asse orizzontale. |
| `xReversed` | boolean | I valori dell’asse orizzontale aumentano verso sinistra, come nella classica matrice crescita-quota di mercato. I dati e il loro significato restano invariati. |
| `xSplit` | number | Punto in cui una linea di divisione interseca l’asse orizzontale, espresso nei valori numerici dell’asse stesso. |
| `y` | integer or number or string | Posizione o componente dello spostamento sull’asse verticale, espressa come livello con nome o come numero se rappresentata in scala. |
| `yAxis` | object | Asse verticale. |
| `zones` | array | Intervalli con nome forniti, evidenziati con una campitura su una scala numerica. |
| `zone` | object | Etichetta e limiti `start` ed `end` dell’unico intervallo ottimale fornito su una scala numerica, né troppo basso né troppo alto. |
| `ySplit` | number | Punto in cui una linea di divisione interseca l’asse verticale, espresso nei valori numerici dell’asse stesso. |
| `lowerQuartile` | number | 25º percentile fornito di una distribuzione. |
| `median` | number | Valore centrale fornito di una distribuzione. |
| `upperQuartile` | number | 75º percentile fornito di una distribuzione. |
| `upperMultiple` | number | Valore massimo fornito dell’intervallo di stima in corrispondenza di un traguardo, espresso come multiplo del valore finale o di riferimento. |
| `lowerMultiple` | number | Valore minimo fornito dell’intervallo di stima in corrispondenza di un traguardo, espresso come multiplo del valore finale o di riferimento. |
| `estimateMultiple` | number | Stima fornita, effettuata in corrispondenza di un traguardo ed espressa come multiplo del valore finale o di riferimento. |
| `conditions` | array | Nomi ordinati delle condizioni booleane. |
| `rules` | array | Casi decisionali che non si sovrappongono, ciascuno con verifiche e un’azione fornita. |
| `tests` | array | Un requisito sì/no/qualsiasi per ogni condizione booleana nell’ordine indicato. |
| `sources` | array | Nomi ordinati delle origini dei flussi misurati. |
| `destinations` | array | Nomi ordinati delle destinazioni dei flussi misurati. |
| `year` | string | Anno di una voce. |
| `roles` | array | Ruoli di responsabilità con nome in una matrice RACI. |
| `assignments` | array | Lettere di responsabilità fornite nell'ordine dichiarato dei ruoli oppure valori di uscita booleani forniti e assegnati a combinazioni esatte di bit di ingresso. |
| `operator` | string | Una singola operazione fornita, che indica una porta logica oppure il modo in cui un nodo di un albero dei fattori combina i propri fattori (moltiplicazione, addizione, sottrazione, divisione o nessuna operazione per una foglia). |
| `outputLabel` | string | Nome dell'uscita calcolata di una porta logica. |
| `axes` | array | Dimensioni numeriche ordinate con le rispettive scale fornite. |
| `driving` | array | Forze fornite che favoriscono un cambiamento dichiarato. |
| `restraining` | array | Forze fornite che ostacolano un cambiamento dichiarato. |
| `drivingLabel` | string | Intestazione che identifica il lato delle forze che favoriscono un cambiamento dichiarato. |
| `restrainingLabel` | string | Intestazione che identifica il lato delle forze che ostacolano un cambiamento dichiarato. |
| `strength` | integer | Intensità fornita di una forza o di una relazione, espressa come numero intero su una scala ordinale dichiarata. |
| `strengthLevels` | array | Nomi forniti dei livelli ordinali di intensità, dal più debole al più forte. |
| `placed` | boolean | Indica se una parte fornita di un insieme è al suo posto o manca. |
| `placedLabel` | string | Nome dello stato delle parti al loro posto, mostrato nella legenda. |
| `missingLabel` | string | Nome dello stato delle parti mancanti, mostrato nella legenda. |
| `placedCount` | integer | Numero intero fornito di elementi di un gruppo al loro posto. |
| `missingCount` | integer | Numero intero fornito di elementi di un gruppo ancora mancanti. |
| `missed` | integer | Numero intero fornito di elementi di un gruppo rimasti esclusi alla scadenza. |
| `missedLabel` | string | Nome dello stato degli elementi rimasti esclusi alla scadenza, ad esempio Hanno perso il treno. |
| `shipped` | integer | Numero intero fornito di elementi di un gruppo inclusi entro la scadenza. |
| `shippedLabel` | string | Nome dello stato degli elementi inclusi entro la scadenza, ad esempio Inclusi nel rilascio. |
| `doneLabel` | string | Nome dello stato dei passaggi completati, mostrato nella legenda. |
| `pendingLabel` | string | Nome dello stato dei passaggi ancora aperti, mostrato nella legenda. |
| `currentMember` | string | Nome esatto del membro fornito a cui spetta il turno attuale nella rotazione. |
| `availableLabel` | string | Nome dello stato dei membri disponibili a svolgere il proprio turno, mostrato nella legenda. |
| `awayLabel` | string | Nome dello stato dei membri assenti durante il proprio turno, mostrato nella legenda. |
| `threat` | string | Pericolo fornito che si trova ad affrontare una serie di difese. |
| `loss` | string | Danno fornito che si verifica quando un pericolo supera tutte le difese. |
| `lostLabel` | string | Intestazione che identifica le unità perse tra le fasi di un imbuto e raggruppate in un unico punto, ad esempio Escluse dal filtro o Non assunte. |
| `lossAmount` | number | Perdita monetaria o di entità comparabile fornita per un singolo evento. |
| `hazard` | object | Fonte di danno potenziale fornita per un'analisi a farfalla. |
| `topEvent` | object | Perdita di controllo su un pericolo fornita in ingresso, distinta dalle eventuali conseguenze. |
| `consequences` | array | Possibili esiti forniti di un evento di perdita di controllo. |
| `barriers` | array | Misure di prevenzione o di recupero fornite e assegnate a percorsi causali o di conseguenza specifici. |
| `path` | string | Identificatore esatto del percorso causale o di conseguenza a cui appartiene una barriera. |
| `times` | array | Limiti temporali forniti in ordine strettamente crescente. Ogni coppia di limiti adiacenti delimita un intervallo di osservazione del segnale. |
| `trajectories` | array | Percorsi completi delle coorti forniti attraverso tutte le fasi denominate, con indicazione esatta dei nodi di appartenenza e del conteggio lungo l'intero percorso. |
| `vectors` | array | Componenti cartesiane con nome e segno di una stessa grandezza, fornite e rappresentate con un'unica scala euclidea. |
| `flows` | array | Trasferimenti di materiale forniti tra accumuli e confini espliciti del modello, ciascuno identificato dalla propria valvola di regolazione della portata. |
| `polarity` | string | Influenza causale positiva o negativa fornita, che indica se, al variare della sorgente, la destinazione varia nello stesso senso o in senso opposto, a parità di tutte le altre influenze. |
| `windowSize` | integer | Numero fornito di osservazioni consecutive usate in un calcolo a ritroso fino all'osservazione corrente. |
| `window` | string | Ambito di osservazione o finestra temporale forniti e comuni agli scambi misurati tra pari. |
| `windowDays` | integer | Durata fornita in giorni interi della finestra temporale a cui si applica un obiettivo o una quota consentita. |
| `terminals` | array | Terminali elettrici con nome forniti per una rete di resistori. |
| `triangles` | array | Composizioni fornite delle maglie triangolari, ciascuna con tre riferimenti esatti a nodi. |
| `resistors` | array | Resistori identificati forniti con resistenza positiva e relativi ruoli dichiarati tra quelli supportati dalla rete. |
| `focalLength` | integer or number | Distanza focale o distanza dal piano di proiezione fornita per un modello ottico ideale dichiarato, espressa nell'unità di lunghezza comune. |
| `objectDistance` | number | Distanza fornita dell'oggetto dal piano ottico di una lente sottile ideale. |
| `objectHeight` | number | Altezza fornita dell'oggetto sopra l'asse ottico, espressa nell'unità di lunghezza comune del modello della lente. |
| `exons` | array | Intervalli genomici degli esoni forniti oppure riferimenti esatti e ordinati di un trascritto a tali intervalli. |
| `transcripts` | array | Isoforme complete fornite con indicazione esatta degli esoni che le compongono e del loro ordine. |
| `strand` | string | Direzione di trascrizione genomica fornita, positiva o negativa, secondo una convenzione di coordinate dichiarata esplicitamente. |
| `pressure` | integer or number | Pressione fornita dello stato termodinamico. |
| `pressureUnit` | string | Unità di misura esatta dichiarata per la pressione dello stato. |
| `volume` | integer or number | Volume fisico fornito. |
| `volumeUnit` | string | Unità di misura esatta dichiarata per il volume fisico. |
| `compressionRatio` | integer or number | Rapporto fornito tra il volume iniziale e quello finale del gas durante la compressione. |
| `heatPressureRatio` | integer or number | Rapporto fornito tra le pressioni dopo e prima di un apporto di calore dichiarato a volume costante. |
| `policies` | array | Frammenti forniti di regole alternative di gestione del processo. |
| `activity` | object | Singola attività in corso fornita. |
| `completion` | object | Attività successiva fornita per il normale svolgimento del processo. |
| `handler` | object | Attività condizionale fornita per la gestione di un evento. |
| `cancelActivity` | boolean | Indica se un evento dichiarato associato a un'attività la interrompe. |
| `pallet` | object | Superficie di appoggio rettangolare utilizzabile fornita. |
| `cartons` | array | Colli rettangolari identificati forniti in un unico strato, con dimensioni originali, posizione sul piano e orientamento. |
| `parameter` | number | Parametro adimensionale fornito per una costruzione dichiarata di una curva. |
| `samplingRate` | integer or number | Numero uniforme di campioni per unità di tempo fornito in ingresso. |
| `frequency` | integer or number | Numero di cicli per unità di tempo fornito in ingresso. |
| `signals` | array | Modelli analitici di segnale identificati e forniti in ingresso. |
| `density` | integer or number | Massa per unità di volume fornita per un materiale omogeneo dichiarato. |
| `densityUnit` | string | Unità di misura esatta dichiarata per la massa per unità di volume. |
| `baseline` | integer or number | Distanza fornita tra i centri ottici delle fotocamere in un modello stereoscopico dichiarato. |
| `backlog` | object | Fase di attesa fornita a monte di un vincolo, con la relativa etichetta e il numero intero di elementi in attesa. |
| `constraint` | object | Vincolo fornito attraverso cui passa una coda, con la relativa etichetta e la capacità per unità di tempo dichiarata. |
| `passed` | object | Fase fornita che gli elementi raggiungono dopo un vincolo, con la relativa etichetta e il numero intero di elementi che hanno superato il vincolo. |
| `closed` | boolean | Indica se al momento un canale fornito non lascia passare nulla ed è quindi privo di portata. |
| `tubes` | array | Recipienti di uno stesso portaprovette, ciascuno riempito fino al valore fornito in rapporto al proprio obiettivo. |
| `concluded` | boolean | Indica se una sperimentazione o un programma forniti sono terminati o sono ancora in corso. |
| `concludedLabel` | string | Nome dello stato concluso nella terminologia della richiesta, fornito se almeno un elemento è concluso. |
| `controls` | array | Misure di protezione con nome che sostengono un unico soggetto, ciascuna con l'indicazione se è intatta o recisa. |

## Opzioni

| Nome | Tipo | Significato |
| --- | --- | --- |
| `accent` | color | Unico colore di risalto, assegnato dal tema. |
| `accents` | colors | Un colore di risalto per lato o serie, assegnato dal tema. |
| `alignment` | choice | Allineamento del testo condiviso. |
| `avatarShape` | choice | Forma condivisa dell'avatar. |
| `borderWeight` | choice | Spessore condiviso del bordo delle schede. |
| `cardFill` | choice | Riempimento condiviso delle schede. |
| `cardShape` | choice | Raggio di arrotondamento condiviso degli angoli delle schede. |
| `colors` | choice | Scelta condivisa tra un unico colore di risalto e un colore per elemento. |
| `columns` | number | Numero condiviso di colonne della griglia. |
| `finish` | choice | Materiale condiviso. |
| `iconPaint` | choice | Riempimento condiviso delle icone. |
| `iconShape` | choice | Forma condivisa del contrassegno dell'icona. |
| `iconShell` | boolean | Supporto bianco condiviso attorno al contrassegno dell'icona. |
| `iconSize` | choice | Dimensione condivisa del contrassegno dell'icona. |
| `lineStyle` | choice | Tratteggio condiviso dei connettori. |
| `lineWeight` | choice | Spessore condiviso delle linee. |
| `markerKind` | choice | Marcatore condiviso delle tappe fondamentali. |
| `markerSize` | choice | Dimensione condivisa dei marcatori delle tappe fondamentali. |
| `palette` | colors | Tavolozza condivisa dello stile. |
| `shadow` | choice | Ombra condivisa delle schede. |
| `spacing` | choice | Spaziatura condivisa. |
| `totals` | boolean | Indica se vengono mostrati i totali calcolati. |
| `typography` | choice | Scala tipografica condivisa. |
