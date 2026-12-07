import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';

const require = createRequire('/usr/local/share/bun-global/node_modules/playwright-core/index.js');
const { chromium } = require('/usr/local/share/bun-global/node_modules/playwright-core/index.js');

const shotsDir = '/app/applet/.verify_shots';
fs.mkdirSync(shotsDir, { recursive: true });

const errors = [];
const failedReqs = [];

const executablePath =
  '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell';

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--no-sandbox',
  ],
});

try {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 840 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (!txt.includes('WebSocket')) errors.push('console.error: ' + txt);
    }
  });
  page.on('pageerror', (err) => {
    errors.push('pageerror: ' + err.message);
  });
  page.on('requestfailed', (req) => {
    failedReqs.push('requestfailed: ' + req.url());
  });
  page.on('response', (res) => {
    if (res.status() >= 400 && !res.url().includes('favicon')) {
      failedReqs.push(`HTTP ${res.status()}: ${res.url()}`);
    }
  });

  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(1200);

  // Navigate to WWII Archive -> 3D Tech Museum
  const wwiiBtn = page.locator('button:has-text("WWII Archive"), button:has-text("WWII")').first();
  await wwiiBtn.click();
  await page.waitForTimeout(600);

  const techBtn = page.locator('button:has-text("3D Tech Museum")').first();
  await techBtn.click();
  await page.waitForTimeout(1000);

  const waitModelReady = async (nameFragment) => {
    await page.locator(`button:has-text("${nameFragment}")`).first().click();
    await page.waitForSelector('button:has-text("Stationary")', { timeout: 25000 });
    await page.waitForTimeout(1400);
  };

  // 1. Verify Spitfire (folded-in-GLB gear unfolded onto y=0 + synthesized 4 blades + sliding canopy + cockpit door)
  await waitModelReady('Supermarine Spitfire');
  await page.locator('button:has-text("Ground Level")').first().click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(shotsDir, '01_spitfire_ground_stationary.png') });

  // Controls check + Canopy Open + Gear Retract toggle
  await page.locator('button:has-text("3/4 Airfield")').first().click();
  await page.waitForTimeout(600);
  await page.locator('button:has-text("Controls")').first().click();
  await page.waitForTimeout(1600);
  await page.locator('button:has-text("Canopy: Closed"), button:has-text("Canopy: Open")').first().click();
  await page.waitForTimeout(1600);
  await page.screenshot({ path: path.join(shotsDir, '02_spitfire_controls_canopy_open.png') });

  // Retract Gear check
  await page.locator('button:has-text("Gear: Extended")').first().click();
  await page.waitForTimeout(2200);
  await page.screenshot({ path: path.join(shotsDir, '03_spitfire_gear_retracted.png') });

  // 2. Verify Avro Lancaster (4 staggered engines + 3-point grounding + Start-Up & Taxi & Take-Off)
  await waitModelReady('Avro Lancaster');
  await page.locator('button:has-text("Ground Level")').first().click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(shotsDir, '04_lancaster_ground_stationary.png') });

  await page.locator('button:has-text("3/4 Airfield")').first().click();
  await page.waitForTimeout(500);
  await page.locator('button:has-text("Start-Up")').first().click();
  await page.waitForTimeout(4800);
  await page.screenshot({ path: path.join(shotsDir, '05_lancaster_startup_props.png') });

  await page.locator('button:has-text("Taxi")').first().click();
  await page.waitForTimeout(3200);
  await page.screenshot({ path: path.join(shotsDir, '06_lancaster_taxi_runway.png') });

  await page.locator('button:has-text("Take-Off")').first().click();
  await page.waitForTimeout(6800);
  await page.screenshot({ path: path.join(shotsDir, '07_lancaster_takeoff_climb.png') });

  // 3. Verify P-51 Mustang (synthesized conical spinner + 4 blades + bubble canopy + aluminum PBR)
  await waitModelReady('P-51 Mustang');
  await page.locator('button:has-text("Landing")').first().click();
  await page.waitForTimeout(4700);
  await page.screenshot({ path: path.join(shotsDir, '08_mustang_landing_touchdown.png') });

  // 4. Verify Ju 87 Stuka (fixed spatted gear oleo test + siren props + sunset atmosphere)
  await waitModelReady('Ju 87 Stuka');
  await page.locator('button:has-text("Sunset")').first().click();
  await page.waitForTimeout(900);
  await page.locator('button:has-text("Strut Bounce Test")').first().click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(shotsDir, '09_stuka_sunset_fixed_gear.png') });

  // 5. Verify Mobile Responsiveness (390x844)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(shotsDir, '10_mobile_responsive.png') });

  console.log('VERIFICATION_COMPLETE');
  console.log('ERRORS:', JSON.stringify(errors));
  console.log('FAILED_REQS:', JSON.stringify(failedReqs));
} finally {
  await browser.close();
}
