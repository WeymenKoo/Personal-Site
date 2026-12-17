// The site without JavaScript: what curl, link previews and crawlers get.
// tools/prerender.js writes each page's content into its HTML at `npm run stamp`.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { startServer } = require('./serve');
const { SITE } = require('./content');

const SLUGS = JSON.parse(fs.readFileSync(path.join(SITE, 'content', 'manifest.json'), 'utf8')).projects;

test.describe('without JavaScript', () => {
  let server;
  test.beforeAll(async () => { server = await startServer(SITE); });
  test.afterAll(async () => { await server.close(); });

  async function noJs(browser) {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.route(/fonts\.(googleapis|gstatic)\.com|cloud\.umami\.is/, r => r.abort());
    return { ctx, page };
  }

  test('home: the bio, the résumé link and every project card are in the HTML', async ({ browser }) => {
    const { ctx, page } = await noJs(browser);
    await page.goto(server.url);
    await expect(page.locator('.hero-text .hello')).toContainText('If we pass, I\'ll probably wave.');
    await expect(page.locator('.hero-text')).not.toContainText('graduating');
    await expect(page.locator('.hero-text .bio a[href="resume.html"]')).toBeVisible();
    await expect(page.locator('#projectGrid a.proj')).toHaveCount(SLUGS.length);
    await expect(page.locator('#projectCount')).toHaveText(String(SLUGS.length).padStart(2, '0'));
    for (const slug of SLUGS) {
      await expect(page.locator(`#projectGrid a.proj[href="content/projects/${slug}/index.html"] h3`)).not.toBeEmpty();
    }
    await ctx.close();
  });

  test('every project page shows its title, status and chapters', async ({ browser }) => {
    const { ctx, page } = await noJs(browser);
    for (const slug of SLUGS) {
      await page.goto(server.url + `content/projects/${slug}/index.html`);
      await expect(page.locator('#article .ar-head h1'), slug).not.toBeEmpty();
      await expect(page.locator('#article .ar-head .st'), slug).not.toBeEmpty();
      await expect(page, slug).toHaveTitle(/ — Weymen Koo$/);
      expect(await page.locator('#article section').count(), slug).toBeGreaterThan(1);
    }
    await ctx.close();
  });

  test('with JavaScript the page is the same as the saved copy', async ({ page }) => {
    await page.route(/fonts\.(googleapis|gstatic)\.com|cloud\.umami\.is/, r => r.abort());
    for (const slug of SLUGS) {
      const raw = fs.readFileSync(path.join(SITE, 'content', 'projects', slug, 'index.html'), 'utf8');
      const saved = /<main id="article">([\s\S]*)<\/main>/.exec(raw)[1];
      await page.goto(server.url + `content/projects/${slug}/index.html`);
      const before = await page.locator('#article h1').first().textContent();
      await page.evaluate(() => window.articleReady);
      expect(await page.locator('#article h1').first().textContent(), slug).toBe(before);
      expect(saved, slug).toContain(before);
    }
  });

  test('the saved copies are up to date with article.md and entry.json', () => {
    test.setTimeout(120000);
    execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', 'prerender.js'), '--check'], { stdio: 'pipe' });
  });
});
