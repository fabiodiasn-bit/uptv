// Gera o cartão de instalação (imagem com QR code) para compartilhar.
// Uso: node tools/make-install-card.js https://seu-endereco/ [saida.png]
// Precisa dos pacotes "playwright" e "qrcode".
const fs = require('fs'), path = require('path');
const QRCode = require('qrcode');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const url = process.argv[2], out = process.argv[3] || path.join(root, 'dist', 'Cartao-de-instalacao.png');
if (!url) { console.error('Informe o endereço do app.'); process.exit(1); }
const b64 = f => fs.readFileSync(path.join(root, f)).toString('base64');
const font = (fam, w, f) => `@font-face{font-family:${fam};font-weight:${w};src:url(data:font/woff2;base64,${b64('fonts/' + f)}) format('woff2')}`;
const shown = url.replace(/^https?:\/\//, '').replace(/\/$/, '');

(async () => {
  const qr = await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#2b1a4a', light: '#ffffff' } });
  const logo = 'data:image/svg+xml;base64,' + b64('icons/logo-mark.svg');
  const html = `<html><head><style>
  ${font('Fredoka', 600, 'fredoka-latin-600-normal.woff2')}${font('Inter', 400, 'inter-latin-400-normal.woff2')}${font('Inter', 600, 'inter-latin-600-normal.woff2')}${font('Inter', 700, 'inter-latin-700-normal.woff2')}
  *{box-sizing:border-box}body{margin:0;width:1080px;background:#f1e6d1;font:400 30px/1.4 Inter,sans-serif;color:#3d2618}
  .top{background-color:#241a22;background-image:radial-gradient(circle,#f1c7d1 5px,transparent 5.6px),radial-gradient(circle,#f1c7d1 5px,transparent 5.6px);background-size:56px 56px;background-position:0 0,28px 28px;padding:70px 60px 90px;text-align:center;position:relative}
  .top:after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:22px;background:radial-gradient(circle at 20px 22px,#f1e6d1 18px,transparent 18.8px) 0 0/40px 22px repeat-x}
  .brand{display:inline-flex;align-items:center;gap:28px;background:rgba(36,26,34,.9);padding:22px 44px 22px 26px;border-radius:30px}
  .brand img{width:150px;height:150px}.brand b{font:600 76px/1 Fredoka;color:#fff;text-align:left;letter-spacing:.5px}
  h1{font:600 84px/1.05 Fredoka;color:#3a1d85;text-align:center;margin:50px 0 8px}
  .sub{text-align:center;font-size:32px;color:#86695a;margin:0 0 40px}
  .qrwrap{display:flex;justify-content:center}
  .qrcard{position:relative;background:#fff;padding:36px;border-radius:30px;box-shadow:0 14px 30px rgba(61,38,24,.25);width:520px}
  .qrcard svg{display:block;width:100%;height:auto}
  .qrcard:before{content:"";position:absolute;inset:-14px;border-radius:40px;border:6px dashed #b58d63;pointer-events:none}
  .url{text-align:center;font-weight:600;font-size:27px;color:#4b2a9e;margin:34px 40px 0;word-break:break-all}
  .steps{display:flex;gap:32px;padding:50px 60px 0}
  .st{flex:1;background:#fbf5e8;border-radius:24px;padding:32px 30px;box-shadow:0 8px 18px rgba(61,38,24,.15)}
  .st h2{margin:0 0 16px;font:600 40px/1 Fredoka;color:#3a1d85}
  .st ol{margin:0;padding-left:34px;font-size:29px;line-height:1.45}.st li{margin:8px 0}
  .st b{color:#3a1d85}
  .foot{text-align:center;font-size:27px;color:#86695a;padding:46px 60px 56px}
  </style></head><body>
  <div class="top"><div class="brand"><img src="${logo}"><b>Livros da<br>Giovanna</b></div></div>
  <h1>Instale no seu celular</h1><p class="sub">Aponte a câmera para o código</p>
  <div class="qrwrap"><div class="qrcard">${qr}</div></div>
  <p class="url">${shown}</p>
  <div class="steps">
   <div class="st"><h2>iPhone</h2><ol><li>Abra o link no <b>Safari</b></li><li>Toque em <b>Compartilhar</b></li><li>Escolha <b>Adicionar à Tela de Início</b></li></ol></div>
   <div class="st"><h2>Android</h2><ol><li>Abra o link no <b>Chrome</b></li><li>Toque no menu <b>⋮</b></li><li>Escolha <b>Instalar app</b></li></ol></div>
  </div>
  <p class="foot">Seus livros e anotações ficam só no seu celular.<br>Depois de instalado, funciona até sem internet ✿</p>
  </body></html>`;
  const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1080, height: 1400 } });
  await page.setContent(html); await page.waitForTimeout(400);
  const h = await page.evaluate(() => document.body.scrollHeight);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await page.screenshot({ path: out, clip: { x: 0, y: 0, width: 1080, height: h } });
  await b.close(); console.log('cartão gerado:', out, '(' + h + 'px de altura)');
})();
