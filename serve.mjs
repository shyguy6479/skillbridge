import account from './api/account.js';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('./build/', import.meta.url));
const types = {'.svg':'image/svg+xml', '.webp':'image/webp', '.woff2':'font/woff2', '.html':'text/html; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8'};

export function serve(port) {
  return createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (path === '/api/account') return account(req, res);
      const file = resolve(root, path === '/' ? 'index.html' : '.' + path);
      if (!file.startsWith(root) || file.includes(sep + '.')) throw new Error('Invalid path');
      const body = await readFile(file);
      res.writeHead(200, {'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control':path.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache'});
      res.end(body);
    } catch {
      res.writeHead(404).end('Not found');
    }
  }).listen(port, '127.0.0.1');
}

if (import.meta.main) {
  const server = serve(Number(process.env.PORT ?? 8000));
  server.on('listening', () => console.log('SkillBridge running at http://127.0.0.1:' + server.address().port));
}
