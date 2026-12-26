# SVG Diagram ile diyagram oluşturma

[English](../README.md) · [简体中文](./zh-Hans.md) · [Deutsch](./de.md) · [Español](./es.md) · [Français](./fr.md) · [Português (Brasil)](./pt-BR.md) · [日本語](./ja.md) · [Bahasa Indonesia](./id.md) · [繁體中文](./zh-Hant.md) · [Tiếng Việt](./vi.md) · [한국어](./ko.md) · [Italiano](./it.md) · [Nederlands](./nl.md) · **Türkçe** · [Polski](./pl.md)

[API belgeleri](https://docs.svgdiagram.ai/tr/templates/) · [Lisans](../LICENSE) · [Katkıda bulunma](./tr/contributing.md) · [Alan ve seçenek adları](./tr/vocabulary.md)

**27 kategoride 1.073 SVG şablonu.** Yapay zekâ ajanınız bir yerleşim seçer ve içeriği JSON olarak sağlar. Yerel çizim motoru, yazı tipleri içine gömülü, tek başına kullanılabilen bir vektör diyagramı oluşturur.

[Neden SVG Diagram?](#neden-svg-diagram) · [Yerel olarak SVG oluşturma](#yerel-olarak-svg-oluşturma) · [Diller ve örnekler](#diller-ve-örnekler) · [Şablon galerisi](#şablon-galerisi) · [MCP kurulumu](#mcp-kurulumu) · [Ajan becerisi](#ajan-becerisi) · [CLI](#cli) · [JavaScript SDK](#javascript-sdk) · [Katkıda bulunma](#katkıda-bulunma) · [Web düzenleyicisi ve entegrasyonlar](#web-düzenleyicisi-ve-entegrasyonlar) · [Lisans](#lisans)

## Neden SVG Diagram?

Bir kodlama ajanı deponuzu okuyabilir ve projenin mimarisini açıklayabilir. Elle SVG yazarken veya bir [Mermaid diyagramını](https://svgdiagram.ai/tr/agents#difference-title) yayıma hazırlarken öğelerin konumlarını, aralıklarını ve satır sonlarını da belirlemeniz gerekir. SVG Diagram her etiketi kullanılacak yazı tipiyle ölçer ve otomatik olarak yerleştirir. Aynı içerik ve ayarlarla aynı diyagramı elde edersiniz.

- **Şablonlar** arasında sistem mimarileri, izometrik görünümler, akış şemaları, zaman çizelgeleri, yol haritaları, matrisler, grafikler, huniler, döngüler, organizasyon şemaları, zihin haritaları, karşılaştırmalar, anatomi çizimleri ve haritalar bulunur.
- CLI, stdio üzerinden çalışan MCP sunucusu, ajan becerisi ve JavaScript SDK kurulumdan sonra **yerel olarak** çalışır. Çizim için ağ bağlantısı, API anahtarı veya arayüzsüz tarayıcı gerekmez.
- Çizim motoru metni **Inter, Source Sans 3, Archivo veya Barlow Condensed** ile ölçer ve yalnızca kullanılan glifleri WOFF2 biçiminde dosyaya gömer. Tabler simgelerini veya `thesvg-color` koleksiyonundaki orijinal marka logolarını seçebilirsiniz.
- Açık veya koyu modda `clean`, `mono` ya da `color` stilini seçin. Onaltılık renk kodlarından bir palet oluşturabilir ve diyagramı saydam arka planla dışa aktarabilirsiniz.

Tarayıcıda mı çalışmak istiyorsunuz? Kurulum yapmadan veya hesap açmadan [şablonlara göz atın, düzenleyin ve ücretsiz SVG ya da PNG indirin](https://svgdiagram.ai/tr).

## Yerel olarak SVG oluşturma

Yemek hazırlama kitleri sunan Brightside girişiminin SWOT analizini deneyin. Güçlü yönlerden birini kendi gözleminizle değiştirin ve güçlü yönleri, zayıf yönleri, fırsatları ve tehditleri karşılaştırın.

[Bu örneği düzenleyin](https://svgdiagram.ai/tr/edit/swot-quadrant-letter-badges-bullets) · [Tüm şablonlar](https://svgdiagram.ai/tr/templates) · [Tüm örnekleri tek ZIP dosyasında indirin](https://svgdiagram.ai/rest/v1/designs/pack.zip?language=tr)

<a href="https://svgdiagram.ai/tr/edit/swot-quadrant-letter-badges-bullets"><img src="https://svgdiagram.ai/examples/tr/swot-quadrant-letter-badges-bullets.webp" width="460" alt="SWOT matrisi Brightside girişiminin güçlü ve zayıf yönlerini, fırsatları ve tehditleri gösteriyor." /></a>

Kurulum için **Node.js 22 veya daha yeni bir sürüm** kullanın. Çizim motoru Node.js 20.6 ve sonraki sürümlerle ve Bun ile de çalışır. npm sürüm gereksinimlerini katı biçimde denetlediğinde bağımlılıklardan biri Node.js 22 gerektirir.

Çok dilli sürümü CLI komutlarını çalıştıracağınız veya SDK'yı içe aktaracağınız dizine kurun. Yerel aramayı deneyin, ardından SWOT analizini JSON ve SVG biçimlerinde kaydedin.

`--allow-remote=root` seçeneği npm'in bu komut için URL ile belirtilmiş doğrudan bağımlılıkları indirmesine izin verir. Önce projenizdeki URL'leri inceleyin. npm 12 ile kilit dosyasından temiz kurulum yapmak için `npm ci --allow-remote=root` kullanın.

```bash
npm install --allow-remote=root https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz
npx svgdiagram-ai search "Akış şeması" --language tr
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language tr --example > brightside.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language tr --parameters brightside.json --out brightside.svg
```

Tarayıcınızda `brightside.svg` dosyasını açın. `brightside.json` içinde `strengths.points[0]` değerini değiştirin, dosyayı UTF-8 kodlamasıyla kaydedin ve son komutu tekrarlayın. `--example` yalnızca verileri döndürür. Bu seçeneği belirtmezseniz `design` ayrıca `parameterSchema` değerini, alan sınırlarını, yazım yönergelerini ve şablon seçeneklerini gösterir.

## Diller ve örnekler

Her şablonun 15 dilin tümünde başlığı, önizlemesi, düzenlenebilir örneği ve indirilebilir SVG dosyası vardır. Aşağıdaki dillerden herhangi birinde arama yapabilirsiniz.

| Dil | Kod |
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

- CLI için `--language tr`, SDK veya MCP için `language: "tr"` kullanın. Arama yaparken, şablon ayrıntılarını alırken ve diyagramı çizerken aynı etiketi kullanın. SDK, `DIAGRAM_LANGUAGES`, `LANGUAGE_TAGS` ve `LOCALIZED_DESIGNS` değerlerini dışa aktarır.
- `design.options` içinde her seçenek için `option.label`, her seçim için `option.choiceLabels?.[value] ?? value` gösterin. Çizim sırasında özgün anahtarları ve `choices` içindeki değerleri gönderin.
- Dil seçimi katalog metnini, örnekleri, yerleşik etiketleri, tarih ve sayı biçimlerini ve bölgesel glifleri belirler. Kendi metniniz özgün dilinde kalır. JSON anahtarlarını, şablon ve simge kimliklerini ve düğümler arasındaki başvuruları değiştirmeyin.
- Birden fazla dilde kullanılan Han karakterlerinde basitleştirilmiş Çince için `zh-Hans`, geleneksel Çince için `zh-Hant`, Japonca için `ja` veya Korece için `ko` seçin. Dil etiketi belirtilmezse sistem Japoncayı kana, Koreceyi Hangıl, geleneksel Çinceyi ise Bopomofo karakterlerinden tanır. Yalnızca Han karakterleri varsa varsayılan dil basitleştirilmiş Çincedir.
- Çizim motoru, metninizin kullandığı Noto Sans SC, TC, JP veya KR gliflerini ölçüp dosyaya gömer. Desteklenmeyen harfler için alan adını ve Unicode kod noktasını bildirir. Değiştirilen semboller ve düzeltilen simgeler için SDK içindeki `repairs` değerini inceleyin.

[CJK yazı tipleriyle ilgili ilk çalışmaları](https://github.com/tonyzedginidze/svgdiagram/issues/1) için [KakuSVG](https://github.com/lummmmpy/KakuSVG) projesine teşekkür ederiz. Noto Sans SC, TC, JP ve KR, [SIL Open Font License](./Noto-OFL.txt) kapsamında dağıtılır.

## Şablon galerisi

Bu on iki örnek `library/` dizininden alınmıştır. Bir örneği düzenleyicide açmak için önizlemesini seçin. Altındaki ID değerini CLI, MCP veya SDK'da aynen kullanın.

<table>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/tr/edit/architecture-isometric-zone-platforms-service-blocks"><img src="https://svgdiagram.ai/examples/tr/architecture-isometric-zone-platforms-service-blocks.webp" alt="İzometrik platformlar, bir isteğin çevrim içi mağazanın hizmetleri arasında izlediği yolu gösteriyor." /></a><br />
      <sub><code>architecture-isometric-zone-platforms-service-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/tr/edit/architecture-layered-bands-logo-service-cards"><img src="https://svgdiagram.ai/examples/tr/architecture-layered-bands-logo-service-cards.webp" alt="Oklar bir SaaS platformunun hizmetlerini dört mimari katman arasında birbirine bağlıyor." /></a><br />
      <sub><code>architecture-layered-bands-logo-service-cards</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/tr/edit/chart-isometric-prism-columns-exact-heights"><img src="https://svgdiagram.ai/examples/tr/chart-isometric-prism-columns-exact-heights.webp" alt="İzometrik sütunlar üç aylık gelirleri bölgelere göre karşılaştırıyor." /></a><br />
      <sub><code>chart-isometric-prism-columns-exact-heights</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/tr/edit/comparison-isometric-balance-beam-weighted-blocks"><img src="https://svgdiagram.ai/examples/tr/comparison-isometric-balance-beam-weighted-blocks.webp" alt="Terazi, faturalandırma platformunu şirket içinde geliştirme ve hazır satın alma gerekçelerini tartıyor." /></a><br />
      <sub><code>comparison-isometric-balance-beam-weighted-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/tr/edit/cycle-synchronized-rings-shared-phase-seams"><img src="https://svgdiagram.ai/examples/tr/cycle-synchronized-rings-shared-phase-seams.webp" alt="İki halka, müşteri ve ekip faaliyetlerinin her aşamada nasıl örtüştüğünü gösteriyor." /></a><br />
      <sub><code>cycle-synchronized-rings-shared-phase-seams</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/tr/edit/framework-radar-ring-quadrants-numbered-blips"><img src="https://svgdiagram.ai/examples/tr/framework-radar-ring-quadrants-numbered-blips.webp" alt="Teknoloji radarı, araçları ve yöntemleri dört çeyrek ve dört halka içinde düzenliyor." /></a><br />
      <sub><code>framework-radar-ring-quadrants-numbered-blips</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/tr/edit/funnel-stacked-right-callouts"><img src="https://svgdiagram.ai/examples/tr/funnel-stacked-right-callouts.webp" alt="Satış hunisi, ilk ziyaretten aboneliğe kadar her adımı açıklıyor." /></a><br />
      <sub><code>funnel-stacked-right-callouts</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/tr/edit/hub-orbit-rings-icon-satellites"><img src="https://svgdiagram.ai/examples/tr/hub-orbit-rings-icon-satellites.webp" alt="Bağlı hizmetlerin logoları Acme Workspace çevresine yerleştirilmiş." /></a><br />
      <sub><code>hub-orbit-rings-icon-satellites</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/tr/edit/matrix-wave-arc-bands-scored-vendors"><img src="https://svgdiagram.ai/examples/tr/matrix-wave-arc-bands-scored-vendors.webp" alt="Kavisli şeritler CRM platformlarını stratejilerine ve mevcut tekliflerine göre grupluyor." /></a><br />
      <sub><code>matrix-wave-arc-bands-scored-vendors</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/tr/edit/matrix-risk-likelihood-impact-graded-cells-keyed-risks"><img src="https://svgdiagram.ai/examples/tr/matrix-risk-likelihood-impact-graded-cells-keyed-risks.webp" alt="Matris, ERP geçişindeki riskleri olasılıklarına ve etkilerine göre değerlendiriyor." /></a><br />
      <sub><code>matrix-risk-likelihood-impact-graded-cells-keyed-risks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/tr/edit/cards-landscape-category-panels-logo-tiles"><img src="https://svgdiagram.ai/examples/tr/cards-landscape-category-panels-logo-tiles.webp" alt="Paneller, üretken yapay zekâ uygulamalarının logolarını kategorilere göre grupluyor." /></a><br />
      <sub><code>cards-landscape-category-panels-logo-tiles</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/tr/edit/cycle-quarter-panels-stage-output-inner-loop"><img src="https://svgdiagram.ai/examples/tr/cycle-quarter-panels-stage-output-inner-loop.webp" alt="Dört aşama ve sonuçları, müşteri geri bildirimlerinin hizmette nasıl değişikliklere yol açtığını gösteriyor." /></a><br />
      <sub><code>cycle-quarter-panels-stage-output-inner-loop</code></sub>
    </td>
  </tr>
</table>

[1.073 şablonun tamamına tarayıcıda göz atın](https://svgdiagram.ai/tr/templates)

## MCP kurulumu

Yerel MCP sunucusu standart girdi ve çıktıyı (`stdio`) kullanır. Paketi kurduktan sonra proje dizininde `npx svgdiagram-ai mcp` komutunu çalıştırın veya komutu MCP istemcinizde yapılandırın.

Bu yapılandırmalar ilk çalıştırmada 0.4.0 sürümünü indirir. Ardından çizim işlemi hesap veya API anahtarı gerektirmeden yerel olarak yapılır. İstemcinize uygun yapılandırmayı seçin.

### Claude Code

```bash
claude mcp add svgdiagram -- npx -y --allow-remote=root --package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz svgdiagram-ai mcp
```

### Antigravity

Sunucuyu `~/.gemini/config/mcp_config.json` dosyasına ekleyin.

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

Bu bölümü `~/.codex/config.toml` dosyasına ekleyin.

```toml
[mcp_servers.svgdiagram]
command = "npx"
args = ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
```

### VS Code

Sunucuyu `.vscode/mcp.json` dosyasına ekleyin.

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

### Sunucuyu kaynak koddan başlatma

Depoyu klonlayın, bağımlılıkları kurun ve paketi derleyin.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram && npm install && npm run build
node bin/svgdiagram.js mcp
```

### Yerel MCP araçları

| Araç | İşlev |
| --- | --- |
| `list_diagram_designs` | 1.073 şablonun tamamında yapıya veya kategoriye göre arama yapın. Tüm sayfalara göz atmak için filtreleri kaldırın ve `offset` değerini her sayfada 25 artırın. |
| `get_diagram_design` | Tam `parameterSchema` değerini, yazım yönergelerini, seçenekleri ve çalışan bir örneği alın. |
| `find_diagram_icons` | Desteklenen Tabler simgelerinin ve `thesvg-color` koleksiyonundaki marka logolarının kimliklerini bulun. |
| `render_diagram` | Yerel olarak SVG oluşturun. Dosyayı doğrudan diske yazmak ve SVG kodunun ajanın bağlamında yer kaplamasını önlemek için `outPath` belirtin. |

Şablon ayrıntıları için MCP'de `get_diagram_design`, JS SDK'da `getDesign` veya CLI'de `design` kullanın. `example` alanı seçtiğiniz dilde düzenlenebilir veriler içerir. `guidance` alanında ajan için İngilizce yazım yönergeleri vardır. Yalnızca örnek verilerini yazdırmak için `design` komutunda şablon ID değerinden sonra `--example` ekleyin.

## Ajan becerisi

Paketle gelen beceri yerel CLI'yi kullanır. İkisini de kurduktan sonra çevrim dışı çalışabilirsiniz. Beceri SVG dosyasını düzenleme bağlantısı oluşturmadan bilgisayarınıza kaydeder. Ayrı bir beceri olan [svgdiagram-skill](https://github.com/tonyzedginidze/svgdiagram-skill/blob/main/docs/tr.md) ise diyagram içeriğini svgdiagram.ai adresine gönderir ve bir düzenleme bağlantısı döndürebilir. Yerel beceriyi kurmak için aşağıdaki komutu çalıştırın.

```bash
npx skills add tonyzedginidze/svgdiagram
```

### Ajandan diyagram isteme

İsteğinizi kendi dilinizde yazın. Dosya yolunu, diyagram türünü ve görünümünü belirtebilirsiniz.

> Çevrim içi bir sipariş için akış şeması çiz. Stokları kontrol et, eksik ürünleri yeniden sipariş et ve yalnızca ödeme başarılıysa gönderimi başlat. Ödeme başarısız olursa müşteriye bildir. Şemayı `order.svg` olarak kaydet.

- Bu deponun mimarisini çiz ve `docs/architecture.svg` dosyasına kaydet.
- Bu sürüm notlarını koyu modda bir zaman çizelgesine dönüştür ve SVG olarak kaydet.
- Üç dağıtım seçeneğimizi bir matriste karşılaştır.

## CLI

Öne çıkanlardan başlayarak tüm şablonlara göz atmak için `npx svgdiagram-ai search --language tr` komutunu çalıştırın. Her sayfada en fazla 25 şablon bulunur. 26 ile 50 arasındaki şablonlar için `npx svgdiagram-ai search --language tr --offset 25` kullanın. Sonraki sayfa için `--offset 50` belirtin.

Yapıya veya kategoriye göre arama yapıp şemayı ve seçenekleri kontrol edin. Aşağıdaki komutlar, mimari diyagramı çizmeden önce düzenleyebileceğiniz `content.json` dosyasını oluşturur.

```bash
# 1. Yapıya göre arayın veya kategoriye göre filtreleyin
npx svgdiagram-ai search "Sistem mimarisi" --language tr
npx svgdiagram-ai search --category timeline --language tr

# 2. Şablonu inceleyin ve örnek parametreleri kaydedin
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language tr
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language tr --example > content.json

# 3. Simge ve marka logolarının ID değerlerini bulun
npx svgdiagram-ai icons postgresql --language tr

# 4. SVG dosyasını koyu modda kaydedin
npx svgdiagram-ai render architecture-layered-bands-logo-service-cards \
  --language tr \
  --parameters content.json \
  --style clean \
  --appearance dark \
  --out docs/architecture.svg
```

- Standart girdiden JSON okumak için `--parameters -`, SVG'yi standart çıktıya yazmak için `--out -` kullanın.
- Başlığı ve alt yazıyı `--title` ve `--caption` ile ayarlayın. `--font` ile `inter`, `source-sans-3`, `archivo` veya `barlow-condensed` seçin.
- `--palette "#2563eb,#0ea5e9,#10b981"` ve `--background transparent` seçeneklerini deneyin. Arka plan rengini `#RRGGBB` biçiminde de belirtebilirsiniz.
- Şablon seçeneklerini `--options` ile JSON nesnesi olarak verin. `icons` komutunun döndürdüğü `thesvg-color:postgresql` gibi kimlikleri aynen kullanın.

## JavaScript SDK

VitePress, Docusaurus, Astro veya Next.js kullanan belge projelerinizde ya da CI sürecinizde `svgdiagram-ai` kullanın. Diyagram içeriğini JSON olarak Git ile takip edin ve derleme sırasında SVG dosyalarını oluşturun. Her örneği ayrı bir `.mjs` dosyasına kaydedip Node.js ile çalıştırın.

### JavaScript ile örnek düzenleme

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "tr";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "Özelleştirilebilir haftalık menüler";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("brightside.svg", svg, "utf8");
```

### Mimari diyagram arama ve çizme

Kataloğun ikinci sayfası için `listDesigns({ language: "tr", offset: 25 })` kullanın. İşlev, geçerli sayfayı `designs` içinde, tüm sayfalardaki toplam eşleşme sayısını `total` içinde döndürür. Varsayılan `limit` değeri 25, üst sınır 200'dür.

```js
import { writeFile } from "node:fs/promises";
import { getDesign, listDesigns, renderDiagram } from "svgdiagram-ai";

const language = "tr";
const { designs } = await listDesigns({ language, query: "Sistem mimarisi" });
if (!designs.length) throw new Error("Eşleşen şablon bulunamadı.");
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

## Katkıda bulunma

Yeni şablonlar, yerleşim bileşenleri ve hata düzeltmeleri için değişiklik isteklerinizi bekliyoruz. Her şablon, `svgdiagram-ai/kit` ile oluşturulan bir React SVG bileşeni, katı bir JSON şeması ve tekrarlanabilir test verilerinden oluşur.

Aşağıdaki komutları klonladığınız deponun kök dizininde çalıştırın. Kendi şablonunuzu test etmek için `architecture-layered-bands-logo-service-cards` yerine şablonunuzun ID değerini yazın.

```bash
npm install
npm run build
npm run check -- architecture-layered-bands-logo-service-cards --language tr
```

Denetleyici şemayı doğrular ve her test verisini her iki modda dört yazı tipinin tümüyle işler. Tüm gereksinimleri [katkı kılavuzunda](./tr/contributing.md) ve [alan ve seçenek adları listesinde](./tr/vocabulary.md) bulabilirsiniz.

## Web düzenleyicisi ve entegrasyonlar

[Web düzenleyicisinde](https://svgdiagram.ai/tr) 1.073 şablonun tamamına göz atın, içeriği düzenleyin ve SVG veya PNG dosyaları indirin. Kurulum, hesap veya ödeme gerekmez.

Metni yollara dönüştürmek için oturum açın ve şablon düzenleyicisinden diyagramı çalışma alanınıza kaydedin. Çalışma alanında **Export → Outlined SVG** seçeneğini kullanın. Böylece dosyayı başka uygulamalarda açtığınızda harflerin biçimi korunur, ancak artık onları metin olarak düzenleyemezsiniz. Hesabınız varsa [bir kredi](https://docs.svgdiagram.ai/tr/errors/) karşılığında yapay zekâya şablonsuz, özel bir diyagram da oluşturtabilirsiniz.

- [VS Code](https://marketplace.visualstudio.com/items?itemName=boringdystopia.svgdiagram) içinde Markdown dosyalarının yanında SVG diyagramları ekleyin ve düzenleyin.
- Şablonlara göz atın ve SVG dosyalarını doğrudan [Obsidian](https://community.obsidian.md/plugins/svgdiagram) kasanıza yerleştirin.
- [Figma](https://www.figma.com/community/plugin/1690874167414800723) tuvaline düzenlenebilir vektör diyagramları ekleyin.
- [ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6acfd788f49081918070f7044438cf0b) sohbetinde şablonlara göz atın ve diyagramlar oluşturun.
- [Windows uygulaması](https://apps.microsoft.com/detail/9NL4T562L661) çevrim dışı şablonlar, tablo verileri için yerleşimler ve SVG, PNG ve PDF olarak dışa aktarma seçenekleri sunar.
- Tarayıcınızda şablonlara göz atın ve [Chrome](https://chromewebstore.google.com/detail/svg-diagram/fbdcpmiendmdmhnikebjkcncmdlngehh) ile [Microsoft Edge](https://microsoftedge.microsoft.com/addons/detail/svg-diagram/fbhlknblfbhepagamdobmjjjfbhnhmee) uzantılarını kullanarak SVG dosyalarını kaydedin.

## Lisans

Yazılım ve şablonları [GNU AGPL-3.0](../LICENSE) kapsamında lisanslanmıştır.

**Oluşturduğunuz diyagramların sahibi sizsiniz.** [Lisansın](../LICENSE) 7. bölümündeki ek izin, kendi içeriğinizden oluşturduğunuz SVG ve PNG dosyaları dahil diyagramların yazılımın veya şablonlarının türevi sayılmadığını açıklar. Bunları kişisel ve ticari amaçlarla, kaynak belirtme veya copyleft yükümlülüğü olmadan özgürce kullanabilir, değiştirebilir ve dağıtabilirsiniz.
