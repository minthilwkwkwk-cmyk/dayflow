import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { manifest, workbox } from '../pwa.config.js';

const pngSize = (file) => { const b = readFileSync(file); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`; };
const isPng = (file) => readFileSync(file).subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
const html = readFileSync('index.html', 'utf8');

test('manifest: field wajib agar bisa di-install sebagai PWA', () => {
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.lang, 'id');
  assert.ok(manifest.name && manifest.short_name && manifest.short_name.length <= 12);
  assert.match(manifest.theme_color, /^#[0-9a-f]{6}$/i);
  assert.match(manifest.background_color, /^#[0-9a-f]{6}$/i);
});
test('manifest: start_url, scope, dan id relatif (benar di root maupun /nama-repo/)', () => {
  for (const k of ['start_url', 'scope', 'id']) assert.ok(!manifest[k].startsWith('/') && !/^https?:/.test(manifest[k]), k);
  for (const i of manifest.icons) assert.ok(!i.src.startsWith('/'), i.src);
  for (const s of manifest.shortcuts) assert.ok(s.url.startsWith('./'), s.url);
});
test('manifest: ikon 192 & 512 (any) dan 512 maskable; file ada, benar-benar PNG, dimensi sesuai', () => {
  const find = (size, purpose) => manifest.icons.find((i) => i.sizes === size && i.purpose === purpose);
  assert.ok(find('192x192', 'any')); assert.ok(find('512x512', 'any')); assert.ok(find('512x512', 'maskable'));
  for (const i of manifest.icons) {
    const file = `public/${i.src}`;
    assert.ok(existsSync(file), `${file} tidak ada`);
    assert.ok(isPng(file), `${file} bukan PNG`);
    assert.equal(pngSize(file), i.sizes, file);
    assert.equal(i.type, 'image/png');
  }
});
test('index.html: viewport (viewport-fit=cover), theme-color, ikon, apple-touch-icon, bahasa', () => {
  assert.match(html, /<html lang="id"/);
  assert.match(html, /name="viewport" content="[^"]*width=device-width[^"]*viewport-fit=cover/);
  assert.match(html, /name="theme-color" content="#[0-9a-f]{6}"/i);
  assert.match(html, /rel="icon" href="\/icon\.svg"/);
  assert.match(html, /rel="apple-touch-icon" href="\/icons\/apple-touch-icon\.png"/);
  assert.match(html, /apple-mobile-web-app-capable/);
  // setiap aset publik yang dirujuk HTML harus ada
  for (const m of html.matchAll(/href="\/([^"]+)"/g)) assert.ok(existsSync(`public/${m[1]}`), `public/${m[1]} tidak ada`);
  assert.equal(pngSize('public/icons/apple-touch-icon.png'), '180x180');
  assert.equal(manifest.theme_color, html.match(/name="theme-color" content="(#[0-9a-f]{6})"/i)[1]); // konsisten
});
test('index.html: pintu masuk modul memakai /src/main.jsx dan fallback diagnostik tetap ada', () => {
  assert.match(html, /<script type="module" src="\/src\/main\.jsx"><\/script>/);
  assert.match(html, /id="boot-fallback"/);
});
test('workbox: precache memuat js, css, html, font, ikon; fallback navigasi ke index.html', () => {
  const pattern = workbox.globPatterns.join(',');
  for (const ext of ['js', 'css', 'html', 'woff2', 'png', 'svg']) assert.ok(pattern.includes(ext), ext);
  assert.equal(workbox.navigateFallback, 'index.html');
  assert.equal(workbox.cleanupOutdatedCaches, true);
});
test('vite.config.js: memakai PWA dengan mode prompt dan base dari VITE_BASE', () => {
  const cfg = readFileSync('vite.config.js', 'utf8');
  assert.match(cfg, /VitePWA\(/); assert.match(cfg, /registerType: 'prompt'/);
  assert.match(cfg, /process\.env\.VITE_BASE \|\| '\/'/);
});
test('workflow deploy: build memakai VITE_BASE nama repo dan mengunggah dist', () => {
  const wf = readFileSync('.github/workflows/deploy.yml', 'utf8');
  assert.match(wf, /VITE_BASE: \/\$\{\{ github\.event\.repository\.name \}\}\//);
  assert.match(wf, /path: dist/);
});
