import * as esbuild from 'esbuild';
import { cp, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

await esbuild.build({
  entryPoints: {
    background: path.join(root, 'src/background.js'),
    content: path.join(root, 'src/content.js'),
  },
  bundle: true,
  outdir: path.join(root, 'dist'),
  format: 'esm',
  platform: 'browser',
  target: ['chrome109', 'firefox115'],
  sourcemap: true,
  logLevel: 'info',
});

await mkdir(path.join(root, 'dist/popup'), { recursive: true });
await mkdir(path.join(root, 'dist/options'), { recursive: true });
await cp(path.join(root, 'src/popup/popup.html'), path.join(root, 'dist/popup/popup.html'));
await cp(path.join(root, 'src/popup/popup.css'), path.join(root, 'dist/popup/popup.css'));
await cp(path.join(root, 'src/popup/popup.js'), path.join(root, 'dist/popup/popup.js'));
await cp(path.join(root, 'src/options/options.html'), path.join(root, 'dist/options/options.html'));
await cp(path.join(root, 'src/options/options.css'), path.join(root, 'dist/options/options.css'));
await cp(path.join(root, 'src/options/options.js'), path.join(root, 'dist/options/options.js'));
await cp(path.join(root, 'src/content/youtube-main.js'), path.join(root, 'dist/youtube-main.js'));

console.log('Bundled StillWeb scripts.');
