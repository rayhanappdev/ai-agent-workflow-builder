'use strict';

const crypto = require('node:crypto');

/** Short, URL-safe, collision-resistant id with a readable prefix. */
function createId(prefix = 'id') {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

module.exports = { createId };
