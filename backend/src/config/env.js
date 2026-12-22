'use strict';

const fs = require('node:fs');
const path = require('node:path');

/**
 * Minimal .env loader (zero dependencies).
 * Reads KEY=VALUE lines from the project-root `.env` file if it exists.
 * Real environment variables always win over file values.
 */
function loadDotEnv() {
  const envPath = path.join(__dirname, '..', '..', '..', '.env');
  let raw;
  try {
    raw = fs.readFileSync(envPath, 'utf8');
  } catch {
    return; // No .env file — perfectly fine, demo mode needs nothing.
  }
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}

loadDotEnv();

const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
const openAiKey = (process.env.OPENAI_API_KEY || '').trim();

const config = {
  port: Number(process.env.PORT) || 3000,
  host: process.env.HOST || '0.0.0.0',
  appName: 'AgentDesk BD',
  timezone: 'Asia/Dhaka',
  ai: {
    // 'demo' | 'gemini' | 'openai' — demo is the default and needs no key.
    provider: geminiKey ? 'gemini' : openAiKey ? 'openai' : 'demo',
    geminiKey,
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
    openAiKey,
    openAiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  },
};

config.isDemoMode = config.ai.provider === 'demo';

module.exports = config;
