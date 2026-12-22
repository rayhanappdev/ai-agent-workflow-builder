'use strict';

const config = require('../config/env');

/**
 * Optional live-AI provider.
 *
 * Default: offline demo mode — no key, no network, the local tools do
 * all the real work and the final answer is composed from their output.
 *
 * If GEMINI_API_KEY or OPENAI_API_KEY is set in `.env`, the provider is
 * asked to polish the composed answer. Any failure (network, quota,
 * bad key) falls back to the demo answer — a run never breaks because
 * of the optional provider. Keys are read from the environment only
 * and are never stored or returned by the API.
 */

function mode() {
  return config.isDemoMode ? 'demo' : 'live';
}

function providerName() {
  return config.ai.provider; // 'demo' | 'gemini' | 'openai'
}

async function callGemini(prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.ai.geminiModel}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.ai.geminiKey },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Gemini responded ${res.status}`);
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('').trim();
  if (!text) throw new Error('Gemini returned no text');
  return text;
}

async function callOpenAi(prompt) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.ai.openAiKey}`,
    },
    body: JSON.stringify({
      model: config.ai.openAiModel,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.4,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`OpenAI responded ${res.status}`);
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('OpenAI returned no text');
  return text;
}

/**
 * Polish the locally-composed answer when a live provider is configured.
 * Returns { text, enhanced } — in demo mode text is returned unchanged.
 */
async function polishAnswer({ agent, goal, draft }) {
  if (config.isDemoMode) return { text: draft, enhanced: false };
  const prompt = [
    `You are "${agent.name}", an AI agent with this goal: ${agent.goal}`,
    `Instructions: ${agent.instructions || 'Be helpful and clear.'}`,
    `Tone: ${agent.tone}.`,
    `The user asked: ${goal}`,
    'Below is a draft answer composed from local tool results. Rewrite it',
    'clearly in the requested tone, keeping every number and fact exactly.',
    '',
    draft,
  ].join('\n');
  try {
    const text = config.ai.provider === 'gemini'
      ? await callGemini(prompt)
      : await callOpenAi(prompt);
    return { text, enhanced: true };
  } catch {
    // Live mode is optional sugar — never fail a run because of it.
    return { text: draft, enhanced: false };
  }
}

module.exports = { mode, providerName, polishAnswer };
