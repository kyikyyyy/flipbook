#!/usr/bin/env node
/**
 * generate-audio.mjs — membuat lagu "Happy Birthday" instrumental yang tenang
 * (music box + piano lembut + pad hangat + bass) lalu mengubahnya ke MP3.
 *
 *   npm run generate:audio
 *
 * Hasil: public/scrapbook/audio/happy-birthday.mp3 (loop mulus, ±70 detik).
 * Lagu "Happy Birthday to You" sudah menjadi domain publik (AS, 2016).
 * Butuh `ffmpeg` dengan encoder libmp3lame untuk konversi MP3.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const OUT_DIR = join(ROOT, "public", "scrapbook", "audio");
const WAV_PATH = join(tmpdir(), "happy-birthday-scrapbook.wav");
const MP3_PATH = join(OUT_DIR, "happy-birthday.mp3");

/* ----------------------------- timing ----------------------------- */
const SR = 44100;
const BPM = 72;
const BEAT = 60 / BPM;
const BAR = BEAT * 3;
const TOTAL_BARS = 28;
const LOOP = TOTAL_BARS * BAR; // 70 detik
const TAIL = 5.0;
const N = Math.ceil((LOOP + TAIL) * SR);
const LOOP_N = Math.round(LOOP * SR);

/* ----------------------------- helpers ----------------------------- */
const NOTE_IDX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midiOf(name) {
  const m = /^([A-G])(b|#)?(-?\d)$/.exec(name);
  if (!m) throw new Error(`Nada tidak dikenal: ${name}`);
  const acc = m[2] === "b" ? -1 : m[2] === "#" ? 1 : 0;
  return 12 * (Number(m[3]) + 1) + NOTE_IDX[m[1]] + acc;
}
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(20270120);

/* ----------------------------- buffers ----------------------------- */
const dryL = new Float32Array(N);
const dryR = new Float32Array(N);
const wetL = new Float32Array(N); // kirim ke reverb
const wetR = new Float32Array(N);

function panGains(pan) {
  const p = clamp(pan, -1, 1);
  const a = ((p + 1) * Math.PI) / 4;
  return [Math.cos(a), Math.sin(a)];
}

/** Nada tunggal dengan partial inharmonik + decay eksponensial. */
function pluck(t0, midi, amp, { pan = 0, ratios, gains, decays, dur, attack = 0.004, reverb = 0.5 }) {
  const f = hz(midi);
  const start = Math.floor(t0 * SR);
  const len = Math.floor(dur * SR);
  const [gl, gr] = panGains(pan);
  const k = Math.min(1, Math.abs(pan) * 2);
  const sendL = reverb * (1 - k * 0.7);
  const sendR = reverb * (1 - k * 0.3);
  for (let i = 0; i < len; i++) {
    const idx = start + i;
    if (idx >= N) break;
    const t = i / SR;
    let s = 0;
    for (let p = 0; p < ratios.length; p++) {
      const fr = f * ratios[p];
      if (fr > SR * 0.45) continue;
      s += gains[p] * Math.sin(2 * Math.PI * fr * t) * Math.exp(-t / decays[p]);
    }
    const env = Math.min(1, t / attack);
    s *= amp * env;
    const l = s * gl;
    const r = s * gr;
    dryL[idx] += l;
    dryR[idx] += r;
    wetL[idx] += l * sendL;
    wetR[idx] += r * sendR;
  }
}

/** Music box: lonceng kecil yang cerah. */
function musicBox(t0, name, amp, pan = 0, dur = 2.6) {
  pluck(t0, typeof name === "string" ? midiOf(name) : name, amp, {
    pan,
    ratios: [1, 2.004, 3.012, 4.19, 5.46],
    gains: [1, 0.38, 0.16, 0.08, 0.035],
    decays: [1.5, 0.95, 0.55, 0.32, 0.22],
    dur: Math.min(dur, 2.6),
    attack: 0.003,
    reverb: 0.55,
  });
}

/** Piano lembut (felt piano). */
function piano(t0, name, amp, pan = 0, dur = 3.0) {
  pluck(t0, typeof name === "string" ? midiOf(name) : name, amp, {
    pan,
    ratios: [1, 2.002, 3.006, 4.01, 5.02, 6.03],
    gains: [1, 0.34, 0.13, 0.06, 0.028, 0.012],
    decays: [1.9, 1.15, 0.72, 0.48, 0.32, 0.24],
    dur: Math.min(dur, 3.2),
    attack: 0.007,
    reverb: 0.45,
  });
}

/** Bass sine yang bulat dan pendek. */
function bass(t0, midi, amp, dur) {
  const f = hz(midi);
  const start = Math.floor(t0 * SR);
  const len = Math.floor(dur * SR);
  for (let i = 0; i < len; i++) {
    const idx = start + i;
    if (idx >= N) break;
    const t = i / SR;
    const env = Math.min(1, t / 0.03) * Math.exp(-t / 1.1) * Math.min(1, Math.max(0, (dur - t) / 0.25));
    const s = amp * env * (Math.sin(2 * Math.PI * f * t) + 0.22 * Math.sin(4 * Math.PI * f * t) * Math.exp(-t / 0.5));
    dryL[idx] += s * 0.707;
    dryR[idx] += s * 0.707;
    wetL[idx] += s * 0.05;
    wetR[idx] += s * 0.05;
  }
}

/** Pad hangat (koor pelan dengan detune kiri/kanan). */
function pad(t0, notes, dur, amp) {
  const attack = 0.9;
  const release = 1.2;
  const total = dur + release;
  const start = Math.floor(t0 * SR);
  const len = Math.floor(total * SR);
  for (const name of notes) {
    const f = hz(typeof name === "string" ? midiOf(name) : name);
    const fl = f * 1.0018;
    const fr = f * 0.9982;
    const ph = rand() * Math.PI * 2;
    for (let i = 0; i < len; i++) {
      const idx = start + i;
      if (idx >= N) break;
      const t = i / SR;
      let env = Math.min(1, t / attack);
      if (t > dur) env *= Math.max(0, 1 - (t - dur) / release);
      env = env * env * (3 - 2 * env);
      const l = amp * env * (Math.sin(2 * Math.PI * fl * t + ph) + 0.2 * Math.sin(4 * Math.PI * fl * t + ph * 1.7) + 0.06 * Math.sin(6 * Math.PI * fl * t));
      const r = amp * env * (Math.sin(2 * Math.PI * fr * t + ph * 0.7) + 0.2 * Math.sin(4 * Math.PI * fr * t + ph) + 0.06 * Math.sin(6 * Math.PI * fr * t + 0.5));
      dryL[idx] += l;
      dryR[idx] += r;
      wetL[idx] += l * 0.35;
      wetR[idx] += r * 0.35;
    }
  }
}

/* ----------------------------- harmony ----------------------------- */
const CHORDS = {
  F: {
    root: "F2",
    fifth: "C3",
    piano: ["F3", "A3", "C4", "F4"],
    pad: ["F3", "C4", "F4", "A4"],
    arp: ["C5", "F5", "A5", "C6", "A5", "F5"],
  },
  C: {
    root: "C3",
    fifth: "G3",
    piano: ["G3", "C4", "E4", "G4"],
    pad: ["E3", "G3", "C4", "G4"],
    arp: ["G4", "C5", "E5", "G5", "E5", "C5"],
  },
  C7: {
    root: "C3",
    fifth: "G3",
    piano: ["E3", "G3", "Bb3", "C4"],
    pad: ["E3", "G3", "C4", "Bb4"],
    arp: ["C5", "E5", "G5", "Bb5", "G5", "E5"],
  },
  Dm: {
    root: "D3",
    fifth: "A2",
    piano: ["A3", "D4", "F4", "A4"],
    pad: ["A3", "D4", "F4", "A4"],
    arp: ["D5", "F5", "A5", "D6", "A5", "F5"],
  },
  Bb: {
    root: "Bb2",
    fifth: "F3",
    piano: ["Bb3", "D4", "F4", "Bb4"],
    pad: ["Bb3", "D4", "F4", "Bb4"],
    arp: ["D5", "F5", "Bb5", "D6", "Bb5", "F5"],
  },
};

/** Melodi Happy Birthday (satu oktaf di atas nada asli), per bar (3 ketuk). */
const MELODY = [
  [[1, "D5"], [1, "C5"], [1, "F5"]],
  [[2, "E5"], [0.5, "C5"], [0.5, "C5"]],
  [[1, "D5"], [1, "C5"], [1, "G5"]],
  [[2, "F5"], [0.5, "C5"], [0.5, "C5"]],
  [[1, "C6"], [1, "A5"], [1, "F5"]],
  [[1, "E5"], [1, "D5"], [0.5, "Bb5"], [0.5, "Bb5"]],
  [[1, "A5"], [1, "F5"], [1, "G5"]],
  [[3, "F5"]],
];
const MELODY_CHORDS = ["F", "C", "C7", "F", "F", "C7", "F", "F"];

const INTRO_CHORDS = ["F", "Dm", "Bb", "C7"];
const INTERLUDE_CHORDS = ["F", "Bb", "C", "C7"];
const OUTRO_CHORDS = ["F", "Dm", "Bb", "C7"];

const barT = (bar, beat = 0) => bar * BAR + beat * BEAT;

/* ----------------------------- arrangement ----------------------------- */

function addPadAndBass(bar, chordName, level = 1, withFifth = false) {
  const ch = CHORDS[chordName];
  pad(barT(bar), ch.pad, BAR + 0.15, 0.03 * level);
  bass(barT(bar), midiOf(ch.root), 0.2 * level, BEAT * 1.9);
  if (withFifth) bass(barT(bar, 2), midiOf(ch.fifth), 0.085 * level, BEAT * 0.95);
}

function addArp(bar, chordName, level = 1, octaveShift = 0) {
  const ch = CHORDS[chordName];
  ch.arp.forEach((n, i) => {
    const midi = midiOf(n) + octaveShift;
    musicBox(barT(bar, i * 0.5), midi, 0.15 * level * (i === 0 ? 1.08 : i % 2 === 0 ? 0.92 : 1), (i % 2 === 0 ? -0.32 : 0.32) + (rand() - 0.5) * 0.12);
  });
}

function addPianoChord(bar, chordName, amp = 0.085, beat = 0, notes = null) {
  const ch = CHORDS[chordName];
  const list = notes ?? ch.piano;
  list.forEach((n, i) => {
    piano(barT(bar, beat) + i * 0.022 + rand() * 0.012, n, amp, -0.25 + (i / Math.max(1, list.length - 1)) * 0.5, 2.8);
  });
}

function addMelody(bar, { box = 0.3, pianoAmp = 0, pianoOctave = -1 } = {}) {
  MELODY.forEach((barNotes, mi) => {
    let beat = 0;
    for (const [dur, note] of barNotes) {
      const t = barT(bar + mi, beat);
      if (box > 0) {
        musicBox(t, note, box, (rand() - 0.5) * 0.22, 2.8);
        // kilau oktaf sangat pelan untuk memperkaya nada
        musicBox(t + 0.012, midiOf(note) + 12, box * 0.16, 0.3, 1.8);
      }
      if (pianoAmp > 0) {
        piano(t, midiOf(note) + 12 * pianoOctave, pianoAmp, -0.08, 3.0);
      }
      beat += dur;
    }
  });
}

/* ----- Intro: bar 0–3 ----- */
INTRO_CHORDS.forEach((c, i) => {
  addPadAndBass(i, c, 0.95);
  addArp(i, c, 0.85);
  addPianoChord(i, c, 0.07);
});

/* ----- Verse 1: bar 4–11 (pickup di bar 3 ketuk 3) ----- */
musicBox(barT(3, 2), "C5", 0.3, -0.1, 2.2);
musicBox(barT(3, 2.5), "C5", 0.3, 0.12, 2.2);
MELODY_CHORDS.forEach((c, i) => {
  const bar = 4 + i;
  addPadAndBass(bar, c, 0.9);
  addArp(bar, c, 0.62);
  addPianoChord(bar, c, 0.075);
});
addMelody(4, { box: 0.32 });

/* ----- Interlude: bar 12–15 ----- */
INTERLUDE_CHORDS.forEach((c, i) => {
  const bar = 12 + i;
  addPadAndBass(bar, c, 1.0, i >= 2);
  addArp(bar, c, 0.8);
  addPianoChord(bar, c, 0.08);
  // arpeggio piano lembut di ketuk 2 & 3
  const ch = CHORDS[c];
  piano(barT(bar, 1), ch.piano[1], 0.07, 0.2, 2.4);
  piano(barT(bar, 1.5), ch.piano[2], 0.06, 0.28, 2.4);
  piano(barT(bar, 2), ch.piano[3], 0.065, 0.18, 2.4);
});

/* ----- Verse 2: bar 16–23 (pickup di bar 15 ketuk 3) ----- */
musicBox(barT(15, 2), "C5", 0.28, -0.12, 2.2);
musicBox(barT(15, 2.5), "C5", 0.28, 0.12, 2.2);
piano(barT(15, 2), "C4", 0.2, -0.05, 2.4);
piano(barT(15, 2.5), "C4", 0.2, 0.05, 2.4);
MELODY_CHORDS.forEach((c, i) => {
  const bar = 16 + i;
  addPadAndBass(bar, c, 1.0, true);
  addArp(bar, c, 0.55);
  addPianoChord(bar, c, 0.085);
  addPianoChord(bar, c, 0.055, 2, [CHORDS[c].piano[1], CHORDS[c].piano[2]]);
});
addMelody(16, { box: 0.27, pianoAmp: 0.2, pianoOctave: -1 });

/* ----- Outro: bar 24–27 ----- */
OUTRO_CHORDS.forEach((c, i) => {
  const bar = 24 + i;
  addPadAndBass(bar, c, 0.9, i >= 1);
  addArp(bar, c, i === 0 ? 0.7 : 0.55 * (1 - i * 0.14));
  addPianoChord(bar, c, 0.07 - i * 0.012);
});
// sentuhan akhir: nada F5 music box yang menggantung sebelum loop
musicBox(barT(27, 2), "F5", 0.16, 0.1, 2.6);
musicBox(barT(27, 2.5), "A5", 0.12, -0.2, 2.4);

/* ----------------------------- reverb ----------------------------- */
function freeverbChannel(input, { room = 0.86, damp = 0.22, spread = 0 }) {
  const out = new Float32Array(input.length);
  const combDelays = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
  const apDelays = [556, 441, 341, 225];
  const combs = combDelays.map((d) => ({ buf: new Float32Array(d + spread), idx: 0, store: 0 }));
  const aps = apDelays.map((d) => ({ buf: new Float32Array(d + spread), idx: 0 }));
  const d1 = damp;
  const d2 = 1 - damp;
  for (let i = 0; i < input.length; i++) {
    const x = input[i] * 0.015;
    let acc = 0;
    for (let c = 0; c < combs.length; c++) {
      const cb = combs[c];
      const y = cb.buf[cb.idx];
      cb.store = y * d2 + cb.store * d1;
      cb.buf[cb.idx] = x + cb.store * room;
      cb.idx = cb.idx + 1 >= cb.buf.length ? 0 : cb.idx + 1;
      acc += y;
    }
    for (let a = 0; a < aps.length; a++) {
      const ap = aps[a];
      const b = ap.buf[ap.idx];
      ap.buf[ap.idx] = acc + b * 0.5;
      ap.idx = ap.idx + 1 >= ap.buf.length ? 0 : ap.idx + 1;
      acc = b - acc;
    }
    out[i] = acc;
  }
  return out;
}

console.log("Merender reverb…");
const revL = freeverbChannel(wetL, { spread: 0 });
const revR = freeverbChannel(wetR, { spread: 23 });

const mixL = new Float32Array(N);
const mixR = new Float32Array(N);
for (let i = 0; i < N; i++) {
  mixL[i] = dryL[i] + revL[i] * 0.9;
  mixR[i] = dryR[i] + revR[i] * 0.9;
}

/* Lipat ekor reverb ke awal supaya loop mulus tanpa jeda. */
for (let i = LOOP_N; i < N; i++) {
  mixL[i - LOOP_N] += mixL[i];
  mixR[i - LOOP_N] += mixR[i];
}

/* Normalisasi + limiter lembut. */
let peak = 0;
for (let i = 0; i < LOOP_N; i++) {
  const a = Math.max(Math.abs(mixL[i]), Math.abs(mixR[i]));
  if (a > peak) peak = a;
}
const gain = peak > 0 ? 0.86 / peak : 1;
for (let i = 0; i < LOOP_N; i++) {
  mixL[i] = Math.tanh(mixL[i] * gain * 1.05) / Math.tanh(1.05);
  mixR[i] = Math.tanh(mixR[i] * gain * 1.05) / Math.tanh(1.05);
}

/* ----------------------------- WAV ----------------------------- */
console.log("Menulis WAV…");
const dataBytes = LOOP_N * 2 * 2;
const wav = Buffer.alloc(44 + dataBytes);
wav.write("RIFF", 0);
wav.writeUInt32LE(36 + dataBytes, 4);
wav.write("WAVE", 8);
wav.write("fmt ", 12);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(2, 22);
wav.writeUInt32LE(SR, 24);
wav.writeUInt32LE(SR * 4, 28);
wav.writeUInt16LE(4, 32);
wav.writeUInt16LE(16, 34);
wav.write("data", 36);
wav.writeUInt32LE(dataBytes, 40);
for (let i = 0; i < LOOP_N; i++) {
  const l = Math.round(clamp(mixL[i], -1, 1) * 32767);
  const r = Math.round(clamp(mixR[i], -1, 1) * 32767);
  wav.writeInt16LE(l, 44 + i * 4);
  wav.writeInt16LE(r, 44 + i * 4 + 2);
}
writeFileSync(WAV_PATH, wav);

/* Sementara: ubah ke MP3. Jika ffmpeg tidak ada, simpan WAV saja. */
mkdirSync(OUT_DIR, { recursive: true });
let converted = false;
try {
  execFileSync(
    "ffmpeg",
    ["-y", "-loglevel", "error", "-i", WAV_PATH, "-codec:a", "libmp3lame", "-b:a", "160k", "-ar", "44100", "-metadata", "title=Happy Birthday (Music Box)", "-metadata", "artist=Birthday Scrapbook", MP3_PATH],
    { stdio: "inherit" },
  );
  converted = true;
} catch (err) {
  console.warn("ffmpeg gagal / tidak tersedia:", err.message);
}
if (converted) {
  unlinkSync(WAV_PATH);
  console.log(`Selesai: ${MP3_PATH} (${(LOOP).toFixed(1)} detik, loop mulus)`);
} else {
  const fallback = join(OUT_DIR, "happy-birthday.wav");
  writeFileSync(fallback, wav);
  unlinkSync(WAV_PATH);
  console.log(`ffmpeg tidak tersedia — WAV disimpan di ${fallback}`);
}
