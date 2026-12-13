// Local Development Server mirroring Vercel cleanUrls + dynamic /services/:slug routing
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4173);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2'
};

export function resolveFile(urlPath) {
  const cleanPath = decodeURIComponent(urlPath.split('?')[0]);
  const safePath = path.normalize(cleanPath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(__dirname, safePath);

  if (!fullPath.startsWith(__dirname)) return null;

  // 1. Exact file match
  if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
    return { file: fullPath, status: 200 };
  }

  // 2. Directory index.html (e.g. /admin/, /compiler/)
  if (fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory()) {
    const idx = path.join(fullPath, 'index.html');
    if (fs.existsSync(idx)) return { file: idx, status: 200 };
  }

  // 3. Clean URLs (e.g. /web-development -> /web-development.html, /services -> /services.html)
  const htmlCandidate = fullPath + '.html';
  if (fs.existsSync(htmlCandidate) && fs.statSync(htmlCandidate).isFile()) {
    return { file: htmlCandidate, status: 200 };
  }

  // 4. Dynamic service routes: /services/<slug> -> /service-detail.html
  if (/^\/services\/[^/]+\/?$/.test(cleanPath)) {
    const det = path.join(__dirname, 'service-detail.html');
    if (fs.existsSync(det)) return { file: det, status: 200 };
  }

  // 5. Dynamic certificate verification routes: /verify or /verify/<ID> -> /verify-certificate.html
  if (/^\/verify(\/[^/]+)?\/?$/.test(cleanPath)) {
    const ver = path.join(__dirname, 'verify-certificate.html');
    if (fs.existsSync(ver)) return { file: ver, status: 200 };
  }

  // 5. Genuine 404 fallback
  const notFound = path.join(__dirname, '404.html');
  return { file: fs.existsSync(notFound) ? notFound : null, status: 404 };
}

export const server = http.createServer((req, res) => {
  const result = resolveFile(req.url || '/');
  if (!result || !result.file) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('404 Not Found');
    return;
  }
  const ext = path.extname(result.file).toLowerCase();
  res.writeHead(result.status, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(result.file).pipe(res);
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen(PORT, () => {
    console.log(`Elite Web Kingdom dev server listening on http://localhost:${PORT}`);
  });
}
