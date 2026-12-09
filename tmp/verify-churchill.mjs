import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '/usr/local/share/bun-global/node_modules/playwright-core/index.mjs';

const outDir = path.resolve('tmp/churchill-shots');
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({
  executablePath: '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell',
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--no-sandbox',
  ],
});

const consoleErrors = [];
const pageErrors = [];
const glbStatuses = [];
const page = await browser.newPage({ viewport: { width: 1360, height: 920 } });
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('pageerror', (err) => pageErrors.push(err.message));
page.on('response', (res) => {
  if (res.url().includes('churchill-mk-vii')) {
    glbStatuses.push(`${res.status()} ${res.url()}`);
  }
});

async function waitFrames(n = 3) {
  await page.evaluate(
    (count) =>
      new Promise((resolve) => {
        let i = 0;
        const step = () => {
          i += 1;
          if (i >= count) resolve(null);
          else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }),
    n
  );
  await page.waitForTimeout(320);
}

async function snapViewer(name) {
  const viewer = page.locator('[data-churchill-viewer="true"]');
  await viewer.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await waitFrames(4);
  const box = await viewer.boundingBox();
  if (!box) throw new Error(`Missing Churchill viewer bounding box for ${name}`);
  await page.screenshot({ path: path.join(outDir, `${name}.png`), clip: box, animations: 'disabled' });
}

await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });

// Wait until landing or dashboard renders
await page.waitForFunction(
  () => Array.from(document.querySelectorAll('button')).some((b) => /Try Free Preview|Open Dashboard|WWII/i.test(b.textContent || '')),
  null,
  { polling: 200, timeout: 15000 }
);

// Enter guest mode if on LandingPage
await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const enter = btns.find((b) => /Try Free Preview|Open Dashboard/i.test(b.textContent || ''));
  if (enter) enter.click();
});
await page.waitForFunction(
  () => Array.from(document.querySelectorAll('button')).some((b) => b.textContent?.trim() === 'WWII'),
  null,
  { polling: 200, timeout: 15000 }
);

await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const wwii = btns.find((b) => b.textContent?.trim() === 'WWII');
  if (wwii) wwii.click();
});
await page.waitForFunction(
  () => Array.from(document.querySelectorAll('button')).some((b) => /3D Tech Museum/i.test(b.textContent || '')),
  null,
  { polling: 200, timeout: 10000 }
);

await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const tech = btns.find((b) => /3D Tech Museum/i.test(b.textContent || ''));
  if (tech) tech.click();
});
await page.waitForFunction(
  () => Array.from(document.querySelectorAll('button')).some((b) => /Tanks & Armour/i.test(b.textContent || '')),
  null,
  { polling: 200, timeout: 10000 }
);

await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const tanksTab = btns.find((b) => /Tanks & Armour/i.test(b.textContent || ''));
  if (tanksTab) tanksTab.click();
});
await page.waitForFunction(
  () => Array.from(document.querySelectorAll('button')).some((b) => /Churchill Mk VII/i.test(b.textContent || '')),
  null,
  { polling: 200, timeout: 10000 }
);

await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const churchillBtn = btns.find((b) => /Churchill Mk VII/i.test(b.textContent || ''));
  if (churchillBtn) churchillBtn.click();
});

// Wait for viewer ready
await page.waitForFunction(
  () => {
    const v = document.querySelector('[data-churchill-viewer="true"]');
    return v && !v.textContent?.includes('Assembling Churchill Mk VII');
  },
  null,
  { polling: 250, timeout: 120000 }
);

await snapViewer('01-museum-showcase');

async function clickViewerButton(regexText) {
  await page.evaluate((pattern) => {
    const v = document.querySelector('[data-churchill-viewer="true"]');
    if (!v) return;
    const re = new RegExp(pattern, 'i');
    const btn = Array.from(v.querySelectorAll('button')).find((b) => re.test(b.textContent || ''));
    if (btn) btn.click();
  }, regexText);
}

await clickViewerButton('^Front 152mm Glacis$');
await waitFrames(8);
await snapViewer('02-front-152-glacis');

await clickViewerButton('^Left Profile$');
await waitFrames(8);
await snapViewer('03-left-profile');

await clickViewerButton('^11-Wheel Bogies$');
await waitFrames(8);
await snapViewer('04-bogies-closeup');

await clickViewerButton('^Rear Engine Deck$');
await waitFrames(8);
await snapViewer('05-rear-engine-deck');

await clickViewerButton('^3/4 Exhibit$');
await waitFrames(8);

// Rotate turret + open Livery Drawer + select Winter Chalk Whitewash
await page.evaluate(() => {
  const v = document.querySelector('[data-churchill-viewer="true"]');
  const slider = v?.querySelector('input[aria-label="Turret inspection rotation degrees"]');
  if (slider) {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(slider, '38');
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    slider.dispatchEvent(new Event('change', { bubbles: true }));
  }
});
await clickViewerButton('Liveries');
await waitFrames(3);
await clickViewerButton('Winter Chalk Whitewash');
await waitFrames(3);
await snapViewer('06-livery-drawer-winter');

await clickViewerButton('^Close$');
await clickViewerButton('^Countryside$');
await clickViewerButton('Liveries');
await clickViewerButton('Normandy Heavy Infantry Disruptive');
await clickViewerButton('^Close$');
await waitFrames(4);
await snapViewer('07-countryside-normandy-disruptive');

await clickViewerButton('^British Staging$');
await clickViewerButton('Liveries');
await clickViewerButton('Standard British Khaki Brown');
await clickViewerButton('^Close$');
await waitFrames(4);
await snapViewer('08-staging-scc2-khaki');

await clickViewerButton('^Normandy Bocage$');
await clickViewerButton('Liveries');
await clickViewerButton('Mediterranean & North African Precedent');
await clickViewerButton('^Close$');
await waitFrames(4);
await snapViewer('09-bocage-light-mud');

// Switch to SCC 15 Olive Drab + Normandy Bocage for Mobility Demo
await clickViewerButton('Liveries');
await clickViewerButton('1944–45 Northwest Europe Olive Drab');
await clickViewerButton('^Close$');
await clickViewerButton('Mobility & Track Demo');
await page.waitForTimeout(950);
await snapViewer('10-mobility-demo-running');
await clickViewerButton('Pause Demo');

// Capture schematic SVG
const schematic = page.locator('svg[aria-label*="British Churchill Mk VII"]').locator('..');
await schematic.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
await page.waitForTimeout(250);
const sBox = await schematic.boundingBox();
if (sBox) {
  await page.screenshot({ path: path.join(outDir, '11-schematic-svg.png'), clip: sBox, animations: 'disabled' });
}

console.log(JSON.stringify({ ok: true, glbStatuses, consoleErrors, pageErrors }, null, 2));
await browser.close();
