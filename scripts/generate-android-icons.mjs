/**
 * Generates sleek, anti-aliased inverted Spotifi icons (matte obsidian disc,
 * glowing emerald ring, 3 smooth rounded-cap soundwave arcs in #1ed760)
 * using fast analytic circle-arc SDF + 3x3 supersampling for PWA & Android mipmaps.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const crcTable = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[i] = c >>> 0;
}

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = (c >>> 8) ^ crcTable[(c ^ buf[i]) & 0xff];
  return (c ^ -1) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

function encodePng(size, sampleFn) {
  const ss = 3; // crisp 3x3 anti-aliasing
  const invN = 1 / (ss * ss);
  const raw = Buffer.alloc(size * (1 + size * 4));
  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      let sr = 0, sg = 0, sb = 0, sa = 0;
      for (let sy = 0; sy < ss; sy++) {
        const py = (y + (sy + 0.5) / ss) / size;
        for (let sx = 0; sx < ss; sx++) {
          const px = (x + (sx + 0.5) / ss) / size;
          const [r, g, b, a] = sampleFn(px, py);
          const af = a / 255;
          sr += r * af;
          sg += g * af;
          sb += b * af;
          sa += af;
        }
      }
      const outA = sa * invN;
      const idx = rowStart + 1 + x * 4;
      if (outA > 0.0001) {
        raw[idx] = Math.min(255, Math.round(sr / sa));
        raw[idx + 1] = Math.min(255, Math.round(sg / sa));
        raw[idx + 2] = Math.min(255, Math.round(sb / sa));
        raw[idx + 3] = Math.min(255, Math.round(outA * 255));
      }
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// Fast exact SDF for a circular arc centered at (0, cy) with radius R, spanning [-halfSpan, +halfSpan], thickness t
function sdArc(px, py, cy, R, halfAngle, halfThick) {
  const dy = py - cy;
  const dist = Math.hypot(px, dy);
  // Angle from straight up (-Y axis)
  const sinA = Math.abs(px) / (dist || 1e-6);
  const cosA = (-dy) / (dist || 1e-6);
  const sinH = Math.sin(halfAngle);
  const cosH = Math.cos(halfAngle);

  // If within arc angular span, distance is simply |dist - R|
  if (cosA >= cosH && sinA <= sinH) {
    return Math.abs(dist - R) - halfThick;
  }
  // Otherwise distance to closest rounded endcap
  const ex = R * sinH;
  const ey = cy - R * cosH;
  return Math.hypot(Math.abs(px) - ex, py - ey) - halfThick;
}

const COS_T = Math.cos((-8 * Math.PI) / 180);
const SIN_T = Math.sin((-8 * Math.PI) / 180);

function isWave(nx, ny) {
  // Bold iconic proportions filling the obsidian disc cleanly
  const sx = nx * 0.78;
  const sy = (ny - 0.04) * 0.78;
  const rx = sx * COS_T - sy * SIN_T;
  const ry = sx * SIN_T + sy * COS_T;
  if (rx < -0.78 || rx > 0.78 || ry < -0.58 || ry > 0.58) return false;
  if (sdArc(rx, ry, 1.32, 1.62, 0.34, 0.088) <= 0) return true;
  if (sdArc(rx, ry, 1.28, 1.27, 0.35, 0.076) <= 0) return true;
  if (sdArc(rx, ry, 1.24, 0.96, 0.36, 0.064) <= 0) return true;
  return false;
}

function greenShade(k) {
  const t = Math.max(0, Math.min(1, k));
  return [
    Math.round(57 * (1 - t) + 22 * t),
    Math.round(240 * (1 - t) + 190 * t),
    Math.round(128 * (1 - t) + 84 * t),
  ];
}

function renderBadge(px, py, discRadius, fullSquareBg) {
  const dx = px - 0.5;
  const dy = py - 0.5;
  const dist = Math.hypot(dx, dy);

  if (dist > discRadius) {
    return fullSquareBg ? [8, 9, 11, 255] : [0, 0, 0, 0];
  }

  // Crisp glowing emerald ring around the matte obsidian disc
  if (dist >= discRadius * 0.915) {
    const [gr, gg, gb] = greenShade((dy / discRadius + 1) * 0.5);
    return [gr, gg, gb, 255];
  }

  // Inverted green soundwave arcs
  const scale = discRadius * 0.80;
  const nx = dx / scale;
  const ny = dy / scale;
  if (isWave(nx, ny)) {
    const [gr, gg, gb] = greenShade((ny + 0.45) / 0.95);
    return [gr, gg, gb, 255];
  }

  // Subtle matte obsidian sheen inside circle
  const glow = Math.max(0, 1 - Math.hypot(px - 0.35, py - 0.25) / 0.85);
  return [
    Math.round(8 + glow * 11),
    Math.round(9 + glow * 22),
    Math.round(11 + glow * 15),
    255,
  ];
}

const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="disc" cx="35%" cy="25%" r="80%">
      <stop offset="0%" stop-color="#14231a"/>
      <stop offset="100%" stop-color="#08090b"/>
    </radialGradient>
    <linearGradient id="emerald" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#39f080"/>
      <stop offset="100%" stop-color="#16be54"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="116" fill="#08090b"/>
  <circle cx="256" cy="256" r="204" fill="url(#disc)" stroke="url(#emerald)" stroke-width="18"/>
  <g transform="rotate(8 256 256)" fill="none" stroke="url(#emerald)" stroke-linecap="round">
    <path d="M138 206 Q256 164 374 212" stroke-width="35"/>
    <path d="M158 274 Q256 240 354 282" stroke-width="30"/>
    <path d="M178 336 Q256 308 334 342" stroke-width="25"/>
  </g>
</svg>`;

const pwaIconDir = path.resolve('public', 'icons');
fs.mkdirSync(pwaIconDir, { recursive: true });
fs.writeFileSync(path.join(pwaIconDir, 'icon.svg'), iconSvg, 'utf8');
fs.writeFileSync(path.join(pwaIconDir, 'icon-192.png'), encodePng(192, (px, py) => renderBadge(px, py, 0.43, true)));
fs.writeFileSync(path.join(pwaIconDir, 'icon-512.png'), encodePng(512, (px, py) => renderBadge(px, py, 0.43, true)));

const resDir = path.resolve('android', 'app', 'src', 'main', 'res');
const densities = [
  { name: 'mipmap-mdpi', launcher: 48, foreground: 108 },
  { name: 'mipmap-hdpi', launcher: 72, foreground: 162 },
  { name: 'mipmap-xhdpi', launcher: 96, foreground: 216 },
  { name: 'mipmap-xxhdpi', launcher: 144, foreground: 324 },
  { name: 'mipmap-xxxhdpi', launcher: 192, foreground: 432 },
];

for (const d of densities) {
  const dir = path.join(resDir, d.name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'ic_launcher.png'), encodePng(d.launcher, (px, py) => renderBadge(px, py, 0.43, true)));
  fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), encodePng(d.launcher, (px, py) => renderBadge(px, py, 0.48, false)));
  fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), encodePng(d.foreground, (px, py) => renderBadge(px, py, 0.30, false)));
}

console.log('Generated sleek anti-aliased inverted Spotifi icons (PWA + Android densities).');
