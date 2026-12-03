// Gera o conjunto de ícones do app (SVG + PNGs + favicon.ico + prévia).
// Uso: node tools/make-icons.js   (precisa do pacote "playwright" instalado)
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const out = path.join(__dirname, '..', 'icons');
fs.mkdirSync(out, { recursive: true });

const NIGHT = '#241a22', BLUSH = '#f1c7d1', LACE = '#f7edda', LACE2 = '#efe0c6', EDGE = '#cdb48a';
const circle = (cx, cy, r, extra = '') => `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" ${extra}/>`;
function doily(cx, cy, R, n, holes) {
  let bumps = '', h = '';
  for (let i = 0; i < n; i++) {
    const a = 2 * Math.PI * i / n, b = a + Math.PI / n;
    bumps += circle(cx + R * Math.cos(a), cy + R * Math.sin(a), R * 0.08);
    if (holes) {
      h += circle(cx + R * 0.84 * Math.cos(a), cy + R * 0.84 * Math.sin(a), R * 0.034, 'fill="#000"');
      h += circle(cx + R * 0.93 * Math.cos(b), cy + R * 0.93 * Math.sin(b), R * 0.019, 'fill="#000"');
    }
  }
  return { bumps, holes: h };
}
const book = (cx, cy, s) => `<g transform="translate(${cx} ${cy}) scale(${s}) translate(-256 -262)">
  <path d="M256 322 C232 304 196 298 164 304 L164 208 C196 202 232 208 256 226 Z" fill="${LACE}"/>
  <path d="M256 322 C280 304 316 298 348 304 L348 208 C316 202 280 208 256 226 Z" fill="${LACE2}"/>
  <path d="M256 226 V322" stroke="${EDGE}" stroke-width="3" fill="none"/>
  <g stroke="${EDGE}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"><path d="M182 238 q28 -2 56 12"/><path d="M182 258 q28 -2 56 12"/><path d="M182 278 q28 -2 56 12"/><path d="M274 250 q28 -14 56 -12"/><path d="M274 270 q28 -14 56 -12"/></g>
  <path d="M286 322 V356 L297 346 L308 356 V316 Z" fill="${BLUSH}"/></g>`;
const spark = (x, y, r, c) => `<path d="M${x} ${y - r} L${x + r * .28} ${y - r * .28} L${x + r} ${y} L${x + r * .28} ${y + r * .28} L${x} ${y + r} L${x - r * .28} ${y + r * .28} L${x - r} ${y} L${x - r * .28} ${y - r * .28}Z" fill="${c}"/>`;

function artwork({ dots, bg, size = 512, scale = 1 }) {
  const c = 256, R = 176 * scale, d = doily(c, c, R, 22, true);
  return `<defs>
    <pattern id="dots" width="64" height="64" patternUnits="userSpaceOnUse"><circle cx="16" cy="16" r="7" fill="${BLUSH}"/><circle cx="48" cy="48" r="7" fill="${BLUSH}"/></pattern>
    <linearGradient id="pg" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#8b5cf0"/><stop offset="1" stop-color="#4b2a9e"/></linearGradient>
    <mask id="lace"><rect width="512" height="512" fill="#fff"/>${d.holes}</mask>
    <filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#000" flood-opacity=".45"/></filter></defs>
  ${bg ? `<rect width="512" height="512" fill="${NIGHT}"/><rect width="512" height="512" fill="url(#dots)"/>` : ''}
  <g filter="url(#sh)"><g mask="url(#lace)" fill="${LACE}" stroke="${EDGE}" stroke-width="2">${circle(c, c, R)}${d.bumps}</g></g>
  <g>${circle(c, c, 122 * scale, 'fill="url(#pg)"')}${circle(c, c, 112 * scale, 'fill="none" stroke="#e9ddff" stroke-width="2.5" stroke-dasharray="9 7" opacity=".7"')}
  ${book(c, c + 10 * scale, 0.78 * scale)}${spark(332 * (1 + (scale - 1) * .3), 170, 24 * scale, BLUSH)}${spark(196, 182, 12 * scale, '#e9ddff')}</g>`;
}
const wrap = (inner, rounded) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${rounded ? '<defs><clipPath id="rc"><rect width="512" height="512" rx="112"/></clipPath></defs><g clip-path="url(#rc)">' : ''}${inner}${rounded ? '</g>' : ''}</svg>`;
const full = wrap(artwork({ dots: true, bg: true }), false);          // fundo cheio (iOS / maskable)
const rounded = wrap(artwork({ dots: true, bg: true }), true);        // "any" com cantos arredondados
const fav = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${artwork({ dots: false, bg: false, scale: 1.3 }).replace(/<filter.*?<\/filter>/s, '<filter id="sh"><feDropShadow dx="0" dy="0" stdDeviation="0" flood-opacity="0"/></filter>')}</svg>`;

(async () => {
  fs.writeFileSync(path.join(out, 'icon.svg'), full);
  fs.writeFileSync(path.join(out, 'favicon.svg'), fav);
  const b = await chromium.launch(); const page = await b.newPage();
  const shot = async (svg, size, file, transparent) => {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('width="512" height="512"', `width="${size}" height="${size}"`)}</body></html>`);
    const buf = await page.screenshot({ omitBackground: transparent, clip: { x: 0, y: 0, width: size, height: size } });
    fs.writeFileSync(path.join(out, file), buf); return buf;
  };
  for (const s of [72, 96, 128, 144, 152, 192, 256, 384, 512]) await shot(rounded, s, `icon-${s}.png`, true);
  for (const s of [192, 512]) await shot(full, s, `maskable-${s}.png`, false);
  for (const s of [120, 152, 167, 180]) await shot(full, s, `apple-touch-icon-${s}.png`, false);
  fs.copyFileSync(path.join(out, 'apple-touch-icon-180.png'), path.join(out, 'apple-touch-icon.png'));
  const favs = []; for (const s of [16, 32, 48]) favs.push([s, await shot(fav, s, `favicon-${s}.png`, true)]);
  // favicon.ico (PNG dentro do container ICO)
  const head = Buffer.alloc(6); head.writeUInt16LE(1, 2); head.writeUInt16LE(favs.length, 4);
  let off = 6 + 16 * favs.length; const dir = [], data = [];
  for (const [s, buf] of favs) { const e = Buffer.alloc(16); e[0] = s; e[1] = s; e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(buf.length, 8); e.writeUInt32LE(off, 12); off += buf.length; dir.push(e); data.push(buf); }
  fs.writeFileSync(path.join(out, 'favicon.ico'), Buffer.concat([head, ...dir, ...data]));
  // prévia
  const sizes = [['icon-512.png', 'App (512)'], ['maskable-512.png', 'Android adaptável'], ['apple-touch-icon.png', 'iPhone (180)'], ['icon-192.png', '192'], ['icon-96.png', '96'], ['favicon-32.png', 'Aba (32)']];
  const imgs = sizes.map(([f, l]) => `<figure><img src="data:image/png;base64,${fs.readFileSync(path.join(out, f)).toString('base64')}" style="width:${f.includes('512') ? 180 : f.includes('touch') ? 120 : f.includes('192') ? 96 : 64}px;${f.includes('maskable') ? 'border-radius:50%' : f.includes('touch') ? 'border-radius:27px' : ''}"><figcaption>${l}</figcaption></figure>`).join('');
  await page.setViewportSize({ width: 900, height: 340 });
  await page.setContent(`<html><body style="margin:0;background:#f1e6d1;font:14px Inter,system-ui,sans-serif;color:#3d2618"><div style="display:flex;gap:28px;align-items:flex-end;justify-content:center;padding:40px 24px">${imgs}</div><style>figure{margin:0;text-align:center}figcaption{margin-top:10px;font-size:12px}img{box-shadow:0 8px 18px rgba(61,38,24,.3)}</style></body></html>`);
  await page.screenshot({ path: path.join(out, 'preview.png') });
  await b.close(); console.log('ícones gerados em', out);
})();
