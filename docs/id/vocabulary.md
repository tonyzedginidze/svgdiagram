# Nama kolom dan opsi

[Panduan utama](../id.md) · [Panduan kontribusi](./contributing.md) · [Referensi bahasa Inggris](../vocabulary.md)

Daftar ini memuat nama kolom konten dan opsi dalam templat diagram stabil. Model membaca nama-nama ini dalam setiap skema respons. Pengembang dan peninjau kode menemukannya di ratusan templat. Gunakan nama yang sama untuk konsep yang sama di semua templat.

Tabel berikut merupakan terjemahan [referensi bahasa Inggris](../vocabulary.md) yang digunakan `designVocabularyIssues`. Jalankan `npm run check -- <id>` untuk memanggil `node bin/svgdiagram.js check`. Pemeriksa akan menolak nama yang tidak terdaftar, nama terdaftar dengan tipe yang tidak didukung, serta perubahan pada opsi bersama selain label dan nilai bawaannya. Cara membuat templat dijelaskan dalam [panduan kontribusi](./contributing.md).

## Aturan penamaan

- Setiap nama memiliki satu arti. Cantumkan beberapa tipe hanya jika konsep yang sama dapat dinyatakan dalam bentuk yang berbeda. Misalnya, `value` berupa angka saat digambar sesuai skala dan berupa teks saat ditampilkan sebagaimana ditulis.
- Sebelum menambah nama, cari nama yang sudah mewakili konsep tersebut. Jika perlu nama baru, tambahkan beserta tipe dan artinya dalam perubahan yang sama dengan templat yang memerlukannya.
- Pilih kolom untuk judul atau label sesuai dengan fungsinya.
  - `title` adalah judul kartu, blok, atau keseluruhan diagram.
  - `name` adalah nama entitas yang berdiri sendiri, seperti orang, paket, opsi, himpunan, lajur, atau kelompok.
  - `label` adalah keterangan singkat pada elemen grafis selain kartu, seperti simpul, sisi, batang, irisan, peristiwa, statistik, atau sumbu.
- Gunakan `description` untuk teks penjelas di bawah kolom tersebut, berapa pun panjangnya. Batas kolom dan petunjuk penulisan menentukan panjang teks. Gunakan `points` untuk daftar frasa pendukung singkat di bawah suatu item.
- Pilih nama sesuai peran kolom dalam struktur. Misalnya, cabang dapat mewakili kelompok audiens dan tag dapat mewakili saluran. Gunakan `branches` dan `tag`, bukan `audiences` dan `channel`. Nama khusus untuk topik tertentu hanya sesuai jika topik templat sudah tetap, seperti blok suatu kerangka kerja atau ungkapan yang dianjurkan dan yang perlu dihindari.
- Nama kumpulan menggunakan bentuk jamak dari nama elemennya (`steps`, `nodes`, `stages`). Setiap peran dalam pasangan memiliki nama sendiri (`pros` dan `cons`, `dos` dan `donts`). Untuk judul peran atau kolom, gunakan `<role>Label`, misalnya `prosLabel` atau `statusLabel`.
- Gunakan `start` dan `end` untuk batas rentang. Untuk kedua ujung sisi, gunakan `from` dan `to` yang merujuk ke `id` masing-masing simpul.
- Gunakan `kind` untuk varian dari kumpulan pilihan tetap dan `tone` untuk warna yang menyampaikan makna. Gunakan `status` untuk teks status dan `tone` untuk warnanya.
- Salin opsi gaya bersama dari `DESIGN_STYLE_OPTIONS`, `LINE_STYLE_OPTIONS`, `TIMELINE_STYLE_OPTIONS`, `GRID_STYLE_OPTIONS` dan `PERSON_STYLE_OPTIONS` dengan operator spread tanpa mengubahnya. Templat boleh menyesuaikan label untuk menjelaskan fungsi opsi, misalnya `Sub-item markers`. Templat juga boleh mengganti nilai bawaan sesuai kebutuhan tata letak, misalnya dengan memakai garis putus-putus pada peta jalan yang berkelok. Tabel opsi juga memuat opsi di luar kelompok bersama tersebut.

## Kolom konten

| Nama | Tipe | Arti |
| --- | --- | --- |
| `ab` | string | Label irisan himpunan pertama dan kedua. |
| `aboveLabel` | string | Makna tanda di atas garis acuan yang diberikan, ditampilkan sebagai keterangan tanda tersebut, misalnya Merugi. |
| `absoluteColumn` | boolean | Pertahankan koordinat kolom yang diberikan saat menyalin rumus. |
| `absoluteRow` | boolean | Pertahankan koordinat baris yang diberikan saat menyalin rumus. |
| `acceptanceNumber` | integer | Jumlah maksimum cacat yang teramati yang diizinkan oleh aturan pengambilan sampel penerimaan yang diberikan. |
| `ac` | string | Label irisan himpunan pertama dan ketiga. |
| `accessSide` | string | Sisi tapak yang diberikan, dengan orientasi terhadap dinding, yang menjadi titik awal perluasan zona servis. |
| `accurateWithin` | number | Jarak maksimum yang diberikan antara rata-rata simpangan suatu kelompok dan titik pusat agar kelompok tersebut masih dianggap akurat, dalam satuan bersama. |
| `acquisitionCost` | number | Biaya akuisisi suatu kohor dengan dasar perhitungan yang sama seperti kontribusi berikutnya. |
| `active` | array | Ukuran yang diberikan untuk setiap item dalam suatu kelompok yang sedang dikerjakan, sesuai urutan dimulainya pengerjaan, dengan satu tanda per item. |
| `activeCount` | integer | Jumlah unit dalam suatu kelompok yang sedang digunakan, diberikan sebagai bilangan bulat dan paling banyak sebesar `capacity` kelompok tersebut. |
| `actualCost` | number | Pengeluaran kumulatif yang telah terjadi hingga tanggal pelaporan. |
| `actualCount` | integer | Kuantitas yang terealisasi dalam bilangan bulat dengan dasar pengukuran yang sama seperti rencananya. |
| `added` | integer | Jumlah pekerjaan yang ditambahkan ke suatu lingkup selama satu periode, diberikan dalam satuan bulat dan dibandingkan dengan pekerjaan yang diselesaikan dalam periode tersebut. |
| `adoptionPercent` | number | Persentase yang diberikan untuk pengguna atau akun sasaran yang menggunakan suatu kemampuan, dengan 1 mewakili 1%. Jika tidak diberikan, kemampuan tersebut belum tersedia. |
| `actualMass` | number | Massa terukur yang diberikan untuk suatu kiriman atau paket. |
| `ad` | string | Label irisan himpunan pertama dan keempat. |
| `accounts` | array | Akun buku besar beridentitas yang diberikan dan digunakan oleh satu set lengkap pembukuan yang jumlahnya terbatas. |
| `accountId` | string | Referensi persis ke akun buku besar yang diberikan sebagai tujuan pembukuan. |
| `action` | string | Tindakan seseorang pada suatu tahap perjalanan. |
| `actors` | array | Orang atau klien yang menggunakan sistem dalam diagram konteks. |
| `adapterVersion` | string | Referensi persis versi adaptor yang diberikan dalam kombinasi versi yang kompatibel secara bersamaan. |
| `adapterVersions` | array | Label lengkap yang diberikan pada sumbu versi adaptor. |
| `addressableCount` | integer | Jumlah rekaman dalam subset yang ditetapkan dapat dijangkau menurut klasifikasi yang dinyatakan, sesuai masukan. |
| `ageIndex` | integer | Usia perkembangan dalam suatu kohor asal, dengan indeks mulai dari 1. |
| `ageMonths` | integer | Jumlah bulan penuh yang diberikan sejak suatu item ada atau mulai tertunggak. |
| `ages` | array | Jumlah hari penuh pengerjaan yang diberikan untuk setiap item yang sedang dikerjakan, dengan satu tanda per item, sesuai urutan dalam permintaan. |
| `agents` | array | Pihak beridentitas yang diberikan dengan model preferensi sumber daya yang dinyatakan. |
| `ageRange` | object | Interval usia persis yang diberikan dan dipilih dalam sumbu usia bersama yang dinyatakan. |
| `after` | object or string or number | Sisi sesudah dalam perbandingan, atau nilai sesudah untuk satu baris, berupa angka jika digambar sesuai skala. |
| `afterLabel` | string | Nama sisi sesudah pada grafik sebelum/sesudah, ditampilkan dalam legenda. |
| `aisle` | integer | Nomor lorong penyimpanan mulai dari 1. |
| `aisleClearance` | integer | Jarak yang diberikan dari bagian depan laci tertutup ke bidang batas ruang bebas sepanjang arah gerak. |
| `aisles` | integer | Jumlah lorong penyimpanan yang sejajar. |
| `aisleSpacing` | number | Jarak dalam meter antara garis tengah dua lorong yang bersebelahan. |
| `alignedLabel` | string | Makna tanda yang selaras, ditampilkan sebagai keterangan tanda tersebut, misalnya Selaras dalam bahasa permintaan. |
| `aliveThrough` | integer | Tahun terakhir yang diberikan saat seseorang diketahui masih hidup jika tahun kematiannya tidak diberikan. |
| `allocations` | array | Bagian beridentitas yang diberikan dari satu paket sumber daya lengkap, yang dialokasikan kepada pihak atau inisiatif yang dikelompokkan. |
| `alternatePath` | array | Titik-titik lintasan yang persis dan berurutan pada rute alternatif di antara titik awal dan akhir yang sama dengan rute lainnya. |
| `alternatives` | array | Urutan-urutan referensi simbol yang persis dan saling eksklusif dalam suatu klausa tata bahasa yang diberikan. |
| `angleUnit` | string | Satuan yang diberikan untuk suatu besaran sudut. |
| `annualDemand` | number | Perkiraan jumlah unit persediaan yang dikonsumsi dalam satu tahun. |
| `answer` | string | Jawaban pada sisi yang menuju suatu simpul pohon keputusan. |
| `answerSeconds` | number | Target waktu tunggu maksimum dalam detik hingga suatu kontak dijawab. |
| `appliedLoads` | array | Beban yang diberikan beserta posisi atau tapaknya yang persis dalam model statis yang dinyatakan. |
| `area` | number | Luas lantai atau rangkaian ruang yang diberikan dalam satuan ruang bersama. |
| `arrival` | integer or number | Saat kedatangan suatu rekaman yang diberikan dalam koordinat waktu bersama. |
| `arrivalRate` | integer or number | Laju kedatangan pekerjaan yang diberikan per satuan waktu yang dinyatakan dalam model antrean. |
| `arrivals` | array | Waktu kedatangan yang diberikan untuk rekaman dalam satu jalur berdasarkan acuan jam yang sama pada hari yang sama. |
| `aspect` | string | Hal yang dibandingkan dalam satu baris sebelum/sesudah. |
| `artboard` | object | Batas yang diberikan untuk bidang karya grafis dua dimensi yang dinyatakan. |
| `assemblies` | array | Subrakitan beridentitas beserta salinan yang diberikan dan diperlukan dalam satu rakitan jadi. |
| `assemblyId` | string | Referensi persis ke rakitan atau subrakitan yang diberikan. |
| `assessments` | array | Penilaian kelayakan atau kesiapan yang unik untuk setiap pasangan peran–kandidat. |
| `asset` | object | Grafik sumber beridentitas yang diberikan beserta dimensi geometrisnya. |
| `assets` | array | Aset keuangan yang tersedia bagi suatu portofolio dalam horizon waktu yang sama. |
| `assignedSeats` | integer | Tempat kerja yang dialokasikan kepada suatu tim dalam satu deretan meja. |
| `asOf` | string | Waktu yang diberikan dalam format 24 jam, HH:MM, saat cuplikan status diambil. |
| `attributes` | array | Atribut yang menjadi dasar perbandingan opsi. |
| `atoms` | array | Atom beridentitas yang diberikan dalam model Lewis berhingga yang dinyatakan. |
| `atRiskLabel` | string | Keterangan legenda untuk bagian yang ditentukan berisiko karena bertumpu pada bagian yang rapuh, misalnya Ikut jatuh. |
| `atRiskTimes` | array | Titik waktu yang diberikan mulai dari 0 dan selalu meningkat, tempat tanda skala dibubuhkan pada sumbu waktu grafik kesintasan dan jumlah subjek berisiko hasil perhitungan disajikan dalam tabel. |
| `audience` | string | Pihak yang dilayani oleh suatu rencana atau layanan yang dipetakan. |
| `averageAssets` | number | Rata-rata total aset selama periode pelaporan. |
| `averageEquity` | number | Rata-rata ekuitas selama periode pelaporan dengan dasar kepemilikan yang sama seperti laba bersih. |
| `axis` | object | Satu-satunya sumbu bernama pada suatu spektrum, beserta label serta ujung rendah dan tingginya. |
| `averageLabel` | string | Judul baris atau tanda rata-rata hasil perhitungan. |
| `backLabel` | string | Nama baris belakang dalam tata letak dua baris yang memuat item yang sengaja ditunda, misalnya Ditunda dulu. |
| `backstage` | string | Aktivitas layanan pada suatu tahap perjalanan yang tidak terlihat oleh pelanggan. |
| `ballots` | array | Rekaman surat suara berperingkat yang berbeda beserta jumlah masing-masing yang diberikan. |
| `bands` | array | Rentang kuantitas yang harganya ditentukan berdasarkan pemakaian. |
| `bandwidth` | number or integer | Setengah lebar daerah dukung pemulusan yang diberikan dalam satuan sumbu pengamatan menurut model kepadatan yang dinyatakan. |
| `bankTransactions` | array | Entri rekening koran yang diberikan beserta kelompok rekonsiliasi yang diketahui secara eksplisit, jika ada. |
| `bars` | array | Batang pada grafik batang atau kolom. |
| `base` | number | Hasil skenario dasar yang diberikan sebagai acuan pengukuran perubahan dalam analisis sensitivitas. |
| `baseCharge` | integer | Biaya tetap dalam satuan uang yang terutang sebelum penerapan rentang pemakaian bertingkat apa pun. |
| `baseLabel` | string | Judul yang menamai skenario dasar dalam analisis sensitivitas, misalnya Skenario dasar. |
| `baselineCount` | integer | Jumlah pengukuran awal yang digunakan untuk memperkirakan batas acuan proses. |
| `basket` | string | Identitas persis keranjang untuk suatu pembelian yang tercatat. |
| `baskets` | array | Keranjang atau struk bernama yang memuat produk yang dibeli bersamaan. |
| `bay` | integer | Posisi pengambilan barang yang dihitung mulai dari 1 dari lorong melintang di depan. |
| `bays` | integer | Jumlah posisi kerja atau penyimpanan yang berulang di sepanjang deretan atau lorong. |
| `baySpacing` | number | Jarak dalam meter antara dua posisi pengambilan barang yang berurutan. |
| `benefit` | integer | Manfaat dalam satuan bulat yang dapat dijumlahkan dan berasal dari proyek terpilih. |
| `benefitUnit` | string | Satuan bersama untuk manfaat proyek yang dapat dijumlahkan. |
| `better` | string | Arah yang diberikan untuk menunjukkan nilai metrik yang lebih baik, yaitu lebih tinggi atau lebih rendah. |
| `ball` | object | Acuan bola ke arah gawang yang diberikan dalam cuplikan posisi di lapangan yang dinyatakan. |
| `basis` | string | Apakah nilai grafik berupa jumlah atau persentase dari satu keseluruhan. |
| `bearing` | integer | Sudut asal angin yang diberikan dalam derajat searah jarum jam pada bidang utara/timur yang dinyatakan. Kondisi tanpa angin disertai nilai null secara eksplisit. |
| `bids` | array | Pesanan beridentitas yang mencantumkan harga dan kuantitas dalam buku alokasi. |
| `billedQuantity` | integer | Jumlah unit utuh yang ditagihkan pada baris faktur yang telah dicocokkan, sesuai masukan. |
| `billedUnitPrice` | number | Harga per unit yang diberikan dan ditagihkan pada baris faktur yang telah dicocokkan. |
| `bleed` | number | Lebar tambahan karya grafis yang diberikan di setiap sisi di luar batas potong akhir. |
| `bonds` | array | Ikatan beridentitas yang diberikan antara atom-atom yang ditentukan secara persis dalam model berhingga yang dinyatakan. |
| `boats` | array | Item yang digambarkan sebagai perahu tertambat yang mengapung pada ketinggian acuan yang diberikan, masing-masing dibandingkan dengan acuan tersebut berdasarkan nilai yang diberikan untuknya. |
| `both` | integer | Populasi yang termasuk dalam tepat kedua himpunan yang dinyatakan dalam cuplikan dua himpunan. |
| `backgroundTint` | integer or number | Komponen latar belakang yang diberikan untuk satu zat pewarna cetak yang dinyatakan. |
| `bc` | string | Label irisan himpunan kedua dan ketiga. |
| `before` | object or string or number | Sisi sebelum dalam perbandingan, atau nilai sebelum untuk satu baris, berupa angka jika digambar sesuai skala. |
| `beforeLabel` | string | Nama sisi sebelum pada grafik sebelum/sesudah, ditampilkan dalam legenda. |
| `belowLabel` | string | Makna tanda tepat pada atau di bawah garis acuan yang diberikan, ditampilkan sebagai keterangan tanda tersebut, misalnya Menguntungkan pada harga ini. |
| `bestFor` | string | Kondisi saat suatu opsi menjadi pilihan yang tepat. |
| `billingMode` | string | Cara penagihan berdasarkan rentang pemakaian. |
| `birthAssignment` | string | Penetapan jenis kelamin saat lahir yang diberikan secara eksplisit, termasuk pernyataan yang diberikan bahwa tidak ada penetapan. |
| `birthYear` | integer | Tahun kelahiran seseorang yang diberikan menurut kalender Gregorian. |
| `bins` | array | Interval numerik yang diberikan beserta jumlah pengamatan masing-masing. |
| `binWidth` | integer | Lebar setiap interval dalam distribusi yang dikelompokkan ke dalam interval berlebar sama. |
| `booked` | number | Nilai pesanan yang telah disepakati berdasarkan mata uang dan periode pelaporan. |
| `bottomHeight` | integer | Ketinggian tepi bawah layar vertikal yang diberikan. |
| `breakdown` | array | Subbagian yang diberikan sebagai rincian satu bagian dari suatu keseluruhan, dengan jumlah yang tepat sama dengan nilai bagian tersebut. |
| `breakdownOf` | string | Label persis bagian dari suatu keseluruhan yang diuraikan dalam rincian tersebut. |
| `breakers` | array | Sirkuit pada panel pemutus arus sesuai urutan nomor, masing-masing disertai beban yang diberikan relatif terhadap kapasitasnya sendiri dan status apakah pemutus arusnya terpicu. |
| `bits` | string | Kombinasi bit masukan yang persis sesuai urutan variabel Boolean yang dinyatakan. |
| `block` | string | Blok tetap pada kanvas yang diisi oleh suatu entri. |
| `blockers` | array | Kendala yang bersama-sama membentuk satu penghalang, masing-masing digambarkan sebagai satu lapis susunan dinding dari bawah ke atas. |
| `blockersLabel` | string | Nama penghalang yang dibentuk oleh berbagai kendala, ditampilkan sebagai judul di atasnya. |
| `blocks` | array | Blok berlabel pada kanvas yang masing-masing memuat sejumlah poin, atau elemen tetap suatu kerangka kerja bernama. |
| `boardSize` | integer | Jumlah titik potong yang diberikan pada setiap sumbu papan berhingga yang lengkap. |
| `borderWidth` | integer or number | Ketebalan garis tepi grafik sumber yang diberikan dalam satuan koordinat yang dinyatakan untuk grafik tersebut. |
| `bottomLeft` | string | Label kuadran kiri bawah. |
| `bottomRight` | string | Label kuadran kanan bawah. |
| `bottom` | integer or number | Jarak masuk yang diberikan dari batas bawah sumber dalam satuan koordinat yang dinyatakan. |
| `boundary` | object | Kelompok terluar yang memuat semua kelompok lainnya. |
| `boxes` | array | Tapak kotak buram yang diberikan beserta posisinya, hierarki konteks induk yang persis, dan tingkat tumpukan pada sumber. |
| `branches` | array | Cabang dari suatu topik utama. |
| `branchLabel` | string | Judul di atas nama-nama cabang. |
| `budget` | integer or number | Batas pengeluaran yang diberikan untuk suatu paket, penawaran yang memenuhi syarat, atau buku besar komitmen, dalam satuan nilai yang dinyatakan. |
| `buffers` | array | Cadangan pengaman yang diberikan, masing-masing dengan margin kapasitas tersisa dan eksposur yang membebaninya dalam satuan yang sama. |
| `buffer` | integer | Jumlah cadangan kontingensi dalam bilangan bulat yang dinyatakan untuk suatu rencana atau peluncuran. |
| `bufferUsed` | integer | Jumlah unit utuh cadangan kontingensi yang telah digunakan hingga suatu titik pemeriksaan. |
| `buckets` | array | Tingkatan berkapasitas terbatas yang diisi dari satu jumlah yang diberikan sesuai urutan prioritas yang ketat, masing-masing hingga kapasitasnya sebelum sisanya diteruskan ke tingkatan berikutnya. |
| `cabinetDepth` | integer | Panjang yang diberikan dari bagian belakang kabinet hingga bagian depan yang tertutup, diukur sepanjang sumbu gerak laci. |
| `calendars` | array | Jadwal yang memiliki identitas beserta hari-hari dalam seminggu yang biasanya diperhitungkan secara tepat. |
| `callouts` | array | Label yang menunjuk ke bagian-bagian suatu objek. |
| `candidateLabel` | string | Judul di atas kolom kandidat. |
| `candidates` | array | Pilihan dalam pengambilan keputusan berdasarkan skor atau peringkat. |
| `candidateStarts` | array | Dua posisi awal berlabel yang diberikan untuk tugas yang dapat digeser dalam suatu perbandingan. |
| `capitalCall` | number | Modal investor yang disetorkan ke dana investasi selama periode yang dinyatakan. |
| `cards` | array | Kartu dalam tata letak kartu. |
| `capacity` | integer or number | Jumlah sumber daya tersedia yang diberikan secara eksplisit dengan dasar pengukuran yang sama untuk semua komitmen. |
| `capacityLabel` | string | Judul yang menyebutkan jumlah sumber daya tersedia yang dinyatakan secara eksplisit. |
| `cars` | array | Kabin atau kelompok lift bernama yang diberikan beserta daftar persis lantai yang dilayani masing-masing. |
| `cartonLength` | number | Panjang alas karton yang diberikan, diukur searah panjang palet. |
| `cartonWidth` | number | Lebar alas karton yang diberikan, diukur melintang terhadap palet. |
| `cashFlows` | array | Penerimaan atau pembayaran uang bertanggal yang dikaitkan dengan proyek investasi modal. |
| `cashReceived` | number | Kas yang benar-benar diterima selama periode tersebut untuk kontrak yang dinyatakan atau keseluruhan buku besar penyelesaian transaksi. |
| `caught` | integer | Bilangan bulat yang diberikan untuk jumlah unit terhitung yang berhasil ditahan oleh jaring pengaman, mekanisme pengendalian, atau kebijakan, disandingkan dengan jumlah yang lolos melalui celahnya. |
| `ceiling` | number | Nilai batas respons yang dimodelkan untuk saluran yang mengalami kejenuhan. |
| `censored` | integer | Subjek yang pengamatannya berakhir pada usia yang ditentukan tanpa ada kejadian yang teramati. |
| `centerSeats` | integer | Jumlah kursi di blok tengah suatu baris. |
| `challenges` | array | Keberatan yang diberikan, masing-masing dikaitkan dengan alasan pendukung yang spesifik beserta tanggapannya. |
| `changeLabel` | string | Judul di atas perubahan yang dihitung terhadap periode sebelumnya, misalnya dibanding Juli. |
| `channels` | array | Saluran media bernama beserta pengeluaran dan parameter respons yang dimodelkan. |
| `cheap` | number | Proporsi responden survei yang menganggap harga tertentu murah, termasuk yang menganggapnya terlalu murah. |
| `checkpoints` | array | Titik pemeriksaan yang tercatat, seperti salinan pemulihan, pengamatan status bertanggal, atau rentang waktu prakiraan bertanggal. |
| `choice` | string | Alternatif keputusan yang terkait dengan suatu hasil. |
| `choices` | array | Alternatif kategoris yang diberikan untuk dimensi bernama yang dirujuk secara tepat. |
| `claim` | string | Proposisi utama yang diberikan untuk dikaji dalam diagram argumentasi. |
| `claims` | array | Kasus kerugian independen yang diberikan dan dievaluasi berdasarkan aturan per kejadian yang sama. |
| `classes` | array | Kelas tiket bernama beserta nilai nominalnya. |
| `clientVersion` | string | Referensi persis versi klien yang diberikan dalam kombinasi kompatibilitas simultan. |
| `clientVersions` | array | Label lengkap yang diberikan pada sumbu versi klien. |
| `cliffMonths` | integer | Jumlah bulan masa kerja sebelum perolehan hak pertama. |
| `closePrice` | number | Harga penutupan yang diberikan untuk satu sesi perdagangan yang diamati. |
| `closures` | array | Tanggal pengecualian yang diberikan untuk menangguhkan pekerjaan yang biasanya terjadwal. |
| `cohort` | string | Kohor spesifik untuk suatu pengamatan. |
| `color` | string | Warna fisik material atau bahan yang ditampilkan dalam gambar potongan, dinyatakan sebagai literal heksadesimal enam digit. |
| `combinations` | array | Kombinasi bernama yang masing-masing terdiri atas tepat satu pilihan yang diberikan untuk setiap dimensi kategoris. |
| `completed` | integer | Jumlah pekerjaan yang diberikan dalam bilangan bulat, diselesaikan selama satu periode dan dikurangkan dari pekerjaan yang masih terbuka. |
| `commissionPercent` | number | Komisi penjualan marjinal sebagai persentase dari nilai pesanan yang diakui dalam suatu tingkatan. |
| `commitments` | array | Kebutuhan sumber daya terencana yang diberikan, yang dapat menyisakan kapasitas atau melampauinya. |
| `compartments` | array | Sekat-sekat berukuran tetap dan sama besar dalam satu wadah, sesuai urutan yang diberikan, masing-masing berisi jumlah yang diberikan dan digambarkan sebagai unit yang dapat dihitung. |
| `capInsets` | object | Jarak dari tepi yang diberikan dalam koordinat sumber untuk menentukan area sudut tetap dan satu pita tengah yang dapat diregangkan pada setiap sumbu. |
| `categories` | array | Label berurutan di sepanjang sumbu kategori grafik atau cabang penyebab yang dikelompokkan. |
| `category` | string | Label kategori kecil di bagian atas kartu atau referensi persis ke kategori suatu penyebab yang dihitung. |
| `cells` | array | Sel dalam kisi, masing-masing diposisikan berdasarkan `row` dan `column`. |
| `children` | array | Keanggotaan elemen anak yang diberikan dalam urutan aslinya. |
| `chromosomes` | array | Rekaman kromosom homolog bersentromer yang diberikan, masing-masing dengan identitasnya, dalam satu set kromosom lengkap untuk ilustrasi. |
| `clauses` | array | Klausa tata bahasa token yang diberikan secara berurutan, masing-masing mempertahankan urutan alternatif dan batas jumlah kemunculannya. |
| `classLabels` | object | Terjemahan lengkap opsional untuk kelas-kelas tetap dalam grafik klasifikasi. |
| `cliffLabel` | string | Judul yang menamai batas tempat keadaan teratur dapat tiba-tiba runtuh menjadi keadaan tidak teratur, misalnya Ambang kelengahan. |
| `causes` | array | Penyebab dalam analisis sebab-akibat, yang dikelompokkan menurut kategori atau menyebutkan jalur spesifik menuju kejadian hilangnya kendali. |
| `center` | string | Label yang ditampilkan di tengah cincin, area tumpang tindih, atau panel usulan perubahan. |
| `cd` | string | Label irisan himpunan ketiga dan keempat. |
| `centerLabel` | string | Judul yang menyebutkan apa yang diwakili `center`, misalnya tujuan bersama. |
| `championLabel` | string | Judul yang menyebutkan gelar pemenang keseluruhan dalam bagan sistem gugur, misalnya Juara. |
| `change` | string | Perubahan metrik yang diberikan, ditampilkan sesuai tulisan aslinya. |
| `changeovers` | array | Durasi penyiapan yang diberikan untuk peralihan dari satu keadaan operasi spesifik ke keadaan lainnya sesuai arah peralihan. |
| `changes` | array | Baris sebelum/sesudah. |
| `attacks` | array | Urutan awal bunyi musikal yang diberikan beserta durasinya dalam satuan ketukan yang dinyatakan. |
| `barres` | array | Rentang senar spesifik pada alat musik yang ditekan dengan satu jari pada satu fret, sesuai masukan. |
| `baseId` | string | Sisi sumber spesifik yang menjadi acuan orientasi pelipatan polihedron yang dinyatakan. |
| `characteristics` | array | Karakteristik teknis yang diberikan, yang hubungan dan korelasi antarpasangannya ditampilkan. |
| `characteristicId` | string | Referensi persis ke karakteristik teknis yang diberikan. |
| `characteristicIds` | array | Referensi persis ke karakteristik teknis yang diberikan dalam pasangan korelasi tanpa urutan. |
| `check` | object | Keputusan yang menjadi titik pengulangan dalam alur percobaan ulang. |
| `checked` | boolean | Apakah tugas sudah selesai. |
| `chasm` | string | Catatan tentang kesenjangan antara pengadopsi awal dan mayoritas awal pada kurva adopsi. |
| `chip` | string | Teks singkat pada lencana suatu langkah. |
| `chipKind` | string | Jenis isi lencana suatu langkah. |
| `code` | string | Kode singkat suatu tanda berupa satu huruf atau digit yang mengidentifikasi entri dalam `codes`. |
| `codes` | array | Legenda kisi berkode yang memuat setiap kode beserta artinya. |
| `cohorts` | array | Kelompok yang anggotanya mulai pada waktu yang sama, masing-masing beserta jumlah anggota awal dan anggota yang bertahan pada setiap periode berikutnya. |
| `colorants` | array | Seluruh komponen tinta cetak yang diberikan beserta identitasnya berdasarkan model separasi yang dinyatakan. |
| `column` | integer or string | Kolom sel berupa indeks berbasis nol atau identitas persis kolom yang diberikan, sesuai ketentuan kontrak. |
| `committed` | number | Nilai tambahan peluang penjualan yang sudah mendapat komitmen, di luar transaksi yang sudah dibukukan. |
| `comparisonLabel` | string | Nama tampilan persis kelompok atau seri pembanding yang diberikan. |
| `comparisonValue` | number | Nilai pembanding yang diberikan untuk waktu yang sama dengan dasar pengamatan yang sama. |
| `componentUses` | array | Jumlah komponen per unit yang diberikan untuk subrakitan yang teridentifikasi. |
| `containers` | array | Peti kemas yang memiliki identitas beserta tingkat, tumpukan, dan tujuan pembongkarannya. |
| `contracts` | array | Perjanjian komersial bernama beserta tanggal pemberitahuan dan perpanjangan. |
| `contribution` | number | Kontribusi produk yang diberikan setelah dikurangi biaya variabel, dalam satuan mata uang yang sama dengan pendapatan. |
| `controlCount` | integer | Jumlah seluruh subjek yang diamati dalam kelompok kontrol suatu eksperimen. |
| `controlSuccesses` | integer | Konversi yang diamati dalam kelompok kontrol. |
| `coreRadius` | number | Jari-jari permukaan luar inti yang diberikan, di bawah seluruh bahan yang dililitkan. |
| `correlation` | number | Koefisien korelasi imbal hasil antara kedua aset yang dinyatakan. |
| `cost` | integer or number | Investasi yang diperlukan untuk proyek yang tidak dapat dibagi atau jumlah total yang dapat dibandingkan dari penawaran yang diberikan. |
| `costCells` | array | Data pengamatan biaya lengkap yang diberikan untuk seluruh pasangan skenario–opsi yang diidentifikasi secara eksplisit. |
| `courses` | array | Kemunculan baris rajutan benang dalam area yang dipotong, masing-masing dengan identitas yang diberikan, sesuai urutan yang dinyatakan. |
| `columnAxis` | string | Label sumbu kolom. |
| `columns` | array | Kolom tabel atau kisi. |
| `components` | array | Bagian dari satu rakitan atau bagian yang tercantum dalam suatu lapisan. |
| `coefficients` | array | Koefisien linear berurutan yang diberikan dan berkorespondensi secara tepat dengan variabel X dan Y yang disebutkan. |
| `conclusion` | object | Temuan yang ditarik dari sebagian simpul yang diberikan, beserta label dan simpul anggotanya sesuai urutan dalam siklus. |
| `constraints` | array | Pertidaksamaan linear bernama yang diberikan untuk menentukan daerah layak kontinu. |
| `contours` | array | Batas tertutup sasaran yang diberikan beserta identitasnya berdasarkan model spasial yang dinyatakan secara eksplisit. |
| `cons` | array | Poin yang menentang. |
| `consLabel` | string | Judul di atas poin yang menentang. |
| `consumers` | array | Simpul yang membaca data dari simpul pusat. |
| `contenderLabel` | string | Judul yang menyebutkan pihak yang bersaing untuk memperebutkan sejumlah tempat yang tetap, misalnya Kandidat atau SKU. |
| `contenders` | array | Nama persis yang diberikan untuk peserta yang memperebutkan tempat dengan `capacity` tetap, dengan peserta yang mendapat tempat dalam permintaan dicantumkan lebih dahulu. |
| `continuation` | array | Langkah setelah pemeriksaan percobaan ulang berhasil. |
| `condition` | string | Fenotipe yang diberikan, dengan status hasil pengamatan tiap orang ditunjukkan menggunakan kode. |
| `consultandId` | string | Referensi persis ke orang yang diberikan sebagai pihak yang mencari konseling. |
| `count` | integer | Jumlah pengamatan atau anggota yang diberikan dalam suatu interval, kohor, kombinasi kategori, atau lintasan lengkap, jumlah unit dalam komposisi lengkap seratus unit, jumlah token yang diberikan secara eksplisit di suatu tempat pada jaring Petri, jumlah pasangan elektron yang digunakan bersama dalam ikatan Lewis yang dinyatakan, atau jumlah simbol berurutan yang dikonsumsi atau dihasilkan oleh operasi yang dinyatakan. |
| `countLabel` | string | Judul di atas jumlah yang diberikan, misalnya anggota awal di samping baris kohor. |
| `counts` | array | Jumlah pengamatan yang diberikan dalam interval distribusi berurutan dengan lebar yang sama. |
| `cutoff` | integer | Batas akhir waktu berlalu yang masih disertakan untuk suatu keberangkatan yang dinyatakan. |
| `days` | number | Jumlah hari yang telah berlalu dalam keadaan saat ini. |
| `deadline` | integer | Batas waktu maksimum yang diberikan sejak awal untuk menyelesaikan semua tugas wajib berdasarkan model yang dinyatakan. |
| `deals` | array | Transaksi penjualan yang telah disepakati dan diperhitungkan dalam periode komisi yang sama, diurutkan secara kronologis. |
| `defectPercentages` | array | Persentase cacat populasi yang diberikan pada skala 0–100 untuk aturan pengambilan sampel yang tetap. |
| `deliverySite` | object | Koordinat dan label yang diberikan untuk tujuan akhir pengiriman. |
| `demand` | integer | Prakiraan jumlah unit permintaan sementara dalam suatu periode kapasitas. |
| `peakDemand` | number | Prakiraan beban puncak yang diberikan untuk ditanggung oleh suatu sumber daya, dalam satuan yang sama dengan `capacity` sumber daya tersebut. |
| `demandLabel` | string | Judul yang menyebutkan apa yang diukur oleh nilai permintaan puncak yang diberikan, misalnya Prakiraan permintaan puncak. |
| `devices` | array | Peralatan terpasang beserta posisi pada rak dan beban listriknya. |
| `dimensionUnit` | string | Satuan panjang yang sama yang diberikan untuk dimensi luar kemasan. |
| `directDistance` | number | Jarak yang diberikan dari satu titik asal ke lokasi penerimaan melalui rute langsungnya. |
| `dispatches` | array | Keberangkatan bernama yang diberikan beserta batas waktunya berdasarkan acuan waktu yang sama. |
| `displayDistance` | integer | Posisi horizontal layar yang diberikan pada sumbu penampang bersama. |
| `displayPlane` | object | Lokasi dan batas vertikal layar yang diberikan dalam penampang garis pandang. |
| `distance` | integer | Ofset mundur dalam byte yang diberikan dari posisi keluaran saat ini dalam model pendekodean literal/salin yang dinyatakan. |
| `densityModel` | string | Model pemulusan matematis yang diberikan secara eksplisit, berbeda dari nilai hasil pengamatan dan distribusi populasi hasil inferensi. |
| `correlations` | array | Korelasi kualitatif yang diberikan antara pasangan karakteristik teknis yang ditentukan secara persis. |
| `coverage` | string | Pernyataan eksplisit tentang kelengkapan pengamatan yang diberikan dan, jika relevan, kondisi awal. |
| `crossings` | array | Operasi persilangan lokal yang menentukan untaian mana yang melintas di atas atau di bawah, sesuai urutan sumber. |
| `crossoverLabel` | string | Keterangan untuk periode pertama saat pertumbuhan hasil perhitungan mencapai jumlah setoran yang telah dibayarkan, misalnya Pertumbuhan melampaui setoran. |
| `criteria` | array | Kriteria yang digunakan untuk menilai kandidat atau opsi. |
| `critical` | number | Tingkat yang diberikan saat wadah akumulasi menjadi tidak stabil, dalam skala yang sama dengan isinya. |
| `currentLabel` | string | Nama untuk nilai terkini atau hasil penilaian yang diberikan, misalnya penanda posisi saat ini dalam legenda tingkat kematangan. |
| `currentLevel` | string | Nama persis tingkat yang diberikan sebagai hasil penilaian terkini suatu item. |
| `currentStage` | string | Judul persis tahap yang diberikan sebagai tahap yang telah dicapai dalam suatu perjalanan. |
| `currentMarker` | object | Tingkat saat ini secara persis beserta keterangan yang menandainya. |
| `cta` | string | Teks ajakan bertindak pada suatu tingkat harga. |
| `cycles` | array | Siklus perbaikan berturut-turut sesuai urutan waktu, masing-masing beserta periode, tingkat yang dicapai, dan standar yang mempertahankan tingkat tersebut. |
| `customerNeeds` | array | Kebutuhan pelanggan yang diberikan beserta bobot kepentingan relatifnya yang dinyatakan secara eksplisit. |
| `cut` | object | Poligon potongan tembus yang diberikan dalam sistem koordinat lembaran setelah lipatan terakhir. |
| `dataType` | string | Tipe suatu kolom data sesuai penulisannya (uuid, text, timestamp). |
| `date` | string | Waktu terjadinya sesuatu sesuai penulisannya. |
| `dateLabel` | string | Judul di atas kolom tanggal. |
| `delta` | number | Perubahan suatu nilai statistik. |
| `deltaUnit` | string | Satuan perubahan suatu nilai statistik. |
| `department` | string | Departemen tempat seorang anggota bernaung. |
| `deathYear` | integer | Tahun kematian seseorang dalam kalender Masehi yang diberikan. |
| `delay` | string | Lama keterlambatan yang diberikan untuk item yang terlambat, sesuai penulisannya, misalnya 2 mgg. |
| `deceased` | boolean | Status meninggal yang diberikan secara eksplisit. |
| `departure` | number | Waktu keberangkatan yang diberikan untuk catatan yang dipadankan dalam koordinat waktu bersama. |
| `departments` | array | Departemen di bawah seorang pemimpin. |
| `denominators` | array | Jumlah total yang diberikan dan dipadankan satu per satu dengan pembilang atau kategori berindeks. |
| `denominator` | integer | Jumlah total unit yang diberikan sebagai dasar perhitungan proporsi yang tepat. Nilai null yang dinyatakan secara eksplisit berarti totalnya tidak diketahui. |
| `description` | string | Teks sekunder di bawah judul, nama, atau label. |
| `depth` | integer or number | Bentang horizontal yang diberikan sepanjang sumbu kedua pada denah ruang atau tapak perabot. |
| `destination` | object | Posisi tujuan perpindahan suatu entri yang diberikan melalui `x` dan `y` pada sumbu yang sama dengan posisi saat ini. |
| `detailLabel` | string | Judul di atas bagian dari topik bersama yang disesuaikan oleh setiap cabang. |
| `detractorsLabel` | string | Nama terjemahan untuk kelompok pengkritik dalam Net Promoter Score, yaitu mereka yang memberikan skor 0 hingga 6. |
| `dimensions` | array | Faktor kategoris bernama beserta alternatif yang diberikan untuk masing-masing faktor. |
| `direction` | string | Arah perubahan atau pergerakan, yakni apakah nilai statistik naik, turun, atau tetap, atau apakah suatu arus keluar dari aliran ke atas atau ke bawah. |
| `downLabel` | string | Nama kelas arus yang diberikan untuk arus yang keluar dari aliran ke bawah. |
| `distanceFromStart` | number | Jarak yang diberikan dari perhentian pertama ke suatu perhentian sepanjang jalurnya, dalam `distanceUnit`. Nilainya 0 untuk perhentian pertama. |
| `distanceUnit` | string | Satuan yang diberikan untuk semua jarak rute. |
| `distribution` | number | Jumlah uang tunai yang dikembalikan kepada investor dana selama periode tersebut. |
| `doLabel` | string | Judul di atas hal-hal yang perlu dilakukan. |
| `dontLabel` | string | Judul di atas hal-hal yang perlu dihindari. |
| `dropLabel` | string | Judul untuk proporsi yang hilang pada setiap tahap dibandingkan dengan tahap sebelumnya, berdasarkan hasil perhitungan yang dibulatkan, misalnya Kehilangan dibandingkan dengan tahap sebelumnya, dibulatkan. |
| `donts` | array | Hal-hal yang perlu dihindari. |
| `dos` | array | Hal-hal yang perlu dilakukan. |
| `doors` | array | Slot bernomor dalam hitung mundur sesuai urutan, masing-masing dibuka setelah tugasnya selesai. |
| `dropped` | array | Ukuran yang diberikan untuk item dalam suatu kelompok yang gugur atau terlewat, dengan satu tanda per item. |
| `drawerDepth` | integer | Panjang laci yang diberikan sepanjang sumbu translasinya. |
| `drawerHeight` | integer | Tinggi vertikal laci yang diberikan. |
| `drawers` | array | Laci lemari dari atas ke bawah, satu per kategori, masing-masing dengan jumlah yang diberikan dalam bilangan bulat. |
| `drawerTravel` | integer | Jarak translasi laci yang diminta, diukur dari posisi saat laci masuk sepenuhnya. |
| `drawerWidth` | integer | Lebar laci yang diberikan, diukur tegak lurus terhadap sumbu geraknya. |
| `drivingForces` | array | Faktor kualitatif yang diberikan secara eksplisit dan mendukung perubahan yang diusulkan. |
| `drivers` | array | Gaya yang memutar roda gila. |
| `driverId` | string | Identitas persis yang diberikan untuk komponen penggerak dalam transmisi mekanis yang dinyatakan. |
| `driverLength` | integer | Panjang pin penggerak atas yang diberikan dalam satuan ruang yang dinyatakan. |
| `duration` | integer or number | Waktu yang diberikan untuk berlangsungnya suatu aktivitas dalam satu satuan bersama. |
| `durations` | array | Durasi yang diberikan sesuai urutan aktivitas yang diukur. |
| `demandRate` | integer or number | Laju konsumsi persediaan yang dimodelkan, diberikan per satuan waktu yang dinyatakan. |
| `deposit` | number | Jumlah tetap yang diberikan untuk ditambahkan pada awal setiap periode ke saldo yang tumbuh secara majemuk. |
| `depositLabel` | string | Judul untuk uang yang disetorkan ke saldo yang tumbuh secara majemuk, misalnya Setoran Anda. |
| `depletionLabel` | string | Judul untuk waktu habisnya kapasitas berdasarkan perhitungan dengan laju pemakaian saat ini, misalnya Jam tersedia habis. |
| `durationLabel` | string | Judul yang menjelaskan arti durasi yang digambarkan, misalnya Rata-rata jumlah hari dalam tahap. |
| `durationUnit` | string | Satuan bersama yang persis digunakan untuk menyatakan durasi yang diberikan. |
| `earliest` | integer | Waktu penyelesaian paling awal yang diberikan dalam estimasi tiga titik, dihitung sejak awal. |
| `earliestDate` | string | Tanggal penyerahan paling awal yang diberikan dalam rentang prakiraan yang dicatat secara eksplisit. |
| `elapsed` | integer | Waktu yang diberikan sebagai waktu yang telah berlalu sejak awal rangkaian durasi berturut-turut, dalam satuan bersama durasi tersebut. |
| `earnedValue` | number | Nilai anggaran kumulatif untuk pekerjaan yang telah dilaksanakan hingga tanggal pelaporan. |
| `edgeLabel` | string | Arti hubungan yang digambarkan antarsimpul, ditampilkan sebagai legenda, misalnya Terintegrasi atau Akun bersama. |
| `edges` | array | Hubungan antarsimpul. |
| `effect` | object | Masalah atau hasil yang dijelaskan oleh analisis sebab-akibat. |
| `effectiveDate` | string | Tanggal yang diberikan sebagai tanggal mulai berlakunya peristiwa atau perubahan yang tercatat. |
| `effectLabel` | string | Nama singkat hasil yang diamati dalam diagram sebab-akibat yang menyertakan jumlah kejadian. |
| `elements` | array | Anggota suatu himpunan atau irisan. |
| `end` | integer or number or string | Akhir suatu rentang, berupa tanggal sesuai penulisannya, batas numerik, atau indeks slot berupa bilangan bulat. |
| `exposure` | number | Tekanan atau permintaan yang diberikan terhadap margin cadangan pengaman atau batas risiko, dalam satuan yang sama. |
| `exposureLabel` | string | Judul yang menjelaskan apa yang diukur oleh eksposur, misalnya Penurunan EBITDA dalam skenario buruk. |
| `risks` | array | Risiko yang diberikan, masing-masing beserta batas selera, toleransi, dan kapasitas risiko serta eksposur saat ini dalam satu ukuran bersama. |
| `appetite` | number | Batas atas yang diberikan untuk risiko yang secara aktif diterima organisasi, dalam ukuran yang digunakan untuk eksposur. |
| `tolerance` | number | Batas atas yang diberikan untuk variasi yang dapat diterima di atas tingkat selera risiko, dalam ukuran yang digunakan untuk eksposur. |
| `endLabel` | string | Nama tempat berakhirnya rute, pasangan dari `startLabel`. |
| `endMinute` | integer | Menit sejak tengah malam waktu setempat saat rentang waktu kerja berulang berakhir. |
| `endPercent` | number | Nilai akhir batas yang diberikan dalam poin persentase, dengan 1 mewakili 1%. |
| `energyReference` | string | Acuan bersama yang diberikan untuk koordinat energi. |
| `entries` | array | Entri dalam daftar, lini masa, peringkat, atau skala ordinal bernama. |
| `entrances` | array | Gerbang paralel yang diberikan sebagai jalur masuk orang, masing-masing beserta antrean saat ini, jumlah orang yang masuk selama rentang waktu penghitungan, dan status penutupannya. |
| `entities` | array | Entitas dalam model data, masing-masing digambarkan sebagai kotak berisi daftar kolomnya. |
| `endpoints` | array | Titik awal dan akhir dalam ruang yang diberikan untuk suatu sambungan atau rute. |
| `entity` | string | `id` entitas pemilik suatu kolom. |
| `equipment` | array | Tapak peralatan yang teridentifikasi beserta zona pemeliharaan yang diperlukan, sebagaimana diberikan untuk lantai yang dinyatakan. |
| `eventCount` | integer | Jumlah kejadian yang diamati pada usia tindak lanjut tertentu di antara subjek yang masih berisiko. |
| `eventDate` | string | Tanggal kalender persis yang diberikan sebagai tanggal mulai berlakunya perubahan yang disebutkan. |
| `eventLabel` | string | Label singkat untuk peristiwa atau perubahan yang diberikan, digambarkan pada batasnya. |
| `events` | array | Titik atau interval dengan batas eksplisit pada lini masa. |
| `evidence` | string | Pengamatan atau proposisi sumber yang diberikan untuk mendukung argumen, termasuk proposisi hasil pengamatan yang rasio kemungkinan bersyaratnya dimodelkan. |
| `evidenceRecords` | array | Catatan yang diberikan dengan asal-usul bukti yang ditentukan secara persis dari satu induk untuk setiap catatan. |
| `excessLabel` | string | Judul untuk hasil perhitungan besarnya kelebihan komitmen yang direncanakan atas kapasitas. |
| `expectedReturn` | number | Imbal hasil aset yang diharapkan dalam persen untuk jangka waktu yang dinyatakan. |
| `expensive` | number | Proporsi responden survei yang menganggap harga tertentu mahal, termasuk yang menganggapnya terlalu mahal. |
| `experiments` | array | Usulan pengujian yang diberikan dan dikaitkan secara persis dengan usulan solusi masing-masing. |
| `expiryYear` | integer | Tahun kalender berakhirnya masa sewa. |
| `externals` | array | Sistem di luar sistem yang menjadi lingkup pembahasan, yang digunakan oleh sistem tersebut atau yang memanggilnya. |
| `entrants` | array | Peserta teridentifikasi yang diberikan dalam bagan turnamen yang dinyatakan lengkap. |
| `electronPairs` | array | Pasangan elektron bebas teridentifikasi yang diberikan dan dikaitkan secara persis dengan atom masing-masing. |
| `exclusion` | object | Area khusus yang diberikan dan tidak dapat ditempati teks sebaris dalam model aliran yang dinyatakan. |
| `eyeDistance` | integer | Posisi horizontal mata yang diberikan pada sumbu penampang bersama. |
| `eyeHeight` | integer | Ketinggian mata yang diberikan dalam penampang garis pandang. |
| `facings` | integer | Jumlah kemasan berdampingan yang terlihat dalam deretan suatu produk. |
| `factor` | number | Faktor pengali yang diberikan untuk perubahan besaran terukur per interval penuh. |
| `factors` | array | Faktor internal dan eksternal teridentifikasi yang dirujuk oleh strategi yang diusulkan. |
| `faces` | array | Panel sisi polihedron teridentifikasi yang diberikan pada posisi sel bidang datar yang ditentukan secara persis. |
| `failedSupplierId` | string | Rujukan persis ke pemasok yang dikeluarkan dari model penugasan. |
| `failure` | string | Kesalahan yang terjadi pada satu-satunya tahap yang ditandai bermasalah dalam suatu proses. |
| `firstAcceptedCount` | integer | Jumlah anggota kohor awal yang lolos pada peninjauan pertama. |
| `firstCompletion` | integer | Waktu yang diberikan sejak awal hingga tindakan berulang selesai untuk pertama kalinya. |
| `firstDue` | integer | Waktu jatuh tempo pertama yang diberikan, diukur sejak awal rentang waktu kerja berulang. |
| `firstOnly` | integer | Jumlah anggota populasi yang hanya termasuk dalam himpunan pertama pada potret cakupan sesaat. |
| `floats` | array | Besaran yang diberikan untuk menopang suatu subjek dalam menghadapi `commitments`, semuanya dengan dasar pengukuran yang sama. |
| `floor` | string | Lantai persis yang menjadi lokasi objek sewa yang dinyatakan. |
| `floors` | array | Lantai dalam suatu properti dari bawah ke atas beserta luas area yang dapat disewakan di setiap lantai. |
| `focusLabel` | string | Label persis yang mengidentifikasi satu pengamatan yang diberikan untuk ditonjolkan. |
| `foreignAmount` | integer | Nilai nosional dalam mata uang asing yang diberikan untuk diselesaikan dalam perbandingan yang dinyatakan. |
| `foreignUnit` | string | Nama persis satu unit mata uang asing dalam model penyelesaian yang dinyatakan. |
| `forwardRate` | number | Jumlah mata uang domestik per unit mata uang asing yang diberikan untuk penyelesaian dengan kurs tetap yang dinyatakan. |
| `fragments` | array | Interval untai anak yang diberikan beserta pengenalnya pada titik-titik skematis garpu replikasi yang dinyatakan. |
| `fragile` | string | Nama persis satu-satunya bagian yang diberikan yang kegagalannya ditelusuri dalam diagram. |
| `fragileLabel` | string | Keterangan legenda untuk bagian rentan yang diberikan, misalnya Titik kegagalan tunggal. |
| `formalCharge` | integer | Muatan atom yang diberikan berdasarkan konvensi alokasi elektron Lewis yang dinyatakan. |
| `frame` | string | Konvensi kerangka pengamatan yang diberikan untuk mengidentifikasi peristiwa saat posisi diamati. |
| `frames` | array | Bingkai yang diangkat dari kotak sarang lebah sesuai urutan dalam permintaan, satu per tim atau sumber daya, masing-masing dengan persentase beban yang diberikan terhadap kapasitasnya sendiri. |
| `frictions` | array | Titik hambatan yang diberikan sepanjang perjalanan berurutan sesuai urutan tahap, paling banyak satu per tahap, masing-masing menyebutkan tahap, penyebab, dan persentase pengunjung yang hilang dari seluruh pengunjung yang tiba di tahap tersebut. |
| `finger` | integer | Nomor jari tangan pemain yang diberikan pada titik kontak dengan alat musik. |
| `folds` | array | Lipatan lembaran yang diberikan secara berurutan berdasarkan konvensi pelipatan yang dinyatakan. |
| `forecastDates` | array | Tanggal perkiraan pencapaian tonggak yang tercatat, berpasangan satu per satu dengan tanggal pelaporan dalam urutan yang persis sama. |
| `gates` | array | Titik keputusan di antara tahap-tahap yang berurutan, masing-masing menyebutkan keputusan dan kriteria untuk lolos. |
| `gears` | array | Roda gigi yang diberikan beserta pengenal dan jumlah gigi sebenarnya. |
| `grade` | string | Golongan remunerasi yang persis untuk suatu pengamatan gaji pemegang jabatan. |
| `grades` | array | Golongan remunerasi berurutan beserta rentang gaji. |
| `grants` | array | Pemberian ekuitas beserta jumlah saham dan jadwal perolehan hak masing-masing. |
| `groupRate` | number | Kontribusi bersih per kamar yang dialokasikan untuk grup yang diusulkan. |
| `handleSeconds` | number | Rata-rata waktu dalam detik yang dihabiskan satu agen untuk menangani satu kontak yang ditawarkan. |
| `hedgedAmount` | integer | Jumlah unit utuh yang diberikan dari nilai nosional mata uang asing yang dilindungi oleh kontrak kurs tetap. |
| `highPrice` | number | Harga tertinggi sesi yang diberikan dalam satuan harga yang sama. |
| `holders` | array | Daftar pemegang saat ini yang diberikan, masing-masing memiliki unit utuh dari satu kelas kepemilikan yang sama. |
| `holdingPercent` | number | Biaya penyimpanan tahunan yang dinyatakan sebagai persentase nilai per unit. |
| `holes` | array | Item yang diberikan, masing-masing digambarkan sebagai satu lubang golf dengan jumlah yang direncanakan sebagai par dan jumlah aktual sebagai jumlah pukulan. |
| `holeRadius` | number | Jari-jari yang diberikan untuk setiap lubang berbentuk lingkaran dalam pola pemasangan. |
| `horizonLength` | integer | Durasi jendela model yang diberikan, dihitung sejak waktu nol. |
| `horizontalRun` | integer | Jarak horizontal yang diberikan sepanjang satu bagian bidang miring. |
| `hubDistance` | number | Jarak yang diberikan dari titik asal pengiriman ke pusat pemindahan muatan. |
| `hypothesis` | string | Proposisi yang diberikan untuk dibandingkan dengan komplemen persisnya dalam model probabilitas biner. |
| `hypotheses` | array | Proposisi setara yang diberikan untuk diselidiki, tanpa menyatakan bahwa proposisi tersebut sudah terbukti sebagai penyebab. |
| `fail` | string | Label jalur yang ditempuh jika pemeriksaan gagal. |
| `feature` | string | Fitur yang dijelaskan oleh suatu baris tabel. |
| `features` | array | Fitur produk, paket, atau tata letak kartu. |
| `feeling` | string | Perasaan seseorang pada suatu tahap perjalanan. |
| `feelingLabel` | string | Kata-kata yang menggambarkan perasaan tersebut. |
| `fields` | array | Kolom model data yang menyebutkan entitas masing-masing, atau kolom berurutan dalam bingkai protokol beserta panjang yang diberikan. |
| `flagged` | boolean | Apakah suatu item memiliki tanda bendera yang diberikan untuk desain dan dijelaskan oleh `flagLabel`. |
| `flagLabel` | string | Arti tanda bendera pada item yang ditandai, ditampilkan sebagai keterangan legenda. |
| `footer` | array | Baris penutup tabel dengan satu nilai yang diberikan per kolom, misalnya jumlah total. |
| `fixedCost` | integer | Biaya tetap nonnegatif yang diberikan dalam bilangan bulat subunit mata uang untuk model biaya yang dinyatakan. |
| `focus` | string | Label persis satu-satunya bagian yang ditonjolkan dalam grafik, misalnya proporsi yang ditampilkan di tengah setiap diagram donat atau item yang barisnya disorot dalam matriks hubungan. |
| `footnote` | string | Sumber atau catatan di bawah suatu item. |
| `foundCount` | integer | Jumlah item relevan yang ditemukan dalam kumpulan yang ditelusuri, diberikan sebagai bilangan bulat. |
| `foundLabel` | string | Keterangan tentang item relevan yang ditemukan dalam kumpulan yang ditelusuri, misalnya Ditandai oleh aturan. |
| `foundation` | object | Dasar di bawah pilar. |
| `from` | string | Pengenal persis rekaman sumber untuk suatu relasi atau operasi yang dinyatakan. |
| `fullSupportEnd` | string | Tanggal akhir dukungan penuh, tidak termasuk tanggal tersebut, yang kemudian diikuti dukungan pemeliharaan. |
| `extendedSupportEnd` | string | Tanggal akhir dukungan perpanjangan berbayar opsional, tidak termasuk tanggal tersebut, yang berlangsung setelah `supportEnd` suatu versi. |
| `fromCardinality` | string | Jumlah instans entitas `from` yang terlibat dalam suatu hubungan. |
| `frontLabel` | string | Nama baris depan dalam tata letak dua baris yang memuat item yang sedang diprioritaskan, misalnya Prioritas utama. |
| `frontstage` | string | Aktivitas layanan yang terlihat oleh pelanggan pada suatu tahap perjalanan. |
| `growthLabel` | string | Judul yang menyebutkan tambahan saldo dari efek majemuk di luar setoran, misalnya Pertumbuhan investasi. |
| `group` | string | Kelompok tempat suatu item termasuk. |
| `goods` | array | Sumber daya yang diberikan beserta pengenal, seluruh jumlah yang tersedia, dan satuan masing-masing. |
| `goal` | string | Tujuan utama yang hendak dicapai melalui serangkaian sasaran. |
| `goals` | array | Tujuan yang diberikan untuk penyisihan dana, masing-masing beserta jumlah yang telah terkumpul dan targetnya dalam satuan yang sama. |
| `gender` | string | Kategori gender yang diberikan secara eksplisit. |
| `gapLabel` | string | Nama jarak antara keadaan saat ini dan keadaan sasaran, ditampilkan di samping tanda kurung yang membentang sepanjang jarak tersebut. |
| `gaps` | array | Celah yang diberikan dalam cakupan jaring pengaman, masing-masing beserta risiko yang masih terbuka dan jumlah unit yang lolos melalui celah tersebut. |
| `groups` | array | Kelompok yang memuat item. |
| `handoffs` | array | Serah terima di antara tahap-tahap yang berurutan, disusun sesuai urutan dengan jumlah satu lebih sedikit daripada jumlah tahap, masing-masing menyebutkan nama serah terima dan jumlah kehilangan yang diberikan untuk serah terima tersebut. |
| `headline` | object | Statistik utama. |
| `hardLabel` | string | Judul yang menyebutkan unsur keras dalam kerangka kerja yang membagi unsurnya menjadi kelompok keras dan lunak. |
| `heat` | string | Intensitas suatu sel kisi. |
| `height` | integer or number | Ukuran vertikal bangun ruang yang diberikan dalam satuan koordinat yang dinyatakan untuk bangun tersebut. |
| `heightLabel` | string | Judul yang menyebutkan besaran kedua yang ditunjukkan oleh tinggi bangun ruang suatu bagian selain `value`, misalnya Pertumbuhan atau Skor risiko. |
| `heightUnit` | string | Satuan yang sama untuk semua `heightValue`. |
| `heightValue` | number | Besaran kedua suatu bagian, digambarkan sesuai skala sebagai tinggi bangun ruangnya dari nol, selain `value` yang ditunjukkan oleh sudut atau luasnya. |
| `hydrogens` | integer | Jumlah eksplisit atom hidrogen yang terikat, ditampilkan dalam notasi kimia singkat yang dinyatakan. |
| `forecastLabel` | string | Judul di atas rentang prakiraan pada grafik yang melanjutkan data aktual historis. |
| `forecast` | object | Penanda prakiraan berpasangan yang terdiri atas periode pertama yang persis sebagai `start` dan `label` yang ditampilkan untuk periode tersebut. |
| `foreground` | object | Area cakupan karya grafis teratas yang diberikan beserta pengenalnya berdasarkan konvensi pelukisan yang dinyatakan. |
| `foregroundTint` | integer or number | Komponen latar depan yang diberikan untuk satu zat pewarna cetak yang dinyatakan. |
| `hero` | object | Kartu utama yang ditonjolkan. |
| `high` | string | Label ujung sumbu dengan nilai tinggi. |
| `highInput` | string | Setelan tinggi yang diberikan untuk suatu masukan yang diuji dalam analisis sensitivitas, misalnya +10%. |
| `highValue` | number | Hasil yang diberikan pada setelan tinggi suatu masukan. |
| `highlight` | object | Item yang ditonjolkan beserta lencananya. |
| `hops` | array | Titik persinggahan suatu permintaan sesuai urutan. |
| `horizon` | string | Horizon peta jalan tempat suatu item berada. |
| `horizons` | array | Horizon tetap dalam model horizon pertumbuhan sesuai urutan. |
| `hourglasses` | array | Jatah terbatas yang digambarkan berdampingan sebagai jam pasir, masing-masing beserta jumlah total dan jumlah yang telah digunakan. |
| `hub` | object | Pusat yang terhubung dengan semua bagian lainnya. |
| `hurdles` | array | Rintangan yang dihadapi secara berurutan dalam perjalanan menuju tujuan, masing-masing digambarkan sebagai palang rintangan dengan tinggi sesuai skornya. |
| `housings` | array | Item yang dipantau, masing-masing digambarkan sebagai kotak lampu sinyal dengan lampu yang menyala dari bawah hingga tingkat yang sesuai dengan skornya. |
| `icon` | string | Pengenal ikon. |
| `id` | string | Pengenal yang dirujuk oleh sisi dan simpul induk. |
| `importance` | integer | Bobot kepentingan relatif tanpa dimensi yang diberikan untuk suatu kebutuhan pelanggan. |
| `inset` | number | Jarak seragam yang diberikan dari batas potong ke arah dalam hingga area aman. |
| `instrument` | string | Alat musik tanpa tinggi nada tertentu yang diberikan beserta namanya. |
| `inbound` | boolean | Apakah tautan simpul konteks mengarah ke sistem. |
| `hiddenLabel` | string | Keterangan tentang item relevan yang tidak ditemukan dalam kumpulan yang ditelusuri, misalnya Masih belum terdeteksi. |
| `inCount` | integer | Jumlah yang masuk ke suatu populasi selama satu periode, diberikan sebagai bilangan bulat, misalnya jumlah karyawan yang direkrut atau pelanggan yang diperoleh. |
| `inLabel` | string | Nama untuk apa yang masuk ke suatu populasi setiap periode, misalnya Karyawan baru, sebagai pasangan `outLabel`. |
| `inService` | string | Label item yang diberikan yang saat ini dilayani oleh sumber daya terbatas, terpisah dari item yang mengantre untuk dilayani oleh sumber daya tersebut. |
| `initiatives` | array | Item pekerjaan yang ditempatkan pada peta jalan. |
| `input` | object | Urutan sampel bernama yang diberikan sebagai sumber transformasi diskret. |
| `inputs` | array | Sumber daya, data, atau permintaan yang digunakan dalam transformasi, atau masukan boolean bernama suatu gerbang yang disusun sesuai urutan. |
| `intensity` | integer or number | Intensitas fisik gelombang datang yang diberikan berdasarkan satuan dan model perambatan yang dinyatakan. |
| `intervalDays` | integer | Jumlah hari yang diberikan sebagai bilangan bulat di antara salinan berurutan yang disimpan oleh suatu tingkat retensi. |
| `intervalLength` | integer | Durasi yang sama untuk setiap interval operasi yang diamati. |
| `introduced` | array | Pekerjaan yang diberikan sebagai tambahan saat rencana atau ruang lingkup direvisi. |
| `introducedLabel` | string | Judul yang menyebutkan pekerjaan yang ditambahkan ke rencana atau ruang lingkup yang direvisi. |
| `inputsLabel` | string | Judul di atas masukan suatu transformasi. |
| `inflows` | array | Jumlah yang diberikan yang masuk dari luar siklus ke keadaan-keadaan dalam siklus tersebut, masing-masing menyebutkan keadaan tujuan, asal, dan besarnya. |
| `inflow` | number | Jumlah yang diberikan yang masuk dalam satu periode, dibandingkan dengan `capacity` periode tersebut. |
| `inflowLabel` | string | Judul yang menyebutkan apa yang masuk setiap periode untuk dibandingkan dengan kapasitas. |
| `inlet` | object | Jumlah yang diberikan yang masuk ke aliran linear sebelum ada siklus yang mengembalikan sebagian darinya, beserta label dan deskripsinya. |
| `issuedCount` | integer | Total unit yang diambil dari lot penerimaan yang tersedia sesuai urutan pengeluaran yang ditentukan. |
| `issuedShares` | integer | Jumlah unit kepemilikan utuh yang diberikan yang ditambahkan dalam penerbitan yang dinyatakan. |
| `issues` | array | Masalah tersembunyi yang diberikan, masing-masing beserta ukurannya dalam satuan yang sama dan jumlah bulan penuh selama masalah tersebut tersembunyi. |
| `jobs` | array | Urutan kedatangan beserta durasi layanan untuk satu pemroses. |
| `inviteCount` | integer | Jumlah undangan yang dikirim ke satu generasi dalam siklus undangan atau rujukan, diberikan sebagai bilangan bulat, dengan jumlah undangan yang diterima sebesar `value` generasi tersebut. |
| `inventoryDays` | number | Rata-rata jumlah hari persediaan tetap tersimpan. |
| `investment` | number | Pengeluaran modal awal bernilai positif yang didebit pada awal proyek. |
| `itemLabel` | string | Judul di atas kolom item. |
| `items` | array | Rekaman yang ditempatkan dalam horizon peta jalan. |
| `journalEntries` | array | Entri jurnal yang diberikan beserta pengenalnya, dengan seluruh pembukuan debit dan kredit yang seimbang dalam model yang dinyatakan. |
| `entryId` | string | Rujukan persis ke entri jurnal yang diberikan yang memuat suatu pembukuan. |
| `itinerary` | array | Ruas perjalanan yang diberikan secara berurutan pada rute dengan nama yang persis sesuai ketentuan di antara stasiun yang dirujuk. |
| `kernel` | object | Urutan sampel respons bernama yang dikonvolusikan dengan urutan masukan yang diberikan. |
| `kerf` | number | Lebar penuh material yang dibuang, diberikan dalam satuan panjang yang dinyatakan dengan jalur potong sebagai garis tengahnya. |
| `kind` | string | Satu varian dari himpunan tetap. |
| `kindCounts` | array | Jumlah jawaban survei yang menggolongkan satu item ke dalam setiap jenis tetap suatu kerangka kerja, diberikan sebagai bilangan bulat sesuai urutan jenis. |
| `kinks` | array | Penghambat yang diberikan di sepanjang satu aliran sesuai urutan aliran melewatinya, masing-masing menghentikan persentase tertentu dari aliran yang mencapainya. |
| `kinds` | array | Terjemahan nama dan deskripsi yang diberikan untuk jenis-jenis tetap dalam suatu kerangka kerja, sesuai urutan jenis. |
| `keys` | array | Profil lengkap penopang kunci yang diberikan sesuai urutan asli ruang pin. |
| `keyLifts` | array | Ketinggian penopang kunci yang diberikan sesuai urutan asli ruang pin. |
| `keyResults` | array | Hasil utama terukur dari sasaran OKR, masing-masing mencantumkan nama sasarannya dalam `group` beserta nilai awal, nilai saat ini, dan targetnya. |
| `label` | string | Teks singkat pada penanda selain kartu. |
| `latestDate` | string | Tanggal pengiriman paling akhir yang diberikan dalam rentang prakiraan yang dicatat secara eksplisit. |
| `ledgerEntries` | array | Entri penerimaan buku besar yang diberikan beserta kelompok rekonsiliasi yang diketahui secara eksplisit jika ada. |
| `leftLabel` | string | Nama sisi pertama atau kiri dalam perbandingan berpasangan. |
| `leftSampleCount` | integer | Jumlah sampel yang diukur di sisi kiri satu segmen berpasangan. |
| `leftSuccessCount` | integer | Jumlah keberhasilan yang terukur di sisi kiri satu segmen berpasangan. |
| `limit` | number | Batas maksimum pertanggungan per kejadian yang diberikan setelah retensi. |
| `latest` | integer | Durasi terlama hingga selesai yang diberikan dalam estimasi tiga titik. |
| `layout` | string | Konfigurasi perabot atau persediaan yang diberikan secara persis dan menjadi acuan suatu penempatan. |
| `lane` | string | Jalur tempat suatu item berada. |
| `laneLabel` | string | Judul di atas kolom jalur. |
| `lanes` | array | Baris dalam tata letak jalur renang. |
| `landingDepth` | integer or number | Panjang bordes atas tangga yang diberikan sepanjang arah horizontal deretan anak tangga. |
| `later` | string | Catatan di bawah cakrawala waktu yang lebih jauh. |
| `layer` | string | Lapisan tempat suatu item berada. |
| `layers` | array | Tingkatan suatu sistem yang tersusun bertumpuk. |
| `leader` | object | Orang yang menduduki posisi tertinggi dalam organisasi. |
| `leadTime` | integer or number | Durasi yang diberikan antara pemesanan dan penerimaan pesanan dalam model persediaan yang dinyatakan. |
| `leanPercentage` | number | Pergeseran lateral bertanda yang diberikan untuk pusat item dalam tumpukan terhadap pusat item di bawahnya, sebagai persentase dari setengah lebar item di bawahnya, dengan nilai negatif ke arah kiri. |
| `leases` | array | Seluruh unit yang ditempati dalam daftar sewa properti. |
| `left` | object or integer or number | Sisi kiri atau jarak masuk dari batas kiri yang diberikan dalam satuan koordinat yang dinyatakan. |
| `leftSupport` | integer | Posisi horizontal penopang kiri relatif terhadap titik asal platform. |
| `legs` | array | Rangkaian pergerakan transportasi yang bersambung antara titik-titik serah terima yang berurutan. |
| `length` | integer or number | Panjang fisik bentang yang dimodelkan sesuai nilai yang diberikan. |
| `lift` | integer | Perpindahan ke atas beban yang dimodelkan sesuai nilai yang diberikan dalam satuan panjang yang dinyatakan. |
| `level` | string | Nama persis peringkat ordinal yang diberikan pada suatu sel kisi. |
| `levelLabel` | string | Judul yang menyebutkan aspek yang dinilai oleh tingkatan skala ordinal, seperti Kematangan, ditampilkan di atas legendanya. |
| `levelNames` | array | Nama-nama tingkatan skala ordinal. |
| `letters` | array | Istilah pembentuk akronim sesuai urutan ejaannya, masing-masing digambarkan dengan huruf awalnya. |
| `levels` | array | Tingkatan piramida atau skala kematangan yang berurutan, atau nilai ambang kontur skalar yang diberikan secara eksplisit. |
| `likelihoodRatio` | number | Rasio yang diberikan antara probabilitas bersyarat suatu bukti jika proposisi berlaku dan probabilitasnya jika komplemen proposisi berlaku. |
| `ligands` | array | Substituen berbeda yang diberikan pada satu pusat stereogenik tetrahedral yang dinyatakan. |
| `latitude` | number or integer | Lintang geografis yang diberikan dalam satuan sudut dan model proyeksi yang dinyatakan. |
| `lineItems` | array | Kuantitas dan harga satuan dalam penawaran dan tagihan yang telah dipadankan untuk baris faktur yang teridentifikasi. |
| `loadAmount` | number | Besar gaya atau berat yang diberikan dalam satuan beban yang dinyatakan. |
| `loadPercent` | number | Beban yang diberikan sebagai persentase dari kapasitas item itu sendiri, dengan 100 berarti tepat pada kapasitas dan nilai di atas 100 berarti kelebihan beban. |
| `loadLabel` | string | Judul yang menyebutkan aspek yang diukur oleh nilai `loadPercent` yang diberikan, ditampilkan pada sumbunya, seperti Utilisasi tim. |
| `losses` | array | Besaran bernama yang diberikan, masing-masing mengurangi tingkat tahap yang disebutkannya dan digambarkan sesuai urutan yang diberikan. |
| `lossPercent` | integer | Persentase bilangan bulat yang diberikan untuk bagian aliran yang dihentikan penghambat dari seluruh aliran yang mencapainya, dengan 20 berarti 20%. |
| `loadIntervals` | array | Rentang waktu penggunaan daya konstan yang diberikan dengan identitas jadwal yang persis. |
| `loadPosition` | integer | Posisi horizontal gaya yang diterapkan relatif terhadap titik asal platform. |
| `locations` | array | Lokasi layanan beserta koordinat dan permintaan setempat yang teramati. |
| `lots` | array | Penerimaan unit yang dapat saling dipertukarkan, dilengkapi tanggal dan label serta diurutkan sesuai urutan unit dapat dikeluarkan. |
| `longitude` | number or integer | Bujur geografis yang diberikan dalam satuan sudut dan model proyeksi yang dinyatakan. |
| `locations` | array | Lokasi kerja bernama yang berurutan, disusun berdasarkan posisinya sepanjang alur kemajuan yang dinyatakan. |
| `loop` | string | Putaran yang mencakup suatu tahap. |
| `loopCount` | integer | Jumlah pengulangan lintasan yang sama pada suatu rute sesuai nilai yang diberikan (putaran pengerjaan ulang, pengajuan ulang, kontak berulang). |
| `loops` | array | Putaran dalam siklus dua putaran, termasuk urutan persis sisi berarah yang membentuk lintasan tertutup dalam model kausal bertanda. |
| `loadUnit` | string | Satuan beban fisik yang diberikan, baik terdistribusi maupun terpusat sesuai pernyataan, yang berbeda dari satuan panjang bentang. |
| `localTime` | integer | Koordinat waktu lokal yang diberikan untuk dicocokkan dengan fase dan selisih waktu eksak yang dinyatakan dalam satu satuan waktu yang sama. |
| `load` | integer | Gaya penahan yang diberikan untuk model pengangkatan yang dinyatakan. |
| `loads` | array | Beban listrik kompleks yang diberikan dengan nilai resistansi dan reaktansi yang dipertahankan secara persis. |
| `low` | string | Label ujung bawah suatu sumbu. |
| `lowInput` | string | Setelan rendah yang diberikan untuk masukan yang diuji dalam analisis sensitivitas, seperti -10%. |
| `lowPrice` | number | Harga terendah sesi yang diberikan dalam satuan harga yang sama. |
| `lowValue` | number | Hasil yang diberikan pada setelan rendah suatu masukan. |
| `machineSeconds` | number | Waktu operasi peralatan tanpa pengawasan dalam detik setelah pemuatan manual. |
| `manualSeconds` | number | Waktu yang dihabiskan operator di suatu stasiun dalam detik. |
| `marks` | array | Penanda berkode pada kisi, masing-masing ditempatkan berdasarkan `row` dan `column`. |
| `markValue` | integer | Jumlah anggota dalam bilangan bulat yang diberikan untuk diwakili oleh setiap penanda identik dalam diagram unit. |
| `marginLabel` | string | Terjemahan nama margin rantai nilai yang diberikan bersama terjemahan nama kelompok lainnya. |
| `marginPercent` | number | Margin yang diberikan sebagai persentase dari keseluruhan yang sama dengan yang digunakan untuk menghitung porsi aktivitas, dengan 1 mewakili 1%. |
| `margin` | number | Sisa kapasitas penyangga pengaman yang diberikan dalam satuan yang sama dengan paparannya. |
| `massUnit` | string | Satuan yang diberikan untuk digunakan bersama pada massa aktual, massa dimensional, dan massa yang ditagihkan. |
| `majorityLabel` | string | Nama untuk hasil perhitungan jumlah minimum pemegang dengan porsi terbesar yang secara gabungan menguasai lebih dari separuh keseluruhan, seperti Faktor bus. |
| `maturities` | array | Jangka waktu pada kurva suku bunga yang diurutkan dari terpendek hingga terpanjang, masing-masing berupa label dan jangka waktu dalam tahun sebagai `x`. |
| `maturity` | number | Nilai pokok kewajiban dalam portofolio tetap yang jatuh tempo selama periode yang diberikan. |
| `maximum` | integer or number | Batas atas yang diberikan untuk besaran yang digambarkan. |
| `maxLeadTime` | integer | Batas maksimum inklusif waktu tunggu yang diterima dalam perbandingan penawaran, dalam jumlah hari bulat. |
| `measureLabel` | string | Nama tampilan persis dari ukuran yang diberikan dan diwakili oleh jumlah yang dicatat. |
| `members` | array | Orang-orang dalam departemen, pengenal persis anggota suatu himpunan, atau pemberi persetujuan yang disebutkan namanya beserta bobot suaranya. |
| `merges` | array | Penggabungan yang diberikan dalam pengelompokan hierarkis sesuai urutan terjadinya, masing-masing menyebutkan kedua anggotanya dan jarak saat keduanya bergabung. |
| `maxOccurs` | integer | Batas maksimum inklusif jumlah total kemunculan yang diizinkan untuk suatu klausa tata bahasa yang diberikan. |
| `midpoint` | number | Nilai acuan kebijakan dalam rentang gaji yang diberikan. |
| `middleLabel` | string | Keterangan untuk bagian tengah yang sengaja dikosongkan di antara dua ujung berbobot, seperti Tidak ada di tengah. |
| `minimum` | integer or number | Batas bawah yang diberikan untuk suatu besaran, ukuran lot pada ambang perubahan harga, atau rentang kebijakan. |
| `minimumLabel` | string | Nama nilai minimum yang diberikan dan digambarkan sebagai garis batas bawah, seperti Batas minimum perjanjian. |
| `minimumReturn` | number | Imbal hasil marginal terendah yang diberikan sebagai ambang kelayakan untuk melanjutkan, dinyatakan sebagai hasil yang diperoleh per unit pengeluaran tambahan dalam satuan yang sama (1 berarti impas). |
| `minute` | integer | Jumlah menit bulat sejak tengah malam menurut waktu setempat dalam catatan permintaan yang teramati. |
| `mostLikely` | integer | Durasi hingga selesai yang paling sering muncul sesuai nilai yang diberikan dalam estimasi tiga titik. |
| `minOccurs` | integer | Batas minimum inklusif jumlah total kemunculan yang diizinkan untuk suatu klausa tata bahasa yang diberikan. |
| `messageId` | string | Referensi persis ke pesan yang diberikan. |
| `messages` | array | Pesan antarpartisipan sesuai urutan pengirimannya. |
| `measurement` | object | Label dan satuan bersama opsional untuk deret nilai kuantitatif. |
| `metric` | string | Hal yang diukur oleh besaran yang dikenai tarif berdasarkan penggunaan. |
| `metrics` | array | Statistik dalam tata letak statistik atau baris hasil pengukuran dalam uji tolok ukur. |
| `metronomes` | array | Item yang digambarkan sebagai metronom berbentuk piramida pada satu skala tempo bersama, masing-masing dengan laju yang diberikan dalam satu satuan dan laju target opsional. |
| `milestones` | array | Titik bertanggal pada lini masa atau peta jalan, atau tonggak pencapaian yang berurutan pada jalur suatu tim. |
| `model` | string | Asumsi model matematis atau statistik yang diberikan untuk digunakan dalam perhitungan, dinyatakan oleh penulis dan tidak diverifikasi secara independen. |
| `month` | integer | Indeks pengamatan bulanan berdasarkan jumlah bulan yang telah berlalu sejak titik awal yang dinyatakan. |
| `months` | array | Bulan-bulan kalender Gregorian yang diberikan beserta namanya dan beririsan dengan rentang tanggal yang ditampilkan. |
| `meter` | string | Tanda birama musik yang dinyatakan. |
| `module` | integer | Modul gigi roda gigi yang diberikan, yaitu diameter lingkaran bagi per gigi dalam satuan panjang yang dinyatakan. |
| `movableTask` | object | Satu tugas yang penempatannya berbeda di antara alternatif jadwal yang diberikan. |
| `movingPulleys` | integer | Jumlah roda katrol yang terpasang pada beban sesuai nilai yang diberikan untuk kelompok konfigurasi tali katrol yang dinyatakan. |
| `name` | string | Nama diri sesuatu yang berdiri sendiri. |
| `need` | string | Referensi persis ke kebutuhan pengguna atau pelanggan yang diberikan dalam rantai nilai, matriks hubungan, atau peta Wardley. |
| `negativeCount` | integer | Jumlah hasil negatif yang diketahui dalam bilangan bulat pada satu pengamatan atau skor yang diberikan. |
| `negativeLabel` | string | Nama yang diberikan untuk kelas negatif yang teramati dalam klasifikasi biner. |
| `neither` | integer | Populasi di luar kedua himpunan yang dinyatakan dalam gambaran cakupan pada suatu waktu. |
| `netAssetValue` | number | Nilai sisa yang masih tersimpan dalam dana pada akhir periode berdasarkan dasar pelaporan kepada investor. |
| `netIncome` | number | Laba bersih untuk periode pelaporan yang dinyatakan dengan dasar akuntansi yang sama dengan pendapatan. |
| `newest` | object | Satu unit terbaru yang dihitung, digambarkan terpisah dari komposisi keseluruhan dan dihitung dalam segmen yang namanya tercantum dalam `group` unit tersebut. |
| `newHolder` | string | Nama pemegang yang menerima seluruh unit baru dalam penerbitan yang dinyatakan. |
| `normalStressX` | number | Tegangan normal bertanda yang diberikan pada bidang yang tegak lurus terhadap sumbu x, sesuai konvensi tensor yang dinyatakan. |
| `normalStressY` | number | Tegangan normal bertanda yang diberikan pada bidang yang tegak lurus terhadap sumbu y, sesuai konvensi tensor yang dinyatakan. |
| `next` | string | Catatan di bawah cakrawala waktu berikutnya. |
| `nodes` | array | Simpul suatu graf, pohon, atau bagan. |
| `nominal` | number | Dimensi nominal yang diberikan untuk komponen atau celah fisik. |
| `motif` | object | Geometri grafik sumber yang diberikan dengan posisi dan ukuran yang mengikuti transformasi yang dinyatakan. |
| `matches` | array | Hasil lengkap pertandingan yang diberikan sesuai format bagan pertandingan yang dinyatakan dan urutan slot sumber. |
| `matchScores` | object | Sepasang skor yang diberikan untuk hasil satu pertandingan. |
| `loserScore` | string | Hasil yang diberikan untuk peserta yang kalah dalam satu pertandingan, ditampilkan sesuai penulisan aslinya. |
| `moves` | array | Kandidat tujuan teridentifikasi yang diberikan dalam model pergerakan di papan dengan jumlah kemungkinan terbatas yang dinyatakan. |
| `observations` | array | Deret nilai terukur atau hasil penghitungan yang diberikan pada koordinat, waktu, atau tanggal pengamatan yang dinyatakan. |
| `obstacleId` | string | Referensi persis ke rintangan yang ditempatkan dalam denah yang diberikan. |
| `obstacles` | array | Wilayah spasial beridentitas yang diberikan sesuai dengan konvensi tumbukan yang dinyatakan. |
| `note` | object | Catatan samping di sebelah suatu langkah. |
| `notes` | object | Catatan penjelas yang dikelompokkan menurut bagian atau arah diagram. |
| `now` | string | Catatan di bawah cakrawala waktu saat ini. |
| `observationTime` | number | Titik waktu yang diberikan untuk menampilkan keadaan model peristiwa yang lengkap. |
| `observation` | string | Kondisi atau gejala teramati yang diberikan dan dibedakan dari hipotesis tentangnya. |
| `numerator` | integer | Jumlah unit terpilih yang diberikan dalam suatu proporsi eksak. Nilai null yang diberikan secara eksplisit berarti jumlah terpilih tidak diketahui. |
| `objective` | object | Besaran linear bernama yang diberikan untuk dimaksimalkan pada domain layak kontinu. |
| `objectives` | array | Tujuan dalam pohon OKR, masing-masing dengan judul. |
| `offers` | array | Penawaran harga dan waktu tunggu yang diberikan dan dapat dibandingkan untuk cakupan yang sama. |
| `offsetMinutes` | integer | Jumlah menit bulat yang ditambahkan ke UTC untuk memperoleh selisih waktu lokal yang diberikan untuk lokasi tersebut. |
| `offset` | integer | Selisih bertanda yang diberikan antara waktu jam lokal dan waktu tepat dalam fase berselisih waktu konstan yang dinyatakan. |
| `onwardDistance` | number | Jarak rute bersama yang diberikan dari pusat transit ke tujuan pengiriman. |
| `openPrice` | number | Harga pembukaan yang diberikan untuk satu sesi yang diamati. |
| `operators` | array | Operator di antara suku, dengan jumlah satu lebih sedikit daripada jumlah suku, berupa tambah, kurang, kali, atau bagi. |
| `operations` | array | Operasi simbolis yang diberikan sesuai urutan sumber, dengan semantik yang tepat untuk konsumsi sumber atau pengeluaran hasil. |
| `opportunities` | object or array | Kuadran peluang, atau peluang beridentitas yang diberikan untuk meningkatkan hasil tertentu yang disebutkan namanya. |
| `opportunity` | string | Hal yang dapat memperbaiki suatu tahap perjalanan. |
| `optionName` | string | Referensi persis ke satu opsi keputusan yang diberikan. |
| `options` | array | Pilihan yang dibandingkan. |
| `orbitals` | array | Tingkat energi, identitas, dan tingkat keterisian orbital yang diberikan. |
| `obstacle` | object | Penghalang spasial yang diberikan dan bagian dalamnya tidak boleh dilalui rute. |
| `orderCost` | number | Biaya tetap untuk membuat satu pesanan pengisian ulang persediaan. |
| `orders` | array | Catatan pesanan bernama yang diberikan dengan waktu kesiapan yang tepat berdasarkan acuan waktu yang sama. |
| `orientation` | string | Penempatan horizontal atau vertikal tapak furnitur berukuran tetap pada denah lantai. |
| `origins` | array | Lokasi asal yang diberikan, masing-masing dengan jumlah pengiriman dan jarak yang dibandingkan. |
| `outages` | array | Waktu mulai dan berakhirnya ketidaktersediaan layanan beridentitas yang diberikan. |
| `outcome` | object | Tempat suatu alur berakhir. |
| `outcomeLabel` | string | Label yang diberikan untuk hasil terukur atau keberhasilan yang didefinisikan dan dihitung. |
| `outcomes` | array | Semua kemungkinan hasil acak beserta probabilitas dan imbalannya untuk pilihan yang dinyatakan. |
| `outputs` | array | Hasil, produk, atau keluaran yang harus diserahkan dari suatu transformasi. |
| `outflows` | array | Besaran yang diberikan untuk arus dari keadaan dalam suatu siklus ke luar siklus, masing-masing dengan nama keadaan asal, tujuan, dan besar arus. |
| `outCount` | integer | Jumlah bulat yang diberikan untuk anggota yang keluar dari suatu populasi selama satu periode, seperti orang yang keluar atau pelanggan yang berhenti berlangganan. |
| `outLabel` | string | Nama untuk anggota yang keluar dari suatu populasi setiap periode, seperti Anggota keluar, sebagai pasangan `inLabel`. |
| `outlet` | object | Besaran yang diberikan untuk arus yang keluar dari aliran linear setelah melewati siklus-siklusnya, beserta label dan deskripsinya. |
| `outputsLabel` | string | Judul di atas keluaran suatu transformasi. |
| `openingBacklog` | integer or number | Jumlah pekerjaan yang diberikan yang menunggu layanan pada awal model antrean. |
| `openingLabel` | string | Nama kolom yang menampilkan total yang diberikan sebelum periode pertama, seperti Rencana atau Awal. |
| `opening` | object | Batas dimensi yang diberikan untuk celah fisik dalam pemeriksaan kelonggaran linear. |
| `openingStock` | integer or number | Jumlah stok yang diberikan pada awal siklus persediaan yang dinyatakan. |
| `otherCount` | integer | Jumlah bulat yang diberikan untuk semua orang di luar kelompok yang dipantau pada satu tingkat. |
| `otherLabel` | string | Nama untuk semua orang di luar kelompok yang dipantau, sebagai pasangan `trackedLabel`. |
| `owners` | array | Orang atau tim yang diberikan sesuai urutan baca, masing-masing dengan jumlah butir tersendiri yang menunggu penanganan. |
| `outside` | boolean | Apakah suatu kelompok berada di luar batas. |
| `overhangDepth` | number | Panjang proyeksi horizontal teritisan peneduh yang diberikan dari bidang dinding ke arah luar. |
| `overhangHeight` | number | Ketinggian tepi depan teritisan peneduh yang diberikan, diukur dari dasar bukaan yang dinaungi. |
| `overlap` | object | Bagian yang sama-sama dimiliki dua himpunan. |
| `overlaps` | object | Label irisan setiap pasangan. |
| `overlapLabel` | string | Judul yang menamai irisan bersama yang dihitung dari interval atau wilayah yang diberikan. |
| `overallLabel` | string | Judul yang menamai proporsi total awal yang masih tersisa pada tingkat terakhir suatu kaskade setelah dihitung dan dibulatkan, seperti OEE. |
| `overdueLabel` | string | Keterangan legenda untuk sel yang berdasarkan perhitungan telah melampaui target usia pada barisnya, seperti Melewati SLA. |
| `overrides` | array | Penggantian pengaturan secara persis yang ditetapkan secara eksplisit untuk suatu cakupan. |
| `owner` | string | Orang atau tim yang bertanggung jawab atas suatu butir. |
| `ownerLabel` | string | Judul di atas kolom penanggung jawab. |
| `ownershipPercent` | number | Persentase kepemilikan berdasarkan ekuitas setelah konversi penuh. |
| `packColumns` | integer | Jumlah kolom posisi unit per karton yang dibeli. |
| `packRows` | integer | Jumlah baris posisi unit per karton yang dibeli. |
| `painPoint` | string | Kendala yang dialami pada suatu tahap perjalanan. |
| `pages` | array | Isi lengkap halaman yang diberikan sesuai urutan baca, dengan nomor urut asli yang tidak dapat diubah. |
| `parcels` | array | Paket kiriman bernama yang diberikan beserta dimensi luar dan massa aktualnya. |
| `parent` | string | `id` induk suatu simpul atau kelompok. |
| `partialLabel` | string | Arti tanda parsial yang ditampilkan sebagai keterangan legenda untuk sel parsial dalam tabel fitur atau elemen yang selaras sebagian. |
| `parents` | array | Referensi persis ke induk yang diberikan untuk setiap anak. |
| `particles` | array | Keadaan partikel eksternal yang diberikan sesuai urutan aslinya. |
| `pairs` | array | Pengamatan berpasangan dengan dua nilai terukur atau dua posisi pada dua sumbu berdasarkan acuan yang sama. |
| `participants` | array | Pihak yang bertukar pesan dalam diagram urutan, masing-masing dengan garis hidup. |
| `partitionX` | number | Posisi horizontal sekat ruangan yang dapat dilepas, diukur dari titik asal tapak. |
| `parts` | array | Bagian dari suatu rakitan atau keseluruhan yang diukur, dengan kolom yang sesuai dengan hubungan tersebut. |
| `partId` | string | Referensi persis ke komponen persediaan atau rakitan yang diberikan. |
| `partLabel` | string | Nama satu bagian yang ditonjolkan dalam setiap keseluruhan yang diberikan, seperti pangsa pasar suatu perusahaan pada setiap periode. |
| `pass` | string | Label jalur yang ditempuh jika pemeriksaan berhasil. |
| `passivesLabel` | string | Nama terjemahan untuk kelompok pasif dalam Net Promoter Score, yaitu responden yang memberi skor 7 atau 8. |
| `pattern` | string | Implikan Boolean yang diberikan, dengan bit tetap dan posisi tanpa batasan dipertahankan sesuai urutan variabel yang dinyatakan. |
| `payableDays` | number | Rata-rata jumlah hari dari pembelian hingga pembayaran kepada pemasok. |
| `payer` | string | Pihak yang berkewajiban membayar biaya angkut pada satu segmen pengiriman yang diberikan. |
| `pieces` | array | Buah catur beridentitas yang diberikan dan membentuk posisi lengkap pada papan berukuran terbatas. |
| `pitchRadius` | number | Jarak yang diberikan dari pusat pola pemasangan ke pusat setiap lubang. |
| `placements` | array | Komponen beserta posisi persisnya dalam setiap tata letak bahan stok atau susunan suaian nominal. |
| `plannedCount` | integer | Kuantitas bulat yang diharapkan menurut rencana yang diberikan. |
| `plannedLabel` | string | Nama kuantitas rencana atau kuantitas saat ini yang diberikan, ditampilkan di samping penandanya, seperti Rencana Mei. |
| `plannedValue` | number | Nilai anggaran kumulatif untuk pekerjaan yang dijadwalkan hingga tanggal pelaporan. |
| `platformDepth` | integer | Kedalaman platform persegi panjang yang diberikan sepanjang sumbu kedua. |
| `players` | array | Peserta beridentitas yang diberikan beserta referensi ke posisi yang dinyatakan boleh mereka tempati. |
| `people` | array | Orang yang diberikan sebagai masukan dan digambarkan dalam desain. |
| `period` | string | Periode penagihan suatu harga atau referensi persis ke periode pengamatan yang dinyatakan. |
| `periods` | array | Kolom waktu. |
| `periodCount` | integer | Jumlah bulat periode berdurasi sama yang diberikan sebagai rentang waktu suatu deret turunan. |
| `periodLabel` | string | Judul yang menamai hal yang dihitung oleh periode berurutan, seperti Tahun masa kerja. |
| `phases` | array | Rentang waktu pada lini masa. |
| `pillars` | array | Pilar suatu kerangka kerja. |
| `plan` | integer | Paket yang disorot. |
| `plates` | array | Butir yang terus digerakkan secara bersamaan, masing-masing digambarkan sebagai piring berputar dengan kemiringan yang menunjukkan nilai yang diberikan. |
| `platformLength` | integer | Panjang absolut platform dari titik asal di sebelah kiri yang dinyatakan. |
| `plans` | array | Paket harga. |
| `plugged` | boolean | Apakah kerugian yang diberikan telah dihentikan, digambarkan sebagai tambalan tanpa aliran keluar. |
| `points` | array | Frasa pendukung singkat yang tercantum di bawah suatu butir. |
| `pointsLabel` | string | Judul di atas `points` yang tercantum di bawah setiap sisi, seperti Butir yang belum selesai. |
| `ports` | array | Urutan tujuan pembongkaran muatan yang dinyatakan. |
| `positiveCount` | integer | Jumlah bulat hasil positif yang diketahui pada satu pengamatan atau skor yang diberikan. |
| `positiveLabel` | string | Nama yang diberikan untuk kelas positif yang diamati dalam klasifikasi biner. |
| `power` | number | Kebutuhan daya listrik yang diberikan dalam kW selama suatu interval beban. |
| `powerBudget` | number | Batas beban listrik yang dapat digunakan dalam watt. |
| `preference` | number | Hak prioritas likuidasi berdasarkan kontrak yang wajib dibayarkan kepada kelas ekuitas preferen sebelum pembagian kepada pemegang saham biasa. |
| `preferred` | object | Satu hasil yang diinginkan dan ditonjolkan di antara sejumlah alternatif, beserta judul dan deskripsinya. |
| `priceUnit` | string | Satuan mata uang bersama yang diberikan untuk harga dan biaya. |
| `probabilities` | array | Probabilitas yang diberikan sesuai urutan hasil terkait. Asumsi model dinyatakan secara terpisah dan tidak diverifikasi secara independen. |
| `probability` | number | Probabilitas hasil yang dinyatakan, dalam persentase. |
| `probe` | object | Posisi cakupan geometris yang diberikan dalam kerangka koordinat spasial yang dinyatakan. |
| `paths` | array | Rute geometris beridentitas yang diberikan dengan referensi persis ke titik-titik lintasan sesuai urutannya. |
| `polarizers` | array | Filter polarisasi ideal beridentitas yang diberikan sesuai urutan perambatan, dengan rotasi sumbu transmisi yang dinyatakan. |
| `postings` | array | Rincian lengkap sisi debit atau kredit yang diberikan dengan referensi persis ke entri jurnal dan akun buku besar. |
| `pins` | array | Pasangan pin bawah dan pin penggerak yang diberikan secara berurutan dalam silinder yang dimodelkan. |
| `priors` | array | Probabilitas prior beridentitas yang diberikan untuk satu proposisi biner yang dinyatakan. |
| `principal` | number | Jumlah pinjaman yang diberikan dalam satuan mata uang yang dinyatakan dan digunakan untuk menghitung jadwal pembayaran kembali. |
| `primer` | object | Subinterval RNA yang diberikan pada ujung lima prima yang dinyatakan untuk suatu untai anak. |
| `priority` | integer | Urutan prioritas ligan yang diberikan, dengan satu sebagai prioritas tertinggi dan empat terendah. Prioritas tidak pernah disimpulkan dari teks label. |
| `poles` | array | Tiga konsep setara pada sudut-sudut kerangka segitiga. |
| `position` | string | Letak suatu butir. |
| `positionUnit` | string | Satuan persis yang sama untuk posisi dan jarak yang diberikan. |
| `prefix` | string | Mata uang atau penanda di depan angka. |
| `preciseWithin` | number | Sebaran maksimum hasil pengamatan suatu kelompok di sekitar rata-ratanya yang masih dianggap presisi, diberikan dalam satuan bersama. |
| `preferenceModel` | string | Aturan preferensi sumber daya yang diberikan secara eksplisit dan diterapkan pada setiap pihak yang dinyatakan. |
| `primaryLabel` | string | Nama terjemahan kelompok aktivitas utama dalam rantai nilai, disertai judul blok yang telah diterjemahkan. |
| `primaryActivities` | array | Aktivitas utama dalam rantai nilai sesuai urutan aliran nilai, masing-masing dengan judul dan proporsi yang diberikan. |
| `price` | number or string | Harga berupa angka jika disajikan dalam grafik atau teks jika ditampilkan sesuai tulisan aslinya. |
| `process` | object | Transformasi yang menghubungkan sumber daya masukan dengan hasil keluaran. |
| `profiles` | array | Alternatif spasial bernama yang masing-masing memiliki bagian geometri tertentu dengan urutan yang tepat. |
| `progress` | number | Persentase penyelesaian yang diberikan pada titik pemeriksaan. |
| `progressPercent` | number | Tingkat penyelesaian persis seperti yang diberikan pada titik pemeriksaan, dalam poin persentase, dengan 1 berarti 1%. |
| `processLabel` | string | Judul di atas transformasi utama. |
| `product` | string | Identitas persis produk dalam pembelian yang diamati. |
| `products` | array | Deretan produk bernama yang ditempatkan dalam suatu ragam produk atau dipesan dalam kelipatan satu karton penuh. |
| `project` | string | Identitas persis proyek yang terkait dengan suatu arus kas. |
| `projectionLabel` | string | Nama proyeksi yang diminta untuk menerapkan laju rata-rata yang diberikan pada periode-periode berikutnya. |
| `producers` | array | Simpul yang mengirimkan aliran ke pusat. |
| `projects` | array | Proyek investasi modal yang saling bersaing dengan dasar penilaian yang sama. |
| `promotersLabel` | string | Nama terjemahan untuk kelompok promotor dalam Net Promoter Score, yaitu responden yang memberikan skor 9 atau 10. |
| `pros` | array | Poin yang mendukung. |
| `prosLabel` | string | Judul di atas poin yang mendukung. |
| `purchases` | array | Data hasil pengamatan tentang produk yang dibeli dalam setiap keranjang belanja. |
| `quadrant` | string | Kuadran tempat suatu item berada. |
| `quadrants` | array or object | Empat kuadran matriks. |
| `quantity` | integer | Jumlah unit utuh yang diberikan untuk konsumsi atau alokasi berdasarkan model penetapan harga atau alokasi unit tak terbagi yang dinyatakan. |
| `question` | string | Pertanyaan yang diajukan dalam suatu pemeriksaan. |
| `queue` | integer | Jumlah item dalam bilangan bulat yang diberikan untuk antrean sebelum suatu tahap dalam proses berurutan. |
| `quote` | string | Ucapan pembicara yang dikutip persis. |
| `quotedQuantity` | integer | Jumlah unit utuh yang diberikan dalam penawaran untuk baris faktur yang dicocokkan. |
| `quotedUnitPrice` | number | Harga penawaran per unit yang diberikan untuk baris faktur yang dicocokkan. |
| `quotes` | array | Kutipan beserta pembicara masing-masing. |
| `rampWidth` | integer | Lebar yang diberikan pada sumbu kedua, sama untuk semua bagian suatu bidang miring. |
| `ramps` | array | Besaran yang diberikan secara berurutan untuk aliran yang masuk ke atau keluar dari aliran utama yang sedang berlangsung, masing-masing dengan label, nilai, dan arah (masuk atau keluar). |
| `racks` | array | Lemari peralatan yang berjajar, masing-masing dengan nama, tinggi yang dapat digunakan dalam satuan rak, dan anggaran daya. |
| `rank` | integer | Posisi dalam pemeringkatan. |
| `ranking` | array | Referensi persis yang diberikan secara berurutan untuk menyatakan preferensi pada satu surat suara. |
| `rate` | string | Tingkat konversi antartahap corong sesuai tulisan aslinya. |
| `ratePercent` | number | Suku bunga per periode pembayaran yang diberikan dalam poin persentase, dengan 1 berarti 1%. |
| `rateLabel` | string | Judul yang menyebutkan proporsi yang dipertahankan setiap tahap dari tahap sebelumnya, berdasarkan hasil perhitungan yang dibulatkan, misalnya Dipertahankan dari tahap sebelumnya, dibulatkan. |
| `ratings` | array | Skor untuk satu kriteria. |
| `reachRadius` | number | Jarak jangkauan garis lurus pada bidang yang diberikan dari titik acuan fasilitas yang telah diidentifikasi. |
| `reasons` | array | Argumen yang diberikan untuk mendukung klaim yang sama, beserta bukti yang diidentifikasi secara persis. |
| `receivableDays` | number | Rata-rata jumlah hari sejak penjualan hingga pembayaran diterima dari pelanggan. |
| `receivedDate` | string | Tanggal kalender penerimaan yang diberikan sebagai awal hitung mundur. |
| `recordedDate` | string | Tanggal yang diberikan saat suatu peristiwa atau perubahan dicatat dalam register. |
| `relevantCount` | integer | Jumlah item relevan dalam bilangan bulat yang diberikan untuk kumpulan yang ditelusuri. |
| `recoveredCount` | integer | Jumlah anggota yang dikembalikan dan kemudian dinyatakan lolos setelah pengerjaan ulang. |
| `recovery` | array | Langkah setelah pemeriksaan percobaan ulang gagal. |
| `records` | array | Rekaman data beridentitas yang diberikan secara berurutan dan diteruskan melalui transformasi deterministik. |
| `recoveryPointTarget` | number | Target batas maksimum waktu dalam jam sebelum gangguan yang datanya berisiko hilang. |
| `recoveryTimeTarget` | number | Target waktu maksimum dalam jam untuk memulihkan tingkat layanan yang dinyatakan. |
| `referencePath` | array | Titik lintasan yang ditentukan secara persis dan berurutan pada rute acuan di antara titik awal dan akhir yang sama untuk semua rute. |
| `regions` | array | Area berbatas dan bernama dalam satu ruang bersama yang digunakan untuk mengaitkan hasil pengamatan dengan area masing-masing. |
| `relation` | string | Keterangan pada penghubung antara simpul dan sistem. |
| `relationKinds` | array | Jenis hubungan antaritem yang dinyatakan dan dirujuk secara persis oleh sisi graf, masing-masing dengan label dan nuansa warna opsional. |
| `releaseDate` | string | Hari kalender pertama masa dukungan untuk versi yang dinyatakan. |
| `remainingLabel` | string | Judul yang menyebutkan sisa berdasarkan hasil perhitungan, misalnya kapasitas yang belum digunakan atau pekerjaan yang belum selesai dalam suatu lingkup. |
| `sourceLabel` | string | Nama keseluruhan yang masuk ke suatu aliran sebelum cabang-cabang aliran keluar darinya. |
| `streams` | array | Besaran yang diberikan secara berurutan untuk aliran yang keluar di sepanjang aliran utama, masing-masing dengan label, nilai, dan arah. |
| `total` | integer or number | Jumlah total awal aliran yang diberikan sebagai acuan untuk menggambar bagian-bagiannya. |
| `towers` | array | Upaya yang diberikan dalam hitungan unit utuh, masing-masing digambarkan sebagai satu menara yang dibangun hingga mencapai jumlah aktual dibandingkan dengan jumlah yang direncanakan. |
| `upCount` | integer | Jumlah dalam bilangan bulat yang diberikan untuk perpindahan naik ke suatu tingkat dari tingkat tepat di bawahnya selama satu periode, misalnya promosi jabatan, sebagai padanan `inCount` untuk perpindahan masuk dari luar. |
| `upLabel` | string | Nama kategori yang diberikan untuk cabang aliran yang keluar ke atas dari aliran utama. |
| `removed` | array | Pekerjaan yang diberikan sebagai pekerjaan yang dikeluarkan saat rencana atau lingkup direvisi. |
| `reachedLabel` | string | Keterangan legenda untuk bagian yang dijangkau dan didapati berfungsi oleh rangkaian seri sebelum kegagalan pertama, misalnya Merespons. |
| `removedLabel` | string | Judul yang menyebutkan pekerjaan yang dikeluarkan dari rencana atau lingkup yang direvisi. |
| `repeatEvery` | integer | Interval positif yang diberikan antara waktu jatuh tempo suatu kegiatan rutin berulang. |
| `repeatLabel` | string | Aturan pengulangan yang diberikan untuk tahap berulang, misalnya frekuensi pengulangan atau kondisi yang mengakhirinya. |
| `repeatStage` | string | Judul persis satu-satunya tahap dalam proses linear yang berulang sebelum proses berlanjut. |
| `required` | integer | Jumlah orang yang dibutuhkan dalam suatu periode, diberikan dalam bilangan bulat dan dibandingkan dengan `count` orang yang hadir pada periode tersebut. |
| `requirements` | array | Pemeriksaan kesiapan yang diberikan dan dikaitkan dengan identitas tahap serta alur kerja secara persis. |
| `response` | string | Tanggapan yang diberikan atas keberatan atau sanggahan tertentu. |
| `responseScale` | number | Parameter skala pengeluaran pada kurva respons eksponensial. |
| `restrainingForces` | array | Faktor kualitatif yang diberikan secara eksplisit sebagai penghambat perubahan yang diusulkan. |
| `restsOn` | array | Nama persis bagian yang diberikan sebagai penopang suatu bagian dan berada tepat di bawahnya. |
| `responses` | array | Jumlah jawaban yang diberikan dalam bilangan bulat untuk setiap skor pada skala penilaian tetap, sesuai urutan skor. |
| `retained` | array | Pekerjaan yang diberikan sebagai pekerjaan yang dilanjutkan dari rencana atau lingkup sebelumnya ke versi revisinya. |
| `retention` | number | Jumlah yang diberikan sebagai tanggungan sendiri untuk setiap kejadian sebelum pertanggungan per kejadian diterapkan. |
| `retentionTiers` | array | Tingkatan jadwal penyimpanan yang diurutkan dari interval terkecil ke terbesar, masing-masing menyimpan sejumlah salinan sesuai bilangan bulat yang diberikan dengan jarak hari yang tetap antarsalinan. |
| `retainedLabel` | string | Judul yang menyebutkan pekerjaan yang dilanjutkan dalam rencana atau lingkup yang direvisi. |
| `retryLabel` | string | Label panah yang mengarah kembali ke langkah sebelumnya. |
| `retryTo` | string | `id` langkah yang dituju kembali saat percobaan ulang. |
| `residual` | object | Sel yang diberikan sebagai perkiraan posisi suatu entri setelah penanganan, berdasarkan `row` dan `column`. |
| `resources` | array | Sumber daya yang menanggung beban, masing-masing dengan beban saat ini yang diberikan dan kapasitas beban yang dapat ditanggungnya. |
| `result` | object | Hasil dari suku-suku suatu persamaan. |
| `reactance` | number | Komponen imajiner bertanda yang diberikan untuk impedansi beban listrik. |
| `revisions` | array | Nilai berturut-turut yang diberikan untuk satu target, mulai dari yang terlama, masing-masing dengan tanggal dan alasannya. Nilai terakhir adalah nilai yang berlaku saat ini. |
| `reference` | object | Seri pembanding yang diberikan dan ditampilkan berulang di samping setiap seri yang dibandingkan, misalnya rata-rata keseluruhan atau rencana. |
| `referenceLine` | object | Pembanding atau ambang batas yang diberikan dan digambarkan sebagai garis berlabel. Grafik dengan klasifikasi juga menyertakan label legenda untuk penanda yang berada tepat pada atau di bawah garis dan yang berada di atasnya. |
| `rejectedCount` | integer | Jumlah unit yang dikeluarkan dari kelompok yang tiba di titik pemeriksaan tertentu. |
| `receiptQuantity` | integer or number | Kuantitas yang diberikan sebagai jumlah yang diterima saat pengisian kembali persediaan. |
| `reorderPoint` | integer or number | Tingkat persediaan yang diberikan dalam model persediaan yang dinyatakan. Pesanan pengisian kembali dibuat saat persediaan mencapai tingkat tersebut atau kurang. |
| `referenceResistance` | number | Resistansi acuan listrik bernilai riil positif yang diberikan untuk menormalisasi impedansi beban. |
| `radius` | integer or number | Jari-jari lingkaran yang diberikan dari pusat yang dinyatakan, dalam satuan spasial bersama. |
| `recipients` | array | Penerima yang telah diidentifikasi beserta bobot relatif masing-masing, yang diberikan berdasarkan aturan alokasi yang dinyatakan. |
| `relationships` | array | Seluruh hubungan yang diberikan antara kebutuhan pelanggan dan karakteristik teknis dengan kekuatan hubungan yang diketahui. |
| `resistance` | number | Komponen riil yang diberikan untuk impedansi beban listrik. |
| `resizedSize` | object | Dimensi target yang diberikan untuk grafik sumber yang sama berdasarkan model pengubahan ukuran yang dinyatakan. |
| `returnedCount` | integer | Jumlah anggota kelompok awal yang dikirim untuk satu putaran pengerjaan ulang. |
| `revenue` | number | Pendapatan yang diakui sesuai periode dan mata uang yang dinyatakan, sebagaimana diberikan. |
| `reviewDates` | array | Tanggal pencatatan prakiraan pencapaian tonggak dalam urutan kronologis. |
| `reviewMonth` | integer | Bulan keberapa sejak awal saat jadwal agregat ditinjau. |
| `right` | object or integer or number | Sisi kanan atau jarak ke dalam dari batas kanan yang diberikan dalam satuan koordinat yang dinyatakan. |
| `rightLabel` | string | Nama sisi kedua atau sisi kanan dalam perbandingan berpasangan. |
| `rightSampleCount` | integer | Jumlah sampel yang diukur di sisi kanan satu segmen berpasangan. |
| `rightSuccessCount` | integer | Jumlah keberhasilan yang terukur di sisi kanan satu segmen berpasangan. |
| `rightSupport` | integer | Posisi horizontal penopang kanan relatif terhadap titik asal platform. |
| `riserCount` | integer | Jumlah kenaikan vertikal yang diberikan untuk satu rangkaian anak tangga lurus dan seragam yang dinyatakan. |
| `riserHeight` | integer or number | Tinggi vertikal yang diberikan untuk setiap kenaikan anak tangga yang seragam. |
| `ring` | integer | Cincin tempat suatu item berada. |
| `rings` | array | Cincin yang mengelilingi pusat atau pita konsentris yang melebar dari titik asal atau pusat. |
| `riskHolder` | string | Pihak yang menanggung risiko muatan selama perpindahan yang diberikan. |
| `role` | string | Fungsi kontekstual yang dinyatakan untuk seseorang, keadaan eksternal yang diberikan, atau komponen argumen. |
| `roomDepth` | integer | Kedalaman denah persegi panjang suatu ruangan yang diberikan dalam satuan panjang yang dinyatakan. |
| `roomWidth` | integer | Lebar denah persegi panjang suatu ruangan yang diberikan dalam satuan panjang yang dinyatakan. |
| `rotation` | integer or number | Rotasi bertanda yang diberikan berdasarkan satuan sudut dan konvensi orientasi yang dinyatakan secara eksplisit. |
| `roof` | object | Bagian atas yang menaungi pilar. |
| `rootLabel` | string | Nama ukuran investasi tersembunyi yang digambarkan sebagai kedalaman di bawah garis permukaan tanah, misalnya Modal yang diinvestasikan hingga saat ini. |
| `rootValue` | number | Investasi tersembunyi suatu tahap yang digambarkan sesuai skala sebagai kedalaman di bawah garis permukaan tanah di samping `value` yang terlihat untuk tahap tersebut. |
| `rounds` | array | Putaran berturut-turut melalui tahap berulang yang sama, sesuai urutan. |
| `roundLabels` | array | Satu judul untuk setiap babak dalam bagan sistem gugur, dari babak pertama hingga final. |
| `routeId` | string | Referensi persis ke rute bersambung bernama yang diberikan. |
| `routes` | array | Rute layanan atau rute fisik bernama yang diberikan dengan urutan bagian yang dipertahankan, atau rute alternatif yang terkait dengan tahap keandalan tertentu secara persis. |
| `routines` | array | Kegiatan berulang bernama beserta waktu jatuh tempo pertama dan interval pengulangan yang diberikan untuk masing-masing kegiatan. |
| `row` | integer or string | Baris sel berupa indeks berbasis nol atau identitas baris persis seperti yang diberikan, sesuai ketentuan kontrak. |
| `rotated` | boolean | Penempatan yang diberikan dengan rotasi seperempat putaran sehingga kedua dimensi bagian persegi panjang bertukar posisi. |
| `rowAxis` | string | Label sumbu baris. |
| `rows` | array | Baris dalam tabel atau kisi. |
| `ruleRegions` | array | Batas aturan berbentuk persegi panjang yang diberikan pada dua sumbu numerik yang dideklarasikan, dengan setiap aturan dievaluasi secara terpisah. |
| `runtimeVersion` | string | Referensi persis ke versi lingkungan eksekusi yang diberikan dalam kombinasi kompatibilitas simultan. |
| `runtimeVersions` | array | Label lengkap yang diberikan pada sumbu versi lingkungan eksekusi. |
| `satellites` | array | Item di sekitar pusat. |
| `scale` | string | Apakah grafik menggunakan tingkat atau skor untuk penilaian. |
| `scenarioName` | string | Referensi persis ke satu skenario yang diberikan. |
| `scopeId` | string | Referensi persis ke cakupan dalam pohon pewarisan pengaturan. |
| `scoreMax` | integer or number | Skor tertinggi yang mungkin dicapai. |
| `seats` | integer | Jumlah aktual kursi yang dialokasikan untuk satu meja dalam tata letak yang diberikan. |
| `secondOnly` | integer | Populasi yang hanya termasuk dalam himpunan kedua pada potret cakupan sesaat. |
| `selectedAdapter` | string | Versi persis adaptor yang dibandingkan di berbagai lingkungan eksekusi. |
| `selectedClient` | string | Versi persis klien yang dibandingkan di berbagai lingkungan eksekusi. |
| `selectedId` | string | Pengidentifikasi persis dari rekaman yang diberikan dan yang hubungan terukurnya ditonjolkan. |
| `selectedLabel` | string | Judul di atas pernyataan yang terkait dengan rekaman terpilih. |
| `serviceDepth` | number | Panjang proyeksi lurus zona servis ke arah luar dari satu sisi tapak yang diberikan sebagai masukan. |
| `settingId` | string | Referensi persis ke satu pengaturan yang diberikan. |
| `settings` | array | Pengaturan beridentitas beserta nilai bawaan yang diberikan pada cakupan akar. |
| `settlementUnit` | string | Nama persis mata uang domestik yang digunakan untuk membandingkan biaya penyelesaian transaksi. |
| `sharePercent` | number | Persentase satu bagian dari keseluruhan yang diberikan sebagai masukan, dengan 1 berarti 1%. |
| `shares` | integer | Jumlah unit utuh yang diberikan untuk kelas kepemilikan pemegang yang teridentifikasi. |
| `sizeUnit` | string | Satuan ukuran yang diberikan dan berlaku untuk semua item. |
| `shelf` | string | Label persis rak tempat penempatan sederet produk. |
| `shelves` | array | Tingkat rak secara berurutan dalam planogram ritel. |
| `sideSeats` | integer | Jumlah kursi di masing-masing dari dua blok samping dalam satu baris. |
| `slabThickness` | integer | Ketebalan vertikal yang diberikan untuk material yang digambar pada suatu penampang. |
| `slackLabel` | string | Istilah untuk hasil perhitungan lama penundaan yang dimungkinkan pada alur kerja paralel tanpa menggeser waktu selesai, seperti kelonggaran atau waktu ambang. |
| `spend` | number | Jumlah yang dibelanjakan dengan dasar moneter yang sama. |
| `spotRate` | number | Jumlah mata uang domestik per unit mata uang asing yang diberikan untuk satu skenario kurs spot. |
| `stack` | integer | Posisi tumpukan melintang dalam satu ruang muat, dengan penomoran mulai dari 1. |
| `stacks` | integer | Jumlah posisi tumpukan di sepanjang lebar satu ruang muat peti kemas. |
| `stops` | array | Tempat persinggahan secara berurutan dalam rencana perjalanan yang diberikan. |
| `strands` | array | Identitas berbeda yang diberikan untuk setiap untaian kepang yang bersambung, dalam urutan awal. |
| `sheet` | object | Dimensi awal lembaran datar dan satuan ruang bersama yang persis seperti yang diberikan. |
| `scores` | array | Skor kandidat. |
| `scenarios` | array | Kondisi operasi bernama atau deret prakiraan alternatif yang diberikan sesuai urutan deklarasinya. |
| `scope` | array | Target total kumulatif yang diberikan untuk akhir setiap periode grafik burn-up dan dapat berubah antarperiode. |
| `scopeLabel` | string | Judul yang menyebutkan target total kumulatif yang dituju oleh pekerjaan yang telah selesai pada grafik burn-up. |
| `samples` | array | Pengamatan numerik mentah beridentitas yang diberikan beserta keanggotaan kelompok yang persis. |
| `sampleSize` | integer | Jumlah pengamatan independen yang dievaluasi berdasarkan satu aturan pengambilan sampel penerimaan. |
| `section` | string | Bagian yang memuat suatu tugas. |
| `sections` | array | Bagian-bagian berurutan dalam dokumen atau profil fisik beserta tujuan, isi, atau geometri terukurnya. |
| `setupDuration` | integer or number | Durasi yang diberikan untuk setiap persiapan dalam model pekerjaan berulang yang dideklarasikan. |
| `segment` | integer | Segmen tetap yang disorot dalam suatu model bernama. |
| `segments` | array | Irisan diagram donat, sektor setara pada roda skematis, segmen kontribusi aditif atau komposisi pasangan jumlah dan nilai, atau segmen populasi tetap pada kurva adopsi. |
| `selectedIndex` | integer | Indeks keluaran diskret atau sampel cakupan yang diberikan dan yang perhitungannya disorot. |
| `sensitivities` | array | Masukan yang mengandung ketidakpastian dalam analisis sensitivitas satu variabel per pengujian, masing-masing beserta pengaturan rendah dan tinggi yang diuji serta hasilnya. |
| `series` | array | Deret nilai bernama pada grafik, dengan satu nilai per kategori. |
| `sequences` | array | Urutan simbol lengkap beridentitas yang diberikan beserta peran dan posisi relatif dalam sumber yang dideklarasikan. |
| `sequence` | string | Simbol berurutan persis seperti yang diberikan untuk satu urutan yang dideklarasikan. |
| `shearStress` | number | Komponen tegangan geser simetris bertanda yang diberikan sesuai konvensi bidang saling tegak lurus yang dideklarasikan. |
| `shearHeight` | integer | Ketinggian batas bersama antara silinder inti dan selubung yang diberikan, diukur dari garis dasar penopang anak kunci yang dideklarasikan. |
| `serviceId` | string | Referensi persis ke layanan yang diberikan. |
| `services` | array | Layanan yang digambarkan sebagai kartu atau diidentifikasi pada jalur gangguan layanan. |
| `sessionCount` | integer | Jumlah bulat sesi terukur yang dimulai dari bagian atas halaman. |
| `sets` | array | Himpunan bernama yang digambarkan sebagai batas keanggotaan atau baris keanggotaan berkunci. |
| `sides` | array | Sisi-sisi yang dibandingkan. |
| `sites` | array | Lokasi yang diberikan beserta letak dan atributnya, seperti volume terukur atau rentang waktu kerja dan selisih waktu terhadap UTC yang persis. |
| `side` | string | Pihak pemilik buah catur yang diberikan dalam posisi papan yang dideklarasikan, atau sisi tempat suatu item berada dalam perbandingan berpasangan. |
| `slopes` | array | Tempat penampungan yang isinya terus bertambah dan digambarkan sebagai lereng pada satu bukit, masing-masing dengan satu jumlah tambahan per periode dan kedalaman kritisnya. |
| `slots` | array | Slot waktu yang tersusun ke bawah di sisi kisi kalender. |
| `softLabel` | string | Judul yang menyebutkan unsur lunak dalam kerangka kerja yang membagi unsurnya menjadi kelompok keras dan lunak. |
| `solutions` | array | Usulan solusi yang diberikan dan dikaitkan dengan peluang yang ditentukan secara persis. |
| `species` | string | Identitas partikel yang didukung dan diberikan sebagai masukan. |
| `span` | object | Subrentang periode berurutan yang diberikan dalam bentuk nama persis `start` dan `end`. |
| `standingPercent` | integer | Persentase bilangan bulat yang diberikan untuk bagian item yang masih berdiri dibandingkan dengan kondisi utuhnya, dengan 100 berarti utuh. |
| `spins` | array | Okupansi spin konvensional yang diberikan untuk suatu orbital. |
| `spools` | array | Butir rincian yang digambarkan sebagai gulungan benang, masing-masing dengan jumlah awal dan jumlah tersisa yang diberikan. |
| `standard` | string | Standar, aturan, atau praktik bernama yang mempertahankan hasil perbaikan. |
| `stage` | string | Tahap tempat suatu item berada. |
| `stages` | array | Tahap-tahap proses, siklus, corong, atau perjalanan. |
| `stageNames` | array | Terjemahan judul yang diberikan untuk tahap-tahap tetap suatu kerangka kerja, sesuai urutan tahap. |
| `stations` | array | Stasiun perjalanan bernama yang diberikan dalam bentuk skematis, atau referensi persis ke stasiun sesuai urutan perjalanan di sepanjang rute. |
| `stackLabel` | string | Isi kumpulan yang ditelusuri dan digambarkan sebagai tumpukan jerami, seperti Pembayaran kartu yang diperiksa. |
| `stitchCount` | integer | Jumlah posisi jerat yang terpotong sebagaimana diberikan untuk setiap baris rajutan yang dideklarasikan. |
| `start` | integer or number or string | Awal rentang berupa tanggal sesuai penulisannya, batas numerik, atau indeks slot bilangan bulat. |
| `startCount` | integer | Jumlah unit awal yang tiba di titik pemeriksaan pertama dalam kohor tertutup. |
| `startLabel` | string | Nama titik awal rute, sebagai pasangan `outcome` yang dicapai rute tersebut. |
| `stateCode` | string | Kunci negara bagian dua huruf yang persis sesuai atlas geografis yang dideklarasikan. |
| `startMinute` | integer | Menit sejak tengah malam waktu setempat saat rentang waktu kerja berulang dimulai. |
| `startPercent` | number | Nilai awal batas yang diberikan dalam poin persentase, dengan 1 berarti 1%. |
| `states` | array | Keadaan yang dideklarasikan dalam mesin keadaan atau kohor klasifikasi berpasangan. |
| `stats` | array | Statistik pendukung. |
| `status` | string | Teks status. |
| `statusLabel` | string | Judul di atas kolom status. |
| `staves` | array | Faktor yang diberi skor dan digambarkan sebagai papan penyusun tong, masing-masing setinggi skornya, sehingga papan terpendek menentukan ketinggian isi yang dapat ditampung tong. |
| `steps` | array | Langkah-langkah proses. |
| `systems` | array | Sistem, sumber daya, atau tanggung jawab yang hak aksesnya dimiliki sejumlah orang, masing-masing beserta jumlah pemegang hak akses yang diberikan sebagai bilangan bulat. |
| `stones` | array | Batu hitam atau putih beridentitas yang diberikan pada titik persilangan yang ditentukan secara persis di papan lengkap berukuran terbatas. |
| `strategies` | array | Usulan tindakan beserta referensi persis ke faktor-faktor yang dipadukannya. |
| `safetyStock` | integer or number | Jumlah cadangan yang diberikan untuk dipertahankan saat penerimaan barang dalam model persediaan yang dideklarasikan. |
| `strengths` | object | Kuadran kekuatan. |
| `strings` | array | Seluruh senar alat musik secara berurutan dengan kondisi yang diberikan untuk setiap senar, yaitu ditekan, terbuka, atau diredam. |
| `submittedCount` | integer | Ukuran kohor awal yang memasuki proses peninjauan yang diberikan. |
| `sunElevation` | number | Sudut matahari yang diberikan dalam derajat di atas cakrawala pada bidang yang tegak lurus terhadap dinding. |
| `supplier` | string | Identitas persis pemasok yang sama di berbagai kategori pengeluaran. |
| `supplierId` | string | Referensi persis ke pemasok yang semula ditugaskan untuk suatu tugas. |
| `suppliers` | array | Pemasok beridentitas yang diberikan dalam model cakupan satu lawan satu yang dideklarasikan. |
| `supportedCombinations` | array | Daftar lengkap yang diberikan untuk kombinasi versi persis yang diizinkan secara bersamaan. |
| `swingLength` | integer | Jangkauan radial panel berengsel yang diberikan untuk rentang ayunan yang dideklarasikan. |
| `tables` | array | Meja pada koordinat yang ditentukan secara persis beserta tapak dan jumlah kursinya dalam tata letak ruangan yang dideklarasikan. |
| `taktSeconds` | number | Waktu produksi yang tersedia dalam detik per unit yang dibutuhkan. |
| `targetDate` | string | Tanggal sasaran yang diberikan untuk target tonggak pencapaian independen. |
| `tariffPeriods` | array | Interval waktu yang bersambung tanpa jeda dalam satu siklus harian beserta harga satuan persis seperti yang diberikan. |
| `thickness` | number | Ketebalan material atau kedalaman radial konstruksi yang diberikan dalam satuan ruang yang dideklarasikan. |
| `threshold` | integer | Nilai ambang numerik yang diberikan untuk menentukan batas distribusi atau persetujuan. |
| `timing` | object | Seluruh durasi waktu yang telah berlalu beserta satuan yang sama untuk semuanya. |
| `thresholds` | array | Batas kebijakan berurutan yang diberikan untuk mengklasifikasikan keadaan terukur. |
| `tiersHigh` | integer | Jumlah maksimum tingkat peti kemas yang dapat ditopang secara vertikal. |
| `time` | number | Waktu pengamatan atau kejadian pada garis waktu bersama yang dideklarasikan secara eksplisit. |
| `tooCheap` | number | Proporsi responden survei yang menganggap harga tertentu terlalu murah. |
| `tooExpensive` | number | Proporsi responden survei yang menganggap harga tertentu terlalu mahal. |
| `topHeight` | integer | Ketinggian bagian atas pajangan vertikal yang diberikan sebagai masukan. |
| `tradedUnits` | integer | Volume transaksi yang diberikan untuk satu sesi pasar yang diamati. |
| `transientRate` | number | Kontribusi bersih per kamar yang terjual untuk memenuhi permintaan tamu individual. |
| `turns` | integer | Jumlah putaran penuh yang diberikan dalam model geometris. |
| `variantCount` | integer | Jumlah total subjek yang diamati dalam kelompok varian pada suatu eksperimen. |
| `variantSuccesses` | integer | Konversi yang diamati dalam kelompok varian. |
| `versions` | array | Versi perangkat keras atau perangkat lunak yang diberikan beserta batas dukungan yang persis. |
| `verticalRise` | integer | Pertambahan ketinggian vertikal yang diberikan untuk satu bagian jalur landai. |
| `viewpoints` | array | Posisi pengamatan yang diberikan dalam penampang garis pandang. |
| `volatility` | number | Simpangan baku imbal hasil dalam persen untuk jangka waktu yang sama. |
| `volumeDivisor` | number | Volume paket per satuan massa volumetrik yang diberikan berdasarkan aturan pengiriman yang dideklarasikan. |
| `voteWeight` | integer | Bobot suara dalam bilangan bulat yang dikuasai oleh pemberi persetujuan yang disebutkan namanya. |
| `walkSeconds` | number | Waktu tempuh operator dalam detik setelah langkah saat ini. |
| `warpEnds` | array | Benang lungsin beridentitas yang tersusun secara berurutan dalam rancangan persilangan lokal yang diberikan. |
| `watts` | number | Beban listrik yang dideklarasikan untuk perencanaan dalam watt. |
| `weftPicks` | array | Lintasan benang pakan melintang beridentitas yang tersusun secara berurutan dalam rancangan persilangan lokal yang diberikan. |
| `subcauses` | array | Faktor yang berkontribusi satu tingkat di bawah suatu penyebab dalam analisis sebab-akibat, masing-masing menjelaskan mengapa penyebab tersebut terjadi. |
| `subject` | object | Hal yang dideskripsikan atau dinilai. |
| `subjectLabel` | string | Judul di atas subjek bersama. |
| `peerLabel` | string | Nama kelompok sejawat yang menjadi tolok ukur bagi suatu subjek. |
| `subtext` | string | Baris di bawah judul diagram. |
| `suffix` | string | Satuan atau orde besaran setelah angka. |
| `support` | string | Proses atau sistem internal yang mendukung penyampaian layanan pada suatu tahap perjalanan. |
| `supportEnd` | string | Tanggal akhir dukungan yang dinyatakan untuk suatu versi, tanpa menyertakan tanggal tersebut. |
| `supportLabel` | string | Terjemahan nama kelompok aktivitas pendukung dalam rantai nilai, yang diberikan bersama terjemahan judul blok. |
| `supports` | array | Sumber bernama yang menjadi tumpuan satu subjek, masing-masing dengan jumlah yang diberikan serta statusnya, yaitu masih tersedia, terancam, atau sudah hilang. |
| `supportActivities` | array | Aktivitas pendukung dalam rantai nilai, diurutkan dari atas tumpukan ke bawah, masing-masing dengan judul dan proporsi yang diberikan. |
| `symbols` | array | Definisi token literal atau referensi nonterminal opak dalam tata bahasa token, persis seperti yang diberikan. |
| `targetLabel` | string | Nama untuk nilai target atau rencana yang diberikan, misalnya di samping target pada alat ukur atau di atas kolom rencana. |
| `targetLevel` | string | Nama persis tingkat yang diberikan sebagai sasaran suatu item. |
| `targetPeriod` | string | Kategori persis yang diberikan sebagai batas waktu penyelesaian pekerjaan, ditandai melintasi grafik. |
| `system` | object | Sistem yang dibahas dalam diagram konteks. |
| `target` | integer or number | Besaran acuan yang diberikan untuk suatu nilai terukur. |
| `targetPercent` | number | Persentase target yang diberikan untuk suatu rentang waktu. Nilai JSON `99.9` berarti 99,9%. Selisihnya dari 100 merupakan batas toleransi. |
| `tieBreak` | string | Kebijakan eksplisit untuk menentukan prioritas jika sisa hasil perhitungan alokasi sama persis. |
| `teeth` | integer | Jumlah gigi sebenarnya yang diberikan untuk suatu roda gigi. |
| `tags` | array | Tag berbentuk kapsul pada suatu item. |
| `takeaways` | array | Poin penting bernomor. |
| `tasks` | array | Tugas dalam daftar periksa, matriks, atau jadwal, atau alur kerja bernama dengan perkiraan waktu selesai yang diberikan. |
| `terms` | array | Bagian-bagian ekspresi atau persamaan yang diberikan, sesuai urutan baca sumber. |
| `text` | string | Teks dalam sel atau catatan. |
| `thought` | string | Hal yang dipikirkan seseorang pada suatu tahap perjalanan. |
| `threats` | object | Kuadran ancaman. |
| `tier` | integer | Tingkat yang disorot. |
| `tierName` | string | Nama tingkat yang diberikan dalam jajaran penawaran yang mencakup penawaran tersebut. |
| `timeUnit` | string | Nama satuan waktu bersama untuk besaran dalam model temporal. |
| `timeToPlateau` | string | Waktu yang diberikan hingga suatu entri mencapai tingkat produktivitas yang berlaku umum, dipilih dari skala tetap. |
| `timeToPlateauLabel` | string | Terjemahan judul legenda waktu hingga mencapai fase stabil, yang diberikan bersama terjemahan nama tahap. |
| `timeReference` | string | Acuan koordinat waktu bersama yang diberikan untuk peristiwa terukur atau rentang pengamatan. |
| `timeRange` | object | Interval waktu yang diberikan, dipilih dalam sumbu waktu bersama yang dinyatakan. Awal dan akhir menggunakan koordinat numerik sumbu tersebut atau tanggal kalender yang persis. |
| `timers` | array | Interval pewaktu yang diberikan dan dikaitkan dengan referensi pesan yang persis. |
| `tiers` | array | Tingkat harga. |
| `tiles` | array | Bagian-bagian peta pohon dengan luas proporsional, masing-masing mencantumkan nama kelompoknya. |
| `title` | string | Judul kartu, blok, atau keseluruhan diagram. |
| `to` | string | Pengenal persis rekaman tujuan suatu relasi atau operasi yang dinyatakan. |
| `todayDoor` | integer | Nomor slot hitung mundur untuk hari ini, dimulai dari satu. |
| `toCardinality` | string | Jumlah entitas `to` yang terlibat dalam suatu hubungan. |
| `tone` | string | Warna semantik suatu item. |
| `topLeft` | string | Label kuadran kiri atas. |
| `topRight` | string | Label kuadran kanan atas. |
| `tools` | array | Kemampuan yang digambarkan sebagai perkakas pada satu alat multifungsi, masing-masing dibuka sesuai tingkat adopsi yang diberikan. |
| `topic` | string | Topik utama peta pikiran. |
| `topic` | string | Saluran tempat produsen menerbitkan pesan atau konsumen membaca pesan, ditampilkan pada garis penghubungnya. |
| `totalCount` | integer | Jumlah item yang diberikan dalam kumpulan yang ditelusuri, berupa bilangan bulat. |
| `totalLabel` | string | Label total hasil perhitungan. |
| `touchpoints` | array | Titik interaksi seseorang dengan produk pada suatu tahap perjalanan. |
| `tracks` | array | Jalur langkah yang sejajar. |
| `trackedCount` | integer | Jumlah anggota kelompok yang dilacak pada satu tingkat, diberikan dalam bilangan bulat. |
| `trackedLabel` | string | Nama kelompok yang proporsinya dilacak di berbagai tingkat. |
| `traits` | array | Karakteristik yang dicantumkan untuk suatu sisi. |
| `turn` | string | Pihak yang diberikan sebagai pemegang giliran melangkah pada posisi papan berhingga yang dinyatakan. |
| `turnLabel` | string | Judul yang menyebutkan `turn` yang diberikan, yaitu pihak yang waktunya sedang berjalan atau yang kini mendapat giliran melangkah, misalnya Giliran mereka. |
| `transitions` | array | Perpindahan antarstatus, masing-masing dari satu ID status yang persis ke ID status lain yang persis, beserta jumlah untuk kohor yang dipadankan. |
| `unalignedLabel` | string | Arti tanda yang tidak selaras, ditampilkan sebagai keterangan dalam legenda, misalnya Tidak selaras dalam bahasa permintaan. |
| `unavailable` | integer | Jumlah satuan utuh dari `capacity` anggota yang diberikan sebagai kapasitas yang tidak dapat digunakan selama periode tersebut, misalnya hari cuti. |
| `unavailableLabel` | string | Judul yang menyebutkan satuan kapasitas yang tidak dapat digunakan, misalnya Cuti. |
| `uncapturedLabel` | string | Keterangan untuk jumlah pengamatan di bawah harga atau ambang terendah yang diberikan dan tidak tercakup dalam tingkat mana pun, misalnya Di luar jangkauan harga. |
| `unknownLabel` | string | Label tampilan untuk pengamatan yang tidak tersedia atau tidak ditentukan, dibedakan dari nilai yang diketahui nol. |
| `unions` | array | Pasangan orang tua yang diberikan beserta daftar anak yang tepat untuk setiap pasangan. |
| `unit` | string | Satuan nilai. |
| `uniformLoad` | number | Besar beban positif yang diberikan dan bekerja secara merata di sepanjang bentang yang dimodelkan. |
| `unitDuration` | integer or number | Durasi pemrosesan yang diberikan per satuan utuh dalam model kerja yang dinyatakan. |
| `unitValue` | number | Jumlah yang diberikan untuk mewakili satu penanda satuan yang dihitung (keping, token, atau blok), dengan awalan dan orde besaran yang sama dengan nilai-nilai yang habis dibagi jumlah tersebut. |
| `utilizationLabel` | string | Judul untuk proporsi kapasitas yang diberikan yang sedang digunakan atau aktif, setelah dihitung dan dibulatkan, misalnya Beroperasi, dibulatkan. |
| `unitPrice` | integer or number | Nominal nonnegatif yang diberikan sebagai biaya per satuan dalam suatu rentang penggunaan atau model biaya linear. |
| `variableCost` | integer | Biaya variabel nonnegatif per satuan yang diberikan dalam bilangan bulat subunit mata uang untuk model biaya yang dinyatakan. |
| `value` | integer or number or string | Besaran berupa angka atau jumlah satuan utuh jika digambar sesuai skala, atau teks jika ditampilkan sesuai tulisan aslinya. |
| `viewportHeight` | integer | Tinggi awal area pandang yang diberikan dalam piksel untuk bagian halaman yang terlihat sebelum digulir. |
| `valueLabel` | string | Judul di atas nilai, misalnya besaran yang diwakili ukuran gelembung atau rentang aktual suatu prakiraan. |
| `values` | array | Satu nilai per kolom, opsi, kategori, atau sampel berindeks. |
| `variables` | array | Definisi masukan Boolean sesuai urutan yang diberikan. |
| `verdict` | string | Kesimpulan suatu penilaian. |
| `vertices` | array | Titik sudut poligon datar sesuai urutan yang diberikan dalam kerangka koordinat yang dinyatakan. |
| `via` | string | Cara permintaan mencapai suatu simpul dari simpul sebelumnya, berupa protokol atau waktu yang ditampilkan pada garis penghubungnya. |
| `vitalStatus` | string | Status hidup atau meninggal yang diberikan untuk seseorang, terlepas dari ada tidaknya tanggal yang tidak diketahui. |
| `wait` | integer or number | Waktu tunggu yang diberikan antara akhir aktivitas sebelumnya dan awal aktivitas ini, dalam satuan yang sama untuk semua aktivitas. |
| `wholeLabel` | string | Judul yang menyebutkan jumlah keseluruhan yang diberikan dan digambarkan sebagai pembanding bagi jumlah yang lebih kecil, misalnya Semua sumber data. |
| `weakPeriod` | string | Nama persis periode yang diberikan dengan lapisan tambahan yang rapuh, ditandai di dalam akumulasi. |
| `weaknesses` | object | Kuadran kelemahan. |
| `weight` | integer | Persentase kontribusi suatu kriteria terhadap total tertimbang, diberikan dalam bilangan bulat. |
| `weights` | array | Besaran bernama yang ditempatkan pada posisi yang diberikan di bidang dua sumbu, masing-masing menarik titik pusat tertimbang hasil perhitungan sebanding dengan nilainya. |
| `weekdays` | array | Tujuh nama tampilan hari yang diberikan dalam urutan Senin hingga Minggu. |
| `weekdayIndex` | integer | Indeks dari nol hingga enam, keduanya termasuk, dalam urutan Senin hingga Minggu yang dinyatakan. |
| `words` | array | Setiap kemunculan kata persis seperti yang diberikan, sesuai urutan sumber. Peran gramatikal dan referensi pertautan yang dinyatakan hanya disertakan jika model menggunakannya. |
| `winner` | string | Referensi persis ke peserta untuk hasil pertandingan yang diberikan. |
| `winnerScore` | string | Hasil pemenang yang diberikan untuk satu pertandingan, ditampilkan sesuai tulisan aslinya. |
| `workingDaysDue` | integer | Jumlah hari yang memenuhi syarat untuk dihitung setelah penerimaan, sesuai masukan yang diberikan. |
| `workingWeekdays` | array | Nomor urut hari dalam seminggu yang diberikan sebagai hari yang biasanya dihitung sebagai hari kerja dalam kalender. |
| `workstreamId` | string | Referensi persis ke alur kerja yang diberikan. |
| `x` | integer or number or string | Komponen posisi atau perpindahan pada sumbu horizontal, berupa tingkat bernama atau angka jika digambar sesuai skala. |
| `voltage` | integer or number | Beda potensial listrik yang diberikan dalam satuan volt yang dinyatakan. |
| `width` | integer or number | Bentang horizontal yang diberikan untuk bentuk spasial atau kotak baris hasil perenderan, dalam satuan koordinat yang dinyatakan. |
| `workstreams` | array | Rangkaian pekerjaan paralel yang masing-masing memiliki pengenal dan jadwal yang diberikan untuk melalui lokasi secara berurutan. |
| `xLower` | integer | Batas bawah horizontal yang diberikan untuk wilayah berlakunya aturan pada bidang dua sumbu. |
| `xUpper` | integer | Batas atas horizontal yang diberikan untuk wilayah berlakunya aturan pada bidang dua sumbu. |
| `yearIndex` | integer | Nomor tahun yang telah berlalu sejak tanggal investasi, dimulai dari satu. |
| `yLower` | integer | Batas bawah vertikal yang diberikan untuk wilayah berlakunya aturan pada bidang dua sumbu. |
| `yUpper` | integer | Batas atas vertikal yang diberikan untuk wilayah berlakunya aturan pada bidang dua sumbu. |
| `zIndex` | integer | Tingkat tumpukan CSS yang diberikan sebagai bilangan bulat selain auto dalam konteks penumpukan induk kotak yang diposisikan. |
| `treadDepth` | integer or number | Jarak mendatar yang diberikan untuk setiap pijakan dalam rangkaian anak tangga yang dinyatakan. |
| `top` | integer or number | Jarak ke dalam yang diberikan dari batas atas sumber, dalam satuan koordinat yang dinyatakan. |
| `waypoints` | array | Koordinat spasial berpengénal yang diberikan, atau referensi persis ke koordinat tersebut secara berurutan sesuai kontrak rute yang dinyatakan. |
| `xAxis` | object | Sumbu horizontal. |
| `xReversed` | boolean | Nilai sumbu horizontal meningkat ke arah kiri, seperti pada matriks pertumbuhan dan pangsa pasar klasik. Data dan maknanya tetap sama. |
| `xSplit` | number | Titik potong garis pemisah dengan sumbu horizontal, dalam nilai numerik sumbu tersebut. |
| `y` | integer or number or string | Komponen posisi atau perpindahan pada sumbu vertikal, berupa tingkat bernama atau angka jika digambar sesuai skala. |
| `yAxis` | object | Sumbu vertikal. |
| `zones` | array | Rentang bernama yang diberikan dan diarsir pada skala numerik. |
| `zone` | object | Satu rentang yang diberikan sebagai rentang ideal pada skala numerik, tidak terlalu rendah maupun terlalu tinggi, beserta label serta batas `start` dan `end`. |
| `ySplit` | number | Titik potong garis pemisah dengan sumbu vertikal, dalam nilai numerik sumbu tersebut. |
| `lowerQuartile` | number | Persentil ke-25 yang diberikan untuk suatu distribusi. |
| `median` | number | Nilai tengah yang diberikan untuk suatu distribusi. |
| `upperQuartile` | number | Persentil ke-75 yang diberikan untuk suatu distribusi. |
| `upperMultiple` | number | Nilai tertinggi yang diberikan untuk rentang estimasi pada suatu tonggak pencapaian, dinyatakan sebagai kelipatan nilai akhir atau nilai acuan. |
| `lowerMultiple` | number | Nilai terendah yang diberikan untuk rentang estimasi pada suatu tonggak pencapaian, dinyatakan sebagai kelipatan nilai akhir atau nilai acuan. |
| `estimateMultiple` | number | Estimasi yang diberikan untuk suatu tonggak pencapaian, dibuat saat tonggak tersebut tercapai dan dinyatakan sebagai kelipatan nilai akhir atau nilai acuan. |
| `conditions` | array | Nama kondisi boolean secara berurutan. |
| `rules` | array | Kasus keputusan yang tidak tumpang tindih, masing-masing dengan pengujian dan tindakan yang diberikan. |
| `tests` | array | Satu persyaratan ya/tidak/bebas untuk setiap kondisi boolean sesuai urutan. |
| `sources` | array | Nama sumber aliran terukur secara berurutan. |
| `destinations` | array | Nama tujuan aliran terukur secara berurutan. |
| `year` | string | Tahun suatu entri. |
| `roles` | array | Peran tanggung jawab bernama dalam matriks RACI. |
| `assignments` | array | Huruf tanggung jawab yang diberikan sesuai urutan peran yang dideklarasikan, atau keluaran Boolean yang diberikan untuk kombinasi bit masukan yang persis ditentukan. |
| `operator` | string | Satu operasi yang diberikan, berupa gerbang Boolean atau cara simpul pohon faktor pendorong menggabungkan faktor-faktornya (kali, tambah, kurang, bagi, atau tanpa operasi untuk simpul daun). |
| `outputLabel` | string | Nama keluaran hasil perhitungan gerbang Boolean. |
| `axes` | array | Dimensi numerik berurutan beserta skala yang diberikan untuk masing-masing dimensi. |
| `driving` | array | Gaya yang diberikan yang mendukung perubahan yang dinyatakan. |
| `restraining` | array | Gaya yang diberikan yang menentang perubahan yang dinyatakan. |
| `drivingLabel` | string | Judul sisi yang memuat gaya pendukung perubahan yang dinyatakan. |
| `restrainingLabel` | string | Judul sisi yang memuat gaya penentang perubahan yang dinyatakan. |
| `strength` | integer | Kekuatan gaya atau hubungan yang diberikan sebagai bilangan bulat pada skala ordinal yang dideklarasikan. |
| `strengthLevels` | array | Nama tingkat kekuatan ordinal yang diberikan, diurutkan dari yang terlemah. |
| `placed` | boolean | Apakah bagian yang diberikan dari suatu keseluruhan sudah berada di tempatnya atau masih hilang. |
| `placedLabel` | string | Nama status bagian yang sudah berada di tempatnya, ditampilkan dalam legenda. |
| `missingLabel` | string | Nama status bagian yang hilang, ditampilkan dalam legenda. |
| `placedCount` | integer | Jumlah item dalam suatu kelompok yang sudah berada di tempatnya, diberikan sebagai bilangan bulat. |
| `missingCount` | integer | Jumlah item dalam suatu kelompok yang masih hilang, diberikan sebagai bilangan bulat. |
| `missed` | integer | Jumlah item dalam suatu kelompok yang tertinggal saat batas waktu tercapai, diberikan sebagai bilangan bulat. |
| `missedLabel` | string | Nama status item yang tertinggal saat batas waktu tercapai, seperti Ketinggalan kapal. |
| `shipped` | integer | Jumlah item dalam suatu kelompok yang memenuhi batas waktu, diberikan sebagai bilangan bulat. |
| `shippedLabel` | string | Nama status item yang memenuhi batas waktu, seperti Termasuk dalam rilis. |
| `doneLabel` | string | Nama status langkah yang sudah selesai, ditampilkan dalam legenda. |
| `pendingLabel` | string | Nama status langkah yang masih belum selesai, ditampilkan dalam legenda. |
| `currentMember` | string | Nama persis anggota yang diberikan yang kini mendapat giliran dalam rotasi. |
| `availableLabel` | string | Nama status anggota yang siap mengambil giliran, ditampilkan dalam legenda. |
| `awayLabel` | string | Nama status anggota yang tidak hadir saat mendapat giliran, ditampilkan dalam legenda. |
| `threat` | string | Bahaya yang diberikan yang mulai menghadapi serangkaian pertahanan. |
| `loss` | string | Dampak merugikan yang diberikan yang timbul setelah bahaya melewati semua pertahanan. |
| `lostLabel` | string | Judul untuk unit yang tersisih di antara tahapan corong dan dikumpulkan di satu tempat, seperti Tersaring keluar atau Tidak direkrut. |
| `lossAmount` | number | Nilai kerugian dalam satuan uang atau satuan sebanding yang diberikan untuk satu kejadian. |
| `hazard` | object | Sumber potensi bahaya yang diberikan dalam analisis dasi kupu-kupu. |
| `topEvent` | object | Peristiwa hilangnya kendali atas bahaya yang diberikan, terpisah dari konsekuensi akhirnya. |
| `consequences` | array | Potensi hasil yang diberikan dari peristiwa hilangnya kendali. |
| `barriers` | array | Langkah pengendalian untuk pencegahan atau pemulihan yang diberikan dan ditetapkan pada jalur penyebab atau konsekuensi yang persis ditentukan. |
| `path` | string | Pengenal persis jalur penyebab atau konsekuensi tempat suatu penghalang berada. |
| `times` | array | Batas waktu yang diberikan dalam urutan naik ketat. Setiap pasangan batas yang bersebelahan menentukan satu interval pengamatan sinyal. |
| `trajectories` | array | Lintasan lengkap kohor yang diberikan melalui setiap tahap bernama, dengan keanggotaan simpul dan jumlah yang dipertahankan secara persis sepanjang lintasan. |
| `vectors` | array | Komponen Kartesius bernama dan bertanda yang diberikan untuk satu besaran yang sama, digambar dengan satu skala Euklides. |
| `flows` | array | Perpindahan material yang diberikan antara stok akumulasi dan batas model yang dinyatakan secara eksplisit, masing-masing dikenali melalui katup pengatur lajunya. |
| `polarity` | string | Pengaruh kausal positif atau negatif yang diberikan. Saat sumber berubah, sasaran berubah searah atau berlawanan arah dengan sumber, sementara pengaruh lainnya tetap. |
| `windowSize` | integer | Jumlah pengamatan berurutan yang diberikan untuk perhitungan yang menggunakan pengamatan terkini dan sebelumnya. |
| `window` | string | Cakupan pengamatan atau rentang waktu yang diberikan dan berlaku bersama untuk pertukaran terukur antarrekan setara. |
| `windowDays` | integer | Durasi rentang waktu berlakunya sasaran atau jatah, diberikan dalam jumlah hari bulat. |
| `terminals` | array | Titik ujung listrik bernama yang diberikan untuk jaringan resistor. |
| `triangles` | array | Keanggotaan segitiga dalam jaring yang diberikan, masing-masing berisi tiga referensi simpul yang persis ditentukan. |
| `resistors` | array | Komponen berpengidentifikasi dengan resistansi positif yang diberikan beserta peran jaringan yang dideklarasikan sebagai peran yang didukung masing-masing komponen. |
| `focalLength` | integer or number | Jarak fokus atau jarak ke bidang proyeksi yang diberikan dalam model optik ideal yang dideklarasikan dengan satuan panjang yang sama. |
| `objectDistance` | number | Jarak benda yang diberikan dari bidang optik lensa tipis ideal. |
| `objectHeight` | number | Tinggi benda di atas sumbu optik yang diberikan dalam satuan panjang yang digunakan bersama dalam model lensa. |
| `exons` | array | Interval ekson genomik yang diberikan, atau referensi berurutan suatu transkrip yang diberikan dan merujuk secara persis ke interval tersebut. |
| `transcripts` | array | Isoform lengkap yang diberikan dengan keanggotaan dan urutan ekson yang persis ditentukan. |
| `strand` | string | Arah transkripsi genomik yang diberikan, positif atau negatif, dalam konvensi koordinat yang dideklarasikan secara eksplisit. |
| `pressure` | integer or number | Tekanan keadaan termodinamika yang diberikan. |
| `pressureUnit` | string | Satuan tekanan keadaan persis seperti yang dideklarasikan. |
| `volume` | integer or number | Volume fisik yang diberikan. |
| `volumeUnit` | string | Satuan volume fisik persis seperti yang dideklarasikan. |
| `compressionRatio` | integer or number | Rasio volume awal gas terhadap volume akhirnya selama kompresi yang diberikan. |
| `heatPressureRatio` | integer or number | Rasio tekanan sesudah dan sebelum penambahan kalor pada volume konstan yang dideklarasikan, sesuai nilai yang diberikan. |
| `policies` | array | Fragmen kebijakan proses alternatif yang diberikan. |
| `activity` | object | Satu tugas aktif yang diberikan. |
| `completion` | object | Tugas lanjutan normal yang diberikan. |
| `handler` | object | Tugas penanganan peristiwa bersyarat yang diberikan. |
| `cancelActivity` | boolean | Apakah peristiwa yang dideklarasikan sebagai terlampir pada suatu aktivitas menghentikan aktivitas tersebut. |
| `pallet` | object | Area tumpuan persegi panjang yang diberikan dan dapat digunakan. |
| `cartons` | array | Kemasan persegi panjang satu lapis berpengidentifikasi yang diberikan beserta dimensi asli, posisi pada bidang, dan orientasinya. |
| `parameter` | number | Parameter tak berdimensi yang diberikan untuk konstruksi kurva yang dideklarasikan. |
| `samplingRate` | integer or number | Jumlah sampel yang seragam per satuan waktu sesuai nilai yang diberikan. |
| `frequency` | integer or number | Jumlah siklus per satuan waktu yang diberikan. |
| `signals` | array | Model sinyal analitik berpengidentifikasi yang diberikan. |
| `density` | integer or number | Massa per satuan volume yang diberikan untuk material homogen yang dideklarasikan. |
| `densityUnit` | string | Satuan massa per volume persis seperti yang dideklarasikan. |
| `baseline` | integer or number | Jarak antara pusat optik kamera yang diberikan dalam model stereo yang dideklarasikan. |
| `backlog` | object | Tahap yang diberikan tempat item menunggu sebelum melewati kendala, mencakup label tahap dan jumlah item yang menunggu dalam bilangan bulat. |
| `constraint` | object | Kendala yang diberikan yang dilalui antrean, mencakup label kendala dan kapasitasnya per satuan waktu yang dideklarasikan. |
| `passed` | object | Tahap yang diberikan yang dicapai item setelah melewati kendala, mencakup label tahap dan jumlah item yang telah melewati kendala dalam bilangan bulat. |
| `closed` | boolean | Apakah saluran yang diberikan saat ini tidak mengalirkan apa pun sehingga tidak memiliki laju aliran. |
| `tubes` | array | Wadah dalam satu rak, masing-masing diisi hingga nilai yang diberikan relatif terhadap targetnya sendiri. |
| `concluded` | boolean | Apakah uji coba atau program yang diberikan sudah berakhir atau masih berjalan. |
| `concludedLabel` | string | Nama status berakhir sesuai istilah dalam permintaan, diberikan jika ada item yang sudah berakhir. |
| `controls` | array | Pengaman bernama yang menopang satu subjek, masing-masing disertai keterangan apakah masih utuh atau sudah terputus. |

## Opsi

| Nama | Tipe | Arti |
| --- | --- | --- |
| `accent` | color | Satu-satunya warna aksen, yang ditentukan oleh tema. |
| `accents` | colors | Satu warna aksen per sisi atau seri, yang ditentukan oleh tema. |
| `alignment` | choice | Pengaturan bersama untuk perataan teks. |
| `avatarShape` | choice | Pengaturan bersama untuk bentuk avatar. |
| `borderWeight` | choice | Pengaturan bersama untuk ketebalan garis tepi kartu. |
| `cardFill` | choice | Pengaturan bersama untuk isian kartu. |
| `cardShape` | choice | Pengaturan bersama untuk radius sudut kartu. |
| `colors` | choice | Pengaturan bersama untuk satu warna aksen atau satu warna per item. |
| `columns` | number | Pengaturan bersama untuk jumlah kolom kisi. |
| `finish` | choice | Pengaturan bersama untuk material. |
| `iconPaint` | choice | Pengaturan bersama untuk isian ikon. |
| `iconShape` | choice | Pengaturan bersama untuk bentuk lencana ikon. |
| `iconShell` | boolean | Pengaturan bersama untuk alas putih di sekeliling lencana ikon. |
| `iconSize` | choice | Pengaturan bersama untuk ukuran lencana ikon. |
| `lineStyle` | choice | Pengaturan bersama untuk pola garis putus-putus pada penghubung. |
| `lineWeight` | choice | Pengaturan bersama untuk ketebalan garis. |
| `markerKind` | choice | Pengaturan bersama untuk penanda tonggak pencapaian. |
| `markerSize` | choice | Pengaturan bersama untuk ukuran penanda tonggak pencapaian. |
| `palette` | colors | Pengaturan bersama untuk palet gaya. |
| `shadow` | choice | Pengaturan bersama untuk bayangan kartu. |
| `spacing` | choice | Pengaturan bersama untuk jarak antar elemen. |
| `totals` | boolean | Apakah total hasil perhitungan ditampilkan. |
| `typography` | choice | Pengaturan bersama untuk skala tipografi. |
