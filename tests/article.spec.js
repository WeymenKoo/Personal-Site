// Article pages ("Read →"): follows dusk/README.md "Writing an article".
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const { startServer } = require('./serve');
const { copySite, addEntry, SITE, PROJECTS, ARTICLES } = require('./content');

async function offline(page) {
  await page.route(/fonts\.(googleapis|gstatic)\.com|cloud\.umami\.is/, r => r.abort());
}
async function openArticle(page, url) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await offline(page);
  await page.goto(url);
  await page.evaluate(() => window.articleReady);
  return errors;
}
const ARTICLE = 'content/projects/writeup/index.html';

/* one of everything the README's "Writing an article" table lists */
const MARKDOWN = `---
title: The long title
subtitle: One sentence under it.
team: Individual work
role: Design, layout, bring-up
date: 2024
---

The opening paragraph, with a number: \`5 V\`.

| | |
|---|---|
| Bus | 12S LiPo |
| MCU | STM32G431 |

## First chapter

Body text, with ~~one~~ two ideas.

![A single image](cover.jpg "A caption with *emphasis*.")

### A smaller heading

- [ ] Option one
- [x] Option two, the one picked

## The label | Second chapter

![Left image](cover.jpg "Left")
![Right image](cover.jpg "Right")

![A wide image](cover.jpg#wide)

> Words lifted off a slide.
> — Design review, Jan 2024

| Before | | After |
|---|---|---|
| Two layers | → | Six layers |

## Third chapter

<div class="ar-chat">
<span class="who">A team member</span>
<span class="typing" aria-hidden="true"><i></i><i></i><i></i></span>
<div class="msg">I think we have a problem</div>
<span class="seen">Seen <b>✓✓</b><br>05:23 AM</span>
</div>

Read the [datasheet](https://example.com/ds.pdf).

## Last chapter

The end.
`;

/* README: "layout: gallery" in the front matter, for an article that is mostly pictures */
test.describe('a gallery article', () => {
  let server, site;
  const wall = n => Array.from({ length: n }, (_, i) => `![Photo ${i + 1}](cover.jpg "Caption ${i + 1}")`).join('\n');
  test.beforeAll(async () => {
    site = copySite();
    for (const [slug, layout] of [['gallery', 'layout: gallery\n'], ['plain', '']]) {
      addEntry(site, slug, {
        title: slug, status: 'idle', statusLabel: 'Idle', year: '2020', spec: 's', summary: 's',
        cover: { src: 'cover.jpg', alt: 'Cover' }, link: `content/projects/${slug}/index.html`,
      }, ['cover.jpg']);
      fs.writeFileSync(`${site}/content/projects/${slug}/article.md`,
        `---\ntitle: ${slug}\n${layout}---\n\nIntro.\n\n## Pictures\n\n${wall(5)}\n\n${wall(2)}\n`);
    }
    server = await startServer(site);
  });
  test.afterAll(async () => { await server.close(); fs.rmSync(site, { recursive: true, force: true }); });

  test('four or more images in a row make a photo wall, each with its caption', async ({ page }) => {
    const errors = await openArticle(page, server.url + 'content/projects/gallery/index.html');
    await expect(page.locator('#article')).toHaveClass(/ar-gallery/);
    await expect(page.locator('.ar-grid.many figure')).toHaveCount(5);
    await expect(page.locator('.ar-grid.many figcaption').last()).toHaveText('Caption 5');
    await expect(page.locator('.ar-grid.two figure')).toHaveCount(2);
    expect(errors).toEqual([]);
  });

  test('without it, nothing changes: four or more stay a two-column grid', async ({ page }) => {
    await openArticle(page, server.url + 'content/projects/plain/index.html');
    await expect(page.locator('#article')).not.toHaveClass(/ar-gallery/);
    await expect(page.locator('.ar-grid.many')).toHaveCount(0);
    await expect(page.locator('.ar-grid.two figure')).toHaveCount(7);
  });

  test('phone width: the wall drops to one column, no sideways scroll', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await openArticle(page, server.url + 'content/projects/gallery/index.html');
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    const xs = await page.locator('.ar-grid.many figure').evaluateAll(fs => new Set(fs.map(f => Math.round(f.getBoundingClientRect().left))).size);
    expect(xs).toBe(1);
    await ctx.close();
  });
});

test.describe('writing an article by following the README', () => {
  let server, site;

  test.beforeAll(async () => {
    site = copySite();
    // step 1: copying the template folder brings article.md and the page that shows it
    addEntry(site, 'writeup', {
      title: 'A write-up', status: 'ok', statusLabel: 'Flown', year: '2024',
      spec: 'One · two · three', summary: 'Has an article.',
      cover: { src: 'cover.jpg', alt: 'Cover' }, strip: [], link: ARTICLE,   // step 2: point the card at it
    }, ['cover.jpg']);
    addEntry(site, 'untouched', {
      title: 'Straight from the template', status: 'wip', statusLabel: 'In progress', year: '2024',
      spec: 's', summary: 's', cover: { src: 'cover.jpg', alt: 'Cover' }, link: 'content/projects/untouched/index.html',
    }, ['cover.jpg']);
    addEntry(site, 'unwritten', {
      title: 'Not written yet', status: 'idle', statusLabel: 'Idle', year: '2024',
      spec: 's', summary: 's', cover: { src: 'cover.jpg', alt: 'Cover' }, link: '',
    }, ['cover.jpg']);
    fs.writeFileSync(`${site}/content/projects/writeup/article.md`, MARKDOWN);   // step 3: write article.md
    fs.rmSync(`${site}/content/projects/unwritten/article.md`);
    server = await startServer(site);
  });
  test.afterAll(async () => { await server.close(); fs.rmSync(site, { recursive: true, force: true }); });

  test('the template ships in the example folder, so a copied project already has both files', async () => {
    expect(fs.existsSync(`${site}/content/projects/untouched/index.html`)).toBe(true);
    expect(fs.existsSync(`${site}/content/projects/untouched/article.md`)).toBe(true);
  });

  test('the page in every write-up folder is the same file: nothing in it to edit', async () => {
    // apart from what tools/prerender.js writes: <title>, the description and the saved article
    const strip = s => s.replace(/<title>[^<]*<\/title>/, '<title>')
      .replace(/<meta name="description" content="[^"]*">/, '<meta name="description">')
      .replace(/(<!-- prerendered by[^>]*-->)[\s\S]*?(<!-- \/prerendered -->)/, '$1$2');
    const shell = strip(fs.readFileSync(`${SITE}/content/projects/example/index.html`, 'utf8'));
    for (const slug of ['example', ...ARTICLES]) {
      expect(strip(fs.readFileSync(`${SITE}/content/projects/${slug}/index.html`, 'utf8')), slug).toBe(shell);
    }
  });

  test('the untouched template renders as an article', async ({ page }) => {
    const errors = await openArticle(page, server.url + 'content/projects/untouched/index.html');
    await expect(page.locator('.ar-head h1')).toContainText('PLACEHOLDER');
    await expect(page.locator('section.ar-ch')).toHaveCount(2);
    await expect(page.locator('.ar-kick span')).toHaveText('Small label');
    expect(errors).toEqual([]);
  });

  test('"Read →" on the card opens the article', async ({ page }) => {
    await offline(page);
    await page.goto(server.url + 'index.html');
    await page.evaluate(() => window.entriesReady);
    const card = page.locator('.proj', { hasText: 'A write-up' });
    await card.locator('.more').click();
    await expect(page).toHaveURL(new RegExp(ARTICLE.replace(/\./g, '\\.') + '$'));
    await expect(page.locator('.ar-head h1')).toHaveText('The long title');
  });

  test('loads with no script errors (no lightbox on the page)', async ({ page }) => {
    const errors = await openArticle(page, server.url + ARTICLE);
    await page.mouse.wheel(0, 3000);
    await page.waitForTimeout(300);
    expect(errors).toEqual([]);
  });

  test('the header: title and details from article.md, status from entry.json', async ({ page }) => {
    await openArticle(page, server.url + ARTICLE);
    await expect(page).toHaveTitle('The long title — Weymen Koo');
    await expect(page.locator('.ar-head .st')).toHaveText('Flown');
    await expect(page.locator('.ar-head .st')).toHaveClass(/\bok\b/);
    await expect(page.locator('.ar-sub')).toHaveText('One sentence under it.');
    await expect(page.locator('.ar-meta')).toHaveText('Individual workRole/ Design, layout, bring-upDate/ 2024');
    await expect(page.locator('p.ar-lead')).toContainText('The opening paragraph');
  });

  test('each ## heading is a numbered chapter, with an optional small label', async ({ page }) => {
    await openArticle(page, server.url + ARTICLE);
    await expect(page.locator('section.ar-ch h2')).toHaveText(['First chapter', 'Second chapter', 'Third chapter', 'Last chapter']);
    await expect(page.locator('.ar-kick b')).toHaveText(['01', '02', '03', '04']);
    await expect(page.locator('section.ar-ch').nth(1).locator('.ar-kick span')).toHaveText('The label');
    await expect(page.locator('section.ar-ch').nth(0).locator('.ar-kick span')).toHaveCount(0);
  });

  test('no hours, no tape deck: one theme for the whole page', async ({ page }) => {
    await openArticle(page, server.url + ARTICLE);
    await expect(page.locator('.deck, #hourLabel, [data-hour]')).toHaveCount(0);
    expect(await page.evaluate(() => getComputedStyle(document.body).cursor)).toContain('cursor.svg');
  });

  test('a picture opens big on the page (not a new tab); arrows step, Esc closes', async ({ page }) => {
    await openArticle(page, server.url + ARTICLE);
    const pages = page.context().pages().length;
    await page.locator('a.ar-full').first().click();
    await expect(page.locator('#lb')).toHaveClass(/\bon\b/);
    await expect(page.locator('#lb .cap')).toHaveText('A caption with emphasis.');
    await expect(page.locator('#lb .n')).toHaveText('1 / 4');
    expect(page.context().pages().length).toBe(pages);
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#lb .n')).toHaveText('2 / 4');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#lb .n')).toHaveText('4 / 4');
    await page.keyboard.press('Escape');
    await expect(page.locator('#lb')).not.toHaveClass(/\bon\b/);
  });

  test('follows the device theme', async ({ browser }) => {
    for (const [scheme, bg] of [['dark', 'rgb(13, 8, 32)'], ['light', 'rgb(244, 238, 251)']]) {
      const ctx = await browser.newContext({ colorScheme: scheme });
      const page = await ctx.newPage();
      await openArticle(page, server.url + ARTICLE);
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim())).toBe(scheme === 'dark' ? '#0d0820' : '#f4eefb');
      await ctx.close();
    }
  });

  test('Markdown turns into the article components', async ({ page }) => {
    await openArticle(page, server.url + ARTICLE);
    // one image on its own line: a figure, with the "title" as its caption
    const fig = page.locator('figure.ar-fig').first();
    await expect(fig.locator('img')).toHaveAttribute('alt', 'A single image');
    await expect(fig.locator('figcaption em')).toHaveText('emphasis');
    // the figure links to the full-size file (the lightbox opens it on the page)
    await expect(fig.locator('a.ar-full')).toHaveAttribute('href', 'cover.jpg');
    await expect(fig.locator('a.ar-full')).not.toHaveAttribute('target', '_blank');
    // two on consecutive lines: side by side; #wide after the file name: a wider figure
    await expect(page.locator('.ar-grid.two figure')).toHaveCount(2);
    await expect(page.locator('figure.ar-fig.wide img')).toHaveAttribute('src', 'cover.jpg');
    // a quote, with its source line
    await expect(page.locator('blockquote.ar-slide p')).toHaveText('Words lifted off a slide.');
    await expect(page.locator('blockquote.ar-slide cite')).toHaveText('— Design review, Jan 2024');
    // tables: an empty header row is dropped; a lone arrow gets the accent
    await expect(page.locator('table.ar-table.nohead thead')).toBeHidden();
    await expect(page.locator('table.ar-table.nohead td').first()).toHaveText('Bus');
    await expect(page.locator('table.ar-table td.arrow')).toHaveText('→');
    // checklist, numbers, strike-through, outside links
    await expect(page.locator('ul.ar-check li')).toHaveCount(2);
    await expect(page.locator('ul.ar-check li.done')).toHaveText('Option two, the one picked');
    await expect(page.locator('p.ar-lead .ar-num')).toHaveText('5 V');
    await expect(page.locator('.ar-strike')).toHaveText('one');
    await expect(page.locator('a[href="https://example.com/ds.pdf"]')).toHaveAttribute('target', '_blank');
  });

  test('every image loads from the project folder', async ({ page }) => {
    await openArticle(page, server.url + ARTICLE);
    await page.evaluate(() => { for (const i of document.images) i.loading = 'eager'; });
    await page.waitForFunction(() => [...document.images].every(i => i.complete));
    expect(await page.evaluate(() => [...document.images].filter(i => !i.naturalWidth).map(i => i.getAttribute('src')))).toEqual([]);
    expect(await page.locator('.ar img').count()).toBe(4);
  });

  test('a hand-written HTML block passes through: the text message types, then appears', async ({ page }) => {
    await openArticle(page, server.url + ARTICLE);
    const msg = page.locator('.ar-chat .msg').first();
    await page.locator('.ar-chat').first().scrollIntoViewIfNeeded();
    await expect(msg).toHaveCSS('opacity', '1', { timeout: 4000 });
  });

  test('without JavaScript the page points at the Markdown file', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await offline(page);
    await page.goto(server.url + ARTICLE);
    await expect(page.locator('a[href="article.md"]')).toBeVisible();
    await ctx.close();
  });

  test('a quote renders at the end', async ({ page }) => {
    await openArticle(page, server.url + ARTICLE);
    await expect(page.locator('#offLine blockquote')).toHaveText(/^“.+”$/);
    await expect(page.locator('#offLine figcaption')).not.toBeEmpty();
  });

  test('the back links return to the projects, and no request escapes /Personal-Site/', async ({ page }) => {
    const escaped = [];
    page.on('request', r => {
      const u = new URL(r.url());
      if (u.hostname === 'localhost' && !u.pathname.startsWith('/Personal-Site/')) escaped.push(u.pathname);
    });
    await openArticle(page, server.url + ARTICLE);
    await page.waitForLoadState('networkidle');
    expect(escaped).toEqual([]);
    await page.locator('.ar-end a').click();
    await expect(page).toHaveURL(/\/Personal-Site\/index\.html#projects$/);
  });

  test('phone width: no sideways scroll', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await openArticle(page, server.url + ARTICLE);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    await ctx.close();
  });

  test('a folder with no article.md says so instead of breaking', async ({ page }) => {
    const errors = await openArticle(page, server.url + 'content/projects/unwritten/index.html');
    await expect(page.locator('.ar-head h1')).toHaveText('Nothing to read yet.');
    await page.locator('.ar-bar a').click();
    await expect(page).toHaveURL(/\/Personal-Site\/index\.html#projects$/);
    expect(errors).toEqual([]);
  });
});

/* the README's "Fancier blocks" that move: the ambient loop and the big numbers */
test.describe('blocks that move', () => {
  let server, site;
  const BLOCKS = 'content/projects/blocks/index.html';
  test.beforeAll(async () => {
    site = copySite();
    addEntry(site, 'blocks', {
      title: 'Blocks', status: 'idle', statusLabel: 'Idle', year: '2026', spec: 's', summary: 's',
      cover: { src: 'cover.jpg', alt: 'Cover' }, link: BLOCKS,
    }, ['cover.jpg']);
    // one second of black in VP8: Playwright's Chromium (CI) has no H.264, so the site's own clips can't play there
    fs.writeFileSync(`${site}/content/projects/blocks/x.webm`, Buffer.from('GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAIKEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHGTbuMU6uEElTDZ1OsggEMTbuMU6uEHFO7a1OsggH07AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmoCrXsYMPQkBNgIRMYXZmV0GETGF2ZkSJiECPQAAAAAAAFlSua8GuAQAAAAAAADjXgQFzxYgAAAAAAAAAAZyBACK1nIN1bmSIgQCGhVZfVlA4g4EBI+ODhAvrwgDgibCBQLqBJJqBAhJUw2fQc3PNY8CLY8WIAAAAAAAAAAFnyJhFo4dFTkNPREVSRIeLTGF2YyBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAxLjAwMDAwMDAwMAAfQ7Z1QI3ngQCjqIEAAICwAgCdASpAACQAAEcIhYWIhYSIAgIABo5PzMeb8VgA/v+rUICjloEAyADRAQABEBAAGAAYWC/0AAiMAACjloEBkADRAQABEBAAGAAYWC/0AAiMAACjloECWADRAQABEBAAGAAYWC/0AAiMAACjloEDIADRAQABEBAAGAAYWC/0AAiMAAAcU7trkbuPs4EAt4r3gQHxggFh8IED', 'base64'));
    fs.writeFileSync(`${site}/content/projects/blocks/article.md`, `---
title: Blocks
---

Intro.

## Loop

<figure class="ar-fig wide"><video src="x.webm" poster="cover.jpg" data-ambient muted loop playsinline preload="metadata" width="1280" height="720" style="width:100%;height:auto"></video><figcaption>A loop.</figcaption></figure>

## Numbers

<div class="ar-stats">
<div><b>3000 rpm</b><span>one</span></div>
<div><b>50 / 50</b><span>two</span></div>
<div><b>10 A</b><span>three</span></div>
<div><b>1–2 %</b><span>four</span></div>
</div>
`);
    server = await startServer(site);
  });
  test.afterAll(async () => { await server.close(); fs.rmSync(site, { recursive: true, force: true }); });

  /* project rule: respect prefers-reduced-motion. A data-ambient loop autoplays muted; with reduced motion it waits on its poster */
  test('ambient video loops by itself, but not with reduced motion', async ({ browser }) => {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const ctx = await browser.newContext({ reducedMotion });
      const page = await ctx.newPage();
      await openArticle(page, server.url + BLOCKS);
      const v = page.locator('video[data-ambient]');
      await expect(v).toHaveCount(1);
      const s = await v.evaluate(v => ({ muted: v.muted, loop: v.loop, controls: v.controls, autoplay: v.autoplay }));
      expect(s.muted && s.loop && !s.autoplay).toBe(true);
      if (reducedMotion === 'reduce') {
        await v.scrollIntoViewIfNeeded();
        await page.waitForTimeout(500);
        expect(await v.evaluate(v => v.paused && v.controls)).toBe(true);
      } else {
        await v.scrollIntoViewIfNeeded();
        await expect.poll(() => v.evaluate(v => !v.paused)).toBe(true);
        expect(await v.evaluate(v => v.controls)).toBe(false);
      }
      await ctx.close();
    }
  });

  /* README: <div class="ar-stats">: numbers rise in and count up, and always land on what was written */
  test('big numbers count up to the written values; with reduced motion they are simply there', async ({ browser }) => {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const ctx = await browser.newContext({ reducedMotion });
      const page = await ctx.newPage();
      await openArticle(page, server.url + BLOCKS);
      const strip = page.locator('.ar-stats');
      await strip.scrollIntoViewIfNeeded();
      await expect(strip).toHaveClass(/\bon\b/);
      await expect(strip.locator('div').last()).toHaveCSS('opacity', '1', { timeout: 3000 });
      await page.waitForTimeout(reducedMotion === 'reduce' ? 0 : 1200);   // the count-up takes 0.9 s
      await expect(strip.locator('b')).toHaveText(['3000 rpm', '50 / 50', '10 A', '1–2 %']);
      await ctx.close();
    }
  });
});

/* ================================================================= */
test.describe('the seven articles, as shipped', () => {
  let server;
  const SLUGS = ['vestibular-stimulator', 'avionics-2024', 'kyogre-spirit', 'micromouse', 'protoboard-avionics', 'water-rocket', 'rover'];
  const url = slug => `content/projects/${slug}/index.html`;
  test.beforeAll(async () => { server = await startServer(SITE); });
  test.afterAll(async () => { await server.close(); });

  test('no picture is stored sideways or upside down (no EXIF rotation tag)', () => {
    const { orientation } = require('../tools/sizes');
    const root = `${SITE}/content/projects`, turned = [];
    for (const slug of fs.readdirSync(root)) {
      if (!fs.statSync(`${root}/${slug}`).isDirectory()) continue;
      for (const f of fs.readdirSync(`${root}/${slug}`)) if (/\.jpe?g$/i.test(f) && orientation(`${root}/${slug}/${f}`) !== 1) turned.push(`${slug}/${f}`);
    }
    expect(turned, 'rotate these for real and save without EXIF').toEqual([]);
  });

  /* project rule: no metadata on site pictures (location, camera, dates, comments) */
  test('no picture carries metadata: no EXIF, XMP, IPTC or comments', () => {
    const root = `${SITE}/content/projects`, found = [];
    for (const slug of fs.readdirSync(root)) {
      if (!fs.statSync(`${root}/${slug}`).isDirectory()) continue;
      for (const f of fs.readdirSync(`${root}/${slug}`)) {
        const b = fs.readFileSync(`${root}/${slug}/${f}`);
        if (/\.jpe?g$/i.test(f)) {
          for (let i = 2; i < b.length - 4 && b[i] === 0xff && b[i + 1] !== 0xda; i += 2 + b.readUInt16BE(i + 2)) {
            if ([0xe1, 0xed, 0xfe].includes(b[i + 1])) found.push(`${slug}/${f}: 0x${b[i + 1].toString(16)}`);
          }
        } else if (/\.png$/i.test(f)) {
          for (let i = 8; i < b.length; i += 12 + b.readUInt32BE(i)) {
            const t = b.toString('ascii', i + 4, i + 8);
            if (['tEXt', 'iTXt', 'zTXt', 'eXIf', 'caBX'].includes(t)) found.push(`${slug}/${f}: ${t}`);
          }
        }
      }
    }
    expect(found, 'strip these').toEqual([]);
  });

  test('sizes.json in every folder is up to date (run: npm run stamp)', () => {
    expect(require('../tools/sizes').run(true)).toEqual([]);
  });

  test('on a phone every picture holds its space before it loads, so scrolling never jumps', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    let release; const hold = new Promise(r => { release = r; });
    await page.route(/\/content\/projects\/.*\.(jpe?g|png|gif|webp)(\?|$)/, async r => { await hold; await r.continue(); });
    for (const slug of SLUGS) {
      await offline(page);
      await page.goto(server.url + url(slug), { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => window.articleReady);
      const flat = await page.evaluate(() => [...document.querySelectorAll('.ar img')].filter(i => !i.complete && i.getBoundingClientRect().height < 40).map(i => i.getAttribute('src')));
      expect(flat, slug).toEqual([]);
    }
    release();
    await ctx.close();
  });

  /* a project with a public repo is kept up to date there, so its card opens the repo; the rest open their write-up */
  const REPOS = {
    'fc-som': 'AeroDesign-Flight-Controller-SoM', 'foc-controller': 'FOC-Motor-Controller', 'solopix': 'SoloPix',
    'power-board': 'AeroDesign-Power-Board', 'dc-load': 'DC-Electronic-Load',
  };
  test('each card opens its GitHub repo, or its own article when there is no public repo', async ({ page }) => {
    expect(PROJECTS.filter(p => p.repo).map(p => p.slug).sort()).toEqual(Object.keys(REPOS).sort());
    expect(ARTICLES).toEqual(SLUGS);
    await offline(page);
    await page.goto(server.url + 'index.html');
    await page.evaluate(() => window.entriesReady);
    for (const [i, { slug, repo }] of PROJECTS.entries()) {
      const card = page.locator('a.proj').nth(i);
      await expect(card).toHaveAttribute('href', repo ? `https://github.com/WeymenKoo/${REPOS[slug]}` : url(slug));
      await expect(card.locator('.more')).toHaveText(repo ? 'GitHub ▸' : 'Read ▸');
      if (repo) await expect(card).toHaveAttribute('target', '_blank');
      else await expect(card).not.toHaveAttribute('target');
    }
  });

  test('the old address of a project that moved to GitHub forwards there, even without JavaScript', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await ctx.route(/^https:\/\/github\.com\//, r => r.fulfill({ contentType: 'text/html', body: 'repo' }));
    for (const [slug, repo] of Object.entries(REPOS)) {
      await page.goto(server.url + url(slug)).catch(() => {});   // the forward can cut the first load short
      await page.waitForURL(`https://github.com/WeymenKoo/${repo}`);
    }
    await ctx.close();
  });

  test('no page still links to a write-up that moved', () => {
    const pages = ['index.html', 'resume.html', 'contact.html', ...SLUGS.map(url)];
    for (const f of pages) for (const slug of Object.keys(REPOS)) {
      expect(fs.readFileSync(`${SITE}/${f}`, 'utf8'), f).not.toMatch(new RegExp(`href="[^"]*${slug}/index\\.html`));
    }
  });

  for (const slug of SLUGS) {
    test(`${slug}: every image loads and has alt text, with no script errors`, async ({ page }) => {
      const errors = await openArticle(page, server.url + url(slug));
      await expect(page.locator('section.ar-ch').first()).toBeVisible();
      await page.evaluate(() => { for (const i of document.images) i.loading = 'eager'; });
      await page.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 15000 });
      const broken = await page.evaluate(() => [...document.images].filter(i => !i.naturalWidth).map(i => i.getAttribute('src')));
      expect(broken).toEqual([]);
      const noAlt = await page.evaluate(() => [...document.images].filter(i => !(i.getAttribute('alt') || '').trim()).map(i => i.getAttribute('src')));
      expect(noAlt).toEqual([]);
      expect(errors).toEqual([]);
    });

    test(`${slug}: ends with a quote and the way back, and fits a phone`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      await openArticle(page, server.url + url(slug));
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
      await expect(page.locator('section.ar-ch').last().locator('#offLine blockquote')).toHaveText(/^“.+”$/);
      await expect(page.locator('.ar-end a')).toHaveAttribute('href', /index\.html#projects$/);
      await ctx.close();
    });

    test(`${slug}: no leftover PLACEHOLDER text, and no single image over 1 MB`, async () => {
      const dir = `${SITE}/content/projects/${slug}`;
      expect(fs.readFileSync(`${dir}/article.md`, 'utf8') + fs.readFileSync(`${dir}/entry.json`, 'utf8')).not.toContain('PLACEHOLDER');
      const big = fs.readdirSync(dir).filter(f => /\.(gif|jpe?g|png|webp)$/i.test(f) && fs.statSync(`${dir}/${f}`).size > 1024 * 1024);
      expect(big).toEqual([]);
    });
  }

  /* project rule: pictures side by side line up. A row of two or three is scaled to one height, and
     no row puts a sliver next to a wide picture (aspect ratios within 2:1 of each other) */
  test('pictures line up: rows share one height, no row mixes shapes more than 2:1, singles keep their shape', async ({ page }) => {
    for (const slug of SLUGS) {
      await openArticle(page, server.url + url(slug));
      const rows = await page.locator('.ar-grid.nat').evaluateAll(gs => gs.map(g => {
        const im = [...g.querySelectorAll('img')];
        return { src: im.map(i => i.getAttribute('src')).join(' + '),
                 h: im.map(i => i.getBoundingClientRect().height), r: im.map(i => i.width / i.height) };
      }));
      for (const row of rows) {
        expect(Math.max(...row.h) - Math.min(...row.h), `${slug}: ${row.src} heights`).toBeLessThan(2);
        expect(Math.max(...row.r) / Math.min(...row.r), `${slug}: ${row.src} shapes`).toBeLessThan(2.05);
      }
      // a picture on its own keeps its shape and never runs taller than 80 % of the screen
      const singles = await page.locator('#article .ar-fig img').evaluateAll(is => is.map(i => {
        const r = i.getBoundingClientRect();
        return { src: i.getAttribute('src'), h: r.height, drawn: r.width / r.height, own: +i.getAttribute('width') / +i.getAttribute('height') };
      }).filter(x => x.own && x.h));
      for (const im of singles) {
        expect(im.h, `${slug}: ${im.src} height`).toBeLessThanOrEqual(page.viewportSize().height * 0.8 + 2);
        expect(Math.abs(im.drawn / im.own - 1), `${slug}: ${im.src} squashed`).toBeLessThan(0.02);
      }
    }
  });
});
