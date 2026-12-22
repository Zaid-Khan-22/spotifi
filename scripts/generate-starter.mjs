/**
 * Generates lightweight, pleasant, 100% offline-ready starter audio tracks (16-bit mono WAV, 22050Hz),
 * bespoke SVG cover artwork, public/starter/catalog.json, and real PNG PWA icons (no external deps).
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(process.cwd());
const starterDir = path.join(root, 'public', 'starter');
const audioDir = path.join(starterDir, 'audio');
const coverDir = path.join(starterDir, 'covers');
const iconDir = path.join(root, 'public', 'icons');

for (const dir of [starterDir, audioDir, coverDir, iconDir]) {
  fs.mkdirSync(dir, { recursive: true });
}

// --- Pure JS PNG encoder for crisp PWA / Android icons ---
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) {
    c = (c >>> 8) ^ crcTable[(c ^ buf[i]) & 0xff];
  }
  return (c ^ -1) >>> 0;
}
const crcTable = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[i] = c >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.concat([t, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcBuf), 0);
  return Buffer.concat([len, t, data, crc]);
}

function createIconPng(size) {
  const raw = Buffer.alloc(size * (1 + size * 4));
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.42;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Subtle green-tinted dark edge vignette
      const bgGrad = Math.max(0, 1 - dist / (size * 0.72));
      let r = Math.round(16 + bgGrad * 18);
      let g = Math.round(190 + bgGrad * 36);
      let b = Math.round(78 + bgGrad * 24);

      // Inverted logo: dark obsidian circle badge with vibrant green soundwave arcs
      if (dist <= maxR) {
        const edge = Math.min(1, Math.max(0, maxR - dist));
        const cr = 9;
        const cg = 9;
        const cb = 11;

        // Draw 3 stylized soundwave arcs inside the dark circle (vibrant green #1ed760)
        const nx = dx / maxR;
        const ny = dy / maxR;
        const w1 = Math.abs(Math.hypot(nx, ny - 0.65) - 1.02) < 0.08 && ny < -0.1 && Math.abs(nx) < 0.52;
        const w2 = Math.abs(Math.hypot(nx, ny - 0.65) - 0.76) < 0.075 && ny < 0.08 && Math.abs(nx) < 0.44;
        const w3 = Math.abs(Math.hypot(nx, ny - 0.65) - 0.52) < 0.068 && ny < 0.25 && Math.abs(nx) < 0.34;

        const isWave = w1 || w2 || w3;
        const tr = isWave ? 30 : cr;
        const tg = isWave ? 215 : cg;
        const tb = isWave ? 96 : cb;

        r = Math.round(r * (1 - edge) + tr * edge);
        g = Math.round(g * (1 - edge) + tg * edge);
        b = Math.round(b * (1 - edge) + tb * edge);
      }

      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="bg" cx="50%" cy="40%" r="70%">
      <stop offset="0%" stop-color="#34e879"/>
      <stop offset="100%" stop-color="#14b84d"/>
    </radialGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bg)"/>
  <circle cx="256" cy="256" r="184" fill="#09090b"/>
  <path d="M150 205c68-22 146-18 210 14" fill="none" stroke="#1ed760" stroke-width="30" stroke-linecap="round"/>
  <path d="M168 265c56-16 118-13 172 13" fill="none" stroke="#1ed760" stroke-width="26" stroke-linecap="round"/>
  <path d="M188 321c44-12 92-10 132 10" fill="none" stroke="#1ed760" stroke-width="22" stroke-linecap="round"/>
</svg>`;

fs.writeFileSync(path.join(iconDir, 'icon.svg'), iconSvg, 'utf8');
fs.writeFileSync(path.join(iconDir, 'icon-192.png'), createIconPng(192));
fs.writeFileSync(path.join(iconDir, 'icon-512.png'), createIconPng(512));

// --- WAV synthesizer for musical offline starter tracks ---
const SAMPLE_RATE = 22050;
function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

function writeWav(filePath, samples) {
  const numSamples = samples.length;
  const buf = Buffer.alloc(44 + numSamples * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + numSamples * 2, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(numSamples * 2, 40);
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  fs.writeFileSync(filePath, buf);
}

function synthesizeTrack({ duration, bpm, chords, melody, style }) {
  const total = Math.floor(duration * SAMPLE_RATE);
  const samples = new Float32Array(total);
  const beatSec = 60 / bpm;

  for (let i = 0; i < total; i++) {
    const t = i / SAMPLE_RATE;
    const beat = t / beatSec;
    const bar = Math.floor(beat / 4);
    const chord = chords[bar % chords.length];
    const barPhase = (beat % 4) / 4;

    // Warm pad chords
    let pad = 0;
    const padEnv = Math.sin(Math.min(1, barPhase * 5) * (Math.PI / 2)) * (0.75 + 0.25 * Math.cos(barPhase * Math.PI * 2));
    for (let c = 0; c < chord.length; c++) {
      const f = midiToFreq(chord[c]);
      const detune = style === 'synthwave' ? 1.004 : 1.0018;
      pad += Math.sin(2 * Math.PI * f * t) * 0.65 + Math.sin(2 * Math.PI * f * detune * t) * 0.35;
    }
    pad = (pad / chord.length) * 0.22 * padEnv;

    // Gentle plucked arpeggio / melody
    const stepLen = style === 'ambient' ? 1.0 : 0.5;
    const stepIdx = Math.floor(beat / stepLen);
    const stepPhase = (beat % stepLen) / stepLen;
    const note = melody[stepIdx % melody.length];
    let lead = 0;
    if (note > 0) {
      const lf = midiToFreq(note);
      const decay = Math.exp(-stepPhase * (style === 'ambient' ? 2.5 : 4.6));
      const attack = Math.min(1, stepPhase * 35);
      lead = (Math.sin(2 * Math.PI * lf * t) + 0.25 * Math.sin(4 * Math.PI * lf * t)) * decay * attack * 0.24;
    }

    // Soft sub-bass pulse
    const bassFreq = midiToFreq(chord[0] - 12);
    const subPulse = style === 'lofi' ? 0.65 + 0.35 * Math.sin(2 * Math.PI * (beat / 2)) : 0.85;
    const bass = Math.sin(2 * Math.PI * bassFreq * t) * 0.20 * subPulse;

    // Subtle soft kick on beats 0 and 2 for rhythmic tracks
    let kick = 0;
    if (style !== 'ambient') {
      const kickBeat = beat % 2;
      if (kickBeat < 0.22) {
        const kp = kickBeat * beatSec;
        const kf = 92 * Math.exp(-kp * 22) + 42;
        kick = Math.sin(2 * Math.PI * kf * kp) * Math.exp(-kp * 18) * 0.26;
      }
    }

    // Global fade-in and fade-out
    const fadeIn = Math.min(1, t / 0.8);
    const fadeOut = Math.min(1, (duration - t) / 1.4);
    samples[i] = (pad + lead + bass + kick) * fadeIn * fadeOut * 0.92;
  }

  return samples;
}

function makeCoverSvg(c1, c2, c3, shapeType, title) {
  let shapes = '';
  if (shapeType === 'rings') {
    shapes = `
      <circle cx="200" cy="200" r="145" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="28"/>
      <circle cx="200" cy="200" r="95" fill="none" stroke="${c3}" stroke-width="18" stroke-opacity="0.7"/>
      <circle cx="200" cy="200" r="42" fill="rgba(255,255,255,0.88)"/>`;
  } else if (shapeType === 'horizon') {
    shapes = `
      <circle cx="200" cy="175" r="88" fill="${c3}" fill-opacity="0.88"/>
      <rect x="0" y="210" width="400" height="190" fill="rgba(9,9,11,0.58)"/>
      <line x1="20" y1="238" x2="380" y2="238" stroke="${c3}" stroke-width="4" stroke-opacity="0.7"/>
      <line x1="55" y1="270" x2="345" y2="270" stroke="rgba(255,255,255,0.35)" stroke-width="3"/>
      <line x1="95" y1="302" x2="305" y2="302" stroke="rgba(255,255,255,0.18)" stroke-width="2"/>`;
  } else if (shapeType === 'bars') {
    shapes = `
      <rect x="68" y="160" width="32" height="130" rx="16" fill="rgba(255,255,255,0.85)"/>
      <rect x="120" y="100" width="32" height="210" rx="16" fill="${c3}"/>
      <rect x="172" y="135" width="32" height="175" rx="16" fill="rgba(255,255,255,0.65)"/>
      <rect x="224" y="80" width="32" height="230" rx="16" fill="rgba(255,255,255,0.92)"/>
      <rect x="276" y="145" width="32" height="165" rx="16" fill="${c3}" fill-opacity="0.8"/>`;
  } else if (shapeType === 'prism') {
    shapes = `
      <polygon points="200,72 330,295 70,295" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="14" stroke-linejoin="round"/>
      <polygon points="200,125 282,272 118,272" fill="${c3}" fill-opacity="0.55"/>`;
  } else {
    shapes = `
      <path d="M0 245 Q100 175 200 245 T400 245 L400 400 L0 400 Z" fill="rgba(255,255,255,0.15)"/>
      <path d="M0 285 Q100 225 200 285 T400 285 L400 400 L0 400 Z" fill="${c3}" fill-opacity="0.55"/>
      <circle cx="290" cy="115" r="46" fill="rgba(255,255,255,0.85)"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#g)"/>
  ${shapes}
  <text x="28" y="368" fill="rgba(255,255,255,0.82)" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700" letter-spacing="0.5">${title}</text>
</svg>`;
}

const tracksDef = [
  {
    id: 'starter-midnight-emerald',
    title: 'Midnight Emerald',
    artist: 'Spotifi Originals',
    album: 'Offline Sessions Vol. 1',
    duration: 24,
    bpm: 84,
    style: 'lofi',
    chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]],
    melody: [76, 0, 74, 72, 71, 0, 69, 72, 74, 0, 72, 67, 69, 0, 71, 0],
    colors: ['#064e3b', '#09090b', '#1ed760'],
    shape: 'rings',
  },
  {
    id: 'starter-cobalt-drift',
    title: 'Cobalt Drift',
    artist: 'Signal Garden',
    album: 'Night Transit',
    duration: 22,
    bpm: 76,
    style: 'ambient',
    chords: [[50, 57, 62, 65], [53, 60, 64, 69], [48, 55, 60, 64], [46, 53, 58, 62]],
    melody: [74, 77, 81, 0, 79, 76, 72, 0, 74, 70, 69, 0, 72, 76, 79, 0],
    colors: ['#1e3a8a', '#0c1222', '#38bdf8'],
    shape: 'waves',
  },
  {
    id: 'starter-neon-horizon',
    title: 'Neon Horizon',
    artist: 'Arcade Pulse',
    album: 'After Hours EP',
    duration: 20,
    bpm: 108,
    style: 'synthwave',
    chords: [[45, 52, 57, 60], [41, 48, 53, 57], [48, 55, 60, 64], [43, 50, 55, 59]],
    melody: [69, 72, 76, 72, 69, 76, 79, 76, 72, 76, 81, 79, 76, 74, 72, 71],
    colors: ['#581c87', '#180c26', '#f472b6'],
    shape: 'horizon',
  },
  {
    id: 'starter-amber-study',
    title: 'Amber Study',
    artist: 'Desk Lamp Club',
    album: 'Quiet Focus',
    duration: 26,
    bpm: 72,
    style: 'lofi',
    chords: [[55, 59, 62, 66], [52, 55, 59, 62], [48, 52, 55, 59], [50, 54, 57, 60]],
    melody: [71, 0, 74, 78, 76, 0, 71, 67, 69, 0, 72, 71, 69, 0, 66, 0],
    colors: ['#7c2d12', '#170f0c', '#fbbf24'],
    shape: 'bars',
  },
  {
    id: 'starter-velvet-prism',
    title: 'Velvet Prism',
    artist: 'Mono Lake',
    album: 'Glass Harmonics',
    duration: 22,
    bpm: 92,
    style: 'ambient',
    chords: [[52, 56, 59, 63], [49, 52, 56, 59], [45, 49, 52, 56], [47, 51, 54, 59]],
    melody: [76, 75, 71, 68, 73, 0, 71, 68, 69, 73, 76, 0, 75, 71, 68, 66],
    colors: ['#0f766e', '#111827', '#2dd4bf'],
    shape: 'prism',
  },
];

const catalog = tracksDef.map((t, index) => {
  const audioFile = `${t.id}.wav`;
  const coverFile = `${t.id}.svg`;
  writeWav(path.join(audioDir, audioFile), synthesizeTrack(t));
  fs.writeFileSync(
    path.join(coverDir, coverFile),
    makeCoverSvg(t.colors[0], t.colors[1], t.colors[2], t.shape, t.title),
    'utf8'
  );
  return {
    id: t.id,
    title: t.title,
    artist: t.artist,
    album: t.album,
    duration: t.duration,
    coverUrl: `./starter/covers/${coverFile}`,
    sourceType: 'starter',
    src: `./starter/audio/${audioFile}`,
    addedAt: 1704067200000 + index * 60000,
    accentColor: t.colors[2],
  };
});

fs.writeFileSync(path.join(starterDir, 'catalog.json'), JSON.stringify(catalog, null, 2), 'utf8');
console.log(`Generated ${catalog.length} offline starter tracks, covers, and PWA icons.`);
