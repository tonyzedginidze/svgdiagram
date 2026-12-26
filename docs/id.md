# Menggambar diagram dengan SVG Diagram

[English](../README.md) · [简体中文](./zh-Hans.md) · [Deutsch](./de.md) · [Español](./es.md) · [Français](./fr.md) · [Português (Brasil)](./pt-BR.md) · [日本語](./ja.md) · **Bahasa Indonesia** · [繁體中文](./zh-Hant.md) · [Tiếng Việt](./vi.md) · [한국어](./ko.md) · [Italiano](./it.md) · [Nederlands](./nl.md) · [Türkçe](./tr.md) · [Polski](./pl.md)

[Dokumentasi API](https://docs.svgdiagram.ai/id/templates/) · [Lisensi](../LICENSE) · [Kontribusi](./id/contributing.md) · [Nama kolom dan opsi](./id/vocabulary.md)

**1.073 templat SVG dalam 27 kategori.** Agen AI Anda memilih tata letak dan menyediakan data JSON. Mesin perender lokal membuat diagram vektor mandiri dengan fon tersemat.

[Mengapa memilih SVG Diagram?](#mengapa-memilih-svg-diagram) · [Membuat SVG secara lokal](#membuat-svg-secara-lokal) · [Bahasa dan contoh](#bahasa-dan-contoh) · [Galeri templat](#galeri-templat) · [Menyiapkan MCP](#menyiapkan-mcp) · [Keterampilan agen](#keterampilan-agen) · [CLI](#cli) · [JavaScript SDK](#javascript-sdk) · [Kontribusi](#kontribusi) · [Editor web dan integrasi](#editor-web-dan-integrasi) · [Lisensi](#lisensi)

## Mengapa memilih SVG Diagram?

Agen pemrograman dapat membaca repositori dan menjelaskan arsitektur proyek Anda. Saat menulis SVG secara manual atau menyiapkan [diagram Mermaid](https://svgdiagram.ai/id/agents#difference-title) untuk diterbitkan, Anda juga perlu mengatur posisi, jarak, dan pemenggalan baris. SVG Diagram mengukur setiap label dengan fon yang benar-benar digunakan, lalu menempatkannya secara otomatis. Konten dan pengaturan yang sama menghasilkan diagram yang sama.

- Pilihan **templat** mencakup arsitektur sistem, tampilan isometrik, diagram alir, lini masa, peta jalan, matriks, grafik, corong, siklus, bagan organisasi, peta pikiran, perbandingan, diagram anatomi, dan peta geografis.
- Setelah dipasang, CLI, server MCP dengan stdio, keterampilan agen, dan SDK JavaScript berjalan **secara lokal**. Proses perenderan tidak memerlukan koneksi jaringan, kunci API, atau peramban tanpa antarmuka grafis.
- Mesin perender mengukur teks dengan **Inter, Source Sans 3, Archivo, atau Barlow Condensed** dan hanya menyematkan glif yang digunakan dalam format WOFF2. Pilih ikon Tabler atau logo merek asli dari koleksi `thesvg-color`.
- Pilih gaya `clean`, `mono`, atau `color` dalam mode terang atau gelap. Anda dapat menetapkan palet warna dengan kode heksadesimal dan mengekspor diagram dengan latar belakang transparan.

Lebih suka menggunakan peramban? [Telusuri templat, edit, lalu unduh SVG atau PNG](https://svgdiagram.ai/id) secara gratis tanpa akun atau instalasi.

## Membuat SVG secara lokal

Coba analisis SWOT Brightside, perusahaan rintisan yang menjual paket bahan siap masak. Ganti salah satu kekuatan dengan hasil pengamatan Anda, lalu bandingkan kekuatan, kelemahan, peluang, dan ancamannya.

[Edit contoh ini](https://svgdiagram.ai/id/edit/swot-quadrant-letter-badges-bullets) · [Semua templat](https://svgdiagram.ai/id/templates) · [Unduh semua contoh dalam satu berkas ZIP](https://svgdiagram.ai/rest/v1/designs/pack.zip?language=id)

<a href="https://svgdiagram.ai/id/edit/swot-quadrant-letter-badges-bullets"><img src="https://svgdiagram.ai/examples/id/swot-quadrant-letter-badges-bullets.webp" width="460" alt="Matriks SWOT memperlihatkan kekuatan, kelemahan, peluang, dan ancaman bagi Brightside." /></a>

Gunakan **Node.js 22 atau yang lebih baru** untuk instalasi. Mesin perender juga berjalan di Node.js 20.6 atau yang lebih baru dan Bun. Saat npm memeriksa versi lingkungan eksekusi secara ketat, salah satu dependensi memerlukan Node.js 22.

Pasang rilis multibahasa di direktori tempat Anda akan menjalankan CLI atau mengimpor SDK. Coba pencarian lokal, lalu simpan analisis SWOT dalam format JSON dan SVG.

Opsi `--allow-remote=root` mengizinkan npm mengambil dependensi langsung yang ditentukan melalui URL untuk perintah ini. Periksa dahulu URL dalam proyek Anda. Di npm 12, gunakan `npm ci --allow-remote=root` untuk instalasi bersih berdasarkan berkas pengunci versi.

```bash
npm install --allow-remote=root https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz
npx svgdiagram-ai search "Diagram alir" --language id
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language id --example > brightside.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language id --parameters brightside.json --out brightside.svg
```

Buka `brightside.svg` di peramban. Ubah `strengths.points[0]` dalam `brightside.json`, simpan berkas dengan pengodean UTF-8, lalu ulangi perintah terakhir. Dengan `--example`, Anda hanya mendapatkan datanya. Tanpa opsi itu, `design` juga menampilkan `parameterSchema`, batas setiap kolom, panduan penulisan, dan opsi templat.

## Bahasa dan contoh

Setiap templat memiliki judul, pratinjau, contoh yang dapat diedit, dan berkas SVG untuk diunduh dalam 15 bahasa. Anda dapat mencari dalam bahasa mana pun di bawah ini.

| Bahasa | Kode |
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

- Gunakan `--language id` di CLI dan `language: "id"` di SDK atau MCP. Gunakan kode bahasa yang sama saat mencari, mengambil detail templat, dan merender. SDK mengekspor `DIAGRAM_LANGUAGES`, `LANGUAGE_TAGS`, dan `LOCALIZED_DESIGNS`.
- Di `design.options`, tampilkan `option.label` untuk setiap opsi dan `option.choiceLabels?.[value] ?? value` untuk setiap pilihan. Saat merender, kirim kunci asli dan nilai yang tercantum di `choices`.
- Bahasa menentukan teks katalog, contoh, label bawaan, format tanggal dan angka, serta bentuk glif regional. Teks Anda tetap dalam bahasa aslinya. Pertahankan kunci JSON, ID templat, ID ikon, dan referensi antarsimpul.
- Untuk aksara Han yang digunakan dalam beberapa bahasa, pilih `zh-Hans` untuk bahasa Mandarin sederhana, `zh-Hant` untuk bahasa Mandarin tradisional, `ja` untuk bahasa Jepang, atau `ko` untuk bahasa Korea. Jika bahasa tidak ditentukan, mesin mengenali bahasa Jepang dari kana, bahasa Korea dari Hangul, dan bahasa Mandarin dengan aksara tradisional dari Bopomofo. Teks yang hanya berisi aksara Han ditampilkan dalam bentuk sederhana secara bawaan.
- Mesin perender mengukur dan menyematkan glif Noto Sans SC, TC, JP, atau KR yang digunakan oleh teks Anda. Jika ada huruf yang tidak didukung, mesin melaporkan nama kolom dan titik kode Unicode. Periksa `repairs` di SDK untuk melihat penggantian simbol dan perbaikan ikon.

Terima kasih kepada [KakuSVG](https://github.com/lummmmpy/KakuSVG) atas [pekerjaan awal untuk mendukung fon CJK](https://github.com/tonyzedginidze/svgdiagram/issues/1). Noto Sans SC, TC, JP, dan KR didistribusikan berdasarkan [SIL Open Font License](./Noto-OFL.txt).

## Galeri templat

Dua belas contoh ini berasal dari `library/`. Klik pratinjau untuk membukanya di editor. Salin ID di bawahnya secara persis saat menggunakan CLI, MCP, atau SDK.

<table>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/id/edit/architecture-isometric-zone-platforms-service-blocks"><img src="https://svgdiagram.ai/examples/id/architecture-isometric-zone-platforms-service-blocks.webp" alt="Platform isometrik menelusuri perjalanan sebuah permintaan melalui layanan toko daring." /></a><br />
      <sub><code>architecture-isometric-zone-platforms-service-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/id/edit/architecture-layered-bands-logo-service-cards"><img src="https://svgdiagram.ai/examples/id/architecture-layered-bands-logo-service-cards.webp" alt="Panah menghubungkan layanan platform SaaS di empat lapisan arsitektur." /></a><br />
      <sub><code>architecture-layered-bands-logo-service-cards</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/id/edit/chart-isometric-prism-columns-exact-heights"><img src="https://svgdiagram.ai/examples/id/chart-isometric-prism-columns-exact-heights.webp" alt="Kolom isometrik membandingkan pendapatan triwulanan menurut wilayah." /></a><br />
      <sub><code>chart-isometric-prism-columns-exact-heights</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/id/edit/comparison-isometric-balance-beam-weighted-blocks"><img src="https://svgdiagram.ai/examples/id/comparison-isometric-balance-beam-weighted-blocks.webp" alt="Neraca membandingkan alasan untuk mengembangkan sendiri atau membeli platform penagihan." /></a><br />
      <sub><code>comparison-isometric-balance-beam-weighted-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/id/edit/cycle-synchronized-rings-shared-phase-seams"><img src="https://svgdiagram.ai/examples/id/cycle-synchronized-rings-shared-phase-seams.webp" alt="Dua cincin menunjukkan keselarasan kegiatan pelanggan dan tim di setiap tahap." /></a><br />
      <sub><code>cycle-synchronized-rings-shared-phase-seams</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/id/edit/framework-radar-ring-quadrants-numbered-blips"><img src="https://svgdiagram.ai/examples/id/framework-radar-ring-quadrants-numbered-blips.webp" alt="Radar teknologi mengelompokkan alat dan metode dalam empat kuadran dan empat cincin." /></a><br />
      <sub><code>framework-radar-ring-quadrants-numbered-blips</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/id/edit/funnel-stacked-right-callouts"><img src="https://svgdiagram.ai/examples/id/funnel-stacked-right-callouts.webp" alt="Corong penjualan menjelaskan setiap tahap dari kunjungan pertama hingga berlangganan." /></a><br />
      <sub><code>funnel-stacked-right-callouts</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/id/edit/hub-orbit-rings-icon-satellites"><img src="https://svgdiagram.ai/examples/id/hub-orbit-rings-icon-satellites.webp" alt="Logo layanan yang terhubung mengelilingi Acme Workspace." /></a><br />
      <sub><code>hub-orbit-rings-icon-satellites</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/id/edit/matrix-wave-arc-bands-scored-vendors"><img src="https://svgdiagram.ai/examples/id/matrix-wave-arc-bands-scored-vendors.webp" alt="Pita melengkung mengelompokkan platform CRM berdasarkan strategi dan penawarannya saat ini." /></a><br />
      <sub><code>matrix-wave-arc-bands-scored-vendors</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/id/edit/matrix-risk-likelihood-impact-graded-cells-keyed-risks"><img src="https://svgdiagram.ai/examples/id/matrix-risk-likelihood-impact-graded-cells-keyed-risks.webp" alt="Matriks menilai risiko migrasi ERP berdasarkan kemungkinan dan dampaknya." /></a><br />
      <sub><code>matrix-risk-likelihood-impact-graded-cells-keyed-risks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/id/edit/cards-landscape-category-panels-logo-tiles"><img src="https://svgdiagram.ai/examples/id/cards-landscape-category-panels-logo-tiles.webp" alt="Panel mengelompokkan logo aplikasi AI generatif berdasarkan kategori." /></a><br />
      <sub><code>cards-landscape-category-panels-logo-tiles</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/id/edit/cycle-quarter-panels-stage-output-inner-loop"><img src="https://svgdiagram.ai/examples/id/cycle-quarter-panels-stage-output-inner-loop.webp" alt="Empat tahap beserta hasilnya menunjukkan bagaimana masukan pelanggan mendorong perubahan layanan." /></a><br />
      <sub><code>cycle-quarter-panels-stage-output-inner-loop</code></sub>
    </td>
  </tr>
</table>

[Telusuri semua 1.073 templat di peramban](https://svgdiagram.ai/id/templates)

## Menyiapkan MCP

Server MCP lokal menggunakan masukan dan keluaran standar (`stdio`). Setelah paket terpasang, jalankan `npx svgdiagram-ai mcp` dari direktori proyek atau atur perintah tersebut di klien MCP Anda.

Konfigurasi ini mengunduh versi 0.4.0 saat pertama kali dijalankan. Setelah itu, perenderan berlangsung di komputer Anda tanpa akun atau kunci API. Pilih konfigurasi yang sesuai dengan klien Anda.

### Claude Code

```bash
claude mcp add svgdiagram -- npx -y --allow-remote=root --package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz svgdiagram-ai mcp
```

### Antigravity

Tambahkan server ke `~/.gemini/config/mcp_config.json`.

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

Tambahkan bagian ini ke `~/.codex/config.toml`.

```toml
[mcp_servers.svgdiagram]
command = "npx"
args = ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
```

### VS Code

Tambahkan server ke `.vscode/mcp.json`.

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

### Menjalankan server dari kode sumber

Klon repositori, pasang dependensi, lalu bangun paket.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram && npm install && npm run build
node bin/svgdiagram.js mcp
```

### Alat MCP lokal

| Alat | Kegunaan |
| --- | --- |
| `list_diagram_designs` | Telusuri semua 1.073 templat berdasarkan struktur atau kategori. Untuk menjelajahi setiap halaman, hilangkan filter dan tambahkan 25 pada nilai `offset` setiap kali berpindah halaman. |
| `get_diagram_design` | Ambil `parameterSchema` yang tepat, panduan penulisan, opsi, dan contoh yang siap digunakan. |
| `find_diagram_icons` | Cari ID ikon Tabler yang didukung serta logo merek dari `thesvg-color`. |
| `render_diagram` | Render SVG secara lokal. Tetapkan `outPath` agar berkas langsung ditulis ke disk tanpa memasukkan kode SVG ke konteks agen. |

Baca detail templat dengan `get_diagram_design` di MCP, `getDesign` di SDK JS, atau `design` di CLI. Kolom `example` berisi data yang dapat diedit dalam bahasa pilihan Anda. Kolom `guidance` berisi petunjuk penulisan berbahasa Inggris untuk agen. Tambahkan `--example` setelah ID templat pada perintah `design` untuk menampilkan data contoh saja.

## Keterampilan agen

Keterampilan yang disertakan menggunakan CLI lokal. Setelah keduanya dipasang, Anda dapat bekerja secara luring. Keterampilan ini menyimpan SVG di komputer Anda tanpa membuat tautan pengeditan. Keterampilan terpisah [svgdiagram-skill](https://github.com/tonyzedginidze/svgdiagram-skill/blob/main/docs/id.md) mengirim konten diagram ke svgdiagram.ai dan dapat mengembalikan tautan pengeditan. Untuk memasang keterampilan lokal, jalankan perintah berikut.

```bash
npx skills add tonyzedginidze/svgdiagram
```

### Meminta agen menggambar diagram

Tulis permintaan dalam bahasa Anda. Anda dapat menentukan jalur berkas, jenis diagram, dan tampilannya.

> Buat diagram alir pesanan daring. Periksa stok, pesan kembali barang yang kurang, dan kirim pesanan hanya setelah pembayaran berhasil. Beri tahu pelanggan jika pembayaran gagal. Simpan sebagai `order.svg`.

- Gambarkan arsitektur repositori ini dan simpan di `docs/architecture.svg`.
- Ubah catatan rilis ini menjadi lini masa dalam mode gelap berformat SVG.
- Bandingkan ketiga opsi penerapan kita dalam sebuah matriks.

## CLI

Jalankan `npx svgdiagram-ai search --language id` untuk menjelajahi seluruh templat, dimulai dari templat unggulan. Setiap halaman memuat hingga 25 templat. Gunakan `npx svgdiagram-ai search --language id --offset 25` untuk templat 26 sampai 50. Untuk halaman berikutnya, tetapkan `--offset 50`.

Cari berdasarkan struktur atau kategori dan periksa skema serta opsinya. Perintah berikut membuat `content.json` yang dapat Anda edit sebelum merender diagram arsitektur.

```bash
# 1. Cari berdasarkan struktur atau saring berdasarkan kategori
npx svgdiagram-ai search "Arsitektur sistem" --language id
npx svgdiagram-ai search --category timeline --language id

# 2. Periksa templat dan simpan parameter contoh
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language id
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language id --example > content.json

# 3. Temukan ID ikon dan logo merek
npx svgdiagram-ai icons postgresql --language id

# 4. Simpan SVG dalam mode gelap
npx svgdiagram-ai render architecture-layered-bands-logo-service-cards \
  --language id \
  --parameters content.json \
  --style clean \
  --appearance dark \
  --out docs/architecture.svg
```

- Baca JSON dari masukan standar dengan `--parameters -`. Tulis SVG ke keluaran standar dengan `--out -`.
- Tetapkan judul dan keterangan dengan `--title` dan `--caption`. Gunakan `--font` untuk memilih `inter`, `source-sans-3`, `archivo`, atau `barlow-condensed`.
- Coba `--palette "#2563eb,#0ea5e9,#10b981"` dan `--background transparent`. Anda juga dapat menggunakan warna latar belakang berformat `#RRGGBB`.
- Berikan opsi templat sebagai objek JSON menggunakan `--options`. Gunakan ID persis seperti yang dikembalikan oleh `icons`, misalnya `thesvg-color:postgresql`.

## JavaScript SDK

Gunakan `svgdiagram-ai` dalam proyek dokumentasi dengan VitePress, Docusaurus, Astro, atau Next.js, maupun dalam alur CI. Lacak versi konten diagram sebagai JSON di Git dan buat SVG saat membangun proyek. Simpan setiap contoh dalam berkas `.mjs` tersendiri, lalu jalankan dengan Node.js.

### Mengedit contoh dengan JavaScript

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "id";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "Menu mingguan sesuai selera";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("brightside.svg", svg, "utf8");
```

### Mencari dan merender diagram arsitektur

Gunakan `listDesigns({ language: "id", offset: 25 })` untuk halaman kedua katalog. Fungsi ini mengembalikan halaman saat ini dalam `designs` dan jumlah hasil dari semua halaman dalam `total`. Nilai bawaan `limit` adalah 25 dan nilai maksimumnya 200.

```js
import { writeFile } from "node:fs/promises";
import { getDesign, listDesigns, renderDiagram } from "svgdiagram-ai";

const language = "id";
const { designs } = await listDesigns({ language, query: "Arsitektur sistem" });
if (!designs.length) throw new Error("Tidak ditemukan templat yang cocok.");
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

## Kontribusi

Kami menerima pull request untuk templat baru, komponen tata letak, dan perbaikan bug. Setiap templat terdiri atas komponen React SVG yang dibuat dengan `svgdiagram-ai/kit`, skema JSON yang ketat, dan data uji yang dapat direproduksi.

Jalankan perintah ini dari direktori utama salinan lokal repositori. Ganti `architecture-layered-bands-logo-service-cards` dengan ID templat Anda untuk mengujinya.

```bash
npm install
npm run build
npm run check -- architecture-layered-bands-logo-service-cards --language id
```

Alat pemeriksa memvalidasi skema dan merender setiap kumpulan data uji dalam kedua mode dengan keempat fon. Lihat semua persyaratan dalam [panduan kontribusi](./id/contributing.md) dan [daftar nama kolom dan opsi](./id/vocabulary.md).

## Editor web dan integrasi

Gunakan [editor web](https://svgdiagram.ai/id) untuk menelusuri seluruh 1.073 templat, mengubah konten, dan mengunduh berkas SVG atau PNG. Tidak perlu instalasi, akun, atau pembayaran.

Untuk mengubah teks menjadi jalur vektor, masuk dan simpan diagram ke ruang kerja Anda dari editor templat. Di ruang kerja, pilih **Export → Outlined SVG**. Bentuk huruf akan tetap sama saat berkas dibuka di aplikasi lain, tetapi huruf tidak lagi dapat diedit sebagai teks. Dengan akun, Anda juga dapat menggunakan [satu kredit](https://docs.svgdiagram.ai/id/errors/) untuk meminta AI membuat diagram khusus tanpa templat.

- Sisipkan dan edit diagram SVG di samping berkas Markdown dalam [VS Code](https://marketplace.visualstudio.com/items?itemName=boringdystopia.svgdiagram).
- Telusuri templat dan sematkan SVG langsung ke dalam brankas [Obsidian](https://community.obsidian.md/plugins/svgdiagram) Anda.
- Sisipkan diagram vektor yang dapat diedit ke kanvas [Figma](https://www.figma.com/community/plugin/1690874167414800723).
- Telusuri templat dan render diagram dalam percakapan [ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6acfd788f49081918070f7044438cf0b).
- [Aplikasi Windows](https://apps.microsoft.com/detail/9NL4T562L661) menyediakan templat luring, tata letak untuk data tabel, dan ekspor SVG, PNG, serta PDF.
- Telusuri templat di peramban dan simpan SVG dengan ekstensi [Chrome](https://chromewebstore.google.com/detail/svg-diagram/fbdcpmiendmdmhnikebjkcncmdlngehh) dan [Microsoft Edge](https://microsoftedge.microsoft.com/addons/detail/svg-diagram/fbhlknblfbhepagamdobmjjjfbhnhmee).

## Lisensi

Perangkat lunak dan templatnya dilisensikan berdasarkan [GNU AGPL-3.0](../LICENSE).

**Diagram yang Anda buat adalah milik Anda.** Izin tambahan pada bagian 7 [lisensi](../LICENSE) memperjelas bahwa diagram yang Anda hasilkan dari konten sendiri, termasuk berkas SVG dan PNG, bukan karya turunan perangkat lunak atau templatnya. Anda bebas menggunakan, mengubah, dan mendistribusikannya untuk kepentingan pribadi maupun komersial tanpa kewajiban atribusi atau copyleft.
