// تصوير شاشات التطبيق بمقاس تليفون بلال (Galaxy A34: 1080x2340)
// الاستخدام: node tools/serve.js & ثم node tools/screenshots.js [أسماء الشاشات]
const { chromium } = require('playwright-core');
const fs = require('fs');
const os = require('os');
const path = require('path');

function findChrome() {
  const base = path.join(os.homedir(), '.cache/ms-playwright');
  const dirs = fs.readdirSync(base).filter(d => d.startsWith('chromium-')).sort().reverse();
  for (const d of dirs) {
    const p = path.join(base, d, 'chrome-linux64/chrome');
    if (fs.existsSync(p)) return p;
  }
  throw new Error('لم أجد Chromium في ' + base);
}

(async () => {
  const only = process.argv.slice(2);
  const want = name => !only.length || only.includes(name);
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox'] });
  // 360x780 CSS × 3 = 1080x2340 بكسل فعلي
  const page = await browser.newPage({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 3 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://localhost:8321/', { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(2100);
  const out = path.join(__dirname, '..', 'screenshots');
  fs.mkdirSync(out, { recursive: true });
  const shot = async name => { await page.screenshot({ path: path.join(out, name + '.png') }); console.log('shot', name); };

  if (want('home')) await shot('01-home');
  if (want('chapters')) {
    await page.evaluate(() => window.HisnApp.showView('chapters'));
    await page.waitForTimeout(400);
    await shot('09-chapters');
  }
  if (want('reader')) {
    await page.evaluate(() => window.HisnApp.openReader('morning'));
    await page.waitForTimeout(400);
    await shot('02-reader-morning');
    // ذكر قصير بعدّاد ١٠٠
    await page.evaluate(() => window.HisnApp.openReader('morning', 17));
    for (let i = 0; i < 33; i++) await page.evaluate(() => window.HisnApp.tapDhikr());
    await page.waitForTimeout(300);
    await shot('03-reader-counter');
  }
  if (want('search')) {
    await page.evaluate(() => window.HisnApp.showView('search'));
    await page.fill('#search-input', 'سبحان الله');
    await page.waitForTimeout(400);
    await shot('04-search');
  }
  if (want('tasbih')) {
    await page.evaluate(() => window.HisnApp.showView('tasbih'));
    for (let i = 0; i < 33; i++) await page.click('#tasbih-circle');
    await page.waitForTimeout(3000);
    await shot('05-tasbih');
  }
  if (want('prayer')) {
    await page.evaluate(() => window.HisnApp.showView('prayer'));
    await page.waitForTimeout(500);
    await shot('08-prayer');
  }
  if (want('dark')) {
    await page.evaluate(() => { window.HisnApp.showView('home'); document.getElementById('btn-theme').click(); });
    await page.waitForTimeout(400);
    await shot('06-home-dark');
  }
  if (want('settings')) {
    await page.evaluate(() => window.HisnApp.showView('settings'));
    await page.waitForTimeout(400);
    await shot('07-settings');
  }
  console.log('page errors:', errors.length ? errors : 'none');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
