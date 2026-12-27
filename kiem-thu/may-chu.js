// Máy chủ thử trên máy này: node kiem-thu/may-chu.js rồi mở http://localhost:8093
const http = require('http'), fs = require('fs'), path = require('path'), goc = path.join(__dirname, '..'), port = process.env.PORT || 8093;
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
http.createServer((q, r) => {
  const n = q.url.split('?')[0].slice(1) || 'index.html';
  if (!/^((js|lib)\/)?[\w.-]+\.(html|js|css)$/.test(n)) { r.writeHead(404); return r.end(); }
  fs.readFile(path.join(goc, n), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(n)], 'cache-control': 'no-store' }); r.end(e ? '' : b); });
}).listen(port, '127.0.0.1', () => console.log('http://localhost:' + port));
