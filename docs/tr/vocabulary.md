# Alan ve seçenek adları

[Ana kılavuz](../tr.md) · [Katkıda bulunma](./contributing.md) · [İngilizce başvuru kaynağı](../vocabulary.md)

Bu sayfada kararlı diyagram şablonlarında kullanılan içerik alanlarının ve seçeneklerin adları listelenir. Model her yanıt şemasında bu adları okur. Geliştiriciler ve kodu inceleyenler aynı adlarla yüzlerce şablonda karşılaşır. Aynı kavram için her yerde aynı adı kullanın.

Aşağıdaki tablolar `designVocabularyIssues` işlevinin kullandığı [İngilizce başvuru kaynağının](../vocabulary.md) çevirisidir. `node bin/svgdiagram.js check` komutunu çağırmak için `npm run check -- <id>` çalıştırın. Denetleyici listede olmayan adları, desteklenmeyen bir türle kullanılan kayıtlı adları ve ortak seçeneklerde etiket ile varsayılan değer dışındaki değişiklikleri reddeder. Şablon oluşturmayı öğrenmek için [katkıda bulunma kılavuzuna](./contributing.md) bakın.

## Adlandırma kuralları

- Her ada tek bir anlam verin. Yalnızca aynı kavram farklı biçimlerde ifade edilebiliyorsa birden fazla tür belirtin. Örneğin `value`, ölçeğe göre çizildiğinde sayı, yazıldığı gibi gösterildiğinde metindir.
- Yeni bir ad eklemeden önce kavramı karşılayan bir ad olup olmadığına bakın. Yeni bir ad gerekiyorsa adı, türünü ve anlamını şablonla aynı değişiklikte ekleyin.
- Başlık veya etiket alanını işlevine göre seçin.
  - `title` bir kartın, bloğun veya tüm diyagramın başlığıdır.
  - `name` kişi, plan, seçenek, küme, kulvar veya grup gibi bağımsız bir varlığın kendi adıdır.
  - `label` düğüm, kenar, çubuk, dilim, olay, istatistik veya eksen gibi kart dışındaki bir grafik öğesinin kısa etiketidir.
- Bu alanların altındaki açıklama metni için uzunluğundan bağımsız olarak `description` kullanın. Metnin uzunluğunu alan sınırı ve yazım talimatları belirler. Bir öğenin altında listelenen kısa destekleyici ifadeler için `points` kullanın.
- Adı, alanın yapı içindeki rolüne göre seçin. Örneğin bir dal hedef kitleyi, bir etiket ise kanalı gösterebilir. Bu durumda `audiences` ve `channel` yerine `branches` ve `tag` kullanın. Konuya özgü adları yalnızca belirli bir çerçevenin blokları veya tercih edilen ve kaçınılacak ifadeler gibi konusu sabit şablonlarda kullanın.
- Koleksiyon adı, içindeki öğelerin çoğul biçimidir (`steps`, `nodes`, `stages`). Bir çiftin her rolüne ayrı ad verin (`pros` ve `cons`, `dos` ve `donts`). Rol veya sütun başlığı için `<role>Label` kullanın. Örneğin `prosLabel` veya `statusLabel`.
- Aralığın sınırları için `start` ve `end` kullanın. Kenarın uçları için `from` ve `to` kullanarak her düğümün `id` değerine başvurun.
- Sabit bir kümedeki varyant için `kind`, anlam taşıyan renk için `tone` kullanın. Durum metni için `status`, durum rengi için `tone` kullanın.
- `DESIGN_STYLE_OPTIONS`, `LINE_STYLE_OPTIONS`, `TIMELINE_STYLE_OPTIONS`, `GRID_STYLE_OPTIONS` ve `PERSON_STYLE_OPTIONS` içindeki ortak stil seçeneklerini spread operatörüyle değiştirmeden aktarın. Şablon, seçeneğin neyi kontrol ettiğini açıklamak için etiketi değiştirebilir. Örneğin `Sub-item markers` alt öğelerin işaretlerini belirtir. Düzen gerektiriyorsa varsayılan değer de değiştirilebilir. Kıvrımlı bir yol haritasında kesik çizgi kullanmak buna örnektir. Seçenekler tablosunda bu ortak kümelerin dışındaki seçenekler de yer alır.

## İçerik alanları

| Ad | Tür | Anlam |
| --- | --- | --- |
| `ab` | string | Birinci ve ikinci kümelerin kesişiminin etiketi. |
| `aboveLabel` | string | Verilen referans çizgisinin üzerindeki bir işaretin anlamını gösteren açıklama metni, örneğin Zarar ediyor. |
| `absoluteColumn` | boolean | Formül kopyalanırken verilen sütun koordinatını koruyun. |
| `absoluteRow` | boolean | Formül kopyalanırken verilen satır koordinatını koruyun. |
| `acceptanceNumber` | integer | Verilen kabul örneklemesi kuralına göre gözlemlenen kusurların izin verilen en yüksek sayısı. |
| `ac` | string | Birinci ve üçüncü kümelerin kesişiminin etiketi. |
| `accessSide` | string | Servis alanının başladığı, yerleşim izinin duvara göre yönü belirtilen kenarı. |
| `accurateWithin` | number | Bir grubun ortalama sapmasının merkezden uzaklığı için ortak birim cinsinden verilen ve hâlâ isabetli sayılan en yüksek değer. |
| `acquisitionCost` | number | Bir kohortun sonraki katkısıyla aynı esasa göre hesaplanan edinme harcaması. |
| `active` | array | Bir grupta hâlen devam eden işlerin başlama sırasına göre verilen büyüklükleri. Her iş bir işaretle gösterilir. |
| `activeCount` | integer | Bir grubun kullanımda olan birimlerinin tam sayı olarak verilen sayısı. En fazla grubun `capacity` değeri kadar olabilir. |
| `actualCost` | number | Raporlama tarihine kadar gerçekleşen toplam harcama. |
| `actualCount` | integer | Planıyla aynı ölçüm esasına göre gerçekleşen tam sayı miktarı. |
| `added` | integer | Bir dönemde kapsama eklenen ve aynı dönemde tamamlanan işle karşılaştırılan, tam sayı olarak verilen iş miktarı. |
| `adoptionPercent` | number | Bir özelliği kullanan hedef kullanıcıların veya hesapların verilen yüzdesi. 1, %1 anlamına gelir. Değerin bulunmaması, özelliğin henüz kullanıma sunulmadığını gösterir. |
| `actualMass` | number | Bir koli veya paketin verilen ölçülmüş kütlesi. |
| `ad` | string | Birinci ve dördüncü kümelerin kesişiminin etiketi. |
| `accounts` | array | Sonlu ve eksiksiz bir kayıt kümesinde kullanılan, kimlikleriyle birlikte verilen defteri kebir hesapları. |
| `accountId` | string | Kaydın işlendiği, verilen defteri kebir hesabına yapılan birebir başvuru. |
| `action` | string | Kişinin yolculuğun bir aşamasında yaptığı işlem. |
| `actors` | array | Bağlam diyagramında sistemi kullanan kişiler veya istemciler. |
| `adapterVersion` | string | Eşzamanlı uyumluluk kombinasyonunda verilen bağdaştırıcı sürümüne yapılan birebir başvuru. |
| `adapterVersions` | array | Bağdaştırıcı sürümü ekseninde verilen etiketlerin tamamı. |
| `addressableCount` | integer | Belirtilen sınıflandırmaya göre erişilebilir olarak belirlenen kayıtların verilen alt kümesi. |
| `ageIndex` | integer | Bir başlangıç kohortu içinde 1'den başlayan gelişim yaşı. |
| `ageMonths` | integer | Bir öğenin var olduğu veya sonuçlanmayı beklediği sürenin tam ay olarak verilen değeri. |
| `ages` | array | Hâlen devam eden her işin istekteki sıraya göre verilen, tam gün cinsinden devam süresi. Her iş bir işaretle gösterilir. |
| `agents` | array | Kaynak tercih modeli tanımlanmış, kimlikleriyle birlikte verilen taraflar. |
| `ageRange` | object | Tanımlanan ortak yaş ekseninde seçilen ve kesin yaş değerleriyle verilen aralık. |
| `after` | object or string or number | Bir karşılaştırmanın sonrası tarafı veya bir satırın sonraki değeri. Ölçekli çizildiğinde sayı olmalıdır. |
| `afterLabel` | string | Öncesi/sonrası grafiğinin açıklamasında gösterilen sonrası tarafının adı. |
| `aisle` | integer | 1'den başlayarak numaralandırılan depolama koridoru. |
| `aisleClearance` | integer | Kapalı çekmecenin ön yüzünden açıklık düzlemine kadar hareket doğrultusunda verilen mesafe. |
| `aisles` | integer | Paralel depolama koridorlarının sayısı. |
| `aisleSpacing` | number | Bitişik koridorların orta çizgileri arasındaki metre cinsinden mesafe. |
| `alignedLabel` | string | Hizalanmış bir işaretin anlamını gösteren açıklama metni, örneğin isteğin dilinde Hizalı. |
| `aliveThrough` | integer | Ölüm yılı verilmediğinde, kişinin hayatta olduğu bilinen ve verilen son yıl. |
| `allocations` | array | Taraflara veya gruplandırılmış girişimlere tahsis edilen, eksiksiz bir kaynak paketinin kimlikleriyle birlikte verilen payları. |
| `alternatePath` | array | Ortak rota uç noktaları arasındaki alternatif rotanın tam olarak belirtilen sıralı ara noktaları. |
| `alternatives` | array | Verilen bir dil bilgisi kuralında birbirini dışlayan, birebir simge başvurularından oluşan sıralı diziler. |
| `angleUnit` | string | Açısal bir büyüklük için verilen birim. |
| `annualDemand` | number | Bir yılda tüketilmesi beklenen stok birimi sayısı. |
| `answer` | string | Karar ağacındaki bir düğüme gelen kenar üzerinde yer alan yanıt. |
| `answerSeconds` | number | Bir iletişim talebinin yanıtlanması için hedeflenen saniye cinsinden en uzun bekleme süresi. |
| `appliedLoads` | array | Tanımlanan statik modelde kesin konumları veya etki alanlarıyla birlikte verilen yükler. |
| `area` | number | Ortak mekânsal birim cinsinden verilen kat veya bağımsız bölüm alanı. |
| `arrival` | integer or number | Bir kaydın ortak zaman koordinatında verilen varış anı. |
| `arrivalRate` | integer or number | Bir kuyruk modelinde tanımlanan zaman birimi başına verilen iş geliş hızı. |
| `arrivals` | array | Bir şeritteki kayıtların aynı günün ortak saat sistemine göre verilen varış zamanları. |
| `aspect` | string | Bir öncesi/sonrası satırında karşılaştırılan özellik. |
| `artboard` | object | Tanımlanan düzlemsel çizim alanının verilen sınırları. |
| `assemblies` | array | Tek bir tamamlanmış montaj için gereken, kimlikleriyle birlikte verilen alt montajlar ve kopyaları. |
| `assemblyId` | string | Verilen bir montaja veya alt montaja yapılan birebir başvuru. |
| `assessments` | array | Rol ve aday çiftlerine ilişkin benzersiz uygunluk veya hazırlık değerlendirmeleri. |
| `asset` | object | Kimliğiyle birlikte verilen kaynak grafik ve geometrik boyutları. |
| `assets` | array | Ortak bir zaman ufkunda bir portföyün kullanabileceği finansal varlıklar. |
| `assignedSeats` | integer | Bir masa grubunda bir ekibe tahsis edilen çalışma istasyonları. |
| `asOf` | string | Durum anlık görüntüsünün alındığı, 24 saatlik HH:MM biçiminde verilen saat. |
| `attributes` | array | Seçeneklerin karşılaştırıldığı özellikler. |
| `atoms` | array | Tanımlanan sonlu Lewis modelinde kimlikleriyle birlikte verilen atomlar. |
| `atRiskLabel` | string | Kırılgan bir parçanın üzerinde durdukları için risk altında olduğu belirlenen parçaların açıklama metni, örneğin Onunla birlikte düşer. |
| `atRiskTimes` | array | Sağkalım grafiğinin zaman ekseninde işaretlenen ve hesaplanan risk altındaki kişi sayılarının tabloda gösterildiği, 0'dan başlayarak kesin artan sırada verilen zamanlar. |
| `audience` | string | Bir planın veya haritalandırılmış hizmetin hedef kitlesi. |
| `averageAssets` | number | Raporlama dönemi boyunca toplam varlıkların ortalaması. |
| `averageEquity` | number | Raporlama dönemi boyunca net gelirle aynı mülkiyet esasına göre hesaplanan ortalama özkaynak. |
| `axis` | object | Bir spektrumun adlandırılmış tek ekseni, etiketi ile alt ve üst uçları. |
| `averageLabel` | string | Hesaplanan ortalamayı gösteren satırın veya işaretin başlığı. |
| `backLabel` | string | İki sıralı bir düzende bilinçli olarak ertelenen öğelerin yer aldığı arka sıranın adı, örneğin Beklemeye alınanlar. |
| `backstage` | string | Yolculuğun bir aşamasında müşterinin görmediği hizmet faaliyeti. |
| `ballots` | array | Birbirinden farklı sıralı tercih pusulası kayıtları ve bunlar için verilen adetler. |
| `bands` | array | Kullanıma göre fiyatlandırılan bir miktarın aralıkları. |
| `bandwidth` | number or integer | Tanımlanan yoğunluk modelinde gözlem ekseninin birimi cinsinden verilen yumuşatma destek aralığının yarı genişliği. |
| `bankTransactions` | array | Varsa açıkça bilinen mutabakat gruplarıyla birlikte verilen banka hesap özeti kayıtları. |
| `bars` | array | Çubuk veya sütun grafiğinin çubukları. |
| `base` | number | Duyarlılık analizindeki değişimlerin ölçümünde başlangıç alınan, verilen temel senaryo sonucu. |
| `baseCharge` | integer | Kademeli kullanım aralıkları uygulanmadan önce ödenmesi gereken sabit ücret. |
| `baseLabel` | string | Duyarlılık analizinin temel senaryosunu adlandıran başlık, örneğin Temel senaryo. |
| `baselineCount` | integer | Referans süreç sınırlarını tahmin etmek için kullanılan başlangıç ölçümlerinin sayısı. |
| `basket` | string | Kaydedilen bir satın alma işleminin tam sepet kimliği. |
| `baskets` | array | Birlikte satın alınan ürünleri içeren adlandırılmış sepetler veya fişler. |
| `bay` | integer | Ön enine koridordan itibaren 1'den başlayarak numaralandırılan ürün toplama konumu. |
| `bays` | integer | Bir sıra veya koridor boyunca tekrarlanan çalışma veya depolama konumlarının sayısı. |
| `baySpacing` | number | Ardışık ürün toplama konumları arasındaki metre cinsinden mesafe. |
| `benefit` | integer | Seçilen bir projeye atfedilebilen, tam birimlerle ifade edilen ve diğer faydalarla toplanabilen fayda. |
| `benefitUnit` | string | Toplanabilir proje faydalarının ortak birimi. |
| `better` | string | Bir ölçüt için verilen olumlu yön, daha yüksek veya daha düşük. |
| `ball` | object | Tanımlanan saha konumlarının anlık görüntüsünde topun kaleye doğru verilen referans noktası. |
| `basis` | string | Grafik değerlerinin miktar mı yoksa tek bir bütünün yüzdeleri mi olduğu. |
| `bearing` | integer | Tanımlanan kuzey/doğu düzleminde rüzgârın geldiği yönün saat yönünde derece cinsinden verilen açısı. Rüzgâr durgunsa açıkça null değeri verilir. |
| `bids` | array | Bir tahsis emir defterinde kimlikleri belirtilen fiyat ve miktar emirleri. |
| `billedQuantity` | integer | Eşleştirilen bir fatura kaleminde ücretlendirilen ve tam sayı olarak verilen birim sayısı. |
| `billedUnitPrice` | number | Eşleştirilen bir fatura kaleminde birim başına ücretlendirilen ve girdi olarak verilen fiyat. |
| `bleed` | number | Çizimin nihai kesim sınırlarının her bir kenarından dışarı taşması için verilen pay. |
| `bonds` | array | Tanımlanan sonlu modelde kesin olarak belirtilen atomlar arasında kimlikleriyle birlikte verilen bağlar. |
| `boats` | array | Verilen referans seviyesinde yüzen bağlı tekneler olarak çizilen ve her biri kendisi için verilen değere göre bu seviyeyle karşılaştırılan öğeler. |
| `both` | integer | İki kümeli bir anlık görüntüde tanımlanan iki kümenin tam olarak ikisine de dâhil olan nüfus. |
| `backgroundTint` | integer or number | Tanımlanan tek bir baskı renklendiricisinin verilen arka plan bileşeni. |
| `bc` | string | İkinci ve üçüncü kümelerin kesişiminin etiketi. |
| `before` | object or string or number | Bir karşılaştırmanın öncesi tarafı veya bir satırın önceki değeri. Ölçekli çizildiğinde sayı olmalıdır. |
| `beforeLabel` | string | Öncesi/sonrası grafiğinin açıklamasında gösterilen öncesi tarafının adı. |
| `belowLabel` | string | Verilen referans çizgisinin üzerinde veya altında, çizgiye eşit ya da daha düşük bir değerde bulunan işaretin anlamını gösteren açıklama metni, örneğin Bu fiyatta kârlı. |
| `bestFor` | string | Bir seçeneğin hangi durumlarda doğru tercih olduğu. |
| `billingMode` | string | Kullanım aralıklarının nasıl faturalandırıldığı. |
| `birthAssignment` | string | Doğumda yapılan ve açıkça belirtilen cinsiyet ataması. Atama yapılmadığına dair verilen beyan da buna dâhildir. |
| `birthYear` | integer | Kişinin Gregoryen takvimine göre verilen doğum yılı. |
| `bins` | array | Verilen sayısal aralıklar ve bu aralıklardaki gözlem sayıları. |
| `binWidth` | integer | Eşit genişlikli aralıklara ayrılmış bir dağılımdaki her aralığın genişliği. |
| `booked` | number | Raporlanan para birimi ve dönem esasına göre kesinleşen rezervasyonların tutarı. |
| `bottomHeight` | integer | Dikey bir gösterimin verilen alt kenar yüksekliği. |
| `breakdown` | array | Bir bütünün ayrı gösterilen bir parçası için verilen ve toplamları tam olarak o parçaya eşit olan alt parçalar. |
| `breakdownOf` | string | Bir bütünün alt parçalara ayrılan parçasının birebir etiketi. |
| `breakers` | array | Bir devre kesici panosunun numara sırasına göre verilen devreleri. Her devre için kendi kapasitesine göre yükü ve devre kesicinin açıp açmadığı belirtilir. |
| `bits` | string | Tanımlanan Boole değişkeni sırasındaki tam giriş biti kombinasyonu. |
| `block` | string | Bir girdinin tuvaldeki hangi sabit bloğu doldurduğu. |
| `blockers` | array | Birlikte tek bir bariyer oluşturan ve her biri tabandan yukarıya doğru bir duvar sırası olarak çizilen engeller. |
| `blockersLabel` | string | Engellerin oluşturduğu bariyerin, üzerlerinde başlık olarak gösterilen adı. |
| `blocks` | array | Bir tuvalin her biri maddeler içeren etiketli blokları veya adlandırılmış bir çerçevenin sabit öğeleri. |
| `boardSize` | integer | Eksiksiz ve sonlu bir oyun tahtasının her ekseni için verilen kesişim noktası sayısı. |
| `borderWidth` | integer or number | Kaynak grafiğin tanımlanan koordinat birimi cinsinden verilen kenarlık kalınlığı. |
| `bottomLeft` | string | Sol alt çeyreğin etiketi. |
| `bottomRight` | string | Sağ alt çeyreğin etiketi. |
| `bottom` | integer or number | Kaynağın alt sınırından içeri doğru tanımlanan koordinat birimi cinsinden verilen mesafe. |
| `boundary` | object | Diğer tüm grupları içinde barındıran dış grup. |
| `boxes` | array | Konumları, bağlam hiyerarşisindeki tüm üst öğeleri ve kaynaktaki yığın düzeyleri kesin olarak verilen opak kutuların kapladığı alanlar. |
| `branches` | array | Merkezî bir konudan ayrılan dallar. |
| `branchLabel` | string | Dal adlarının üstündeki başlık. |
| `budget` | integer or number | Bir paket, uygun teklif veya taahhüt defteri için tanımlanan tutar birimi cinsinden verilen harcama sınırı. |
| `buffers` | array | Her biri kalan payı ve bu payı zorlayan risk tutarı ortak bir birimle ifade edilen, sağlanan güvenlik tamponları. |
| `buffer` | integer | Bir plan veya devreye alma için belirtilen, tam sayı cinsinden beklenmedik durum yedeği. |
| `bufferUsed` | integer | Bir kontrol noktası itibarıyla beklenmedik durum yedeğinden kullanılan tam birim sayısı. |
| `buckets` | array | Sağlanan tek bir miktardan kesin öncelik sırasına göre doldurulan sınırlı kademeler. Her kademe kapasitesi kadarını alır ve fazlası bir sonraki kademeye geçer. |
| `cabinetDepth` | integer | Dolabın arka yüzünden kapalı ön yüzüne kadar çekmecenin hareket ekseni boyunca ölçülen, sağlanan uzunluk. |
| `calendars` | array | Normalde haftanın tam olarak hangi günlerinin hesaba katıldığını belirten, kimlikleri tanımlı çalışma takvimleri. |
| `callouts` | array | Bir konunun bölümlerini işaret eden etiketler. |
| `candidateLabel` | string | Aday sütununun üzerindeki başlık. |
| `candidates` | array | Puanlamaya veya sıralamaya dayalı bir karardaki seçenekler. |
| `candidateStarts` | array | Karşılaştırmada yeri değiştirilebilen görev için sağlanan iki etiketli başlangıç konumu. |
| `capitalCall` | number | Belirtilen dönemde yatırımcıların bir fona ödediği sermaye. |
| `cards` | array | Kart düzenindeki kartlar. |
| `capacity` | integer or number | Bir kaynağın taahhütlerle aynı esasa göre açıkça sağlanan kullanılabilir miktarı. |
| `capacityLabel` | string | Açıkça belirtilen kullanılabilir kaynak miktarını adlandıran başlık. |
| `cars` | array | Sağlanan adlandırılmış asansör kabinleri veya asansör grupları ve hizmet verdikleri katların tam listesi. |
| `cartonLength` | number | Koli tabanının paletin uzunluğu doğrultusunda sağlanan uzunluğu. |
| `cartonWidth` | number | Koli tabanının paletin eni doğrultusunda sağlanan genişliği. |
| `cashFlows` | array | Sermaye projelerine ait tarihli parasal tahsilatlar veya ödemeler. |
| `cashReceived` | number | Belirtilen sözleşme veya mahsuplaşma kayıtlarının tamamı için dönem içinde fiilen tahsil edilen nakit. |
| `caught` | integer | Bir güvenlik ağının, kontrolün veya politikanın açıklarından geçen birimlerin yanı sıra, engellediği sayılan birimlerin sağlanan tam sayı değeri. |
| `ceiling` | number | Doygunluğa ulaşan bir kanalın modellenen tepkisinin sınır değeri. |
| `censored` | integer | Belirtilen yaşta olay gözlenmeden gözlemi sona eren denekler. |
| `centerSeats` | integer | Bir sıranın orta bloğundaki koltuk sayısı. |
| `challenges` | array | Dayanak oluşturan belirli gerekçelerle ilişkilendirilerek sağlanan itirazlar ve bunlara verilen yanıtlar. |
| `changeLabel` | string | Önceki döneme göre hesaplanan değişimin üzerindeki başlık, örneğin Temmuza göre. |
| `channels` | array | Harcama tutarları ve modellenen tepki parametreleriyle birlikte adlandırılmış medya kanalları. |
| `cheap` | number | Belirli bir fiyatı aşırı ucuz bulanlar da dahil olmak üzere ucuz bulan anket katılımcılarının oranı. |
| `checkpoints` | array | Kurtarma kopyaları, tarihli durum gözlemleri veya tarihli tahmin aralıkları gibi kaydedilmiş kontrol noktaları. |
| `choice` | string | Bir sonucun ait olduğu karar seçeneği. |
| `choices` | array | Adları açıkça belirtilmiş boyutlara ait, sağlanan kategorik seçenekler. |
| `claim` | string | Argüman diyagramında incelenmek üzere sağlanan ana önerme. |
| `claims` | array | Olay başına ortak bir kurala göre değerlendirilen, sağlanan bağımsız hasar vakaları. |
| `classes` | array | Nominal değerleriyle birlikte adlandırılmış bilet sınıfları. |
| `clientVersion` | string | Eşzamanlı uyumluluk birleşiminde sağlanan istemci sürümüne yapılan tam başvuru. |
| `clientVersions` | array | İstemci sürümü ekseninde sağlanan eksiksiz etiketler. |
| `cliffMonths` | integer | İlk hak kazanımından önceki hizmet süresi, ay cinsinden. |
| `closePrice` | number | Gözlemlenen tek bir seans için sağlanan kapanış fiyatı. |
| `closures` | array | Normal çalışma takvimini askıya alan, sağlanan istisna tarihleri. |
| `cohort` | string | Bir gözlemin ait olduğu kesin kohort. |
| `color` | string | Kesit görünümünde gösterilen fiziksel malzemenin veya bileşenin altı basamaklı onaltılık sabit değerle belirtilen rengi. |
| `combinations` | array | Her kategorik boyut için sağlanan seçeneklerden tam olarak birini içeren adlandırılmış seçimler. |
| `completed` | integer | Bir dönemde tamamlanıp kalan açık işlerden düşülen, tam sayı olarak sağlanan iş miktarı. |
| `commissionPercent` | number | Bir kademede hesaba yazılan sipariş tutarının yüzdesi olarak ifade edilen marjinal satış komisyonu. |
| `commitments` | array | Kapasitenin bir kısmını kullanılmadan bırakabilecek veya kapasiteyi aşabilecek, sağlanan planlı kaynak talepleri. |
| `compartments` | array | Tek bir kabın sağlanan sıradaki eşit ve sabit boyutlu bölmeleri. Her bölme, sayılabilir birimler hâlinde çizilen ve girdi olarak sağlanan bir miktar içerir. |
| `capInsets` | object | Her eksende sabit köşe bölgelerini ve ortadaki tek bir esneme bandını tanımlayan, kaynak koordinatlarında sağlanan iç kenar mesafeleri. |
| `categories` | array | Grafiğin kategori ekseni veya gruplandırılmış neden dalları boyunca sıralanan etiketler. |
| `category` | string | Kartın üst kısmındaki kategori üst başlığı veya sayılan bir nedenin kategorisine yapılan tam başvuru. |
| `cells` | array | Her biri `row` ve `column` ile konumlandırılan ızgara hücreleri. |
| `children` | array | Özgün sıralarıyla sağlanan alt öğe üyelikleri. |
| `chromosomes` | array | Örnek olarak gösterilen eksiksiz bir kromozom takımında, sentromer taşıyan homologlara ait kimlikleri belirtilerek sağlanan kayıtlar. |
| `clauses` | array | Her biri alternatif dizilerini ve yinelenme sınırlarını koruyan, sıralı olarak sağlanan belirteç dil bilgisi kuralları. |
| `classLabels` | object | Sınıflandırma grafiğindeki sabit sınıfların isteğe bağlı eksiksiz çevirileri. |
| `cliffLabel` | string | Düzenli bir durumun aniden düzensiz bir duruma dönüşebileceği sınırı adlandıran başlık, örneğin Rehavet eşiği. |
| `causes` | array | Neden-sonuç analizinde bir kategori altında gruplandırılan veya kontrol kaybına yol açan yolları tam olarak belirten nedenler. |
| `center` | string | Bir halkanın, kesişim bölgesinin veya önerilen değişiklik panelinin ortasına çizilen etiket. |
| `cd` | string | Üçüncü ve dördüncü kümelerin kesişim etiketi. |
| `centerLabel` | string | `center` değerinin neyi ifade ettiğini belirten başlık, örneğin Ortak hedef. |
| `championLabel` | string | Eleme tablosunda genel galibin unvanını belirten başlık, örneğin Şampiyon. |
| `change` | string | Bir ölçüt için sağlanan ve yazıldığı gibi gösterilen değişim. |
| `changeovers` | array | Belirli çalışma durumları arasındaki geçiş yönüne göre sağlanan hazırlık süreleri. |
| `changes` | array | Önce/sonra satırları. |
| `attacks` | array | Süreleri belirtilen vuruş birimiyle ifade edilen, sıralı olarak sağlanan müzikal ses başlangıçları. |
| `barres` | array | Tek bir perdede tek parmakla basılan belirli çalgı tellerinin sağlanan aralıkları. |
| `baseId` | string | Belirtilen çokyüzlü katlama yönünün dayandığı kesin kaynak yüz. |
| `characteristics` | array | Aralarındaki ilişkiler ve ikili korelasyonlar gösterilen, sağlanan teknik özellikler. |
| `characteristicId` | string | Sağlanan bir teknik özelliğe yapılan tam başvuru. |
| `characteristicIds` | array | Sırasız bir korelasyon çiftindeki sağlanan teknik özelliklere yapılan tam başvurular. |
| `check` | object | Yeniden deneme akışının döngü içinde geri döndüğü karar. |
| `checked` | boolean | Görevin tamamlanıp tamamlanmadığı. |
| `chasm` | string | Benimseme eğrisinde erken benimseyenlerle erken çoğunluk arasındaki boşluğa ilişkin not. |
| `chip` | string | Bir adımdaki kısa rozet metni. |
| `chipKind` | string | Bir adımın rozetinde yer alan içerik türü. |
| `code` | string | `codes` içindeki bir girdiyi adlandıran, tek harf veya rakamdan oluşan kısa işaret kodu. |
| `codes` | array | Kodlanmış bir ızgaradaki her kodu ve anlamını gösteren açıklama anahtarı. |
| `cohorts` | array | Aynı zamanda başlayan gruplar, her grubun başlangıçtaki üye sayısı ve sonraki her dönemde koruduğu üyeler. |
| `colorants` | array | Belirtilen renk ayrımı modeline göre kimlikleriyle birlikte eksiksiz olarak sağlanan baskı mürekkebi bileşenleri. |
| `column` | integer or string | Sözleşmede belirtildiği üzere sıfır tabanlı bir dizin veya sağlanan sütun kimliğinin tam değeriyle belirtilen hücre sütunu. |
| `committed` | number | Zaten kayda alınmış işler hariç, satış sürecinde taahhüt edilen ek iş tutarı. |
| `comparisonLabel` | string | Sağlanan karşılaştırma grubunun veya serisinin tam görünen adı. |
| `comparisonValue` | number | Karşılaştırma öğesi için aynı gözlem esasına göre sağlanan eşzamanlı değer. |
| `componentUses` | array | Kimlikleri belirtilen alt montajların her bir kopyası için sağlanan bileşen miktarları. |
| `containers` | array | Katmanı, istifi ve boşaltma yeri belirtilen, kimlikleri tanımlı kutular. |
| `contracts` | array | Bildirim ve yenileme tarihleriyle birlikte adlandırılmış ticari sözleşmeler. |
| `contribution` | number | Değişken maliyetler düşüldükten sonra gelirle aynı para biriminde sağlanan ürün katkı payı. |
| `controlCount` | integer | Bir deneyin kontrol grubunda gözlemlenen toplam denek sayısı. |
| `controlSuccesses` | integer | Kontrol grubunda gözlemlenen dönüşümler. |
| `coreRadius` | number | Sarılı malzemenin altında kalan göbek dış yüzeyinin sağlanan yarıçapı. |
| `correlation` | number | Belirtilen iki varlığın getirileri arasındaki korelasyon katsayısı. |
| `cost` | integer or number | Bölünemeyen bir proje için gereken yatırım veya sağlanan bir teklifin karşılaştırılabilir toplam tutarı. |
| `costCells` | array | Açıkça tanımlanmış senaryo–seçenek çiftleri için eksiksiz olarak sağlanan maliyet gözlemleri. |
| `courses` | array | Belirtilen sırayla sağlanan, kimlikleri tanımlı ve kırpılmış örgü sırası örnekleri. |
| `columnAxis` | string | Sütun ekseninin etiketi. |
| `columns` | array | Bir tablonun veya ızgaranın sütunları. |
| `components` | array | Tek bir montajın parçaları veya bir katmanda listelenen parçalar. |
| `coefficients` | array | Adlandırılmış X ve Y değişkenlerine bire bir karşılık gelen, sıralı olarak sağlanan doğrusal katsayılar. |
| `conclusion` | object | Sağlanan düğümlerin bir alt kümesinden çıkarılan bulgunun etiketi ve döngü sırasına göre üye düğümleri. |
| `constraints` | array | Sürekli bir uygun çözüm bölgesi tanımlayan, adlandırılarak sağlanan doğrusal eşitsizlikler. |
| `contours` | array | Açıkça belirtilen bir uzamsal modele göre kimlikleriyle birlikte sağlanan kapalı hedef sınırları. |
| `cons` | array | Aleyhteki görüşler. |
| `consLabel` | string | Aleyhteki görüşlerin üzerindeki başlık. |
| `consumers` | array | Bir merkezden veri okuyan düğümler. |
| `contenderLabel` | string | Sabit sayıdaki yer için kimlerin yarıştığını belirten başlık, örneğin Adaylar veya Stok kodları (SKU). |
| `contenders` | array | `capacity` ile belirlenen sabit sayıdaki yer için yarışanların sağlanan tam adları. İstekte yerleştirilenler önce listelenir. |
| `continuation` | array | Yeniden deneme denetimi başarıyla geçildikten sonraki adımlar. |
| `condition` | string | Gözlemlenen durumu kişi bazında eşleştirilen, sağlanan fenotip. |
| `consultandId` | string | Danışmanlık almak isteyen ve bilgileri sağlanan kişiye yapılan tam başvuru. |
| `count` | integer | Bir aralıktaki, kohorttaki, kategori birleşimindeki veya tam bir yörüngedeki sağlanan gözlem ya da üye sayısı, yüz birimlik eksiksiz bir bileşimdeki birim sayısı, bir Petri ağı yerinde açıkça sağlanan belirteç sayısı, belirtilen bir Lewis bağındaki ortak elektron çifti sayısı veya belirtilen bir işlemin tükettiği ya da ürettiği ardışık simge sayısı. |
| `countLabel` | string | Sağlanan sayıların üzerindeki başlık, örneğin kohort satırlarının yanındaki Başlangıçtaki üye sayısı. |
| `counts` | array | Ardışık ve eşit genişlikteki dağılım aralıkları için sağlanan gözlem sayıları. |
| `cutoff` | integer | Belirtilen bir sevkiyat için geçen sürenin dahil edilen üst sınırı. |
| `days` | number | Mevcut durumda geçen gün sayısı. |
| `deadline` | integer | Belirtilen modele göre gerekli tüm görevleri bitirmek için sağlanan azami süre. |
| `deals` | array | Aynı komisyon dönemine yazılan, kronolojik sıradaki sonuçlanmış satışlar. |
| `defectPercentages` | array | Sabit bir örnekleme kuralı için 0–100 ölçeğinde sağlanan ana kütle kusur yüzdeleri. |
| `deliverySite` | object | Sevkiyatın nihai varış yeri için sağlanan koordinatlar ve etiket. |
| `demand` | integer | Bir kapasite dönemindeki geçici talebin tahmini birim sayısı. |
| `peakDemand` | number | Bir kaynağın karşılaması gereken, `capacity` değeriyle aynı birimde sağlanan tahmini en yüksek talep. |
| `demandLabel` | string | Sağlanan en yüksek talep değerlerinin neyi ölçtüğünü belirten başlık, örneğin Tahmini en yüksek talep. |
| `devices` | array | Raf konumları ve elektrik yükleriyle birlikte kurulu ekipmanlar. |
| `dimensionUnit` | string | Paketlerin dış boyutları için sağlanan ortak uzunluk birimi. |
| `directDistance` | number | Bir çıkış noktasından teslim alma yerine doğrudan güzergâh üzerinden sağlanan mesafe. |
| `dispatches` | array | Son kabul zamanları ortak bir zaman ölçeğinde belirtilen, adlandırılarak sağlanan hareketler. |
| `displayDistance` | integer | Ekranın ortak kesit ekseninde verilen yatay konumu. |
| `displayPlane` | object | Ekranın görüş hattı kesitinde verilen konumları ve düşey sınırları. |
| `distance` | integer | Tanımlanan doğrudan değer/kopyalama kod çözme modelinde geçerli çıktı konumundan geriye doğru bayt cinsinden verilen ofset. |
| `densityModel` | string | Açıkça verilen matematiksel yumuşatma modeli. Gözlenen değerlerden ve çıkarım yoluyla elde edilen anakütle dağılımından farklıdır. |
| `correlations` | array | Tam olarak belirtilen teknik özellik çiftleri arasında verilen nitel korelasyonlar. |
| `coverage` | string | Verilen gözlemlerin eksiksizlik durumunun ve gerektiğinde başlangıç koşulunun açık beyanı. |
| `crossings` | array | İpliklerin yerel olarak birbirinin üstünden veya altından geçirilmesi için kaynak sırasıyla verilen işlemler. |
| `crossoverLabel` | string | Hesaplanan getirinin yatırılan toplam tutara ilk kez ulaştığı dönemin açıklaması, örneğin Getiri katkı paylarını geçiyor. |
| `criteria` | array | Adayların veya seçeneklerin değerlendirildiği ölçütler. |
| `critical` | number | Bir birikim haznesinin kararsız hâle geldiği, içeriğiyle aynı ölçekte verilen seviye. |
| `currentLabel` | string | Verilen güncel değerlerin veya değerlendirme sonucunda belirlenen değerlerin adı, örneğin bir olgunluk göstergeleri açıklamasındaki mevcut düzey işareti. |
| `currentLevel` | string | Bir öğenin mevcut değerlendirmede yer aldığı düzeyin verilen tam adı. |
| `currentStage` | string | Bir yolculukta ulaşılan aşamanın verilen tam başlığı. |
| `currentMarker` | object | Mevcut düzeyin tam değeri ve bu düzeyi belirten açıklama. |
| `cta` | string | Bir fiyatlandırma kademesindeki eylem çağrısı metni. |
| `cycles` | array | Her birinin dönemi, ulaştığı düzey ve bu düzeyi koruyan standartla birlikte zaman sırasına göre verilen ardışık iyileştirme döngüleri. |
| `customerNeeds` | array | Göreli önem ağırlıkları açıkça belirtilerek verilen müşteri ihtiyaçları. |
| `cut` | object | Son katlanmış hâliyle yaprağın koordinat sisteminde verilen, tüm katmanları kesen çokgen. |
| `dataType` | string | Bir veri alanının yazıldığı biçimiyle türü (uuid, text, timestamp). |
| `date` | string | Bir olayın yazıldığı biçimiyle gerçekleşme zamanı. |
| `dateLabel` | string | Tarih sütununun başlığı. |
| `delta` | number | Bir istatistikteki değişim. |
| `deltaUnit` | string | Bir istatistikteki değişimin birimi. |
| `department` | string | Bir üyenin bağlı olduğu bölüm. |
| `deathYear` | integer | Bir kişinin Miladi takvime göre verilen ölüm yılı. |
| `delay` | string | Geciken bir öğe için yazıldığı biçimiyle verilen gecikme süresi, örneğin 2 hf. |
| `deceased` | boolean | Kişinin vefat edip etmediğine ilişkin açıkça verilen bilgi. |
| `departure` | number | Eşleştirilmiş bir kaydın ortak zaman koordinatında verilen ayrılış anı. |
| `departments` | array | Bir yöneticinin sorumluluğundaki bölümler. |
| `denominators` | array | Dizinli paylarla veya kategorilerle bire bir eşleşecek şekilde verilen toplam sayılar. |
| `denominator` | integer | Kesin bir payın hesaplanmasına temel oluşturan toplam birim sayısı. Açıkça null verilmesi, toplamın bilinmediği anlamına gelir. |
| `description` | string | Bir başlığın, adın veya etiketin altındaki ikincil metin. |
| `depth` | integer or number | Bir odanın veya mobilyanın planda kapladığı alanın ikinci eksen boyunca verilen yatay uzunluğu. |
| `destination` | object | Bir kaydın taşınacağı, mevcut konumuyla aynı eksenlerde `x` ve `y` ile verilen konum. |
| `detailLabel` | string | Her dalın ortak konunun hangi yönünü kendine uyarladığını gösteren bölümün başlığı. |
| `detractorsLabel` | string | Net Tavsiye Skoru için 0 ile 6 arasında, her iki sınır da dâhil olmak üzere puan veren eleştirmenlerin çevrilmiş grup adı. |
| `dimensions` | array | Adlandırılmış kategorik faktörler ve bunlar için verilen seçenekler. |
| `direction` | string | Hareketin yönü. Bir istatistiğin artması, azalması veya sabit kalması ya da bir kolun ana akıştan yukarı veya aşağı doğru ayrılması. |
| `downLabel` | string | Akıştan aşağı doğru ayrılan kollar için verilen sınıfın adı. |
| `distanceFromStart` | number | Bir durağın kendi hattı boyunca ilk durağa olan, `distanceUnit` cinsinden verilen uzaklığı. İlk durak için 0. |
| `distanceUnit` | string | Rota mesafeleri için verilen ortak birim. |
| `distribution` | number | Dönem içinde fon yatırımcılarına nakit olarak geri ödenen tutar. |
| `doLabel` | string | Yapılması gerekenler bölümünün başlığı. |
| `dontLabel` | string | Yapılmaması gerekenler bölümünün başlığı. |
| `dropLabel` | string | Her aşamada bir önceki aşamaya göre kaybedilen, hesaplanıp yuvarlanmış payı adlandıran başlık, örneğin Önceki aşamaya göre kayıp, yuvarlanmış. |
| `donts` | array | Kaçınılması gerekenler. |
| `dos` | array | Yapılması gerekenler. |
| `doors` | array | Geri sayımın sırayla dizilmiş numaralı bölmeleri. Her bölme, ilgili iş tamamlandığında açılır. |
| `dropped` | array | Bir grupta elenen veya gözden kaçan öğeler için verilen büyüklükler. Her öğe bir işaretle gösterilir. |
| `drawerDepth` | integer | Bir çekmecenin öteleme ekseni boyunca verilen uzunluğu. |
| `drawerHeight` | integer | Bir çekmecenin verilen düşey yüksekliği. |
| `drawers` | array | Bir dolabın yukarıdan aşağıya sıralanan çekmeceleri. Her kategoriye bir çekmece karşılık gelir ve her çekmece için tam sayı olarak bir adet değeri verilir. |
| `drawerTravel` | integer | Çekmecenin tamamen kapalı konumundan itibaren ölçülen, istenen öteleme mesafesi. |
| `drawerWidth` | integer | Çekmecenin hareket eksenine dik doğrultuda verilen genişliği. |
| `drivingForces` | array | Önerilen bir değişikliği destekleyen, açıkça verilen nitel faktörler. |
| `drivers` | array | Bir volanı döndüren kuvvetler. |
| `driverId` | string | Tanımlanan mekanik güç aktarım sistemindeki tahrik bileşeninin verilen tam kimliği. |
| `driverLength` | integer | Üst tahrik piminin belirtilen uzunluk biriminde verilen uzunluğu. |
| `duration` | integer or number | Bir etkinlik için geçen sürenin ortak birimde verilen değeri. |
| `durations` | array | Ölçtükleri etkinliklerle aynı sırada verilen süreler. |
| `demandRate` | integer or number | Modellenen bir stok için belirtilen zaman birimi başına verilen tüketim hızı. |
| `deposit` | number | Bileşik getiri sağlayan bakiyeye her dönemin başında eklenen, tüm dönemler için eşit olarak verilen tutar. |
| `depositLabel` | string | Bileşik getiri sağlayan bakiyeye yatırılan parayı adlandıran başlık, örneğin Katkı paylarınız. |
| `depletionLabel` | string | Mevcut kullanım hızlarıyla tüketilen kapasitenin hesaplanan tükenme anını adlandıran başlık, örneğin Saatler tükeniyor. |
| `durationLabel` | string | Çizimdeki sürelerin neyi gösterdiğini belirten başlık, örneğin Aşamada geçen ortalama gün sayısı. |
| `durationUnit` | string | Geçen sürelerin verildiği ortak birimin tam adı. |
| `earliest` | integer | Üç noktalı tahminde başlangıçtan en erken tamamlanma anına kadar geçen süre için verilen değer. |
| `earliestDate` | string | Açıkça kaydedilmiş bir tahmin aralığında verilen en erken teslim tarihi. |
| `elapsed` | integer | Ardışık sürelerin başlangıcından bu yana geçen, bu sürelerin ortak biriminde verilen zaman. |
| `earnedValue` | number | Raporlama tarihine kadar gerçekleştirilen işlerin bütçelenmiş birikimli değeri. |
| `edgeLabel` | string | Düğümler arasında çizilen bağlantının gösterge açıklamasında belirtilen anlamı, örneğin Entegre veya Paylaşılan hesaplar. |
| `edges` | array | Düğümler arasındaki bağlantılar. |
| `effect` | object | Bir neden-sonuç analizinin açıkladığı sorun veya sonuç. |
| `effectiveDate` | string | Kaydedilen bir olayın veya değişikliğin yürürlüğe girdiği tarih olarak verilen değer. |
| `effectLabel` | string | Sayımlara dayalı bir neden-sonuç diyagramında gözlenen sonucun kısa adı. |
| `elements` | array | Bir kümenin veya kesişimin elemanları. |
| `end` | integer or number or string | Bir aralığın sonu. Yazıldığı biçimiyle bir tarih, sayısal bir sınır veya tam sayı türünde bir yuva dizini olabilir. |
| `exposure` | number | Bir güvenlik tamponunun payını veya bir riskin sınırlarını zorlayan, aynı birimde verilen baskı veya talep. |
| `exposureLabel` | string | Maruziyetlerin neyi ölçtüğünü belirten başlık, örneğin Olumsuz senaryoda FAVÖK (EBITDA) kaybı. |
| `risks` | array | Her biri için risk iştahı, tolerans ve kapasite sınırları ile mevcut maruziyetin ortak bir ölçüyle verildiği riskler. |
| `appetite` | number | Bir kuruluşun bilinçli olarak kabul ettiği riskin maruziyetle aynı ölçüde verilen üst sınırı. |
| `tolerance` | number | Bir risk için risk iştahının ötesinde kabul edilebilir sapmanın maruziyetle aynı ölçüde verilen üst sınırı. |
| `endLabel` | string | Rotaların bittiği yerin adı. `startLabel` alanının bitişteki karşılığıdır. |
| `endMinute` | integer | Tekrarlanan bir çalışma aralığının sona erdiği anın yerel saatle gece yarısından itibaren dakika cinsinden değeri. |
| `endPercent` | number | Verilen bir sınırın yüzde puan cinsinden bitiş değeri. 1, %1 anlamına gelir. |
| `energyReference` | string | Enerji koordinatları için verilen ortak referans. |
| `entries` | array | Bir listenin, zaman çizelgesinin, sıralamanın veya adlandırılmış sıralı ölçeğin kayıtları. |
| `entrances` | array | İnsanların geçtiği, paralel olarak verilen geçiş kapıları. Her kapı için o anda bekleyen kuyruk, sayım aralığında içeri alınan kişi sayısı ve kapının kapalı olup olmadığı belirtilir. |
| `entities` | array | Bir veri modelinin varlıkları. Her varlık, alanlarının listelendiği bir kutu olarak çizilir. |
| `endpoints` | array | Bir bağlantının veya rotanın verilen mekânsal başlangıç ve bitiş noktaları. |
| `entity` | string | Bir alanın ait olduğu varlığın `id` değeri. |
| `equipment` | array | Belirtilen bir katta kimlikleriyle birlikte verilen ekipmanların kapladığı alanlar ve gerekli bakım bölgeleri. |
| `eventCount` | integer | Belirli bir takip yaşında hâlâ risk altında olan katılımcılarda gözlenen olay sayısı. |
| `eventDate` | string | Adı belirtilen değişikliğin yürürlüğe girdiği kesin takvim tarihi olarak verilen değer. |
| `eventLabel` | string | Verilen bir olayın veya değişikliğin kendi sınırında gösterilen kısa etiketi. |
| `events` | array | Bir zaman çizelgesindeki noktalar veya sınırları açıkça belirtilmiş aralıklar. |
| `evidence` | string | Bir savı desteklemek için verilen gözlem veya kaynak önermesi. Koşullu olabilirlik oranı modellenen gözlenmiş bir önerme de buna dâhildir. |
| `evidenceRecords` | array | Her biri için kanıtın kaynağı tek bir üst kayda kesin olarak bağlanan kayıtlar. |
| `excessLabel` | string | Planlanan taahhütlerin kapasiteyi ne kadar aştığını gösteren hesaplanmış miktarı adlandıran başlık. |
| `expectedReturn` | number | Belirtilen zaman ufku için varlığın yüzde cinsinden beklenen getirisi. |
| `expensive` | number | Belirli bir fiyatı pahalı bulan anket katılımcılarının payı. Fiyatı aşırı pahalı bulanlar da dâhildir. |
| `experiments` | array | Belirli çözüm önerileriyle bire bir ilişkilendirilerek verilen test önerileri. |
| `expiryYear` | integer | Kira sözleşmesinin sona erdiği takvim yılı. |
| `externals` | array | Kapsamdaki sistemin kullandığı veya bu sisteme çağrı yapan dış sistemler. |
| `entrants` | array | Eksiksiz olduğu beyan edilen bir turnuva eşleşme tablosunda kimlikleriyle birlikte verilen yarışmacılar. |
| `electronPairs` | array | Belirli atomlara bağlı, kimlikleriyle birlikte verilen bağ yapmayan elektron çiftleri. |
| `exclusion` | object | Tanımlanan akış modelinde satır içi metnin kullanamayacağı, ayrılmış bölge olarak verilen alan. |
| `eyeDistance` | integer | Gözün ortak kesit ekseninde verilen yatay konumu. |
| `eyeHeight` | integer | Görüş hattı kesitinde verilen göz yüksekliği. |
| `facings` | integer | Bir ürün dizisinde yan yana görünen paket sayısı. |
| `factor` | number | Ölçülen bir niceliğin her tam aralık için verilen çarpımsal değişim katsayısı. |
| `factors` | array | Önerilen stratejilerin atıfta bulunduğu, kimlikleri belirtilmiş iç ve dış faktörler. |
| `faces` | array | Düzlemdeki kesin hücre konumlarında kimlikleriyle birlikte verilen çokyüzlü yüz panelleri. |
| `failedSupplierId` | string | Atama modelinden çıkarılan tedarikçiye yapılan kesin başvuru. |
| `failure` | string | Bir süreçte aksadığı işaretlenen tek aşamada neyin ters gittiği. |
| `firstAcceptedCount` | integer | İlk incelemede onay alan başlangıç kohortu üyelerinin sayısı. |
| `firstCompletion` | integer | Tekrarlanan bir eylemin ilk tamamlanmasına kadar geçen süre için verilen değer. |
| `firstDue` | integer | Tekrarlanan iş aralığının başlangıcından itibaren ölçülen, verilen ilk son teslim zamanı. |
| `firstOnly` | integer | Belirli bir andaki kapsam görünümünde yalnızca ilk kümeye ait nüfus. |
| `floats` | array | Bir özneyi `commitments` kapsamındaki yükümlülükleri karşısında ayakta tutan, aynı esasa göre verilen tutarlar. |
| `floor` | string | Belirtilen kira sözleşmesinin geçerli olduğu katın tam adı. |
| `floors` | array | Bir taşınmazın aşağıdan yukarıya sıralanan katları ve her katın kiralanabilir alanı. |
| `focusLabel` | string | Vurgulanmak üzere verilen tek gözlemi tanımlayan etiketin tam metni. |
| `foreignAmount` | integer | Belirtilen karşılaştırma kapsamında ödenecek, yabancı para cinsinden verilen nominal tutar. |
| `foreignUnit` | string | Belirtilen ödeme modelindeki bir yabancı para biriminin tam adı. |
| `forwardRate` | number | Beyan edilen sabit kur üzerinden yapılacak ödeme için sağlanan, yabancı para birimi başına yerel para tutarı. |
| `fragments` | array | Şematik olarak beyan edilen replikasyon çatalı konumlarında yeni oluşan zincirlere ait, her biri bir tanımlayıcıyla sağlanan aralıklar. |
| `fragile` | string | Diyagramda arızası izlenen, girdi olarak sağlanan tek parçanın tam adı. |
| `fragileLabel` | string | Sağlanan hassas parçanın gösterge açıklaması, örneğin Tek arıza noktası. |
| `formalCharge` | integer | Beyan edilen Lewis elektron dağıtım kuralına göre sağlanan atom yükü. |
| `frame` | string | Konumların hangi olayda gözlemlendiğini belirten, girdi olarak sağlanan gözlem çerçevesi kuralı. |
| `frames` | array | İstekteki sırayla kovan gövdesinden çıkarılan, her ekip veya kaynak için bir tane olmak üzere kendi kapasitesine göre yük yüzdesi sağlanan çerçeveler. |
| `frictions` | array | Sıralı bir yolculuk boyunca aşama sırasıyla sağlanan, her aşamada en fazla bir tane bulunan ve her biri aşamasını, nedenini ve o aşamaya ulaşanların yüzde kaçının orada kaybedildiğini belirten zorlanma noktaları. |
| `finger` | integer | Çalgıya temas edilen noktada çalan elin parmağı için sağlanan numara. |
| `folds` | array | Beyan edilen katlama kuralına göre sırasıyla sağlanan yaprak katlamaları. |
| `forecastDates` | array | Raporlama tarihleriyle bire bir aynı sırada kaydedilen beklenen kilometre taşı tarihleri. |
| `gates` | array | Ardışık aşamalar arasında yer alan ve her biri kararı ve geçiş ölçütünü belirten karar noktaları. |
| `gears` | array | Her biri tanımlayıcısı ve gerçek diş sayısıyla sağlanan dişliler. |
| `grade` | string | Görevdeki bir çalışanın ücretine ilişkin gözlemin tam ücret kademesi. |
| `grades` | array | Maaş aralıklarıyla birlikte sıralı ücret kademeleri. |
| `grants` | array | Her biri kendi pay adedi ve hak ediş takvimiyle birlikte verilen ortaklık payı ödülleri. |
| `groupRate` | number | Önerilen bir gruba tahsis edilen oda başına net katkı. |
| `handleSeconds` | number | Gelen bir iletişim talebinin bir temsilciyi meşgul ettiği ortalama süre, saniye cinsinden. |
| `hedgedAmount` | integer | Sabit kur sözleşmesiyle güvence altına alınan nominal yabancı para tutarı için sağlanan tam birim sayısı. |
| `highPrice` | number | Ortak fiyat biriminde sağlanan en yüksek seans fiyatı. |
| `holders` | array | Tek bir ortaklık payı sınıfında tam birimlere sahip, girdi olarak sağlanan mevcut pay sahipleri. |
| `holdingPercent` | number | Birim değerin yüzdesi olarak ifade edilen yıllık elde bulundurma maliyeti. |
| `holes` | array | Her biri bir golf çukuru olarak çizilen, planlanan sayının par, gerçekleşen sayının ise vuruş sayısı olarak gösterildiği öğeler. |
| `holeRadius` | number | Montaj düzenindeki her dairesel delik için sağlanan yarıçap. |
| `horizonLength` | integer | Bir model penceresi için sıfır anından itibaren sağlanan süre. |
| `horizontalRun` | integer | Bir rampa bölümü boyunca sağlanan yatay mesafe. |
| `hubDistance` | number | Gönderinin çıkış noktasından aktarma merkezine kadar olan mesafe için sağlanan değer. |
| `hypothesis` | string | İkili olasılık modelinde tam tümleyeniyle karşılaştırılmak üzere sağlanan önerme. |
| `hypotheses` | array | Kesinleşmiş nedenler oldukları ileri sürülmeden araştırılmak üzere sağlanan, aynı düzeydeki önermeler. |
| `fail` | string | Bir denetimin başarısızlık yolunun etiketi. |
| `feature` | string | Tablo satırının açıkladığı özellik. |
| `features` | array | Bir ürünün, planın veya kart düzeninin özellikleri. |
| `feeling` | string | Kişinin bir yolculuk aşamasında kendini nasıl hissettiği. |
| `feelingLabel` | string | Bu duyguyu ifade eden sözcükler. |
| `fields` | array | Ait oldukları varlığı belirten veri modeli alanları veya uzunlukları sağlanan sıralı protokol çerçevesi alanları. |
| `flagged` | boolean | Öğenin, tasarım için sağlanan ve `flagLabel` ile açıklanan bayrak işaretini taşıyıp taşımadığı. |
| `flagLabel` | string | İşaretli öğelerdeki bayrak işaretinin gösterge açıklaması olarak sunulan anlamı. |
| `footer` | array | Her sütun için toplam gibi bir değerin sağlandığı tablo son satırı. |
| `fixedCost` | integer | Beyan edilen maliyet modeli için para biriminin alt birimi cinsinden, negatif olmayan bir tam sayı olarak sağlanan sabit maliyet. |
| `focus` | string | Grafiğin öne çıkardığı tek parçanın tam etiketi, örneğin her halka grafiğinin merkezinde gösterilen payın veya ilişki matrisinde satırı vurgulanan öğenin etiketi. |
| `footnote` | string | Bir öğenin altındaki kaynak veya açıklama. |
| `foundCount` | integer | Arama yapılan havuzda bulunan ilgili öğelerin tam sayı olarak sağlanan adedi. |
| `foundLabel` | string | Arama yapılan havuzda bulunan ilgili öğelerin ne olduğu, örneğin Kurallara göre işaretlenenler. |
| `foundation` | object | Sütunların altındaki temel. |
| `from` | string | Bir ilişkinin veya beyan edilen işlemin kaynak kaydının tam tanımlayıcısı. |
| `fullSupportEnd` | string | Tam desteğin sona erdiği ve ardından bakım desteğinin başladığı takvim tarihi. Bu tarih tam destek süresine dahil değildir. |
| `extendedSupportEnd` | string | Bir sürümün `supportEnd` tarihini izleyen isteğe bağlı ücretli uzatılmış desteğin bitiş tarihi. Bu tarih uzatılmış destek süresine dahil değildir. |
| `fromCardinality` | string | Bir ilişkiye `from` varlığının kaç örneğinin katıldığı. |
| `frontLabel` | string | İki sıralı bir düzende şu anda öncelik verilen öğelerin yer aldığı ön sıranın adı, örneğin Öncelikli işler. |
| `frontstage` | string | Bir yolculuk aşamasında müşterinin görebildiği hizmet faaliyeti. |
| `growthLabel` | string | Yatırılan tutarların ötesinde bileşik getirinin bakiyeye ne kattığını belirten başlık, örneğin Yatırım artışı. |
| `group` | string | Öğenin ait olduğu grup. |
| `goods` | array | Her biri tanımlayıcısı, kullanılabilir miktarının tamamı ve birimiyle sağlanan kaynaklar. |
| `goal` | string | Bir dizi hedefin hizmet ettiği genel amaç. |
| `goals` | array | Her biri için ulaşılan tutar ve hedef tutar aynı ortak birimde belirtilerek sağlanan, para ayrılan hedefler. |
| `gender` | string | Açıkça sağlanan cinsiyet kategorisi. |
| `gapLabel` | string | Mevcut durum ile hedef durum arasındaki mesafenin, bu mesafeyi kapsayan ayracın yanında gösterilen adı. |
| `gaps` | array | Bir güvenlik ağının kapsamındaki açıklar. Her açık, korumasız bıraktığı risk ve içinden geçen birim sayısıyla birlikte sağlanır. |
| `groups` | array | Öğeleri içeren gruplar. |
| `handoffs` | array | Ardışık aşamalar arasındaki sıralı devirler. Devir sayısı aşama sayısından bir eksiktir. Her devir, adını ve o sırada kaybedilenler için sağlanan sayıyı belirtir. |
| `headline` | object | Öne çıkan istatistik. |
| `hardLabel` | string | Öğelerini sert ve yumuşak olarak iki gruba ayıran bir çerçevenin sert öğelerini adlandıran başlık. |
| `heat` | string | Bir ızgara hücresinin yoğunluğu. |
| `height` | integer or number | Uzamsal bir şeklin beyan edilen koordinat biriminde sağlanan dikey boyutu. |
| `heightLabel` | string | Bir parçanın `value` değerinin yanı sıra üç boyutlu cisminin yüksekliğiyle gösterilen ikinci niceliği adlandıran başlık, örneğin Büyüme veya Risk puanı. |
| `heightUnit` | string | `heightValue` değerlerinin ortak birimi. |
| `heightValue` | number | Bir parçanın açısı veya alanıyla gösterilen `value` değerinin yanı sıra üç boyutlu cisminin sıfırdan başlayarak ölçekli çizilen yüksekliğiyle gösterilen ikinci nicelik. |
| `hydrogens` | integer | Beyan edilen kısa kimyasal gösterimle belirtilen açık bağlı hidrojen sayısı. |
| `forecastLabel` | string | Geçmişte gerçekleşen değerlerin devamını gösteren grafiğin tahmin döneminin üzerindeki başlık. |
| `forecast` | object | Tahmini tanımlayan değer çifti. İlk dönemin tam karşılığı `start`, görüntülenen etiketi ise `label` olarak belirtilir. |
| `foreground` | object | Beyan edilen boyama kuralına göre en üstteki çizimin kapladığı alan ve bu alan için sağlanan tanımlayıcı. |
| `foregroundTint` | integer or number | Beyan edilen tek bir baskı renklendiricisi için sağlanan ön plan bileşeni. |
| `hero` | object | Vurgulanan ana kart. |
| `high` | string | Bir eksenin yüksek değerli ucunun etiketi. |
| `highInput` | string | Duyarlılık analizinde sınanan bir girdi için sağlanan yüksek ayar, örneğin +%10. |
| `highValue` | number | Bir girdinin yüksek ayarında sağlanan sonuç. |
| `highlight` | object | Hangi öğenin vurgulandığı ve taşıdığı rozet. |
| `hops` | array | Bir isteğin sırasıyla uğradığı noktalar. |
| `horizon` | string | Öğenin yol haritasındaki hangi zaman ufkunda yer aldığı. |
| `horizons` | array | Büyüme ufukları modelinin sırasıyla verilen sabit ufukları. |
| `hourglasses` | array | Her biri toplam ve kullanılan miktarıyla birlikte yan yana kum saati olarak çizilen sınırlı haklar. |
| `hub` | object | Diğer tüm öğelerin bağlandığı merkez. |
| `hurdles` | array | Bir hedefe giden yolda sırasıyla karşılaşılan ve her biri puanı kadar yüksek bir engel olarak çizilen engeller. |
| `housings` | array | Her biri, lambaları alttan başlayarak puanına kadar yanan bir sinyal lambası gövdesi olarak çizilen takip edilen öğeler. |
| `icon` | string | Simge tanımlayıcısı. |
| `id` | string | Kenarların ve üst öğelerin başvurduğu tanımlayıcı. |
| `importance` | integer | Bir müşteri ihtiyacı için sağlanan boyutsuz göreli önem ağırlığı. |
| `inset` | number | Kesim sınırından güvenli alana doğru içe yönde sağlanan, her yerde aynı olan mesafe. |
| `instrument` | string | Adı belirtilerek sağlanan, belirli bir ses perdesi olmayan çalgı. |
| `inbound` | boolean | Bir bağlam düğümünün bağlantısının sisteme doğru yönelip yönelmediği. |
| `hiddenLabel` | string | Arama yapılan havuzda bulunamayan ilgili öğelerin ne olduğu, örneğin Hâlâ tespit edilemeyenler. |
| `inCount` | integer | Bir dönemde bir topluluğa katılanların tam sayı olarak sağlanan adedi, örneğin işe alınanlar veya kazanılan müşteriler. |
| `inLabel` | string | Her dönemde bir topluluğa katılanların adı, örneğin İşe alınanlar. `outLabel` etiketinin karşılığıdır. |
| `inService` | string | Kısıtlı bir kaynağın kuyruğunda bekleyen öğelerden ayrı olarak, kaynağın şu anda hizmet verdiği ve girdi olarak sağlanan öğenin etiketi. |
| `initiatives` | array | Bir yol haritasına yerleştirilen iş kalemleri. |
| `input` | object | Ayrık bir dönüşümün kaynağı olarak sağlanan, adlandırılmış örneklenmiş dizi. |
| `inputs` | array | Bir dönüşümün tükettiği kaynaklar, veriler veya istekler ya da bir mantık kapısının sıralı ve adlandırılmış mantıksal girdileri. |
| `intensity` | integer or number | Beyan edilen birim ve yayılım modeline göre sağlanan, gelen dalganın fiziksel şiddeti. |
| `intervalDays` | integer | Bir saklama katmanının tuttuğu ardışık kopyalar arasında geçen günlerin tam sayı olarak sağlanan adedi. |
| `intervalLength` | integer | Gözlemlenen her çalışma aralığında geçen ortak süre. |
| `introduced` | array | Bir plan veya kapsam gözden geçirildiğinde eklenen ve girdi olarak sağlanan işler. |
| `introducedLabel` | string | Gözden geçirilen bir plana veya kapsama eklenen işleri adlandıran başlık. |
| `inputsLabel` | string | Bir dönüşümün girdilerinin üzerindeki başlık. |
| `inflows` | array | Bir döngünün durumlarına döngü dışından giren ve her biri hangi duruma, nereden, ne miktarda geldiği belirtilerek sağlanan miktarlar. |
| `inflow` | number | Bir dönemde gelen ve o dönemin `capacity` değeriyle karşılaştırılan, girdi olarak sağlanan miktar. |
| `inflowLabel` | string | Her dönemde gelen ve kapasiteyle karşılaştırılan şeyin adını belirten başlık. |
| `inlet` | object | Herhangi bir döngü bir kısmını geri döndürmeden önce doğrusal bir akışa giren, etiketi ve açıklamasıyla birlikte sağlanan miktar. |
| `issuedCount` | integer | Belirtilen çıkış sırasına göre mevcut giriş partilerinden çekilen toplam birim sayısı. |
| `issuedShares` | integer | Beyan edilen ihraçta eklenen ve tam birimler hâlinde sağlanan ortaklık payları. |
| `issues` | array | Her biri ortak bir birimle ifade edilen büyüklüğü ve kaç tam aydır gizli kaldığı belirtilerek sağlanan gizli sorunlar. |
| `jobs` | array | Tek bir işlemci için hizmet süreleriyle birlikte sıralı varışlar. |
| `inviteCount` | integer | Bir davet veya yönlendirme döngüsünün bir nesline gönderilen davetlerin tam sayı olarak sağlanan adedi. Bu davetlerin `value` kadarı kabul edilmiştir. |
| `inventoryDays` | number | Stokların elde kaldığı ortalama gün sayısı. |
| `investment` | number | Proje başlangıcında borç kaydedilen pozitif ilk sermaye harcaması. |
| `itemLabel` | string | Öğe sütununun üzerindeki başlık. |
| `items` | array | Yol haritasının zaman ufuklarına yerleştirilen kayıtlar. |
| `journalEntries` | array | Her biri tanımlayıcısıyla sağlanan ve tüm borç ve alacak kayıtları beyan edilen model kapsamında dengede olan yevmiye kayıtları. |
| `entryId` | string | Bir muhasebe hareketini içeren ve girdi olarak sağlanan yevmiye kaydına yapılan tam başvuru. |
| `itinerary` | array | İstasyon referansları arasında adları tam olarak belirtilen güzergâhlarda sırasıyla sağlanan yolculuk etapları. |
| `kernel` | object | Sağlanan bir girdi dizisiyle evrişimi alınan, adlandırılmış örneklenmiş yanıt dizisi. |
| `kerf` | number | Kesim yolunu merkez alan malzeme kaldırma bölgesinin beyan edilen uzunluk biriminde sağlanan tam genişliği. |
| `kind` | string | Sabit bir kümedeki varyantlardan biri. |
| `kindCounts` | array | Bir öğeyi bir çerçevenin sabit türlerinden her birine sınıflandıran anket yanıtlarının tür sırasıyla tam sayı olarak sağlanan adetleri. |
| `kinks` | array | Her biri kendisine ulaşan akışın belirli bir yüzdesini durduran, tek bir akış boyunca karşılaşılma sırasıyla verilen engeller. |
| `kinds` | array | Bir çerçevenin sabit türleri için tür sırasıyla verilen çevrilmiş adlar ve açıklamalar. |
| `keys` | array | Pim yuvalarının özgün sırasına göre verilen eksiksiz anahtar destek profilleri. |
| `keyLifts` | array | Özgün sıralarını koruyan pim yuvaları için verilen anahtar destek yükseklikleri. |
| `keyResults` | array | OKR amaçlarının ölçülen anahtar sonuçları. Her sonuç, ait olduğu amacın adını `group` alanında belirtir ve başlangıç değerini, güncel değeri ve hedefi içerir. |
| `label` | string | Kart olmayan bir işaretin üzerindeki kısa metin. |
| `latestDate` | string | Açıkça kaydedilmiş bir tahmin aralığında verilen en geç teslim tarihi. |
| `ledgerEntries` | array | Varsa açıkça bilinen mutabakat gruplarıyla birlikte verilen defter makbuz kayıtları. |
| `leftLabel` | string | İkili bir karşılaştırmanın ilk veya sol tarafının adı. |
| `leftSampleCount` | integer | Eşleştirilmiş bir bölümün sol tarafında ölçülen örnek sayısı. |
| `leftSuccessCount` | integer | Eşleştirilmiş bir bölümün sol tarafında ölçülen başarı sayısı. |
| `limit` | number | Saklama payı düşüldükten sonra olay başına verilen azami teminat tutarı. |
| `latest` | integer | Üç noktalı bir tahminde başlangıçtan en geç bitişe kadar geçen süre için verilen değer. |
| `layout` | string | Bir yerleşimin ait olduğu, girdi olarak verilen mobilya veya stok yapılandırmasının tam karşılığı. |
| `lane` | string | Bir öğenin bulunduğu kulvar. |
| `laneLabel` | string | Kulvar sütununun üzerindeki başlık. |
| `lanes` | array | Kulvar düzeninin satırları. |
| `landingDepth` | integer or number | Bir merdivenin üst sahanlığı için merdiven kolunun yatay doğrultusunda verilen uzunluk. |
| `later` | string | Daha sonraki zaman ufkunun altındaki not. |
| `layer` | string | Bir öğenin bulunduğu katman. |
| `layers` | array | Bir sistemin üst üste yerleştirilmiş düzeyleri. |
| `leader` | object | Bir kuruluşun en üst kademesindeki kişi. |
| `leadTime` | integer or number | Belirtilen stok modelinde siparişin verilmesiyle teslim alınması arasında geçen süre için verilen değer. |
| `leanPercentage` | number | Üst üste yerleştirilmiş bir öğenin merkezinin, altındaki öğenin merkezine göre işaretli yatay sapması. Altındaki öğenin yarı genişliğinin yüzdesi olarak verilir. Negatif değerler sola doğru sapmayı gösterir. |
| `leases` | array | Bir gayrimenkulün kira çizelgesindeki dolu bağımsız bölümlerin tamamı. |
| `left` | object or integer or number | Sol taraf veya belirtilen koordinat biriminde verilen sol sınırdan içeriye doğru mesafe. |
| `leftSupport` | integer | Sol desteğin platformun başlangıç noktasına göre yatay konumu. |
| `legs` | array | Ardışık devir noktaları arasındaki kesintisiz taşıma hareketleri. |
| `length` | integer or number | Modellenen bir açıklığın verilen fiziksel uzunluğu. |
| `lift` | integer | Modellenen bir yükün belirtilen uzunluk biriminde verilen yukarı yönlü yer değiştirmesi. |
| `level` | string | Bir ızgara hücresine verilen sıralı derecenin tam adı. |
| `levelLabel` | string | Sıralı bir ölçeğin düzeylerinin neyi derecelendirdiğini belirten ve ölçek açıklamasının üzerinde gösterilen başlık, örneğin Olgunluk. |
| `levelNames` | array | Sıralı bir ölçeğin düzeylerinin adları. |
| `letters` | array | Bir kısaltmayı oluşturan ve her biri baş harfiyle çizilen terimler, kısaltmanın yazım sırasına göre. |
| `levels` | array | Bir piramidin veya olgunluk ölçeğinin sıralı düzeyleri ya da açıkça verilen skaler eş eğri eşikleri. |
| `likelihoodRatio` | number | Bir önermenin doğru olması durumunda kanıtın gözlenme koşullu olasılığının, önermenin tümleyeninin doğru olması durumundaki karşılık gelen olasılığa verilen oranı. |
| `ligands` | array | Belirtilen tek bir tetrahedral stereojenik merkezde verilen birbirinden farklı sübstitüentler. |
| `latitude` | number or integer | Belirtilen açı birimi ve izdüşüm modelinde verilen coğrafi enlem. |
| `lineItems` | array | Tanımlanmış fatura kalemleri için teklifteki ve faturadaki miktarların ve birim fiyatların eşleştirilmiş değerleri. |
| `loadAmount` | number | Verilen bir kuvvetin veya ağırlığın belirtilen yük birimindeki büyüklüğü. |
| `loadPercent` | number | Bir öğenin kendi kapasitesinin yüzdesi olarak verilen yük. 100 tam kapasiteyi, 100 üzerindeki değerler aşırı yükü gösterir. |
| `loadLabel` | string | Verilen `loadPercent` değerlerinin neyi ölçtüğünü belirten ve ilgili eksende gösterilen başlık, örneğin Ekip kapasitesi kullanım oranı. |
| `losses` | array | Her biri adını belirttiği aşamanın düzeyini azaltan ve verildikleri sırayla çizilen adlandırılmış miktarlar. |
| `lossPercent` | integer | Bir engele ulaşan akışın engel tarafından durdurulan kısmı için tam sayı olarak verilen yüzde. 20, %20 anlamına gelir. |
| `loadIntervals` | array | Tam çizelge kimlikleri altında verilen, güç tüketiminin sabit kaldığı zaman aralıkları. |
| `loadPosition` | integer | Uygulanan bir kuvvetin platformun başlangıç noktasına göre yatay konumu. |
| `locations` | array | Koordinatları ve gözlenen yerel taleple birlikte hizmet noktaları. |
| `lots` | array | Birbirinin yerine kullanılabilen birimlerin stoktan çıkarılabilecekleri sırayla listelenen tarihli ve etiketli stok girişleri. |
| `longitude` | number or integer | Belirtilen açı birimi ve izdüşüm modelinde verilen coğrafi boylam. |
| `locations` | array | Belirtilen ilerleme doğrultusundaki konumlarına göre sıralanmış, adlandırılmış ardışık çalışma yerleri. |
| `loop` | string | Bir aşamanın ait olduğu döngü. |
| `loopCount` | integer | Bir rotanın aynı yerlerden kaç kez yeniden geçtiğini belirten sayı (yeniden işleme turları, yeniden gönderimler, tekrarlanan temaslar). |
| `loops` | array | İşaretli bir nedensellik modelinin kapalı yönlü kenar dizilerinin tam hâllerini de içeren, iki döngülü bir çevrimin döngüleri. |
| `loadUnit` | string | Belirtildiği üzere yayılı veya tekil olarak verilen fiziksel yükün, açıklığın uzunluk biriminden farklı olan birimi. |
| `localTime` | integer | Tek bir ortak zaman biriminde belirtilen kesin zamanlı evrelere ve zaman kaymalarına göre sorgulanan, girdi olarak verilen yerel saat koordinatı. |
| `load` | integer | Belirtilen bir kaldırma modeli için verilen direnç kuvveti. |
| `loads` | array | Direnç ve reaktans değerleri aynen korunan, girdi olarak verilen karmaşık elektrik yükleri. |
| `low` | string | Bir eksenin düşük değerli ucunun etiketi. |
| `lowInput` | string | Duyarlılık analizinde sınanan bir girdi için verilen düşük ayar, örneğin -%10. |
| `lowPrice` | number | Ortak fiyat biriminde verilen en düşük seans fiyatı. |
| `lowValue` | number | Bir girdinin düşük ayarı için verilen sonuç. |
| `machineSeconds` | number | Elle yüklemeden sonra ekipmanın operatör gözetimi olmadan çalıştığı süre, saniye cinsinden. |
| `manualSeconds` | number | Bir operatörün bir istasyonda geçirdiği süre, saniye cinsinden. |
| `marks` | array | Her biri `row` ve `column` alanlarına göre konumlandırılan kodlanmış ızgara işaretleri. |
| `markValue` | integer | Bir birim grafiğindeki özdeş işaretlerin her birinin temsil ettiği, tam sayı olarak verilen üye sayısı. |
| `marginLabel` | string | Bir değer zincirinin marjı için diğer çevrilmiş grup adlarıyla birlikte verilen çevrilmiş ad. |
| `marginPercent` | number | Faaliyet paylarıyla aynı bütünün yüzdesi olarak verilen marj. 1, %1 anlamına gelir. |
| `margin` | number | Bir güvenlik tamponunun maruz kalınan değerle aynı birimde verilen kalan payı. |
| `massUnit` | string | Gerçek, hacimsel ve faturalandırılan kütle için verilen ortak birim. |
| `majorityLabel` | string | En büyük pay sahiplerinden başlayarak toplam payı bütünün yarısını aşan en az sayıda pay sahibinin hesaplanan sayısına verilen ad, örneğin Otobüs faktörü. |
| `maturities` | array | Bir faiz eğrisinin en kısadan en uzuna sıralanmış vadeleri. Her biri bir etiket ve `x` alanında yıl cinsinden vade süresini içerir. |
| `maturity` | number | Sabit bir yükümlülük portföyünün verilen dönem içinde vadesi gelen anaparası. |
| `maximum` | integer or number | Gösterilen miktar için verilen üst sınır. |
| `maxLeadTime` | integer | Bir teklif karşılaştırmasında tam gün cinsinden kabul edilen azami tedarik süresi, üst sınır dâhil. |
| `measureLabel` | string | Kaydedilen sayıların temsil ettiği, girdi olarak verilen ölçütün tam görünen adı. |
| `members` | array | Departmanlardaki kişiler, bir kümedeki üyelerin tam kimlikleri veya oy ağırlıklarıyla birlikte adları belirtilen onay yetkilileri. |
| `merges` | array | Hiyerarşik kümelemede gerçekleşme sırasıyla verilen birleşmeler. Her biri birleşen iki üyeyi ve birleşme mesafesini belirtir. |
| `maxOccurs` | integer | Verilen bir dil bilgisi kuralının izin verilen azami toplam geçiş sayısı, üst sınır dâhil. |
| `midpoint` | number | Verilen bir maaş aralığındaki ücret politikası referans değeri. |
| `middleLabel` | string | Ağırlıklandırılmış iki uç arasında bilinçli olarak boş bırakılan orta kısmın açıklaması, örneğin Ortada hiçbir şey yok. |
| `minimum` | integer or number | Bir miktar, fiyat kademesine karşılık gelen parti veya politika aralığı için verilen alt sınır. |
| `minimumLabel` | string | Taban çizgisi olarak çizilen, girdi olarak verilen asgari değerin adı, örneğin Sözleşmede öngörülen asgari değer. |
| `minimumReturn` | number | Devam etmeye değecek en düşük marjinal getiri için verilen değer. Her ek harcama birimi başına aynı birimde elde edilen sonuç olarak ifade edilir (1 başabaş noktasıdır). |
| `minute` | integer | Gözlenen bir talep kaydında yerel saate göre gece yarısından itibaren geçen tam dakika sayısı. |
| `mostLikely` | integer | Üç noktalı bir tahminde başlangıçtan bitişe kadar geçen sürenin verilen mod değeri. |
| `minOccurs` | integer | Verilen bir dil bilgisi kuralının izin verilen asgari toplam geçiş sayısı, alt sınır dâhil. |
| `messageId` | string | Verilen bir iletiye yönelik tam başvuru. |
| `messages` | array | Katılımcılar arasındaki iletiler, gönderilme sırasına göre. |
| `measurement` | object | Nicel bir değer dizisinin etiketi ve isteğe bağlı ortak birimi. |
| `metric` | string | Kullanıma göre fiyatlandırılan bir miktarın neyi ölçtüğü. |
| `metrics` | array | Bir istatistik düzenindeki istatistikler veya bir karşılaştırmalı değerlendirmenin ölçülen satırları. |
| `metronomes` | array | Ortak bir tempo ölçeğinde piramit biçimli metronomlar olarak çizilen öğeler. Her öğe aynı birimde verilen bir hız ve isteğe bağlı bir hedef hız içerir. |
| `milestones` | array | Bir zaman çizelgesinin veya yol haritasının tarihli noktaları ya da bir ekibin izlediği yolun sıralı kilometre taşları. |
| `model` | string | Bir hesaplamada kullanılmak üzere verilen matematiksel veya istatistiksel model varsayımı. Yazar tarafından belirtilir ve bağımsız olarak doğrulanmaz. |
| `month` | integer | Belirtilen başlangıçtan itibaren geçen ay sayısına dayalı gözlem dizini. |
| `months` | array | Gösterilen tarih aralığıyla kesişen ve adları verilen Miladi takvim ayları. |
| `meter` | string | Belirtilen müzikal ölçü göstergesi. |
| `module` | integer | Verilen dişli modülü, yani belirtilen uzunluk biriminde diş başına düşen bölüm dairesi çapı. |
| `movableTask` | object | Verilen aday çizelgeler arasında yerleşimi değişen tek bir görev. |
| `movingPulleys` | integer | Belirtilen bir halat donanımı ailesinde yüke bağlı makara sayısı için verilen değer. |
| `name` | string | Kendi başına var olan bir varlığın özel adı. |
| `need` | string | Bir değer zincirinde, ilişki matrisinde veya Wardley haritasında verilen bir kullanıcı ya da müşteri gereksinimine yönelik tam başvuru. |
| `negativeCount` | integer | Verilen tek bir gözlem veya puan için bilinen negatif sonuçların tam sayı cinsinden adedi. |
| `negativeLabel` | string | İkili sınıflandırmada gözlenen negatif sınıfa verilen ad. |
| `neither` | integer | Kapsamın belirli bir andaki görünümünde, belirtilen iki kümenin de dışında kalan nüfus. |
| `netAssetValue` | number | Yatırımcı raporlamasında kullanılan esasa göre dönem sonunda fonda kalan değer. |
| `netIncome` | number | Belirtilen raporlama döneminin hasılatla aynı muhasebe esasına göre hesaplanan net geliri. |
| `newest` | object | Dağılımdan ayrı çizilen ve `group` alanının adını belirttiği bölümde sayılan, sayıma dâhil edilmiş en yeni tek birim. |
| `newHolder` | string | Belirtilen ihraçtaki tüm yeni birimleri alan hak sahibinin adı. |
| `normalStressX` | number | Belirtilen tensör kuralına göre x eksenine dik bir yüzey için verilen işaretli normal gerilme. |
| `normalStressY` | number | Belirtilen tensör kuralına göre y eksenine dik bir yüzey için verilen işaretli normal gerilme. |
| `next` | string | Bir sonraki zaman ufkunun altındaki not. |
| `nodes` | array | Bir çizgenin, ağacın veya grafiğin düğümleri. |
| `nominal` | number | Bir parça veya fiziksel yuva için verilen anma ölçüsü. |
| `motif` | object | Konumu ve boyutları belirtilen dönüşüme göre değişen, girdi olarak verilen kaynak grafiğin geometrisi. |
| `matches` | array | Belirtilen turnuva ağacı biçiminde ve kaynak yuvaların sırasına göre verilen eksiksiz karşılaşma sonuçları. |
| `matchScores` | object | Tek bir karşılaşmanın sonucu için verilen iki skor. |
| `loserScore` | string | Kaybeden yarışmacının tek bir karşılaşma için verilen ve yazıldığı gibi gösterilen sonucu. |
| `moves` | array | Belirtilen sonlu bir oyun tahtası hareket modelinde verilen, kimlikleri belirlenmiş aday varış noktaları. |
| `observations` | array | Belirtilen gözlem koordinatlarında, saatlerde veya tarihlerde ölçülen değerlerden ya da sayımlardan oluşan, girdi olarak sağlanan dizi. |
| `obstacleId` | string | Sağlanan bir plana yerleştirilmiş bir engele yönelik birebir başvuru. |
| `obstacles` | array | Belirtilen çarpışma kuralı kapsamında kimlikleriyle birlikte sağlanan uzamsal bölgeler. |
| `note` | object | Bir adımın yanında yer alan ek not. |
| `notes` | object | Diyagram bölümüne veya yöne göre gruplandırılmış açıklayıcı notlar. |
| `now` | string | Şimdiki zaman ufkunun altındaki not. |
| `observationTime` | number | Eksiksiz bir olay modelinin durumunun gösterildiği, girdi olarak sağlanan an. |
| `observation` | string | Hakkındaki hipotezlerden ayrı tutulan, girdi olarak sağlanan gözlemlenmiş durum veya belirti. |
| `numerator` | integer | Kesin bir paydaki seçili birimlerin girdi olarak sağlanan sayısı. Açıkça null verilmesi, seçili birim sayısının bilinmediği anlamına gelir. |
| `objective` | object | Sürekli uygun çözüm bölgesinde en büyük değeri bulunacak, adıyla birlikte sağlanan doğrusal nicelik. |
| `objectives` | array | Bir OKR ağacının her biri bir başlığa sahip hedefleri. |
| `offers` | array | Aynı kapsam için sağlanan, fiyat ve teslim süresi açısından karşılaştırılabilir teklifler. |
| `offsetMinutes` | integer | Konum için sağlanan yerel saat farkını elde etmek üzere UTC'ye eklenen tam dakika sayısı. |
| `offset` | integer | Belirtilen bir sabit saat farkı evresinde yerel saatin tam zamandan sapmasını gösteren, girdi olarak sağlanan işaretli değer. |
| `onwardDistance` | number | Aktarma merkezinden gönderinin varış noktasına kadar olan ortak güzergâhın girdi olarak sağlanan uzunluğu. |
| `openPrice` | number | Gözlemlenen tek bir seans için sağlanan açılış fiyatı. |
| `operators` | array | Terimler arasında yer alan ve sayısı terim sayısından bir eksik olan artı, eksi, çarpı veya bölü işleçleri. |
| `operations` | array | Kaynak sırasına göre sağlanan, kaynağı nasıl tükettikleri veya çıktıyı nasıl ürettikleri kesin olarak tanımlanmış simgesel işlemler. |
| `opportunities` | object or array | Fırsatlar çeyreği veya adı belirtilen bir sonucu iyileştirmek için kimlikleriyle birlikte sağlanan fırsatlar. |
| `opportunity` | string | Yolculuğun bir aşamasını iyileştirebilecek unsur. |
| `optionName` | string | Sağlanan karar seçeneklerinden birine yönelik birebir başvuru. |
| `options` | array | Karşılaştırılan seçenekler. |
| `orbitals` | array | Girdi olarak sağlanan orbital enerji düzeyleri, kimlikleri ve dolulukları. |
| `obstacle` | object | Bir güzergâhın içinden geçemeyeceği, girdi olarak sağlanan uzamsal engel. |
| `orderCost` | number | Tek bir stok yenileme siparişi vermenin sabit maliyeti. |
| `orders` | array | Ortak bir saat ölçeğinde kesin hazır olma zamanlarıyla birlikte sağlanan adlandırılmış sipariş kayıtları. |
| `orientation` | string | Bir mobilyanın kat planında kapladığı sabit alanın yatay veya dikey yerleşimi. |
| `origins` | array | Her biri gönderi sayısı ve karşılaştırmada kullanılan mesafelerle birlikte sağlanan çıkış noktaları. |
| `outages` | array | Kimlikleri belirtilen hizmetlerin kullanılamadığı süreler için sağlanan başlangıç ve bitiş zamanları. |
| `outcome` | object | Bir akışın sona erdiği nokta. |
| `outcomeLabel` | string | Ölçülen bir sonuç veya tanımı yapılıp sayımı tutulan bir başarı için sağlanan etiket. |
| `outcomes` | array | Belirtilen seçimler için olasılıkları ve getirileriyle birlikte rastlantısal sonuçların tamamı. |
| `outputs` | array | Bir dönüşüm sonucunda ortaya çıkan sonuçlar, ürünler veya teslim edilecek işler. |
| `outflows` | array | Bir döngünün durumlarından döngü dışına çıkan, her biri kaynak durumu, hedefi ve miktarı belirtilerek sağlanan akışlar. |
| `outCount` | integer | Bir dönemde bir topluluktan çıkanların girdi olarak sağlanan tam sayı cinsinden adedi. Örneğin ayrılanlar veya kaybedilen müşteriler. |
| `outLabel` | string | Her dönemde bir topluluktan çıkanlara verilen, Ayrılanlar gibi bir ad. `inLabel` alanının karşılığıdır. |
| `outlet` | object | Doğrusal bir akıştan döngüler sonrasında çıkan, etiketi ve açıklamasıyla birlikte sağlanan miktar. |
| `outputsLabel` | string | Bir dönüşümün çıktılarının üzerindeki başlık. |
| `openingBacklog` | integer or number | Bir kuyruk modelinin başlangıcında hizmet bekleyen, girdi olarak sağlanan iş miktarı. |
| `openingLabel` | string | İlk dönemden önceki toplamı girdi olarak sağlandığı biçimiyle gösteren sütunun Plan veya Başlangıç gibi bir adı. |
| `opening` | object | Doğrusal bir boşluk kontrolünde fiziksel bir yuva için sağlanan boyut sınırları. |
| `openingStock` | integer or number | Belirtilen bir stok döngüsünün başlangıcı için sağlanan stok miktarı. |
| `otherCount` | integer | Bir düzeyde izlenen grubun dışında kalan herkesin girdi olarak sağlanan tam sayı cinsinden toplamı. |
| `otherLabel` | string | İzlenen grubun dışında kalan herkese verilen ad. `trackedLabel` alanının karşılığıdır. |
| `owners` | array | Her biri kendi bekleyen öğe sayısıyla birlikte okuma sırasına göre sağlanan kişiler veya ekipler. |
| `outside` | boolean | Bir grubun sınırın dışında yer alıp almadığı. |
| `overhangDepth` | number | Bir güneşlik çıkıntısının duvar düzlemini aşan kısmının girdi olarak sağlanan yatay izdüşüm uzunluğu. |
| `overhangHeight` | number | Bir güneşlik çıkıntısının ön kenarının gölgelenen açıklığın tabanından itibaren ölçülen, girdi olarak sağlanan yüksekliği. |
| `overlap` | object | İki kümenin ortak kısmı. |
| `overlaps` | object | İkili kesişimlerin etiketleri. |
| `overlapLabel` | string | Sağlanan aralıkların veya bölgelerin hesaplanan ortak kesişimini adlandıran başlık. |
| `overallLabel` | string | Kademeli bir yapının son düzeyinde başlangıç toplamından kalan payın hesaplanıp yuvarlanmış değerini adlandıran, OEE gibi bir başlık. |
| `overdueLabel` | string | Bulundukları satırın hedef yaşını aştığı hesaplanan hücreler için gösterge açıklamasında kullanılan, SLA Süresi Aşıldı gibi bir ifade. |
| `overrides` | array | Belirli bir kapsamda açıkça tanımlanan, mevcut ayarların yerini birebir alacak değerler. |
| `owner` | string | Bir öğeden sorumlu kişi veya ekip. |
| `ownerLabel` | string | Sorumlu sütununun üzerindeki başlık. |
| `ownershipPercent` | number | Tüm payların dönüştürüldüğü varsayımıyla hesaplanan ortaklık yüzdesi. |
| `packColumns` | integer | Satın alınan her kolide birim konumlarının oluşturduğu sütun sayısı. |
| `packRows` | integer | Satın alınan her kolide birim konumlarının oluşturduğu satır sayısı. |
| `painPoint` | string | Yolculuğun bir aşamasında sorun yaratan unsur. |
| `pages` | array | Değişmez sıra numaraları korunarak okuma sırasına göre sağlanan eksiksiz sayfa içerikleri. |
| `parcels` | array | Dış boyutları ve gerçek kütleleriyle birlikte sağlanan adlandırılmış gönderi paketleri. |
| `parent` | string | Bir düğümün veya grubun üst öğesinin `id` değeri. |
| `partialLabel` | string | Kısmi işaretinin gösterge açıklamasında belirtilen anlamı. Bir özellik tablosundaki kısmi durumu gösteren hücreyi veya kısmen hizalanmış bir öğeyi ifade eder. |
| `parents` | array | Alt öğelerin girdi olarak sağlanan üst öğelerine yönelik birebir başvurular. |
| `particles` | array | Özgün sıraları korunarak sağlanan dış parçacık durumları. |
| `pairs` | array | Aynı temelde ölçülmüş iki değer veya iki eksenli iki konum içeren eşleştirilmiş gözlemler. |
| `participants` | array | Bir sıralama diyagramında ileti alışverişinde bulunan ve her biri bir yaşam çizgisine sahip olan taraflar. |
| `partitionX` | number | Çıkarılabilir bir oda bölmesinin taban alanının başlangıç noktasına göre yatay konumu. |
| `parts` | array | Bir montaja veya ölçülmüş bir bütüne ait parçalar ve bu ilişkiye uygun alanlar. |
| `partId` | string | Sağlanan bir stok veya montaj parçasına yönelik birebir başvuru. |
| `partLabel` | string | Bir şirketin her dönemdeki pazar payı gibi, sağlanan her bütünde ayrı olarak ele alınan tek parçanın adı. |
| `pass` | string | Bir kontrolün başarılı olması durumunda izlenen yolun etiketi. |
| `passivesLabel` | string | Net Tavsiye Skoru hesaplamasında 7 veya 8 puan veren pasiflerin çevrilmiş adı. |
| `pattern` | string | Belirtilen değişken sırasındaki sabit bitler ve kısıtlanmamış konumlar korunarak sağlanan Boole implikantı. |
| `payableDays` | number | Satın almadan tedarikçiye ödeme yapılmasına kadar geçen ortalama gün sayısı. |
| `payer` | string | Sağlanan bir gönderi etabının taşıma ücretlerini ödemekle yükümlü taraf. |
| `pieces` | array | Sonlu bir satranç tahtasındaki eksiksiz konumu oluşturan, kimlikleriyle birlikte sağlanan taşlar. |
| `pitchRadius` | number | Montaj deliği düzeninin merkezinden her bir deliğin merkezine kadar olan, girdi olarak sağlanan mesafe. |
| `placements` | array | Her stok yerleşiminde veya anma ölçülerine göre oluşturulan geçme düzeninde kesin konumları belirtilen parçalar. |
| `plannedCount` | integer | Sağlanan plana göre beklenen tam sayı cinsinden miktar. |
| `plannedLabel` | string | Girdi olarak sağlanan planlanan veya mevcut miktarın işaretçisinin yanında gösterilen, Mayıs planı gibi bir adı. |
| `plannedValue` | number | Raporlama tarihine kadar yapılması planlanan işlerin bütçelenmiş birikimli değeri. |
| `platformDepth` | integer | Dikdörtgen bir platformun ikinci eksen boyunca girdi olarak sağlanan derinliği. |
| `players` | array | Kimlikleriyle birlikte sağlanan katılımcılar ve her biri için uygun olduğu belirtilen pozisyonlara yönelik başvurular. |
| `people` | array | Tasarımda betimlenen, girdi olarak sağlanan kişiler. |
| `period` | string | Bir fiyatın faturalandırma dönemi veya belirtilen bir gözlem dönemine yönelik birebir başvuru. |
| `periods` | array | Zaman sütunları. |
| `periodCount` | integer | Türetilen bir dizinin kapsadığı eşit süreli dönemlerin girdi olarak sağlanan tam sayı cinsinden adedi. |
| `periodLabel` | string | Sıralı dönemlerin neyi saydığını belirten, Hizmet yılı gibi bir başlık. |
| `phases` | array | Zaman çizelgesindeki aralıklar. |
| `pillars` | array | Bir çerçevenin temel dayanakları. |
| `plan` | integer | Hangi planın vurgulandığı. |
| `plates` | array | Eş zamanlı olarak her biri hareket hâlinde tutulan ve eğimi kendisi için sağlanan değeri gösteren dönen bir tabakla betimlenen öğeler. |
| `platformLength` | integer | Platformun solda belirtilen başlangıç noktasından itibaren mutlak uzunluğu. |
| `plans` | array | Fiyatlandırma planları. |
| `plugged` | boolean | Girdi olarak sağlanan bir kaybın durdurulup durdurulmadığı. Durdurulan kayıp, dışarı akış olmayan bir yamayla gösterilir. |
| `points` | array | Bir öğenin altında listelenen kısa destekleyici ifadeler. |
| `pointsLabel` | string | Her iki tarafın altında listelenen `points` öğelerinin üzerindeki, Açık konular gibi bir başlık. |
| `ports` | array | Boşaltma noktalarının belirtilen sırası. |
| `positiveCount` | integer | Girdi olarak sağlanan tek bir gözlem veya puan için bilinen pozitif sonuçların tam sayı cinsinden adedi. |
| `positiveLabel` | string | İkili sınıflandırmada gözlemlenen pozitif sınıf için sağlanan ad. |
| `power` | number | Bir yük aralığı için kW cinsinden sağlanan elektrik gücü talebi. |
| `powerBudget` | number | Watt cinsinden kullanılabilir elektrik yükü bütçesi. |
| `preference` | number | Adi pay sahiplerine dağıtım yapılmadan önce imtiyazlı pay sınıfına ödenmesi gereken sözleşmeye dayalı tasfiye önceliği tutarı. |
| `preferred` | object | Bir dizi alternatif arasından öne çıkarılan, başlığı ve açıklamasıyla birlikte verilen, istenen tek sonuç. |
| `priceUnit` | string | Fiyatlar ve ücretler için sağlanan ortak para birimi. |
| `probabilities` | array | İlişkili oldukları sonuçlarla aynı sırada sağlanan olasılıklar. Model varsayımları ayrıca belirtilir ve bağımsız olarak doğrulanmaz. |
| `probability` | number | Belirtilen sonucun yüzde olarak ifade edilen olasılığı. |
| `probe` | object | Belirtilen uzamsal koordinat sisteminde geometrik kapsama için sağlanan konum. |
| `paths` | array | Ara noktalara yönelik birebir başvuruların sırası korunarak kimlikleriyle birlikte sağlanan geometrik güzergâhlar. |
| `polarizers` | array | Geçirgenlik eksenlerinin dönüş açıları belirtilerek yayılma sırasına göre kimlikleriyle birlikte sağlanan ideal polarizasyon filtreleri. |
| `postings` | array | Belirli yevmiye kayıtlarına ve büyük defter hesaplarına birebir başvuran, girdi olarak sağlanan eksiksiz borç veya alacak kalemleri. |
| `pins` | array | Modellenen bir kilit silindirinde sırasıyla sağlanan alt pim ve sürücü pim çiftleri. |
| `priors` | array | Belirtilen tek bir ikili önerme için kimlikleriyle birlikte sağlanan önsel olasılıklar. |
| `principal` | number | Belirtilen para biriminde girdi olarak sağlanan ve geri ödeme planının hesaplanmasına temel oluşturan borç tutarı. |
| `primer` | object | Bir yavru zincirin belirtilen beş üssü ucunda sağlanan RNA alt aralığı. |
| `priority` | integer | En yüksek öncelik bir, en düşük öncelik dört olmak üzere girdi olarak sağlanan ligand önceliği. Etiket metninden asla çıkarılmaz. |
| `poles` | array | Üçgen bir çerçevenin köşelerinde yer alan eş düzeydeki üç kavram. |
| `position` | string | Bir öğenin bulunduğu yer. |
| `positionUnit` | string | Sağlanan konum ve mesafelerin kesin ortak birimi. |
| `prefix` | string | Bir sayının önüne gelen para birimi veya işaret. |
| `preciseWithin` | number | Bir grubun gözlemlerinin ortalamaları çevresinde gösterdiği ve hâlâ hassas kabul edilen en büyük yayılımın ortak birim cinsinden sağlanan değeri. |
| `preferenceModel` | string | Belirtilen her tarafa uygulanan, girdi olarak açıkça sağlanan kaynak tercihi kuralı. |
| `primaryLabel` | string | Bir değer zincirinin birincil faaliyetler grubunun çevrilmiş blok başlıklarıyla birlikte verilen çevrilmiş adı. |
| `primaryActivities` | array | Bir değer zincirinin değer akışı sırasına göre dizilen, her biri başlığı ve girdi olarak sağlanan payıyla birlikte verilen birincil faaliyetleri. |
| `price` | number or string | Grafikte gösterildiğinde sayı, yazıldığı gibi gösterildiğinde metin olarak belirtilen fiyat. |
| `process` | object | Girdi kaynaklarını çıktı sonuçlarına bağlayan dönüşüm. |
| `profiles` | array | Geometri kesitlerinin kesin olarak belirlenmiş sırayla ait olduğu adlandırılmış mekânsal alternatifler. |
| `progress` | number | Bir kontrol noktasında sağlanan tamamlanma yüzdesi. |
| `progressPercent` | number | Bir kontrol noktasında yüzde puan cinsinden sağlanan tam tamamlanma değeri. 1, %1'i temsil eder. |
| `processLabel` | string | Merkezdeki dönüşümün üstünde yer alan başlık. |
| `product` | string | Gözlemlenen bir satın alma işlemindeki ürünün tam kimliği. |
| `products` | array | Bir ürün seçkisine yerleştirilen veya tam koliler hâlinde sipariş edilen adlandırılmış ürün serileri. |
| `project` | string | Bir nakit akışının ait olduğu projenin tam kimliği. |
| `projectionLabel` | string | Sağlanan ortalama hızı sonraki dönemlere uygulayan, talep edilmiş bir projeksiyonun adı. |
| `producers` | array | Bir merkeze gönderim yapan düğümler. |
| `projects` | array | Ortak bir değerleme esasına göre birbiriyle rekabet eden sermaye yatırım projeleri. |
| `promotersLabel` | string | Net Tavsiye Skoru hesaplamasında 9 veya 10 puan veren destekçilerin çevrilmiş adı. |
| `pros` | array | Lehteki noktalar. |
| `prosLabel` | string | Lehteki noktaların üstünde yer alan başlık. |
| `purchases` | array | Satın alınan ürünlerin hangi sepetlerde yer aldığına ilişkin gözlemler. |
| `quadrant` | string | Bir öğenin bulunduğu çeyrek. |
| `quadrants` | array or object | Bir matrisin dört çeyreği. |
| `quantity` | integer | Beyan edilen fiyatlandırma veya bölünemez birim tahsisi modeli kapsamında tüketilen ya da tahsis edilen birimlerin sağlanan tam sayı adedi. |
| `question` | string | Bir kontrolde sorulan soru. |
| `queue` | integer | Sıralı bir sürecin bir aşamasından önce bekleyen öğelerin tam sayı olarak sağlanan adedi. |
| `quote` | string | Bir konuşmacının aynen alıntılanan sözleri. |
| `quotedQuantity` | integer | Eşleştirilen bir fatura kalemi için teklifte yer alan birimlerin tam sayı olarak sağlanan adedi. |
| `quotedUnitPrice` | number | Eşleştirilen bir fatura kalemi için teklif edilen ve girdi olarak sağlanan birim fiyat. |
| `quotes` | array | Her biri konuşmacısıyla birlikte verilen alıntılar. |
| `rampWidth` | integer | Bir rampanın kesitleri için ikinci eksende sağlanan ortak genişlik. |
| `ramps` | array | Devam eden bir akışa katılan veya akıştan ayrılan miktarlar, sağlanan sırayla ve her birinin etiketi, değeri ve yönüyle (giriş veya çıkış) birlikte. |
| `racks` | array | Yan yana duran ekipman kabinleri, her birinin adı, raf birimi cinsinden kullanılabilir yüksekliği ve güç bütçesiyle birlikte. |
| `rank` | integer | Sıralamadaki yer. |
| `ranking` | array | Bir oy pusulasındaki tercihleri ifade eden, sıralı olarak sağlanan tam referanslar. |
| `rate` | string | Huni aşamaları arasındaki dönüşüm oranının yazıldığı biçimi. |
| `ratePercent` | number | Her ödeme dönemi için yüzde puan cinsinden sağlanan faiz oranı. 1, %1'i temsil eder. |
| `rateLabel` | string | Her aşamada önceki aşamadan korunan payın hesaplanıp yuvarlanmış değerini adlandıran başlık, örneğin Önceki aşamadan korunan pay, yuvarlanmış. |
| `ratings` | array | Tek bir ölçüte ait puanlar. |
| `reachRadius` | number | Kimliği belirlenmiş bir tesisin referans noktasından düzlemde doğrusal olarak ölçülen ve girdi olarak sağlanan erişim mesafesi. |
| `reasons` | array | Ortak bir iddiayı desteklemek üzere sağlanan argümanlar ve her birine ait açıkça tanımlanmış kanıtlar. |
| `receivableDays` | number | Satıştan müşteriden tahsilata kadar geçen ortalama gün sayısı. |
| `receivedDate` | string | Geri sayımın başlangıcı olarak kullanılan, girdi olarak sağlanan teslim alma tarihi. |
| `recordedDate` | string | Bir olayın veya değişikliğin sicile kaydedildiği, girdi olarak sağlanan tarih. |
| `relevantCount` | integer | Arama yapılan havuzdaki ilgili öğelerin tam sayı olarak sağlanan adedi. |
| `recoveredCount` | integer | Geri gönderilen üyelerden yeniden işlem sonrasında onaylananların sayısı. |
| `recovery` | array | Yeniden deneme kontrolü başarısız olduktan sonraki adımlar. |
| `records` | array | Belirlenimci bir dönüşümden geçirilen, kimlik bilgisi taşıyan ve sıralı olarak sağlanan veri kayıtları. |
| `recoveryPointTarget` | number | Bir kesinti öncesinde kaybedilme riski bulunan veriler için saat cinsinden hedeflenen azami süre. |
| `recoveryTimeTarget` | number | Beyan edilen hizmet düzeyini yeniden sağlamak için saat cinsinden hedeflenen azami süre. |
| `referencePath` | array | Ortak rota uç noktaları arasındaki referans rotanın kesin olarak belirlenmiş sıralı geçiş noktaları. |
| `regions` | array | Gözlemlerin hangi bölgeye ait olduğunu belirlemek için kullanılan, ortak bir mekânsal alan içindeki adlandırılmış ve sınırları belirlenmiş bölgeler. |
| `relation` | string | Bir düğüm ile sistem arasındaki bağlantının ifade ettiği ilişki. |
| `relationKinds` | array | Kenarların birebir referans verdiği, öğeler arasında beyan edilen ilişki türleri, her birinin etiketi ve isteğe bağlı renk tonuyla birlikte. |
| `releaseDate` | string | Beyan edilen bir sürüm için desteğin başladığı ilk takvim günü. |
| `remainingLabel` | string | Kullanılmayan kapasite veya belirli bir kapsamda hâlâ tamamlanmamış işler gibi, hesaplanan kalan miktarı adlandıran başlık. |
| `sourceLabel` | string | Alt akışlar ayrılmadan önce akışa giren bütünün adı. |
| `streams` | array | Akış boyunca akıştan ayrılan miktarlar, sağlanan sırayla ve her birinin etiketi, değeri ve yönüyle birlikte. |
| `total` | integer or number | Bir akışın başlangıcında sağlanan ve parçalarının çiziminde esas alınan toplam miktar. |
| `towers` | array | Tam birimlerle sayılarak sağlanan çalışmalar. Her biri, planlanan birim sayısına göre gerçekleşen birim sayısı kadar yükselen bir kule olarak çizilir. |
| `upCount` | integer | Bir dönem içinde doğrudan bir alt düzeyden bir üst düzeye geçenlerin tam sayı olarak sağlanan adedi, örneğin terfi edenlerin sayısı. Dışarıdan gelenleri gösteren `inCount` değerinin kurum içindeki karşılığıdır. |
| `upLabel` | string | Bir akıştan yukarı doğru ayrılan alt akışlar için sağlanan sınıfın adı. |
| `removed` | array | Bir plan veya kapsam güncellendiğinde dışarıda bırakılan ve girdi olarak sağlanan işler. |
| `reachedLabel` | string | Seri bir zincirin ilk arızadan önce ulaştığı ve çalıştığını saptadığı parçalar için gösterge açıklaması, örneğin Yanıt verenler. |
| `removedLabel` | string | Güncellenmiş bir plan veya kapsamın dışında bırakılan işleri adlandıran başlık. |
| `repeatEvery` | integer | Yinelenen bir rutinin iki ardışık gerçekleştirilme zamanı arasında sağlanan pozitif aralık. |
| `repeatLabel` | string | Yinelenen bir aşamanın nasıl tekrarlanacağını, örneğin ne sıklıkta veya hangi koşul sağlanana kadar yineleneceğini belirten ve girdi olarak sağlanan kural. |
| `repeatStage` | string | Doğrusal bir süreçte ilerlemeden önce yinelenen tek aşamanın tam başlığı. |
| `required` | integer | Bir dönemde ihtiyaç duyulan ve o dönemde mevcut olan `count` değeriyle karşılaştırılan, tam sayı olarak sağlanan kişi sayısı. |
| `requirements` | array | Belirli aşama ve iş akışı kimlikleriyle birebir ilişkilendirilerek sağlanan hazırlık kontrolleri. |
| `response` | string | Belirli bir itiraza veya sorgulamaya verilen ve girdi olarak sağlanan yanıt. |
| `responseScale` | number | Üstel bir tepki eğrisinin harcama ölçeği parametresi. |
| `restrainingForces` | array | Önerilen bir değişikliği engelleyen, açıkça sağlanmış nitel etkenler. |
| `restsOn` | array | Bir parçanın doğrudan altında yer alan ve parçanın üzerine oturduğu, girdi olarak sağlanan parçaların tam adları. |
| `responses` | array | Sabit bir derecelendirme ölçeğindeki her puan için tam sayı olarak sağlanan yanıt sayıları, puan sırasına göre. |
| `retained` | array | Önceki bir plan veya kapsamdan güncellenmiş hâline aktarılarak sürdürülen ve girdi olarak sağlanan işler. |
| `retention` | number | Olay başına teminat uygulanmadan önce her olay için sigortalının üzerinde kalan ve girdi olarak sağlanan tutar. |
| `retentionTiers` | array | Artan zaman aralığına göre sıralanmış saklama planı kademeleri. Her kademede, tam sayı olarak sağlanan sayıda kopya sabit gün aralıklarıyla saklanır. |
| `retainedLabel` | string | Güncellenmiş bir plan veya kapsamda sürdürülen işleri adlandıran başlık. |
| `retryLabel` | string | Geri dönüş okunun etiketi. |
| `retryTo` | string | Yeniden denemede dönülen adımın `id` değeri. |
| `residual` | object | Bir kaydın işlem sonrasında yer alması beklenen, `row` ve `column` ile belirtilerek sağlanan hücre. |
| `resources` | array | Yük taşıyan kaynaklar, her biri için sağlanan mevcut yük ve taşıyabileceği kapasiteyle birlikte. |
| `result` | object | Bir denklemin terimlerinin ürettiği sonuç. |
| `reactance` | number | Bir elektrik yükünün empedansının girdi olarak sağlanan işaretli sanal bileşeni. |
| `revisions` | array | Tek bir hedefin en eskiden başlayarak sağlanan ardışık değerleri, her birinin tarihi ve gerekçesiyle birlikte. Son değer günceldir. |
| `reference` | object | Genel ortalama veya plan gibi, karşılaştırılan her serinin yanında tekrarlanan ve girdi olarak sağlanan karşılaştırma serisi. |
| `referenceLine` | object | Etiketli bir çizgi olarak çizilen, girdi olarak sağlanan karşılaştırma veya eşik değeri. Sınıflandırılmış bir grafikte ayrıca çizgi üzerinde veya altında kalan işaretler ile çizginin üstünde kalan işaretler için gösterge etiketleri sağlanır. |
| `rejectedCount` | integer | Belirtilen bir denetim noktasında gelen gruptan çıkarılan birim sayısı. |
| `receiptQuantity` | integer or number | Stok yenileme işleminde teslim alınan ve girdi olarak sağlanan miktar. |
| `reorderPoint` | integer or number | Beyan edilen bir stok modelinde stok bu düzeye indiğinde veya altına düştüğünde yenileme siparişi verilen, girdi olarak sağlanan stok düzeyi. |
| `referenceResistance` | number | Yük empedanslarını normalleştirmek için kullanılan, girdi olarak sağlanan pozitif gerçel elektriksel referans direnci. |
| `radius` | integer or number | Beyan edilen bir merkezden itibaren ortak mekânsal ölçü birimiyle sağlanan dairesel alanın yarıçapı. |
| `recipients` | array | Beyan edilen bir tahsis kuralı kapsamında kimlikleriyle birlikte sağlanan alıcılar ve göreli ağırlıkları. |
| `relationships` | array | Müşteri ihtiyaçları ile teknik özellikler arasında sağlanan, güçleri bilinen ilişkilerin tümü. |
| `resistance` | number | Bir elektrik yükünün empedansının girdi olarak sağlanan gerçel bileşeni. |
| `resizedSize` | object | Beyan edilen yeniden boyutlandırma modeli kapsamında aynı kaynak grafik için sağlanan hedef boyutlar. |
| `returnedCount` | integer | Başlangıçtaki grubun bir tur yeniden işleme gönderilen üyelerinin sayısı. |
| `revenue` | number | Belirtilen dönem ve para birimi esas alınarak muhasebeleştirilen ve girdi olarak sağlanan hasılat. |
| `reviewDates` | array | Kilometre taşı tahminlerinin kaydedildiği tarihler, kronolojik sırayla. |
| `reviewMonth` | integer | Toplu iş programının gözden geçirildiği ayın başlangıçtan itibaren kaçıncı ay olduğu. |
| `right` | object or integer or number | Sağ taraf veya beyan edilen koordinat biriminde sağlanan, sağ sınırdan içeri doğru ölçülen mesafe. |
| `rightLabel` | string | İkili bir karşılaştırmanın ikinci veya sağ tarafının adı. |
| `rightSampleCount` | integer | Eşleştirilmiş bir kesitin sağ tarafında ölçülen örnek sayısı. |
| `rightSuccessCount` | integer | Eşleştirilmiş bir kesitin sağ tarafında ölçülen başarı sayısı. |
| `rightSupport` | integer | Sağ desteğin platformun başlangıç noktasına göre yatay konumu. |
| `riserCount` | integer | Beyan edilen, basamakları eşit ölçülü düz merdiven kolu için sağlanan rıht sayısı. |
| `riserHeight` | integer or number | Eşit ölçülü merdiven rıhtlarının her biri için sağlanan dikey yükseklik. |
| `ring` | integer | Bir öğenin üzerinde bulunduğu halka. |
| `rings` | array | Bir merkezin çevresindeki halkalar veya bir başlangıç noktasından ya da merkezden dışa doğru genişleyen eş merkezli kuşaklar. |
| `riskHolder` | string | Girdi olarak sağlanan bir taşıma hareketi sırasında yükün riskini üstlenen taraf. |
| `role` | string | Bir kişinin, girdi olarak sağlanan bir dış durumun veya bir argüman bileşeninin bağlam içinde beyan edilen işlevi. |
| `roomDepth` | integer | Bir odanın dikdörtgen planının beyan edilen uzunluk biriminde sağlanan derinliği. |
| `roomWidth` | integer | Bir odanın dikdörtgen planının beyan edilen uzunluk biriminde sağlanan genişliği. |
| `rotation` | integer or number | Açıkça beyan edilen açı birimine ve yön kuralına göre sağlanan işaretli dönme açısı. |
| `roof` | object | Sütunların üzerindeki üst bölüm. |
| `rootLabel` | string | Zemin çizgisinin altında derinlik olarak gösterilen görünmeyen yatırım ölçütünün adı, örneğin Bugüne kadar yatırılan sermaye. |
| `rootValue` | number | Bir aşamanın görünür `value` değerinin yanında, zemin çizgisinin altında ölçekli bir derinlik olarak çizilen görünmeyen yatırımı. |
| `rounds` | array | Aynı yinelenen aşamalardan sırayla yapılan ardışık geçişler. |
| `roundLabels` | array | Bir eleme tablosunda ilk turdan finale kadar her tur için bir başlık. |
| `routeId` | string | Girdi olarak sağlanan, adlandırılmış ve kesintisiz bir rotaya verilen tam referans. |
| `routes` | array | Kesitlerinin sırası korunarak sağlanan adlandırılmış hizmet rotaları veya fiziksel rotalar ya da belirli güvenilirlik aşamalarıyla birebir eşleşen alternatif rotalar. |
| `routines` | array | Adlandırılmış yinelenen etkinlikler, her biri için sağlanan ilk gerçekleştirilme zamanı ve yinelenme aralığıyla birlikte. |
| `row` | integer or string | Sözleşmede belirtildiği üzere, sıfırdan başlayan bir dizin veya girdi olarak sağlanan tam satır kimliğiyle belirtilen hücre satırı. |
| `rotated` | boolean | Dikdörtgen bir parçanın iki boyutunu yer değiştiren, çeyrek tur döndürülmüş olarak sağlanan yerleşim. |
| `rowAxis` | string | Satır ekseninin etiketi. |
| `rows` | array | Bir tablonun veya ızgaranın satırları. |
| `ruleRegions` | array | Tanımlanmış iki sayısal eksen üzerinde verilen ve birbirinden bağımsız değerlendirilen dikdörtgen kural bölgelerinin sınırları. |
| `runtimeVersion` | string | Eş zamanlı bir uyumluluk birleşiminde verilen çalışma zamanı sürümüne yapılan tam başvuru. |
| `runtimeVersions` | array | Çalışma zamanı sürümü ekseninde verilen eksiksiz etiketler. |
| `satellites` | array | Bir merkezin çevresindeki öğeler. |
| `scale` | string | Grafikte değerlendirmenin düzeylere mi yoksa puanlara mı göre yapıldığı. |
| `scenarioName` | string | Verilen senaryolardan birine yapılan tam başvuru. |
| `scopeId` | string | Ayar kalıtım ağacındaki bir kapsama yapılan tam başvuru. |
| `scoreMax` | integer or number | Alınabilecek en yüksek puan. |
| `seats` | integer | Verilen bir yerleşim planında bir masaya atanan gerçek sandalye sayısı. |
| `secondOnly` | integer | Kapsamın belirli bir andaki görünümünde yalnızca ikinci kümeye ait öğelerin sayısı. |
| `selectedAdapter` | string | Çalışma zamanları arasında karşılaştırılan bağdaştırıcının tam sürümü. |
| `selectedClient` | string | Çalışma zamanları arasında karşılaştırılan istemcinin tam sürümü. |
| `selectedId` | string | Ölçülen ilişkisi vurgulanan, girdi olarak verilen kaydın tam tanımlayıcısı. |
| `selectedLabel` | string | Seçili kayda bağlı ifadenin üzerindeki başlık. |
| `serviceDepth` | number | Bir hizmet bölgesinin taban alanının bir kenarından dışarı doğru düz bir çizgi boyunca uzandığı mesafe için verilen değer. |
| `settingId` | string | Verilen ayarlardan birine yapılan tam başvuru. |
| `settings` | array | Tanımlayıcıları ve kök kapsamda verilen varsayılan değerleriyle birlikte ayarlar. |
| `settlementUnit` | string | Mutabakat maliyetlerini karşılaştırmak için kullanılan yerel para biriminin tam adı. |
| `sharePercent` | number | Bir parçanın bütün içindeki payı için verilen yüzde değeri. 1, %1 anlamına gelir. |
| `shares` | integer | Tanımlayıcısı belirtilen bir pay sahibinin pay sınıfı için verilen tam birim sayısı. |
| `sizeUnit` | string | Öğe boyutları için verilen ortak birim. |
| `shelf` | string | Bir ürün dizisinin yerleştirileceği rafın tam etiketi. |
| `shelves` | array | Bir perakende planogramındaki sıralı raf düzeyleri. |
| `sideSeats` | integer | Bir sıranın iki yan bloğunun her birindeki koltuk sayısı. |
| `slabThickness` | integer | Bir kesitte çizilen malzeme için verilen düşey kalınlık. |
| `slackLabel` | string | Paralel bir iş akışının bitiş tarihini değiştirmeden ne kadar gecikebileceğini gösteren hesaplanmış süre için kullanılan sözcük, örneğin esneklik veya bolluk. |
| `spend` | number | Ortak para birimi esasına göre harcanan tutar. |
| `spotRate` | number | Bir spot kur senaryosunda her bir yabancı para birimi karşılığında verilen yerel para tutarı. |
| `stack` | integer | Bir istif bölmesinde 1'den başlayan enine istif konumu. |
| `stacks` | integer | Bir konteyner bölmesinin eni boyunca yer alan istif konumlarının sayısı. |
| `stops` | array | Verilen bir seyahat planındaki sıralı duraklar. |
| `strands` | array | Örgünün kesintisiz kolları için başlangıç sırasına göre verilen benzersiz kimlikler. |
| `sheet` | object | Düzlemsel levhanın verilen özgün boyutları ve ortak uzamsal birimin tam adı. |
| `scores` | array | Bir adayın puanları. |
| `scenarios` | array | Tanımlandıkları sırayla verilen adlandırılmış çalışma koşulları veya alternatif tahmin serileri. |
| `scope` | array | Birikimli ilerleme grafiğinde her dönemin sonunda ulaşılmak üzere verilen ve dönemler arasında değişebilen birikimli toplam. |
| `scopeLabel` | string | Birikimli ilerleme grafiğinde tamamlanan işin yaklaştığı birikimli toplamı adlandıran başlık. |
| `samples` | array | Tanımlayıcıları ve ait oldukları gruplar kesin olarak belirtilerek verilen ham sayısal gözlemler. |
| `sampleSize` | integer | Tek bir kabul örneklemesi kuralı kapsamında değerlendirilen bağımsız gözlem sayısı. |
| `section` | string | Bir görevin ait olduğu bölüm. |
| `sections` | array | Bir belge veya fiziksel profil içindeki sıralı bölümler ve bunların amaçları, içerikleri veya ölçülen geometrileri. |
| `setupDuration` | integer or number | Tanımlanmış bir tekrarlı iş modelinde her bir hazırlık işlemi için verilen süre. |
| `segment` | integer | Adlandırılmış bir modelin hangi sabit bölümünün vurgulandığı. |
| `segments` | array | Halka grafiğin dilimleri, şematik bir çarkın eş düzeyli sektörleri, toplamı oluşturan katkıların veya eşleştirilmiş sayı ve değerlerden oluşan bir bileşimin bölümleri ya da bir benimseme eğrisinin sabit nüfus grupları. |
| `selectedIndex` | integer | Hesaplaması vurgulanan ayrık çıktı veya kapsam örneği için verilen dizin. |
| `sensitivities` | array | Her seferinde tek bir girdinin değiştirildiği duyarlılık analizinin belirsiz girdileri ve her biri için sınanan düşük ve yüksek ayarlar ile bunların sonuçları. |
| `series` | array | Bir grafiğin her kategori için bir değer içeren adlandırılmış değer dizileri. |
| `sequences` | array | Tanımlayıcıları, tanımlanmış rolleri ve kaynaktaki başlangıç uzaklıklarıyla birlikte verilen eksiksiz simge dizileri. |
| `sequence` | string | Tanımlanmış bir dizinin verildiği biçim ve sırayla tüm simgeleri. |
| `shearStress` | number | Tanımlanmış dik yüzey işaret kuralına göre verilen işaretli simetrik kayma gerilmesi bileşeni. |
| `shearHeight` | integer | Tanımlanmış anahtar destek taban çizgisinin üzerinde verilen ortak silindir-gövde sınırı yüksekliği. |
| `serviceId` | string | Verilen bir hizmete yapılan tam başvuru. |
| `services` | array | Kart olarak gösterilen veya kesinti şeritlerinde tanımlanan hizmetler. |
| `sessionCount` | integer | Sayfaya en üstten giriş yapan ölçülmüş oturumların tam sayı cinsinden adedi. |
| `sets` | array | Üyelik sınırları veya anahtarla tanımlanan üyelik satırları olarak çizilen adlandırılmış kümeler. |
| `sides` | array | Bir karşılaştırmanın tarafları. |
| `sites` | array | Konumlarıyla birlikte verilen, ölçülen hacimler veya kesin çalışma zaman aralıkları ve UTC farkları gibi niteliklere sahip tesisler. |
| `side` | string | Tanımlanmış tahta konumunda satranç taşının hangi tarafa ait olduğu için verilen değer veya bir öğenin ikili karşılaştırmada ait olduğu taraf. |
| `slopes` | array | Tek bir tepenin yamaçları olarak çizilen birikim depoları ve her biri için dönem başına eklenen tek bir miktar ile kritik derinlik. |
| `slots` | array | Takvim ızgarasının yan tarafında yukarıdan aşağıya sıralanan zaman dilimleri. |
| `softLabel` | string | Öğelerini sert ve yumuşak olarak iki gruba ayıran bir çerçevenin yumuşak öğelerini adlandıran başlık. |
| `solutions` | array | Belirli fırsatlarla birebir ilişkilendirilerek verilen çözüm önerileri. |
| `species` | string | Girdi olarak verilen, desteklenen parçacık kimliği. |
| `span` | object | Sıralı dönemlerin, `start` ve `end` noktalarının tam adlarıyla verilen bir alt aralığı. |
| `standingPercent` | integer | Bir öğenin sağlam hâline göre ayakta kalan kısmı için verilen tam sayı yüzdesi. 100, öğenin tamamen sağlam olduğunu gösterir. |
| `spins` | array | Bir orbital için standart gösterime göre verilen spin dolulukları. |
| `spools` | array | İplik makaraları olarak çizilen kalemler ve her biri için verilen başlangıç miktarı ile kalan miktar. |
| `standard` | string | Bir iyileştirmeyle elde edilen kazanımın korunmasını sağlayan, adı belirtilmiş standart, kural veya uygulama. |
| `stage` | string | Bir öğenin bulunduğu aşama. |
| `stages` | array | Bir sürecin, döngünün, huninin veya yolculuğun aşamaları. |
| `stageNames` | array | Bir çerçevenin sabit aşamaları için aşama sırasına göre verilen çevrilmiş başlıklar. |
| `stations` | array | Adlarıyla birlikte verilen şematik ulaşım istasyonları veya güzergâhta geçildikleri sırayla istasyonlara yapılan tam başvurular. |
| `stackLabel` | string | Saman yığını olarak çizilen ve içinde arama yapılan havuzun içeriği, örneğin taranan kart ödemeleri. |
| `stitchCount` | integer | Tanımlanmış her örgü sırasında kırpılan ilmek konumları için verilen sayı. |
| `start` | integer or number or string | Bir aralığın başlangıcı. Yazıldığı biçimiyle bir tarih, sayısal bir sınır veya tam sayı biçiminde bir dilim dizini. |
| `startCount` | integer | Kapalı bir kohortta ilk denetim noktasına ulaşan başlangıç birimlerinin sayısı. |
| `startLabel` | string | Bir güzergâhın ulaştığı `outcome` değerinin karşılığı olan başlangıç noktasının adı. |
| `stateCode` | string | Tanımlanmış coğrafi atlastaki iki harfli eyalet anahtarının tam değeri. |
| `startMinute` | integer | Yinelenen bir çalışma aralığının başladığı anın yerel saatle gece yarısından itibaren dakika cinsinden değeri. |
| `startPercent` | number | Verilen bir sınırın yüzde puan cinsinden başlangıç değeri. 1, %1 anlamına gelir. |
| `states` | array | Bir durum makinesinde veya eşleştirilmiş sınıflandırma kohortunda tanımlanmış durumlar. |
| `stats` | array | Destekleyici istatistikler. |
| `status` | string | Durum metni. |
| `statusLabel` | string | Durum sütununun üzerindeki başlık. |
| `staves` | array | Fıçı tahtaları olarak çizilen puanlanmış etkenler. Her tahtanın yüksekliği puanına eşittir ve en kısa tahta fıçının tutabileceği sıvı düzeyini belirler. |
| `steps` | array | Bir sürecin adımları. |
| `systems` | array | Kişilerin erişim yetkisine sahip olduğu sistemler, kaynaklar veya sorumluluklar ve her biri için tam sayı olarak verilen yetkili kişi sayısı. |
| `stones` | array | Sonlu bir tahtanın tamamı üzerinde kesin kesişim noktalarında, tanımlayıcılarıyla birlikte verilen siyah veya beyaz taşlar. |
| `strategies` | array | Bir araya getirdikleri etkenlere yapılan tam başvurularla birlikte önerilen eylemler. |
| `safetyStock` | integer or number | Tanımlanmış bir stok modelinde mal kabulü sırasında korunan yedek miktar için verilen değer. |
| `strengths` | object | Güçlü yönler çeyreği. |
| `strings` | array | Sırasıyla verilen tüm çalgı telleri ve her tel için belirtilen basılı, açık veya susturulmuş olma durumu. |
| `submittedCount` | integer | Verilen bir inceleme sürecine giren başlangıç kohortunun büyüklüğü. |
| `sunElevation` | number | Duvara dik düzlemde güneşin ufuk üzerindeki açısı için derece cinsinden verilen değer. |
| `supplier` | string | Harcama kategorilerinin tümünde ortak olan tedarikçinin tam kimliği. |
| `supplierId` | string | Bir göreve başlangıçta atanan tedarikçiye yapılan tam başvuru. |
| `suppliers` | array | Tanımlanmış bire bir kapsam modelinde tanımlayıcılarıyla birlikte verilen tedarikçiler. |
| `supportedCombinations` | array | Aynı anda kullanılmasına izin verilen tam sürüm birleşimlerinin girdi olarak verilen eksiksiz listesi. |
| `swingLength` | integer | Menteşeli bir panelin tanımlanmış bir tarama hareketi boyunca radyal erişim mesafesi için verilen değer. |
| `tables` | array | Tanımlanmış bir oda yerleşiminde kesin koordinatları, kapladıkları taban alanları ve sandalye sayılarıyla birlikte masalar. |
| `taktSeconds` | number | Gereken birim başına kullanılabilir üretim süresi, saniye cinsinden. |
| `targetDate` | string | Bağımsız kilometre taşı hedefi için verilen hedef tarih. |
| `tariffPeriods` | array | Tek bir günlük saat çizelgesinde kesin birim fiyatlarıyla birlikte verilen kesintisiz ardışık zaman aralıkları. |
| `thickness` | number | Tanımlanmış uzamsal birim cinsinden verilen malzeme kalınlığı veya radyal yapı derinliği. |
| `threshold` | integer | Bir dağılım veya onay sınırını tanımlamak için verilen sayısal eşik. |
| `timing` | object | Geçen sürelerin tamamı ve ortak birimleri. |
| `thresholds` | array | Ölçülen durumları sınıflandırmak için verilen sıralı politika sınırları. |
| `tiersHigh` | integer | Düşey yönde desteklenebilen en fazla konteyner katı sayısı. |
| `time` | number | Açıkça tanımlanmış ortak bir zaman çizelgesindeki gözlem veya olay zamanı. |
| `tooCheap` | number | Belirli bir fiyatı aşırı ucuz bulan anket katılımcılarının oranı. |
| `tooExpensive` | number | Belirli bir fiyatı aşırı pahalı bulan anket katılımcılarının oranı. |
| `topHeight` | integer | Dikey bir sergileme ünitesinin üst noktası için verilen yükseklik. |
| `tradedUnits` | integer | Gözlemlenen bir piyasa seansında gerçekleşen işlem hacmi için verilen değer. |
| `transientRate` | number | Bireysel konaklama talebini karşılamak üzere satılan oda başına net katkı. |
| `turns` | integer | Geometrik bir modelde verilen tam dönüş sayısı. |
| `variantCount` | integer | Bir deneyin varyant grubunda gözlemlenen toplam denek sayısı. |
| `variantSuccesses` | integer | Varyant grubunda gözlemlenen dönüşümler. |
| `versions` | array | Kesin destek sınırlarıyla birlikte verilen donanım veya yazılım sürümleri. |
| `verticalRise` | integer | Bir rampa bölümü boyunca kazanılan düşey yükseklik için verilen değer. |
| `viewpoints` | array | Bir görüş hattı kesitinde verilen gözlem konumları. |
| `volatility` | number | Aynı zaman ufkunda getirinin yüzde cinsinden standart sapması. |
| `volumeDivisor` | number | Tanımlanmış bir gönderim kuralına göre birim hacimsel ağırlık başına verilen paket hacmi. |
| `voteWeight` | integer | Adı belirtilen bir onay yetkilisinin kontrolündeki tam sayı cinsinden oy ağırlığı. |
| `walkSeconds` | number | Operatörün mevcut adımdan sonraki hareket süresi, saniye cinsinden. |
| `warpEnds` | array | Verilen yerel bir dokuma planında tanımlayıcıları belirtilmiş sıralı boyuna iplikler. |
| `watts` | number | Planlama için watt cinsinden tanımlanmış elektrik yükü. |
| `weftPicks` | array | Verilen yerel bir dokuma planında tanımlayıcıları belirtilmiş sıralı enine iplik geçişleri. |
| `subcauses` | array | Neden-sonuç analizinde bir nedenin bir düzey altında yer alan ve her biri o nedenin neden ortaya çıktığını açıklayan katkı etkenleri. |
| `subject` | object | Açıklanan veya değerlendirilen konu. |
| `subjectLabel` | string | Ortak konunun üzerindeki başlık. |
| `peerLabel` | string | Konunun kıyaslandığı emsal grubunun adı. |
| `subtext` | string | Diyagram başlığının altındaki satır. |
| `suffix` | string | Sayıdan sonra gelen birim veya büyüklük ifadesi. |
| `support` | string | Yolculuğun bir aşamasında hizmet sunumunu destekleyen iç süreç veya sistem. |
| `supportEnd` | string | Bir sürüm için beyan edilen desteğin sona erdiği, destek süresine dahil olmayan takvim tarihi. |
| `supportLabel` | string | Değer zincirindeki destek faaliyetleri grubunun, çevrilmiş blok başlıklarıyla birlikte verilen çevrilmiş adı. |
| `supports` | array | Bir konunun bağlı olduğu adlandırılmış kaynaklar, her birinin verilen miktarı ve hâlâ mevcut mu, risk altında mı yoksa kaybedilmiş mi olduğu. |
| `supportActivities` | array | Değer zincirinin yukarıdan aşağıya sıralanan destek faaliyetleri, her birinin başlığı ve verilen payı. |
| `symbols` | array | Bir belirteç dil bilgisindeki sabit belirteçlerin veya içeriği çözümlenmeyen sonlanmayan sembol referanslarının verildiği biçimiyle birebir tanımları. |
| `targetLabel` | string | Örneğin bir göstergenin hedefinin yanında veya bir plan sütununun üzerinde yer alan, verilen hedef ya da plan değerlerinin adı. |
| `targetLevel` | string | Bir öğenin ulaşmayı hedeflediği seviyenin verilen tam adı. |
| `targetPeriod` | string | İşin en geç tamamlanması gereken, grafik boyunca işaretlenen kategorinin verilen tam adı. |
| `system` | object | Bağlam diyagramının konu aldığı sistem. |
| `target` | integer or number | Ölçülen bir değer için verilen referans miktarı. |
| `targetPercent` | number | Bir zaman aralığı için verilen hedef yüzde. JSON'daki `99.9` değeri %99,9 anlamına gelir. 100'e kadar kalan kısım izin verilen paydır. |
| `tieBreak` | string | Hesaplanan dağıtım kalanları tam olarak eşit olduğunda önceliği belirleyen açık kural. |
| `teeth` | integer | Bir dişli için verilen gerçek diş sayısı. |
| `tags` | array | Bir öğedeki kapsül biçimli etiketler. |
| `takeaways` | array | Numaralandırılmış çıkarımlar. |
| `tasks` | array | Bir kontrol listesinin, matrisin veya çizelgenin görevleri ya da tahmini bitiş zamanları verilen adlandırılmış iş akışları. |
| `terms` | array | Verilen bir ifadenin veya denklemin kaynak metindeki okuma sırasına göre parçaları. |
| `text` | string | Bir hücrenin veya notun metni. |
| `thought` | string | Kişinin yolculuğun bir aşamasında ne düşündüğü. |
| `threats` | object | Tehditler çeyreği. |
| `tier` | integer | Vurgulanan kademe. |
| `tierName` | string | Bir teklifin ait olduğu ürün veya hizmet yelpazesi kademesinin verilen adı. |
| `timeUnit` | string | Zamansal bir modeldeki miktarlar için kullanılan ortak zaman biriminin adı. |
| `timeToPlateau` | string | Bir girdinin yaygın kullanımda üretkenliğe ulaşmasına kadar geçen, sabit bir ölçekten seçilerek verilen süre. |
| `timeToPlateauLabel` | string | Platoya ulaşma süresini açıklayan gösterge anahtarının, çevrilmiş aşama adlarıyla birlikte verilen çevrilmiş başlığı. |
| `timeReference` | string | Ölçülen olaylar veya gözlem aralıkları için verilen ortak zaman koordinatı referansı. |
| `timeRange` | object | Tanımlanmış ortak bir zaman ekseninde seçilerek verilen zaman aralığı. Başlangıç ve bitiş için bu eksenin sayısal koordinatları veya tam takvim tarihleri kullanılır. |
| `timers` | array | Belirli iletilere ait birebir referanslarla ilişkilendirilerek verilen zamanlayıcı aralıkları. |
| `tiers` | array | Fiyatlandırma kademeleri. |
| `tiles` | array | Bir ağaç haritasının alanları değerleriyle orantılı olan ve her biri kendi grubunun adını belirten parçaları. |
| `title` | string | Bir kartın, bloğun veya diyagramın tamamının başlığı. |
| `to` | string | Bir ilişki veya tanımlanmış işlem için hedef kaydın tam tanımlayıcısı. |
| `todayDoor` | integer | Geçerli güne ait geri sayım yuvasının 1'den başlayan numarası. |
| `toCardinality` | string | Bir ilişkiye `to` varlığının kaç örneğinin katıldığı. |
| `tone` | string | Bir öğenin anlamsal rengi. |
| `topLeft` | string | Sol üst çeyreğin etiketi. |
| `topRight` | string | Sağ üst çeyreğin etiketi. |
| `tools` | array | Tek bir çok amaçlı aletin araçları olarak çizilen ve her biri verilen benimsenme düzeyine göre açılan yetenekler. |
| `topic` | string | Bir zihin haritasının ana konusu. |
| `topic` | string | Bir üreticinin yayın yaptığı veya bir tüketicinin veri okuduğu, ilgili bağlantı üzerinde gösterilen kanal. |
| `totalCount` | integer | Arama yapılan havuzdaki öğelerin tam sayı olarak verilen toplam sayısı. |
| `totalLabel` | string | Hesaplanan toplamın etiketi. |
| `touchpoints` | array | Kişinin yolculuğun bir aşamasında ürünle karşılaştığı noktalar. |
| `tracks` | array | Paralel adım dizileri. |
| `trackedCount` | integer | Bir seviyede izlenen grubun tam sayı olarak verilen üye sayısı. |
| `trackedLabel` | string | Seviyeler boyunca payı izlenen grubun adı. |
| `traits` | array | Bir taraf için listelenen özellikler. |
| `turn` | string | Tanımlanan sonlu oyun tahtası konumunda hamle sırası kendisinde olan taraf için verilen değer. |
| `turnLabel` | string | Saatinizin veya hamle sıranızın şu anda hangi tarafa ait olduğunu belirten `turn` değeri için verilen başlık, örneğin Hamle sırası onlarda. |
| `transitions` | array | Her biri bir durumun tam tanımlayıcısından başka bir durumun tam tanımlayıcısına yapılan geçişler ve eşleştirilmiş bir kohort için geçiş sayıları. |
| `unalignedLabel` | string | Hizası bozuk bir işaretin anlamını gösterge anahtarında açıklayan ifade, örneğin isteğin dilinde Hizası bozuk. |
| `unavailable` | integer | Bir üyenin `capacity` değerinin ilgili dönemde kullanılamayan ve tam birimlerle verilen kısmı, örneğin izin günleri. |
| `unavailableLabel` | string | Kullanılamayan kapasite birimlerini adlandıran başlık, örneğin İzin. |
| `uncapturedLabel` | string | Verilen en düşük fiyatın veya eşiğin altında kalan ve hiçbir kademeye girmeyen sayılmış gözlemlerin açıklaması, örneğin Fiyat nedeniyle kapsam dışında. |
| `unknownLabel` | string | Mevcut olmayan veya belirtilmemiş gözlemler için gösterilen, değerin sıfır olduğunun bilindiği durumdan farklı etiket. |
| `unions` | array | Verilen ebeveyn birliktelikleri ve her birine bağlı çocukların eksiksiz ve kesin listesi. |
| `unit` | string | Değerlerin birimi. |
| `uniformLoad` | number | Modellenen bir açıklık boyunca düzgün dağılan yükün verilen pozitif büyüklüğü. |
| `unitDuration` | integer or number | Tanımlanmış bir iş modelinde tam birim başına verilen işlem süresi. |
| `unitValue` | number | Sayılan tek bir birim işaretinin (pul, jeton veya blok) temsil ettiği, kalansız böldüğü değerlerle aynı ön ek ve büyüklükte verilen miktar. |
| `utilizationLabel` | string | Verilen kapasitenin kullanımda veya çevrimiçi olan kısmının hesaplanıp yuvarlanmış payını belirten başlık, örneğin Çalışan, yuvarlanmış. |
| `unitPrice` | integer or number | Bir kullanım kademesinde veya doğrusal maliyet modelinde birim başına tahsil edilen, negatif olmayan parasal tutar olarak verilen değer. |
| `variableCost` | integer | Tanımlanmış bir maliyet modeli için para biriminin alt birimleri cinsinden tam sayı olarak verilen, negatif olmayan birim başına değişken maliyet. |
| `value` | integer or number or string | Ölçekli çizildiğinde sayı veya tam birim sayısı, yazıldığı gibi gösterildiğinde metin olarak ifade edilen miktar. |
| `viewportHeight` | integer | Sayfa kaydırılmadan önce görünen alanın piksel cinsinden verilen başlangıç yüksekliği. |
| `valueLabel` | string | Değerlerin üzerindeki başlık, örneğin bir balonun boyutunun neyi gösterdiği veya bir tahminin kapsadığı gerçek aralık. |
| `values` | array | Her sütun, seçenek, kategori veya dizinli örnek için bir değer. |
| `variables` | array | Verilen sıralı Boole girdisi tanımları. |
| `verdict` | string | Bir değerlendirmenin sonucu. |
| `vertices` | array | Tanımlanmış koordinat sisteminde sıralı olarak verilen düzlemsel çokgen köşeleri. |
| `via` | string | Bir isteğin önceki duraktan sonraki durağa nasıl ulaştığını belirten ve bağlantı üzerinde gösterilen protokol veya süre. |
| `vitalStatus` | string | Bilinmeyen tarihlerden bağımsız olarak, bir kişinin hayatta olup olmadığına ilişkin verilen bilgi. |
| `wait` | integer or number | Önceki etkinliğin bitişiyle bu etkinliğin başlangıcı arasında, etkinliklerin ortak birimiyle verilen bekleme süresi. |
| `wholeLabel` | string | Daha küçük bir miktarla karşılaştırmalı olarak çizilen toplam miktarı adlandıran başlık, örneğin Tüm veri kaynakları. |
| `weakPeriod` | string | Eklenen katmanının kırılgan olduğu, birikim içinde işaretlenen dönemin verilen tam adı. |
| `weaknesses` | object | Zayıf yönler çeyreği. |
| `weight` | integer | Bir ölçütün ağırlıklı toplam içindeki tam sayı yüzde olarak verilen payı. |
| `weights` | array | İki eksenli bir düzlemde verilen konumlara yerleştirilen, her biri hesaplanan ağırlık merkezini kendi miktarıyla orantılı olarak kendine çeken adlandırılmış miktarlar. |
| `weekdays` | array | Pazartesiden pazara doğru sıralanarak verilen, haftanın yedi gününün görüntülenecek adları. |
| `weekdayIndex` | integer | Tanımlanmış pazartesiden pazara sıralamasında sıfır ile altı arasındaki dizin, her iki sınır dahil. |
| `words` | array | Kaynak sırasıyla ve verildiği biçimiyle her bir sözcük geçişi. Tanımlanan dil bilgisel roller ve bağlanma referansları yalnızca model bunları kullandığında bulunur. |
| `winner` | string | Verilen bir müsabaka sonucu için yarışmacının birebir referansı. |
| `winnerScore` | string | Kazananın bir müsabaka için verilen ve yazıldığı gibi gösterilen sonucu. |
| `workingDaysDue` | integer | Teslim alındıktan sonra sayılacak uygun günlerin verilen sayısı. |
| `workingWeekdays` | array | Takvimde normalde iş günü sayılan günlerin hafta içindeki sıra numaralarıyla verilen listesi. |
| `workstreamId` | string | Verilen bir iş akışına ait birebir referans. |
| `x` | integer or number or string | Yatay eksendeki konum veya yer değiştirme bileşeni. Adlandırılmış bir seviye ya da ölçekli çizildiğinde bir sayı. |
| `voltage` | integer or number | Volt cinsinden belirtilerek verilen elektriksel potansiyel farkı. |
| `width` | integer or number | Uzamsal bir şeklin veya görüntülenen bir satır kutusunun tanımlanmış koordinat birimiyle verilen yatay uzunluğu. |
| `workstreams` | array | Kimlikleri belirtilmiş, sıralı konumlardan geçişleri için zaman çizelgesi verilmiş paralel çalışmalar. |
| `xLower` | integer | İki eksenli bir kural bölgesinin verilen yatay alt sınırı. |
| `xUpper` | integer | İki eksenli bir kural bölgesinin verilen yatay üst sınırı. |
| `yearIndex` | integer | Yatırım tarihinden itibaren geçen yılın 1'den başlayan sıra numarası. |
| `yLower` | integer | İki eksenli bir kural bölgesinin verilen dikey alt sınırı. |
| `yUpper` | integer | İki eksenli bir kural bölgesinin verilen dikey üst sınırı. |
| `zIndex` | integer | Konumlandırılmış bir kutunun üst öğesinin yığılma bağlamında otomatik değer yerine tam sayı olarak verilen CSS yığılma seviyesi. |
| `treadDepth` | integer or number | Tanımlanmış merdiven kolundaki her bir basamağın verilen yatay basış derinliği. |
| `top` | integer or number | Kaynağın üst sınırından içeri doğru, tanımlanmış koordinat birimiyle verilen mesafe. |
| `waypoints` | array | Kimlikleriyle birlikte verilen uzamsal koordinatlar veya tanımlanmış rota sözleşmesine göre bu koordinatlara verilen sıralı ve birebir referanslar. |
| `xAxis` | object | Yatay eksen. |
| `xReversed` | boolean | Yatay eksendeki değerler klasik büyüme-pazar payı matrisinde olduğu gibi sola doğru artar. Veriler ve anlamları değişmez. |
| `xSplit` | number | Ayırıcı çizginin yatay ekseni kestiği noktanın eksenin kendi sayısal ölçeğindeki değeri. |
| `y` | integer or number or string | Dikey eksendeki konum veya yer değiştirme bileşeni. Adlandırılmış bir seviye ya da ölçekli çizildiğinde bir sayı. |
| `yAxis` | object | Dikey eksen. |
| `zones` | array | Sayısal bir ölçek üzerinde gölgelendirilerek gösterilen, adlarıyla birlikte verilen aralıklar. |
| `zone` | object | Sayısal bir ölçekte ne çok düşük ne de çok yüksek olan tek uygun aralık için verilen etiket ve `start` ile `end` sınırları. |
| `ySplit` | number | Ayırıcı çizginin dikey ekseni kestiği noktanın eksenin kendi sayısal ölçeğindeki değeri. |
| `lowerQuartile` | number | Bir dağılımın verilen 25. yüzdelik değeri. |
| `median` | number | Bir dağılımın verilen ortanca değeri. |
| `upperQuartile` | number | Bir dağılımın verilen 75. yüzdelik değeri. |
| `upperMultiple` | number | Bir kilometre taşındaki tahmin aralığının nihai değerin veya referans değerinin katı olarak verilen en yüksek değeri. |
| `lowerMultiple` | number | Bir kilometre taşındaki tahmin aralığının nihai değerin veya referans değerinin katı olarak verilen en düşük değeri. |
| `estimateMultiple` | number | Bir kilometre taşında yapılan ve nihai değerin veya referans değerinin katı olarak verilen tahmin. |
| `conditions` | array | Sıralı Boole koşulu adları. |
| `rules` | array | Her biri sınamalar ve verilen bir eylem içeren, birbiriyle örtüşmeyen karar durumları. |
| `tests` | array | Sıralı Boole koşullarının her biri için bir evet/hayır/fark etmez gereksinimi. |
| `sources` | array | Ölçülen akışların başlangıç noktalarının sıralı adları. |
| `destinations` | array | Ölçülen akışların varış noktalarının sıralı adları. |
| `year` | string | Bir girdinin yılı. |
| `roles` | array | RACI matrisindeki adlandırılmış sorumluluk rolleri. |
| `assignments` | array | Bildirilen rol sırasına göre sağlanan sorumluluk harfleri veya belirli giriş biti kombinasyonlarına atanan, girdi olarak sağlanan mantıksal çıkışlar. |
| `operator` | string | Girdi olarak sağlanan tek işlem. Bir mantık kapısını veya etken ağacındaki bir düğümün etkenlerini nasıl birleştirdiğini belirtir (çarpma, toplama, çıkarma, bölme, yaprak düğüm için işlem yok). |
| `outputLabel` | string | Mantık kapısının hesaplanan çıkışının adı. |
| `axes` | array | Girdi olarak sağlanan ölçekleriyle birlikte sıralı sayısal boyutlar. |
| `driving` | array | Belirtilen değişimi destekleyen, girdi olarak sağlanan kuvvetler. |
| `restraining` | array | Belirtilen değişime karşı koyan, girdi olarak sağlanan kuvvetler. |
| `drivingLabel` | string | Belirtilen değişimi destekleyen kuvvetlerin yer aldığı tarafın başlığı. |
| `restrainingLabel` | string | Belirtilen değişime karşı koyan kuvvetlerin yer aldığı tarafın başlığı. |
| `strength` | integer | Bir kuvvetin veya ilişkinin bildirilen sıralı ölçekte tam sayı olarak sağlanan şiddeti. |
| `strengthLevels` | array | En zayıftan başlayarak sırasıyla sağlanan şiddet düzeyi adları. |
| `placed` | boolean | Bir bütünün girdi olarak sağlanan parçasının yerinde mi yoksa eksik mi olduğu. |
| `placedLabel` | string | Yerinde olan parçaların durumunun gösterge açıklamasında yer alan adı. |
| `missingLabel` | string | Eksik parçaların durumunun gösterge açıklamasında yer alan adı. |
| `placedCount` | integer | Bir grupta yerinde olan öğelerin tam sayı olarak sağlanan adedi. |
| `missingCount` | integer | Bir grupta hâlâ eksik olan öğelerin tam sayı olarak sağlanan adedi. |
| `missed` | integer | Bir grupta son tarihe yetişemeyen öğelerin tam sayı olarak sağlanan adedi. |
| `missedLabel` | string | Son tarihe yetişemeyen öğelerin durumunun adı, örneğin Fırsatı kaçırdı. |
| `shipped` | integer | Bir grupta son tarihe yetişen öğelerin tam sayı olarak sağlanan adedi. |
| `shippedLabel` | string | Son tarihe yetişen öğelerin durumunun adı, örneğin Sürüme dahil edildi. |
| `doneLabel` | string | Tamamlanan adımların durumunun gösterge açıklamasında yer alan adı. |
| `pendingLabel` | string | Hâlâ açık olan adımların durumunun gösterge açıklamasında yer alan adı. |
| `currentMember` | string | Girdi olarak sağlanan ve dönüşümlü sırada şu anda sırası gelen üyenin tam adı. |
| `availableLabel` | string | Sırası geldiğinde görev alabilecek üyelerin durumunun gösterge açıklamasında yer alan adı. |
| `awayLabel` | string | Sırası geldiğinde görev başında bulunmayan üyelerin durumunun gösterge açıklamasında yer alan adı. |
| `threat` | string | Bir dizi savunma önlemiyle karşılaşacak olan, girdi olarak sağlanan tehlike. |
| `loss` | string | Tehlike tüm savunma önlemlerini aştığında ortaya çıkan, girdi olarak sağlanan zarar. |
| `lostLabel` | string | Huninin aşamalar arasında kaybettiği ve tek yerde toplu olarak gösterilen birimlerin başlığı, örneğin Elenenler veya İşe alınmayanlar. |
| `lossAmount` | number | Tek bir olayla ilişkili, girdi olarak sağlanan parasal veya benzer ölçekteki kayıp. |
| `hazard` | object | Papyon analizinde girdi olarak sağlanan potansiyel zarar kaynağı. |
| `topEvent` | object | Bir tehlike üzerindeki kontrolün kaybedilmesini ifade eden, nihai sonuçlarından ayrı olarak sağlanan olay. |
| `consequences` | array | Kontrol kaybı olayının girdi olarak sağlanan olası sonuçları. |
| `barriers` | array | Belirli neden veya sonuç yollarına atanan, girdi olarak sağlanan önleme veya toparlanma önlemleri. |
| `path` | string | Bir bariyerin ait olduğu neden veya sonuç yolunun tam tanımlayıcısı. |
| `times` | array | Girdi olarak sağlanan, kesin artan sıradaki zaman sınırları. Her sinyal gözlem aralığını ardışık iki sınır belirler. |
| `trajectories` | array | Adlandırılmış tüm aşamalardan geçen, her düğüme üyeliği ve sayıyı yol boyunca eksiksiz koruyan, girdi olarak sağlanan tam kohort yolları. |
| `vectors` | array | Ortak bir büyüklüğün girdi olarak sağlanan, adlandırılmış ve işaretli Kartezyen bileşenleri. Tümü aynı Öklid ölçeğinde çizilir. |
| `flows` | array | Birikim stokları ile açıkça belirtilen model sınırları arasında girdi olarak sağlanan malzeme aktarımları. Her aktarım, akış hızını düzenleyen vanayla tanımlanır. |
| `polarity` | string | Girdi olarak sağlanan pozitif veya negatif nedensel etki. Diğer etkiler sabit tutulduğunda kaynak değişirse hedef aynı yönde veya ters yönde değişir. |
| `windowSize` | integer | Geriye dönük hesaplamada kullanılan ardışık gözlemlerin girdi olarak sağlanan sayısı. |
| `window` | string | Eşler arasında ölçülen alışverişler için girdi olarak sağlanan ortak gözlem kapsamı veya zaman aralığı. |
| `windowDays` | integer | Bir hedefin veya tanınan hakkın geçerli olduğu zaman aralığının tam gün olarak sağlanan uzunluğu. |
| `terminals` | array | Bir direnç ağının girdi olarak sağlanan, adlandırılmış elektriksel bağlantı uçları. |
| `triangles` | array | Girdi olarak sağlanan üçgensel ağ üyelikleri. Her biri üç düğüme kesin başvuru içerir. |
| `resistors` | array | Girdi olarak sağlanan, tanımlayıcıları bulunan pozitif dirençli bileşenler ve destekledikleri bildirilen ağ rolleri. |
| `focalLength` | integer or number | Bildirilen ideal optik modelde ortak uzunluk birimiyle sağlanan odak uzaklığı veya izdüşüm düzlemi uzaklığı. |
| `objectDistance` | number | Cismin ideal bir ince merceğin optik düzlemine olan, girdi olarak sağlanan uzaklığı. |
| `objectHeight` | number | Cismin optik eksen üzerindeki yüksekliği. Mercek modelinin ortak uzunluk birimiyle sağlanır. |
| `exons` | array | Girdi olarak sağlanan genomik ekzon aralıkları veya bir transkriptin bu aralıklara yaptığı kesin ve sıralı başvurular. |
| `transcripts` | array | Girdi olarak sağlanan, hangi ekzonları hangi sırayla içerdiği kesin olarak belirtilen tam izoformlar. |
| `strand` | string | Açıkça bildirilen koordinat düzeninde artı veya eksi olarak sağlanan genomik transkripsiyon yönü. |
| `pressure` | integer or number | Termodinamik durum için girdi olarak sağlanan basınç. |
| `pressureUnit` | string | Durum basıncı için bildirilen birimin tam adı. |
| `volume` | integer or number | Girdi olarak sağlanan fiziksel hacim. |
| `volumeUnit` | string | Fiziksel hacim için bildirilen birimin tam adı. |
| `compressionRatio` | integer or number | Sıkıştırma sırasında gazın başlangıç hacminin son hacmine oranı olarak sağlanan değer. |
| `heatPressureRatio` | integer or number | Bildirilen sabit hacimde ısı ekleme işleminin sonundaki ve başındaki basınçlar için sağlanan oran. |
| `policies` | array | Girdi olarak sağlanan alternatif süreç politikası parçaları. |
| `activity` | object | Girdi olarak sağlanan tek etkin görev. |
| `completion` | object | Normal akışta ardından gelen, girdi olarak sağlanan görev. |
| `handler` | object | Girdi olarak sağlanan koşullu olay işleme görevi. |
| `cancelActivity` | boolean | Bildirilen bağlı olayın, bağlı olduğu etkinliği sonlandırıp sonlandırmadığı. |
| `pallet` | object | Girdi olarak sağlanan, kullanılabilir dikdörtgen destek taban alanı. |
| `cartons` | array | Özgün boyutları, düzlemdeki konumları ve yönelimleriyle birlikte sağlanan, tanımlayıcıları bulunan tek katmanlı dikdörtgen paketler. |
| `parameter` | number | Bildirilen eğri oluşturma yöntemi için girdi olarak sağlanan boyutsuz parametre. |
| `samplingRate` | integer or number | Birim zaman başına girdi olarak sağlanan eşit aralıklı örnek sayısı. |
| `frequency` | integer or number | Birim zaman başına girdi olarak sağlanan çevrim sayısı. |
| `signals` | array | Girdi olarak sağlanan, tanımlayıcıları bulunan analitik sinyal modelleri. |
| `density` | integer or number | Bildirilen homojen malzemenin birim hacim başına girdi olarak sağlanan kütlesi. |
| `densityUnit` | string | Birim hacim başına kütle için bildirilen birimin tam adı. |
| `baseline` | integer or number | Bildirilen stereo modelde kameraların optik merkezleri arasında girdi olarak sağlanan uzaklık. |
| `backlog` | object | Öğelerin bir kısıttan önce beklediği aşama için sağlanan etiket ve bekleyen öğelerin tam sayı olarak verilen adedi. |
| `constraint` | object | Kuyruğun geçtiği kısıt için sağlanan etiket ve bildirilen zaman birimi başına kapasite. |
| `passed` | object | Öğelerin bir kısıttan sonra ulaştığı aşama için sağlanan etiket ve kısıttan geçen öğelerin tam sayı olarak verilen adedi. |
| `closed` | boolean | Girdi olarak sağlanan kanaldan şu anda hiçbir şey geçmediği için kanalın akış hızının bulunup bulunmadığı. |
| `tubes` | array | Tek bir standa yerleştirilmiş, her biri kendi hedefine göre sağlanan değere kadar doldurulmuş kaplar. |
| `concluded` | boolean | Girdi olarak sağlanan denemenin veya programın sona mı erdiği yoksa hâlâ devam mı ettiği. |
| `concludedLabel` | string | Herhangi bir öğe sona erdiğinde, istekte kullanılan terimlerle verilen sona ermiş durumunun adı. |
| `controls` | array | Tek bir unsuru ayakta tutan adlandırılmış koruyucu önlemler ve her birinin sağlam mı yoksa kesilmiş mi olduğu. |

## Seçenekler

| Ad | Tür | Anlam |
| --- | --- | --- |
| `accent` | color | Temanın belirlediği tek vurgu rengi. |
| `accents` | colors | Her taraf veya seri için temanın belirlediği bir vurgu rengi. |
| `alignment` | choice | Ortak metin hizalaması. |
| `avatarShape` | choice | Ortak avatar şekli. |
| `borderWeight` | choice | Ortak kart kenarlığı kalınlığı. |
| `cardFill` | choice | Ortak kart dolgusu. |
| `cardShape` | choice | Ortak kart köşe yarıçapı. |
| `colors` | choice | Ortak renk seçeneği. Tek vurgu rengi veya her öğe için ayrı bir renk. |
| `columns` | number | Ortak ızgara sütunu sayısı. |
| `finish` | choice | Ortak malzeme. |
| `iconPaint` | choice | Ortak simge dolgusu. |
| `iconShape` | choice | Ortak simge rozeti şekli. |
| `iconShell` | boolean | Simge rozetinin çevresindeki ortak beyaz zemin. |
| `iconSize` | choice | Ortak simge rozeti boyutu. |
| `lineStyle` | choice | Bağlantı çizgilerinin ortak kesik çizgi deseni. |
| `lineWeight` | choice | Ortak çizgi kalınlığı. |
| `markerKind` | choice | Ortak kilometre taşı işaretçisi. |
| `markerSize` | choice | Ortak kilometre taşı işaretçisi boyutu. |
| `palette` | colors | Ortak stil paleti. |
| `shadow` | choice | Ortak kart gölgesi. |
| `spacing` | choice | Ortak aralık. |
| `totals` | boolean | Hesaplanan toplamların gösterilip gösterilmediği. |
| `typography` | choice | Ortak yazı boyutu ölçeği. |
