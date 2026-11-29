#!/usr/bin/env node
/*
 * Renders icons/icon{16,32,48,128}.png using the charm's own drawing code.
 * Usage: node tools/render-icons.js   (needs `playwright` with Chromium available)
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const charmSrc = fs.readFileSync(path.join(root, 'charm.js'), 'utf8');

function drawIcon(size) {
  const { draw } = globalThis.NimbuMirchiCharm;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  const small = size <= 32;
  const chilies = small ? 1 : 3;
  const chiliLen = small ? 46 : 30;
  const chiliW = small ? 20 : 13;
  const lemonLen = small ? 58 : 46;
  const total = 8 + chilies * (chiliLen + 2) + lemonLen;
  const k = (size / 128) * Math.min(1, 118 / total);

  // Tilted a little, as if mid-swing.
  ctx.translate(size / 2, 6 * k);
  ctx.rotate(-0.12);

  let y = 6;

  ctx.strokeStyle = '#161616';
  ctx.lineWidth = Math.max(1, 2.4 * k);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, (y + chilies * (chiliLen + 2) + lemonLen + 8) * k);
  ctx.stroke();

  for (let i = 0; i < chilies; i++) {
    ctx.save();
    ctx.translate(0, y * k);
    draw.chili(ctx, chiliLen * k, chiliW * k, i % 2 ? 0.6 : -0.6, i / 3, 1.8 * k, !small);
    ctx.restore();
    y += chiliLen + 2;
  }
  ctx.save();
  ctx.translate(0, (y + lemonLen / 2) * k);
  draw.lemon(ctx, lemonLen * k, 42, 1.4 * k, !small);
  ctx.restore();

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(size / 2, 6 * k);
  draw.pin(ctx, 0, 0, (small ? 1.6 : 1.4) * k);
  return c.toDataURL('image/png');
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent('<!doctype html><body></body>');
  await page.addScriptTag({ content: charmSrc });
  fs.mkdirSync(path.join(root, 'icons'), { recursive: true });
  for (const size of [16, 32, 48, 128]) {
    const url = await page.evaluate(drawIcon, size);
    const file = path.join(root, 'icons', `icon${size}.png`);
    fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
    console.log('wrote', path.relative(root, file));
  }
  await browser.close();
})();
