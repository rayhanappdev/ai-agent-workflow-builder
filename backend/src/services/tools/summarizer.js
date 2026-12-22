'use strict';

const { contentWords, splitSentences, wordCount } = require('../../utils/text');

/**
 * Extractive summarizer: scores each sentence by the frequency of its
 * content words (with a small bonus for early sentences), then returns
 * the top sentences in their original order. Fully deterministic.
 */
function summarize(text, maxSentences = 3) {
  const sentences = splitSentences(text);
  if (sentences.length === 0) throw new Error('Summarizer needs some "text" to summarize.');
  if (sentences.length <= maxSentences) {
    return { summary: sentences.join(' '), sentences, sentenceCount: sentences.length };
  }

  const freq = new Map();
  for (const word of contentWords(text)) freq.set(word, (freq.get(word) || 0) + 1);
  const maxFreq = Math.max(...freq.values(), 1);

  const scored = sentences.map((sentence, index) => {
    const words = contentWords(sentence);
    const score = words.reduce((sum, w) => sum + (freq.get(w) || 0) / maxFreq, 0)
      / Math.sqrt(Math.max(words.length, 1));
    const positionBonus = index === 0 ? 0.35 : index === 1 ? 0.15 : 0;
    return { sentence, index, score: score + positionBonus };
  });

  const picked = [...scored]
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .sort((a, b) => a.index - b.index)
    .map((s) => s.sentence);

  return { summary: picked.join(' '), sentences: picked, sentenceCount: sentences.length };
}

function run(input = {}) {
  const text = String(input.text || input.goal || '').trim();
  if (wordCount(text) < 8) {
    throw new Error('Summarizer needs a longer "text" (at least a couple of sentences).');
  }
  const maxSentences = Math.min(Math.max(Number(input.maxSentences) || 3, 1), 8);
  const { summary, sentences, sentenceCount } = summarize(text, maxSentences);
  const originalWords = wordCount(text);
  const summaryWords = wordCount(summary);
  return {
    summary,
    keySentences: sentences,
    originalWords,
    summaryWords,
    originalSentences: sentenceCount,
    compressionPercent: originalWords
      ? Math.round((1 - summaryWords / originalWords) * 100)
      : 0,
  };
}

module.exports = {
  id: 'summarizer',
  name: 'Text Summarizer',
  description: 'Extractive summary: picks the most important sentences from a longer text using word-frequency scoring.',
  category: 'text',
  inputHint: 'Paste a paragraph or article text (a few sentences or more)',
  example: {
    text: 'Dhaka is the capital of Bangladesh and one of the largest cities in the world. '
      + 'Millions of people travel through the city every day for work and education. '
      + 'Traffic congestion is a major challenge for residents. '
      + 'The metro rail has started to ease daily travel for many commuters. '
      + 'New flyovers and expressways are also being built to improve movement across the city.',
  },
  run,
  summarize,
};
