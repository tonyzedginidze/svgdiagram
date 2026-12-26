# svgdiagram projesine katkıda bulunma

[Ana kılavuz](../tr.md) · [Alan ve seçenek adları](./vocabulary.md) · [İngilizce kılavuz](../../CONTRIBUTING.md)

Başta yeni diyagram şablonları, yerleşim iyileştirmeleri ve hata düzeltmeleri olmak üzere her türlü katkıya açığız.

## Geliştirme ortamını hazırlama

Kurulum için Node.js 22 veya daha yeni bir sürüm kullanın. Uygulama Node.js 20.6+ veya Bun ile de çalışır ancak npm sürüm gereksinimlerini katı biçimde denetlediğinde bağımlılıklardan biri Node.js 22 gerektirir.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram
npm install
npm run test:quick
```

Günlük değişikliklerde hızlı denetim komutu projeyi derler ve katalogları, SDK'yı, CLI'yi ve MCP sunucusunu kontrol eder. Tüm testleri çalıştırmak için önce `npm run build`, ardından `npm test` komutunu çalıştırın. Testler ayrıca her çevrilmiş örneği en fazla iki işçi süreçle işler ve her dil için ilerlemeyi gösterir.

Proje sorumluları `npm run release:prepare` komutuyla projeyi tek seferde derleyip paketleyebilir ve tüm testleri paketten çıkarılan dosyalar üzerinde çalıştırabilir. Doğrulanan arşiv ve SHA-256 sağlama toplamı `releases/` dizinine kaydedilir. Yüklemenin önizlemesi için `npm run release:publish -- --dry-run` komutunu kullanın. `npm run release:publish` sağlama toplamını denetler ve aynı arşivi yayımlar. Her değişiklikten sonra hazırlık işlemini tekrarlayın.

React ve React DOM sürümlerini aynı sürüm serisinde tutun. Yükseltmeden önce Node testlerinin yanı sıra `NODE_ENV=production bun test test/oss.test.mjs` komutunu çalıştırın. React DOM 19.3.1, Bun 1.3.8 üzerinde üretim modunda yüklenemedi. 19.2.9 sürümünü Bun 1.3.8 ve 1.3.14 ile doğruladık.

## Yeni diyagram şablonu ekleme

Her şablonun `library/<id>/` altında kendi klasörü vardır.

```text
library/<id>/
  design.json        # üst veriler id, title, description, usageNote, categories, sourceFile
  <id>.jsx           # "svgdiagram-ai/kit" paketinden içe aktarma yapan React SVG yerleşim bileşeni
  stable.js          # responseSchema, validate(), systemInstruction, options, render()
  fixtures/
    canonical.json   # `node bin/svgdiagram.js design <id>` komutunun gösterdiği, çalışır durumdaki ana örnek
    minimum.json     # izin verilen en az öğe sayısı
    maximum.json     # izin verilen en fazla öğe sayısı (tüm şema alanlarını doldurur)
    long-words.json  # tek parça uzun sözcüklerle yük testi
    uneven.json      # öğeler arasında farklı uzunluklarda etiketler
    unicode.json     # aksanlı Latin harfleri
```

### Her şablonun uyması gereken kurallar

1. **Yalnızca `"react"`, `"svgdiagram-ai/kit"` ve aynı klasördeki dosyalardan içe aktarın.** Dahili `src/` yollarından veya ağdaki modüllerden içe aktarmayın.
2. **[`docs/vocabulary.md`](./vocabulary.md) dosyasındaki ortak alan ve seçenek adlarını kullanın.**
3. **Metnin ölçülebilir olmasını ve çakışmamasını sağlayın.** Kutu genişliğini tahmin etmek yerine etiketleri `svgdiagram-ai/kit` paketindeki `measureText` / `wrapLines` ile ölçün.
4. **Açık ve koyu temaları ve paketteki 4 yazı tipini de destekleyin.** Yalnızca açık temaya uygun onaltılık renk kodları yazmak yerine renkleri `useTheme()` ile alın.
5. **Geçersiz girdileri istisnasız reddedin.** `responseSchema` tarafından yasaklanan her durum (`maxLength`, `minItems`, `maxItems`, `required`, `enum` veya sayısal sınırların ihlali) `validate()` içinde hata oluşturmalıdır.

### Yeni şablonu yerelleştirme

İngilizce örnek, temel test verisinden alınır. `src/library/diagram-languages.js` dosyasındaki diğer tüm diller için şablonun ID değerini `src/library/` altındaki şu dosyalara ekleyin. Her dilin başlık dizini ve örnek dosyası, yayımlanan ID değerleriyle bire bir eşleşmelidir.

- Şablon adı için `titles/<tag>.js`, açıklama ve kullanım notu için `descriptions/<tag>.js` dosyasını kullanın.
- Örneğin çevrilmiş başlığını `example-titles/<tag>.js` dosyasına yazın. `examples/<tag>.json` dosyasında temel test verisinde görünen her metni çevirisiyle eşleştirin. Başlığı ve değişmeyen marka adlarını da ekleyin. Şema anahtarlarını, ID değerlerini, sayısal verileri, birimleri ve başvuruları koruyun.
- Yeni alan adlarını, seçenek etiketlerini ve seçimlere ait etiketleri `fields/<tag>.js` dosyasına ekleyin. Yerleşik açıklamalar için `labels/<tag>.js` dosyasını kullanın ve metni ölçmeden önce çevirin. Kullanıcının girdiği metni olduğu gibi bırakın.

### Dil ekleme

- Dil etiketini ve görünen adı `src/library/diagram-languages.js` dosyasına ekleyin. Yayımlanmış her şablon için yukarıdaki katalog dosyalarını oluşturun. Dosya adlarında ve `--language` seçeneğinde aynı etiketi kullanın.
- Kategori adlarını ve arama terimlerini `src/library/search/<tag>.js` dosyasına ekleyin. Bu terimleri `src/library/search/vocabulary.js` dosyasında içe aktarıp kaydedin.
- CLI için tüm yer tutucuları koruyarak `bin/messages/<tag>.json` dosyasını ekleyin. README dosyasından eksiksiz çevrilmiş kılavuza bağlantı verin ve dili hem `SKILL.md` hem de `skills/svgdiagram/SKILL.md` dosyasında listeleyin.
- `docs/<tag>.md`, `docs/<tag>/contributing.md` ve `docs/<tag>/vocabulary.md` dosyalarını çevirin. Birbirlerine bağlantı verin ve dili İngilizce kılavuzlara ekleyin. Alan veya seçenek eklediğinizde İngilizce tanımları ve tüm çevirileri birlikte güncelleyin. Denetleyicinin karşılaştırma yapabilmesi için adları, türleri ve satır sırasını koruyun.
- Yukarıdaki derleme ve test komutlarını çalıştırın. Yeni etiketle aramayı, dosyaya kaydedilen bir SVG'yi ve girdi akışından oluşturulan bir diyagramı kontrol edin. Dört yazı tipini de uzun ve kısa örneklerle deneyin. Harflerin görünümünü ve sınırlayıcı kutuyu inceleyin.

### Şablonu yerel ortamda doğrulama

Değişiklik isteği (pull request) açmadan önce yerleşik denetleyiciyi çalıştırın. Örnek ID yerine şablonunuzun ID değerini yazın ve aşağıdaki önizleme komutlarını aynı kabuk oturumunda çalıştırın.

```bash
id=swot-quadrant-letter-badges-bullets
npm run check -- "$id" --language tr
```

`npm run check` komutu `.jsx` şablonunuzu derler, `design.json` dosyasını doğrular, alan adlarıyla seçenekleri `docs/vocabulary.md` dosyasına göre denetler ve `validate()` işlevinin `maximum.json` dosyasından türetilmiş belirli geçersiz örnekleri reddettiğini doğrular. Her test verisini hem `light` hem de `dark` görünümünde dört yazı tipiyle (`inter`, `source-sans-3`, `archivo`, `barlow-condensed`) işler.

`check` komutunda `--language` yalnızca iletileri değiştirir. Şablon ekledikten veya kataloğu çevirdikten sonra projeyi yeniden derleyin. Yerelleştirilmiş bir örneği önizlemek için `design` ve `render` komutlarına aynı etiketi verin.

```bash
node bin/svgdiagram.js design "$id" --language tr --example > /tmp/example-tr.json
node bin/svgdiagram.js render "$id" --language tr --parameters /tmp/example-tr.json --out /tmp/preview-tr.svg
```

### Görsel önizleme oluşturma

Göndermeden önce yerelleştirilmiş örneği tarayıcıda açık ve koyu modda inceleyin. İngilizce özgün örneği kontrol etmek için `--language en` ile birlikte `--parameters "library/$id/fixtures/canonical.json"` kullanın.

```bash
node bin/svgdiagram.js render "$id" \
  --language tr --parameters /tmp/example-tr.json \
  --out /tmp/preview-light.svg

node bin/svgdiagram.js render "$id" \
  --language tr --parameters /tmp/example-tr.json \
  --appearance dark \
  --out /tmp/preview-dark.svg
```

İnceleme yapanların yazı biçimini, boşlukları ve görsel dengeyi hızlıca değerlendirebilmesi için değişiklik isteğinin açıklamasına açık ve koyu moddaki çıktıların ekran görüntülerini ekleyin.

## Lisans

Değişiklik isteği göndererek katkılarınızın bu deponun [çıktı kullanım iznini (Output Grant) içeren AGPL-3.0 lisansına](../../LICENSE) tabi olacağını kabul etmiş olursunuz.
