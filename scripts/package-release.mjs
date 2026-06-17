import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const staging = path.join(root, 'release-staging');
const outputDir = path.join(root, 'dist', 'release');
const zipName = 'stillweb-chrome.zip';
const zipPath = path.join(outputDir, zipName);

const COPY_PATHS = [
  'manifest.json',
  'assets',
  'dist/background.js',
  'dist/content.js',
  'dist/youtube-main.js',
  'dist/engine.bin',
  'dist/popup',
  'dist/options',
  'rules',
];

async function copyIntoStaging(relativePath) {
  const source = path.join(root, relativePath);
  const target = path.join(staging, relativePath);
  await mkdir(path.dirname(target), { recursive: true });
  await cp(source, target, { recursive: true });
}

async function main() {
  await rm(staging, { recursive: true, force: true });
  await mkdir(staging, { recursive: true });
  await mkdir(outputDir, { recursive: true });

  for (const relativePath of COPY_PATHS) {
    await copyIntoStaging(relativePath);
  }

  await writeFile(
    path.join(staging, 'INSTALL.txt'),
    `StillWeb for Chrome
=====================

1. Unzip this folder
2. Open chrome://extensions
3. Enable Developer mode
4. Click "Load unpacked"
5. Select this folder

Free forever. No account needed.
`,
  );

  await rm(zipPath, { force: true });
  execSync(`zip -r "${zipPath}" .`, { cwd: staging, stdio: 'inherit' });

  console.log(`Created ${zipPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
