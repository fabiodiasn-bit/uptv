// Teste de fumaça (opcional). Precisa do pacote "playwright". Uso: node tests/smoke.js
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.join(__dirname, '..', 'Livros-da-Giovanna.html');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALHA') + ' ' + m); if (!c) fails++; };

(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, permissions: ['microphone'] });
  // ditado simulado (o serviço de voz real precisa de internet)
  await ctx.addInitScript(() => { const M = class { start() { setTimeout(() => this.onresult({ results: [Object.assign([{ transcript: 'texto ditado' }], { isFinal: true })] }), 100); } stop() { this.onend && this.onend(); } }; window.SpeechRecognition = M; window.webkitSpeechRecognition = M; });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  // internet simulada: Google Livros + imagem de capa
  await p.route('**/www.googleapis.com/books/**', r => {
    const q = decodeURIComponent(new globalThis.URL(r.request().url()).searchParams.get('q') || '');
    const m = q.match(/intitle:(.*?)(?: inauthor:(.*))?$/), title = m ? m[1] : '', author = m && m[2] ? m[2] : '';
    r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ items: [{ volumeInfo: { title, authors: author ? [author] : [], language: 'pt', description: `<p>Sinopse de teste para ${title}, com texto suficiente para valer.</p>`, imageLinks: { thumbnail: 'http://books.google.com/books/content?id=X&zoom=1&edge=curl' } } }] }) });
  });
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
  ok((await S()).books.find(x => x.title === 'Dom Casmurro').synopsis.startsWith('Já mais velho'), 'não troca a sinopse que já existe');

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
  await p.waitForTimeout(2500);
  ok((await S()).books.find(x => x.title === 'Livro de Teste').synopsis === 'Sinopse de teste para Livro de Teste, com texto suficiente para valer.', 'livro novo: busca a sinopse na internet sozinha');
  // editar um livro nunca cria cópia
  const antes = (await S()).books.length;
  await p.click('#edit'); await p.click('details.acc >> nth=0'); await p.fill('#bp', '123'); await p.fill('#bpub', 'Editora Teste'); await p.fill('#byr', '2020'); await p.click('#bf button[type=submit]'); await p.waitForTimeout(800);
  const dep = await S();
  ok(dep.books.length === antes && dep.books.find(x => x.title === 'Livro de Teste').publisher === 'Editora Teste', 'editar o livro (editora e ano) não cria duplicata');
  await p.click('#newbtn'); await p.click('#cpost'); await p.fill('#ct', 'Nota do teste'); await p.click('#cf button[type=submit]'); await p.waitForTimeout(300);
  ok((await S()).posts.some(x => x.text === 'Nota do teste'), 'publicar nota');
  await p.goto(URL + '#/estante'); await p.waitForTimeout(300);
  await p.click('.mh-wrap'); await p.fill('#nt', 'JORNAL TESTE'); await p.click('#nf button[type=submit]'); await p.waitForTimeout(300);
  ok((await p.locator('.mh-top span').first().textContent()) === 'JORNAL TESTE', 'jornal editável');

  // erros e melhorias: ditar, gravar áudio, salvar e apagar
  await p.goto(URL + '#/perfil'); await p.click('#fbadd'); await p.click('[data-k=erro]');
  await p.click('#dlg [data-v=talk]'); await p.waitForTimeout(400); await p.click('#dlg [data-v=talk]'); await p.waitForTimeout(300);
  ok((await p.inputValue('#fbt')) === 'Texto ditado.', 'ditado transforma voz em texto organizado');
  await p.click('#fbrec'); await p.waitForTimeout(1200); await p.click('#fbrec'); await p.waitForTimeout(500);
  ok(await p.locator('#fbaud audio').count() === 1, 'grava áudio e mostra prévia');
  await p.click('#ff2 button[type=submit]'); await p.waitForTimeout(700);
  ok((await S()).feedback.some(x => x.text === 'Texto ditado.' && x.audio), 'salva a anotação com áudio');
  ok(await p.locator('audio[data-aud]').count() === 1, 'áudio aparece na lista');
  await p.locator('[data-delfb]').first().click(); await p.click('#ask button[value=ok]'); await p.waitForTimeout(500);
  ok((await S()).feedback.length === 0, 'apagar anotação');

  // voz nos livros: faixa na estante, falar sobre o livro e salvar no histórico
  await p.goto(URL + '#/estante'); await p.waitForTimeout(400);
  ok(await p.locator('#voicehome').isVisible(), 'botão Falar à vista na estante');
  await p.click('#voicehome'); await p.locator('.pickbook').first().click(); await p.waitForTimeout(900);
  ok(await p.locator('.micbtn').isVisible(), 'abre o diálogo com microfone grande');
  await p.click('.micbtn'); await p.waitForTimeout(300); // (já estava ouvindo: para)
  if ((await p.inputValue('#vt')) === '') { await p.click('.micbtn'); await p.waitForTimeout(400); await p.click('.micbtn'); await p.waitForTimeout(300); }
  ok((await p.inputValue('#vt')) === 'Texto ditado.', 'falar sobre o livro: texto organizado');
  await p.fill('#vp', '77'); await p.click('#vf button[type=submit]'); await p.waitForTimeout(400);
  ok((await p.locator('.log .n').first().textContent()).includes('Texto ditado.'), 'falado vai para o histórico do livro');
  const org = x => p.evaluate(v => organizeText(v), x);
  ok((await org('ééé eu eu eu gostei muito do livro vírgula né ponto final')) === 'Eu gostei muito do livro.', 'organizador: hesitações, repetições e pontuação falada');
  ok((await org('eu acho que eu acho que a história é boa')) === 'Eu acho que a história é boa.', 'organizador: frases repetidas');
  ok((await org('gostei novo parágrafo o final foi triste')) === 'Gostei.\n\nO final foi triste.', 'organizador: novo parágrafo');

  // backup: lembrete, salvar (baixa o arquivo) e restaurar
  await p.goto(URL + '#/estante'); await p.waitForTimeout(400);
  ok(await p.locator('.bkremind').count() === 1, 'lembrete de backup aparece quando há dados dela');
  const dl = p.waitForEvent('download', { timeout: 4000 }); await p.click('#bkremsave'); const dlf = await dl; await p.waitForTimeout(400);
  const bk2 = JSON.parse(require('fs').readFileSync(await dlf.path(), 'utf8'));
  ok(bk2.app === 'livros-da-giovanna' && bk2.data.books.some(x => x.title === 'Livro de Teste'), 'salvar backup baixa o arquivo com os livros dela');
  ok(await p.locator('.bkremind').count() === 0, 'lembrete some depois de salvar');

  // microfone mudo: depois de alguns segundos desiste e abre o teclado
  await p.addInitScript(() => { const M = class { start() {} stop() { this.onend && this.onend(); } abort() { this.onend && this.onend(); } }; window.SpeechRecognition = M; window.webkitSpeechRecognition = M; });
  await p.reload(); await p.waitForTimeout(500); await p.goto(URL + '#/estante'); await p.waitForTimeout(400);
  await p.click('#voicehome'); await p.locator('.pickbook').first().click(); await p.waitForTimeout(450);
  ok(await p.locator('.micbtn.on').count() === 0, 'não finge que está gravando enquanto o aparelho não responde');
  await p.waitForTimeout(7600);
  ok(await p.evaluate(() => document.activeElement && document.activeElement.id) === 'vt', 'microfone mudo: abre o teclado sozinho');
  await p.keyboard.press('Escape');

  // se o aparelho não ouvir a voz, o teclado abre sozinho
  await p.addInitScript(() => { Object.defineProperty(window, 'SpeechRecognition', { value: undefined, configurable: true }); Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined, configurable: true }); });
  await p.reload(); await p.waitForTimeout(500); await p.goto(URL + '#/estante'); await p.waitForTimeout(400);
  await p.click('#voicehome'); await p.locator('.pickbook').first().click(); await p.waitForTimeout(500);
  ok(await p.evaluate(() => document.activeElement && document.activeElement.id) === 'vt', 'sem reconhecimento de voz: abre o teclado sozinho');
  await p.keyboard.press('Escape');

  // selinho de "já lido" só nos livros lidos
  await p.goto(URL + '#/estante'); await p.waitForTimeout(500);
  const lidos = await p.locator('section:has(h2:has-text("Lidos em")) .slide').count();
  ok(lidos > 0 && await p.locator('section:has(h2:has-text("Lidos em")) .seal').count() === lidos, 'selinho em todos os livros lidos');
  ok(await p.locator('section:has(h2:has-text("Lendo agora")) .seal').count() === 0, 'sem selinho nos livros que ainda está lendo');

  // animação de entrada dos livros
  await p.evaluate(() => { location.hash = '#/perfil'; }); await p.evaluate(() => { location.hash = '#/estante'; }); await p.waitForTimeout(100);
  ok(await p.locator('#app.enter').count() === 1 && (await p.locator('.slide').first().evaluate(e => getComputedStyle(e).animationName)) === 'bookIn', 'livros entram animados');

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
  const bj = JSON.parse(json); ok((bj.data || bj).books.length === 12, 'backup tem os 12 livros');
  await p.click('#rmsamples'); await p.click('#ask button[value=ok]'); await p.waitForTimeout(300);
  ok((await S()).books.length === 1, 'remover exemplos mantém o que foi criado');
  await p.click('#imp'); await p.fill('#bkt', json); await p.click('#bkgo'); await p.click('#ask button[value=ok]'); await p.waitForTimeout(400);
  ok((await S()).books.length === 12, 'importar backup restaura tudo');

  ok(errs.length === 0, 'sem erros de JavaScript' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); console.log(fails ? `\n${fails} falha(s)` : '\ntudo certo'); process.exit(fails ? 1 : 0);
})();
