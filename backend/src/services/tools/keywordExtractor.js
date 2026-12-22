'use strict';

const { contentWords, tokenize, STOPWORDS } = require('../../utils/text');

/**
 * Keyword extractor: ranks single words by frequency and also surfaces
 * frequent two-word phrases (bigrams) — handy for tags, SEO and topics.
 */
function extract(text, limit = 10) {
  const words = contentWords(text);
  if (words.length === 0) throw new Error('Keyword extractor needs some "text" with real words.');

  const freq = new Map();
  for (const word of words) freq.set(word, (freq.get(word) || 0) + 1);
  const keywords = [...freq.entries()]
    .map(([word, count]) => ({ word, count, score: Number((count / words.length).toFixed(4)) }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
    .slice(0, limit);

  const tokens = tokenize(text);
  const bigramFreq = new Map();
  for (let i = 0; i < tokens.length - 1; i += 1) {
    const [a, b] = [tokens[i], tokens[i + 1]];
    if (STOPWORDS.has(a) || STOPWORDS.has(b) || a.length < 3 || b.length < 3) continue;
    const phrase = `${a} ${b}`;
    bigramFreq.set(phrase, (bigramFreq.get(phrase) || 0) + 1);
  }
  const phrases = [...bigramFreq.entries()]
    .filter(([, count]) => count >= 2)
    .map(([phrase, count]) => ({ phrase, count }))
    .sort((a, b) => b.count - a.count || a.phrase.localeCompare(b.phrase))
    .slice(0, 6);

  return { keywords, phrases, totalWords: words.length };
}

function run(input = {}) {
  const text = String(input.text || input.goal || '').trim();
  if (!text) throw new Error('Keyword extractor needs "text" to analyse.');
  const limit = Math.min(Math.max(Number(input.limit) || 10, 1), 30);
  const { keywords, phrases, totalWords } = extract(text, limit);
  return {
    keywords,
    phrases,
    totalWords,
    hashtags: keywords.slice(0, 6).map((k) => `#${k.word.replace(/[^a-z0-9]/g, '')}`),
    summary: keywords.length
      ? `Top keywords: ${keywords.slice(0, 6).map((k) => k.word).join(', ')}.`
      : 'No strong keywords found.',
  };
}

module.exports = {
  id: 'keyword_extractor',
  name: 'Keyword Extractor',
  description: 'Finds the most important words and repeated phrases in a text — useful for tags, topics and SEO.',
  category: 'text',
  inputHint: 'Any text, e.g. a post draft or article paragraph',
  example: { text: 'Flutter app development in Bangladesh is growing fast. Many students learn Flutter to build Android apps and start freelancing with app development skills.' },
  run,
  extract,
};
