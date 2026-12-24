/**
 * ============================================================================
 *  EDIT ME — semua teks, foto, dan tata letak scrapbook ada di file ini.
 * ============================================================================
 *
 *  Panduan lengkap: lihat CONTENT-GUIDE.md di root project.
 *
 *  Aturan singkat:
 *  - Setiap halaman berukuran 1000 x 1428 "unit" (x ke kanan, y ke bawah).
 *  - Foto: ganti `src` dengan file di public/scrapbook/photos/, atur w/h.
 *  - Elemen dengan `span: true` digambar di koordinat SPREAD (0..2000) dan
 *    harus didaftarkan di kedua halaman (kiri & kanan) agar menyambung.
 *  - `only: "single"` = elemen hanya muncul di mode ponsel.
 *  - `mobile: null` menyembunyikan elemen di mode ponsel (single page);
 *    `mobile: { ... }` menimpa properti tertentu khusus mode ponsel.
 *  - Urutan gambar mengikuti `z` (kecil dulu, besar belakangan).
 */
import type {
  DoodleEl,
  NoteEl,
  PageSpec,
  PhotoEl,
  ScrapElement,
  ScrapbookContent,
  StampEl,
  StickerEl,
  TextEl,
} from "@/lib/types";

const PHOTO = "/scrapbook/photos";

/* -------------------------------------------------------------------------- */
/*  Small builders (biar konten di bawah tetap enak dibaca)                    */
/* -------------------------------------------------------------------------- */

const text = (t: Omit<TextEl, "type">): TextEl => ({ type: "text", ...t });
const note = (n: Omit<NoteEl, "type">): NoteEl => ({ type: "note", ...n });
const photo = (p: Omit<PhotoEl, "type">): PhotoEl => ({ type: "photo", ...p });
const sticker = (s: Omit<StickerEl, "type">): StickerEl => ({ type: "sticker", ...s });
const doodle = (d: Omit<DoodleEl, "type">): DoodleEl => ({ type: "doodle", ...d });
const stamp = (s: Omit<StampEl, "type">): StampEl => ({ type: "stamp", ...s });

/* -------------------------------------------------------------------------- */
/*  COVER — "Eighteen"                                                         */
/* -------------------------------------------------------------------------- */

const cover: PageSpec = {
  label: "Front cover",
  paper: "oxblood",
  elements: [
    text({ text: "A BIRTHDAY SCRAPBOOK", font: "mono", size: 21, weight: 700, letterSpacing: 5, color: "cream", opacity: 0.78, x: 80, y: 66, z: 5 }),
    text({ text: "VOL. 18", font: "mono", size: 21, weight: 700, letterSpacing: 5, color: "gold", x: 600, y: 66, w: 320, align: "right", z: 5 }),

    photo({
      src: `${PHOTO}/friends.jpg`,
      x: 104,
      y: 150,
      w: 796,
      h: 640,
      frame: "plain",
      border: 20,
      rotate: -1.6,
      focus: [0.5, 0.55],
      caption: "us, lately",
      z: 2,
    }),

    text({ text: "Eighteen", font: "display", italic: true, size: 196, weight: 700, letterSpacing: -4, color: "cream", x: 72, y: 826, rotate: -1, z: 3 }),
    sticker({ kind: "sparkle", x: 894, y: 892, size: 58, color: "gold", rotate: 10, z: 4 }),

    text({ text: "the little things that made us.", font: "hand", size: 58, weight: 700, color: "gold", x: 92, y: 1048, rotate: -1.5, z: 3 }),

    stamp({ main: "18\nYEARS", top: "JANUARY TWENTIETH", bottom: "2009 — 2027", size: 196, color: "gold", opacity: 0.92, x: 804, y: 1202, rotate: -8, z: 4 }),

    text({ text: "20 · 01 · 2027", font: "mono", size: 24, weight: 700, letterSpacing: 6, color: "gold", x: 80, y: 1294, z: 4 }),
    text({ text: "open me", font: "hand", size: 50, weight: 700, color: "cream", opacity: 0.86, x: 478, y: 1280, rotate: -3, z: 4 }),
    doodle({ kind: "arrow-curve", x: 622, y: 1276, w: 74, h: 48, color: "cream", stroke: 5, opacity: 0.6, z: 4 }),
  ],
};

/* -------------------------------------------------------------------------- */
/*  SPREAD 1 — "Slow Mornings"                                                 */
/* -------------------------------------------------------------------------- */

const breakfastSpanLeft = photo({
  src: `${PHOTO}/breakfast.jpg`,
  x: 470,
  y: 620,
  w: 1080,
  h: 540,
  frame: "plain",
  border: 18,
  rotate: -0.8,
  focus: [0.5, 0.5],
  span: true,
  z: 3,
  mobile: { x: 60, y: 556, w: 880, h: 600, rotate: -0.6 },
});

const breakfastSpanRight = photo({
  src: `${PHOTO}/breakfast.jpg`,
  x: 470,
  y: 620,
  w: 1080,
  h: 540,
  frame: "plain",
  border: 18,
  rotate: -0.8,
  focus: [0.5, 0.5],
  span: true,
  z: 3,
  mobile: null,
});

const p1: PageSpec = {
  label: "Slow mornings",
  paper: "ivory",
  folio: "01",
  elements: [
    text({ text: "CHAPTER ONE", font: "mono", size: 21, weight: 700, letterSpacing: 6, color: "vermilion", x: 80, y: 74, z: 5 }),
    text({ text: "Slow", font: "display", size: 138, weight: 700, letterSpacing: -2, color: "ink", x: 72, y: 104, z: 5 }),
    text({ text: "Mornings", font: "display", italic: true, size: 138, weight: 700, letterSpacing: -2, color: "ink", x: 72, y: 230, z: 5 }),
    text({
      text: "sarapan di kasur, kopi yang masih hangat, dan bunga yang lupa kita taruh di vas.",
      font: "hand",
      size: 46,
      weight: 600,
      color: "ink",
      opacity: 0.82,
      w: 366,
      x: 82,
      y: 398,
      lineHeight: 1.1,
      z: 5,
      mobile: { w: 840 },
    }),

    photo({
      src: `${PHOTO}/breakfast.jpg`,
      x: 80,
      y: 716,
      w: 288,
      h: 356,
      frame: "polaroid",
      border: 16,
      rotate: -3,
      focus: [0.5, 0.5],
      caption: "kopi pagi",
      tape: "top",
      tapeColor: "gold",
      tapePattern: "solid",
      z: 6,
      mobile: { x: 72, y: 1046, w: 252, h: 310, rotate: -3 },
    }),
    text({
      text: "tidak ada yang perlu diburu pagi ini.",
      font: "hand",
      size: 46,
      weight: 600,
      color: "ink",
      opacity: 0.9,
      w: 300,
      x: 84,
      y: 1120,
      rotate: -1.5,
      z: 6,
      mobile: { x: 386, y: 1170, w: 380, size: 52 },
    }),
    sticker({ kind: "sparkle", x: 402, y: 1128, size: 52, color: "vermilion", rotate: 8, z: 6, mobile: { x: 776, y: 1184, size: 56 } }),

    breakfastSpanLeft,
  ],
};

const p2: PageSpec = {
  label: "Slow mornings (right)",
  paper: "ivory-dots",
  folio: "02",
  elements: [
    breakfastSpanRight,

    text({
      text: "rumah itu ternyata bisa berupa orang.",
      font: "hand",
      size: 48,
      weight: 600,
      color: "ink",
      opacity: 0.85,
      w: 300,
      x: 104,
      y: 132,
      rotate: -2,
      z: 4,
      mobile: { x: 84, y: 128, w: 330 },
    }),
    doodle({ kind: "underline-double", x: 110, y: 300, w: 272, h: 32, color: "vermilion", stroke: 5, rotate: -2, opacity: 0.85, z: 4, mobile: { x: 92, y: 306, w: 280 } }),

    note({
      text: "kebahagiaan itu sederhana: bangun kesiangan, teh manis, dan kamu.",
      bg: "butter",
      font: "hand",
      size: 46,
      weight: 600,
      color: "ink",
      w: 388,
      h: 372,
      x: 552,
      y: 86,
      rotate: 2,
      padding: 42,
      torn: "bottom",
      tape: "top",
      tapeColor: "gold",
      tapePattern: "solid",
      z: 4,
      mobile: { x: 478, y: 88, w: 452, h: 356 },
    }),
    sticker({ kind: "daisy", x: 514, y: 118, size: 74, rotate: -12, z: 5, mobile: { x: 448, y: 120, size: 78 } }),

    photo({
      src: `${PHOTO}/flowers.jpg`,
      only: "single",
      x: 116,
      y: 468,
      w: 500,
      h: 610,
      frame: "polaroid",
      border: 18,
      rotate: 2.2,
      focus: [0.5, 0.5],
      caption: "bunga meja",
      tape: "top",
      tapeColor: "rose",
      tapePattern: "solid",
      z: 5,
    }),

    text({
      text: "pelan-pelan saja, kita tidak sedang terburu-buru.",
      font: "hand",
      size: 52,
      weight: 700,
      color: "vermilion",
      w: 400,
      x: 566,
      y: 1184,
      rotate: -1,
      z: 5,
      mobile: { x: 110, y: 1128, w: 580, size: 58 },
    }),
    stamp({ main: "SLOW\nMORNINGS", top: "CHAPTER ONE", bottom: "TAKE YOUR TIME", size: 180, color: "rust", opacity: 0.8, x: 250, y: 1258, rotate: -7, z: 4, mobile: { x: 790, y: 1230, size: 190, rotate: -7 } }),
  ],
};

/* -------------------------------------------------------------------------- */
/*  SPREAD 2 — "Us, Out There"                                                 */
/* -------------------------------------------------------------------------- */

const picnicSpanLeft = photo({
  src: `${PHOTO}/picnic.jpg`,
  x: 470,
  y: 600,
  w: 1080,
  h: 540,
  frame: "plain",
  border: 18,
  rotate: -0.8,
  focus: [0.5, 0.5],
  span: true,
  z: 3,
  mobile: { x: 60, y: 620, w: 880, h: 530, rotate: -0.6 },
});

const picnicSpanRight = photo({
  src: `${PHOTO}/picnic.jpg`,
  x: 470,
  y: 600,
  w: 1080,
  h: 540,
  frame: "plain",
  border: 18,
  rotate: -0.8,
  focus: [0.5, 0.5],
  span: true,
  z: 3,
  mobile: null,
});

const p3: PageSpec = {
  label: "Us, out there",
  paper: "ivory",
  folio: "03",
  elements: [
    text({ text: "CHAPTER TWO", font: "mono", size: 21, weight: 700, letterSpacing: 6, color: "vermilion", x: 80, y: 74, z: 5 }),
    text({ text: "Us,", font: "display", size: 138, weight: 700, letterSpacing: -2, color: "ink", x: 72, y: 104, z: 5 }),
    text({ text: "out there.", font: "display", italic: true, size: 138, weight: 700, letterSpacing: -2, color: "ink", x: 72, y: 230, z: 5 }),
    text({
      text: "perjalanan jauh, malam yang panjang, dan langit yang tidak pernah sama.",
      font: "hand",
      size: 46,
      weight: 600,
      color: "ink",
      opacity: 0.82,
      w: 366,
      x: 82,
      y: 398,
      lineHeight: 1.1,
      z: 5,
      mobile: { w: 560 },
    }),

    photo({
      src: `${PHOTO}/heart.jpg`,
      x: 694,
      y: 104,
      w: 240,
      h: 312,
      frame: "polaroid",
      border: 16,
      rotate: 3,
      focus: [0.5, 0.4],
      caption: "kamu & senja",
      tape: "top",
      tapeColor: "vermilion",
      tapePattern: "solid",
      z: 4,
    }),

    picnicSpanLeft,

    photo({
      src: `${PHOTO}/roadtrip.jpg`,
      x: 80,
      y: 700,
      w: 284,
      h: 352,
      frame: "polaroid",
      border: 16,
      rotate: -3,
      focus: [0.5, 0.5],
      caption: "road trip",
      tape: "top-left",
      tapeColor: "rose",
      tapePattern: "solid",
      z: 6,
      mobile: { x: 76, y: 1024, w: 262, h: 326, rotate: -3.5 },
    }),
    text({
      text: "jauh sedikit, tidak apa-apa.",
      font: "hand",
      size: 46,
      weight: 600,
      color: "ink",
      opacity: 0.9,
      w: 300,
      x: 84,
      y: 1110,
      rotate: -1.5,
      z: 6,
      mobile: { x: 392, y: 1160, w: 430, size: 52, rotate: -1.5 },
    }),
    sticker({ kind: "sparkle", x: 390, y: 1118, size: 48, color: "gold", rotate: 10, z: 6, mobile: { x: 846, y: 1184, size: 48 } }),

    stamp({ main: "GOOD\nTIMES", top: "US, OUT THERE", bottom: "MORE TO COME", size: 176, color: "rust", opacity: 0.78, x: 608, y: 1238, rotate: -8, z: 4, mobile: null }),
  ],
};

const p4: PageSpec = {
  label: "Us, out there (right)",
  paper: "blush",
  folio: "04",
  elements: [
    picnicSpanRight,

    photo({
      src: `${PHOTO}/sunset.jpg`,
      x: 84,
      y: 86,
      w: 280,
      h: 352,
      frame: "polaroid",
      border: 16,
      rotate: -2.5,
      focus: [0.5, 0.5],
      caption: "tepi laut",
      tape: "top",
      tapeColor: "sage",
      tapePattern: "solid",
      z: 4,
      mobile: { x: 84, y: 96, w: 264, h: 336, rotate: -2.5 },
    }),
    note({
      text: "tidak semua perjalanan itu jauh. kadang cukup ke ujung kota, beli es teh, lalu pulang sambil cerita.",
      bg: "white",
      font: "hand",
      size: 42,
      weight: 600,
      color: "ink",
      w: 446,
      h: 330,
      x: 460,
      y: 86,
      rotate: 2,
      padding: 38,
      torn: "bottom",
      tape: "top",
      tapeColor: "vermilion",
      tapePattern: "stripes",
      z: 4,
      mobile: { x: 392, y: 88, w: 528, h: 310 },
    }),

    photo({
      src: `${PHOTO}/balloons.jpg`,
      x: 648,
      y: 470,
      w: 264,
      h: 330,
      frame: "polaroid",
      border: 16,
      rotate: 2.5,
      focus: [0.5, 0.5],
      caption: "naik tinggi",
      tape: "top",
      tapeColor: "gold",
      tapePattern: "dots",
      z: 5,
      mobile: { x: 92, y: 466, w: 462, h: 604, rotate: 2 },
    }),
    text({
      text: "ke mana pun, bareng kamu.",
      font: "hand",
      size: 46,
      weight: 600,
      color: "ink",
      opacity: 0.9,
      w: 280,
      x: 640,
      y: 826,
      rotate: -1.5,
      z: 5,
      mobile: { x: 600, y: 508, w: 320, size: 48 },
    }),
    sticker({ kind: "heart", only: "single", x: 618, y: 1092, size: 56, color: "vermilion", rotate: 10, z: 5 }),

    photo({
      src: `${PHOTO}/sparklers.jpg`,
      x: 664,
      y: 1012,
      w: 250,
      h: 312,
      frame: "polaroid",
      border: 16,
      rotate: -2,
      focus: [0.5, 0.45],
      caption: "sparklers",
      tape: "top",
      tapeColor: "rose",
      tapePattern: "solid",
      z: 5,
      mobile: { x: 636, y: 700, w: 260, h: 322, rotate: -2 },
    }),

    note({
      text: "18 tahun, dan kamu masih jadi orang paling seru yang aku kenal.",
      bg: "kraft",
      font: "hand",
      size: 42,
      weight: 600,
      color: "ink",
      w: 560,
      h: 196,
      x: 80,
      y: 1148,
      rotate: -1.5,
      align: "left",
      valign: "middle",
      padding: 30,
      tape: "top",
      tapeColor: "vermilion",
      tapePattern: "stripes",
      z: 4,
    }),
  ],
};

/* -------------------------------------------------------------------------- */
/*  CLOSING — the letter                                                       */
/* -------------------------------------------------------------------------- */

const closing: PageSpec = {
  label: "The letter",
  paper: "ivory",
  folio: "05",
  elements: [
    text({ text: "THE LAST PAGE", font: "mono", size: 21, weight: 700, letterSpacing: 6, color: "vermilion", x: 80, y: 74, z: 5 }),
    text({ text: "Happy", font: "display", size: 126, weight: 700, letterSpacing: -2, color: "ink", x: 72, y: 102, z: 5 }),
    text({ text: "18th,", font: "display", italic: true, size: 126, weight: 700, letterSpacing: -2, color: "vermilion", x: 72, y: 214, z: 5 }),
    text({ text: "buat kamu, yang hari ini genap delapan belas.", font: "hand", size: 48, weight: 600, color: "ink", opacity: 0.84, x: 82, y: 368, z: 5 }),

    note({
      text: [
        "selamat ulang tahun yang ke-18, sayang.",
        "",
        "terima kasih sudah tumbuh jadi diri kamu yang sekarang — yang baik hati, keras kepala kalau soal prinsip, dan selalu bisa bikin hari biasa jadi lucu.",
        "",
        "semoga tahun ini kamu dikelilingi orang-orang yang menghargaimu, diberi keberanian buat mimpi yang lebih besar, dan cukup istirahat buat menjalaninya.",
        "",
        "aku tidak tahu kamu akan jadi apa nanti, tapi aku senang bisa lihat kamu sampai di sini.",
      ].join("\n"),
      bg: "white",
      font: "hand",
      size: 39,
      weight: 600,
      color: "ink",
      w: 846,
      h: 706,
      x: 78,
      y: 432,
      rotate: -0.8,
      padding: 46,
      lineHeight: 1.04,
      lining: "lines",
      torn: "bottom",
      tape: "top",
      tapeColor: "gold",
      tapePattern: "solid",
      z: 3,
    }),

    text({ text: "dengan sayang,", font: "hand", size: 56, weight: 700, color: "ink", x: 106, y: 1170, rotate: -2.5, z: 5 }),
    text({ text: "aku.", font: "hand", size: 56, weight: 700, color: "vermilion", x: 392, y: 1196, rotate: -4, z: 5 }),
    sticker({ kind: "heart", x: 518, y: 1218, size: 42, color: "vermilion", rotate: -8, z: 5 }),

    photo({
      src: `${PHOTO}/cake.jpg`,
      x: 706,
      y: 1098,
      w: 218,
      h: 288,
      frame: "polaroid",
      border: 14,
      rotate: 3.5,
      focus: [0.5, 0.55],
      caption: "make a wish",
      tape: "corners",
      tapeColor: "rose",
      tapePattern: "solid",
      z: 5,
    }),
  ],
};

/* -------------------------------------------------------------------------- */
/*  BACK COVER — "Happy Birthday"                                              */
/* -------------------------------------------------------------------------- */

const back: PageSpec = {
  label: "Back cover",
  paper: "oxblood",
  elements: [
    text({ text: "A BIRTHDAY SCRAPBOOK", font: "mono", size: 21, weight: 700, letterSpacing: 5, color: "cream", opacity: 0.78, x: 80, y: 66, z: 5 }),
    text({ text: "VOL. 18", font: "mono", size: 21, weight: 700, letterSpacing: 5, color: "gold", x: 600, y: 66, w: 320, align: "right", z: 5 }),

    stamp({ main: "HAPPY\nBIRTHDAY", top: "JANUARY TWENTIETH", bottom: "EIGHTEEN YEARS YOUNG", size: 232, color: "gold", opacity: 0.9, x: 500, y: 300, rotate: -6, z: 3 }),

    text({ text: "Happy", font: "display", size: 178, weight: 700, letterSpacing: -3, color: "cream", x: 72, y: 492, w: 856, align: "center", z: 4 }),
    text({ text: "Birthday", font: "display", italic: true, size: 178, weight: 700, letterSpacing: -3, color: "gold", x: 72, y: 650, w: 856, align: "center", z: 4 }),
    sticker({ kind: "sparkle", x: 910, y: 540, size: 50, color: "gold", rotate: 12, z: 5 }),
    sticker({ kind: "sparkle", x: 112, y: 900, size: 44, color: "gold", rotate: -10, z: 5 }),

    text({ text: "see you on the next page.", font: "hand", size: 62, weight: 700, color: "cream", opacity: 0.92, x: 72, y: 922, w: 856, align: "center", rotate: -1.2, z: 5 }),
    doodle({ kind: "underline-double", x: 280, y: 1008, w: 440, h: 34, color: "gold", stroke: 6, rotate: -1.2, opacity: 0.9, z: 5 }),
    sticker({ kind: "heart", x: 500, y: 1090, size: 54, color: "rose", rotate: -8, z: 5 }),

    text({ text: "20 · 01 · 2027", font: "mono", size: 24, weight: 700, letterSpacing: 6, color: "gold", x: 72, y: 1296, z: 5 }),
    text({ text: "MADE WITH LOVE & TOO MUCH TAPE", font: "mono", size: 17, weight: 700, letterSpacing: 4, color: "cream", opacity: 0.5, x: 360, y: 1300, w: 568, align: "right", z: 5 }),
  ],
};

/* -------------------------------------------------------------------------- */
/*  INTRO + MUSIC                                                              */
/* -------------------------------------------------------------------------- */

export const SCRAPBOOK: ScrapbookContent = {
  intro: {
    eyebrowLeft: "A Birthday Scrapbook",
    eyebrowRight: "2009 — 2027",
    counterTarget: 18,
    counterLabel: "Years",
    titleOld: "Eighteen Years Passed",
    titleNew: "Happy Birthday",
    subtitle: "Twenty January, two thousand twenty-seven. A little book of things worth keeping.",
    subtitleAfter: "Eighteen years of you, and a whole book of little things worth keeping. Turn the page when you're ready.",
    nextLabel: "NEXT",
    bookBrand: "A Birthday Scrapbook",
    hintSpread: "klik atau geser halaman untuk membalik",
    hintSingle: "geser untuk membalik halaman",
  },
  music: {
    src: "/scrapbook/audio/happy-birthday.mp3",
    volume: 0.6,
  },
  pages: { cover, p1, p2, p3, p4, closing, back },
};

export default SCRAPBOOK;
