# Panduan mengganti isi scrapbook

Semua yang perlu kamu ubah ada di tiga tempat:

| Yang ingin diganti | Tempatnya |
| --- | --- |
| Teks, foto, tata letak, urutan, musik | `content/scrapbook.ts` |
| File foto | `public/scrapbook/photos/` |
| File musik | `public/scrapbook/audio/` |

Setelah mengubah apa pun, buka **`/preview`** (mis. http://localhost:3000/preview
saat `npm run dev`) untuk melihat ke-7 halaman dalam bentuk datar — jauh lebih
cepat daripada mengecek lewat buku 3D. Tombol **Spread / Single** di kanan atas
menampilkan dua halaman menyambung (yang dipakai situs utama di semua
perangkat) dan tampilan satu halaman per sisi (varian ponsel lama).

> Tips: biarkan `npm run dev` tetap berjalan. Setiap kali kamu menyimpan
> `content/scrapbook.ts`, halaman web otomatis memuat ulang.

---

## 1. Mengganti foto

### a. Siapkan file fotonya

1. Buat/salin foto ke folder `public/scrapbook/photos/`.
2. Nama file: huruf kecil, tanpa spasi (pakai `-` atau `_`), ekstensi
   `.jpg`, `.png`, atau `.webp`. Contoh: `pantai-kita.jpg`.
3. Ukuran disarankan: sisi terpanjang **1600–2400 px**, ukuran file
   **di bawah ±800 KB** (kompres dulu di [squoosh.app](https://squoosh.app)
   kalau perlu). Halaman buku digambar hingga 2000×2856 px (desktop) dan
   1100×1571 px (ponsel), jadi foto di bawah 1600 px terlihat kurang tajam
   saat di-zoom.
4. **Jangan hapus** `cake.jpg` kalau masih dipakai di halaman surat, kecuali
   ikut diganti.

Foto placeholder sekarang:

| File | Dipakai di | Isi |
| --- | --- | --- |
| `friends.jpg` | cover | dua orang duduk di bangku taman menghadap laut |
| `breakfast.jpg` | hlm 1 + spread 1 (menyambung hlm 1–2) | kopi + buku + bunga di kasur |
| `flowers.jpg` | hlm 2 (tampilan Single di `/preview`) | bunga oranye |
| `heart.jpg` | hlm 3 | tangan membentuk hati di depan matahari |
| `roadtrip.jpg` | hlm 3 | mobil van di jalan berdebu |
| `picnic.jpg` | spread 2 (menyambung hlm 3–4) | orang-orang di padang rumput saat sunset |
| `sunset.jpg` | hlm 4 | orang & sepeda di tepi laut |
| `balloons.jpg` | hlm 4 | balon udara |
| `sparklers.jpg` | hlm 4 | tangan memegang kembang api |
| `cake.jpg` | halaman surat | kue ulang tahun dengan lilin |

`coffee.jpg` dan `nights.jpg` tersedia sebagai cadangan (belum dipakai di
tata letak sekarang).

### b. Ganti di `content/scrapbook.ts`

Cari nama file lama, misalnya:

```ts
photo({
  src: `${PHOTO}/friends.jpg`,
  x: 104, y: 150, w: 796, h: 640,
  frame: "plain",
  border: 20,
  rotate: -1.6,
  focus: [0.5, 0.55],
  caption: "us, lately",
  ...
})
```

lalu ganti `src` menjadi:

```ts
  src: `${PHOTO}/pantai-kita.jpg`,
```

`PHOTO` sudah otomatis menunjuk ke `/scrapbook/photos`, jadi cukup tulis nama
filenya saja setelah garis miring. Prefix `/flipbook` untuk GitHub Pages
ditambahkan otomatis oleh `lib/asset.ts` (berlaku juga untuk file musik).

**Penting:** kalau mengganti isi foto tetapi memakai **nama file yang sama**
(mis. `friends.jpg` ditimpa file baru), browser/Vercel bisa masih menampilkan
foto lama dari cache. Supaya pasti segar, pakai **nama file baru** (paling
gampang), atau tambahkan `?v=2` di belakangnya:
```ts
src: `${PHOTO}/friends.jpg?v=2`,
```

### c. Properti foto yang sering diatur

| Properti | Arti |
| --- | --- |
| `w`, `h` | ukuran total bingkai foto (termasuk bingkai & ruang caption) dalam satuan halaman |
| `frame` | `"polaroid"` (bingkai kertas + ruang caption tulisan tangan), `"plain"` (bingkai kertas rata) |
| `border` | tebal bingkai kertas (default 16; cover memakai 20) |
| `rotate` | putaran dalam derajat; `-` ke kiri, `+` ke kanan |
| `focus` | titik fokus crop `[x, y]` masing-masing `0..1`. `[0.5, 0.5]` = tengah. Kalau wajah orang terpotong, geser: `[0.5, 0.25]` = ambil bagian atas foto |
| `caption` | tulisan tangan (Caveat) di bawah foto |
| `tape`, `tapeColor`, `tapePattern` | selotip: posisi (`"top"`, `"corners"`, `"top-left"`, `"top-right"`, `"bottom"`, `"none"`), warna (`"gold"`, `"vermilion"`, `"rose"`, `"sage"`, `"cream"`, `"kraft"`), motif (`"solid"`, `"stripes"`, `"dots"`) |
| `z` | urutan tumpuk; makin besar makin di depan |
| `span` | lihat bagian [Foto yang menyambung dua halaman](#4-foto-yang-menyambung-dua-halaman-span) |

Foto akan otomatis di-crop mengisi kotak `w × h` (tidak gepeng), jadi
bebas mau foto potret atau lanskap — atur `focus` bila perlu.

---

## 2. Mengganti teks

### Teks intro (layar pembuka)

Di bagian atas `content/scrapbook.ts` ada `intro`:

```ts
intro: {
  eyebrowLeft: "A Birthday Scrapbook",
  eyebrowRight: "2009 — 2027",
  counterTarget: 18,
  counterLabel: "Years",
  titleOld: "Eighteen Years Passed",
  titleNew: "Happy Birthday",
  subtitle: "Twenty January, two thousand twenty-seven. A little book of things worth keeping.",
  subtitleAfter: "Eighteen years of you, ...",
  nextLabel: "NEXT",
  bookBrand: "A Birthday Scrapbook",
  hintSpread: "klik atau geser halaman untuk membalik",
  hintSingle: "geser untuk membalik halaman",
},
```

| Properti | Tampil sebagai |
| --- | --- |
| `eyebrowLeft` | teks kiri-atas (dengan titik biru muda) |
| `eyebrowRight` | teks kanan-atas |
| `counterTarget` + `counterLabel` | angka yang dihitung `00 → target` dan label di sebelahnya |
| `titleOld` | judul besar sebelum tombol NEXT diklik |
| `titleNew` | judul besar setelah NEXT diklik (efek flip per huruf). Kata terakhir kedua judul otomatis miring & berwarna biru langit muda |
| `subtitle` / `subtitleAfter` | kalimat di bawah penghitung, sebelum / sesudah NEXT |
| `nextLabel` | tulisan pada tombol krem |
| `bookBrand` | teks kiri-atas saat buku sudah terbuka |
| `hintSpread` | petunjuk kecil di bawah buku setelah dibuka (saat pratinjau sebelum dibuka, petunjuk putar/ketuk ditampilkan otomatis) |
| `hintSingle` | cadangan untuk mode Single di `/preview`; tidak dipakai di situs utama |

**Kalau mengganti tanggal/nama:** teks `20 · 01 · 2027` juga ditulis langsung
di beberapa elemen halaman di `content/scrapbook.ts` (cover dan back cover) —
cari `20 · 01 · 2027`. Tanggal di footer intro dan pojok kanan bawah HUD ada
di `components/Intro.tsx` dan `components/Experience.tsx`, dan judul tab
browser ada di `app/layout.tsx`.

### Teks di dalam buku

Semua halaman ada di objek `pages` di `content/scrapbook.ts`:

| Kunci | Halaman |
| --- | --- |
| `cover` | cover depan |
| `p1` | halaman 1 (kiri, spread 1) |
| `p2` | halaman 2 (kanan, spread 1) |
| `p3` | halaman 3 (kiri, spread 2) |
| `p4` | halaman 4 (kanan, spread 2) |
| `closing` | halaman surat ("HAPPY 18TH,") |
| `back` | back cover ("HAPPY BIRTHDAY") |

Setiap halaman berisi daftar `elements`. Contoh elemen teks:

```ts
text({ text: "selamat ulang tahun!", font: "hand", size: 52, color: "ink", x: 80, y: 300, z: 2 }),
```

| Properti | Arti |
| --- | --- |
| `text` | isinya. Boleh pakai `\n` untuk pindah baris paksa |
| `font` | `"hand"` (Caveat, tulisan tangan), `"display"` (Fraunces, judul serif editorial), `"mono"` (Space Mono, label/tanggal) |
| `italic` | `true` untuk huruf miring (terutama `font: "display"`, mis. judul bab) |
| `size` | besar huruf (satuan halaman; 40–50 = tulisan tangan biasa, 120–140 = judul bab, 180+ = judul raksasa) |
| `weight` | ketebalan (`600`/`700` untuk `hand` & `display`, `400`/`700` untuk `mono`) |
| `color` | `"ink"`, `"cream"`, `"paper"`, `"white"`, `"vermilion"`, `"gold"`, `"rose"`, `"blush"`, `"sage"`, `"kraft"`, `"brown"`, `"rust"`, `"oxblood"`, … atau kode hex `"#123456"` (nama kunci lama; warnanya dipetakan ke palet biru langit) |
| `w` | lebar maksimum sebelum teks dibungkus ke baris baru. Tanpa `w`, teks satu baris panjang |
| `align` | `"left"`, `"center"`, `"right"` (dipakai bersama `w`) |
| `rotate` | putaran (derajat) |
| `x`, `y` | pojok kiri-atas teks |
| `z` | urutan tumpuk |

Kalau teks baru **kepanjangan** dan menabrak elemen lain: kecilkan `size`,
perbesar `w` (agar turun ke baris berikutnya), atau pindahkan `x`/`y`.

### Catatan tempel & kertas (note)

```ts
note({
  text: "kebahagiaan itu sederhana: bangun kesiangan, teh manis, dan kamu.",
  bg: "butter",              // "butter" | "white" | "blush" | "kraft" | "sage" | "rose"
  font: "hand", size: 46, color: "ink",
  w: 388, h: 372, x: 552, y: 86, rotate: 2,
  padding: 42,
  align: "left",             // "left" | "center" | "right"
  torn: "bottom",            // "none" | "bottom" | "top"  → tepi sobek
  tape: "top", tapeColor: "gold", tapePattern: "solid",
  z: 2,
})
```

- Teks yang **tidak muat** akan terpotong/keluar dari kertas — kalau itu
  terjadi, perbesar `h` atau kecilkan `size` / `padding`.
- Untuk surat panjang di halaman `closing`, tulis semua paragraf dalam satu
  string dan pisahkan antar paragraf dengan `\n\n` (dua baris baru); contohnya
  di file ini paragrafnya digabung dengan `.join("\n")`.
- `lining: "lines"` memberi garis buku tulis halus di kertas (dipakai di
  surat).

---

## 3. Posisi, ukuran, dan lapisan

- Satu halaman = **1000 × 1428 unit** (x ke kanan `0..1000`, y ke bawah
  `0..1428`). Koordinat `(0, 0)` adalah pojok kiri-atas halaman.
- Setiap elemen digambar berurutan dari `z` terkecil ke terbesar. `z: 1`
  untuk foto besar yang menyambung, `z: 2` untuk sebagian besar isi, `z: 3–4`
  untuk stiker/tulisan yang menimpa foto.
- Elemen dengan `rotate` berputar di sekitar titik jangkar masing-masing:
  - `text`, `note`, `photo`, `doodle`, `tape`: pojok kiri-atas
  - `sticker`, `stamp`: titik tengah
- `opacity` (0..1) untuk membuat elemen lebih transparan.

### Jenis elemen lain (cheat sheet)

| Builder | Bentuk | Contoh pemakaian |
| --- | --- | --- |
| `photo({...})` | foto berbingkai | lihat bagian 1 |
| `text({...})` | teks | judul bab, kalimat tangan, label |
| `note({...})` | kertas tempel / catatan | sticky note kuning, kertas surat |
| `sticker({ kind, x, y, size, color, rotate, z })` | stiker die-cut (x,y = tengah) | `kind`: `"sparkle"`, `"star"`, `"heart"`, `"daisy"`, `"badge18"` (teks `text: "18"`) |
| `doodle({ kind, x, y, w, h, color, stroke })` | coretan garis | `kind`: `"underline"`, `"underline-double"`, `"arrow-curve"`, `"asterisk"`, `"spiral"`, `"heart"` |
| `stamp({ main, top, bottom, x, y, size, color, rotate })` | stempel bundar (x,y = tengah) | `main` boleh 2 baris (`"GOOD\nTIMES"`); `top`/`bottom` melingkar di tepi; huruf pusat otomatis mengecil agar muat |
| `tape({ x, y, w, h, color, pattern, rotate })` | selotip lepas | menempelkan potongan kertas |

Kertas halaman (`paper`) yang tersedia: `"ivory"` (biru langit sangat muda),
`"ivory-dots"`, `"ivory-grid"`, `"lined"`, `"blush"` (biru muda lembut),
`"butter"` (biru awan), `"kraft"` (biru keabu-abuan), `"paper"`, `"oxblood"`
(biru tua — dipakai cover & back cover). Nama kunci lama dipertahankan agar
konten tetap kompatibel; warnanya dipetakan ke palet biru langit di
`lib/renderPage.ts`.

Semua label spread yang muncul di HUD bawah, misalnya
`"SPREAD 01 — SLOW MORNINGS"`, diatur di array `SPREAD_LABELS` pada
`components/Experience.tsx` (dipakai di ponsel dan laptop).

---

## 4. Foto yang menyambung dua halaman (`span`)

Di mode **Spread** (dipakai situs utama di ponsel maupun laptop), sebuah foto
bisa melintasi jahitan buku (dipakai pada foto sarapan di hlm 1–2 dan foto
piknik di hlm 3–4).

Aturannya:

1. Elemen diberi `span: true` dan memakai **koordinat spread**: `x` dihitung
   dari tepi kiri halaman kiri, jadi `0..2000` (`x = 1000` berarti tepat di
   jahitan; halaman kanan adalah `x = 1000..2000`).
2. Elemen yang sama harus dicantumkan di **kedua halaman** (`p1` dan `p2`,
   atau `p3` dan `p4`) — di file ini namanya mis. `breakfastSpanLeft` dan
   `breakfastSpanRight`. Keduanya boleh berbeda pada bagian `mobile`, karena
   di mode Single (`/preview`) foto menyambung itu harus tampil utuh dalam
   satu halaman.
3. Elemen biasa (tanpa `span`) selalu memakai koordinat halaman sendiri
   (`0..1000`), termasuk di halaman kanan (`p2`, `p4`).

Contoh (foto sarapan):

```ts
const breakfastSpanLeft = {
  src: `${PHOTO}/breakfast.jpg`,
  x: 470, y: 620, w: 1080, h: 540,
  frame: "plain", border: 18, rotate: -0.8,
  span: true, z: 3,
  mobile: { x: 60, y: 556, w: 880, h: 600, rotate: -0.6 }, // koordinat halaman lokal di mode Single
};
// di halaman kanan (p2) salinannya ber-mobile: null agar tidak dobel di mode Single
```

> Kalau kamu mengganti `x`/`w` foto ini, ubah di **kedua** salinannya
> (kiri dan kanan), atau ubah objeknya sekaligus bila kamu menyatukannya.

---

## 5. Ponsel & properti `mobile`

Situs utama menampilkan **buku 3D spread yang sama** di ponsel dan laptop:
buku tertutup bisa diputar bebas sebelum dibuka, lalu halaman dibalik dengan
geseran 3D yang sama seperti di laptop. Karena itu properti `mobile` di
`content/scrapbook.ts` **tidak memengaruhi buku 3D** (hanya dipakai mode
Single di `/preview`).

Properti `mobile` yang masih dikenali mesin gambar (untuk `/preview` mode
Single):

- `mobile: null` → elemen **disembunyikan** di mode Single (mis. salinan
  kanan foto `span: true`).
- `mobile: { x: …, y: …, w: …, h: …, rotate: … }` → properti itu **ditimpa**
  khusus di mode Single; properti lain mengikuti nilai Spread.
- `only: "single"` membuat elemen hanya muncul di mode Single (mis.
  `flowers.jpg` di hlm 2), sedangkan `only: "spread"` hanya di Spread.

Kalau kamu mengubah ukuran/posisi elemen di halaman `p1`–`p4`, yang perlu
dicek adalah tampilan **Spread** di `/preview`. Properti `mobile` boleh
diabaikan atau dihapus bila tidak memakai mode Single.

---

## 6. Musik

- File saat ini: `public/scrapbook/audio/happy-birthday.mp3` (70 detik, loop
  mulus, instrumental "Happy Birthday" music box + piano).
- Setelan di `content/scrapbook.ts`:

  ```ts
  music: {
    src: "/scrapbook/audio/happy-birthday.mp3",
    volume: 0.6, // 0..1
  },
  ```

- **Mau pakai lagu lain?** Taruh file `.mp3` di `public/scrapbook/audio/`,
  lalu ubah `music.src` ke nama file barumu. Musik mulai berputar saat tombol
  NEXT diklik dan otomatis `loop`. Jangan pakai lagu berhak cipta tanpa izin
  kalau situs ini dibagikan publik.
- **Mau mengubah aransemen sintesisnya?** Edit `scripts/generate-audio.mjs`
  (tempo `BPM`, chord, melodi, jumlah bar), lalu jalankan:

  ```bash
  npm run generate:audio
  ```

  Butuh `ffmpeg` yang punya encoder `libmp3lame`. Durasi loop dihitung dari
  `TOTAL_BARS × 3 ketuk`.

---

## 7. Cek hasil & mencari masalah

Alur cepat setiap selesai mengedit:

1. Simpan file → buka `/preview` → cek mode **Spread** (dipakai di semua
   perangkat). Muat ulang halaman preview bila belum berubah.
2. Buka `/` untuk mencoba buku 3D: klik NEXT, putar buku tertutup dengan
   geser, ketuk untuk membuka, geser halaman, coba zoom (scroll / cubit),
   cek halaman surat & back cover, lalu ketuk/geser lagi di back cover untuk
   memastikan buku menutup dan kembali ke pratinjau. Coba juga di jendela
   sempit (ponsel).
3. Unduh PNG dari `/preview` kalau ingin menyimpan versi datar halaman
   (mis. untuk dicetak atau dikirim).

| Gejala | Penyebab & solusi |
| --- | --- |
| Foto tidak berubah setelah ditimpa | Cache browser. Ganti nama file atau tambahkan `?v=2` pada `src` (bagian 1b) |
| Foto tidak muncul sama sekali | Cek ejaan nama file & lokasi di `public/scrapbook/photos/` (huruf besar/kecil berpengaruh), ekstensi harus `.jpg`/`.png`/`.webp`. Kalau gagal dimuat, halaman memakai gradasi langit sebagai fallback dan konsol browser menampilkan peringatan `[scrapbook] gagal memuat foto` |
| Wajah/objek penting terpotong | Atur `focus: [x, y]` pada foto |
| Teks keluar dari kertas / menumpuk | Perkecil `size`, perbesar `w` (teks) atau `h` (note). Teks note tidak di-auto-fit, jadi cek hasilnya di `/preview` |
| Drag tidak membalik halaman saat diperbesar | Saat zoom > 1, drag dipakai untuk pan; ketuk untuk membalik halaman atau perkecil dulu |
| Buku 3D kosong / tidak tampil | WebGL tidak tersedia atau tekstur gagal dirender; cek konsol browser. Sementara itu semua halaman tetap bisa dilihat di `/preview` |
| Teks di mode Single tumpang tindih | Sesuaikan/hapus `mobile: {...}` elemen tersebut, cek `/preview` mode Single |
| Foto menyambung terlihat dobel/geser di Spread | Pastikan kedua salinan (`p1`+`p2` atau `p3`+`p4`) punya `x, y, w, h, rotate, span: true` yang sama persis |
| Foto menyambung dobel di mode Single | Pastikan salinan kanan (`p2`/`p4`) memakai `mobile: null`, sedangkan salinan kiri punya `mobile: { ... }` |
| Teks di mode Single menabrak foto | Kecilkan `w` pada `mobile: { w: … }` agar teks membungkus sebelum foto, lihat contohnya di `p3` |
| Halaman terasa berat saat drag | Kurangi ukuran file foto (target < 500 KB per foto) |
| Tombol NEXT tidak muncul | Penghitung butuh ±3–4 detik setelah halaman siap; tunggu sampai angka mencapai target |
| Musik tidak berbunyi di iPhone | Pastikan tidak dalam mode senyap; ketuk tombol SOUND di kanan atas untuk menyalakan |
| Error saat `npm run build` | Jalankan `npm run typecheck` untuk melihat file & baris yang salah (biasanya kurung/koma terlewat di `content/scrapbook.ts`) |

---

## 8. Setelah selesai mengedit

Jalankan build untuk memastikan semuanya aman:

```bash
npm run typecheck
npm run build
```

Lalu deploy ulang (lihat bagian **Deploy** di `README.md`): kalau memakai
GitHub Pages, cukup commit dan `git push` ke `main` (workflow build ulang
otomatis); kalau memakai Vercel, `git push` juga otomatis men-deploy ulang.
Jangan lupa mengganti foto placeholder dengan foto milikmu sendiri sebelum
membagikan tautannya.

> **Privasi:** repo GitHub dan GitHub Pages bersifat publik — semua foto dan
> teks yang di-commit bisa dilihat siapa pun, dan file lama tetap tersimpan
> di riwayat git meskipun nanti dihapus. `/preview/` juga ikut ter-deploy dan
> bisa diakses siapa pun yang tahu URL-nya (termasuk tombol unduh PNG).
> Untuk konten pribadi, pertimbangkan repo/Pages privat atau hosting dengan
> akses terbatas.
