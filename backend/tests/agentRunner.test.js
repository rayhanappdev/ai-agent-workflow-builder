'use strict';

process.env.NODE_ENV = 'test';
const test = require('node:test');
const assert = require('node:assert/strict');

const { reset } = require('../src/models/store');
const agentService = require('../src/services/agentService');
const runService = require('../src/services/runService');
const statsService = require('../src/services/statsService');

test.beforeEach(() => reset());

test('five seeded templates are available', () => {
  const templates = agentService.listTemplates();
  assert.equal(templates.length, 5);
  const names = templates.map((t) => t.name);
  for (const expected of ['Study Assistant', 'Job Application Helper', 'Content Planner', 'Customer Support', 'Research Assistant']) {
    assert.ok(names.includes(expected), `missing template ${expected}`);
  }
});

test('cloning a template creates an editable agent', () => {
  const agent = agentService.cloneTemplate('tpl_study_assistant');
  assert.equal(agent.name, 'Study Assistant');
  assert.equal(agent.isTemplate, false);
  assert.equal(agent.templateId, 'tpl_study_assistant');
  assert.equal(agentService.listAgents().length, 1);
});

test('agent CRUD validates input', () => {
  assert.throws(() => agentService.createAgent({ name: 'Xy' }), /goal/);
  assert.throws(
    () => agentService.createAgent({ name: 'Ok Name', goal: 'A valid goal here', tools: ['bogus'] }),
    /Unknown tool/,
  );
  assert.throws(
    () => agentService.createAgent({ name: 'Ok Name', goal: 'A valid goal here', tone: 'rude' }),
    /tone/,
  );
  const agent = agentService.createAgent({
    name: 'Budget Buddy', goal: 'Help me plan my monthly budget', tools: ['calculator', 'task_planner'],
  });
  const updated = agentService.updateAgent(agent.id, { tone: 'concise' });
  assert.equal(updated.tone, 'concise');
  agentService.deleteAgent(agent.id);
  assert.throws(() => agentService.getAgent(agent.id), /not found/);
});

test('run plans steps, calls tools and composes a final answer', async () => {
  const agent = agentService.cloneTemplate('tpl_job_helper');
  const run = await runService.createRun({
    agentId: agent.id,
    goal: 'Plan my job application, salary would be 45000 * 12 and deadline in 5 days',
  });
  assert.equal(run.status, 'completed');
  assert.equal(run.mode, 'demo');
  const toolIds = run.steps.map((s) => s.toolId);
  assert.ok(toolIds.includes('task_planner'));
  assert.ok(toolIds.includes('calculator'));
  assert.ok(toolIds.includes('datetime'));
  assert.match(run.finalAnswer, /540,000/);
  assert.match(run.finalAnswer, /Offline Demo Mode/);
  assert.ok(run.durationMs >= 0);
});

test('run with long input uses summarizer and keyword extractor', async () => {
  const agent = agentService.cloneTemplate('tpl_research_assistant');
  const longText = Array.from({ length: 6 }, (_, i) =>
    `Sentence ${i + 1} explains how agent workflows combine planning tools and memory to finish complex tasks reliably.`).join(' ');
  const run = await runService.createRun({
    agentId: agent.id,
    goal: 'Research this topic and summarise it',
    input: longText,
  });
  const toolIds = run.steps.map((s) => s.toolId);
  assert.ok(toolIds.includes('summarizer'));
  assert.ok(toolIds.includes('keyword_extractor'));
  assert.equal(run.status, 'completed');
});

test('run only uses tools the agent is allowed to call', async () => {
  const agent = agentService.createAgent({
    name: 'Calc Only', goal: 'Only calculate numbers for me', tools: ['calculator'],
  });
  const run = await runService.createRun({
    agentId: agent.id,
    goal: 'Plan everything and calculate 20 * 5 tomorrow',
  });
  assert.ok(run.steps.every((s) => s.toolId === 'calculator'));
  assert.match(run.finalAnswer, /100/);
});

test('run history and stats reflect completed runs', async () => {
  const agent = agentService.cloneTemplate('tpl_study_assistant');
  await runService.createRun({ agentId: agent.id, goal: 'Plan my exam study for next Friday' });
  await runService.createRun({ agentId: agent.id, goal: 'Plan revision and calculate 3 * 45 minutes' });

  const runs = runService.listRuns({ agentId: agent.id });
  assert.equal(runs.length, 2);

  const stats = statsService.getStats();
  assert.equal(stats.totalRuns, 2);
  assert.equal(stats.successRate, 100);
  assert.equal(stats.totalAgents, 1);
  assert.ok(stats.popularTools.find((t) => t.toolId === 'task_planner').count >= 2);
  assert.equal(stats.recentRuns.length, 2);
});

test('createRun rejects empty goals and unknown agents', async () => {
  await assert.rejects(() => runService.createRun({ goal: '' }), /goal/);
  await assert.rejects(
    () => runService.createRun({ agentId: 'agent_missing', goal: 'Do a thing please' }),
    /not found/,
  );
});
