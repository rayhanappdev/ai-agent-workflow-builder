'use strict';

const { HttpError } = require('../utils/httpError');

/** Send a JSON response with a consistent shape. */
function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function sendSuccess(res, status, data) {
  sendJson(res, status, { success: true, data });
}

/** Central error handler: known HttpErrors keep their status, rest become 500. */
function handleError(res, err) {
  if (err instanceof HttpError) {
    const payload = { success: false, error: err.message };
    if (err.details !== undefined) payload.details = err.details;
    sendJson(res, err.status, payload);
    return;
  }
  console.error('[error]', err);
  sendJson(res, 500, { success: false, error: 'Internal server error' });
}

module.exports = { sendJson, sendSuccess, handleError };
