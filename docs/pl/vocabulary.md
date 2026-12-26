# Nazwy pól i opcji

[Główny przewodnik](../pl.md) · [Jak wnieść swój wkład](./contributing.md) · [Angielski wykaz nazw](../vocabulary.md)

Ten wykaz zawiera nazwy pól treści i opcji w stabilnych szablonach diagramów. Model odczytuje te nazwy w każdym schemacie odpowiedzi. Programiści i osoby sprawdzające kod spotykają je w setkach szablonów. Dla tego samego pojęcia wszędzie używaj tej samej nazwy.

Poniższe tabele są tłumaczeniem [angielskiego wykazu nazw](../vocabulary.md), z którego korzysta `designVocabularyIssues`. Uruchom `npm run check -- <id>`, aby wywołać `node bin/svgdiagram.js check`. Narzędzie odrzuca nazwy spoza wykazu, nazwy użyte z niedozwolonym typem oraz zmiany opcji wspólnych wykraczające poza etykietę i wartość domyślną. Sposób tworzenia szablonów opisuje [przewodnik dla współtwórców](./contributing.md).

## Zasady nazewnictwa

- Każdej nazwie przypisz jedno znaczenie. Kilka typów podawaj tylko wtedy, gdy to samo pojęcie można przedstawić w różnych formach. Na przykład `value` jest liczbą, gdy przedstawiasz wartość w skali, a tekstem, gdy wyświetlasz ją w oryginalnym zapisie.
- Zanim dodasz nazwę, sprawdź, czy wykaz zawiera już nazwę dla danego pojęcia. Jeśli potrzebujesz nowej, dodaj ją wraz z typem i znaczeniem w tej samej zmianie co szablon.
- Wybierz pole nagłówka lub etykiety zgodnie z jego funkcją.
  - `title` to tytuł karty, bloku lub całego diagramu.
  - `name` to nazwa samodzielnego obiektu, na przykład osoby, planu, opcji, zbioru, toru lub grupy.
  - `label` to krótki podpis elementu graficznego innego niż karta, na przykład węzła, krawędzi, słupka, wycinka, zdarzenia, statystyki lub osi.
- Tekst uzupełniający pod dowolnym z tych pól umieść w `description`, niezależnie od długości. Długość określają limit pola i wskazówki dotyczące treści. Krótkie objaśnienia w formie listy pod elementem umieść w `points`.
- Dobierz nazwę do roli pola w strukturze. Na przykład gałęzie mogą oznaczać grupy odbiorców, a znacznik może wskazywać kanał. Użyj wtedy `branches` i `tag` zamiast `audiences` i `channel`. Nazwy związane z tematem stosuj tylko w szablonach o stałej tematyce, takich jak bloki określonej metody lub zestawienie sformułowań zalecanych i niewskazanych.
- Nazwę kolekcji utwórz z nazwy jej elementów w liczbie mnogiej (`steps`, `nodes`, `stages`). Każdej roli w parze nadaj osobną nazwę (`pros` i `cons`, `dos` i `donts`). Dla nagłówka roli lub kolumny użyj `<role>Label`, na przykład `prosLabel` lub `statusLabel`.
- Granice zakresu oznacz za pomocą `start` i `end`. Dla końców krawędzi użyj `from` i `to`, podając `id` odpowiednich węzłów.
- Dla wariantu ze stałego zbioru użyj `kind`, a dla koloru niosącego znaczenie `tone`. Tekst stanu umieść w `status`, a jego kolor w `tone`.
- Skopiuj bez zmian wspólne opcje stylu z `DESIGN_STYLE_OPTIONS`, `LINE_STYLE_OPTIONS`, `TIMELINE_STYLE_OPTIONS`, `GRID_STYLE_OPTIONS` i `PERSON_STYLE_OPTIONS` za pomocą operatora spread. Szablon może zmienić etykietę, aby wyjaśnić działanie opcji, na przykład `Sub-item markers`. Jeśli wymaga tego układ, może też zmienić wartość domyślną, na przykład zastosować linię przerywaną na krętej ścieżce planu działania. Tabela opcji zawiera również opcje spoza tych wspólnych grup.

## Pola treści

| Nazwa | Typ | Znaczenie |
| --- | --- | --- |
| `ab` | string | Etykieta części wspólnej pierwszego i drugiego zbioru. |
| `aboveLabel` | string | Znaczenie znacznika powyżej podanej linii odniesienia, wyświetlane w legendzie, np. Przynosi straty. |
| `absoluteColumn` | boolean | Zachowaj podaną współrzędną kolumny podczas kopiowania formuły. |
| `absoluteRow` | boolean | Zachowaj podaną współrzędną wiersza podczas kopiowania formuły. |
| `acceptanceNumber` | integer | Największa liczba zaobserwowanych wad dopuszczalna według podanej reguły wyrywkowej kontroli odbiorczej. |
| `ac` | string | Etykieta części wspólnej pierwszego i trzeciego zbioru. |
| `accessSide` | string | Podany bok obrysu w rzucie na podłogę, określony względem ścian, od którego rozciąga się strefa obsługi. |
| `accurateWithin` | number | Podana maksymalna odległość średniego punktu trafienia grupy od środka, przy której trafienie nadal uznaje się za celne, wyrażona we wspólnej jednostce. |
| `acquisitionCost` | number | Nakłady na pozyskanie kohorty obliczone na tej samej podstawie co późniejsza marża pokrycia. |
| `active` | array | Podane wielkości elementów grupy będących obecnie w realizacji, w kolejności rozpoczęcia prac, po jednym znaczniku na element. |
| `activeCount` | integer | Podana całkowita liczba jednostek grupy w użyciu, nie większa niż wartość `capacity` tej grupy. |
| `actualCost` | number | Łączne wydatki poniesione do dnia sprawozdawczego włącznie. |
| `actualCount` | integer | Faktycznie osiągnięta ilość wyrażona liczbą całkowitą i zmierzona na tej samej podstawie co ilość planowana. |
| `added` | integer | Podana w pełnych jednostkach ilość pracy dodanej do zakresu w jednym okresie, zestawiona z ilością pracy ukończonej w tym okresie. |
| `adoptionPercent` | number | Podany odsetek docelowych użytkowników lub kont korzystających z funkcji, gdzie 1 oznacza 1%. Brak wartości oznacza, że dane nie są jeszcze dostępne. |
| `actualMass` | number | Podana zmierzona masa przesyłki lub paczki. |
| `ad` | string | Etykieta części wspólnej pierwszego i czwartego zbioru. |
| `accounts` | array | Podane konta księgowe z identyfikatorami, używane w kompletnym, skończonym zbiorze zapisów księgowych. |
| `accountId` | string | Dokładne odwołanie do podanego konta księgowego, na którym dokonywany jest zapis. |
| `action` | string | Czynność wykonywana przez osobę na danym etapie ścieżki. |
| `actors` | array | Osoby lub aplikacje klienckie korzystające z systemu na diagramie kontekstu. |
| `adapterVersion` | string | Dokładne odwołanie do podanej wersji adaptera w kombinacji jednocześnie zgodnych wersji. |
| `adapterVersions` | array | Podane pełne etykiety na osi wersji adaptera. |
| `addressableCount` | integer | Podana liczba rekordów należących do podzbioru uznanego za adresowalny zgodnie ze wskazaną klasyfikacją. |
| `ageIndex` | integer | Wiek rozwojowy w obrębie kohorty początkowej, liczony od 1. |
| `ageMonths` | integer | Podana liczba pełnych miesięcy od powstania elementu lub od chwili, gdy stał się zaległy. |
| `ages` | array | Podane liczby pełnych dni realizacji poszczególnych elementów będących obecnie w toku, po jednym znaczniku na element, w kolejności z żądania. |
| `agents` | array | Podane strony z identyfikatorami i zadeklarowanym modelem preferencji dotyczących zasobów. |
| `ageRange` | object | Podany przedział dokładnego wieku wybrany na zadeklarowanej wspólnej osi wieku. |
| `after` | object or string or number | Część porównania przedstawiająca stan po zmianie lub wartość po zmianie w jednym wierszu. Przy odwzorowaniu w skali musi to być liczba. |
| `afterLabel` | string | Nazwa części wykresu „przed i po” przedstawiającej stan po zmianie, wyświetlana w legendzie. |
| `aisle` | integer | Numer alejki magazynowej, liczony od 1. |
| `aisleClearance` | integer | Podana odległość od frontu zamkniętej szuflady do płaszczyzny ograniczającej wolną przestrzeń, mierzona w kierunku wysuwania. |
| `aisles` | integer | Liczba równoległych alejek magazynowych. |
| `aisleSpacing` | number | Odległość w metrach między osiami sąsiednich alejek. |
| `alignedLabel` | string | Znaczenie znacznika zgodności, wyświetlane w legendzie, np. Zgodne w języku żądania. |
| `aliveThrough` | integer | Ostatni podany rok, w którym dana osoba na pewno żyła, jeśli nie podano roku śmierci. |
| `allocations` | array | Podane udziały w pełnym pakiecie zasobów, opatrzone identyfikatorami i przydzielone stronom lub pogrupowanym inicjatywom. |
| `alternatePath` | array | Dokładne punkty pośrednie w kolejności przebiegu trasy alternatywnej między wspólnymi punktami końcowymi tras. |
| `alternatives` | array | Wzajemnie wykluczające się uporządkowane sekwencje dokładnych odwołań do symboli w podanej klauzuli gramatyki. |
| `angleUnit` | string | Podana jednostka wielkości kątowej. |
| `annualDemand` | number | Przewidywana liczba jednostek zapasu zużywanych w ciągu roku. |
| `answer` | string | Odpowiedź na krawędzi prowadzącej do węzła drzewa decyzyjnego. |
| `answerSeconds` | number | Docelowy maksymalny czas oczekiwania na odpowiedź na zgłoszenie, w sekundach. |
| `appliedLoads` | array | Podane obciążenia wraz z dokładnymi położeniami lub obszarami przyłożenia w zadeklarowanym modelu statycznym. |
| `area` | number | Podana powierzchnia kondygnacji lub lokalu, wyrażona we wspólnej jednostce przestrzennej. |
| `arrival` | integer or number | Podana chwila nadejścia rekordu we wspólnym układzie współrzędnych czasowych. |
| `arrivalRate` | integer or number | Podane tempo napływu pracy na zadeklarowaną jednostkę czasu w modelu kolejkowym. |
| `arrivals` | array | Podane godziny nadejścia rekordów z jednego toru, według wspólnego zegara w obrębie tego samego dnia. |
| `aspect` | string | Aspekt porównywany w wierszu zestawienia „przed i po”. |
| `artboard` | object | Podane granice zadeklarowanego płaskiego obszaru grafiki. |
| `assemblies` | array | Podane podzespoły z identyfikatorami i liczby ich egzemplarzy wymagane w jednym gotowym zespole. |
| `assemblyId` | string | Dokładne odwołanie do podanego zespołu lub podzespołu. |
| `assessments` | array | Unikalne oceny spełnienia wymagań lub gotowości dla par rola–kandydat. |
| `asset` | object | Podana grafika źródłowa z identyfikatorem i jej wymiary geometryczne. |
| `assets` | array | Aktywa finansowe dostępne dla portfela we wspólnym horyzoncie czasowym. |
| `assignedSeats` | integer | Stanowiska pracy przydzielone zespołowi w obrębie grupy biurek. |
| `asOf` | string | Podana godzina w formacie 24-godzinnym HH:MM, o której zarejestrowano stan. |
| `attributes` | array | Atrybuty, pod względem których porównywane są opcje. |
| `atoms` | array | Podane atomy z identyfikatorami w zadeklarowanym skończonym modelu Lewisa. |
| `atRiskLabel` | string | Opis w legendzie części uznanych za zagrożone, ponieważ opierają się na delikatnej części, np. Spadną razem z nią. |
| `atRiskTimes` | array | Podane chwile w ściśle rosnącej kolejności, począwszy od 0, dla których na wykresie przeżycia zaznacza się podziałki osi czasu i zestawia w tabeli obliczone liczby osób narażonych na ryzyko. |
| `audience` | string | Odbiorcy planu lub usługi przedstawionej na mapie. |
| `averageAssets` | number | Średnia wartość aktywów ogółem w okresie sprawozdawczym. |
| `averageEquity` | number | Średnia wartość kapitału własnego w okresie sprawozdawczym, obliczona dla tych samych udziałów właścicielskich co zysk netto. |
| `axis` | object | Jedyna nazwana oś spektrum wraz z etykietą oraz dolnym i górnym krańcem. |
| `averageLabel` | string | Nagłówek wiersza lub znacznika przedstawiającego obliczoną średnią. |
| `backLabel` | string | Nazwa tylnego rzędu w układzie dwurzędowym, zawierającego elementy celowo odłożone na później, np. Na później. |
| `backstage` | string | Działanie związane z realizacją usługi na danym etapie ścieżki, niewidoczne dla klienta. |
| `ballots` | array | Odrębne zapisy kart do głosowania z uporządkowanymi preferencjami oraz podane liczby takich kart. |
| `bands` | array | Przedziały wielkości rozliczanej według zużycia. |
| `bandwidth` | number or integer | Podana połowa szerokości nośnika funkcji wygładzającej w zadeklarowanym modelu gęstości, wyrażona w jednostce osi obserwacji. |
| `bankTransactions` | array | Podane pozycje wyciągu bankowego wraz z jednoznacznie określonymi grupami uzgodnieniowymi, jeśli je podano. |
| `bars` | array | Słupki wykresu słupkowego lub kolumnowego. |
| `base` | number | Podany wynik scenariusza bazowego, względem którego mierzy się wahania w analizie wrażliwości. |
| `baseCharge` | integer | Stała opłata pieniężna należna przed zastosowaniem stawek dla kolejnych progów zużycia. |
| `baseLabel` | string | Nagłówek określający scenariusz bazowy analizy wrażliwości, np. Scenariusz bazowy. |
| `baselineCount` | integer | Liczba pomiarów początkowych użytych do oszacowania granic odniesienia procesu. |
| `basket` | string | Dokładny identyfikator koszyka dla zarejestrowanego zakupu. |
| `baskets` | array | Nazwane koszyki lub paragony obejmujące produkty kupione razem. |
| `bay` | integer | Pozycja pobrania numerowana od 1, począwszy od przedniej alejki poprzecznej. |
| `bays` | integer | Liczba powtarzających się stanowisk pracy lub miejsc składowania wzdłuż rzędu lub alejki. |
| `baySpacing` | number | Odległość w metrach między kolejnymi pozycjami pobrania. |
| `benefit` | integer | Korzyść przypisana wybranemu projektowi, wyrażona w pełnych jednostkach i podlegająca sumowaniu. |
| `benefitUnit` | string | Wspólna jednostka sumowanych korzyści z projektów. |
| `better` | string | Podany korzystny kierunek zmiany wskaźnika, czyli wzrost lub spadek. |
| `ball` | object | Podany punkt odniesienia piłki od strony bramki w zadeklarowanym obrazie rozmieszczenia na boisku w danej chwili. |
| `basis` | string | Określa, czy wartości na wykresie są wielkościami bezwzględnymi, czy udziałami procentowymi w jednej całości. |
| `bearing` | integer | Podany w stopniach kąt określający, skąd wieje wiatr, mierzony zgodnie z ruchem wskazówek zegara na zadeklarowanej płaszczyźnie północ–wschód. W przypadku ciszy podaje się jawnie null. |
| `bids` | array | Zlecenia z identyfikatorami, cenami i ilościami w arkuszu zleceń do alokacji. |
| `billedQuantity` | integer | Podana liczba pełnych jednostek, za które naliczono opłatę w dopasowanej pozycji faktury. |
| `billedUnitPrice` | number | Podana cena naliczona za jednostkę w dopasowanej pozycji faktury. |
| `bleed` | number | Podana szerokość spadu grafiki z każdej strony poza linią cięcia do formatu końcowego. |
| `bonds` | array | Podane wiązania z identyfikatorami między ściśle określonymi atomami w zadeklarowanym skończonym modelu. |
| `boats` | array | Elementy przedstawione jako zacumowane łodzie unoszące się na podanym poziomie odniesienia, każdy zestawiony z tym poziomem według własnej podanej wartości. |
| `both` | integer | Liczebność populacji należącej do obu i tylko obu zadeklarowanych zbiorów w obrazie stanu dwóch zbiorów w danej chwili. |
| `backgroundTint` | integer or number | Podany udział jednego zadeklarowanego barwnika drukarskiego w tle. |
| `bc` | string | Etykieta części wspólnej drugiego i trzeciego zbioru. |
| `before` | object or string or number | Część porównania przedstawiająca stan przed zmianą lub wartość przed zmianą w jednym wierszu. Przy odwzorowaniu w skali musi to być liczba. |
| `beforeLabel` | string | Nazwa części wykresu „przed i po” przedstawiającej stan przed zmianą, wyświetlana w legendzie. |
| `belowLabel` | string | Znaczenie znacznika na podanej linii odniesienia lub poniżej niej, wyświetlane w legendzie, np. Opłacalne przy tej cenie. |
| `bestFor` | string | Okoliczności, w których dana opcja jest właściwym wyborem. |
| `billingMode` | string | Sposób rozliczania przedziałów zużycia. |
| `birthAssignment` | string | Podana wprost informacja o płci przypisanej przy urodzeniu, w tym również o tym, że nie przypisano żadnej płci. |
| `birthYear` | integer | Podany rok urodzenia osoby według kalendarza gregoriańskiego. |
| `bins` | array | Podane przedziały liczbowe i liczby obserwacji w tych przedziałach. |
| `binWidth` | integer | Szerokość każdego przedziału w rozkładzie pogrupowanym w przedziały o równej szerokości. |
| `booked` | number | Wartość sfinalizowanych rezerwacji w walucie i za okres przyjęte w sprawozdaniu. |
| `bottomHeight` | integer | Podana wysokość dolnej krawędzi pionowego wyświetlacza. |
| `breakdown` | array | Podane składniki jednej wyodrębnionej części całości, których suma jest dokładnie równa wartości tej części. |
| `breakdownOf` | string | Dokładna etykieta części całości podzielonej na składniki. |
| `breakers` | array | Obwody rozdzielnicy w kolejności numerów, każdy z podanym obciążeniem względem własnej obciążalności i informacją o tym, czy zadziałał wyłącznik. |
| `bits` | string | Dokładna kombinacja bitów wejściowych w zadeklarowanej kolejności zmiennych logicznych. |
| `block` | string | Określa, który stały blok kanwy wypełnia wpis. |
| `blockers` | array | Przeszkody tworzące wspólnie jedną barierę, każda przedstawiona jako jedna warstwa muru, począwszy od podstawy. |
| `blockersLabel` | string | Nazwa bariery tworzonej przez przeszkody, wyświetlana jako nagłówek nad nimi. |
| `blocks` | array | Bloki kanwy z etykietami, z których każdy zawiera punkty, lub stałe elementy modelu o podanej nazwie. |
| `boardSize` | integer | Podana liczba punktów przecięcia na każdej osi kompletnej, skończonej planszy. |
| `borderWidth` | integer or number | Podana grubość obramowania grafiki źródłowej w zadeklarowanej dla niej jednostce współrzędnych. |
| `bottomLeft` | string | Etykieta lewej dolnej ćwiartki. |
| `bottomRight` | string | Etykieta prawej dolnej ćwiartki. |
| `bottom` | integer or number | Podane odsunięcie do wewnątrz od dolnej granicy źródła w zadeklarowanej jednostce współrzędnych. |
| `boundary` | object | Grupa zewnętrzna, wewnątrz której znajdują się wszystkie pozostałe grupy. |
| `boxes` | array | Podane obrysy rozmieszczonych nieprzezroczystych prostokątów wraz z dokładną hierarchią kontekstów nadrzędnych i poziomami w źródłowym stosie warstw. |
| `branches` | array | Gałęzie odchodzące od głównego tematu. |
| `branchLabel` | string | Nagłówek nad nazwami gałęzi. |
| `budget` | integer or number | Podany limit wydatków na pakiet, ofertę spełniającą kryteria lub rejestr zobowiązań, wyrażony w zadeklarowanej jednostce kwoty. |
| `buffers` | array | Podane bufory bezpieczeństwa, każdy z marginesem zapasu i obciążającą go ekspozycją, wyrażonymi we wspólnej jednostce. |
| `buffer` | integer | Rezerwa na nieprzewidziane wydatki zadeklarowana dla planu lub wdrożenia, wyrażona w pełnych jednostkach. |
| `bufferUsed` | integer | Liczba pełnych jednostek rezerwy wykorzystanych do danego punktu kontrolnego. |
| `buckets` | array | Poziomy z limitami, zapełniane z jednej podanej puli ściśle według priorytetu. Każdy poziom przyjmuje tyle, ile mieści, zanim nadwyżka przejdzie na kolejny. |
| `cabinetDepth` | integer | Podana odległość od tylnej ścianki szafki do zamkniętego frontu, mierzona wzdłuż osi ruchu szuflady. |
| `calendars` | array | Harmonogramy z identyfikatorami i dokładnym wykazem standardowo uwzględnianych dni tygodnia. |
| `callouts` | array | Etykiety wskazujące części przedstawionego obiektu. |
| `candidateLabel` | string | Nagłówek kolumny kandydatów. |
| `candidates` | array | Warianty do wyboru w procesie decyzyjnym opartym na punktacji lub rankingu. |
| `candidateStarts` | array | Dwie podane pozycje początkowe z etykietami dla zadania, które można przesuwać w porównaniu. |
| `capitalCall` | number | Kapitał wpłacony przez inwestorów do funduszu we wskazanym okresie. |
| `cards` | array | Karty w układzie kart. |
| `capacity` | integer or number | Jawnie podana dostępna ilość zasobu określona na tej samej podstawie co wszystkie zobowiązania. |
| `capacityLabel` | string | Nagłówek określający jawnie podaną dostępną ilość zasobu. |
| `cars` | array | Podane kabiny wind lub grupy wind wraz z nazwami i dokładnym wykazem obsługiwanych kondygnacji. |
| `cartonLength` | number | Podana długość podstawy kartonu mierzona wzdłuż palety. |
| `cartonWidth` | number | Podana szerokość podstawy kartonu mierzona w poprzek palety. |
| `cashFlows` | array | Wpływy lub płatności pieniężne przypisane do projektów inwestycyjnych wraz z datami. |
| `cashReceived` | number | Środki pieniężne faktycznie otrzymane w danym okresie z tytułu zadeklarowanej umowy lub według pełnego rejestru rozliczeń. |
| `caught` | integer | Podana całkowita liczba zliczonych jednostek zatrzymanych przez zabezpieczenie, mechanizm kontroli lub obowiązujące zasady, zestawiona z liczbą jednostek, które przedostały się przez luki. |
| `ceiling` | number | Graniczna wartość modelowanej reakcji kanału osiągającego nasycenie. |
| `censored` | integer | Osoby, których obserwacja kończy się we wskazanym wieku bez zaobserwowania zdarzenia. |
| `centerSeats` | integer | Liczba miejsc w środkowym bloku rzędu. |
| `challenges` | array | Podane zastrzeżenia powiązane z konkretnymi uzasadniającymi je argumentami, wraz z odpowiedziami. |
| `changeLabel` | string | Nagłówek nad obliczoną zmianą względem poprzedniego okresu, np. względem lipca. |
| `channels` | array | Kanały mediowe wraz z nazwami, wydatkami i parametrami modelowanej reakcji. |
| `cheap` | number | Odsetek respondentów uznających daną cenę za niską, w tym za zbyt niską. |
| `checkpoints` | array | Zarejestrowane punkty kontrolne, takie jak kopie do odtworzenia danych, obserwacje stanu z datami lub przedziały prognozy z datami. |
| `choice` | string | Wariant decyzji, do którego przypisano wynik. |
| `choices` | array | Podane warianty kategorialne należące do konkretnych wymiarów wskazanych z nazwy. |
| `claim` | string | Podana główna teza analizowana na diagramie argumentacji. |
| `claims` | array | Podane niezależne przypadki szkód oceniane według wspólnej reguły stosowanej do każdego zdarzenia z osobna. |
| `classes` | array | Klasy biletów wraz z nazwami i wartościami nominalnymi. |
| `clientVersion` | string | Dokładne odwołanie do podanej wersji klienta w kombinacji wersji zgodnych ze sobą jednocześnie. |
| `clientVersions` | array | Podane pełne etykiety na osi wersji klienta. |
| `cliffMonths` | integer | Liczba miesięcy pracy przed pierwszym nabyciem uprawnień. |
| `closePrice` | number | Podana cena zamknięcia jednej obserwowanej sesji. |
| `closures` | array | Podane daty, w których w drodze wyjątku zawiesza się pracę przewidzianą w standardowym harmonogramie. |
| `cohort` | string | Dokładnie wskazana kohorta, której dotyczy obserwacja. |
| `color` | string | Kolor fizycznego materiału lub składnika widocznego na przekroju, zapisany jako sześciocyfrowy literał szesnastkowy. |
| `combinations` | array | Nazwane zestawy zawierające dokładnie jeden z podanych wariantów dla każdego wymiaru kategorialnego. |
| `completed` | integer | Podana liczba pełnych jednostek pracy ukończonych w jednym okresie, odliczana od pracy pozostałej do wykonania. |
| `commissionPercent` | number | Krańcowa prowizja od sprzedaży wyrażona jako procent wartości zamówień zaliczonych do danego progu. |
| `commitments` | array | Podane planowane zapotrzebowanie na zasoby, które może nie wyczerpać dostępnej puli lub ją przekroczyć. |
| `compartments` | array | Równe przegrody jednego pojemnika o stałej wielkości, w podanej kolejności, każda z podaną ilością przedstawioną w postaci pojedynczych zliczanych jednostek. |
| `capInsets` | object | Podane we współrzędnych źródłowych odsunięcia od krawędzi wyznaczające nierozciągliwe obszary narożne i po jednym środkowym pasie rozciągania na każdej osi. |
| `categories` | array | Uporządkowane etykiety wzdłuż osi kategorii wykresu lub pogrupowane gałęzie przyczyn. |
| `category` | string | Kategoria w nadtytule karty lub dokładne odwołanie do kategorii zliczanej przyczyny. |
| `cells` | array | Komórki siatki, każda umieszczona według wartości `row` i `column`. |
| `children` | array | Podane przypisania elementów podrzędnych w pierwotnej kolejności. |
| `chromosomes` | array | Podane rekordy chromosomów homologicznych z centromerami, każdy z identyfikatorem, w pełnym przykładowym zestawie chromosomów. |
| `clauses` | array | Podane uporządkowane klauzule gramatyki tokenów, każda z zachowanymi alternatywnymi sekwencjami i granicami liczby wystąpień. |
| `classLabels` | object | Opcjonalne pełne tłumaczenia stałych klas na wykresie klasyfikacyjnym. |
| `cliffLabel` | string | Nagłówek określający granicę, po której przekroczeniu stan uporządkowany może gwałtownie przejść w nieuporządkowany, np. Próg samozadowolenia. |
| `causes` | array | Przyczyny w analizie przyczynowo-skutkowej, pogrupowane według kategorii lub wskazujące dokładne ścieżki prowadzące do utraty kontroli. |
| `center` | string | Etykieta wyświetlana pośrodku pierścienia, części wspólnej lub panelu proponowanej zmiany. |
| `cd` | string | Etykieta części wspólnej trzeciego i czwartego zbioru. |
| `centerLabel` | string | Nagłówek określający, co oznacza `center`, np. wspólny cel. |
| `championLabel` | string | Nagłówek określający tytuł zwycięzcy całej drabinki pucharowej, np. Mistrz. |
| `change` | string | Podana zmiana wartości wskaźnika, wyświetlana w oryginalnym zapisie. |
| `changeovers` | array | Podane czasy przezbrojenia między konkretnymi stanami pracy z uwzględnieniem kierunku przejścia. |
| `changes` | array | Wiersze przedstawiające stan przed zmianą i po niej. |
| `attacks` | array | Podane w kolejności ataki dźwięków wraz z czasami trwania wyrażonymi w zadeklarowanej jednostce pulsu muzycznego. |
| `barres` | array | Podane zakresy konkretnych strun instrumentu dociskanych jednym palcem na tym samym progu. |
| `baseId` | string | Dokładnie wskazana ściana źródłowa stanowiąca punkt odniesienia dla zadeklarowanej orientacji składania wielościanu. |
| `characteristics` | array | Podane cechy techniczne, których zależności i korelacje parami przedstawiono na diagramie. |
| `characteristicId` | string | Dokładne odwołanie do podanej cechy technicznej. |
| `characteristicIds` | array | Dokładne odwołania do podanych cech technicznych tworzących nieuporządkowaną parę na potrzeby korelacji. |
| `check` | object | Decyzja, do której wraca proces ponawiania próby. |
| `checked` | boolean | Czy zadanie zostało wykonane. |
| `chasm` | string | Uwaga o przepaści między wczesnymi użytkownikami a wczesną większością na krzywej adopcji. |
| `chip` | string | Krótki tekst plakietki przy kroku. |
| `chipKind` | string | Rodzaj zawartości plakietki przy kroku. |
| `code` | string | Krótki kod oznaczenia, złożony z jednej litery lub cyfry, wskazujący pozycję w `codes`. |
| `codes` | array | Legenda zakodowanej siatki zawierająca każdy kod wraz z jego znaczeniem. |
| `cohorts` | array | Grupy, które rozpoczęły udział w tym samym czasie, każda z początkową liczebnością i członkami, którzy pozostają w niej w każdym kolejnym okresie. |
| `colorants` | array | Podany pełny zestaw składowych farb drukarskich z identyfikatorami zgodnie z zadeklarowanym modelem separacji barw. |
| `column` | integer or string | Kolumna komórki określona zgodnie z kontraktem przez indeks liczony od zera lub dokładny podany identyfikator kolumny. |
| `committed` | number | Dodatkowa wartość potwierdzonych szans sprzedaży, z wyłączeniem już zarejestrowanych zamówień. |
| `comparisonLabel` | string | Dokładna nazwa wyświetlana podanej grupy lub serii porównawczej. |
| `comparisonValue` | number | Podana wartość dla obiektu porównawczego z tego samego momentu, określona na tej samej podstawie obserwacyjnej. |
| `componentUses` | array | Podane ilości komponentów przypadające na jeden egzemplarz każdego podzespołu wskazanego identyfikatorem. |
| `containers` | array | Kontenery z identyfikatorami, poziomem, stosem i miejscem docelowym rozładunku. |
| `contracts` | array | Umowy handlowe wraz z nazwami, terminami wypowiedzenia i datami odnowienia. |
| `contribution` | number | Podana marża pokrycia produktu po odliczeniu kosztów zmiennych, w tej samej jednostce pieniężnej co przychód. |
| `controlCount` | integer | Łączna liczba obserwowanych uczestników grupy kontrolnej w eksperymencie. |
| `controlSuccesses` | integer | Konwersje zaobserwowane w grupie kontrolnej. |
| `coreRadius` | number | Podany promień zewnętrznej powierzchni rdzenia pod wszystkimi warstwami nawiniętego materiału. |
| `correlation` | number | Współczynnik korelacji stóp zwrotu z dwóch zadeklarowanych aktywów. |
| `cost` | integer or number | Nakład inwestycyjny wymagany przez niepodzielny projekt lub porównywalna łączna kwota podanej oferty. |
| `costCells` | array | Podany pełny zestaw obserwacji kosztów dla jawnie wskazanych par scenariusz–wariant. |
| `courses` | array | Podane wystąpienia przyciętych rzędów oczek przędzy wraz z identyfikatorami, w zadeklarowanej kolejności. |
| `columnAxis` | string | Etykieta osi kolumn. |
| `columns` | array | Kolumny tabeli lub siatki. |
| `components` | array | Części jednego zespołu lub elementy wymienione w obrębie warstwy. |
| `coefficients` | array | Podane uporządkowane współczynniki liniowe odpowiadające dokładnie wskazanym z nazwy zmiennym X i Y. |
| `conclusion` | object | Wniosek wyciągnięty z podzbioru podanych węzłów wraz z etykietą i tworzącymi go węzłami w kolejności przebiegu pętli. |
| `constraints` | array | Podane nierówności liniowe z nazwami wyznaczające ciągły obszar rozwiązań dopuszczalnych. |
| `contours` | array | Podane zamknięte granice obiektów docelowych wraz z identyfikatorami, zgodne z jawnie zadeklarowanym modelem przestrzennym. |
| `cons` | array | Argumenty przeciw. |
| `consLabel` | string | Nagłówek nad argumentami przeciw. |
| `consumers` | array | Węzły odczytujące dane z węzła centralnego. |
| `contenderLabel` | string | Nagłówek określający, kto lub co konkuruje o stałą liczbę miejsc, np. Kandydaci lub SKU. |
| `contenders` | array | Dokładne podane nazwy uczestników rywalizacji o stałą liczbę miejsc określoną przez `capacity`, z uczestnikami, którym żądanie przydziela miejsca, wymienionymi jako pierwszymi. |
| `continuation` | array | Kroki po pomyślnym przejściu kontroli przy ponownej próbie. |
| `condition` | string | Podany fenotyp, którego zaobserwowany status u poszczególnych osób oznaczono według legendy. |
| `consultandId` | string | Dokładne odwołanie do podanej osoby zgłaszającej się po poradę. |
| `count` | integer | Liczba podanych obserwacji lub członków w przedziale, kohorcie, kombinacji kategorii lub pełnej trajektorii, jednostek w pełnym składzie obejmującym sto jednostek, jawnie podanych znaczników w miejscu sieci Petriego, wspólnych par elektronowych w zadeklarowanym wiązaniu we wzorze Lewisa lub kolejnych symboli pobieranych albo emitowanych przez zadeklarowaną operację. |
| `countLabel` | string | Nagłówek nad podanymi liczebnościami, np. Początkowa liczba członków przy wierszach kohort. |
| `counts` | array | Podane liczby obserwacji w kolejnych przedziałach rozkładu o równej szerokości. |
| `cutoff` | integer | Najpóźniejszy uwzględniany moment dla zadeklarowanego wyjazdu, liczony od początku pomiaru czasu i włącznie z tym momentem. |
| `days` | number | Liczba dni, które upłynęły w bieżącym stanie. |
| `deadline` | integer | Podany maksymalny czas od początku pomiaru do ukończenia wszystkich wymaganych zadań zgodnie z zadeklarowanym modelem. |
| `deals` | array | Zamknięte transakcje sprzedaży w kolejności chronologicznej, zaliczone do tego samego okresu rozliczania prowizji. |
| `defectPercentages` | array | Podane odsetki wadliwych jednostek w populacji w skali 0–100 dla ustalonej reguły pobierania próbek. |
| `deliverySite` | object | Podane współrzędne i etykieta ostatecznego miejsca docelowego przesyłki. |
| `demand` | integer | Prognozowana liczba jednostek przejściowego zapotrzebowania w okresie, dla którego określono dostępną pojemność. |
| `peakDemand` | number | Podane prognozowane obciążenie szczytowe, które musi obsłużyć zasób, w tej samej jednostce co jego `capacity`. |
| `demandLabel` | string | Nagłówek określający, co mierzą podane wartości szczytowego zapotrzebowania, np. Prognozowane zapotrzebowanie szczytowe. |
| `devices` | array | Zainstalowane urządzenia wraz z pozycjami w szafie sprzętowej i obciążeniem elektrycznym. |
| `dimensionUnit` | string | Podana wspólna jednostka długości dla zewnętrznych wymiarów opakowań. |
| `directDistance` | number | Podana odległość od jednego punktu nadania do miejsca odbioru na bezpośredniej trasie między nimi. |
| `dispatches` | array | Podane wyjazdy wraz z nazwami i terminami granicznymi określonymi według wspólnej skali czasu. |
| `displayDistance` | integer | Podane położenie poziome ekranu na wspólnej osi przekroju. |
| `displayPlane` | object | Podane położenia i granice pionowe ekranu na przekroju przedstawiającym linie widzenia. |
| `distance` | integer | Podane przesunięcie w bajtach wstecz od bieżącej pozycji wyjściowej w zadeklarowanym modelu dekodowania opartym na literałach i kopiowaniu. |
| `densityModel` | string | Podany wprost matematyczny model wygładzania, odrębny od wartości zaobserwowanych i rozkładu populacji wywnioskowanego z danych. |
| `correlations` | array | Podane korelacje jakościowe między ściśle określonymi parami cech technicznych. |
| `coverage` | string | Jednoznaczna deklaracja kompletności podanych obserwacji oraz, w stosownych przypadkach, warunku początkowego. |
| `crossings` | array | Podane lokalne operacje krzyżowania pasm górą lub dołem, w kolejności występowania w źródle. |
| `crossoverLabel` | string | Podpis pierwszego okresu, w którym obliczony przyrost dorównuje sumie wpłat, np. Przyrost przewyższa wpłaty. |
| `criteria` | array | Kryteria oceny kandydatów lub opcji. |
| `critical` | number | Podany poziom, przy którym gromadzony zasób staje się niestabilny, wyrażony w tej samej skali co jego ilość. |
| `currentLabel` | string | Nazwa podanych wartości bieżących lub wyników oceny, np. oznaczenie bieżącego poziomu w legendzie skali dojrzałości. |
| `currentLevel` | string | Dokładna nazwa podanego poziomu, na którym obecnie oceniono dany element. |
| `currentStage` | string | Dokładny tytuł podanego etapu, do którego dotarto na ścieżce. |
| `currentMarker` | object | Dokładny bieżący poziom i oznaczający go podpis. |
| `cta` | string | Tekst wezwania do działania w danym wariancie cenowym. |
| `cycles` | array | Kolejne cykle doskonalenia w porządku chronologicznym, każdy z okresem, osiągniętym poziomem i standardem, który pozwolił go utrzymać. |
| `customerNeeds` | array | Podane potrzeby klientów z jawnie określonymi wagami ich względnej ważności. |
| `cut` | object | Podany wielokąt wycięcia na wskroś w układzie współrzędnych arkusza po ostatecznym złożeniu. |
| `dataType` | string | Typ pola danych w oryginalnym zapisie (uuid, text, timestamp). |
| `date` | string | Termin zdarzenia w oryginalnym zapisie. |
| `dateLabel` | string | Nagłówek kolumny dat. |
| `delta` | number | Zmiana wartości wskaźnika. |
| `deltaUnit` | string | Jednostka zmiany wartości wskaźnika. |
| `department` | string | Dział, do którego należy dana osoba. |
| `deathYear` | integer | Podany rok śmierci osoby według kalendarza gregoriańskiego. |
| `delay` | string | Podana wielkość opóźnienia elementu w oryginalnym zapisie, np. 2 tyg. |
| `deceased` | boolean | Podana wprost informacja o tym, czy osoba zmarła. |
| `departure` | number | Podany moment wyjścia dla dopasowanego rekordu we wspólnym układzie współrzędnych czasowych. |
| `departments` | array | Działy podlegające osobie kierującej. |
| `denominators` | array | Podane łączne liczebności odpowiadające jeden do jednego indeksowanym licznikom lub kategoriom. |
| `denominator` | integer | Podana łączna liczba jednostek stanowiąca podstawę obliczenia dokładnego udziału. Jawna wartość null oznacza, że łączna liczba jest nieznana. |
| `description` | string | Tekst uzupełniający pod tytułem, nazwą lub etykietą. |
| `depth` | integer or number | Podany wymiar poziomy wzdłuż drugiej osi rzutu pomieszczenia lub elementu wyposażenia. |
| `destination` | object | Podane położenie docelowe wpisu, określone przez `x` i `y` na tych samych osiach co jego bieżące położenie. |
| `detailLabel` | string | Nagłówek nad elementami wspólnego tematu dostosowywanymi w poszczególnych gałęziach. |
| `detractorsLabel` | string | Przetłumaczona nazwa krytyków we wskaźniku Net Promoter Score, czyli osób przyznających od 0 do 6 punktów włącznie. |
| `dimensions` | array | Nazwane czynniki kategorialne z podanymi wariantami. |
| `direction` | string | Kierunek zmiany wartości wskaźnika (wzrost, spadek lub brak zmian) albo kierunek, w którym strumień odchodzi od głównego przepływu (w górę lub w dół). |
| `downLabel` | string | Nazwa podanej klasy strumieni odchodzących od głównego przepływu w dół. |
| `distanceFromStart` | number | Podana odległość przystanku od pierwszego przystanku wzdłuż danej linii, wyrażona w `distanceUnit`. Dla pierwszego przystanku wynosi 0. |
| `distanceUnit` | string | Podana wspólna jednostka odległości na trasie. |
| `distribution` | number | Kwota wypłacona w gotówce inwestorom funduszu w danym okresie. |
| `doLabel` | string | Nagłówek nad zalecanymi działaniami. |
| `dontLabel` | string | Nagłówek nad działaniami, których należy unikać. |
| `dropLabel` | string | Nagłówek określający obliczony i zaokrąglony udział tracony na każdym etapie względem poprzedniego, np. Strata względem poprzedniego etapu po zaokrągleniu. |
| `donts` | array | Działania, których należy unikać. |
| `dos` | array | Działania, które należy wykonać. |
| `doors` | array | Kolejno ponumerowane okienka odliczania, każde otwierane po wykonaniu przypisanego mu zadania. |
| `dropped` | array | Podane wielkości odrzuconych lub pominiętych elementów grupy, po jednym znaczniku na element. |
| `drawerDepth` | integer | Podana długość szuflady wzdłuż osi jej przesuwu. |
| `drawerHeight` | integer | Podana wysokość szuflady w pionie. |
| `drawers` | array | Szuflady szafki w kolejności od góry do dołu, po jednej na kategorię, każda z podaną całkowitą liczbą elementów. |
| `drawerTravel` | integer | Żądane przesunięcie szuflady mierzone od położenia pełnego wsunięcia. |
| `drawerWidth` | integer | Podana szerokość szuflady prostopadła do osi jej przesuwu. |
| `drivingForces` | array | Podane wprost czynniki jakościowe sprzyjające proponowanej zmianie. |
| `drivers` | array | Siły wprawiające koło zamachowe w ruch obrotowy. |
| `driverId` | string | Dokładny podany identyfikator elementu napędzającego w zadeklarowanej przekładni mechanicznej. |
| `driverLength` | integer | Podana długość górnego kołka blokującego w zadeklarowanej jednostce długości. |
| `duration` | integer or number | Podany czas trwania czynności wyrażony we wspólnej jednostce. |
| `durations` | array | Podane czasy trwania w tej samej kolejności co czynności, których dotyczą. |
| `demandRate` | integer or number | Podane tempo zużycia modelowanego zapasu na wskazaną jednostkę czasu. |
| `deposit` | number | Podana stała kwota dodawana na początku każdego okresu kapitalizacji do salda objętego kapitalizacją. |
| `depositLabel` | string | Nagłówek określający środki wpłacone na rachunek z kapitalizacją odsetek, np. Twoje wpłaty. |
| `depletionLabel` | string | Nagłówek określający obliczony moment wyczerpania dostępnych zasobów przy obecnym tempie ich zużycia, np. Wyczerpanie puli godzin. |
| `durationLabel` | string | Nagłówek określający, co przedstawiają zobrazowane czasy trwania, np. Średnia liczba dni na etapie. |
| `durationUnit` | string | Dokładna wspólna jednostka, w której podano czasy trwania. |
| `earliest` | integer | Podany najkrótszy czas od rozpoczęcia do zakończenia w oszacowaniu trzypunktowym. |
| `earliestDate` | string | Podana najwcześniejsza data dostawy w jawnie zapisanym przedziale prognozy. |
| `elapsed` | integer | Podany czas, który upłynął od początku ciągu kolejnych odcinków czasu, wyrażony w ich wspólnej jednostce. |
| `earnedValue` | number | Skumulowana wartość prac wykonanych do dnia sprawozdawczego według budżetu. |
| `edgeLabel` | string | Znaczenie narysowanego połączenia między węzłami, podane w legendzie, np. Zintegrowane lub Wspólne konta. |
| `edges` | array | Połączenia między węzłami. |
| `effect` | object | Problem lub wynik wyjaśniany w analizie przyczynowo-skutkowej. |
| `effectiveDate` | string | Podana data, od której zarejestrowane zdarzenie lub zmiana wywołuje skutki. |
| `effectLabel` | string | Krótka nazwa zaobserwowanego skutku na diagramie przyczynowo-skutkowym z liczebnościami. |
| `elements` | array | Elementy zbioru lub części wspólnej. |
| `end` | integer or number or string | Koniec zakresu określony jako data w oryginalnym zapisie, granica liczbowa lub całkowity indeks pozycji. |
| `exposure` | number | Podane obciążenie lub zapotrzebowanie odniesione do zapasu bezpieczeństwa lub limitów ryzyka, wyrażone w tej samej jednostce. |
| `exposureLabel` | string | Nagłówek określający, co mierzą wartości ekspozycji, np. Spadek EBITDA w scenariuszu niekorzystnym. |
| `risks` | array | Podane ryzyka, każde z limitami apetytu na ryzyko, tolerancji i zdolności do ponoszenia ryzyka oraz bieżącą ekspozycją, wyrażonymi jedną wspólną miarą. |
| `appetite` | number | Podana górna granica ryzyka świadomie akceptowanego przez organizację, wyrażona tą samą miarą co ekspozycja. |
| `tolerance` | number | Podana górna granica dopuszczalnego odchylenia powyżej poziomu apetytu na dane ryzyko, wyrażona tą samą miarą co ekspozycja. |
| `endLabel` | string | Nazwa miejsca zakończenia tras, odpowiednik `startLabel`. |
| `endMinute` | integer | Minuta liczona od północy czasu lokalnego, w której kończy się powtarzalny przedział czasu pracy. |
| `endPercent` | number | Wartość końcowa podanej granicy w punktach procentowych, gdzie 1 oznacza 1%. |
| `energyReference` | string | Podany wspólny poziom odniesienia dla współrzędnych energii. |
| `entries` | array | Wpisy na liście, osi czasu, w rankingu lub na nazwanej skali porządkowej. |
| `entrances` | array | Podane równoległe bramki, przez które przechodzą ludzie, każda z bieżącą kolejką, liczbą osób przepuszczonych w okresie zliczania i informacją o tym, czy jest zamknięta. |
| `entities` | array | Encje modelu danych, każda przedstawiona jako prostokąt z listą pól. |
| `endpoints` | array | Podane punkty początkowe i końcowe połączenia lub trasy w przestrzeni. |
| `entity` | string | `id` encji, do której należy pole. |
| `equipment` | array | Podane rzuty zidentyfikowanych urządzeń i wymagane strefy serwisowe na zadeklarowanej kondygnacji. |
| `eventCount` | integer | Liczba zdarzeń zaobserwowanych w danym wieku podczas obserwacji kontrolnej wśród osób nadal narażonych na ryzyko. |
| `eventDate` | string | Podana dokładna data kalendarzowa wejścia w życie wskazanej zmiany. |
| `eventLabel` | string | Krótka etykieta podanego zdarzenia lub zmiany, umieszczona na ich granicy. |
| `events` | array | Punkty lub przedziały o jawnie określonych granicach na osi czasu. |
| `evidence` | string | Podana obserwacja lub twierdzenie ze źródła wspierające argument, w tym twierdzenie o zaobserwowanym fakcie, dla którego modeluje się warunkowy iloraz wiarygodności. |
| `evidenceRecords` | array | Podane rekordy z dokładnie wskazanym pochodzeniem dowodów od jednego rekordu nadrzędnego. |
| `excessLabel` | string | Nagłówek określający obliczoną wielkość, o jaką planowane zobowiązania przekraczają dostępne możliwości. |
| `expectedReturn` | number | Oczekiwana stopa zwrotu z aktywa w procentach w zadeklarowanym horyzoncie czasowym. |
| `expensive` | number | Odsetek respondentów uznających daną cenę za wysoką, w tym za zbyt wysoką. |
| `experiments` | array | Podane propozycje testów przypisane do ściśle określonych proponowanych rozwiązań. |
| `expiryYear` | integer | Rok kalendarzowy, w którym wygasa umowa najmu. |
| `externals` | array | Systemy poza zakresem analizy, z których korzysta analizowany system lub które go wywołują. |
| `entrants` | array | Podani uczestnicy z identyfikatorami w zadeklarowanej kompletnej drabince turniejowej. |
| `electronPairs` | array | Podane wolne pary elektronowe z identyfikatorami, przypisane do ściśle określonych atomów. |
| `exclusion` | object | Podany zarezerwowany obszar niedostępny dla tekstu w wierszu w zadeklarowanym modelu przepływu tekstu. |
| `eyeDistance` | integer | Podane położenie poziome oka na wspólnej osi przekroju. |
| `eyeHeight` | integer | Podana wysokość oka na przekroju przedstawiającym linie widzenia. |
| `facings` | integer | Liczba widocznych opakowań ustawionych obok siebie w szeregu danego produktu. |
| `factor` | number | Podany mnożnik zmiany mierzonej wielkości na każdy pełny przedział. |
| `factors` | array | Zidentyfikowane czynniki wewnętrzne i zewnętrzne, do których odwołują się proponowane strategie. |
| `faces` | array | Podane panele ścian wielościanu z identyfikatorami, umieszczone w ściśle określonych komórkach na płaszczyźnie. |
| `failedSupplierId` | string | Dokładne odwołanie do dostawcy usuniętego z modelu przydziału. |
| `failure` | string | Opis tego, co poszło nie tak na jedynym etapie oznaczonym w procesie jako wadliwy. |
| `firstAcceptedCount` | integer | Liczba osób z pierwotnej kohorty, które pomyślnie przeszły pierwszą weryfikację. |
| `firstCompletion` | integer | Podany czas, który upłynął do pierwszego ukończenia powtarzalnej czynności. |
| `firstDue` | integer | Pierwszy podany termin wykonania liczony od początku przedziału czasu przeznaczonego na pracę cykliczną. |
| `firstOnly` | integer | Liczebność populacji należącej wyłącznie do pierwszego zbioru w obrazie pokrycia w danej chwili. |
| `floats` | array | Podane kwoty, które pozwalają podmiotowi utrzymać się na powierzchni mimo zobowiązań określonych w `commitments`, wyrażone na wspólnej podstawie. |
| `floor` | string | Dokładne oznaczenie kondygnacji, której dotyczy zadeklarowana umowa najmu. |
| `floors` | array | Kondygnacje nieruchomości w kolejności od najniższej do najwyższej wraz z ich powierzchniami do wynajęcia. |
| `focusLabel` | string | Dokładna etykieta wskazująca jedną podaną obserwację do wyróżnienia. |
| `foreignAmount` | integer | Podana kwota nominalna w walucie obcej do rozliczenia w ramach zadeklarowanego porównania. |
| `foreignUnit` | string | Dokładna nazwa jednej jednostki waluty obcej we wskazanym modelu rozliczeń. |
| `forwardRate` | number | Podana kwota w walucie krajowej na jednostkę waluty obcej dla zadeklarowanego rozliczenia po stałym kursie. |
| `fragments` | array | Podane przedziały nici potomnej z identyfikatorami w zadeklarowanych punktach schematu widełek replikacyjnych. |
| `fragile` | string | Dokładna nazwa jedynego podanego elementu, którego awarię przedstawia diagram. |
| `fragileLabel` | string | Opis w legendzie dotyczący podanego elementu podatnego na awarię, np. Pojedynczy punkt awarii. |
| `formalCharge` | integer | Podany ładunek atomu zgodnie z zadeklarowaną konwencją przypisywania elektronów w strukturze Lewisa. |
| `frame` | string | Podana konwencja układu odniesienia określająca zdarzenie, w którym obserwuje się położenia. |
| `frames` | array | Ramki wyjęte z korpusu ula w kolejności podanej w żądaniu, po jednej na zespół lub zasób, każda z podanym obciążeniem wyrażonym jako procent jej własnej pojemności. |
| `frictions` | array | Podane punkty trudności na ścieżce, w kolejności etapów, najwyżej jeden na etap, każdy z nazwą etapu, przyczyną i odsetkiem osób, które dotarły do tego etapu i na nim odpadły. |
| `finger` | integer | Podany numer palca grającej dłoni w punkcie styku z instrumentem. |
| `folds` | array | Podane zgięcia arkusza w określonej kolejności, zgodnie z zadeklarowaną konwencją składania. |
| `forecastDates` | array | Zarejestrowane przewidywane daty osiągnięcia kamieni milowych, odpowiadające datom raportowania dokładnie jeden do jednego i w tej samej kolejności. |
| `gates` | array | Punkty decyzyjne między kolejnymi etapami, każdy z nazwą decyzji i kryterium przejścia dalej. |
| `gears` | array | Podane koła zębate z identyfikatorami i rzeczywistą liczbą zębów każdego koła. |
| `grade` | string | Dokładna kategoria zaszeregowania dla zarejestrowanego wynagrodzenia osoby zajmującej dane stanowisko. |
| `grades` | array | Uporządkowane kategorie zaszeregowania wraz z przedziałami wynagrodzeń. |
| `grants` | array | Przydziały akcji z liczbą akcji i harmonogramem nabywania uprawnień dla każdego przydziału. |
| `groupRate` | number | Marża na pokrycie kosztów stałych netto na pokój przydzielony proponowanej grupie. |
| `handleSeconds` | number | Średni czas w sekundach, przez jaki kontakt skierowany do obsługi zajmuje jednego konsultanta. |
| `hedgedAmount` | integer | Podana liczba całych jednostek kwoty nominalnej w walucie obcej objętych kontraktem o stałym kursie. |
| `highPrice` | number | Podana najwyższa cena sesji we wspólnej jednostce ceny. |
| `holders` | array | Podani dotychczasowi posiadacze całych jednostek udziałowych jednej klasy. |
| `holdingPercent` | number | Roczny koszt utrzymania zapasów wyrażony jako procent wartości jednostki. |
| `holes` | array | Podane pozycje, każda przedstawiona jako jeden dołek golfowy, z planowaną liczbą jako normą par i rzeczywistą liczbą jako liczbą uderzeń. |
| `holeRadius` | number | Podany promień każdego okrągłego otworu w układzie otworów montażowych. |
| `horizonLength` | integer | Podany czas trwania okna modelu od chwili zerowej. |
| `horizontalRun` | integer | Podana długość rzutu poziomego jednego odcinka pochylni. |
| `hubDistance` | number | Podana odległość od miejsca nadania przesyłki do węzła przeładunkowego. |
| `hypothesis` | string | Podane twierdzenie zestawione z jego dokładnym zaprzeczeniem w binarnym modelu prawdopodobieństwa. |
| `hypotheses` | array | Podane równorzędne hipotezy do zbadania, bez uznawania ich za potwierdzone przyczyny. |
| `fail` | string | Etykieta ścieżki dla negatywnego wyniku sprawdzenia. |
| `feature` | string | Cecha opisana w danym wierszu tabeli. |
| `features` | array | Cechy produktu, planu lub układu kart. |
| `feeling` | string | Samopoczucie osoby na danym etapie ścieżki. |
| `feelingLabel` | string | Słowne określenie tego odczucia. |
| `fields` | array | Pola modelu danych ze wskazaniem encji, do której należą, lub uporządkowane pola ramki protokołu z podanymi długościami. |
| `flagged` | boolean | Określa, czy element jest oznaczony podanym w projekcie symbolem flagi, którego znaczenie wyjaśnia `flagLabel`. |
| `flagLabel` | string | Znaczenie symbolu flagi na oznaczonych elementach, wyświetlane w legendzie. |
| `footer` | array | Końcowy wiersz tabeli z jedną podaną wartością na kolumnę, np. z sumami. |
| `fixedCost` | integer | Podany nieujemny koszt stały w całych podjednostkach waluty dla zadeklarowanego modelu kosztów. |
| `focus` | string | Dokładna etykieta jedynego elementu wyróżnionego na wykresie, np. udziału pokazanego w środku każdego wykresu pierścieniowego lub elementu, którego wiersz wyróżniono w macierzy relacji. |
| `footnote` | string | Źródło lub uwaga pod elementem. |
| `foundCount` | integer | Podana całkowita liczba trafnych elementów znalezionych w przeszukanym zbiorze. |
| `foundLabel` | string | Określenie trafnych elementów znalezionych w przeszukanym zbiorze, np. Oznaczone przez reguły. |
| `foundation` | object | Podstawa pod filarami. |
| `from` | string | Dokładny identyfikator rekordu źródłowego relacji lub zadeklarowanej operacji. |
| `fullSupportEnd` | string | Data zakończenia pełnego wsparcia, z wyłączeniem tego dnia, od którego zaczyna się wsparcie utrzymaniowe. |
| `extendedSupportEnd` | string | Data zakończenia opcjonalnego płatnego wsparcia rozszerzonego, z wyłączeniem tego dnia. Wsparcie to następuje po `supportEnd` danej wersji. |
| `fromCardinality` | string | Liczba wystąpień encji `from` uczestniczących w relacji. |
| `frontLabel` | string | Nazwa przedniego rzędu w układzie dwurzędowym, zawierającego elementy, nad którymi obecnie trwają intensywne prace, np. Na pierwszym planie. |
| `frontstage` | string | Czynność związana z obsługą, widoczna dla klienta na danym etapie ścieżki. |
| `growthLabel` | string | Nagłówek określający przyrost salda ponad sumę wpłat dzięki kapitalizacji, np. Wzrost wartości inwestycji. |
| `group` | string | Grupa, do której należy element. |
| `goods` | array | Podane zasoby z identyfikatorami, pełnymi dostępnymi ilościami i jednostkami. |
| `goal` | string | Cel nadrzędny, któremu służy zestaw celów szczegółowych. |
| `goals` | array | Podane cele, na które odkłada się środki, każdy z dotychczas zgromadzoną kwotą i kwotą docelową w jednej wspólnej jednostce. |
| `gender` | string | Jawnie podana kategoria płci. |
| `gapLabel` | string | Nazwa odległości między stanem obecnym a docelowym, wyświetlana obok obejmującej ją klamry. |
| `gaps` | array | Podane luki w zakresie ochrony zapewnianej przez siatkę bezpieczeństwa, każda z określeniem pozostawionego bez ochrony zagrożenia i liczbą jednostek, które się przez nią przedostały. |
| `groups` | array | Grupy zawierające elementy. |
| `handoffs` | array | Przekazania między kolejnymi etapami, w kolejności, o jedno mniej niż etapów, każde z nazwą i podaną liczbą jednostek utraconych przy przekazaniu. |
| `headline` | object | Główny wskaźnik. |
| `hardLabel` | string | Nagłówek określający elementy twarde w modelu dzielącym elementy na twarde i miękkie. |
| `heat` | string | Intensywność komórki siatki. |
| `height` | integer or number | Podany wymiar pionowy figury przestrzennej w zadeklarowanej jednostce współrzędnych. |
| `heightLabel` | string | Nagłówek określający drugą wielkość, którą obok `value` przedstawia wysokość bryły danego elementu, np. Wzrost lub Ocena ryzyka. |
| `heightUnit` | string | Wspólna jednostka wartości `heightValue`. |
| `heightValue` | number | Druga wielkość danego elementu, przedstawiona w skali jako wysokość jego bryły mierzona od zera, obok `value` przedstawianej przez kąt lub pole powierzchni. |
| `hydrogens` | integer | Jawnie podana liczba przyłączonych atomów wodoru, przedstawiona zgodnie z zadeklarowanym skróconym zapisem chemicznym. |
| `forecastLabel` | string | Nagłówek nad częścią wykresu obejmującą prognozę stanowiącą kontynuację rzeczywistych danych historycznych. |
| `forecast` | object | Dwuczęściowe oznaczenie prognozy zawierające dokładny pierwszy okres jako `start` i jego wyświetlaną etykietę jako `label`. |
| `foreground` | object | Podany obszar zajmowany przez grafikę na najwyższej warstwie, wraz z identyfikatorem, zgodnie z zadeklarowaną konwencją nakładania warstw. |
| `foregroundTint` | integer or number | Podany udział jednego zadeklarowanego barwnika drukarskiego na pierwszym planie. |
| `hero` | object | Wyróżniona karta główna. |
| `high` | string | Etykieta górnego końca skali osi. |
| `highInput` | string | Podana górna wartość parametru wejściowego badana w analizie wrażliwości, np. +10%. |
| `highValue` | number | Podany wynik dla górnej wartości parametru wejściowego. |
| `highlight` | object | Wskazanie wyróżnionego elementu i przypisanej mu plakietki. |
| `hops` | array | Kolejne punkty, przez które przechodzi żądanie. |
| `horizon` | string | Horyzont czasowy planu działania, do którego należy element. |
| `horizons` | array | Ustalone horyzonty modelu horyzontów wzrostu, w określonej kolejności. |
| `hourglasses` | array | Ograniczone pule przedstawione jako ustawione obok siebie klepsydry, każda z całkowitą i wykorzystaną ilością. |
| `hub` | object | Centralny punkt, z którym łączą się wszystkie pozostałe elementy. |
| `hurdles` | array | Przeszkody napotykane kolejno na drodze do celu, każda przedstawiona jako płotek o wysokości odpowiadającej jej punktacji. |
| `housings` | array | Monitorowane elementy, każdy przedstawiony jako obudowa sygnalizatora z lampami zapalonymi od dołu do poziomu odpowiadającego jego punktacji. |
| `icon` | string | Identyfikator ikony. |
| `id` | string | Identyfikator, do którego odwołują się krawędzie i elementy nadrzędne. |
| `importance` | integer | Podana bezwymiarowa waga określająca względną ważność potrzeby klienta. |
| `inset` | number | Podana jednakowa ze wszystkich stron odległość od linii cięcia do obszaru bezpiecznego, mierzona do wewnątrz. |
| `instrument` | string | Podana nazwa instrumentu muzycznego o nieokreślonej wysokości dźwięku. |
| `inbound` | boolean | Określa, czy połączenie węzła kontekstowego jest skierowane ku systemowi. |
| `hiddenLabel` | string | Określenie trafnych elementów, których nie znaleziono w przeszukanym zbiorze, np. Nadal niewykryte. |
| `inCount` | integer | Podana całkowita liczba jednostek, które dołączyły do populacji w jednym okresie, np. zatrudnionych pracowników lub pozyskanych klientów. |
| `inLabel` | string | Nazwa tego, co dołącza do populacji w każdym okresie, np. Nowo zatrudnieni, stanowiąca odpowiednik `outLabel`. |
| `inService` | string | Etykieta podanego elementu obsługiwanego obecnie przez zasób o ograniczonej dostępności, z wyłączeniem elementów oczekujących na obsługę w kolejce. |
| `initiatives` | array | Zadania umieszczone w planie działania. |
| `input` | object | Nazwana sekwencja próbek podana jako źródło przekształcenia dyskretnego. |
| `inputs` | array | Zasoby, dane lub żądania wykorzystywane przez przekształcenie albo uporządkowane, nazwane wejścia logiczne bramki. |
| `intensity` | integer or number | Podane natężenie padającej fali w zadeklarowanej jednostce i zgodnie z zadeklarowanym modelem propagacji. |
| `intervalDays` | integer | Podana całkowita liczba dni między kolejnymi kopiami przechowywanymi na danym poziomie retencji. |
| `intervalLength` | integer | Jednakowy czas trwania każdego obserwowanego przedziału pracy. |
| `introduced` | array | Podane prace dodane przy zmianie planu lub zakresu. |
| `introducedLabel` | string | Nagłówek określający prace dodane do zmienionego planu lub zakresu. |
| `inputsLabel` | string | Nagłówek nad wejściami przekształcenia. |
| `inflows` | array | Podane ilości napływające do stanów pętli spoza niej, każda ze wskazaniem stanu docelowego, źródła i wielkości napływu. |
| `inflow` | number | Podana ilość napływająca w jednym okresie, zestawiona z `capacity` tego okresu. |
| `inflowLabel` | string | Nagłówek określający, co napływa w każdym okresie i jest porównywane z dostępną przepustowością. |
| `inlet` | object | Podana ilość trafiająca do przepływu liniowego, zanim jakakolwiek pętla zawróci jej część, wraz z etykietą i opisem. |
| `issuedCount` | integer | Łączna liczba jednostek pobranych z dostępnych partii przyjętych do magazynu zgodnie z określoną kolejnością wydań. |
| `issuedShares` | integer | Podana liczba całych jednostek udziałowych dodanych w ramach zadeklarowanej emisji. |
| `issues` | array | Podane ukryte problemy, każdy z wielkością wyrażoną we wspólnej jednostce i liczbą pełnych miesięcy pozostawania w ukryciu. |
| `jobs` | array | Zadania w kolejności napływu wraz z czasami obsługi przez jeden procesor. |
| `inviteCount` | integer | Podana całkowita liczba zaproszeń wysłanych do jednego pokolenia w pętli zaproszeń lub poleceń, z których przyjęto `value` zaproszeń dla tego pokolenia. |
| `inventoryDays` | number | Średnia liczba dni pozostawania zapasów w magazynie. |
| `investment` | number | Dodatni początkowy nakład kapitałowy, odliczany w chwili rozpoczęcia projektu. |
| `itemLabel` | string | Nagłówek kolumny elementów. |
| `items` | array | Rekordy przypisane do horyzontów czasowych planu działania. |
| `journalEntries` | array | Podane zapisy w dzienniku z identyfikatorami, w których wszystkie księgowania po stronach Wn i Ma bilansują się w ramach zadeklarowanego modelu. |
| `entryId` | string | Dokładne odwołanie do podanego zapisu w dzienniku zawierającego dane księgowanie. |
| `itinerary` | array | Podane w kolejności odcinki podróży po trasach o dokładnie określonych nazwach między stacjami wskazanymi przez odwołania. |
| `kernel` | object | Nazwana sekwencja próbek odpowiedzi, na której wykonuje się operację splotu z podaną sekwencją wejściową. |
| `kerf` | number | Podana pełna szerokość pasa usuwanego materiału, którego oś pokrywa się ze ścieżką cięcia, w zadeklarowanej jednostce długości. |
| `kind` | string | Wariant z ustalonego zbioru. |
| `kindCounts` | array | Podane całkowite liczby odpowiedzi ankietowych przypisujących jeden element do poszczególnych ustalonych rodzajów w modelu, w kolejności tych rodzajów. |
| `kinks` | array | Podane przeszkody w kolejności, w jakiej napotyka je pojedynczy strumień. Każda zatrzymuje określony procent docierającego do niej strumienia. |
| `kinds` | array | Podane tłumaczenia nazw i opisów stałych rodzajów przewidzianych w modelu, w kolejności tych rodzajów. |
| `keys` | array | Podane kompletne profile podparcia przez klucz, w pierwotnej kolejności komór na kołki. |
| `keyLifts` | array | Podane wysokości podparcia przez klucz w komorach kołków, z zachowaniem pierwotnej kolejności. |
| `keyResults` | array | Zmierzone kluczowe wyniki celów OKR. Każdy wskazuje swój cel w `group` i zawiera wartość początkową, bieżącą i docelową. |
| `label` | string | Krótki tekst na znaczniku, który nie jest kartą. |
| `latestDate` | string | Podana najpóźniejsza data dostawy w jawnie zapisanym przedziale prognozy. |
| `ledgerEntries` | array | Podane wpisy księgowe dotyczące wpływów, wraz z grupami uzgodnień, o ile są znane. |
| `leftLabel` | string | Nazwa pierwszej lub lewej strony porównania w parach. |
| `leftSampleCount` | integer | Zmierzona liczebność próby po lewej stronie jednego segmentu pary. |
| `leftSuccessCount` | integer | Liczba odnotowanych sukcesów po lewej stronie jednego segmentu pary. |
| `limit` | number | Podany maksymalny limit ochrony na jedno zdarzenie po uwzględnieniu udziału własnego. |
| `latest` | integer | Podany najpóźniejszy czas zakończenia liczony od początku w estymacji trójpunktowej. |
| `layout` | string | Dokładna podana konfiguracja mebli lub zapasów, do której należy dane rozmieszczenie. |
| `lane` | string | Tor, na którym znajduje się element. |
| `laneLabel` | string | Nagłówek nad kolumną torów. |
| `lanes` | array | Wiersze układu torowego. |
| `landingDepth` | integer or number | Podany wymiar górnego podestu schodów w poziomie, w kierunku biegu. |
| `later` | string | Uwaga pod późniejszym horyzontem czasowym. |
| `layer` | string | Warstwa, w której znajduje się element. |
| `layers` | array | Poziomy systemu rozmieszczone jeden nad drugim. |
| `leader` | object | Osoba na szczycie hierarchii organizacji. |
| `leadTime` | integer or number | Podany czas od złożenia zamówienia do jego otrzymania w zadeklarowanym modelu zapasów. |
| `leanPercentage` | number | Podane przesunięcie środka elementu w stosie względem środka elementu pod nim, wyrażone jako procent połowy szerokości dolnego elementu. Znak ujemny oznacza przesunięcie w lewo. |
| `leases` | array | Wszystkie zajęte lokale w zestawieniu najmu nieruchomości. |
| `left` | object or integer or number | Lewa strona lub podane odsunięcie od lewej granicy w zadeklarowanej jednostce współrzędnych. |
| `leftSupport` | integer | Poziome położenie lewej podpory względem początku układu współrzędnych platformy. |
| `legs` | array | Kolejne odcinki transportu łączące następujące po sobie punkty przekazania. |
| `length` | integer or number | Podana fizyczna długość modelowanego przęsła. |
| `lift` | integer | Podane przemieszczenie modelowanego ładunku w górę w zadeklarowanej jednostce długości. |
| `level` | string | Dokładna nazwa podanej oceny na skali porządkowej przypisanej komórce siatki. |
| `levelLabel` | string | Nagłówek nad legendą skali porządkowej, który wskazuje, co oceniają jej poziomy, np. Dojrzałość. |
| `levelNames` | array | Nazwy poziomów skali porządkowej. |
| `letters` | array | Wyrazy tworzące skrótowiec w kolejności zapisu, każdy przedstawiony za pomocą pierwszej litery. |
| `levels` | array | Uporządkowane poziomy piramidy lub skali dojrzałości albo jawnie podane wartości progowe izolinii pola skalarnego. |
| `likelihoodRatio` | number | Podany iloraz prawdopodobieństw warunkowych zaobserwowania dowodu przy założeniu danego stwierdzenia i jego zaprzeczenia. |
| `ligands` | array | Podane różne podstawniki przy jednym zadeklarowanym tetraedrycznym centrum stereogenicznym. |
| `latitude` | number or integer | Podana szerokość geograficzna w zadeklarowanej jednostce kąta i modelu odwzorowania. |
| `lineItems` | array | Dopasowane ilości i ceny jednostkowe z oferty oraz faktury dla zidentyfikowanych pozycji faktury. |
| `loadAmount` | number | Wartość podanej siły lub ciężaru w zadeklarowanej jednostce obciążenia. |
| `loadPercent` | number | Podane obciążenie jako procent własnej wydajności elementu. Wartość 100 oznacza pełne wykorzystanie, a wartość powyżej 100 przeciążenie. |
| `loadLabel` | string | Nagłówek na osi wartości `loadPercent`, który wskazuje, co mierzą podane wartości, np. Wykorzystanie zasobów zespołu. |
| `losses` | array | Podane nazwane wielkości, z których każda obniża poziom wskazanego przez siebie etapu. Są rysowane w podanej kolejności. |
| `lossPercent` | integer | Podany całkowity procent docierającego strumienia zatrzymywany przez przeszkodę. Wartość 20 oznacza 20%. |
| `loadIntervals` | array | Podane przedziały czasu o stałym poborze mocy, przypisane dokładnym identyfikatorom harmonogramów. |
| `loadPosition` | integer | Poziome położenie punktu przyłożenia siły względem początku układu współrzędnych platformy. |
| `locations` | array | Punkty świadczenia usług ze współrzędnymi i zaobserwowanym popytem lokalnym. |
| `lots` | array | Przyjęcia wymiennych jednostek z datami i etykietami, w kolejności, w jakiej można je wydać. |
| `longitude` | number or integer | Podana długość geograficzna w zadeklarowanej jednostce kąta i modelu odwzorowania. |
| `locations` | array | Nazwane kolejne miejsca pracy uporządkowane według położenia na zadeklarowanej trasie postępu prac. |
| `loop` | string | Pętla, do której należy etap. |
| `loopCount` | integer | Podana liczba powrotów na ten sam odcinek trasy, np. rund poprawek, ponownych zgłoszeń lub powtórnych kontaktów. |
| `loops` | array | Pętle cyklu z dwiema pętlami, w tym dokładne zamknięte ciągi krawędzi skierowanych w modelu przyczynowym ze znakami. |
| `loadUnit` | string | Jednostka podanego obciążenia fizycznego, rozłożonego lub skupionego zgodnie z deklaracją, odrębna od jednostki długości przęsła. |
| `localTime` | integer | Podana współrzędna zegara lokalnego sprawdzana względem zadeklarowanych dokładnych faz czasowych i przesunięć w jednej wspólnej jednostce czasu. |
| `load` | integer | Podana siła oporu w zadeklarowanym modelu podnoszenia. |
| `loads` | array | Podane zespolone obciążenia elektryczne z zachowaniem dokładnych wartości rezystancji i reaktancji. |
| `low` | string | Etykieta końca osi odpowiadającego niskim wartościom. |
| `lowInput` | string | Podane niskie ustawienie parametru wejściowego testowane w analizie wrażliwości, np. -10%. |
| `lowPrice` | number | Podana najniższa cena w trakcie sesji we wspólnej jednostce ceny. |
| `lowValue` | number | Podany wynik przy niskim ustawieniu parametru wejściowego. |
| `machineSeconds` | number | Czas samodzielnej pracy urządzenia w sekundach po ręcznym załadunku. |
| `manualSeconds` | number | Czas spędzony przez operatora na stanowisku w sekundach. |
| `marks` | array | Zakodowane znaczniki siatki, każdy umieszczony według `row` i `column`. |
| `markValue` | integer | Podana całkowita liczba członków reprezentowanych przez każdy jednakowy znacznik na wykresie jednostkowym. |
| `marginLabel` | string | Przetłumaczona nazwa marży łańcucha wartości, podana razem z tłumaczeniami nazw pozostałych grup. |
| `marginPercent` | number | Podana marża jako procent tej samej całości, do której odnoszą się udziały działań. Wartość 1 oznacza 1%. |
| `margin` | number | Podany zapas bufora bezpieczeństwa w tej samej jednostce co ekspozycja. |
| `massUnit` | string | Podana wspólna jednostka masy rzeczywistej, gabarytowej i rozliczeniowej. |
| `majorityLabel` | string | Nazwa wskaźnika określającego minimalną liczbę największych posiadaczy, którzy łącznie mają ponad połowę całości, np. Wskaźnik koncentracji wiedzy (bus factor). |
| `maturities` | array | Terminy na krzywej stóp procentowych, uporządkowane od najkrótszego do najdłuższego. Każdy ma etykietę i okres w latach jako `x`. |
| `maturity` | number | Kapitał stałego portfela zobowiązań przypadający do spłaty w podanym okresie. |
| `maximum` | integer or number | Podana górna granica przedstawianej wielkości. |
| `maxLeadTime` | integer | Maksymalny akceptowany czas realizacji w pełnych dniach w porównaniu ofert, z uwzględnieniem wartości granicznej. |
| `measureLabel` | string | Dokładna wyświetlana nazwa podanej miary reprezentowanej przez zarejestrowane liczebności. |
| `members` | array | Osoby w działach, dokładne identyfikatory elementów zbioru lub nazwane osoby zatwierdzające z wagami głosów. |
| `merges` | array | Podane połączenia w grupowaniu hierarchicznym, w kolejności, w jakiej zachodzą. Każde określa dwa łączone elementy i odległość, przy której się łączą. |
| `maxOccurs` | integer | Maksymalna łączna liczba dozwolonych wystąpień podanej klauzuli gramatyki, z uwzględnieniem wartości granicznej. |
| `midpoint` | number | Wartość odniesienia wynikająca z polityki wynagrodzeń, mieszcząca się w podanym przedziale płacowym. |
| `middleLabel` | string | Podpis celowo pustego środka pomiędzy dwoma końcami z przypisanymi wagami, np. Pusty środek. |
| `minimum` | integer or number | Podana dolna granica wielkości, partii objętej progiem cenowym lub przedziału określonego w zasadach. |
| `minimumLabel` | string | Nazwa podanego minimum zaznaczonego linią dolnego ograniczenia, np. Minimum umowne. |
| `minimumReturn` | number | Podany najniższy zwrot krańcowy uzasadniający kontynuację, czyli przyrost wyniku na jednostkę dodatkowego wydatku, wyrażony w tej samej jednostce. Wartość 1 oznacza próg rentowności. |
| `minute` | integer | Pełna minuta czasu lokalnego liczona od północy w zapisie zaobserwowanego popytu. |
| `mostLikely` | integer | Podany najbardziej prawdopodobny czas zakończenia liczony od początku w estymacji trójpunktowej. |
| `minOccurs` | integer | Minimalna łączna liczba dozwolonych wystąpień podanej klauzuli gramatyki, z uwzględnieniem wartości granicznej. |
| `messageId` | string | Dokładne odwołanie do podanej wiadomości. |
| `messages` | array | Wiadomości między uczestnikami w kolejności wysyłania. |
| `measurement` | object | Etykieta i opcjonalna wspólna jednostka szeregu wartości ilościowych. |
| `metric` | string | Wielkość mierzona przy naliczaniu opłat za zużycie. |
| `metrics` | array | Statystyki w układzie statystycznym lub wiersze z pomiarami w zestawieniu porównawczym. |
| `metronomes` | array | Elementy przedstawione jako metronomy w kształcie piramidy na wspólnej skali tempa. Każdy ma podane tempo w tej samej jednostce i opcjonalne tempo docelowe. |
| `milestones` | array | Oznaczone datami punkty na osi czasu lub w planie rozwoju albo uporządkowane kamienie milowe na torze zespołu. |
| `model` | string | Podane założenie modelu matematycznego lub statystycznego używane w obliczeniach. Założenie deklaruje autor i nie jest ono niezależnie weryfikowane. |
| `month` | integer | Indeks miesięcznej obserwacji liczony od zadeklarowanego początku. |
| `months` | array | Podane nazwy miesięcy kalendarza gregoriańskiego pokrywających się choćby częściowo z wyświetlanym zakresem dat. |
| `meter` | string | Zadeklarowane oznaczenie metrum muzycznego. |
| `module` | integer | Podany moduł zęba koła zębatego, czyli średnica podziałowa przypadająca na jeden ząb, w zadeklarowanej jednostce długości. |
| `movableTask` | object | Pojedyncze zadanie, którego położenie różni się między podanymi wariantami harmonogramu. |
| `movingPulleys` | integer | Podana liczba krążków połączonych z ładunkiem w zadeklarowanej rodzinie układów olinowania. |
| `name` | string | Nazwa własna samodzielnie istniejącego obiektu. |
| `need` | string | Dokładne odwołanie do podanej potrzeby użytkownika lub klienta w łańcuchu wartości, macierzy relacji bądź na mapie Wardleya. |
| `negativeCount` | integer | Całkowita liczba znanych wyników ujemnych dla jednej podanej obserwacji lub oceny. |
| `negativeLabel` | string | Podana nazwa zaobserwowanej klasy negatywnej w klasyfikacji binarnej. |
| `neither` | integer | Populacja znajdująca się poza oboma zadeklarowanymi zbiorami w danym stanie pokrycia. |
| `netAssetValue` | number | Wartość rezydualna na koniec okresu pozostająca w funduszu, ustalona według zasad sprawozdawczości dla inwestorów. |
| `netIncome` | number | Zysk netto za zadeklarowany okres sprawozdawczy obliczony według tych samych zasad rachunkowości co przychód. |
| `newest` | object | Jedna najnowsza zliczana jednostka, rysowana osobno, lecz liczona w segmencie wskazanym przez jej pole `group`. |
| `newHolder` | string | Nazwa posiadacza otrzymującego wszystkie nowe jednostki w zadeklarowanej emisji. |
| `normalStressX` | number | Podane naprężenie normalne ze znakiem na powierzchni prostopadłej do osi x, zgodnie z zadeklarowaną konwencją zapisu tensora. |
| `normalStressY` | number | Podane naprężenie normalne ze znakiem na powierzchni prostopadłej do osi y, zgodnie z zadeklarowaną konwencją zapisu tensora. |
| `next` | string | Uwaga pod kolejnym horyzontem czasowym. |
| `nodes` | array | Węzły grafu, drzewa lub wykresu. |
| `nominal` | number | Podany wymiar nominalny części lub otworu. |
| `motif` | object | Podana geometria grafiki źródłowej, której położenie i rozmiar wynikają z zadeklarowanego przekształcenia. |
| `matches` | array | Podane kompletne wyniki zawodów w zadeklarowanym formacie drabinki i kolejności pozycji źródłowych. |
| `matchScores` | object | Para podanych wyników jednego pojedynku. |
| `loserScore` | string | Podany wynik przegrywającego zawodnika w jednym pojedynku, wyświetlany zgodnie z zapisem. |
| `moves` | array | Podane zidentyfikowane możliwe pola docelowe w zadeklarowanym skończonym modelu ruchu na planszy. |
| `observations` | array | Podany szereg zmierzonych wartości lub liczebności dla zadeklarowanych współrzędnych obserwacji, godzin bądź dat. |
| `obstacleId` | string | Dokładne odwołanie do przeszkody umieszczonej na podanym planie. |
| `obstacles` | array | Podane zidentyfikowane obszary przestrzenne w ramach zadeklarowanej konwencji określania kolizji. |
| `note` | object | Uwaga na marginesie obok kroku. |
| `notes` | object | Objaśnienia pogrupowane według sekcji lub kierunku diagramu. |
| `now` | string | Uwaga pod horyzontem bieżącym. |
| `observationTime` | number | Podana chwila, dla której wyświetlany jest stan kompletnego modelu zdarzeń. |
| `observation` | string | Podany zaobserwowany stan lub objaw, odróżniony od hipotez na jego temat. |
| `numerator` | integer | Podana liczba wybranych jednostek stanowiąca licznik dokładnego udziału. Jawna wartość null oznacza, że liczba wybranych jednostek jest nieznana. |
| `objective` | object | Podana nazwana wielkość liniowa maksymalizowana w ciągłym obszarze rozwiązań dopuszczalnych. |
| `objectives` | array | Cele na drzewie OKR, każdy z własnym tytułem. |
| `offers` | array | Podane porównywalne oferty cen i terminów realizacji dla tego samego zakresu. |
| `offsetMinutes` | integer | Przesunięcie czasu lokalnego w danej lokalizacji wyrażone w pełnych minutach dodawanych do czasu UTC. |
| `offset` | integer | Podane przesunięcie zegara lokalnego względem dokładnego czasu, wraz ze znakiem, w zadeklarowanej fazie o stałym przesunięciu. |
| `onwardDistance` | number | Podana wspólna długość trasy z węzła przeładunkowego do miejsca docelowego przesyłki. |
| `openPrice` | number | Podana cena otwarcia jednej obserwowanej sesji. |
| `operators` | array | Operatory między argumentami, o jeden mniej niż argumentów. Dozwolone są dodawanie, odejmowanie, mnożenie i dzielenie. |
| `operations` | array | Podane operacje symboliczne w kolejności źródłowej, z dokładnie określonym sposobem zużywania danych źródłowych lub generowania wyników. |
| `opportunities` | object or array | Ćwiartka szans lub podane zidentyfikowane możliwości poprawy nazwanego wyniku. |
| `opportunity` | string | Możliwość usprawnienia etapu ścieżki klienta. |
| `optionName` | string | Dokładne odwołanie do jednej podanej opcji decyzyjnej. |
| `options` | array | Porównywane warianty. |
| `orbitals` | array | Podane poziomy energii, oznaczenia i obsadzenia orbitali. |
| `obstacle` | object | Podana przeszkoda przestrzenna, której wnętrza nie może przecinać trasa. |
| `orderCost` | number | Stały koszt złożenia jednego zamówienia uzupełniającego zapasy. |
| `orders` | array | Podane nazwane rekordy zamówień z dokładnym czasem gotowości na wspólnej osi czasu. |
| `orientation` | string | Poziome lub pionowe ustawienie mebla o stałym obrysie na rzucie kondygnacji. |
| `origins` | array | Podane lokalizacje źródłowe wraz z liczbą przesyłek i odległościami używanymi do porównania. |
| `outages` | array | Podane czasy rozpoczęcia i zakończenia niedostępności wskazanych usług. |
| `outcome` | object | Miejsce zakończenia przepływu. |
| `outcomeLabel` | string | Podana etykieta zmierzonego wyniku lub zdefiniowanego zliczanego sukcesu. |
| `outcomes` | array | Pełny zbiór losowych wyników z prawdopodobieństwami i wypłatami dla zadeklarowanych wyborów. |
| `outputs` | array | Wyniki, produkty lub materiały powstałe w wyniku przekształcenia. |
| `outflows` | array | Podane ilości odpływające ze stanów pętli na zewnątrz. Każdy wpis określa stan źródłowy, cel i ilość. |
| `outCount` | integer | Podana całkowita liczba jednostek, które opuściły populację w jednym okresie, np. osób odchodzących lub utraconych klientów. |
| `outLabel` | string | Nazwa jednostek opuszczających populację w każdym okresie, np. Odchodzący, stanowiąca odpowiednik `inLabel`. |
| `outlet` | object | Podana wielkość wypływająca z przepływu liniowego po przejściu przez pętle, wraz z etykietą i opisem. |
| `outputsLabel` | string | Nagłówek nad wynikami przekształcenia. |
| `openingBacklog` | integer or number | Podana ilość pracy oczekującej na obsługę na początku modelu kolejki. |
| `openingLabel` | string | Nazwa kolumny przedstawiającej podaną sumę sprzed pierwszego okresu, np. Plan lub Początek. |
| `opening` | object | Podane granice wymiarów otworu przy sprawdzaniu luzu liniowego. |
| `openingStock` | integer or number | Podana wielkość zapasu na początku zadeklarowanego cyklu zapasów. |
| `otherCount` | integer | Podana całkowita liczba osób spoza śledzonej grupy na danym poziomie. |
| `otherLabel` | string | Nazwa wszystkich osób spoza śledzonej grupy, stanowiąca odpowiednik `trackedLabel`. |
| `owners` | array | Podane osoby lub zespoły w kolejności czytania, z których każdy ma własną liczbę oczekujących elementów. |
| `outside` | boolean | Określa, czy grupa leży poza granicą. |
| `overhangDepth` | number | Podany poziomy wysięg osłony przeciwsłonecznej poza płaszczyznę ściany. |
| `overhangHeight` | number | Podana wysokość przedniej krawędzi osłony przeciwsłonecznej nad podstawą zacienianego otworu. |
| `overlap` | object | Część wspólna dwóch zbiorów. |
| `overlaps` | object | Etykiety części wspólnych poszczególnych par. |
| `overlapLabel` | string | Nagłówek określający wyznaczoną część wspólną podanych przedziałów lub obszarów. |
| `overallLabel` | string | Nagłówek określający obliczony i zaokrąglony odsetek wartości początkowej zachowany na ostatnim poziomie kaskady, np. OEE. |
| `overdueLabel` | string | Opis w legendzie dla komórek, których wyliczony wiek przekroczył wartość docelową danego wiersza, np. Po terminie SLA. |
| `overrides` | array | Dokładne wartości zastępujące ustawienia, jawnie zdefiniowane w danym zakresie. |
| `owner` | string | Osoba lub zespół odpowiedzialny za element. |
| `ownerLabel` | string | Nagłówek nad kolumną osób odpowiedzialnych. |
| `ownershipPercent` | number | Procentowy udział we własności przy założeniu pełnej konwersji instrumentów na kapitał własny. |
| `packColumns` | integer | Liczba kolumn miejsc na jednostki w jednym zakupionym opakowaniu zbiorczym. |
| `packRows` | integer | Liczba wierszy miejsc na jednostki w jednym zakupionym opakowaniu zbiorczym. |
| `painPoint` | string | Problem napotykany na danym etapie ścieżki klienta. |
| `pages` | array | Pełna podana zawartość stron w kolejności czytania, z zachowaniem ich niezmiennych numerów porządkowych. |
| `parcels` | array | Podane nazwane paczki z wymiarami zewnętrznymi i rzeczywistą masą. |
| `parent` | string | `id` elementu nadrzędnego wobec węzła lub grupy. |
| `partialLabel` | string | Znaczenie oznaczenia częściowego, widoczne w legendzie. Może chodzić o częściową dostępność funkcji w tabeli lub o częściowo dopasowany element. |
| `parents` | array | Dokładne odwołania do podanych elementów nadrzędnych względem elementów potomnych. |
| `particles` | array | Podane stany cząstek zewnętrznych w pierwotnej kolejności. |
| `pairs` | array | Dopasowane obserwacje z dwiema zmierzonymi wartościami lub dwiema pozycjami w układzie dwuosiowym, ustalone na tej samej podstawie. |
| `participants` | array | Strony wymieniające wiadomości na diagramie sekwencji, każda z własną linią życia. |
| `partitionX` | number | Poziome położenie demontowalnej przegrody pomieszczenia względem początku układu współrzędnych rzutu. |
| `parts` | array | Części zespołu lub mierzonej całości wraz z polami właściwymi dla tej relacji. |
| `partId` | string | Dokładne odwołanie do podanej części magazynowej lub składowej zespołu. |
| `partLabel` | string | Nazwa jednej części wyróżnianej w każdej podanej całości, np. udziału firmy w rynku w poszczególnych okresach. |
| `pass` | string | Etykieta ścieżki po pomyślnym przejściu kontroli. |
| `passivesLabel` | string | Przetłumaczona nazwa grupy neutralnej we wskaźniku Net Promoter Score, obejmującej osoby wystawiające ocenę 7 lub 8. |
| `pattern` | string | Podany implikant funkcji boolowskiej, z zachowaniem ustalonych bitów i pozycji bez ograniczeń w zadeklarowanej kolejności zmiennych. |
| `payableDays` | number | Średnia liczba dni od zakupu do zapłaty dostawcy. |
| `payer` | string | Strona zobowiązana do pokrycia kosztów przewozu na podanym odcinku trasy przesyłki. |
| `pieces` | array | Podane zidentyfikowane bierki szachowe tworzące pełną pozycję na skończonej planszy. |
| `pitchRadius` | number | Podana odległość od środka układu otworów montażowych do środka każdego otworu. |
| `placements` | array | Części o dokładnie określonym położeniu w każdym rozkroju materiału lub nominalnym układzie pasowania. |
| `plannedCount` | integer | Całkowita liczba jednostek przewidziana w podanym planie. |
| `plannedLabel` | string | Nazwa podanej planowanej lub bieżącej wielkości wyświetlana obok znacznika, np. Plan na maj. |
| `plannedValue` | number | Skumulowana wartość budżetowa prac zaplanowanych do dnia sprawozdawczego. |
| `platformDepth` | integer | Podana głębokość prostokątnej platformy mierzona wzdłuż drugiej osi. |
| `players` | array | Podani zidentyfikowani uczestnicy i zadeklarowane odwołania do pozycji, które mogą zajmować. |
| `people` | array | Podane osoby przedstawione na diagramie. |
| `period` | string | Okres rozliczeniowy danej ceny lub dokładne odwołanie do zadeklarowanego okresu obserwacji. |
| `periods` | array | Kolumny odpowiadające przedziałom czasu. |
| `periodCount` | integer | Podana całkowita liczba równych okresów obejmowanych przez wyliczony szereg. |
| `periodLabel` | string | Nagłówek określający, co zliczają kolejne uporządkowane okresy, np. Lata eksploatacji. |
| `phases` | array | Przedziały na osi czasu. |
| `pillars` | array | Filary modelu. |
| `plan` | integer | Określa, który plan jest wyróżniony. |
| `plates` | array | Równoczesne działania utrzymywane w ruchu, każde przedstawione jako wirujący talerz, którego nachylenie wskazuje podaną wartość. |
| `platformLength` | integer | Bezwzględna długość platformy mierzona od zadeklarowanego początku po lewej stronie. |
| `plans` | array | Plany cenowe. |
| `plugged` | boolean | Informuje, czy udało się powstrzymać podaną stratę. Zatrzymanie straty przedstawia łata bez odpływu. |
| `points` | array | Krótkie sformułowania rozwijające opis elementu, wymienione pod nim. |
| `pointsLabel` | string | Nagłówek nad listą `points` pod każdą ze stron, np. Sprawy otwarte. |
| `ports` | array | Zadeklarowana kolejność miejsc rozładunku. |
| `positiveCount` | integer | Całkowita liczba znanych wyników dodatnich dla jednej podanej obserwacji lub oceny. |
| `positiveLabel` | string | Podana nazwa zaobserwowanej klasy pozytywnej w klasyfikacji binarnej. |
| `power` | number | Podane zapotrzebowanie na moc elektryczną w kW w przedziale obciążenia. |
| `powerBudget` | number | Dostępny limit obciążenia elektrycznego w watach. |
| `preference` | number | Umowne pierwszeństwo wypłaty przy likwidacji przysługujące klasie udziałów uprzywilejowanych przed podziałem środków między posiadaczy udziałów zwykłych. |
| `preferred` | object | Jeden pożądany wynik wyróżniony spośród dostępnych możliwości, wraz z tytułem i opisem. |
| `priceUnit` | string | Podana wspólna jednostka pieniężna cen i opłat. |
| `probabilities` | array | Podane prawdopodobieństwa w tej samej kolejności co odpowiadające im wyniki. Założenia modelu deklaruje się osobno i nie podlegają one niezależnej weryfikacji. |
| `probability` | number | Prawdopodobieństwo wskazanego wyniku wyrażone w procentach. |
| `probe` | object | Podana pozycja służąca do sprawdzenia pokrycia geometrycznego w zadeklarowanym przestrzennym układzie współrzędnych. |
| `paths` | array | Podane zidentyfikowane trasy geometryczne z zachowaniem dokładnych odwołań do punktów pośrednich i ich kolejności. |
| `polarizers` | array | Podane zidentyfikowane idealne filtry polaryzacyjne w kolejności propagacji, z zadeklarowanymi kątami obrotu osi przepuszczania. |
| `postings` | array | Podane kompletne pozycje po stronie winien lub ma, odwołujące się do konkretnych zapisów w dzienniku i kont księgi głównej. |
| `pins` | array | Podane uporządkowane pary kołków dolnych i blokujących w modelowanej wkładce bębenkowej. |
| `priors` | array | Podane zidentyfikowane prawdopodobieństwa a priori dla jednego zadeklarowanego zdania o dwóch możliwych wartościach logicznych. |
| `principal` | number | Podana kwota pożyczki w zadeklarowanej jednostce pieniężnej, na podstawie której wyznacza się harmonogram spłat. |
| `primer` | object | Podany odcinek RNA przy zadeklarowanym końcu 5′ nici potomnej. |
| `priority` | integer | Podane pierwszeństwo ligandów, gdzie jeden oznacza najwyższe, a cztery najniższe. Nigdy nie jest wyznaczane z tekstu etykiety. |
| `poles` | array | Trzy równorzędne pojęcia w wierzchołkach trójkątnego modelu. |
| `position` | string | Miejsce, które zajmuje element. |
| `positionUnit` | string | Dokładna wspólna jednostka podanych położeń i odległości. |
| `prefix` | string | Symbol waluty lub oznaczenie przed liczbą. |
| `preciseWithin` | number | Podany największy rozrzut obserwacji grupy wokół ich średniej, przy którym pomiary wciąż uznaje się za precyzyjne, we wspólnej jednostce. |
| `preferenceModel` | string | Jawnie podana reguła preferencji dotyczących zasobów, stosowana do każdej zadeklarowanej strony. |
| `primaryLabel` | string | Przetłumaczona nazwa grupy działań podstawowych w łańcuchu wartości, podana z tłumaczeniami tytułów bloków. |
| `primaryActivities` | array | Działania podstawowe w łańcuchu wartości, w kolejności przepływu wartości, każde z tytułem i podanym udziałem. |
| `price` | number or string | Cena zapisana jako liczba na wykresie lub jako tekst, gdy należy wyświetlić ją w pierwotnym zapisie. |
| `process` | object | Przekształcenie łączące zasoby wejściowe z uzyskanymi wynikami. |
| `profiles` | array | Nazwane warianty przestrzenne, do których należą dokładnie określone, uporządkowane przekroje geometryczne. |
| `progress` | number | Podany procent ukończenia w punkcie kontrolnym. |
| `progressPercent` | number | Dokładny podany postęp w punkcie kontrolnym w punktach procentowych. Wartość 1 oznacza 1%. |
| `processLabel` | string | Nagłówek nad centralnym przekształceniem. |
| `product` | string | Dokładny identyfikator produktu, którego zakup zaobserwowano. |
| `products` | array | Nazwane serie produktów włączane do asortymentu lub zamawiane w pełnych kartonach. |
| `project` | string | Konkretny projekt, do którego należy przepływ pieniężny. |
| `projectionLabel` | string | Nazwa żądanej prognozy zakładającej utrzymanie podanego średniego tempa w kolejnych okresach. |
| `producers` | array | Węzły wysyłające dane do węzła centralnego. |
| `projects` | array | Konkurujące projekty inwestycyjne wyceniane na wspólnej podstawie. |
| `promotersLabel` | string | Przetłumaczona nazwa grupy promotorów we wskaźniku Net Promoter Score, obejmującej osoby wystawiające ocenę 9 lub 10. |
| `pros` | array | Argumenty za. |
| `prosLabel` | string | Nagłówek nad argumentami za. |
| `purchases` | array | Zaobserwowana przynależność zakupionych produktów do koszyków. |
| `quadrant` | string | Ćwiartka, w której znajduje się element. |
| `quadrants` | array or object | Cztery ćwiartki macierzy. |
| `quantity` | integer | Podane pełne jednostki zużyte lub przydzielone zgodnie z zadeklarowanym modelem wyceny lub przydziału niepodzielnych jednostek. |
| `question` | string | Pytanie zadawane w ramach kontroli. |
| `queue` | integer | Podana całkowita liczba elementów oczekujących przed etapem uporządkowanego procesu. |
| `quote` | string | Dosłownie przytoczone słowa osoby wypowiadającej się. |
| `quotedQuantity` | integer | Podana liczba pełnych jednostek w ofercie dla dopasowanej pozycji faktury. |
| `quotedUnitPrice` | number | Podana cena jednostkowa z oferty dla dopasowanej pozycji faktury. |
| `quotes` | array | Cytaty, każdy ze wskazaniem autora wypowiedzi. |
| `rampWidth` | integer | Podana wspólna szerokość odcinków pochylni mierzona wzdłuż drugiej osi. |
| `ramps` | array | Podane w kolejności wielkości dopływające do strumienia lub z niego odpływające, każda z etykietą, wartością i kierunkiem (dopływ lub odpływ). |
| `racks` | array | Szafy sprzętowe ustawione obok siebie, każda z nazwą, wysokością użytkową w jednostkach montażowych i limitem mocy. |
| `rank` | integer | Miejsce w rankingu. |
| `ranking` | array | Podane uporządkowane dokładne odwołania wyrażające preferencje na jednej karcie do głosowania. |
| `rate` | string | Współczynnik konwersji między etapami lejka w pierwotnym zapisie. |
| `ratePercent` | number | Podana stopa procentowa na okres płatności w punktach procentowych. Wartość 1 oznacza 1%. |
| `rateLabel` | string | Nagłówek określający obliczony i zaokrąglony udział zachowany na każdym etapie z poprzedniego etapu, np. Zachowano z poprzedniego etapu po zaokrągleniu. |
| `ratings` | array | Oceny jednego kryterium. |
| `reachRadius` | number | Podany zasięg na płaszczyźnie mierzony w linii prostej od wskazanego punktu odniesienia obiektu. |
| `reasons` | array | Podane argumenty na poparcie wspólnej tezy, z precyzyjnie wskazanymi dowodami. |
| `receivableDays` | number | Średnia liczba dni od sprzedaży do otrzymania zapłaty od klienta. |
| `receivedDate` | string | Podana kalendarzowa data otrzymania, od której rozpoczyna się odliczanie. |
| `recordedDate` | string | Podana data odnotowania zdarzenia lub zmiany w rejestrze. |
| `relevantCount` | integer | Podana całkowita liczba trafnych elementów w przeszukiwanym zbiorze. |
| `recoveredCount` | integer | Zwrócone jednostki, które uzyskały akceptację po poprawkach. |
| `recovery` | array | Kroki podejmowane, gdy kontrola po ponowieniu próby kończy się niepowodzeniem. |
| `records` | array | Podane uporządkowane rekordy danych z identyfikatorami, zachowywane w toku deterministycznego przekształcenia. |
| `recoveryPointTarget` | number | Docelowy maksymalny okres przed zakłóceniem, za który grozi utrata danych, w godzinach. |
| `recoveryTimeTarget` | number | Docelowa maksymalna liczba godzin na przywrócenie zadeklarowanego poziomu usług. |
| `referencePath` | array | Dokładne, uporządkowane punkty pośrednie trasy odniesienia między wspólnymi punktami końcowymi tras. |
| `regions` | array | Nazwane obszary o określonych granicach we wspólnej przestrzeni, służące do przypisywania obserwacji. |
| `relation` | string | Opis powiązania węzła z systemem. |
| `relationKinds` | array | Zadeklarowane rodzaje relacji między elementami, do których dokładnie odwołują się krawędzie. Każdy ma etykietę i opcjonalny odcień. |
| `releaseDate` | string | Pierwszy dzień kalendarzowy obsługi zadeklarowanej wersji. |
| `remainingLabel` | string | Nagłówek określający obliczoną pozostałą ilość, np. niewykorzystaną zdolność produkcyjną lub niezakończoną pracę w danym zakresie. |
| `sourceLabel` | string | Nazwa całości wchodzącej do przepływu przed oddzieleniem się od niej strumieni. |
| `streams` | array | Podane w kolejności ilości odchodzące od przepływu wzdłuż jego przebiegu, każda z etykietą, wartością i kierunkiem. |
| `total` | integer or number | Podana całkowita wielkość początkowa przepływu, względem której rysowane są jego części. |
| `towers` | array | Podane przedsięwzięcia mierzone w pełnych jednostkach. Każde ma postać wieży wzniesionej do wysokości odpowiadającej wykonaniu względem planu. |
| `upCount` | integer | Podana całkowita liczba jednostek, które w jednym okresie przeszły na dany poziom bezpośrednio z poziomu niższego, np. wskutek awansu. Odpowiada polu `inCount` oznaczającemu napływ z zewnątrz. |
| `upLabel` | string | Nazwa podanej klasy strumieni odchodzących od przepływu ku górze. |
| `removed` | array | Podana praca wyłączona przy zmianie planu lub zakresu. |
| `reachedLabel` | string | Opis w legendzie elementów, do których dotarł łańcuch szeregowy i które działały przed pierwszą awarią, np. Odpowiadające. |
| `removedLabel` | string | Nagłówek określający pracę wyłączoną ze zmienionego planu lub zakresu. |
| `repeatEvery` | integer | Podany dodatni odstęp między terminami cyklicznej czynności. |
| `repeatLabel` | string | Podana zasada powtarzania etapu, np. częstotliwość lub warunek zakończenia powtórzeń. |
| `repeatStage` | string | Dokładny tytuł jedynego etapu procesu liniowego, który powtarza się przed przejściem dalej. |
| `required` | integer | Podana całkowita liczba osób potrzebnych w danym okresie, porównywana z liczbą obecnych w nim osób w polu `count`. |
| `requirements` | array | Podane kontrole gotowości przypisane dokładnym identyfikatorom etapów i strumieni prac. |
| `response` | string | Podana odpowiedź na konkretne zastrzeżenie lub wyzwanie. |
| `responseScale` | number | Parametr skali wydatków na wykładniczej krzywej reakcji. |
| `restrainingForces` | array | Jawnie podane czynniki jakościowe hamujące proponowaną zmianę. |
| `restsOn` | array | Dokładne nazwy podanych części, na których bezpośrednio spoczywa dana część. |
| `responses` | array | Podana całkowita liczba odpowiedzi dla każdej oceny na stałej skali, w kolejności ocen. |
| `retained` | array | Podana praca z poprzedniego planu lub zakresu kontynuowana po jego zmianie. |
| `retention` | number | Podana kwota udziału własnego przy każdym zdarzeniu przed zastosowaniem ochrony przypisanej do zdarzenia. |
| `retentionTiers` | array | Poziomy harmonogramu przechowywania w kolejności rosnących odstępów. Każdy zachowuje podaną całkowitą liczbę kopii w stałych odstępach wyrażonych w dniach. |
| `retainedLabel` | string | Nagłówek określający pracę kontynuowaną po zmianie planu lub zakresu. |
| `retryLabel` | string | Etykieta strzałki prowadzącej do wcześniejszego kroku w pętli. |
| `retryTo` | string | `id` kroku, do którego następuje powrót przy ponowieniu próby. |
| `residual` | object | Podana komórka, którą wpis ma zajmować po zastosowaniu środków zaradczych, określona przez `row` i `column`. |
| `resources` | array | Obciążone zasoby, każdy z podanym bieżącym obciążeniem i maksymalnym dopuszczalnym obciążeniem. |
| `result` | object | Wynik wyznaczony przez składniki równania. |
| `reactance` | number | Podana część urojona impedancji obciążenia elektrycznego wraz ze znakiem. |
| `revisions` | array | Podane kolejne wartości jednego celu od najstarszej, każda z datą i powodem zmiany. Ostatnia wartość jest bieżąca. |
| `reference` | object | Podany szereg odniesienia powtarzany obok każdego porównywanego szeregu, np. średnia ogólna lub plan. |
| `referenceLine` | object | Podana wartość odniesienia lub próg w postaci opisanej linii. Wykres klasyfikacyjny zawiera też opisy w legendzie dla znaczników na linii i poniżej niej oraz powyżej niej. |
| `rejectedCount` | integer | Liczba jednostek usuniętych z przychodzącej kohorty w określonym punkcie kontroli. |
| `receiptQuantity` | integer or number | Podana ilość otrzymana w ramach uzupełniania zapasów. |
| `reorderPoint` | integer or number | Podany poziom zapasów, przy którym lub poniżej którego w zadeklarowanym modelu składa się zamówienie uzupełniające. |
| `referenceResistance` | number | Podana dodatnia rzeczywista rezystancja odniesienia używana do normalizacji impedancji obciążeń. |
| `radius` | integer or number | Podany promień okręgu od zadeklarowanego środka we wspólnej jednostce przestrzennej. |
| `recipients` | array | Podani zidentyfikowani odbiorcy i względne wagi zgodnie z zadeklarowaną regułą podziału. |
| `relationships` | array | Pełny podany zbiór relacji między potrzebami klientów a cechami technicznymi, ze znaną siłą powiązań. |
| `resistance` | number | Podana część rzeczywista impedancji obciążenia elektrycznego. |
| `resizedSize` | object | Podane docelowe wymiary tej samej grafiki źródłowej w zadeklarowanym modelu zmiany rozmiaru. |
| `returnedCount` | integer | Jednostki z pierwotnej kohorty skierowane do jednej rundy poprawek. |
| `revenue` | number | Podany ujęty przychód za wskazany okres i w określonej walucie. |
| `reviewDates` | array | Daty rejestrowania prognoz kamieni milowych w kolejności chronologicznej. |
| `reviewMonth` | integer | Numer miesiąca od początku harmonogramu zbiorczego, w którym przeprowadzany jest jego przegląd. |
| `right` | object or integer or number | Prawa strona lub podane odsunięcie od prawej granicy w zadeklarowanej jednostce współrzędnych. |
| `rightLabel` | string | Nazwa drugiej lub prawej strony porównania w parach. |
| `rightSampleCount` | integer | Zmierzona liczebność próby po prawej stronie jednego segmentu pary. |
| `rightSuccessCount` | integer | Liczba odnotowanych sukcesów po prawej stronie jednego segmentu pary. |
| `rightSupport` | integer | Poziome położenie prawej podpory względem początku układu współrzędnych platformy. |
| `riserCount` | integer | Podana liczba podstopnic w zadeklarowanym prostym biegu schodów o jednakowych stopniach. |
| `riserHeight` | integer or number | Podana pionowa wysokość każdej jednakowej podstopnicy. |
| `ring` | integer | Pierścień, na którym znajduje się element. |
| `rings` | array | Pierścienie wokół węzła centralnego lub koncentryczne pasma rozszerzające się od punktu początkowego albo środka. |
| `riskHolder` | string | Strona ponosząca ryzyko związane z ładunkiem podczas podanego przewozu. |
| `role` | string | Zadeklarowana funkcja osoby, podanego stanu zewnętrznego lub składnika argumentacji w danym kontekście. |
| `roomDepth` | integer | Podana głębokość prostokątnego rzutu pomieszczenia w zadeklarowanej jednostce długości. |
| `roomWidth` | integer | Podana szerokość prostokątnego rzutu pomieszczenia w zadeklarowanej jednostce długości. |
| `rotation` | integer or number | Podany obrót ze znakiem zgodnie z jawnie zadeklarowaną jednostką kąta i konwencją orientacji. |
| `roof` | object | Górny element oparty na filarach. |
| `rootLabel` | string | Nazwa miary ukrytej inwestycji przedstawionej jako głębokość poniżej poziomu gruntu, np. Dotychczas zainwestowany kapitał. |
| `rootValue` | number | Ukryta inwestycja danego etapu, rysowana w skali jako głębokość poniżej poziomu gruntu obok widocznej wartości `value`. |
| `rounds` | array | Kolejne przejścia przez te same powtarzające się etapy w porządku ich występowania. |
| `roundLabels` | array | Po jednym nagłówku na każdą rundę drabinki pucharowej, od pierwszej rundy do finału. |
| `routeId` | string | Dokładne odwołanie do podanej nazwanej trasy ciągłej. |
| `routes` | array | Podane nazwane trasy obsługi lub trasy fizyczne z zachowaniem kolejności odcinków albo trasy alternatywne przypisane konkretnym etapom modelu niezawodności. |
| `routines` | array | Nazwane czynności cykliczne z podanymi pierwszymi terminami i odstępami między powtórzeniami. |
| `row` | integer or string | Wiersz komórki określony jako indeks liczony od zera lub dokładny podany identyfikator wiersza, zgodnie ze specyfikacją. |
| `rotated` | boolean | Podane ułożenie po obrocie o ćwierć pełnego kąta, który zamienia miejscami oba wymiary prostokątnej części. |
| `rowAxis` | string | Etykieta osi wierszy. |
| `rows` | array | Wiersze tabeli lub siatki. |
| `ruleRegions` | array | Podane prostokątne granice reguł ocenianych niezależnie na dwóch zadeklarowanych osiach liczbowych. |
| `runtimeVersion` | string | Dokładne podane odwołanie do wersji środowiska uruchomieniowego w kombinacji, której składniki muszą być jednocześnie zgodne. |
| `runtimeVersions` | array | Podane pełne etykiety na osi wersji środowiska uruchomieniowego. |
| `satellites` | array | Elementy wokół węzła centralnego. |
| `scale` | string | Określa, czy wykres przedstawia oceny według poziomów, czy według punktów. |
| `scenarioName` | string | Dokładne odwołanie do jednego podanego scenariusza. |
| `scopeId` | string | Dokładne odwołanie do zakresu w drzewie dziedziczenia ustawień. |
| `scoreMax` | integer or number | Najwyższa możliwa ocena. |
| `seats` | integer | Rzeczywista liczba krzeseł przypisanych do jednego stołu w podanym układzie. |
| `secondOnly` | integer | Populacja należąca wyłącznie do drugiego zbioru w danym stanie pokrycia. |
| `selectedAdapter` | string | Dokładna wersja adaptera porównywana w różnych środowiskach uruchomieniowych. |
| `selectedClient` | string | Dokładna wersja klienta porównywana w różnych środowiskach uruchomieniowych. |
| `selectedId` | string | Dokładny identyfikator podanego rekordu, którego zmierzona zależność jest wyróżniona. |
| `selectedLabel` | string | Nagłówek nad stwierdzeniem powiązanym z wybranym rekordem. |
| `serviceDepth` | number | Podany zasięg strefy serwisowej mierzony w linii prostej na zewnątrz od krawędzi obrysu. |
| `settingId` | string | Dokładne odwołanie do jednego podanego ustawienia. |
| `settings` | array | Zidentyfikowane ustawienia z podanymi wartościami domyślnymi w zakresie głównym. |
| `settlementUnit` | string | Dokładna nazwa waluty krajowej używanej do porównywania kosztów rozliczenia. |
| `sharePercent` | number | Podany procentowy udział jednej części w całości. Wartość 1 oznacza 1%. |
| `shares` | integer | Podane pełne jednostki danej klasy udziałów zidentyfikowanego posiadacza. |
| `sizeUnit` | string | Podana wspólna jednostka rozmiaru elementów. |
| `shelf` | string | Dokładna etykieta półki, na którą trafia seria produktów. |
| `shelves` | array | Uporządkowane poziomy półek na planogramie sklepu. |
| `sideSeats` | integer | Liczba miejsc w każdym z dwóch bocznych bloków danego rzędu. |
| `slabThickness` | integer | Podana grubość materiału przedstawionego w przekroju mierzona w pionie. |
| `slackLabel` | string | Określenie wyliczonego czasu, o jaki może opóźnić się równoległy strumień prac bez zmiany daty zakończenia, np. Zapas czasu lub Rezerwa. |
| `spend` | number | Kwota wydana we wspólnej jednostce pieniężnej. |
| `spotRate` | number | Podana kwota w walucie krajowej na jednostkę waluty obcej w jednym scenariuszu kursu kasowego. |
| `stack` | integer | Pozycja stosu w poprzek sekcji ładunkowej, liczona od 1. |
| `stacks` | integer | Liczba miejsc na stosy w poprzek sekcji kontenerowej. |
| `stops` | array | Uporządkowane przystanki w podanym planie podróży. |
| `strands` | array | Podane odrębne identyfikatory ciągłych pasm splotu w początkowej kolejności. |
| `sheet` | object | Podane pierwotne wymiary płaskiego arkusza oraz dokładna wspólna jednostka przestrzenna. |
| `scores` | array | Oceny kandydata. |
| `scenarios` | array | Podane nazwane warunki działania lub alternatywne szeregi prognoz w zadeklarowanej kolejności. |
| `scope` | array | Podana wartość skumulowana do osiągnięcia na koniec każdego okresu na wykresie postępu prac. Może się zmieniać między okresami. |
| `scopeLabel` | string | Nagłówek określający skumulowany cel, do którego zbliża się ilość ukończonej pracy na wykresie postępu. |
| `samples` | array | Podane zidentyfikowane surowe obserwacje liczbowe z dokładną przynależnością do grup. |
| `sampleSize` | integer | Liczba niezależnych obserwacji ocenianych według jednej reguły wyrywkowej kontroli odbiorczej. |
| `section` | string | Sekcja, do której należy zadanie. |
| `sections` | array | Uporządkowane sekcje dokumentu lub fizycznego profilu, wraz z przeznaczeniem, zawartością lub zmierzoną geometrią. |
| `setupDuration` | integer or number | Podany czas trwania każdego przygotowania w zadeklarowanym modelu pracy powtarzalnej. |
| `segment` | integer | Określa, który ze stałych segmentów nazwanego modelu jest wyróżniony. |
| `segments` | array | Wycinki wykresu pierścieniowego, równorzędne sektory schematycznego koła, segmenty sumujących się wkładów lub zestawionych udziałów liczebności i wartości albo stałe segmenty populacji na krzywej adopcji. |
| `selectedIndex` | integer | Podany indeks dyskretnego wyniku lub próbki pokrycia, dla którego wyróżniono obliczenia. |
| `sensitivities` | array | Niepewne dane wejściowe w analizie wrażliwości zmieniającej jeden parametr naraz, każdy z testowanym niskim i wysokim ustawieniem oraz ich wynikami. |
| `series` | array | Nazwane ciągi wartości na wykresie, po jednej wartości na kategorię. |
| `sequences` | array | Podane zidentyfikowane pełne sekwencje symboli z zadeklarowanymi rolami i przesunięciami w źródle. |
| `sequence` | string | Dokładne podane symbole zadeklarowanej sekwencji z zachowaniem ich kolejności. |
| `shearStress` | number | Podana symetryczna składowa naprężenia stycznego wraz ze znakiem zgodnie z zadeklarowaną konwencją dla prostopadłych powierzchni. |
| `shearHeight` | integer | Podana wspólna wysokość granicy między bębenkiem a korpusem nad zadeklarowaną linią odniesienia podparcia przez klucz. |
| `serviceId` | string | Dokładne odwołanie do podanej usługi. |
| `services` | array | Usługi przedstawione jako karty lub wskazane na torach niedostępności. |
| `sessionCount` | integer | Całkowita liczba zmierzonych sesji rozpoczynających przeglądanie strony od góry. |
| `sets` | array | Nazwane zbiory przedstawione za pomocą granic przynależności lub wierszy przynależności oznaczonych kluczami. |
| `sides` | array | Strony porównania. |
| `sites` | array | Podane lokalizacje obiektów z atrybutami, takimi jak zmierzone wolumeny lub dokładne przedziały pracy i przesunięcia względem UTC. |
| `side` | string | Podana przynależność bierki do jednej ze stron w zadeklarowanej pozycji szachowej albo strona porównania w parach, do której należy element. |
| `slopes` | array | Zasoby gromadzące się na zboczach jednego wzgórza, każdy z ilością dodawaną w każdym okresie i głębokością krytyczną. |
| `slots` | array | Przedziały czasu wzdłuż bocznej krawędzi siatki kalendarza. |
| `softLabel` | string | Nagłówek określający miękkie elementy modelu dzielącego elementy na grupę twardą i miękką. |
| `solutions` | array | Podane proponowane rozwiązania przypisane do konkretnych szans. |
| `species` | string | Podany identyfikator obsługiwanego rodzaju cząstki. |
| `span` | object | Podany podzakres uporządkowanych okresów, określony dokładnymi nazwami `start` i `end`. |
| `standingPercent` | integer | Podany całkowity procent pierwotnego nienaruszonego stanu elementu zachowany do tej pory. Wartość 100 oznacza stan nienaruszony. |
| `spins` | array | Podane obsadzenia orbitalu według konwencji spinowej. |
| `spools` | array | Pozycje przedstawione jako szpulki nici, każda z podaną ilością pierwotną i pozostałą. |
| `standard` | string | Nazwany standard, reguła lub praktyka pozwalająca utrzymać efekt usprawnienia. |
| `stage` | string | Etap, na którym znajduje się element. |
| `stages` | array | Etapy procesu, cyklu, lejka lub ścieżki klienta. |
| `stageNames` | array | Podane tłumaczenia nagłówków stałych etapów modelu, w kolejności etapów. |
| `stations` | array | Podane nazwane stacje na schemacie podróży albo dokładne odwołania do stacji w kolejności przejazdu trasą. |
| `stackLabel` | string | Zawartość przeszukiwanego zbioru narysowanego jako stóg siana, np. Sprawdzone płatności kartą. |
| `stitchCount` | integer | Podana liczba pozycji oczek w przyciętym fragmencie każdego zadeklarowanego rządka dzianiny. |
| `start` | integer or number or string | Początek zakresu podany jako data w pierwotnym zapisie, granica liczbowa lub całkowity indeks pozycji. |
| `startCount` | integer | Liczba jednostek pierwotnej zamkniętej kohorty docierających do pierwszego punktu kontroli. |
| `startLabel` | string | Nazwa miejsca rozpoczęcia trasy, odpowiadająca osiąganemu na końcu `outcome`. |
| `stateCode` | string | Dokładny dwuliterowy kod stanu w zadeklarowanym atlasie geograficznym. |
| `startMinute` | integer | Minuta czasu lokalnego liczona od północy, w której rozpoczyna się cykliczny przedział pracy. |
| `startPercent` | number | Wartość początkowa podanej granicy w punktach procentowych. Wartość 1 oznacza 1%. |
| `states` | array | Zadeklarowane stany automatu lub kohorty klasyfikowanej w parach. |
| `stats` | array | Statystyki uzupełniające. |
| `status` | string | Tekst informujący o stanie. |
| `statusLabel` | string | Nagłówek nad kolumną stanu. |
| `staves` | array | Ocenione czynniki przedstawione jako klepki beczki o wysokościach odpowiadających ocenom. Najkrótsza klepka wyznacza poziom, do którego można napełnić beczkę. |
| `steps` | array | Kroki procesu. |
| `systems` | array | Systemy, zasoby lub zakresy odpowiedzialności, do których przyznano dostęp, każdy z podaną całkowitą liczbą uprawnionych osób. |
| `stones` | array | Podane zidentyfikowane czarne lub białe kamienie na dokładnych przecięciach linii pełnej skończonej planszy. |
| `strategies` | array | Proponowane działania z dokładnymi odwołaniami do łączonych przez nie czynników. |
| `safetyStock` | integer or number | Podana wielkość rezerwy utrzymywanej w chwili przyjęcia dostawy w zadeklarowanym modelu zapasów. |
| `strengths` | object | Ćwiartka mocnych stron. |
| `strings` | array | Kompletny uporządkowany zestaw strun instrumentu z podanym stanem każdej struny jako dociśniętej, pustej lub wytłumionej. |
| `submittedCount` | integer | Wielkość pierwotnej kohorty rozpoczynającej podany proces oceny. |
| `sunElevation` | number | Podany kąt wzniesienia Słońca nad horyzontem w stopniach, w płaszczyźnie prostopadłej do ściany. |
| `supplier` | string | Dokładny identyfikator dostawcy wspólny dla różnych kategorii wydatków. |
| `supplierId` | string | Dokładne odwołanie do dostawcy pierwotnie przypisanego do zadania. |
| `suppliers` | array | Podani zidentyfikowani dostawcy w zadeklarowanym modelu pokrycia jeden do jednego. |
| `supportedCombinations` | array | Podana pełna lista dozwolonych kombinacji konkretnych wersji, które mogą działać jednocześnie. |
| `swingLength` | integer | Podany promień zasięgu panelu na zawiasach w zadeklarowanym zakresie obrotu. |
| `tables` | array | Stoły o dokładnych współrzędnych wraz z obrysami i liczbą krzeseł w zadeklarowanym układzie pomieszczenia. |
| `taktSeconds` | number | Liczba dostępnych sekund produkcji na wymaganą jednostkę. |
| `targetDate` | string | Podana data docelowa niezależnie wyznaczonego kamienia milowego. |
| `tariffPeriods` | array | Przylegające do siebie przedziały czasu z dokładnymi podanymi cenami jednostkowymi w obrębie jednej doby. |
| `thickness` | number | Podana grubość materiału lub głębokość konstrukcji w kierunku promieniowym w zadeklarowanej jednostce przestrzennej. |
| `threshold` | integer | Podany próg liczbowy określający granicę rozkładu lub zatwierdzenia. |
| `timing` | object | Kompletne czasy trwania wraz ze wspólną jednostką. |
| `thresholds` | array | Podane uporządkowane granice wynikające z zasad stosowanych do klasyfikacji zmierzonych stanów. |
| `tiersHigh` | integer | Maksymalna liczba warstw kontenerów, które można ustawić jedna na drugiej. |
| `time` | number | Czas obserwacji lub zdarzenia na wspólnej, jawnie zadeklarowanej osi czasu. |
| `tooCheap` | number | Odsetek ankietowanych, którzy uważają daną cenę za zbyt niską. |
| `tooExpensive` | number | Odsetek ankietowanych, którzy uważają daną cenę za zbyt wysoką. |
| `topHeight` | integer | Podana wysokość górnej krawędzi pionowego wyświetlacza. |
| `tradedUnits` | integer | Podany wolumen transakcji podczas obserwowanej sesji rynkowej. |
| `transientRate` | number | Wkład netto przypadający na pokój sprzedany gościom indywidualnym. |
| `turns` | integer | Podana liczba pełnych obrotów w modelu geometrycznym. |
| `variantCount` | integer | Łączna zaobserwowana liczba uczestników grupy z badanym wariantem w eksperymencie. |
| `variantSuccesses` | integer | Zaobserwowane konwersje w grupie z badanym wariantem. |
| `versions` | array | Podane wersje sprzętu lub oprogramowania z dokładnymi granicami okresu wsparcia. |
| `verticalRise` | integer | Podany przyrost wysokości na jednym odcinku pochylni. |
| `viewpoints` | array | Podane pozycje obserwatorów na przekroju przedstawiającym linie widzenia. |
| `volatility` | number | Odchylenie standardowe stóp zwrotu w procentach dla tego samego horyzontu czasowego. |
| `volumeDivisor` | number | Podana objętość paczki na jednostkę masy gabarytowej zgodnie z zadeklarowaną zasadą wysyłki. |
| `voteWeight` | integer | Całkowita waga głosu, którą dysponuje wymieniona z nazwy osoba zatwierdzająca. |
| `walkSeconds` | number | Czas przejścia operatora w sekundach po wykonaniu bieżącego kroku. |
| `warpEnds` | array | Uporządkowane zidentyfikowane podłużne nitki osnowy w podanym lokalnym planie splotu. |
| `watts` | number | Zadeklarowane obciążenie elektryczne przyjmowane do planowania, w watach. |
| `weftPicks` | array | Uporządkowane zidentyfikowane poprzeczne przejścia nici wątku w podanym lokalnym planie splotu. |
| `subcauses` | array | Czynniki wpływające na daną przyczynę, umieszczone poziom niżej w analizie przyczynowo-skutkowej. Każdy wyjaśnia, dlaczego występuje ta przyczyna. |
| `subject` | object | Przedmiot opisu lub oceny. |
| `subjectLabel` | string | Nagłówek nad wspólnym przedmiotem analizy. |
| `peerLabel` | string | Nazwa grupy odniesienia, z którą porównuje się obiekt analizy. |
| `subtext` | string | Wiersz tekstu pod tytułem diagramu. |
| `suffix` | string | Jednostka lub oznaczenie rzędu wielkości po liczbie. |
| `support` | string | Wewnętrzny proces lub system wspierający świadczenie usługi na danym etapie ścieżki klienta. |
| `supportEnd` | string | Data zakończenia zadeklarowanego wsparcia danej wersji. Tego dnia nie wlicza się do okresu wsparcia. |
| `supportLabel` | string | Przetłumaczona nazwa grupy działań wspierających w łańcuchu wartości, podana z tłumaczeniami tytułów bloków. |
| `supports` | array | Nazwane źródła, od których zależy jeden obiekt, każde z podaną wielkością i informacją, czy jest nadal dostępne, zagrożone czy utracone. |
| `supportActivities` | array | Działania wspierające w łańcuchu wartości ułożone od góry stosu do dołu, każde z tytułem i podanym udziałem. |
| `symbols` | array | Dokładne podane definicje tokenów dosłownych lub odwołań do symboli nieterminalnych traktowanych jako niepodzielne identyfikatory w gramatyce tokenów. |
| `targetLabel` | string | Nazwa podanych wartości docelowych lub planowanych, np. obok celu na wskaźniku albo nad kolumną planu. |
| `targetLevel` | string | Dokładna nazwa podanego poziomu, który ma osiągnąć element. |
| `targetPeriod` | string | Dokładna podana kategoria, do której należy zakończyć pracę, zaznaczona w poprzek wykresu. |
| `system` | object | System przedstawiony na diagramie kontekstowym. |
| `target` | integer or number | Podana wielkość odniesienia dla zmierzonej wartości. |
| `targetPercent` | number | Podany docelowy procent przedziału czasu, gdzie wartość `99.9` w formacie JSON oznacza 99,9%. Brakująca do 100 część stanowi dopuszczalny margines. |
| `tieBreak` | string | Jawna reguła pierwszeństwa w przypadku dokładnie równych reszt wyliczonych przy podziale. |
| `teeth` | integer | Podana rzeczywista liczba zębów koła zębatego. |
| `tags` | array | Etykiety w kształcie kapsułek na elemencie. |
| `takeaways` | array | Ponumerowane wnioski. |
| `tasks` | array | Zadania z listy kontrolnej, macierzy lub harmonogramu albo nazwane strumienie prac z podanymi szacunkowymi czasami zakończenia. |
| `terms` | array | Składniki podanego wyrażenia lub równania w kolejności czytania oryginału. |
| `text` | string | Tekst komórki lub uwagi. |
| `thought` | string | Myśl danej osoby na określonym etapie ścieżki klienta. |
| `threats` | object | Ćwiartka zagrożeń. |
| `tier` | integer | Określa, który poziom jest wyróżniony. |
| `tierName` | string | Nazwa podanego poziomu w zestawieniu, do którego należy oferta. |
| `timeUnit` | string | Nazwana wspólna jednostka czasu dla wielkości w modelu czasowym. |
| `timeToPlateau` | string | Podany czas do osiągnięcia przez pozycję poziomu powszechnego produktywnego wykorzystania, wybrany ze stałej skali. |
| `timeToPlateauLabel` | string | Podany przetłumaczony nagłówek legendy czasu do osiągnięcia stabilnego poziomu produktywności, wraz z przetłumaczonymi nazwami etapów. |
| `timeReference` | string | Podany wspólny punkt odniesienia dla współrzędnych czasowych zmierzonych zdarzeń lub przedziałów obserwacji. |
| `timeRange` | object | Podany przedział czasu wybrany na zadeklarowanej wspólnej osi czasu. Początek i koniec określają współrzędne liczbowe tej osi lub dokładne daty kalendarzowe. |
| `timers` | array | Podane przedziały czasomierzy powiązane z dokładnymi odwołaniami do wiadomości. |
| `tiers` | array | Progi cenowe. |
| `tiles` | array | Części mapy drzewa o proporcjonalnej powierzchni, każda ze wskazaniem swojej grupy. |
| `title` | string | Nagłówek karty, bloku lub całego diagramu. |
| `to` | string | Dokładny identyfikator rekordu docelowego dla relacji lub zadeklarowanej operacji. |
| `todayDoor` | integer | Numer pozycji odliczania przypadającej na bieżący dzień, liczony od 1. |
| `toCardinality` | string | Liczba wystąpień encji `to` uczestniczących w relacji. |
| `tone` | string | Kolor elementu niosący określone znaczenie. |
| `topLeft` | string | Etykieta lewej górnej ćwiartki. |
| `topRight` | string | Etykieta prawej górnej ćwiartki. |
| `tools` | array | Funkcje przedstawione jako narzędzia jednego przyrządu wielofunkcyjnego, każde otwarte w stopniu odpowiadającym podanej skali wykorzystania. |
| `topic` | string | Główny temat mapy myśli. |
| `topic` | string | Kanał, w którym producent publikuje lub z którego czyta odbiorca, wyświetlany na linii połączenia. |
| `totalCount` | integer | Podana całkowita liczba elementów przeszukiwanego zbioru. |
| `totalLabel` | string | Etykieta wyliczonej sumy. |
| `touchpoints` | array | Miejsca kontaktu osoby z produktem na danym etapie jej ścieżki. |
| `tracks` | array | Równoległe tory kroków. |
| `trackedCount` | integer | Podana całkowita liczebność śledzonej grupy na danym poziomie. |
| `trackedLabel` | string | Nazwa grupy, której udział jest śledzony na kolejnych poziomach. |
| `traits` | array | Cechy wymienione dla jednej ze stron. |
| `turn` | string | Podana strona, która ma wykonać ruch w zadeklarowanej pozycji na skończonej planszy. |
| `turnLabel` | string | Nagłówek określający podaną wartość `turn`, czyli stronę, której zegar obecnie odmierza czas lub która wykonuje ruch, np. Ich ruch. |
| `transitions` | array | Przejścia między stanami, każde od jednego dokładnego identyfikatora stanu do drugiego, z liczebnościami dla dopasowanej kohorty. |
| `unalignedLabel` | string | Znaczenie oznaczenia braku dopasowania w legendzie, np. Brak zgodności w języku żądania. |
| `unavailable` | integer | Podane pełne jednostki `capacity` danego członka niedostępne w tym okresie, np. dni urlopu. |
| `unavailableLabel` | string | Nagłówek określający niedostępne jednostki zdolności wykonawczej, np. Urlop. |
| `uncapturedLabel` | string | Opis zliczonych obserwacji poniżej najniższej podanej ceny lub wartości progowej, nieobjętych żadnym poziomem, np. Poza zasięgiem cenowym. |
| `unknownLabel` | string | Wyświetlana etykieta obserwacji niedostępnych lub nieokreślonych, odróżniająca je od znanej wartości zerowej. |
| `unions` | array | Podane związki rodziców z dokładnym wskazaniem przypisanych do nich dzieci. |
| `unit` | string | Jednostka wartości. |
| `uniformLoad` | number | Podana dodatnia wielkość obciążenia równomiernie rozłożonego na modelowanym przęśle. |
| `unitDuration` | integer or number | Podany czas przetwarzania jednej pełnej jednostki w zadeklarowanym modelu pracy. |
| `unitValue` | number | Podana wielkość reprezentowana przez jeden zliczany znacznik jednostki, np. żeton, symbol lub blok. Ma ten sam przedrostek i rząd wielkości co wartości, które dzieli bez reszty. |
| `utilizationLabel` | string | Nagłówek określający obliczony i zaokrąglony udział wykorzystywanej lub aktywnej części podanej zdolności, np. W użyciu po zaokrągleniu. |
| `unitPrice` | integer or number | Podana nieujemna kwota naliczana za jednostkę w danym przedziale zużycia lub w liniowym modelu kosztów. |
| `variableCost` | integer | Podany nieujemny koszt zmienny na jednostkę, wyrażony w pełnych podjednostkach waluty dla zadeklarowanego modelu kosztów. |
| `value` | integer or number or string | Wielkość przedstawiona jako liczba lub liczba pełnych jednostek przy rysowaniu w skali bądź jako tekst przy wyświetlaniu w oryginalnym zapisie. |
| `viewportHeight` | integer | Podana początkowa wysokość obszaru strony widocznego bez przewijania, w pikselach. |
| `valueLabel` | string | Nagłówek nad wartościami określający np. znaczenie rozmiaru bąbelka lub rzeczywisty zakres prognozy. |
| `values` | array | Po jednej wartości na kolumnę, opcję, kategorię lub próbkę o określonym indeksie. |
| `variables` | array | Uporządkowane podane definicje wejść logicznych. |
| `verdict` | string | Wniosek wynikający z oceny. |
| `vertices` | array | Podane uporządkowane wierzchołki wielokąta płaskiego w zadeklarowanym układzie współrzędnych. |
| `via` | string | Sposób, w jaki żądanie dociera z poprzedniego węzła do bieżącego. Na połączeniu wyświetla się protokół lub czas. |
| `vitalStatus` | string | Podana informacja, czy osoba żyje, czy zmarła, niezależna od braku informacji o datach. |
| `wait` | integer or number | Podany czas oczekiwania od zakończenia poprzedniej czynności do rozpoczęcia bieżącej, we wspólnej jednostce czynności. |
| `wholeLabel` | string | Nagłówek określający podaną całość przedstawioną na tle mniejszej wielkości, np. Wszystkie źródła danych. |
| `weakPeriod` | string | Dokładna nazwa podanego okresu, którego dodana warstwa jest niestabilna, zaznaczona w obrębie nagromadzonych warstw. |
| `weaknesses` | object | Ćwiartka słabych stron. |
| `weight` | integer | Podany całkowitoliczbowy udział procentowy kryterium w sumie ważonej. |
| `weights` | array | Nazwane wielkości w podanych miejscach płaszczyzny dwuosiowej. Każda przesuwa obliczony środek ważony proporcjonalnie do swojej wartości. |
| `weekdays` | array | Siedem podanych nazw dni tygodnia wyświetlanych w kolejności od poniedziałku do niedzieli. |
| `weekdayIndex` | integer | Indeks od zera do sześciu w zadeklarowanym ciągu dni od poniedziałku do niedzieli. |
| `words` | array | Dokładne podane wystąpienia słów w kolejności źródłowej. Zadeklarowane role gramatyczne i odwołania do powiązań składniowych są obecne tylko wtedy, gdy model ich używa. |
| `winner` | string | Dokładne odwołanie do zawodnika dla podanego wyniku pojedynku. |
| `winnerScore` | string | Podany wynik zwycięzcy jednego pojedynku wyświetlany w pierwotnym zapisie. |
| `workingDaysDue` | integer | Podana liczba dni spełniających kryteria, które należy odliczyć po otrzymaniu. |
| `workingWeekdays` | array | Podane numery porządkowe dni tygodnia zwykle uznawanych w kalendarzu za robocze. |
| `workstreamId` | string | Dokładne odwołanie do podanego strumienia prac. |
| `x` | integer or number or string | Składowa położenia lub przemieszczenia na osi poziomej, podana jako nazwany poziom albo liczba przy rysowaniu w skali. |
| `voltage` | integer or number | Podana różnica potencjałów elektrycznych wyrażona w zadeklarowanych woltach. |
| `width` | integer or number | Podany wymiar poziomy kształtu przestrzennego lub wyrenderowanego pola wiersza w zadeklarowanej jednostce współrzędnych. |
| `workstreams` | array | Zidentyfikowane równoległe prace z podanym harmonogramem przechodzącym przez uporządkowane lokalizacje. |
| `xLower` | integer | Podana dolna granica pozioma obszaru reguły na dwóch osiach. |
| `xUpper` | integer | Podana górna granica pozioma obszaru reguły na dwóch osiach. |
| `yearIndex` | integer | Numer roku od daty inwestycji liczony od 1. |
| `yLower` | integer | Podana dolna granica pionowa obszaru reguły na dwóch osiach. |
| `yUpper` | integer | Podana górna granica pionowa obszaru reguły na dwóch osiach. |
| `zIndex` | integer | Podany całkowity poziom warstwy CSS różny od auto, określony w nadrzędnym kontekście stosu pozycjonowanego pola. |
| `treadDepth` | integer or number | Podana pozioma głębokość każdej stopnicy w zadeklarowanym biegu schodów. |
| `top` | integer or number | Podane odsunięcie od górnej granicy źródła w zadeklarowanej jednostce współrzędnych. |
| `waypoints` | array | Podane zidentyfikowane współrzędne przestrzenne albo uporządkowane dokładne odwołania do nich zgodne z zadeklarowaną specyfikacją trasy. |
| `xAxis` | object | Oś pozioma. |
| `xReversed` | boolean | Wartości na osi poziomej rosną w lewo, jak w klasycznej macierzy wzrostu i udziału w rynku. Dane i ich znaczenie pozostają bez zmian. |
| `xSplit` | number | Miejsce przecięcia linii podziału z osią poziomą wyrażone w wartościach tej osi. |
| `y` | integer or number or string | Składowa położenia lub przemieszczenia na osi pionowej, podana jako nazwany poziom albo liczba przy rysowaniu w skali. |
| `yAxis` | object | Oś pionowa. |
| `zones` | array | Podane nazwane zakresy zaznaczone cieniowaniem na skali liczbowej. |
| `zone` | object | Jeden podany właściwy zakres na skali liczbowej, ani za niski, ani za wysoki, z etykietą oraz granicami `start` i `end`. |
| `ySplit` | number | Miejsce przecięcia linii podziału z osią pionową wyrażone w wartościach tej osi. |
| `lowerQuartile` | number | Podany 25. percentyl rozkładu. |
| `median` | number | Podana wartość środkowa rozkładu. |
| `upperQuartile` | number | Podany 75. percentyl rozkładu. |
| `upperMultiple` | number | Podana najwyższa wartość przedziału oszacowania w kamieniu milowym jako wielokrotność wartości końcowej lub odniesienia. |
| `lowerMultiple` | number | Podana najniższa wartość przedziału oszacowania w kamieniu milowym jako wielokrotność wartości końcowej lub odniesienia. |
| `estimateMultiple` | number | Podane oszacowanie w kamieniu milowym jako wielokrotność wartości końcowej lub odniesienia. |
| `conditions` | array | Uporządkowane nazwy warunków logicznych. |
| `rules` | array | Rozłączne przypadki decyzyjne z testami i podanym działaniem. |
| `tests` | array | Po jednym wymaganiu tak, nie lub dowolnie na każdy uporządkowany warunek logiczny. |
| `sources` | array | Uporządkowane nazwy źródeł zmierzonych przepływów. |
| `destinations` | array | Uporządkowane nazwy miejsc docelowych zmierzonych przepływów. |
| `year` | string | Rok, którego dotyczy wpis. |
| `roles` | array | Nazwane role określające odpowiedzialność w macierzy RACI. |
| `assignments` | array | Podane litery odpowiedzialności w zadeklarowanej kolejności ról albo podane wyjścia logiczne przypisane dokładnym kombinacjom bitów wejściowych. |
| `operator` | string | Jedna podana operacja, czyli bramka logiczna albo sposób łączenia czynników w węźle drzewa czynników. Dostępne są mnożenie, dodawanie, odejmowanie i dzielenie, a liść nie ma operacji. |
| `outputLabel` | string | Nazwa obliczonego wyjścia bramki logicznej. |
| `axes` | array | Uporządkowane wymiary liczbowe z podanymi skalami. |
| `driving` | array | Podane siły wspierające określoną zmianę. |
| `restraining` | array | Podane siły przeciwstawiające się określonej zmianie. |
| `drivingLabel` | string | Nagłówek po stronie sił wspierających daną zmianę. |
| `restrainingLabel` | string | Nagłówek po stronie sił przeciwstawiających się danej zmianie. |
| `strength` | integer | Podana całkowitoliczbowa siła oddziaływania lub relacji na zadeklarowanej skali porządkowej. |
| `strengthLevels` | array | Podane nazwy siły na skali porządkowej od najsłabszej. |
| `placed` | boolean | Określa, czy podana część całości znajduje się na miejscu, czy jej brakuje. |
| `placedLabel` | string | Nazwa stanu części znajdujących się na miejscu, wyświetlana w legendzie. |
| `missingLabel` | string | Nazwa stanu brakujących części, wyświetlana w legendzie. |
| `placedCount` | integer | Podana całkowita liczba elementów grupy znajdujących się na miejscu. |
| `missingCount` | integer | Podana całkowita liczba elementów grupy, których nadal brakuje. |
| `missed` | integer | Podana całkowita liczba elementów grupy, które nie zdążyły przed upływem terminu granicznego. |
| `missedLabel` | string | Nazwa stanu elementów, które nie zdążyły przed upływem terminu granicznego, np. Statek odpłynął. |
| `shipped` | integer | Podana całkowita liczba elementów grupy, które zdążyły przed upływem terminu granicznego. |
| `shippedLabel` | string | Nazwa stanu elementów, które zdążyły przed upływem terminu granicznego, np. W wydaniu. |
| `doneLabel` | string | Nazwa stanu ukończonych kroków, wyświetlana w legendzie. |
| `pendingLabel` | string | Nazwa stanu nadal otwartych kroków, wyświetlana w legendzie. |
| `currentMember` | string | Dokładna nazwa podanego członka, na którego przypada teraz kolej w rotacji. |
| `availableLabel` | string | Nazwa stanu członków gotowych do działania w swojej kolejce, wyświetlana w legendzie. |
| `awayLabel` | string | Nazwa stanu członków nieobecnych w swojej kolejce, wyświetlana w legendzie. |
| `threat` | string | Podane zagrożenie napotykające na swojej drodze kolejne zabezpieczenia. |
| `loss` | string | Podana szkoda powstająca po pokonaniu przez zagrożenie wszystkich zabezpieczeń. |
| `lostLabel` | string | Nagłówek określający zebrane w jednym miejscu jednostki wypadające z lejka między etapami, np. Odfiltrowani lub Niezatrudnieni. |
| `lossAmount` | number | Podana strata pieniężna lub inna porównywalna strata związana z jednym zdarzeniem. |
| `hazard` | object | Podane źródło potencjalnej szkody w analizie metodą muszki. |
| `topEvent` | object | Podana utrata kontroli nad zagrożeniem, odrębna od jej ewentualnych skutków. |
| `consequences` | array | Podane potencjalne skutki zdarzenia polegającego na utracie kontroli. |
| `barriers` | array | Podane zabezpieczenia zapobiegawcze lub naprawcze przypisane konkretnym ścieżkom przyczyn lub skutków. |
| `path` | string | Dokładny identyfikator ścieżki przyczyn lub skutków, do której należy bariera. |
| `times` | array | Podane ściśle rosnące granice czasowe. Sąsiednie granice wyznaczają każdy przedział obserwacji sygnału. |
| `trajectories` | array | Podane pełne ścieżki kohorty przez wszystkie nazwane etapy, z zachowaniem dokładnej przynależności do węzłów i liczebności na całej ścieżce. |
| `vectors` | array | Podane nazwane składowe kartezjańskie jednej wspólnej wielkości wraz ze znakami, rysowane w jednej skali euklidesowej. |
| `flows` | array | Podane przepływy materiału między gromadzonymi zasobami a jawnie określonymi granicami modelu, każdy identyfikowany przez zawór regulujący natężenie przepływu. |
| `polarity` | string | Podany dodatni lub ujemny wpływ przyczynowy. Gdy źródło się zmienia, cel zmienia się w tym samym lub przeciwnym kierunku przy stałych pozostałych wpływach. |
| `windowSize` | integer | Podana liczba kolejnych obserwacji uwzględnianych w obliczeniu za ostatni okres. |
| `window` | string | Podany wspólny zakres obserwacji lub przedział czasu dla zmierzonych wymian między równorzędnymi uczestnikami. |
| `windowDays` | integer | Podana długość przedziału czasu w pełnych dniach, dla którego obowiązuje cel lub dopuszczalny margines. |
| `terminals` | array | Podane nazwane zaciski elektryczne sieci rezystorów. |
| `triangles` | array | Podane trójkąty siatki, każdy określony trzema dokładnymi odwołaniami do węzłów. |
| `resistors` | array | Podane zidentyfikowane elementy o dodatniej rezystancji i zadeklarowane obsługiwane role tych elementów w sieci. |
| `focalLength` | integer or number | Podana ogniskowa lub odległość płaszczyzny rzutowania w zadeklarowanym idealnym modelu optycznym, we wspólnej jednostce przestrzennej. |
| `objectDistance` | number | Podana odległość przedmiotu od płaszczyzny optycznej idealnej cienkiej soczewki. |
| `objectHeight` | number | Podana wysokość przedmiotu nad osią optyczną we wspólnej jednostce przestrzennej modelu soczewki. |
| `exons` | array | Podane przedziały genomowe eksonów lub dokładne uporządkowane odwołania transkryptu do tych przedziałów. |
| `transcripts` | array | Podane kompletne izoformy z dokładnie określonym zestawem eksonów i ich kolejnością. |
| `strand` | string | Podany kierunek transkrypcji w genomie, dodatni lub ujemny, w jawnie zadeklarowanej konwencji współrzędnych. |
| `pressure` | integer or number | Podane ciśnienie w stanie termodynamicznym. |
| `pressureUnit` | string | Dokładna zadeklarowana jednostka ciśnienia stanu. |
| `volume` | integer or number | Podana objętość fizyczna. |
| `volumeUnit` | string | Dokładna zadeklarowana jednostka objętości fizycznej. |
| `compressionRatio` | integer or number | Podany stosunek początkowej objętości gazu do końcowej podczas sprężania. |
| `heatPressureRatio` | integer or number | Podany stosunek ciśnienia po zadeklarowanym doprowadzeniu ciepła przy stałej objętości do ciśnienia przed doprowadzeniem ciepła. |
| `policies` | array | Podane alternatywne fragmenty zasad przebiegu procesu. |
| `activity` | object | Podane pojedyncze aktywne zadanie. |
| `completion` | object | Podane zadanie wykonywane w następnej kolejności przy zwykłym przebiegu procesu. |
| `handler` | object | Podane zadanie obsługi zdarzenia wykonywane warunkowo. |
| `cancelActivity` | boolean | Określa, czy zadeklarowane zdarzenie dołączone do czynności kończy tę czynność. |
| `pallet` | object | Podany prostokątny obrys użytecznej powierzchni podparcia. |
| `cartons` | array | Podane zidentyfikowane prostokątne opakowania w jednej warstwie, wraz z pierwotnymi wymiarami, położeniem na płaszczyźnie i orientacją. |
| `parameter` | number | Podany bezwymiarowy parametr zadeklarowanej konstrukcji krzywej. |
| `samplingRate` | integer or number | Podana stała liczba próbek na jednostkę czasu. |
| `frequency` | integer or number | Podana liczba cykli na jednostkę czasu. |
| `signals` | array | Podane zidentyfikowane modele sygnałów opisane analitycznie. |
| `density` | integer or number | Podana masa na jednostkę objętości zadeklarowanego materiału jednorodnego. |
| `densityUnit` | string | Dokładna zadeklarowana jednostka masy na jednostkę objętości. |
| `baseline` | integer or number | Podana odległość między środkami optycznymi kamer w zadeklarowanym modelu stereoskopowym. |
| `backlog` | object | Podany etap oczekiwania przed ograniczeniem, wraz z etykietą i całkowitą liczbą oczekujących elementów. |
| `constraint` | object | Podane ograniczenie, przez które przechodzi kolejka, wraz z etykietą i przepustowością na zadeklarowaną jednostkę czasu. |
| `passed` | object | Podany etap osiągany przez elementy po pokonaniu ograniczenia, wraz z etykietą i całkowitą liczbą elementów, które przeszły dalej. |
| `closed` | boolean | Określa, czy podany kanał jest obecnie zamknięty i w związku z tym nie ma w nim przepływu. |
| `tubes` | array | Naczynia w jednym statywie, każde wypełnione do poziomu odpowiadającego podanej wartości względem własnego celu. |
| `concluded` | boolean | Określa, czy podana próba lub program już się zakończyły, czy nadal trwają. |
| `concludedLabel` | string | Nazwa stanu zakończenia zgodna ze sformułowaniem w żądaniu, podawana, gdy zakończył się dowolny element. |
| `controls` | array | Nazwane zabezpieczenia podtrzymujące jeden obiekt, każde z informacją, czy jest nienaruszone, czy przecięte. |

## Opcje

| Nazwa | Typ | Znaczenie |
| --- | --- | --- |
| `accent` | color | Jeden kolor akcentu uzupełniany przez motyw. |
| `accents` | colors | Kolory akcentów uzupełniane przez motyw, po jednym na stronę lub serię. |
| `alignment` | choice | Wspólna opcja wyrównania tekstu. |
| `avatarShape` | choice | Wspólna opcja kształtu awatara. |
| `borderWeight` | choice | Wspólna opcja grubości obramowania karty. |
| `cardFill` | choice | Wspólna opcja wypełnienia karty. |
| `cardShape` | choice | Wspólna opcja promienia zaokrąglenia narożników karty. |
| `colors` | choice | Wspólna opcja jednego akcentu lub osobnego koloru każdego elementu. |
| `columns` | number | Wspólna opcja liczby kolumn siatki. |
| `finish` | choice | Wspólna opcja materiału. |
| `iconPaint` | choice | Wspólna opcja wypełnienia ikony. |
| `iconShape` | choice | Wspólna opcja kształtu plakietki z ikoną. |
| `iconShell` | boolean | Wspólna opcja białego tła wokół plakietki z ikoną. |
| `iconSize` | choice | Wspólna opcja rozmiaru plakietki z ikoną. |
| `lineStyle` | choice | Wspólna opcja wzoru kreskowania łącznika. |
| `lineWeight` | choice | Wspólna opcja grubości linii. |
| `markerKind` | choice | Wspólna opcja znacznika kamienia milowego. |
| `markerSize` | choice | Wspólna opcja rozmiaru znacznika kamienia milowego. |
| `palette` | colors | Wspólna opcja palety stylu. |
| `shadow` | choice | Wspólna opcja cienia karty. |
| `spacing` | choice | Wspólna opcja odstępów. |
| `totals` | boolean | Określa, czy wyświetlać wyliczone sumy. |
| `typography` | choice | Wspólna opcja skali typograficznej. |
