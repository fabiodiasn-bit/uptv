// Servidor estático mínimo, sem dependências. Uso: npm start  (PORT=8080 npm start para mudar a porta)
const http = require('http'), fs = require('fs'), path = require('path');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
const root = __dirname, port = process.env.PORT || 3000;
const hidden = new Set(['server.js', 'package.json', 'build.js']);
http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400); return res.end('Requisição inválida'); }
  if (p === '/') p = '/index.html';
  const file = path.join(root, path.normalize(p));
  const rel = path.relative(root, file);
  if (rel.startsWith('..') || path.isAbsolute(rel) || hidden.has(rel) || rel.startsWith('tools') || rel.startsWith('tests') || rel.startsWith('dist') || rel.startsWith('.')) { res.writeHead(403); return res.end('Proibido'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Não encontrado'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(data);
  });
}).listen(port, () => console.log(`Livros da Giovanna rodando em http://localhost:${port}`));
