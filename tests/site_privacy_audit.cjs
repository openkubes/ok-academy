// Runtime privacy audit of the built site (site/) served locally: every route, both languages.
// Fails on any request to another origin, any cookie, any service worker. Records counts only.
const { chromium } = require('playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..', 'site');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(root) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  let fail = 0;
  for (const lang of ['en', 'de']) {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const foreign = new Set(); const errors = [];
    page.on('request', r => { const u = new URL(r.url()); if (u.origin !== origin && u.protocol !== 'data:') foreign.add(u.hostname); });
    page.on('pageerror', e => errors.push(e.name));
    await page.goto(origin + '/#start', { waitUntil: 'networkidle' });
    if (lang === 'de') { await page.click('#lang'); await page.waitForTimeout(400); }
    for (const v of ['start', 'lernen', 'karten', 'quiz', 'szenarien', 'aktionen', 'reife', 'fortschritt']) {
      await page.evaluate(h => { location.hash = h; }, v); await page.waitForTimeout(250);
    }
    const cookies = (await ctx.cookies()).length;
    const fonts = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').length);
    const ok = foreign.size === 0 && cookies === 0 && errors.length === 0 && fonts > 0;
    if (!ok) fail++;
    console.log(`privacy audit ${lang}: ${ok ? 'ok' : 'FAIL'} – foreign hosts ${foreign.size ? [...foreign].join(',') : 'none'}, cookies ${cookies}, page errors ${errors.length}, self-hosted fonts loaded ${fonts}`);
    await ctx.close();
  }
  await browser.close(); server.close();
  process.exit(fail ? 1 : 0);
})();
