'use strict';

const { badRequest } = require('./httpError');

/** Small validation helpers — every failure is a 400 with a clear message. */

function requireString(body, field, { min = 1, max = 5000 } = {}) {
  const value = body ? body[field] : undefined;
  if (typeof value !== 'string' || value.trim().length < min) {
    throw badRequest(`Field "${field}" is required and must be at least ${min} character(s).`);
  }
  if (value.trim().length > max) {
    throw badRequest(`Field "${field}" must be at most ${max} characters.`);
  }
  return value.trim();
}

function optionalString(body, field, { max = 5000, fallback = '' } = {}) {
  const value = body ? body[field] : undefined;
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value !== 'string') throw badRequest(`Field "${field}" must be a string.`);
  if (value.trim().length > max) throw badRequest(`Field "${field}" must be at most ${max} characters.`);
  return value.trim();
}

function optionalEnum(body, field, allowed, fallback) {
  const value = body ? body[field] : undefined;
  if (value === undefined || value === null || value === '') return fallback;
  if (!allowed.includes(value)) {
    throw badRequest(`Field "${field}" must be one of: ${allowed.join(', ')}.`);
  }
  return value;
}

function optionalStringArray(body, field, { maxItems = 20 } = {}) {
  const value = body ? body[field] : undefined;
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value) || value.some((v) => typeof v !== 'string')) {
    throw badRequest(`Field "${field}" must be an array of strings.`);
  }
  if (value.length > maxItems) throw badRequest(`Field "${field}" allows at most ${maxItems} items.`);
  return [...new Set(value.map((v) => v.trim()).filter(Boolean))];
}

module.exports = { requireString, optionalString, optionalEnum, optionalStringArray };
