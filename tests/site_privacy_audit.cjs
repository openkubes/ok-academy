// Runtime privacy audit of the built site (site/) served locally: every route, both languages.
// Fails on any request to another origin, any cookie, any service worker. Records counts only.
// Also checks the address-change notice: shown only on a retired host, hidden on the canonical host and locally.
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
    for (const v of ['start', 'lernen', 'tutor', 'karten', 'quiz', 'szenarien', 'aktionen', 'reife', 'fortschritt']) {
      await page.evaluate(h => { location.hash = h; }, v); await page.waitForTimeout(250);
    }
    // AI Tutor: endpoint from config, preview label, prompts with the no-MCP guard, safe external links, no storage.
    await page.evaluate(() => { location.hash = 'tutor'; }); await page.waitForTimeout(300);
    const tconf = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));
    const tut = await page.evaluate(() => {
      const links = [...document.querySelectorAll('main a[href^="http"]')];
      return {
        h1: document.querySelector('main h1')?.textContent,
        endpoint: document.getElementById('mcpurl')?.textContent,
        badge: document.querySelector('main .badge')?.textContent,
        prompts: [...document.querySelectorAll('main .prompt [data-c]')].map(b => b.dataset.c),
        links: links.map(a => ({ host: new URL(a.href).hostname, target: a.target, rel: a.rel })),
        storage: Object.keys(localStorage).filter(k => k !== 'okot.lang')
      };
    });
    const allowed = new Set(Object.values(tconf.tutorLinks).map(u => new URL(u).hostname));
    const guard = lang === 'de' ? /Wenn diese Tools in diesem Chat nicht verfügbar sind/ : /If these tools are not available in this chat/;
    const tutorOk = tut.h1 === 'AI Tutor' && tut.endpoint === tconf.mcp.endpoint && /Public Preview/.test(tut.badge || '')
      && tut.prompts.length === 5 && tut.prompts.every(p => guard.test(p) && p.includes(`lang=${lang}`))
      && tut.links.length >= 5 && tut.links.every(l => allowed.has(l.host) && l.target === '_blank' && l.rel === 'noopener noreferrer')
      && tut.storage.length === 0;
    if (!tutorOk) fail++;
    console.log(`AI tutor ${lang}: ${tutorOk ? 'ok' : 'FAIL'} – endpoint ${tut.endpoint === tconf.mcp.endpoint ? 'from config' : tut.endpoint}, ${tut.prompts.length} prompts with guard, ${tut.links.length} external links (new tab, noopener noreferrer, allowed hosts), no stored data`);
    const cookies = (await ctx.cookies()).length;
    const fonts = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').length);
    const movedHidden = await page.evaluate(() => document.getElementById('moved').hidden);
    const ok = foreign.size === 0 && cookies === 0 && errors.length === 0 && fonts > 0 && movedHidden;
    if (!ok) fail++;
    console.log(`privacy audit ${lang}: ${ok ? 'ok' : 'FAIL'} – foreign hosts ${foreign.size ? [...foreign].join(',') : 'none'}, cookies ${cookies}, page errors ${errors.length}, self-hosted fonts loaded ${fonts}, address notice hidden ${movedHidden}`);
    await ctx.close();
  }
  await browser.close();
  // Address change: resolve the public host names to the local server so the app sees the real hostname.
  const cfg = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8')).site;
  const port = server.address().port;
  const hosts = [cfg.canonicalHost, ...cfg.retiredHosts];
  const b2 = await chromium.launch({ args: [`--host-resolver-rules=${hosts.map(h => `MAP ${h} 127.0.0.1`).join(', ')}`] });
  for (const host of hosts) {
    const retired = cfg.retiredHosts.includes(host);
    const ctx = await b2.newContext({ serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const foreign = new Set(); const errors = [];
    page.on('request', r => { const u = new URL(r.url()); if (u.hostname !== host && u.protocol !== 'data:') foreign.add(u.hostname); });
    page.on('pageerror', e => errors.push(e.name));
    await page.goto(`http://${host}:${port}/#start`, { waitUntil: 'networkidle' });
    const r = await page.evaluate(() => { const m = document.getElementById('moved'); return { hidden: m.hidden, links: [...m.querySelectorAll('a')].map(a => a.getAttribute('href')) }; });
    let ok = foreign.size === 0 && errors.length === 0 && r.hidden === !retired;
    if (retired) {
      ok = ok && r.links[0] === '#fortschritt' && r.links[1] === `https://${cfg.canonicalHost}/`;
      await page.click('#moved a[href="#fortschritt"]'); await page.waitForTimeout(250);
      ok = ok && (await page.evaluate(() => location.hash)) === '#fortschritt' && (await page.locator('#ex').count()) === 1;
    }
    if (!ok) fail++;
    console.log(`address notice on ${host}: ${ok ? 'ok' : 'FAIL'} – ${r.hidden ? 'hidden' : 'shown, links ' + r.links.join(' ')}, foreign hosts ${foreign.size ? [...foreign].join(',') : 'none'}, page errors ${errors.length}`);
    await ctx.close();
  }
  await b2.close();
  // Navigation: on narrow screens all nine entries must be fully visible without horizontal scrolling.
  const b3 = await chromium.launch();
  for (const width of [320, 390, 768]) for (const lang of ['en', 'de']) {
    const ctx = await b3.newContext({ viewport: { width, height: 800 }, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.goto(origin + '/#start', { waitUntil: 'networkidle' });
    if (lang === 'de') { await page.click('#lang'); await page.waitForTimeout(300); }
    const r = await page.evaluate(() => {
      const links = [...document.querySelectorAll('.nav a')];
      const hidden = links.filter(a => { const b = a.getBoundingClientRect(); return b.width === 0 || b.left < 0 || b.right > innerWidth + 0.5; }).map(a => a.dataset.v);
      return { n: links.length, hidden, overflow: document.documentElement.scrollWidth > innerWidth };
    });
    const ok = r.n === 9 && r.hidden.length === 0 && !r.overflow;
    if (!ok) fail++;
    console.log(`navigation ${width}px ${lang}: ${ok ? 'ok' : 'FAIL'} – ${r.n} entries, not fully visible ${r.hidden.length ? r.hidden.join(',') : 'none'}, page overflow ${r.overflow}`);
    await ctx.close();
  }
  await b3.close(); server.close();
  process.exit(fail ? 1 : 0);
})();
