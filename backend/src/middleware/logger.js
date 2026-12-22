'use strict';

/** Tiny request logger: METHOD path status duration. */
function logger(req, res, startedAt) {
  const ms = Date.now() - startedAt;
  console.log(`${req.method} ${req.url} -> ${res.statusCode} (${ms}ms)`);
}

module.exports = { logger };
