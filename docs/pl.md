# Tworzenie diagramów w SVG Diagram

[English](../README.md) · [简体中文](./zh-Hans.md) · [Deutsch](./de.md) · [Español](./es.md) · [Français](./fr.md) · [Português (Brasil)](./pt-BR.md) · [日本語](./ja.md) · [Bahasa Indonesia](./id.md) · [繁體中文](./zh-Hant.md) · [Tiếng Việt](./vi.md) · [한국어](./ko.md) · [Italiano](./it.md) · [Nederlands](./nl.md) · [Türkçe](./tr.md) · **Polski**

[Dokumentacja API](https://docs.svgdiagram.ai/pl/templates/) · [Licencja](../LICENSE) · [Jak wnieść swój wkład](./pl/contributing.md) · [Nazwy pól i opcji](./pl/vocabulary.md)

**1073 szablony SVG w 27 kategoriach.** Agent AI wybiera układ i dostarcza dane w formacie JSON. Lokalny silnik tworzy samodzielny diagram wektorowy z osadzonymi czcionkami.

[Dlaczego SVG Diagram?](#dlaczego-svg-diagram) · [Lokalne tworzenie pliku SVG](#lokalne-tworzenie-pliku-svg) · [Języki i przykłady](#języki-i-przykłady) · [Galeria szablonów](#galeria-szablonów) · [Konfiguracja MCP](#konfiguracja-mcp) · [Rozszerzenie agenta](#rozszerzenie-agenta) · [CLI](#cli) · [JavaScript SDK](#javascript-sdk) · [Jak wnieść swój wkład](#jak-wnieść-swój-wkład) · [Edytor internetowy i integracje](#edytor-internetowy-i-integracje) · [Licencja](#licencja)

## Dlaczego SVG Diagram?

Agent programistyczny może przeczytać kod w repozytorium i opisać jego architekturę. Przy ręcznym tworzeniu pliku SVG lub przygotowywaniu [diagramu Mermaid](https://svgdiagram.ai/pl/agents#difference-title) do publikacji trzeba też ustalić położenie elementów, odstępy i miejsca łamania wierszy. SVG Diagram mierzy każdą etykietę w wybranym kroju pisma i umieszcza ją automatycznie. Przy tej samej treści i tych samych ustawieniach otrzymasz taki sam diagram.

- Wśród **szablonów** znajdziesz diagramy architektury systemów, widoki izometryczne, schematy blokowe, osie czasu, plany rozwoju, macierze, wykresy, lejki, cykle, schematy organizacyjne, mapy myśli, porównania, diagramy anatomiczne i mapy.
- Po instalacji CLI, serwer MCP z transportem stdio, rozszerzenie agenta oraz JavaScript SDK działają **lokalnie**. Do renderowania nie potrzebujesz połączenia z siecią, klucza API ani przeglądarki działającej bez interfejsu graficznego.
- Silnik mierzy tekst w jednym z krojów **Inter, Source Sans 3, Archivo lub Barlow Condensed** i osadza w formacie WOFF2 wyłącznie użyte glify. Możesz wybrać ikony Tabler lub oryginalne logotypy marek z zestawu `thesvg-color`.
- Wybierz styl `clean`, `mono` lub `color` w trybie jasnym albo ciemnym. Możesz podać paletę kolorów w zapisie szesnastkowym i wyeksportować diagram z przezroczystym tłem.

Wolisz pracę w przeglądarce? [Przeglądaj, edytuj i pobieraj pliki SVG lub PNG](https://svgdiagram.ai/pl) bezpłatnie, bez zakładania konta i instalacji.

## Lokalne tworzenie pliku SVG

Wypróbuj analizę SWOT firmy Brightside, startupu dostarczającego zestawy składników do przygotowania posiłków. Zastąp jedną z mocnych stron własną obserwacją i porównaj mocne i słabe strony, szanse oraz zagrożenia.

[Edytuj ten przykład](https://svgdiagram.ai/pl/edit/swot-quadrant-letter-badges-bullets) · [Wszystkie szablony](https://svgdiagram.ai/pl/templates) · [Pobierz wszystkie przykłady w jednym pliku ZIP](https://svgdiagram.ai/rest/v1/designs/pack.zip?language=pl)

<a href="https://svgdiagram.ai/pl/edit/swot-quadrant-letter-badges-bullets"><img src="https://svgdiagram.ai/examples/pl/swot-quadrant-letter-badges-bullets.webp" width="460" alt="Macierz SWOT przedstawia mocne i słabe strony firmy Brightside oraz jej szanse i zagrożenia." /></a>

Do instalacji użyj **Node.js 22 lub nowszej wersji**. Silnik renderujący działa też w Node.js 20.6 lub nowszym oraz w Bun. Gdy npm ściśle sprawdza wersje środowiska, jedna z zależności wymaga Node.js 22.

Zainstaluj wydanie wielojęzyczne w katalogu, w którym chcesz uruchamiać CLI lub importować SDK. Wypróbuj wyszukiwanie lokalne, a następnie zapisz analizę SWOT w formatach JSON i SVG.

Flaga `--allow-remote=root` pozwala npm pobierać w tym poleceniu bezpośrednie zależności wskazane adresami URL. Najpierw sprawdź adresy URL w projekcie. W npm 12 użyj `npm ci --allow-remote=root`, aby przeprowadzić czystą instalację na podstawie pliku blokady wersji.

```bash
npm install --allow-remote=root https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz
npx svgdiagram-ai search "Schemat blokowy" --language pl
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language pl --example > brightside.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language pl --parameters brightside.json --out brightside.svg
```

Otwórz `brightside.svg` w przeglądarce. Zmień `strengths.points[0]` w `brightside.json`, zapisz plik w kodowaniu UTF-8 i powtórz ostatnie polecenie. Flaga `--example` zwraca same dane. Bez niej `design` wyświetla też `parameterSchema`, ograniczenia pól, wskazówki redakcyjne i opcje szablonu.

## Języki i przykłady

Każdy szablon ma tytuł, podgląd, edytowalny przykład i plik SVG do pobrania we wszystkich 15 językach. Możesz wyszukiwać w dowolnym z poniższych języków.

| Język | Kod |
| --- | --- |
| English | `en` |
| 简体中文 | `zh-Hans` |
| Deutsch | `de` |
| Español | `es` |
| Français | `fr` |
| Português (Brasil) | `pt-BR` |
| 日本語 | `ja` |
| Bahasa Indonesia | `id` |
| 繁體中文 | `zh-Hant` |
| Tiếng Việt | `vi` |
| 한국어 | `ko` |
| Italiano | `it` |
| Nederlands | `nl` |
| Türkçe | `tr` |
| Polski | `pl` |

- W CLI użyj `--language pl`, a w SDK lub MCP podaj `language: "pl"`. Używaj tego samego tagu przy wyszukiwaniu, pobieraniu szczegółów szablonu i renderowaniu. SDK eksportuje `DIAGRAM_LANGUAGES`, `LANGUAGE_TAGS` oraz `LOCALIZED_DESIGNS`.
- W `design.options` wyświetlaj `option.label` dla każdej opcji, a `option.choiceLabels?.[value] ?? value` dla dostępnej wartości. Do renderowania przekaż oryginalne klucze i wartości z `choices`.
- Wybór języka wpływa na tekst katalogu, przykłady, wbudowane etykiety, zapis dat i liczb oraz regionalne warianty glifów. Twój tekst pozostaje w oryginalnym języku. Zachowaj klucze JSON, identyfikatory szablonów i ikon oraz odwołania między węzłami.
- Dla znaków Han wspólnych dla kilku języków wybierz `zh-Hans` dla chińskiego uproszczonego, `zh-Hant` dla chińskiego tradycyjnego, `ja` dla japońskiego lub `ko` dla koreańskiego. Jeśli nie podasz tagu języka, silnik rozpozna japoński po znakach kana, koreański po znakach hangul, a chiński tradycyjny po znakach bopomofo. Jeśli tekst zawiera tylko znaki Han, domyślnie wybierze chiński uproszczony.
- Silnik mierzy i osadza użyte w tekście glify z Noto Sans SC, TC, JP lub KR. W przypadku nieobsługiwanej litery podaje nazwę pola i punkt kodowy Unicode. Wartość `repairs` zwracana przez SDK informuje o zastąpionych symbolach i poprawionych ikonach.

Dziękujemy [KakuSVG](https://github.com/lummmmpy/KakuSVG) za [pierwotną obsługę czcionek CJK](https://github.com/tonyzedginidze/svgdiagram/issues/1). Noto Sans SC, TC, JP i KR są rozpowszechniane na licencji [SIL Open Font License](./Noto-OFL.txt).

## Galeria szablonów

Te dwanaście przykładów pochodzi z katalogu `library/`. Kliknij podgląd, aby otworzyć go w edytorze. W CLI, MCP lub SDK podaj ID widoczny pod podglądem dokładnie w tej postaci.

<table>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pl/edit/architecture-isometric-zone-platforms-service-blocks"><img src="https://svgdiagram.ai/examples/pl/architecture-isometric-zone-platforms-service-blocks.webp" alt="Izometryczne platformy pokazują drogę żądania przez usługi sklepu internetowego." /></a><br />
      <sub><code>architecture-isometric-zone-platforms-service-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pl/edit/architecture-layered-bands-logo-service-cards"><img src="https://svgdiagram.ai/examples/pl/architecture-layered-bands-logo-service-cards.webp" alt="Strzałki łączą usługi platformy SaaS w czterech warstwach architektury." /></a><br />
      <sub><code>architecture-layered-bands-logo-service-cards</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pl/edit/chart-isometric-prism-columns-exact-heights"><img src="https://svgdiagram.ai/examples/pl/chart-isometric-prism-columns-exact-heights.webp" alt="Izometryczne kolumny porównują kwartalne przychody według regionu." /></a><br />
      <sub><code>chart-isometric-prism-columns-exact-heights</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pl/edit/comparison-isometric-balance-beam-weighted-blocks"><img src="https://svgdiagram.ai/examples/pl/comparison-isometric-balance-beam-weighted-blocks.webp" alt="Waga zestawia argumenty za stworzeniem własnej platformy rozliczeniowej i za zakupem gotowej." /></a><br />
      <sub><code>comparison-isometric-balance-beam-weighted-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pl/edit/cycle-synchronized-rings-shared-phase-seams"><img src="https://svgdiagram.ai/examples/pl/cycle-synchronized-rings-shared-phase-seams.webp" alt="Dwa pierścienie pokazują, jak działania klientów i zespołu łączą się w poszczególnych fazach." /></a><br />
      <sub><code>cycle-synchronized-rings-shared-phase-seams</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pl/edit/framework-radar-ring-quadrants-numbered-blips"><img src="https://svgdiagram.ai/examples/pl/framework-radar-ring-quadrants-numbered-blips.webp" alt="Radar technologiczny porządkuje narzędzia i metody w czterech ćwiartkach i czterech pierścieniach." /></a><br />
      <sub><code>framework-radar-ring-quadrants-numbered-blips</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pl/edit/funnel-stacked-right-callouts"><img src="https://svgdiagram.ai/examples/pl/funnel-stacked-right-callouts.webp" alt="Lejek sprzedażowy przedstawia kolejne etapy od pierwszej wizyty do wykupienia subskrypcji." /></a><br />
      <sub><code>funnel-stacked-right-callouts</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pl/edit/hub-orbit-rings-icon-satellites"><img src="https://svgdiagram.ai/examples/pl/hub-orbit-rings-icon-satellites.webp" alt="Logotypy połączonych usług krążą wokół Acme Workspace." /></a><br />
      <sub><code>hub-orbit-rings-icon-satellites</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pl/edit/matrix-wave-arc-bands-scored-vendors"><img src="https://svgdiagram.ai/examples/pl/matrix-wave-arc-bands-scored-vendors.webp" alt="Zakrzywione pasma grupują platformy CRM według strategii i bieżącej oferty." /></a><br />
      <sub><code>matrix-wave-arc-bands-scored-vendors</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pl/edit/matrix-risk-likelihood-impact-graded-cells-keyed-risks"><img src="https://svgdiagram.ai/examples/pl/matrix-risk-likelihood-impact-graded-cells-keyed-risks.webp" alt="Macierz ocenia ryzyko migracji ERP według prawdopodobieństwa i skutków." /></a><br />
      <sub><code>matrix-risk-likelihood-impact-graded-cells-keyed-risks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pl/edit/cards-landscape-category-panels-logo-tiles"><img src="https://svgdiagram.ai/examples/pl/cards-landscape-category-panels-logo-tiles.webp" alt="Panele grupują logotypy aplikacji wykorzystujących generatywną AI według kategorii." /></a><br />
      <sub><code>cards-landscape-category-panels-logo-tiles</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pl/edit/cycle-quarter-panels-stage-output-inner-loop"><img src="https://svgdiagram.ai/examples/pl/cycle-quarter-panels-stage-output-inner-loop.webp" alt="Cztery fazy i ich wyniki pokazują, jak opinie klientów prowadzą do zmian w obsłudze." /></a><br />
      <sub><code>cycle-quarter-panels-stage-output-inner-loop</code></sub>
    </td>
  </tr>
</table>

[Przejrzyj wszystkie 1073 szablony w przeglądarce](https://svgdiagram.ai/pl/templates)

## Konfiguracja MCP

Lokalny serwer MCP korzysta ze standardowego wejścia i wyjścia (`stdio`). Po instalacji pakietu uruchom `npx svgdiagram-ai mcp` w katalogu projektu lub skonfiguruj to polecenie w kliencie MCP.

Przy pierwszym uruchomieniu te konfiguracje pobierają wersję 0.4.0. Potem renderowanie działa lokalnie, bez konta ani klucza API. Wybierz konfigurację swojego klienta.

### Claude Code

```bash
claude mcp add svgdiagram -- npx -y --allow-remote=root --package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz svgdiagram-ai mcp
```

### Antigravity

Dodaj serwer do `~/.gemini/config/mcp_config.json`.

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

Dodaj tę sekcję do `~/.codex/config.toml`.

```toml
[mcp_servers.svgdiagram]
command = "npx"
args = ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
```

### VS Code

Dodaj serwer do `.vscode/mcp.json`.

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

### Uruchamianie serwera z kodu źródłowego

Sklonuj repozytorium, zainstaluj zależności i zbuduj pakiet.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram && npm install && npm run build
node bin/svgdiagram.js mcp
```

### Lokalne narzędzia MCP

| Narzędzie | Zastosowanie |
| --- | --- |
| `list_diagram_designs` | Przeszukuj wszystkie 1073 szablony według struktury lub kategorii. Aby przejść przez wszystkie strony, pomiń filtry i zwiększaj `offset` o 25. |
| `get_diagram_design` | Pobierz dokładny schemat `parameterSchema`, wskazówki redakcyjne, opcje i działający przykład. |
| `find_diagram_icons` | Znajdź identyfikatory obsługiwanych ikon Tabler i logotypów marek z `thesvg-color`. |
| `render_diagram` | Renderuj SVG lokalnie. Podaj `outPath`, aby zapisać plik bezpośrednio na dysku i nie zajmować kontekstu agenta kodem SVG. |

Szczegóły szablonu pobierzesz za pomocą `get_diagram_design` w MCP, `getDesign` w JS SDK albo `design` w CLI. Pole `example` zawiera edytowalne dane w wybranym języku. W polu `guidance` znajdziesz wskazówki dla agenta dotyczące pisania treści, podane po angielsku. Dodaj `--example` po ID szablonu w poleceniu `design`, aby wyświetlić same dane przykładowe.

## Rozszerzenie agenta

Dołączone rozszerzenie korzysta z lokalnego CLI. Po instalacji obu składników możesz pracować bez sieci. Rozszerzenie zapisuje SVG na komputerze bez tworzenia odsyłacza do edycji. Osobne rozszerzenie [svgdiagram-skill](https://github.com/tonyzedginidze/svgdiagram-skill/blob/main/docs/pl.md) wysyła treść diagramu do svgdiagram.ai i może zwrócić odsyłacz do edycji. Aby zainstalować rozszerzenie lokalne, wykonaj poniższe polecenie.

```bash
npx skills add tonyzedginidze/svgdiagram
```

### Prośba do agenta o diagram

Napisz polecenie we własnym języku. Możesz podać ścieżkę pliku, rodzaj diagramu i jego wygląd.

> Narysuj schemat blokowy zamówienia internetowego. Sprawdź stan magazynowy, zamów brakujące produkty i wyślij towar dopiero po otrzymaniu płatności. Jeśli płatność się nie powiedzie, powiadom klienta. Zapisz schemat jako `order.svg`.

- Narysuj architekturę tego repozytorium i zapisz ją w `docs/architecture.svg`.
- Przedstaw te informacje o wydaniu na osi czasu w trybie ciemnym i zapisz w formacie SVG.
- Porównaj nasze trzy warianty wdrożenia w macierzy.

## CLI

Uruchom `npx svgdiagram-ai search --language pl`, aby przejrzeć wszystkie szablony, zaczynając od polecanych. Strona zawiera do 25 szablonów. Użyj `npx svgdiagram-ai search --language pl --offset 25`, aby zobaczyć szablony od 26 do 50. Aby przejść do następnej strony, ustaw `--offset 50`.

Wyszukaj według struktury lub kategorii i sprawdź schemat oraz opcje. Poniższe polecenia tworzą plik `content.json`, który możesz edytować przed wyrenderowaniem diagramu architektury.

```bash
# 1. Wyszukaj według struktury lub filtruj według kategorii
npx svgdiagram-ai search "Architektura systemu" --language pl
npx svgdiagram-ai search --category timeline --language pl

# 2. Sprawdź szablon i zapisz przykładowe parametry
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language pl
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language pl --example > content.json

# 3. Znajdź ID ikon i logotypów marek
npx svgdiagram-ai icons postgresql --language pl

# 4. Zapisz SVG w trybie ciemnym
npx svgdiagram-ai render architecture-layered-bands-logo-service-cards \
  --language pl \
  --parameters content.json \
  --style clean \
  --appearance dark \
  --out docs/architecture.svg
```

- Wczytaj JSON ze standardowego wejścia za pomocą `--parameters -`. Wyślij SVG na standardowe wyjście za pomocą `--out -`.
- Ustaw tytuł i podpis za pomocą `--title` i `--caption`. Użyj `--font`, aby wybrać `inter`, `source-sans-3`, `archivo` lub `barlow-condensed`.
- Wypróbuj `--palette "#2563eb,#0ea5e9,#10b981"` i `--background transparent`. Kolor tła możesz też podać w formacie `#RRGGBB`.
- Przekaż opcje szablonu jako obiekt JSON za pomocą `--options`. Używaj dokładnych identyfikatorów zwróconych przez `icons`, np. `thesvg-color:postgresql`.

## JavaScript SDK

Użyj `svgdiagram-ai` w projektach dokumentacji tworzonych za pomocą VitePress, Docusaurus, Astro lub Next.js albo w procesie CI. Śledź zmiany treści diagramów w Git w postaci plików JSON i twórz SVG podczas budowania projektu. Zapisz każdy przykład w osobnym pliku `.mjs` i uruchom go w Node.js.

### Edytowanie przykładu w JavaScript

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "pl";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "Menu tygodnia do wyboru";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("brightside.svg", svg, "utf8");
```

### Wyszukiwanie i renderowanie diagramu architektury

Użyj `listDesigns({ language: "pl", offset: 25 })`, aby pobrać drugą stronę katalogu. Funkcja zwraca bieżącą stronę w `designs`, a liczbę dopasowań ze wszystkich stron w `total`. Domyślna wartość `limit` wynosi 25, a maksymalna 200.

```js
import { writeFile } from "node:fs/promises";
import { getDesign, listDesigns, renderDiagram } from "svgdiagram-ai";

const language = "pl";
const { designs } = await listDesigns({ language, query: "Architektura systemu" });
if (!designs.length) throw new Error("Nie znaleziono pasującego szablonu.");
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
console.log({ width, height });
if (repairs.length) console.warn(repairs);
```

## Jak wnieść swój wkład

Zapraszamy do przesyłania pull requestów z nowymi szablonami, komponentami układu i poprawkami błędów. Każdy szablon to komponent React SVG stworzony za pomocą `svgdiagram-ai/kit`, ścisły schemat JSON i zestaw powtarzalnych danych testowych.

Uruchom poniższe polecenia w głównym katalogu sklonowanego repozytorium. Zastąp `architecture-layered-bands-logo-service-cards` identyfikatorem swojego szablonu, aby go przetestować.

```bash
npm install
npm run build
npm run check -- architecture-layered-bands-logo-service-cards --language pl
```

Narzędzie sprawdza schemat i renderuje każdy zestaw danych testowych w obu trybach, używając wszystkich czterech krojów pisma. Pełne wymagania znajdziesz w [przewodniku dla współtwórców](./pl/contributing.md) i [wykazie nazw pól i opcji](./pl/vocabulary.md).

## Edytor internetowy i integracje

W [edytorze internetowym](https://svgdiagram.ai/pl) przejrzysz wszystkie 1073 szablony, dostosujesz treść i pobierzesz pliki SVG lub PNG. Nie potrzebujesz instalacji, konta ani opłaty.

Aby zamienić tekst na ścieżki, zaloguj się i zapisz diagram w swoim obszarze roboczym z poziomu edytora szablonów. W obszarze roboczym wybierz **Export → Outlined SVG**. Dzięki temu litery zachowają kształt po otwarciu pliku w innych aplikacjach, ale nie będzie można ich edytować jako tekstu. Mając konto, możesz też za [jeden kredyt](https://docs.svgdiagram.ai/pl/errors/) zlecić AI wygenerowanie własnego diagramu bez szablonu.

- Wstawiaj i edytuj diagramy SVG obok plików Markdown w [VS Code](https://marketplace.visualstudio.com/items?itemName=boringdystopia.svgdiagram).
- Przeglądaj szablony i osadzaj pliki SVG bezpośrednio w swoim skarbcu [Obsidian](https://community.obsidian.md/plugins/svgdiagram).
- Wstawiaj edytowalne diagramy wektorowe na obszar roboczy [Figma](https://www.figma.com/community/plugin/1690874167414800723).
- Przeglądaj szablony i renderuj diagramy w rozmowie z [ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6acfd788f49081918070f7044438cf0b).
- [Aplikacja na Windows](https://apps.microsoft.com/detail/9NL4T562L661) oferuje szablony dostępne bez sieci, układy danych tabelarycznych oraz eksport do SVG, PNG i PDF.
- Przeglądaj szablony w przeglądarce i zapisuj SVG za pomocą rozszerzeń do [Chrome](https://chromewebstore.google.com/detail/svg-diagram/fbdcpmiendmdmhnikebjkcncmdlngehh) i [Microsoft Edge](https://microsoftedge.microsoft.com/addons/detail/svg-diagram/fbhlknblfbhepagamdobmjjjfbhnhmee).

## Licencja

Oprogramowanie i jego szablony są udostępniane na licencji [GNU AGPL-3.0](../LICENSE).

**Utworzone diagramy należą do Ciebie.** Dodatkowe zezwolenie z sekcji 7 [licencji](../LICENSE) wyjaśnia, że diagramy generowane z Twoich treści, w tym pliki SVG i PNG, nie stanowią utworów zależnych od programu ani jego szablonów. Możesz swobodnie używać, modyfikować i rozpowszechniać je do celów osobistych i komercyjnych, bez obowiązku podawania autorstwa ani stosowania zasad copyleft.
