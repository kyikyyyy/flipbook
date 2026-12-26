# A Birthday Scrapbook — 20 · 01 · 2027

Website scrapbook 3D personal untuk ulang tahun ke-18 (20 Januari 2027).
Dibangun dengan Next.js (App Router), React Three Fiber + Three.js, GSAP, dan
`@use-gesture/react`. Semua halaman buku digambar secara prosedural ke
`<canvas>` 2D lalu dipetakan ke lembaran 3D — jadi tidak perlu file gambar
halaman: cukup edit satu file konten.

> Teks & foto di repo ini masih **placeholder**. Panduan mengganti isinya ada
> di [`CONTENT-GUIDE.md`](./CONTENT-GUIDE.md). Kredit aset placeholder ada di
> [`CREDITS.md`](./CREDITS.md).

## Fitur

- **Intro layar penuh** bergaya editorial: latar asap fBm WebGL bernuansa
  biru langit gelap dengan cahaya lembut di belakang buku, jejak kursor
  halftone, penghitung `00 → 18` (`18 Years`), lalu tombol **NEXT** muncul.
- **Morph judul** `Eighteen Years Passed → Happy Birthday` (flip per huruf,
  kata terakhir miring berwarna biru langit muda), tanggal `2009 — 2027`
  tetap, subjudul berganti, musik mulai mengalun.
- **Pratinjau buku tertutup**: setelah masuk, buku tampil utuh dalam 3D dan
  bisa diputar ke kiri/kanan serta dimiringkan dengan drag (kemiringan
  dibatasi ±1,1 rad) sebelum dibuka. Ketuk/klik buku (atau tombol panah /
  segmen) untuk membuka.
- **Buku 3D** bersampul biru tua: setelah terbuka, halaman bisa dibalik
  dengan **drag**, **klik/tap**, tombol panah, segmen garis indikator, atau
  keyboard. Membalik halaman terasa pelan dan fisik (lembaran menekuk mengikuti
  engsel, ada bayangan dan tebal kertas). Saat buku terbuka, **scroll** mouse
  (laptop) atau **cubit dua jari** (ponsel) untuk zoom 0,5×–2,4×; saat zoom
  ≠ 1× (diperbesar maupun diperkecil), drag menggeser pandangan bebas (pan)
  ke kanan/kiri/atas/bawah, sedangkan ketuk tetap membalik halaman. Tombol
  `× · Reset` muncul di HUD saat zoom/pan aktif untuk mengembalikan ke tengah.
- **Kembali ke pratinjau**: di tampilan terakhir (surat + cover belakang),
  ketuk/klik, geser ke kiri, tombol panah berikutnya, `→`/`Spasi`, atau
  `Home`/segmen pertama akan menutup buku (lembaran balik ke depan) lalu
  kembali ke pratinjau buku tertutup yang bisa diputar — siap dibuka lagi
  dari awal. Dari spread pertama, panah kiri / geser ke kanan juga menutup
  buku kembali ke pratinjau.
- **7 sisi scrapbook** bergaya album editorial biru langit (kertas biru sangat
  muda, aksen biru muda & cerulean; tipografi Fraunces + Kalam + Plus Jakarta Sans):
  cover depan → spread 1 (hlm 1–2 "Slow Mornings") → spread 2 (hlm 3–4 "Us,
  Out There") → halaman surat → back cover. Ponsel dan laptop sama-sama
  menampilkan spread 3D yang sama (foto bisa menyambung melintasi dua
  halaman); kamera menyesuaikan agar utuh di layar.
- **Stiker, selotip, catatan tempel, stempel bundar, doodle** digambar
  prosedural (tanpa aset berhak cipta).
- **Audio** instrumental "Happy Birthday" yang tenang (music box + piano),
  loop mulus 70 detik, tombol sound on/off (atau tombol `M`).
- **`/preview`**: galeri datar ke-7 sisi (mode spread & single) dengan tombol
  unduh PNG — berguna untuk mengecek hasil edit tanpa membuka buku 3D.

## Menjalankan secara lokal

Butuh Node.js 20+ (diuji di Node 22).

```bash
cd birthday-scrapbook
npm install
npm run dev
```

Buka http://localhost:3000 (atau `/preview` untuk galeri datar).

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Server pengembangan (Turbopack) |
| `npm run build` | Build produksi |
| `npm run start` | Menjalankan hasil build (default port 3000) |
| `npm run typecheck` | Cek tipe TypeScript |
| `npm run generate:audio` | Membuat ulang `public/scrapbook/audio/happy-birthday.mp3` (butuh `ffmpeg` dengan `libmp3lame`) |

## Kontrol

| Aksi | Efek |
| --- | --- |
| Sebelum dibuka: geser (kiri/kanan/atas-bawah) | Memutar buku tertutup bebas |
| Sebelum dibuka: klik/tap atau tombol `›` | Membuka buku ke spread pertama |
| Setelah dibuka: drag ke kiri (atau klik/tap) | Halaman berikutnya |
| Setelah dibuka: drag ke kanan | Halaman sebelumnya |
| Setelah dibuka: scroll mouse / cubit dua jari | Zoom in / out (0,5×–2,4×) |
| Setelah dibuka & zoom ≠ 1×: drag | Menggeser pandangan bebas (pan), juga saat zoom out; ketuk tetap membalik halaman |
| Zoom/pan aktif: tombol `× · Reset` di HUD | Mengembalikan zoom ke 1× dan buku ke tengah |
| Di cover belakang: klik/tap, drag ke kiri, `→`, atau tombol `›` | Menutup buku dan kembali ke pratinjau buku tertutup |
| Di spread pertama: drag ke kanan, tombol `‹`, atau `←` | Menutup buku dan kembali ke pratinjau buku tertutup |
| `→` / `↓` / `PageDown` / `Spasi` | Halaman berikutnya (membuka buku bila masih di pratinjau; menutup bila di cover belakang) |
| `←` / `↑` / `PageUp` | Halaman sebelumnya |
| `Home` / `End` | Tutup buku ke pratinjau (dari buku terbuka) / akhir buku |
| `M` atau tombol SOUND | Nyalakan / matikan musik |
| Klik segmen garis di bawah buku | Lompat ke tampilan tertentu (segmen pertama menutup buku ke pratinjau) |

Di ponsel: geser untuk memutar buku saat pratinjau, ketuk untuk membuka, lalu
geser kiri/kanan untuk membalik halaman dan cubit dua jari untuk zoom. Saat
zoom ≠ 1× (diperbesar maupun diperkecil), geser menggeser pandangan; ketuk
untuk membalik halaman. Geseran pelan yang belum melewati setengah halaman
akan kembali ke tempatnya.

## Mengganti foto, teks, dan musik

Semua isi ada di:

- `content/scrapbook.ts` — teks intro, seluruh elemen tiap halaman, dan setelan
  musik.
- `public/scrapbook/photos/` — file foto.
- `public/scrapbook/audio/` — file musik.

Langkah lengkap (bahasa Indonesia, dengan contoh) ada di
[`CONTENT-GUIDE.md`](./CONTENT-GUIDE.md).

## Deploy ke GitHub Pages

Repo ini sudah dilengkapi workflow `.github/workflows/deploy-pages.yml` yang
otomatis build statis dan deploy ke GitHub Pages setiap kali push ke `main`.

1. Di GitHub: **Settings → Pages → Build and deployment → Source** pilih
   **GitHub Actions** (cukup sekali).
2. Push ke `main` (atau jalankan workflow manual di tab **Actions**).
3. Situs live di `https://<username>.github.io/flipbook/` (galeri datar di
   `.../flipbook/preview/`).

Saat workflow build, `GITHUB_PAGES=true` membuat `next.config.ts` memakai
`output: "export"`, `trailingSlash`, dan `basePath: "/flipbook"`; `lib/asset.ts`
menambahkan prefix `/flipbook` ke path foto/audio dari `content/scrapbook.ts`.
Jadi tetap tulis `src: "/scrapbook/..."` seperti biasa — berlaku untuk GitHub
Pages maupun Vercel/lokal. Build lokal/Vercel tidak terpengaruh (`GITHUB_PAGES`
tidak di-set).

## Deploy ke Vercel

Proyek ini adalah aplikasi Next.js standar tanpa server/database, jadi tinggal
di-deploy apa adanya.

### Cara 1 — lewat dashboard Vercel (disarankan)

1. Buka https://vercel.com/new, login, lalu **Import** repository GitHub
   proyek ini (mis. `kyikyyyy/flipbook`).
2. Vercel otomatis mendeteksi **Next.js**. Biarkan Root Directory di root repo
   (kalau `birthday-scrapbook` berada di dalam repo induk, set Root Directory
   ke `birthday-scrapbook`).
3. Klik **Deploy**. Setiap `git push` ke `main` berikutnya otomatis
   men-deploy ulang.
4. Bagikan URL `https://<nama-proyek>.vercel.app`.

### Cara 2 — lewat Vercel CLI

```bash
npm i -g vercel
cd birthday-scrapbook
vercel          # preview deployment, ikuti instruksi login
vercel --prod   # production deployment
```

### Catatan deploy

- Tidak ada environment variable yang dibutuhkan.
- Foto & audio disajikan sebagai file statis dari `public/`, jadi pastikan
  file baru sudah ikut ter-commit sebelum push.
- Kalau mengganti foto dengan nama file yang sama, lakukan hard refresh
  (`Ctrl/Cmd + Shift + R`) atau tambahkan parameter `?v=2` pada `src` agar
  cache browser/CDN tidak menampilkan foto lama.

## Struktur proyek

```
birthday-scrapbook/
├─ app/
│  ├─ layout.tsx          # font (@fontsource), metadata, viewport
│  ├─ globals.css         # seluruh styling intro, HUD, preview, responsif
│  ├─ page.tsx            # / → <Experience/>
│  ├─ icon.svg            # favicon
│  └─ preview/page.tsx    # /preview → galeri datar semua halaman
├─ components/
│  ├─ Experience.tsx      # orkestrasi fase intro → morph → buku, HUD, audio, gesture
│  ├─ Intro.tsx           # penghitung 00→18, judul flip, tombol NEXT
│  ├─ HalftoneTrail.tsx   # jejak kursor halftone (canvas 2D + blend exclusion)
│  ├─ BookScene.tsx       # <Canvas> R3F tunggal (latar asap + buku)
│  ├─ Book.tsx            # lembaran 3D, shader halaman, kamera, quad asap
│  └─ PreviewGallery.tsx  # galeri /preview
├─ content/scrapbook.ts   # ★ SEMUA teks, foto, tata letak, musik
├─ lib/
│  ├─ types.ts            # skema konten (PageSpec, PhotoEl, TextEl, …)
│  ├─ renderPage.ts       # mesin gambar halaman ke Canvas 2D
│  ├─ textures.ts         # load font/foto, render semua halaman → texture 3D
│  └─ bookController.ts   # state view/progress, animasi balik halaman, logika drag
├─ scripts/generate-audio.mjs  # sintesis musik latar → MP3
├─ public/scrapbook/photos/    # foto (placeholder → ganti punyamu)
├─ public/scrapbook/audio/     # happy-birthday.mp3
├─ CONTENT-GUIDE.md       # panduan edit konten
└─ CREDITS.md             # kredit & lisensi aset placeholder
```

## Catatan teknis singkat

- **Satu sumber konten**: `content/scrapbook.ts` dirender ke tekstur per sisi
  — `spread` (halaman 1000×2 unit logis) dan `single` (1000 unit logis).
  Situs utama (`/`) selalu memakai `spread` di semua perangkat, ponsel maupun
  laptop; mode `single` hanya tersisa di `/preview` untuk mengecek varian
  tata letak ponsel lama.
- **Resolusi tekstur aman ponsel**: `spread` dirender 1,1× (1100×1571 per
  sisi) dan `single` 0,82× (820×1171). Percobaan HD (2×/1,5×) memicu halaman
  hitam di Chrome Android kelas menengah, jadi tekstur, anisotropi (8), dan
  DPR kanvas (maks 1,5 di ponsel, 2 di desktop) dijaga tetap ringan.
  Halaman digambar di kanvas software (`willReadFrequently`) dan dicek
  kelengkapannya di 9 titik kertas (render ulang sekali bila ada yang hilang),
  karena kanvas GPU Chrome Android bisa kehilangan isi yang sudah digambar di
  tengah render tanpa error. `/preview` memakai PNG lossless (bukan JPEG) dan
  melepas URL blob saat mode diganti.
- **Pratinjau sebelum dibuka**: selama buku masih tertutup (view 0), drag
  memutar `OrbitState` milik buku (yaw/pitch/roll) dan kamera memakai
  `INSPECT_FIT`. Saat dibuka, orbit kembali halus ke nol dan kamera beralih ke
  `CAMERA_FIT.spread`.
- **Elemen `span: true`** dipakai untuk foto yang menyambung melintasi dua
  halaman (foto sarapan di spread 1, foto piknik di spread 2). Elemen ini
  memakai koordinat spread `0..2000` dan harus ada di `elements` kedua halaman.
- **Drag & animasi** diatur `BookController`: drag mengikuti jari/pointer
  secara langsung; saat dilepas, halaman menuntaskan atau membatalkan balikan
  dengan durasi yang proporsional (0,55–1,7 detik, ease `power2.inOut`) —
  tidak ada snap instan.
- **Zoom, pan & tutup buku**: selama buku terbuka, `zoomRef` (0,5–2,4) dipakai
  `CameraRig` untuk mendekatkan kamera (wheel & pinch menyesuaikan nilainya);
  saat zoom ≠ 1×, `panRef` menggeser titik pandang bebas (dibatasi agar buku
  tetap sebagian terlihat), dan drag halaman ikut menyesuaikan skala zoom.
  Kembali ke 1× memusatkan pan lagi; tombol reset di HUD menyetel keduanya
  instan. Di view terakhir, aksi maju memanggil `closeBook()` →
  `controller.goTo(0, enterInspect, 0.45)` lalu kembali ke pratinjau berputar
  dengan orbit, zoom, dan pan direset.
- **Kontrol tersembunyi & a11y**: HUD dan gesture baru aktif setelah tekstur
  halaman siap; perubahan halaman diumumkan lewat live region, fokus pindah
  dari tombol NEXT ke wadah buku, dan `prefers-reduced-motion` mematikan
  morph/float/asap serta mempersingkat balikan halaman.
- **Keterbatasan**: jika foto gagal dimuat, halaman memakai gradasi langit
  sebagai fallback dan peringatan muncul di konsol browser. Teks note/panjang
  tidak di-auto-fit. `/preview/` ikut ter-deploy secara publik.
- **Kamera** menyesuaikan jarak agar spread utuh muat di layar dengan margin
  untuk HUD.
- Font dimuat lewat `@fontsource` (di-bundel lokal, tidak ada request ke
  Google Fonts): **Fraunces** (variable, display), **Kalam** (tulisan tangan),
  **Plus Jakarta Sans** (variable, label/tanggal).
- **Palet biru langit**: ink `#16324a`, cream `#eaf6ff`, paper `#f3faff`,
  vermilion→azure `#1c7fb8`, gold→sky `#8ad8ff`, rust `#1d6fa6`, rose
  `#9dc6ea`, blush `#d9edfc`, sage `#9dd8dc`, kraft `#bfdcf2`, oxblood→deep
  navy `#1a4d78`; latar `#071d31`. Kunci warna lama di `content/scrapbook.ts`
  dipertahankan dan dipetakan ke palet ini di `lib/renderPage.ts`.
