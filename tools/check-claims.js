// Checks the site against claims.md and the privacy rules, the way a crawler sees it.
//
//   npm run check-claims                     the site, the PDF and the résumé
//   node tools/check-claims.js --repos DIR   also every README.md / BENCH.md in DIR/*/
//
// Fails (exit 1) when:
//   1. a page fetched WITHOUT JavaScript is missing the bio or the project list,
//      or a project page is missing its title and chapters;
//   2. a page states a claim from claims.md's "Checker rules" without its label nearby
//      (e.g. "12S" or "10 A RMS" with no "design"/"target" within 80 characters);
//   3. a page names a person other than Weymen Koo (heuristic: "with/by/thanks to
//      <Name>", an initial and a surname, a credits line), contains another email
//      address, an absolute user path, or an image carries EXIF/GPS data, or the
//      PDF has an Author field.
// No real names are stored here: the name check is by pattern, not by list.
const fs = require('fs');
const path = require('path');
const http = require('http');
const { execFileSync } = require('child_process');
const { startServer } = require('../tests/serve');

const ROOT = path.join(__dirname, '..');
const SITE = path.join(ROOT, 'dusk');
const ME = /Weymen Koo|W\. Koo|WeymenKoo/;
const EMAIL_OK = 'kchweymen@gmail.com';
const WINDOW = 80;

const failures = [];
const fail = (where, what) => failures.push(`${where}: ${what}`);

/* ---------- claims.md rules ---------- */
function rules() {
  const md = fs.readFileSync(path.join(ROOT, 'claims.md'), 'utf8');
  const block = /```rules\n([\s\S]*?)```/.exec(md);
  if (!block) throw new Error('claims.md has no ```rules block');
  return block[1].trim().split('\n').map(line => {
    const [pat, need] = line.split('=>').map(s => s.trim());
    return { pat, forbidden: need === 'FORBIDDEN', need: need === 'FORBIDDEN' ? [] : need.split(',').map(s => s.trim().toLowerCase()) };
  });
}

/* ---------- claims.md numbers: every time and count must be listed there ---------- */
const TIME = /\b\d+ h \d+ min\b|\b\d+ (?:saved |logged )?runs\b|\b(?:one|two|three|four|five|six|seven|\d+(?:[–-]\d+)?) (?:calendar )?(?:weeks?|days?)\b/gi;
function numbers() {
  const md = fs.readFileSync(path.join(ROOT, 'claims.md'), 'utf8');
  const block = /```numbers\n([\s\S]*?)```/.exec(md);
  if (!block) throw new Error('claims.md has no ```numbers block');
  return new Set(block[1].trim().split('\n').map(l => l.split('#')[0].trim().toLowerCase()).filter(Boolean));
}
function checkNumbers(where, body, N) {
  for (const m of body.matchAll(TIME)) {
    const k = m[0].toLowerCase().replace('-', '–');
    if (!N.has(k)) fail(where, `time or count "${m[0]}" is not in claims.md's numbers list`);
  }
}

function text(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(img)[^>]*alt="([^"]*)"[^>]*>/gi, ' $2 ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#9656;/g, '▸').replace(/&[a-z]+;/g, ' ')
    .replace(/[ \t]+/g, ' ');
}

function checkClaims(where, body, R) {
  for (const r of R) {
    const re = new RegExp(r.pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w.])', 'g');
    let m;
    while ((m = re.exec(body))) {
      const ctx = body.slice(Math.max(0, m.index - WINDOW), m.index + r.pat.length + WINDOW).replace(/\s+/g, ' ');
      if (r.forbidden) { fail(where, `"${r.pat}" is not allowed (claims.md) … ${ctx.trim()} …`); continue; }
      const low = ctx.toLowerCase();
      if (!r.need.some(w => low.includes(w))) fail(where, `"${r.pat}" without its label (${r.need.slice(0, 3).join(' / ')}…) … ${ctx.trim()} …`);
    }
  }
}

/* words that follow "with", "by" … and are not people */
const NOT_PEOPLE = new Set(('Claude Anthropic JLCPCB UBC AeroDesign Altium KiCad Blender Python Cycles LTspice ArduPilot PX4 ChibiOS ' +
  'SolidWorks SAE Tesla Dometic Marine Hirose Infineon TI ST TDK TE Codaca Korad KORAD Rigol RIGOL Brymen Umami GitHub Google ' +
  'Flight Controller The A An One Two Three Four Five Six Rev Rev2 Revision Phase Board Boards Power Shadow Spirit Micromouse ' +
  'Hand Python3 PyVISA PySide6 Tkinter Windows Mac Linux USB CAN SPI UART I2C STM32 Cube Orange Holybro Morse December November ' +
  'January February March April May June July August September October Monday Saturday Sunday Arduino Teensy JST ODrive T-Motor ' +
  'Finish Connector Critical Bundles Placement Routing MATLAB Excel XFLR5 FOCLINK Raspberry Pi This That It My Me I We You Our Your Its His Her Their Ubuntu Chrome Playwright').split(' '));

function checkPeople(where, body) {
  const pats = [
    /\b(?:with|by|thanks to|credit(?:ed)? to|designed by|led by)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+|\s+[A-Z]\.))\b/g,
    /(?<![\d.,]\s?)(?<![\d.,])\b([A-Z]\.\s?[A-Z][a-z]{2,})\b/g,
    /\bCredits?:\s*([^.\n]{0,80})/g,
  ];
  for (const re of pats) {
    let m;
    while ((m = re.exec(body))) {
      const who = m[1].trim();
      if (ME.test(who)) continue;
      const words = who.split(/[\s.]+/).filter(Boolean);
      if (re === pats[2]) {
        if (/[A-Z][a-z]+\s+[A-Z][a-z]+/.test(who) && !ME.test(who) && !/teammate|member|team/i.test(who)) fail(where, `credits name someone: "${who}"`);
        continue;
      }
      if (words.some(w => NOT_PEOPLE.has(w))) continue;
      if (re === pats[1] && /^[A-Z]\.\s?(?:Koo|Sc|Eng)$/.test(who)) continue;
      const ctx = body.slice(Math.max(0, m.index - 40), m.index + m[0].length + 40).replace(/\s+/g, ' ').trim();
      fail(where, `possible person's name "${who}" … ${ctx} …`);
    }
  }
}

function checkPrivacy(where, body) {
  for (const e of body.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || []) {
    if (e !== EMAIL_OK && !/noreply|example\.invalid/.test(e)) fail(where, `email address ${e}`);
  }
  if (/\/Users\/[A-Za-z]|[A-Z]:\\Users\\|\/home\/[a-z]/.test(body)) fail(where, 'absolute user path');
  if (/\+?\b\d{3}[-. ]\d{3}[-. ]\d{4}\b/.test(body)) fail(where, 'something shaped like a phone number');
}

/* EXIF (JPEG APP1 "Exif") or GPS in any image the site serves */
function checkImages() {
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const f of walk(SITE).filter(f => /\.(jpe?g|png|webp)$/i.test(f))) {
    const b = fs.readFileSync(f);
    const head = b.subarray(0, Math.min(b.length, 65536)).toString('latin1');
    if (/\.jpe?g$/i.test(f) && /\xFF\xE1..Exif\0/.test(head)) fail(path.relative(ROOT, f), 'JPEG has EXIF data');
    if (/\.png$/i.test(f) && head.includes('eXIf')) fail(path.relative(ROOT, f), 'PNG has an eXIf chunk');
    if (/\.webp$/i.test(f) && head.includes('EXIF')) fail(path.relative(ROOT, f), 'WebP has EXIF');
  }
}

function get(url) {
  return new Promise((ok, no) => http.get(url, r => {
    let s = ''; r.setEncoding('utf8'); r.on('data', c => (s += c)); r.on('end', () => ok({ status: r.statusCode, body: s }));
  }).on('error', no));
}

async function main() {
  const R = rules();
  const N = numbers();
  const slugs = JSON.parse(fs.readFileSync(path.join(SITE, 'content', 'manifest.json'), 'utf8')).projects;
  const srv = await startServer(SITE);
  const pages = ['index.html', 'resume.html', 'contact.html', ...slugs.map(s => `content/projects/${s}/index.html`)];
  const counts = { pages: 0, files: 0 };
  try {
    for (const rel of pages) {
      const { status, body } = await get(srv.url + rel);
      counts.pages++;
      if (status !== 200) { fail(rel, `HTTP ${status}`); continue; }
      if (rel === 'index.html') {
        const cards = (body.match(/<a class="proj"/g) || []).length;
        if (cards !== slugs.length) fail(rel, `no-JS project list has ${cards} cards, manifest has ${slugs.length}`);
        if (!/class="hello"[^>]*>[^<]*circuit boards[^<]*<\/p>/.test(body)) fail(rel, 'no-JS bio missing');
        if (!/class="bio"[\s\S]{0,400}href="resume.html"/.test(body)) fail(rel, 'bio does not link to the résumé');
      }
      const slug = (/^content\/projects\/([^/]+)\//.exec(rel) || [])[1];
      const link = slug && JSON.parse(fs.readFileSync(path.join(SITE, 'content', 'projects', slug, 'entry.json'), 'utf8')).link;
      if (/^https:/.test(link || '')) {
        if (!body.includes(`content="0; url=${link}"`)) fail(rel, `does not forward to ${link}`);
      } else if (slug) {
        if (!/<h1>[^<]+<\/h1>/.test(body)) fail(rel, 'no-JS page has no title');
        if ((body.match(/<section /g) || []).length < 2) fail(rel, 'no-JS page has no chapters');
      }
      const t = text(body);
      checkClaims(rel, t, R);
      checkNumbers(rel, t, N);
      checkPeople(rel, t);
      checkPrivacy(rel, body);
    }
  } finally { await srv.close(); }

  /* the PDF: its text and its metadata */
  const pdf = path.join(SITE, 'portfolio.pdf');
  if (fs.existsSync(pdf)) {
    try {
      const t = execFileSync('pdftotext', [pdf, '-'], { encoding: 'utf8' }).replace(/[ \t]+/g, ' ');
      checkClaims('portfolio.pdf', t, R); checkNumbers('portfolio.pdf', t, N); checkPeople('portfolio.pdf', t); checkPrivacy('portfolio.pdf', t);
      const info = execFileSync('pdfinfo', [pdf], { encoding: 'utf8' });
      if (/^Author:\s*\S/m.test(info)) fail('portfolio.pdf', 'has an Author field');
      counts.files++;
    } catch (e) { fail('portfolio.pdf', 'pdftotext/pdfinfo not available: ' + e.message.split('\n')[0]); }
  }

  /* sibling repos' READMEs, when asked */
  const i = process.argv.indexOf('--repos');
  if (i > 0) {
    const dir = path.resolve(process.argv[i + 1]);
    for (const repo of fs.readdirSync(dir)) {
      for (const f of ['README.md', 'BENCH.md', 'docs/ai-workflow/README.md']) {
        const p = path.join(dir, repo, f);
        if (!fs.existsSync(p) || repo === path.basename(ROOT)) continue;
        const t = fs.readFileSync(p, 'utf8');
        counts.files++;
        checkClaims(`${repo}/${f}`, t, R); checkNumbers(`${repo}/${f}`, t, N); checkPeople(`${repo}/${f}`, t); checkPrivacy(`${repo}/${f}`, t);
      }
    }
  }
  checkImages();

  if (failures.length) {
    console.log(`check-claims: ${failures.length} problem(s) in ${counts.pages} pages and ${counts.files} other files\n`);
    for (const f of failures) console.log('  ✗ ' + f);
    process.exit(1);
  }
  console.log(`check-claims: OK (${counts.pages} pages fetched without JavaScript, ${counts.files} other files, ${R.length} claim rules)`);
}

main().catch(e => { console.error(e); process.exit(2); });
