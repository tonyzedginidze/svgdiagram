# Berkontribusi pada svgdiagram

[Panduan utama](../id.md) · [Nama kolom dan opsi](./vocabulary.md) · [Panduan bahasa Inggris](../../CONTRIBUTING.md)

Kami menyambut kontribusi Anda, terutama templat diagram baru, perbaikan tata letak, dan perbaikan bug.

## Menyiapkan lingkungan pengembangan

Gunakan Node.js 22 atau lebih baru untuk instalasi. Program juga dapat dijalankan dengan Node.js 20.6 atau lebih baru maupun Bun. Jika npm menerapkan pemeriksaan versi mesin secara ketat, salah satu dependensi memerlukan Node.js 22.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram
npm install
npm run test:quick
```

Untuk perubahan sehari-hari, perintah pengujian cepat akan membangun proyek dan memeriksa katalog, SDK, CLI, dan server MCP. Untuk menjalankan seluruh pengujian, jalankan `npm run build` lalu `npm test`. Pengujian lengkap juga merender setiap contoh terjemahan dengan maksimal dua proses pekerja dan melaporkan kemajuan per bahasa.

Pengelola dapat menjalankan `npm run release:prepare` untuk membangun proyek satu kali, mengemasnya, lalu menjalankan seluruh pengujian pada berkas yang diekstrak dari arsip. Arsip yang terverifikasi beserta nilai pemeriksaan SHA-256 disimpan di `releases/`. Gunakan `npm run release:publish -- --dry-run` untuk melihat pratinjau unggahan. Perintah `npm run release:publish` memeriksa nilai tersebut lalu menerbitkan arsip yang sama. Ulangi tahap persiapan setiap kali ada perubahan.

Gunakan React dan React DOM dari seri rilis yang sama. Sebelum memperbarui keduanya, jalankan `NODE_ENV=production bun test test/oss.test.mjs` selain pengujian Node. React DOM 19.3.1 gagal dimuat dalam mode produksi dengan Bun 1.3.8. Kami telah memverifikasi versi 19.2.9 dengan Bun 1.3.8 dan 1.3.14.

## Menambahkan templat diagram baru

Setiap templat memiliki folder tersendiri di `library/<id>/`.

```text
library/<id>/
  design.json        # metadata id, title, description, usageNote, categories, sourceFile
  <id>.jsx           # komponen tata letak SVG berbasis React yang mengimpor dari "svgdiagram-ai/kit"
  stable.js          # responseSchema, validate(), systemInstruction, options, render()
  fixtures/
    canonical.json   # contoh utama yang berfungsi dan ditampilkan oleh `node bin/svgdiagram.js design <id>`
    minimum.json     # jumlah item terkecil yang valid
    maximum.json     # jumlah item terbesar yang valid dengan semua kolom skema terisi
    long-words.json  # uji ketahanan terhadap token tunggal yang panjang
    uneven.json      # panjang label yang tidak seragam antaritem
    unicode.json     # karakter Latin beraksen
```

### Aturan untuk semua templat

1. **Impor hanya dari `"react"`, `"svgdiagram-ai/kit"`, dan berkas dalam folder yang sama.** Jangan mengimpor jalur internal `src/` atau modul dari jaringan.
2. **Gunakan nama kolom dan opsi bersama dari [`docs/vocabulary.md`](./vocabulary.md).**
3. **Pastikan teks dapat diukur dan tidak bertumpuk.** Ukur label dengan `measureText` dan `wrapLines` dari `svgdiagram-ai/kit` agar lebar kotak sesuai dengan teks.
4. **Dukung tema terang dan gelap serta semua 4 fon bawaan.** Baca warna dari `useTheme()`. Hindari menulis langsung kode warna heksadesimal yang hanya cocok untuk tema terang.
5. **Tolak semua masukan yang tidak valid.** Fungsi `validate()` harus memunculkan galat untuk setiap pelanggaran `responseSchema`, termasuk `maxLength`, `minItems`, `maxItems`, `required`, `enum`, dan batas angka.

### Melokalkan templat baru

Data uji utama menyediakan contoh bahasa Inggris. Untuk setiap bahasa lain di `src/library/diagram-languages.js`, tambahkan ID templat ke berkas berikut di `src/library/`. Setiap indeks judul dan berkas contoh terjemahan harus memuat tepat semua ID yang diterbitkan.

- Simpan nama templat di `titles/<tag>.js` dan deskripsi serta catatan penggunaannya di `descriptions/<tag>.js`.
- Simpan terjemahan judul contoh di `example-titles/<tag>.js`. Di `examples/<tag>.json`, petakan setiap teks yang terlihat dalam data uji utama ke terjemahannya, termasuk judul dan nama merek yang tidak berubah. Pertahankan kunci skema, ID, data numerik, satuan, dan referensi.
- Tambahkan nama kolom, label opsi, dan label pilihan baru ke `fields/<tag>.js`. Simpan anotasi bawaan di `labels/<tag>.js` dan terjemahkan sebelum mengukur teks. Pertahankan teks yang dimasukkan pengguna.

### Menambahkan bahasa

- Tambahkan tag dan nama tampilan ke `src/library/diagram-languages.js`. Buat berkas katalog di atas untuk semua templat yang sudah diterbitkan. Gunakan tag yang sama untuk nama berkas dan `--language`.
- Tambahkan nama kategori dan istilah pencarian ke `src/library/search/<tag>.js`. Impor dan daftarkan kosakata tersebut di `src/library/search/vocabulary.js`.
- Tambahkan `bin/messages/<tag>.json` untuk CLI dan pertahankan semua penanda isian. Tambahkan tautan ke panduan terjemahan lengkap dari README dan cantumkan bahasa baru di `SKILL.md` serta `skills/svgdiagram/SKILL.md`.
- Terjemahkan `docs/<tag>.md`, `docs/<tag>/contributing.md`, dan `docs/<tag>/vocabulary.md`. Tautkan ketiganya satu sama lain dan tambahkan bahasa baru ke panduan bahasa Inggris. Saat menambah kolom atau opsi, perbarui definisi bahasa Inggris dan semua terjemahan sekaligus. Pertahankan nama, tipe, dan posisi setiap baris agar pemeriksa dapat membandingkannya.
- Jalankan proses build dan pengujian di atas. Gunakan tag baru untuk menguji pencarian, menyimpan SVG, dan merender melalui pipa perintah. Uji contoh panjang dan pendek dengan keempat fon. Periksa tampilan huruf dan kotak pembatasnya.

### Memvalidasi templat secara lokal

Jalankan pemeriksa bawaan sebelum membuka pull request. Ganti ID contoh dengan ID templat Anda. Gunakan sesi shell yang sama untuk menjalankan perintah pratinjau di bawah.

```bash
id=swot-quadrant-letter-badges-bullets
npm run check -- "$id" --language id
```

Perintah `npm run check` mengompilasi templat `.jsx`, memvalidasi `design.json`, memeriksa nama kolom dan opsi berdasarkan `docs/vocabulary.md`, serta memastikan `validate()` menolak variasi tidak valid tertentu dari `maximum.json`. Pemeriksa merender setiap data uji dalam tampilan `light` dan `dark` dengan keempat fon (`inter`, `source-sans-3`, `archivo`, `barlow-condensed`).

Pada perintah `check`, `--language` hanya mengubah bahasa pesan. Bangun ulang proyek setelah menambah templat atau menerjemahkan katalog. Untuk melihat pratinjau contoh terjemahan, berikan tag yang sama ke `design` dan `render`.

```bash
node bin/svgdiagram.js design "$id" --language id --example > /tmp/example-id.json
node bin/svgdiagram.js render "$id" --language id --parameters /tmp/example-id.json --out /tmp/preview-id.svg
```

### Merender pratinjau

Sebelum mengirim kontribusi, buka contoh terjemahan di peramban dan periksa mode terang serta gelap. Untuk memeriksa contoh asli bahasa Inggris, gunakan `--language en` bersama `--parameters "library/$id/fixtures/canonical.json"`.

```bash
node bin/svgdiagram.js render "$id" \
  --language id --parameters /tmp/example-id.json \
  --out /tmp/preview-light.svg

node bin/svgdiagram.js render "$id" \
  --language id --parameters /tmp/example-id.json \
  --appearance dark \
  --out /tmp/preview-dark.svg
```

Lampirkan tangkapan layar hasil render dalam mode terang dan gelap pada deskripsi pull request agar peninjau dapat segera memeriksa tipografi, jarak, dan keseimbangan visual.

## Lisensi

Dengan mengirim pull request, Anda menyetujui bahwa kontribusi Anda akan menggunakan [lisensi AGPL-3.0 dengan ketentuan Output Grant](../../LICENSE) yang berlaku di repositori ini.
