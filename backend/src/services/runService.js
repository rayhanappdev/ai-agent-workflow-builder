'use strict';

const { store } = require('../models/store');
const { createId } = require('../utils/id');
const { badRequest, notFound } = require('../utils/httpError');
const { requireString, optionalString } = require('../utils/validate');
const { wordCount, truncate } = require('../utils/text');
const toolRegistry = require('./tools/toolRegistry');
const calculator = require('./tools/calculator');
const aiProvider = require('./aiProvider');

/**
 * The agent runner.
 *
 * 1. PLAN   — deterministic heuristics decide which of the agent's
 *             allowed tools this goal needs, and in what order.
 * 2. EXECUTE— each tool really runs locally; every call is recorded
 *             as a step with its input, output, status and duration.
 * 3. ANSWER — the final answer is composed from the tool outputs
 *             (and optionally polished by a live AI provider).
 */

const DATE_HINT = /\b(today|tomorrow|date|deadline|schedule|when|next (monday|tuesday|wednesday|thursday|friday|saturday|sunday)|in \d+ (day|week|month)s?|after \d+ (day|week|month)s?)\b/i;
const PLAN_HINT = /\b(plan|prepare|how (do|to|can)|steps?|strategy|organise|organize|start|build|create|learn|study|apply|launch)\b/i;

function buildPlan(agent, goal, inputText) {
  const allowed = new Set(agent.tools);
  const plan = [];
  const textForAnalysis = inputText && wordCount(inputText) >= 8 ? inputText : goal;
  const longText = wordCount(textForAnalysis) >= 40;
  const expression = calculator.extractExpression(goal);

  if (allowed.has('task_planner') && (PLAN_HINT.test(goal) || !expression)) {
    plan.push({
      toolId: 'task_planner',
      title: 'Break the goal into steps',
      reason: 'A clear plan makes the rest of the work concrete.',
      input: { goal },
    });
  }
  if (allowed.has('calculator') && expression) {
    plan.push({
      toolId: 'calculator',
      title: 'Calculate the numbers',
      reason: `Found an expression in the goal: ${expression}`,
      input: { expression },
    });
  }
  if (allowed.has('summarizer') && longText) {
    plan.push({
      toolId: 'summarizer',
      title: 'Summarise the provided text',
      reason: 'The input is long, so the key sentences are extracted first.',
      input: { text: textForAnalysis, maxSentences: 3 },
    });
  }
  if (allowed.has('keyword_extractor') && (longText || wordCount(goal) >= 6)) {
    plan.push({
      toolId: 'keyword_extractor',
      title: 'Extract key topics',
      reason: 'Keywords show what this goal is really about.',
      input: { text: textForAnalysis, limit: 8 },
    });
  }
  if (allowed.has('datetime') && DATE_HINT.test(goal)) {
    plan.push({
      toolId: 'datetime',
      title: 'Check the date',
      reason: 'The goal mentions timing, so the exact Dhaka date is resolved.',
      input: { query: goal },
    });
  }
  if (plan.length === 0) {
    // Always do something real: fall back to the agent's first tool.
    const fallbackId = agent.tools[0];
    const fallbackInput = {
      calculator: { expression: expression || '1 + 1' },
      task_planner: { goal },
      summarizer: { text: textForAnalysis },
      keyword_extractor: { text: textForAnalysis },
      datetime: { query: goal },
    }[fallbackId] || { text: goal };
    plan.push({
      toolId: fallbackId,
      title: `Use ${toolRegistry.getTool(fallbackId).name}`,
      reason: 'Best available tool for this goal.',
      input: fallbackInput,
    });
  }
  return plan;
}

const TONE_OPENERS = {
  friendly: 'Here is what I found for you:',
  professional: 'Here is the result of the analysis:',
  concise: 'Result:',
  motivational: 'Great goal — here is your path forward:',
  formal: 'Please find the outcome below:',
};

function composeAnswer(agent, goal, steps) {
  const lines = [TONE_OPENERS[agent.tone] || TONE_OPENERS.friendly, ''];
  for (const step of steps) {
    if (step.status !== 'completed' || !step.output) continue;
    const out = step.output;
    if (step.toolId === 'task_planner') {
      lines.push(`Plan (${out.planLabel}, about ${out.totalEstimate}):`);
      for (const s of out.steps) lines.push(`  ${s.order}. ${s.title} — ${s.detail} (~${s.estimateMinutes} min)`);
    } else if (step.toolId === 'calculator') {
      lines.push(`Calculation: ${out.summary}`);
    } else if (step.toolId === 'summarizer') {
      lines.push(`Summary: ${out.summary}`);
    } else if (step.toolId === 'keyword_extractor') {
      lines.push(`Key topics: ${out.keywords.slice(0, 6).map((k) => k.word).join(', ')}`
        + (out.hashtags.length ? `  (${out.hashtags.join(' ')})` : ''));
    } else if (step.toolId === 'datetime') {
      lines.push(`Date: ${out.summary}`);
    }
    lines.push('');
  }
  if (aiProvider.mode() === 'demo') {
    lines.push('(Offline Demo Mode — produced by local tools, no API key used.)');
  }
  return lines.join('\n').trim();
}

async function createRun(body = {}) {
  const goal = requireString(body, 'goal', { min: 3, max: 5000 });
  const inputText = optionalString(body, 'input', { max: 20000 });
  const agentId = optionalString(body, 'agentId', { max: 80 });

  let agent;
  if (agentId) {
    agent = store.agents.get(agentId) || store.templates.get(agentId);
    if (!agent) throw notFound(`Agent "${agentId}" not found.`);
  } else {
    agent = store.agents.all()[0] || store.templates.all()[0];
    if (!agent) throw badRequest('No agent available. Create an agent first.');
  }

  const started = Date.now();
  const plan = buildPlan(agent, goal, inputText);
  const steps = plan.map((item, index) => {
    const stepStarted = Date.now();
    try {
      const { output } = toolRegistry.executeTool(item.toolId, item.input);
      return {
        order: index + 1,
        title: item.title,
        reason: item.reason,
        toolId: item.toolId,
        toolName: toolRegistry.getTool(item.toolId).name,
        input: item.input,
        output,
        status: 'completed',
        durationMs: Date.now() - stepStarted,
      };
    } catch (err) {
      return {
        order: index + 1,
        title: item.title,
        reason: item.reason,
        toolId: item.toolId,
        toolName: toolRegistry.getTool(item.toolId).name,
        input: item.input,
        output: null,
        error: err.message,
        status: 'failed',
        durationMs: Date.now() - stepStarted,
      };
    }
  });

  const draft = composeAnswer(agent, goal, steps);
  const { text: finalAnswer, enhanced } = await aiProvider.polishAnswer({ agent, goal, draft });
  const completedSteps = steps.filter((s) => s.status === 'completed').length;

  const run = {
    id: createId('run'),
    agentId: agent.id,
    agentName: agent.name,
    goal: truncate(goal, 500),
    inputPreview: inputText ? truncate(inputText, 200) : null,
    status: completedSteps === steps.length ? 'completed'
      : completedSteps > 0 ? 'partial' : 'failed',
    mode: aiProvider.mode(),
    provider: aiProvider.providerName(),
    aiEnhanced: enhanced,
    plan: plan.map((p, i) => ({ order: i + 1, title: p.title, toolId: p.toolId, reason: p.reason })),
    steps,
    finalAnswer,
    durationMs: Date.now() - started,
    createdAt: new Date().toISOString(),
  };
  store.runs.insert(run);
  return run;
}

function listRuns({ agentId, limit = 50 } = {}) {
  let runs = store.runs.all().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (agentId) runs = runs.filter((r) => r.agentId === agentId);
  return runs.slice(0, Math.min(Math.max(Number(limit) || 50, 1), 200));
}

function getRun(id) {
  const run = store.runs.get(id);
  if (!run) throw notFound(`Run "${id}" not found.`);
  return run;
}

function deleteRun(id) {
  if (!store.runs.remove(id)) throw notFound(`Run "${id}" not found.`);
  return { deleted: true, id };
}

module.exports = { createRun, listRuns, getRun, deleteRun, buildPlan, composeAnswer };
