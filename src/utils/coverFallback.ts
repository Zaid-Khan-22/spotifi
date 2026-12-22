const PALETTES: [string, string, string][] = [
  ['#065f46', '#09090b', '#1ed760'],
  ['#1e3a8a', '#0c1222', '#38bdf8'],
  ['#581c87', '#160c24', '#c084fc'],
  ['#9a3412', '#170f0c', '#fb923c'],
  ['#0f766e', '#0d1520', '#2dd4bf'],
  ['#881337', '#170a10', '#fb7185'],
  ['#3f6212', '#0e140a', '#a3e635'],
  ['#3730a3', '#0e0e1e', '#818cf8'],
  ['#854d0e', '#161209', '#facc15'],
  ['#155e75', '#09151a', '#22d3ee'],
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getPaletteForSeed(seed: string): [string, string, string] {
  return PALETTES[hashString(seed || 'spotizy') % PALETTES.length];
}

export function getAccentForSeed(seed: string): string {
  return getPaletteForSeed(seed)[2];
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates a crisp deterministic SVG gradient cover art data URI when embedded art is missing.
 */
export function generateCoverDataUri(title: string, artist?: string): string {
  const seed = `${title}|${artist || ''}`;
  const [c1, c2, c3] = getPaletteForSeed(seed);
  const hash = hashString(seed);
  const initials = (title || '♪')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || '♪';

  const variant = hash % 3;
  const motif =
    variant === 0
      ? `<circle cx="280" cy="110" r="110" fill="${c3}" fill-opacity="0.22"/><circle cx="110" cy="290" r="130" fill="${c3}" fill-opacity="0.14"/>`
      : variant === 1
      ? `<rect x="40" y="60" width="220" height="220" rx="56" transform="rotate(18 150 170)" fill="${c3}" fill-opacity="0.18"/><circle cx="300" cy="300" r="95" fill="rgba(255,255,255,0.08)"/>`
      : `<path d="M0 250 Q120 170 220 250 T400 220 L400 400 L0 400 Z" fill="${c3}" fill-opacity="0.25"/><circle cx="200" cy="150" r="80" fill="rgba(255,255,255,0.08)"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="400" height="400" fill="url(#bg)"/>
    ${motif}
    <text x="200" y="218" text-anchor="middle" fill="rgba(255,255,255,0.92)" font-family="system-ui, -apple-system, sans-serif" font-size="112" font-weight="800" letter-spacing="-2">${escapeXml(initials)}</text>
    <rect x="24" y="346" width="44" height="5" rx="2.5" fill="${c3}" fill-opacity="0.9"/>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Cleans an audio filename into a reasonable display title and optional artist.
 */
export function parseFilenameFallback(filename: string): { title: string; artist: string } {
  const withoutExt = filename.replace(/\.(mp3|flac|m4a|wav|ogg|aac|opus|webm)$/i, '');
  const cleaned = withoutExt
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^\d{1,3}\s*[-.)]\s*/, '') // leading track numbers like "01 - "
    .trim();

  const dashParts = cleaned.split(/\s+-\s+/);
  if (dashParts.length >= 2) {
    return {
      artist: dashParts[0].trim(),
      title: dashParts.slice(1).join(' - ').trim(),
    };
  }

  return {
    title: cleaned || 'Untitled Track',
    artist: 'Unknown Artist',
  };
}
