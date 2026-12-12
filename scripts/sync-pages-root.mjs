import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const distIndex = path.join(distDir, 'index.html');
const distAssets = path.join(distDir, 'assets');

if (!fs.existsSync(distIndex) || !fs.existsSync(distAssets)) {
  console.error('dist/index.html or dist/assets missing — run vite build first.');
  process.exit(1);
}

const rootAssets = path.join(rootDir, 'assets');
fs.rmSync(rootAssets, { recursive: true, force: true });
fs.cpSync(distAssets, rootAssets, { recursive: true });
fs.copyFileSync(distIndex, path.join(rootDir, 'index.html'));
fs.writeFileSync(path.join(rootDir, '.nojekyll'), '');

console.log('Synced dist/index.html, dist/assets/, and .nojekyll to repository root for GitHub Pages.');
