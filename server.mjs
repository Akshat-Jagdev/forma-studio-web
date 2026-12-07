import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(fileURLToPath(import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};
export function createApp({
  api = null
} = {}) {
  return createServer(async (req, res) => {
    const send = (status, data) => {
      res.writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store'
      });
      res.end(JSON.stringify(data));
    };
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname === '/api/health') return send(200, {
        status: 'ok',
        mode: 'local portfolio demo'
      });
      if (url.pathname.startsWith('/api/')) return api ? await api(req, res, send) : send(404, {
        error: 'Not found'
      });
      if (!['GET', 'HEAD'].includes(req.method)) return send(405, {
        error: 'Method not allowed'
      });
      const path = decodeURIComponent(url.pathname);
      const base = resolve(root, 'public');
      const target = resolve(base, '.' + (path === '/' ? '/index.html' : path));
      if (!target.startsWith(base + sep) || path.split('/').some(s => s.startsWith('.')) || !types[extname(target)]) return send(404, {
        error: 'Not found'
      });
      const bytes = await readFile(target);
      res.writeHead(200, {
        'Content-Type': types[extname(target)],
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
      });
      res.end(req.method === 'HEAD' ? undefined : bytes);
    } catch (e) {
      send(e.code === 'ENOENT' ? 404 : 400, {
        error: 'Request could not be served'
      });
    }
  });
}
export function start(server, port = Number(process.env.PORT || 4173)) {
  server.listen(port, '127.0.0.1', () => console.log('Local demo: http://127.0.0.1:' + server.address().port));
  return server;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) start(createApp());
