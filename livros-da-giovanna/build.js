// Gera as versões de arquivo único a partir dos fontes.
//   node build.js                         -> Livros-da-Giovanna.html (abre com dois cliques)
//   node build.js --artifact saida.html   -> versão para páginas hospedadas em ambiente restrito
const fs = require('fs'), path = require('path');
const dir = __dirname, rd = f => fs.readFileSync(path.join(dir, f), 'utf8');
const html = rd('index.html'), css = rd('style.css'), js = rd('app.js');
const b64 = f => fs.readFileSync(path.join(dir, 'icons', f)).toString('base64');
const args = process.argv.slice(2), art = args.indexOf('--artifact');
// embute fontes e a logomarca (versões de arquivo único não têm pastas ao lado)
const inlineAssets = text => text
  .replace(/url\(fonts\/([\w.-]+)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(dir, 'fonts', f)).toString('base64')})`)
  .replace(/icons\/logo-mark\.svg/g, () => `data:image/svg+xml;base64,${fs.readFileSync(path.join(dir, 'icons', 'logo-mark.svg')).toString('base64')}`);

if (art >= 0) {
  const body = html.match(/<body>([\s\S]*?)<script src="app.js"><\/script>/)[1];
  const out = `<title>Livros da Giovanna</title>\n<style>\n${inlineAssets(css)}</style>\n${body}<script>window.LG_NO_DOWNLOAD = true; window.LG_NO_VOICE = true;</script>\n<script>\n${inlineAssets(js)}</script>\n`;
  const file = args[art + 1] || path.join(dir, 'dist', 'artifact.html');
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, out);
  console.log('gerado', file);
} else {
  const icons = `<link rel="icon" href="data:image/svg+xml;base64,${Buffer.from(rd('icons/favicon.svg')).toString('base64')}" type="image/svg+xml">\n<link rel="apple-touch-icon" href="data:image/png;base64,${b64('apple-touch-icon.png')}">`;
  const out = html.replace(/<!--pwa-->[\s\S]*?<!--\/pwa-->/, icons)
    .replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${inlineAssets(css)}</style>`)
    .replace('<script src="app.js"></script>', () => `<script>\n${inlineAssets(js)}</script>`);
  fs.writeFileSync(path.join(dir, 'Livros-da-Giovanna.html'), out);
  console.log('gerado Livros-da-Giovanna.html (' + Math.round(out.length / 1024) + ' KB)');
}
