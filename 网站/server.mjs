import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const SITE = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8000;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8',
};

const COMPRESSIBLE = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg']);
const gzipCache = new Map(); // fp -> { mtimeMs, size, gz }

function getGzipped(fp, st) {
  const hit = gzipCache.get(fp);
  if (hit && hit.mtimeMs === st.mtimeMs && hit.size === st.size) return hit.gz;
  const gz = zlib.gzipSync(fs.readFileSync(fp), { level: 1 });
  if (gzipCache.size > 160) gzipCache.clear();
  gzipCache.set(fp, { mtimeMs: st.mtimeMs, size: st.size, gz });
  return gz;
}

const server = http.createServer((req, res) => {
  try {
    const rawPath = decodeURIComponent((req.url || '/').split('?')[0]);
    const rel = rawPath.endsWith('/') ? rawPath + 'index.html' : rawPath;
    const fp = path.resolve(SITE, '.' + rel);
    if (!fp.startsWith(SITE)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    if (!fs.existsSync(fp)) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const st = fs.statSync(fp);
    if (st.isDirectory()) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const etag = `"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`;
    const hasVer = (req.url || '').includes('?v=');
    const cacheCtrl = hasVer ? 'public, max-age=86400' : 'no-cache';
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, { ETag: etag, 'Cache-Control': cacheCtrl });
      res.end();
      return;
    }
    const ext = path.extname(fp).toLowerCase();
    const headers = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      ETag: etag,
      'Cache-Control': cacheCtrl,
    };
    const acceptsGzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    if (acceptsGzip && COMPRESSIBLE.has(ext) && st.size > 1024 && st.size < 40 * 1024 * 1024) {
      const gz = getGzipped(fp, st);
      headers['Content-Encoding'] = 'gzip';
      headers['Content-Length'] = gz.length;
      res.writeHead(200, headers);
      res.end(gz);
      return;
    }
    headers['Content-Length'] = st.size;
    res.writeHead(200, headers);
    fs.createReadStream(fp).pipe(res);
  } catch (err) {
    res.writeHead(500);
    res.end(String(err));
  }
});

server.on('error', err => {
  if (err.code === 'EADDRINUSE') {
    console.log(`端口 ${PORT} 已在运行预览服务：http://localhost:${PORT}/`);
    process.exit(0);
  }
  console.error(err);
  process.exit(1);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`浑源志本地预览服务已启动（已启用 Gzip 加速与 ETag 缓存）：`);
  console.log(`  首页：    http://localhost:${PORT}/index.html`);
  console.log(`  3D 龟城： http://localhost:${PORT}/龟城3D.html`);
});
