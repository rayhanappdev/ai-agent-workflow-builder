'use strict';

const { badRequest, HttpError } = require('../utils/httpError');

const MAX_BODY_BYTES = 256 * 1024; // 256 KB is plenty for goals + pasted text

/** Parse a JSON request body (empty body -> {}). Rejects oversized/invalid JSON. */
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new HttpError(413, 'Request body too large (max 256 KB).'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        const parsed = JSON.parse(raw);
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return reject(badRequest('Request body must be a JSON object.'));
        }
        return resolve(parsed);
      } catch {
        return reject(badRequest('Request body is not valid JSON.'));
      }
    });
    req.on('error', reject);
  });
}

module.exports = { readJsonBody };
