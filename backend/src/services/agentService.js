'use strict';

const { store, TONES } = require('../models/store');
const { createId } = require('../utils/id');
const { badRequest, notFound } = require('../utils/httpError');
const { requireString, optionalString, optionalEnum, optionalStringArray } = require('../utils/validate');
const toolRegistry = require('./tools/toolRegistry');

function validateTools(tools) {
  if (!tools || tools.length === 0) {
    throw badRequest('An agent needs at least one allowed tool. Choose from: '
      + toolRegistry.allToolIds().join(', '));
  }
  const unknown = tools.filter((id) => !toolRegistry.isValidToolId(id));
  if (unknown.length) {
    throw badRequest(`Unknown tool(s): ${unknown.join(', ')}. Available: ${toolRegistry.allToolIds().join(', ')}`);
  }
  return tools;
}

function withRunCount(agent) {
  const runCount = store.runs.all().filter((r) => r.agentId === agent.id).length;
  return { ...agent, runCount };
}

function listTemplates() {
  return store.templates.all();
}

function getTemplate(id) {
  const template = store.templates.get(id);
  if (!template) throw notFound(`Template "${id}" not found.`);
  return template;
}

/** Clone a template into a real, editable agent. */
function cloneTemplate(id, overrides = {}) {
  const template = getTemplate(id);
  const now = new Date().toISOString();
  const agent = {
    id: createId('agent'),
    name: optionalString(overrides, 'name', { max: 80, fallback: template.name }),
    goal: template.goal,
    instructions: template.instructions,
    tone: template.tone,
    tools: [...template.tools],
    templateId: template.id,
    isTemplate: false,
    createdAt: now,
    updatedAt: now,
  };
  store.agents.insert(agent);
  return withRunCount(agent);
}

function listAgents() {
  return store.agents.all()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(withRunCount);
}

function getAgent(id) {
  const agent = store.agents.get(id);
  if (!agent) throw notFound(`Agent "${id}" not found.`);
  return withRunCount(agent);
}

function createAgent(body = {}) {
  const now = new Date().toISOString();
  const agent = {
    id: createId('agent'),
    name: requireString(body, 'name', { min: 2, max: 80 }),
    goal: requireString(body, 'goal', { min: 5, max: 500 }),
    instructions: optionalString(body, 'instructions', { max: 2000 }),
    tone: optionalEnum(body, 'tone', TONES, 'friendly'),
    tools: validateTools(optionalStringArray(body, 'tools') || toolRegistry.allToolIds()),
    templateId: null,
    isTemplate: false,
    createdAt: now,
    updatedAt: now,
  };
  store.agents.insert(agent);
  return withRunCount(agent);
}

function updateAgent(id, body = {}) {
  const existing = store.agents.get(id);
  if (!existing) throw notFound(`Agent "${id}" not found.`);
  const patch = { updatedAt: new Date().toISOString() };
  if (body.name !== undefined) patch.name = requireString(body, 'name', { min: 2, max: 80 });
  if (body.goal !== undefined) patch.goal = requireString(body, 'goal', { min: 5, max: 500 });
  if (body.instructions !== undefined) patch.instructions = optionalString(body, 'instructions', { max: 2000 });
  if (body.tone !== undefined) patch.tone = optionalEnum(body, 'tone', TONES, existing.tone);
  if (body.tools !== undefined) patch.tools = validateTools(optionalStringArray(body, 'tools'));
  return withRunCount(store.agents.update(id, patch));
}

function deleteAgent(id) {
  if (!store.agents.remove(id)) throw notFound(`Agent "${id}" not found.`);
  return { deleted: true, id };
}

module.exports = {
  listTemplates, getTemplate, cloneTemplate,
  listAgents, getAgent, createAgent, updateAgent, deleteAgent,
  TONES,
};
