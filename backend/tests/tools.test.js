'use strict';

process.env.NODE_ENV = 'test';
const test = require('node:test');
const assert = require('node:assert/strict');

const calculator = require('../src/services/tools/calculator');
const taskPlanner = require('../src/services/tools/taskPlanner');
const summarizer = require('../src/services/tools/summarizer');
const keywordExtractor = require('../src/services/tools/keywordExtractor');
const dateTime = require('../src/services/tools/dateTime');
const toolRegistry = require('../src/services/tools/toolRegistry');

test('calculator evaluates basic arithmetic with precedence', () => {
  assert.equal(calculator.evaluate('2 + 3 * 4'), 14);
  assert.equal(calculator.evaluate('(2 + 3) * 4'), 20);
  assert.equal(calculator.evaluate('1250 * 12 + 500'), 15500);
});

test('calculator supports power, modulo, unary minus and functions', () => {
  assert.equal(calculator.evaluate('2 ^ 10'), 1024);
  assert.equal(calculator.evaluate('17 % 5'), 2);
  assert.equal(calculator.evaluate('-5 + 3'), -2);
  assert.equal(calculator.evaluate('sqrt(144)'), 12);
  assert.ok(Math.abs(calculator.evaluate('pi') - Math.PI) < 1e-12);
});

test('calculator rejects invalid input instead of eval-ing it', () => {
  assert.throws(() => calculator.evaluate('2 +'), /end of expression/);
  assert.throws(() => calculator.evaluate('process.exit()'), /Unknown name|Unexpected|Invalid/);
  assert.throws(() => calculator.evaluate('10 / 0'), /Division by zero/);
  assert.throws(() => calculator.evaluate(''), /empty/);
});

test('calculator extracts an expression from a natural goal', () => {
  assert.equal(
    calculator.extractExpression('I spend 1250 * 12 + 500 on rent yearly'),
    '1250 * 12 + 500',
  );
  assert.equal(calculator.extractExpression('Plan my study week'), null);
});

test('task planner detects study goals and returns ordered steps', () => {
  const plan = taskPlanner.run({ goal: 'Prepare for my database exam in 7 days' });
  assert.equal(plan.kind, 'study');
  assert.ok(plan.steps.length >= 4);
  assert.deepEqual(plan.steps.map((s) => s.order), plan.steps.map((_, i) => i + 1));
  assert.ok(plan.totalEstimateMinutes > 0);
});

test('task planner detects job and content goals', () => {
  assert.equal(taskPlanner.run({ goal: 'Apply for a network engineer job' }).kind, 'job');
  assert.equal(taskPlanner.run({ goal: 'Plan YouTube video content for a week' }).kind, 'content');
  assert.equal(taskPlanner.run({ goal: 'Do something useful' }).kind, 'general');
});

test('summarizer picks key sentences and reports compression', () => {
  const text = [
    'Dhaka is the capital of Bangladesh and a very large city.',
    'Millions of people travel through Dhaka every day for work.',
    'Traffic congestion is a major problem for Dhaka residents.',
    'The metro rail now helps many Dhaka commuters travel faster.',
    'Cats sleep for most of the day in sunny places.',
  ].join(' ');
  const result = summarizer.run({ text, maxSentences: 2 });
  assert.equal(result.keySentences.length, 2);
  assert.ok(result.summaryWords < result.originalWords);
  assert.ok(result.compressionPercent > 0);
});

test('summarizer rejects text that is too short', () => {
  assert.throws(() => summarizer.run({ text: 'Too short.' }), /longer/);
});

test('keyword extractor ranks words and builds hashtags', () => {
  const result = keywordExtractor.run({
    text: 'Flutter app development is growing. Students learn Flutter for app development and freelancing.',
  });
  const words = result.keywords.map((k) => k.word);
  assert.ok(words.includes('flutter'));
  assert.ok(words.includes('development'));
  assert.ok(result.hashtags[0].startsWith('#'));
  assert.ok(result.phrases.some((p) => p.phrase === 'app development'));
});

test('datetime helper resolves tomorrow and offsets in Asia/Dhaka', () => {
  const now = new Date('2026-12-22T04:00:00Z'); // 10:00 in Dhaka
  const today = dateTime.run({ query: 'now' }, now);
  assert.equal(today.offsetDays, 0);
  assert.equal(today.timezone, 'Asia/Dhaka');
  assert.match(today.summary, /22 December 2026/);

  const tomorrow = dateTime.run({ query: 'tomorrow' }, now);
  assert.equal(tomorrow.offsetDays, 1);
  assert.match(tomorrow.summary, /23 December 2026/);

  const inFive = dateTime.run({ query: 'deadline in 5 days' }, now);
  assert.equal(inFive.offsetDays, 5);
  assert.match(inFive.summary, /27 December 2026/);
});

test('datetime helper resolves "next Friday"', () => {
  const now = new Date('2026-12-22T04:00:00Z'); // Tuesday in Dhaka
  const result = dateTime.run({ query: 'next Friday' }, now);
  assert.equal(result.offsetDays, 3);
  assert.equal(result.weekday, 'Friday');
});

test('tool registry lists all five tools and executes them', () => {
  const tools = toolRegistry.listTools();
  assert.equal(tools.length, 5);
  const result = toolRegistry.executeTool('calculator', { expression: '6 * 7' });
  assert.equal(result.output.result, 42);
  assert.throws(() => toolRegistry.executeTool('nope', {}), /does not exist/);
  assert.throws(() => toolRegistry.executeTool('calculator', { expression: 'x' }), /Unknown name/);
});
