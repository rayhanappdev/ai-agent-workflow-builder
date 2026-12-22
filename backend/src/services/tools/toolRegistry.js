'use strict';

const { badRequest, notFound } = require('../../utils/httpError');

const calculator = require('./calculator');
const taskPlanner = require('./taskPlanner');
const summarizer = require('./summarizer');
const keywordExtractor = require('./keywordExtractor');
const dateTime = require('./dateTime');

/**
 * Central registry of every tool an agent is allowed to call.
 * Add a new tool by creating a module with {id, name, description,
 * category, inputHint, example, run} and listing it here.
 */
const TOOLS = [calculator, taskPlanner, summarizer, keywordExtractor, dateTime];
const byId = new Map(TOOLS.map((tool) => [tool.id, tool]));

function listTools() {
  return TOOLS.map(({ id, name, description, category, inputHint, example }) => ({
    id, name, description, category, inputHint, example,
  }));
}

function getTool(id) {
  const tool = byId.get(id);
  if (!tool) throw notFound(`Tool "${id}" does not exist. Available: ${[...byId.keys()].join(', ')}`);
  return tool;
}

function isValidToolId(id) {
  return byId.has(id);
}

function allToolIds() {
  return [...byId.keys()];
}

/** Execute one tool, converting tool errors into clean 400s. */
function executeTool(id, input = {}) {
  const tool = getTool(id);
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw badRequest('Tool input must be a JSON object.');
  }
  const started = Date.now();
  try {
    const output = tool.run(input);
    return { toolId: id, toolName: tool.name, input, output, durationMs: Date.now() - started };
  } catch (err) {
    throw badRequest(err.message);
  }
}

module.exports = { listTools, getTool, isValidToolId, allToolIds, executeTool };
