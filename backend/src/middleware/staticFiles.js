'use strict';

const fs = require('node:fs');
const path = require('node:path');

const FRONTEND_DIR = path.join(__dirname, '..', '..', '..', 'frontend');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8',
};

/**
 * Serve the vanilla-JS frontend. Unknown non-API paths fall back to
 * index.html so hash-less deep links still load the SPA shell.
 * Returns true when the request was handled.
 */
function serveStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const filePath = path.normalize(path.join(FRONTEND_DIR, relative));

  // Path-traversal guard: never serve anything outside frontend/.
  if (!filePath.startsWith(FRONTEND_DIR)) return false;

  let target = filePath;
  if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    if (path.extname(relative)) return false; // missing asset -> real 404
    target = path.join(FRONTEND_DIR, 'index.html');
  }

  const type = MIME[path.extname(target).toLowerCase()] || 'application/octet-stream';
  const body = fs.readFileSync(target);
  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': body.length,
    'Cache-Control': 'no-cache',
  });
  res.end(req.method === 'HEAD' ? undefined : body);
  return true;
}

module.exports = { serveStatic, FRONTEND_DIR };
