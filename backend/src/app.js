'use strict';

const http = require('node:http');
const { createApiRouter } = require('./routes/apiRoutes');
const { cors } = require('./middleware/cors');
const { readJsonBody } = require('./middleware/jsonBody');
const { serveStatic } = require('./middleware/staticFiles');
const { sendJson, handleError } = require('./middleware/errorHandler');
const { logger } = require('./middleware/logger');

/**
 * Build the HTTP server (exported separately from server.js so tests
 * can start it on an ephemeral port).
 */
function createApp() {
  const router = createApiRouter();

  const server = http.createServer(async (req, res) => {
    const startedAt = Date.now();
    res.on('finish', () => {
      if (process.env.NODE_ENV !== 'test') logger(req, res, startedAt);
    });

    try {
      if (cors(req, res)) return;
      const url = new URL(req.url, 'http://localhost');
      const pathname = decodeURIComponent(url.pathname);

      if (pathname.startsWith('/api')) {
        const matched = router.match(req.method, pathname);
        if (!matched) {
          sendJson(res, 404, { success: false, error: `No route for ${req.method} ${pathname}` });
          return;
        }
        const body = ['POST', 'PUT', 'PATCH'].includes(req.method)
          ? await readJsonBody(req)
          : {};
        await matched.handler(req, res, { params: matched.params, body, query: url.searchParams });
        return;
      }

      if (serveStatic(req, res, pathname)) return;
      sendJson(res, 404, { success: false, error: 'Not found' });
    } catch (err) {
      handleError(res, err);
    }
  });

  return server;
}

module.exports = { createApp };
