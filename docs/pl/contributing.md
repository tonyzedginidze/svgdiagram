# Współtworzenie projektu svgdiagram

[Główny przewodnik](../pl.md) · [Nazwy pól i opcji](./vocabulary.md) · [Przewodnik po angielsku](../../CONTRIBUTING.md)

Zapraszamy do współpracy. Szczególnie przydadzą się nowe szablony diagramów, ulepszenia układu i poprawki błędów.

## Przygotowanie środowiska programistycznego

Do instalacji użyj Node.js 22 lub nowszej wersji. Program działa też w Node.js 20.6+ i Bun, ale przy ścisłym sprawdzaniu wersji środowiska przez npm jedna z zależności wymaga Node.js 22.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram
npm install
npm run test:quick
```

Przy codziennych zmianach polecenie szybkiego sprawdzania buduje projekt oraz sprawdza katalogi, SDK, CLI i serwer MCP. Aby uruchomić cały zestaw testów, wykonaj kolejno `npm run build` i `npm test`. Testy renderują także wszystkie przetłumaczone przykłady, korzystając z maksymalnie dwóch procesów roboczych, i pokazują postęp dla każdego języka.

Opiekunowie projektu mogą użyć `npm run release:prepare`, aby jednorazowo zbudować i spakować projekt, a następnie przeprowadzić wszystkie testy na rozpakowanych plikach. Zweryfikowane archiwum i jego suma kontrolna SHA-256 trafiają do `releases/`. Użyj `npm run release:publish -- --dry-run`, aby sprawdzić przebieg wysyłania. Polecenie `npm run release:publish` sprawdza sumę kontrolną i publikuje to samo archiwum. Po każdej zmianie przygotuj pakiet ponownie.

Używaj wersji React i React DOM z tej samej serii wydań. Przed aktualizacją oprócz testów w Node wykonaj `NODE_ENV=production bun test test/oss.test.mjs`. W środowisku Bun 1.3.8 w trybie produkcyjnym nie udało się załadować React DOM 19.3.1. Sprawdziliśmy wersję 19.2.9 w Bun 1.3.8 i 1.3.14.

## Dodawanie nowego szablonu diagramu

Każdy szablon ma osobny katalog `library/<id>/`.

```text
library/<id>/
  design.json        # metadane id, title, description, usageNote, categories, sourceFile
  <id>.jsx           # komponent React odpowiedzialny za układ SVG, importujący z "svgdiagram-ai/kit"
  stable.js          # responseSchema, validate(), systemInstruction, options, render()
  fixtures/
    canonical.json   # podstawowy działający przykład wyświetlany przez `node bin/svgdiagram.js design <id>`
    minimum.json     # najmniejsza dopuszczalna liczba elementów
    maximum.json     # największa dopuszczalna liczba elementów (wypełnia każde pole schematu)
    long-words.json  # test obciążeniowy dla długich, niepodzielnych ciągów znaków
    uneven.json      # etykiety o różnej długości dla poszczególnych elementów
    unicode.json     # litery alfabetu łacińskiego ze znakami diakrytycznymi
```

### Zasady obowiązujące wszystkie szablony

1. **Importuj tylko z `"react"`, `"svgdiagram-ai/kit"` i plików w tym samym katalogu.** Nigdy nie importuj z wewnętrznych ścieżek `src/` ani z modułów pobieranych z sieci.
2. **Używaj wspólnych nazw pól i opcji z [`docs/vocabulary.md`](./vocabulary.md).**
3. **Zadbaj o możliwość pomiaru tekstu i o to, by napisy na siebie nie nachodziły.** Zamiast zgadywać szerokość pól, mierz etykiety za pomocą `measureText` / `wrapLines` z `svgdiagram-ai/kit`.
4. **Obsługuj jasny i ciemny motyw oraz wszystkie 4 dołączone kroje pisma.** Pobieraj kolory z `useTheme()` zamiast wpisywać na stałe wartości szesnastkowe odpowiednie tylko dla jasnego motywu.
5. **Odrzucaj wszystkie nieprawidłowe dane wejściowe.** Każde naruszenie reguł `responseSchema` (`maxLength`, `minItems`, `maxItems`, `required`, `enum` lub ograniczeń liczbowych) musi powodować zgłoszenie wyjątku w `validate()`.

### Lokalizowanie nowego szablonu

Podstawowy zestaw danych testowych zawiera przykład po angielsku. Dla każdego innego języka z `src/library/diagram-languages.js` dodaj ID szablonu do poniższych plików w `src/library/`. Każdy zlokalizowany indeks tytułów i plik przykładów musi zawierać dokładnie te same ID co lista opublikowanych szablonów.

- Umieść nazwę szablonu w `titles/<tag>.js`, a opis i wskazówki dotyczące użycia w `descriptions/<tag>.js`.
- Dodaj przetłumaczony nagłówek przykładu do `example-titles/<tag>.js`. W `examples/<tag>.json` przypisz każdemu widocznemu tekstowi z podstawowych danych testowych jego tłumaczenie. Uwzględnij nagłówek i nazwy marek, nawet jeśli pozostają bez zmian. Zachowaj klucze schematu, ID, dane liczbowe, jednostki i odwołania.
- Dodaj nowe nazwy pól oraz etykiety opcji i dostępnych wartości do `fields/<tag>.js`. Wbudowane objaśnienia umieść w `labels/<tag>.js` i przetłumacz przed pomiarem tekstu. Nie zmieniaj tekstu wprowadzonego przez użytkownika.

### Dodawanie języka

- Dodaj tag języka i wyświetlaną nazwę do `src/library/diagram-languages.js`. Utwórz powyższe pliki katalogu dla każdego opublikowanego szablonu. Używaj tego samego tagu w nazwach plików i w opcji `--language`.
- Dodaj nazwy kategorii i wyszukiwane hasła do `src/library/search/<tag>.js`. Zaimportuj i zarejestruj ten słownik w `src/library/search/vocabulary.js`.
- Dodaj `bin/messages/<tag>.json` dla CLI, zachowując wszystkie symbole zastępcze. W README umieść odsyłacz do pełnego tłumaczenia przewodnika i wymień język zarówno w `SKILL.md`, jak i w `skills/svgdiagram/SKILL.md`.
- Przetłumacz `docs/<tag>.md`, `docs/<tag>/contributing.md` i `docs/<tag>/vocabulary.md`. Połącz te dokumenty odsyłaczami i dodaj język do angielskich przewodników. Gdy dodajesz pole lub opcję, zaktualizuj jednocześnie definicje angielskie i wszystkie tłumaczenia. Zachowaj nazwy, typy i kolejność wierszy, aby narzędzie mogło je porównać.
- Wykonaj powyższe polecenia budowania i testowania. Sprawdź z nowym tagiem wyszukiwanie, zapis pliku SVG oraz renderowanie z danych przekazanych potokiem. Wypróbuj wszystkie cztery kroje pisma na długich i krótkich przykładach. Sprawdź wygląd liter i prostokąt ograniczający.

### Lokalna weryfikacja szablonu

Przed otwarciem pull requestu uruchom wbudowane narzędzie weryfikujące. Zastąp przykładowy ID identyfikatorem swojego szablonu i wykonaj poniższe polecenia podglądu w tej samej sesji powłoki.

```bash
id=swot-quadrant-letter-badges-bullets
npm run check -- "$id" --language pl
```

Polecenie `npm run check` kompiluje szablon `.jsx`, weryfikuje `design.json`, porównuje nazwy pól i opcji z `docs/vocabulary.md` oraz sprawdza, czy `validate()` odrzuca wybrane nieprawidłowe warianty `maximum.json`. Renderuje każdy zestaw danych testowych w trybach `light` i `dark` przy użyciu wszystkich czterech krojów pisma (`inter`, `source-sans-3`, `archivo`, `barlow-condensed`).

W poleceniu `check` opcja `--language` zmienia tylko język komunikatów. Po dodaniu szablonu lub przetłumaczeniu katalogu ponownie zbuduj projekt. Aby wyświetlić podgląd zlokalizowanego przykładu, podaj ten sam tag w poleceniach `design` i `render`.

```bash
node bin/svgdiagram.js design "$id" --language pl --example > /tmp/example-pl.json
node bin/svgdiagram.js render "$id" --language pl --parameters /tmp/example-pl.json --out /tmp/preview-pl.svg
```

### Renderowanie podglądu

Przed przesłaniem zmian obejrzyj zlokalizowany przykład w przeglądarce w trybie jasnym i ciemnym. Aby sprawdzić angielski oryginał, użyj `--language en` razem z `--parameters "library/$id/fixtures/canonical.json"`.

```bash
node bin/svgdiagram.js render "$id" \
  --language pl --parameters /tmp/example-pl.json \
  --out /tmp/preview-light.svg

node bin/svgdiagram.js render "$id" \
  --language pl --parameters /tmp/example-pl.json \
  --appearance dark \
  --out /tmp/preview-dark.svg
```

Do opisu pull requestu dołącz zrzuty ekranu obu wersji, jasnej i ciemnej. Ułatwi to recenzentom ocenę typografii, odstępów i równowagi wizualnej.

## Licencja

Przesyłając pull request, wyrażasz zgodę na udostępnienie swojego wkładu na obowiązującej w repozytorium [licencji AGPL-3.0 ze zgodą na wykorzystanie wyników (Output Grant)](../../LICENSE).
