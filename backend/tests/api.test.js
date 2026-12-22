'use strict';

process.env.NODE_ENV = 'test';
const test = require('node:test');
const assert = require('node:assert/strict');

const { reset } = require('../src/models/store');
const { createApp } = require('../src/app');

let server;
let base;

test.before(async () => {
  reset({ withDemoAgent: true });
  server = createApp();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => server.close());

async function call(method, path, body) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const payload = await res.json().catch(() => null);
  return { status: res.status, payload };
}

test('GET /api/health reports demo mode', async () => {
  const { status, payload } = await call('GET', '/api/health');
  assert.equal(status, 200);
  assert.equal(payload.success, true);
  assert.equal(payload.data.status, 'ok');
  assert.equal(payload.data.mode, 'demo');
  assert.equal(payload.data.timezone, 'Asia/Dhaka');
});

test('GET /api/templates and /api/tools list seed data', async () => {
  const templates = await call('GET', '/api/templates');
  assert.equal(templates.payload.data.length, 5);
  const tools = await call('GET', '/api/tools');
  assert.equal(tools.payload.data.length, 5);
  assert.ok(tools.payload.data.every((t) => t.id && t.name && t.example));
});

test('agent CRUD over HTTP with proper status codes', async () => {
  const created = await call('POST', '/api/agents', {
    name: 'API Agent', goal: 'Test the API end to end', tone: 'friendly',
    tools: ['task_planner', 'calculator'],
  });
  assert.equal(created.status, 201);
  const id = created.payload.data.id;

  const fetched = await call('GET', `/api/agents/${id}`);
  assert.equal(fetched.payload.data.name, 'API Agent');

  const updated = await call('PUT', `/api/agents/${id}`, { tone: 'formal' });
  assert.equal(updated.payload.data.tone, 'formal');

  const invalid = await call('POST', '/api/agents', { name: 'No goal' });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.payload.success, false);

  const removed = await call('DELETE', `/api/agents/${id}`);
  assert.equal(removed.status, 200);
  const gone = await call('GET', `/api/agents/${id}`);
  assert.equal(gone.status, 404);
});

test('template clone + run creation + history + stats over HTTP', async () => {
  const cloned = await call('POST', '/api/templates/tpl_content_planner/clone', {});
  assert.equal(cloned.status, 201);
  const agentId = cloned.payload.data.id;

  const run = await call('POST', '/api/runs', {
    agentId,
    goal: 'Plan a week of video content, posting starts tomorrow',
  });
  assert.equal(run.status, 201);
  assert.equal(run.payload.data.status, 'completed');
  assert.ok(run.payload.data.steps.length >= 2);
  assert.ok(run.payload.data.finalAnswer.length > 20);

  const aliasRun = await call('POST', `/api/agents/${agentId}/runs`, {
    goal: 'Plan captions and calculate 7 * 3 posts',
  });
  assert.equal(aliasRun.status, 201);

  const history = await call('GET', `/api/runs?agentId=${agentId}`);
  assert.equal(history.payload.data.length, 2);

  const one = await call('GET', `/api/runs/${run.payload.data.id}`);
  assert.equal(one.payload.data.id, run.payload.data.id);

  const stats = await call('GET', '/api/stats');
  assert.ok(stats.payload.data.totalRuns >= 2);
  assert.equal(stats.payload.data.popularTools.length, 5);
});

test('tool execute endpoint runs a tool directly', async () => {
  const { status, payload } = await call('POST', '/api/tools/calculator/execute', {
    input: { expression: '(100 + 50) * 2' },
  });
  assert.equal(status, 200);
  assert.equal(payload.data.output.result, 300);

  const bad = await call('POST', '/api/tools/calculator/execute', {
    input: { expression: 'hello' },
  });
  assert.equal(bad.status, 400);
});

test('unknown API route returns JSON 404 and frontend is served', async () => {
  const missing = await call('GET', '/api/does-not-exist');
  assert.equal(missing.status, 404);
  assert.equal(missing.payload.success, false);

  const home = await fetch(`${base}/`);
  assert.equal(home.status, 200);
  const html = await home.text();
  assert.match(html, /AgentDesk BD/);

  const traversal = await fetch(`${base}/../backend/server.js`);
  assert.notEqual(traversal.status, 200);
});
