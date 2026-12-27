// Genera los iconos PNG de la PWA a partir de un SVG vectorial.
// Uso: npm run icons
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'icons');

// Nube y sol del logotipo (mismas coordenadas que el SVG de la marca, en un lienzo de 40×40).
const ARTWORK = `
  <g transform="translate(-23.85 -17.85)">
    <circle cx="26" cy="14" r="6.2" fill="#ffd166" />
    <path
      d="M28.6 27.9H14.2a6 6 0 0 1-.8-11.9 7.4 7.4 0 0 1 14.2-1.7 6.9 6.9 0 0 1 1 13.6Z"
      fill="#ffffff"
    />
  </g>
`;

/** @param {{ size: number, fullBleed: boolean, scale: number }} options */
function iconSvg({ size, fullBleed, scale }) {
  const background = fullBleed
    ? '<rect width="512" height="512" fill="url(#fondo)" />'
    : '<rect width="512" height="512" rx="116" fill="url(#fondo)" />';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
    <defs>
      <linearGradient id="fondo" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#38bdf8" />
        <stop offset="0.55" stop-color="#3b82f6" />
        <stop offset="1" stop-color="#4f46e5" />
      </linearGradient>
    </defs>
    ${background}
    <g transform="translate(256 256) scale(${scale})">${ARTWORK}</g>
  </svg>`;
}

const TARGETS = [
  // Icono normal: cuadrado redondeado con esquinas transparentes.
  { file: 'icon-192.png', size: 192, fullBleed: false, scale: 12.5 },
  { file: 'icon-512.png', size: 512, fullBleed: false, scale: 12.5 },
  // Icono maskable (Android): fondo a sangre y dibujo dentro de la zona segura.
  { file: 'icon-maskable-192.png', size: 192, fullBleed: true, scale: 11 },
  { file: 'icon-maskable-512.png', size: 512, fullBleed: true, scale: 11 },
  // iOS aplica su propia máscara: fondo completo.
  { file: 'apple-touch-icon.png', size: 180, fullBleed: true, scale: 12.5 },
];

await mkdir(outDir, { recursive: true });

for (const target of TARGETS) {
  const svg = iconSvg(target);
  const output = path.join(outDir, target.file);
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(output);
  console.log(`✓ ${target.file} (${target.size}×${target.size})`);
}
