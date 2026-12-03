// Teste de fumaça (opcional). Precisa do pacote "playwright". Uso: node tests/smoke.js
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.join(__dirname, '..', 'Livros-da-Giovanna.html');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALHA') + ' ' + m); if (!c) fails++; };

(async () => {
  const b = await chromium.launch(), errs = [];
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  // internet simulada: Google Livros + imagem de capa
  await p.route('**/www.googleapis.com/books/**', r => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ items: [{ volumeInfo: { imageLinks: { thumbnail: 'http://books.google.com/books/content?id=X&zoom=1&edge=curl' } } }] }) }));
  await p.route('**/books.google.com/**', r => r.fulfill({ contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450"><rect width="300" height="450" fill="#c97b5a"/></svg>' }));
  await p.route('**/openlibrary.org/**', r => r.abort());
  const S = () => p.evaluate(() => JSON.parse(localStorage.getItem('leituras:v1')));

  await p.goto(URL); await p.waitForTimeout(500);
  ok(await p.locator('#tio h1').textContent() === 'Parabéns, Giovanna!', 'mensagem de boas-vindas na primeira vez');
  await p.click('.tio-card h1'); await p.click('.tio-go'); await p.waitForTimeout(600);
  ok(await p.locator('#dlg[open] #wf').count() === 1, 'depois da mensagem vem o cadastro de nome e foto');
  await p.keyboard.press('Escape'); await p.waitForTimeout(3000);
  ok(await p.locator('.yearbar').count() === 1, 'abre direto na estante');
  ok(await p.locator('.tabin a, .tabin .plus').count() === 3, 'menu com 3 botões');
  ok((await S()).books.filter(x => x.cover && x.cover.startsWith('data:image/jpeg')).length === 11, 'capas da internet baixadas e guardadas');

  // carrossel: setas e arrastar com o mouse
  const tr = p.locator('.track').nth(1), before = await tr.evaluate(e => e.scrollLeft);
  await p.setViewportSize({ width: 360, height: 800 }); await p.waitForTimeout(300);
  await tr.evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(200);
  const box = await tr.boundingBox();
  await p.mouse.move(box.x + 250, box.y + 60); await p.mouse.down(); await p.mouse.move(box.x + 80, box.y + 60, { steps: 6 }); await p.mouse.up();
  ok(await tr.evaluate(e => e.scrollLeft) > before, 'arrastar o carrossel com o mouse');
  ok(await p.locator('dialog[open]').count() === 0, 'arrastar não abre a capa por engano');

  // novo livro, publicação, salvar, jornal
  await p.click('#newbtn'); await p.click('#cbook'); await p.fill('#bt', 'Livro de Teste'); await p.click('#bf button[type=submit]'); await p.waitForTimeout(300);
  ok((await p.locator('h1').textContent()) === 'Livro de Teste', 'criar livro');
  await p.click('#newbtn'); await p.click('#cpost'); await p.fill('#ct', 'Nota do teste'); await p.click('#cf button[type=submit]'); await p.waitForTimeout(300);
  ok((await S()).posts.some(x => x.text === 'Nota do teste'), 'publicar nota');
  await p.goto(URL + '#/estante'); await p.waitForTimeout(300);
  await p.click('.mh-wrap'); await p.fill('#nt', 'JORNAL TESTE'); await p.click('#nf button[type=submit]'); await p.waitForTimeout(300);
  ok((await p.locator('.mh-top span').first().textContent()) === 'JORNAL TESTE', 'jornal editável');

  // opiniões e erros
  await p.goto(URL + '#/perfil'); await p.click('#fbadd'); await p.fill('#fbt', 'Teste de opinião'); await p.click('#ff2 button[type=submit]'); await p.waitForTimeout(300);
  ok((await S()).feedback.some(x => x.text === 'Teste de opinião'), 'anotar opinião');
  ok((await p.evaluate(() => feedbackText())).includes('Teste de opinião'), 'texto de envio inclui a opinião');

  // PIN
  await p.goto(URL + '#/perfil'); await p.click('#editp'); await p.fill('#pp', '2468'); await p.click('#pf button[type=submit]'); await p.waitForTimeout(400);
  await p.reload(); await p.waitForTimeout(400);
  ok(await p.locator('#lock').count() === 1, 'PIN pede senha ao abrir');
  await p.fill('#lpin', '0000'); await p.click('#lf button'); await p.waitForTimeout(300);
  ok((await p.locator('#lerr').textContent()) === 'PIN incorreto', 'PIN errado é recusado');
  await p.fill('#lpin', '2468'); await p.click('#lf button'); await p.waitForTimeout(400);
  ok(await p.locator('#lock').count() === 0, 'PIN certo desbloqueia');
  ok(await p.locator('#tio').count() === 0, 'mensagem não repete na segunda vez');

  // backup e remoção de exemplos
  await p.goto(URL + '#/perfil'); await p.click('#exp'); const json = await p.inputValue('#bk'); await p.click('#cx');
  ok(JSON.parse(json).books.length === 12, 'backup tem os 12 livros');
  await p.click('#rmsamples'); await p.click('#ask button[value=ok]'); await p.waitForTimeout(300);
  ok((await S()).books.length === 1, 'remover exemplos mantém o que foi criado');
  await p.click('#imp'); await p.fill('#bkt', json); await p.click('#bkgo'); await p.click('#ask button[value=ok]'); await p.waitForTimeout(400);
  ok((await S()).books.length === 12, 'importar backup restaura tudo');

  ok(errs.length === 0, 'sem erros de JavaScript' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); console.log(fails ? `\n${fails} falha(s)` : '\ntudo certo'); process.exit(fails ? 1 : 0);
})();
