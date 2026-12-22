/**
 * Generates inverted Spotifi Android launcher icons (black circle + green soundwaves)
 * for all mipmap densities: mdpi, hdpi, xhdpi, xxhdpi, xxxhdpi.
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

function encodePng(size, pixelFn) {
  const raw = Buffer.alloc(size * (1 + size * 4));
  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixelFn(x, y, size);
      const idx = rowStart + 1 + x * 4;
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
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

function isGreenWave(nx, ny) {
  const w1 = Math.abs(Math.hypot(nx, ny - 0.65) - 1.02) < 0.08 && ny < -0.1 && Math.abs(nx) < 0.52;
  const w2 = Math.abs(Math.hypot(nx, ny - 0.65) - 0.76) < 0.075 && ny < 0.08 && Math.abs(nx) < 0.44;
  const w3 = Math.abs(Math.hypot(nx, ny - 0.65) - 0.52) < 0.068 && ny < 0.25 && Math.abs(nx) < 0.34;
  return w1 || w2 || w3;
}

function renderLauncher(x, y, size, round) {
  const cx = size / 2;
  const cy = size / 2;
  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.hypot(dx, dy);

  if (round && dist > size * 0.49) return [0, 0, 0, 0];

  const outerAlpha = round ? Math.min(1, Math.max(0, size * 0.49 - dist + 0.5)) : 1;
  const bgGrad = Math.max(0, 1 - dist / (size * 0.72));
  let r = Math.round(16 + bgGrad * 18);
  let g = Math.round(190 + bgGrad * 36);
  let b = Math.round(78 + bgGrad * 24);

  const badgeR = size * 0.40;
  if (dist <= badgeR) {
    const edge = Math.min(1, Math.max(0, badgeR - dist + 0.5));
    const wave = isGreenWave(dx / badgeR, dy / badgeR);
    const tr = wave ? 30 : 9;
    const tg = wave ? 215 : 9;
    const tb = wave ? 96 : 11;
    r = Math.round(r * (1 - edge) + tr * edge);
    g = Math.round(g * (1 - edge) + tg * edge);
    b = Math.round(b * (1 - edge) + tb * edge);
  }
  return [r, g, b, Math.round(outerAlpha * 255)];
}

function renderForeground(x, y, size) {
  const cx = size / 2;
  const cy = size / 2;
  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.hypot(dx, dy);
  // Keep badge comfortably inside Android adaptive icon 66% safe zone
  const badgeR = size * 0.27;
  if (dist > badgeR + 0.5) return [0, 0, 0, 0];

  const edge = Math.min(1, Math.max(0, badgeR - dist + 0.5));
  const wave = isGreenWave(dx / badgeR, dy / badgeR);
  return [wave ? 30 : 9, wave ? 215 : 9, wave ? 96 : 11, Math.round(edge * 255)];
}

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
  fs.writeFileSync(path.join(dir, 'ic_launcher.png'), encodePng(d.launcher, (x, y, s) => renderLauncher(x, y, s, false)));
  fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), encodePng(d.launcher, (x, y, s) => renderLauncher(x, y, s, true)));
  fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), encodePng(d.foreground, renderForeground));
}

console.log('Generated inverted Spotifi Android launcher icons for all densities.');
