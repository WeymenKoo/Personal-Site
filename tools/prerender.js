// Writes each page's content into its HTML, so the site reads without JavaScript
// (curl, link previews, crawlers). The source stays article.md / entry.json:
// this runs the site's own scripts in headless Chromium and saves what they build.
//
//   npm run stamp                 runs this between sizes.js and stamp.js
//   node tools/prerender.js --check   exit 1 if a saved page differs from its source
//
// JS visitors see no change: article-md.js and entries.js rebuild the same markup.
// Set CHROMIUM_PATH to use a system Chrome instead of Playwright's.
const fs = require('fs');
const path = require('path');
const { chromium } = require('@playwright/test');
const { startServer } = require('../tests/serve');

const SITE = path.join(__dirname, '..', 'dusk');
const START = '<!-- prerendered by tools/prerender.js from article.md: do not edit -->';
const END = '<!-- /prerendered -->';
const GSTART = '<!-- prerendered by tools/prerender.js from content/: do not edit -->';

/* entry.json's link leaves the site (a GitHub repo): the project has no write-up here, and its
   old address forwards to the repo, so links already out there keep working */
const forward = (title, to) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<!-- written by tools/prerender.js from entry.json's "link": do not edit -->
<title>${esc(title)} — Weymen Koo</title>
<meta http-equiv="refresh" content="0; url=${esc(to)}">
<link rel="canonical" href="${esc(to)}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark light">
</head>
<body><p>Moved to <a href="${esc(to)}">GitHub</a>.</p></body>
</html>
`;

/* the scripts that only decorate (sky, sea, quotes, lightbox) stay out of the snapshot */
const DECOR = /\/assets\/(fx|depths|article)\.js/;

function between(html, start, end, inner) {
  const a = html.indexOf(start), b = html.indexOf(end, a);
  if (a < 0 || b < 0) throw new Error('markers missing');
  return html.slice(0, a + start.length) + inner + html.slice(b);
}
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/* wait for the page's own promise (window.articleReady / entriesReady): the saved copy is
   already on the page, so waiting for an element would snapshot the old one */
async function snapshot(page, url, ready) {
  await page.goto(url);
  await page.waitForFunction(ready => !!window[ready], ready, { timeout: 15000 });
  await page.evaluate(ready => window[ready].catch(() => {}), ready);   /* rejects later, when fx.js is blocked */
}

async function render() {
  const srv = await startServer(SITE), url = srv.url;
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await browser.newPage();
  await page.route(DECOR, r => r.abort());
  await page.route(u => !u.href.startsWith(url), r => r.abort());   /* fonts, analytics: not needed for the markup */
  const out = {};
  try {
    const slugs = JSON.parse(fs.readFileSync(path.join(SITE, 'content', 'manifest.json'), 'utf8')).projects;
    for (const slug of slugs) {
      const rel = `content/projects/${slug}/index.html`;
      const entry = JSON.parse(fs.readFileSync(path.join(SITE, 'content', 'projects', slug, 'entry.json'), 'utf8'));
      if (/^https:/.test(entry.link)) { out[rel] = forward(entry.title, entry.link); continue; }
      await snapshot(page, url + rel, 'articleReady');
      if (await page.locator('#article .ar-head h1', { hasText: 'Nothing to read yet' }).count()) throw new Error(rel + ': article did not build');
      const r = await page.evaluate(() => ({
        title: document.title,
        desc: (document.querySelector('meta[name="description"]') || {}).content || '',
        html: document.getElementById('article').innerHTML,
      }));
      r.html = r.html.split(url + 'assets/../').join('../../../').split(url).join('../../../');   /* HOME link: absolute in the browser, relative here */
      let html = fs.readFileSync(path.join(SITE, rel), 'utf8');
      html = between(html, START, END, '\n' + r.html + '\n');
      html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(r.title)}</title>`);
      html = html.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(r.desc)}">`);
      out[rel] = html;
    }
    await snapshot(page, url + 'index.html', 'entriesReady');
    const g = await page.evaluate(() => ({
      grid: document.getElementById('projectGrid').innerHTML,
      count: document.getElementById('projectCount').textContent,
    }));
    let home = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
    home = between(home, GSTART, END, '\n' + g.grid + '\n');
    home = home.replace(/<span id="projectCount">\d+<\/span>/, `<span id="projectCount">${g.count}</span>`);
    out['index.html'] = home;
  } finally {
    await browser.close();
    await srv.close();
  }
  return out;
}

render().then(out => {
  const check = process.argv.includes('--check');
  const stale = [];
  for (const [rel, html] of Object.entries(out)) {
    const file = path.join(SITE, rel);
    if (fs.readFileSync(file, 'utf8') === html) continue;
    stale.push(rel);
    if (!check) fs.writeFileSync(file, html);
  }
  if (check && stale.length) {
    console.error('prerender out of date (run npm run stamp):\n  ' + stale.join('\n  '));
    process.exit(1);
  }
  console.log(check ? 'prerender: up to date' : `prerender: ${stale.length} page(s) rewritten`);
}).catch(err => { console.error(err); process.exit(1); });
