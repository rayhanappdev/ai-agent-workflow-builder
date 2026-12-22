'use strict';

/** Shared text helpers used by the local tools. */

const STOPWORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'all', 'am', 'an', 'and', 'any',
  'are', 'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below',
  'between', 'but', 'by', 'can', 'could', 'did', 'do', 'does', 'doing',
  'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had', 'has',
  'have', 'having', 'he', 'her', 'here', 'hers', 'him', 'his', 'how', 'i',
  'if', 'in', 'into', 'is', 'it', 'its', 'just', 'me', 'more', 'most', 'my',
  'no', 'nor', 'not', 'now', 'of', 'off', 'on', 'once', 'only', 'or', 'other',
  'our', 'out', 'over', 'own', 'same', 'she', 'should', 'so', 'some', 'such',
  'than', 'that', 'the', 'their', 'them', 'then', 'there', 'these', 'they',
  'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very',
  'was', 'we', 'were', 'what', 'when', 'where', 'which', 'while', 'who',
  'whom', 'why', 'will', 'with', 'would', 'you', 'your', 'please', 'make',
  'made', 'get', 'give', 'want', 'need', 'help', 'using', 'use', 'used',
  'also', 'one', 'two', 'first', 'new', 'like', 'well', 'way', 'many',
]);

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^[-']+|[-']+$/g, ''))
    .filter((w) => w.length > 1);
}

function contentWords(text) {
  return tokenize(text).filter((w) => !STOPWORDS.has(w) && !/^\d+$/.test(w));
}

function splitSentences(text) {
  const cleaned = String(text || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const parts = cleaned.match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g) || [];
  return parts.map((s) => s.trim()).filter((s) => s.length > 0);
}

function wordCount(text) {
  const t = String(text || '').trim();
  return t ? t.split(/\s+/).length : 0;
}

function truncate(text, max = 160) {
  const t = String(text || '');
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
}

function titleCase(text) {
  return String(text || '').replace(/\b\w/g, (c) => c.toUpperCase());
}

module.exports = { STOPWORDS, tokenize, contentWords, splitSentences, wordCount, truncate, titleCase };
