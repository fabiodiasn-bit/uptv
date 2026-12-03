// Gera a logomarca e o conjunto de ícones (SVG + PNGs + favicon.ico + prévia).
// Uso: node tools/make-icons.js   (precisa do pacote "playwright" instalado)
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..'), out = path.join(root, 'icons');
fs.mkdirSync(out, { recursive: true });

const P1 = '#9266f5', P2 = '#5a2fc2', P3 = '#3a1d85', CREAM = '#fff4df', EDGE = '#e7cfa5', STITCH = '#d9bd8e', BLUSH = '#f7a9c6', BROWN = '#8a5a3c', GOLD = '#ffd27a';
const f1 = n => (+n).toFixed(1);

// medalhão de renda: círculo com bordas recortadas (scallops)
function badge(cx, cy, R, n) {
  let b = '';
  for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n; b += `<circle cx="${f1(cx + R * Math.cos(a))}" cy="${f1(cy + R * Math.sin(a))}" r="${f1(R * 0.155)}"/>`; }
  return `<g fill="${CREAM}" stroke="${EDGE}" stroke-width="3"><circle cx="${cx}" cy="${cy}" r="${R}"/>${b}</g>
    <circle cx="${cx}" cy="${cy}" r="${f1(R * 0.84)}" fill="none" stroke="${STITCH}" stroke-width="3" stroke-dasharray="10 9" stroke-linecap="round"/>`;
}
const spark = (x, y, r, c) => `<path d="M${x} ${y - r} Q${x + r * .16} ${y - r * .16} ${x + r} ${y} Q${x + r * .16} ${y + r * .16} ${x} ${y + r} Q${x - r * .16} ${y + r * .16} ${x - r} ${y} Q${x - r * .16} ${y - r * .16} ${x} ${y - r}Z" fill="${c}"/>`;
// livro aberto, forma gordinha e simpática
function book(fill, lines, linec) {
  const L = 'M256 338 C228 314 176 306 138 318 L138 206 C176 194 228 202 256 228 Z', R = 'M256 338 C284 314 336 306 374 318 L374 206 C336 194 284 202 256 228 Z';
  return `<g fill="${fill}" stroke="${fill}" stroke-width="16" stroke-linejoin="round"><path d="${L}"/><path d="${R}"/></g>
    <path d="M256 232 V334" stroke="${linec}" stroke-width="7" stroke-linecap="round" opacity=".9"/>
    ${lines ? `<g stroke="${linec}" stroke-width="9" stroke-linecap="round" fill="none" opacity=".85"><path d="M166 238 C190 234 214 240 230 250"/><path d="M166 264 C190 260 214 266 230 276"/><path d="M166 290 C190 286 214 292 230 302"/><path d="M282 250 C298 240 322 234 346 238"/><path d="M282 276 C298 266 322 260 346 264"/></g>` : ''}`;
}
const ribbon = `<path d="M286 330 V398 L304 382 L322 398 V322 Z" fill="${BLUSH}" stroke="${BLUSH}" stroke-width="8" stroke-linejoin="round"/>`;
const defs = `<defs>
  <linearGradient id="bg" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="${P1}"/><stop offset="1" stop-color="${P3}"/></linearGradient>
  <linearGradient id="bk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P1}"/><stop offset="1" stop-color="${P3}"/></linearGradient>
  <pattern id="dots" width="64" height="64" patternUnits="userSpaceOnUse"><circle cx="16" cy="16" r="6" fill="#fff" opacity=".14"/><circle cx="48" cy="48" r="6" fill="#fff" opacity=".14"/></pattern>
  <filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#1c0c4a" flood-opacity=".45"/></filter></defs>`;
// o desenho central (medalhão + livro + faíscas), na escala s
function mark(s = 1) {
  return `<g transform="translate(256 256) scale(${s}) translate(-256 -256)">
    <g filter="url(#sh)">${badge(256, 256, 206, 18)}</g>
    ${spark(366, 156, 36, P1)}${spark(148, 168, 19, BLUSH)}<circle cx="392" cy="222" r="8" fill="${BROWN}"/><circle cx="130" cy="236" r="6" fill="${GOLD}"/>
    <g transform="translate(256 272) scale(1.2) translate(-256 -272)">${book('url(#bk)', true, CREAM)}${ribbon}</g></g>`;
}
const wrap = (inner, clip) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${defs}${clip ? '<clipPath id="rc"><rect width="512" height="512" rx="116"/></clipPath><g clip-path="url(#rc)">' : ''}${inner}${clip ? '</g>' : ''}</svg>`;
const bgFull = `<rect width="512" height="512" fill="url(#bg)"/><rect width="512" height="512" fill="url(#dots)"/>`;
const full = wrap(bgFull + mark(0.98), false);           // iOS e adaptável (fundo cheio)
const maskable = wrap(bgFull + mark(0.84), false);        // com folga para recortes circulares
const rounded = wrap(bgFull + mark(0.98), true);          // "any" com cantos arredondados
const markOnly = wrap(mark(1), false);                    // logomarca sem fundo
// favicon: bem simples para ficar nítido em 16-32px
const fav = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${defs.replace(/<filter.*?<\/filter>/s, '')}<rect width="512" height="512" rx="116" fill="url(#bg)"/>
  <g transform="translate(256 262) scale(1.3) translate(-256 -262)">${book(CREAM, false, P2)}${ribbon.replace('V398 L304 382 L322 398 V322', 'V392 L304 378 L322 392 V322')}</g>${spark(392, 120, 30, GOLD)}</svg>`;

(async () => {
  fs.writeFileSync(path.join(out, 'icon.svg'), full);
  fs.writeFileSync(path.join(out, 'logo-mark.svg'), markOnly);
  fs.writeFileSync(path.join(out, 'favicon.svg'), fav);
  const b = await chromium.launch(); const page = await b.newPage();
  const shot = async (svg, size, file, transparent) => {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('width="512" height="512"', `width="${size}" height="${size}"`)}</body></html>`);
    const buf = await page.screenshot({ omitBackground: transparent, clip: { x: 0, y: 0, width: size, height: size } });
    if (file) fs.writeFileSync(path.join(out, file), buf); return buf;
  };
  for (const s of [72, 96, 128, 144, 152, 192, 256, 384, 512]) await shot(rounded, s, `icon-${s}.png`, true);
  for (const s of [192, 512]) await shot(maskable, s, `maskable-${s}.png`, false);
  for (const s of [120, 152, 167, 180]) await shot(full, s, `apple-touch-icon-${s}.png`, false);
  fs.copyFileSync(path.join(out, 'apple-touch-icon-180.png'), path.join(out, 'apple-touch-icon.png'));
  const favs = []; for (const s of [16, 32, 48]) favs.push([s, await shot(fav, s, `favicon-${s}.png`, true)]);
  const head = Buffer.alloc(6); head.writeUInt16LE(1, 2); head.writeUInt16LE(favs.length, 4);
  let off = 6 + 16 * favs.length; const dir = [], data = [];
  for (const [s, buf] of favs) { const e = Buffer.alloc(16); e[0] = s; e[1] = s; e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(buf.length, 8); e.writeUInt32LE(off, 12); off += buf.length; dir.push(e); data.push(buf); }
  fs.writeFileSync(path.join(out, 'favicon.ico'), Buffer.concat([head, ...dir, ...data]));

  // logomarca horizontal (símbolo + nome) com a fonte da marca
  const fred = fs.readFileSync(path.join(root, 'fonts', 'fredoka-latin-600-normal.woff2')).toString('base64');
  const css = `@font-face{font-family:Fredoka;font-weight:600;src:url(data:font/woff2;base64,${fred}) format('woff2')}`;
  const lock = (color, bg) => `<html><head><style>${css}body{margin:0;background:${bg};display:flex;align-items:center;gap:36px;padding:48px 64px;width:max-content}.t{font:600 150px/1 Fredoka;color:${color};letter-spacing:-1px}.s{font:600 54px/1 Fredoka;color:${color};opacity:.75;margin-top:14px;letter-spacing:2px}svg{display:block}</style></head><body><div style="width:300px;height:300px">${rounded.replace('width="512" height="512"', 'width="300" height="300"')}</div><div><div class="t">Livros da<br>Giovanna</div></div></body></html>`;
  await page.setViewportSize({ width: 1400, height: 460 });
  await page.setContent(lock('#3a1d85', 'transparent')); await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(out, 'logo-horizontal.png'), omitBackground: true, clip: { x: 0, y: 0, width: (await page.evaluate(() => document.body.getBoundingClientRect().width)), height: 396 } });

  // prévia
  const im = (f, w, extra = '') => `<figure><img src="data:image/png;base64,${fs.readFileSync(path.join(out, f)).toString('base64')}" style="width:${w}px;${extra}"><figcaption>${{ 'icon-512.png': 'App', 'maskable-512.png': 'Android adaptável', 'apple-touch-icon.png': 'iPhone', 'icon-96.png': '96 px', 'favicon-32.png': 'Aba do navegador', 'favicon-16.png': '16 px' }[f]}</figcaption></figure>`;
  const logo = `data:image/png;base64,${fs.readFileSync(path.join(out, 'logo-horizontal.png')).toString('base64')}`;
  await page.setViewportSize({ width: 960, height: 640 });
  await page.setContent(`<html><head><style>${css}body{margin:0;background:#f1e6d1;font:13px Inter,system-ui,sans-serif;color:#3d2618}.r{display:flex;gap:30px;align-items:flex-end;justify-content:center;padding:34px 24px 10px}figure{margin:0;text-align:center}figcaption{margin-top:10px}img{box-shadow:0 8px 18px rgba(61,38,24,.3)}.lg{display:flex;justify-content:center;padding:26px}.lg img{box-shadow:none;height:150px}</style></head><body>
    <div class="lg"><img src="${logo}"></div><div class="r">${im('icon-512.png', 190, 'border-radius:44px')}${im('maskable-512.png', 150, 'border-radius:50%')}${im('apple-touch-icon.png', 110, 'border-radius:25px')}${im('icon-96.png', 72, 'border-radius:16px')}${im('favicon-32.png', 40, 'box-shadow:none')}${im('favicon-16.png', 20, 'box-shadow:none')}</div>
    <div class="r" style="padding-top:26px"><div style="display:flex;gap:18px;background:#e9e2f4;padding:22px 26px;border-radius:26px">${['icon-192.png', 'icon-192.png', 'icon-192.png', 'icon-192.png'].map((f, i) => `<div style="text-align:center"><img src="data:image/png;base64,${fs.readFileSync(path.join(out, f)).toString('base64')}" style="width:64px;border-radius:15px;box-shadow:0 4px 8px rgba(0,0,0,.25)"><div style="margin-top:6px;font-size:11px">${i === 0 ? 'Livros' : ''}</div></div>`).slice(0, 1).join('')}<div style="width:64px;height:64px;border-radius:15px;background:#ffffff;opacity:.55"></div><div style="width:64px;height:64px;border-radius:15px;background:#fff;opacity:.55"></div><div style="width:64px;height:64px;border-radius:15px;background:#fff;opacity:.55"></div></div></div></body></html>`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(out, 'preview.png') });
  await b.close(); console.log('logomarca e ícones gerados em', out);
})();
