// Menghasilkan ikon PWA dari satu desain SVG.
// Jalankan (opsional, hanya bila desain diubah):  npm i -D sharp && node scripts/generate-icons.mjs
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';

const BG = '#0f172a';
const ACCENT = '#10b981';

/** rounded: sudut membulat (ikon "any"); scale: besar glyph. Maskable memakai glyph di zona aman 80%. */
const svg = ({ rounded, scale }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512"${rounded ? ' rx="112"' : ''} fill="${BG}"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <circle cx="256" cy="256" r="150" fill="none" stroke="${ACCENT}" stroke-opacity=".3" stroke-width="28"/>
    <path d="M186 262 L238 314 L332 202" fill="none" stroke="${ACCENT}" stroke-width="40" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>
`;

const any = svg({ rounded: true, scale: 1.1 });
const full = (scale) => Buffer.from(svg({ rounded: false, scale }));

mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icon.svg', any);
await sharp(Buffer.from(any)).resize(192, 192).png().toFile('public/icons/icon-192.png');
await sharp(Buffer.from(any)).resize(512, 512).png().toFile('public/icons/icon-512.png');
await sharp(full(1)).resize(512, 512).png().toFile('public/icons/icon-maskable-512.png');
await sharp(full(1.05)).resize(180, 180).png().toFile('public/icons/apple-touch-icon.png');
console.log('Ikon dibuat di public/ dan public/icons/');
