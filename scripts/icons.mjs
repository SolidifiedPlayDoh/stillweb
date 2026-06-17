import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../assets/icons');

function drawIcon(size) {
  const png = new PNG({ width: size, height: size });

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (size * y + x) << 2;
      const corner = Math.min(x, y, size - 1 - x, size - 1 - y);
      const radius = size * 0.22;
      const inside = corner >= radius * 0.35;

      if (!inside) {
        png.data[idx] = 0;
        png.data[idx + 1] = 0;
        png.data[idx + 2] = 0;
        png.data[idx + 3] = 0;
        continue;
      }

      const t = (x + y) / (size * 2);
      png.data[idx] = Math.round(20 + t * 10);
      png.data[idx + 1] = Math.round(184 - t * 20);
      png.data[idx + 2] = Math.round(166 - t * 10);
      png.data[idx + 3] = 255;
    }
  }

  return PNG.sync.write(png);
}

await mkdir(outDir, { recursive: true });

for (const size of [16, 48, 128]) {
  const bytes = drawIcon(size);
  await writeFile(path.join(outDir, `icon${size}.png`), bytes);
}

console.log('Generated StillWeb icons.');
