'use strict';

const { store } = require('../models/store');
const toolRegistry = require('./tools/toolRegistry');
const aiProvider = require('./aiProvider');

/** Dashboard statistics, computed live from the store. */
function getStats() {
  const agents = store.agents.all();
  const runs = store.runs.all();
  const completed = runs.filter((r) => r.status === 'completed').length;
  const partial = runs.filter((r) => r.status === 'partial').length;
  const failed = runs.filter((r) => r.status === 'failed').length;

  const toolUsage = new Map(toolRegistry.allToolIds().map((id) => [id, 0]));
  let totalSteps = 0;
  for (const run of runs) {
    for (const step of run.steps || []) {
      totalSteps += 1;
      if (toolUsage.has(step.toolId)) toolUsage.set(step.toolId, toolUsage.get(step.toolId) + 1);
    }
  }
  const popularTools = toolRegistry.listTools()
    .map((tool) => ({ toolId: tool.id, name: tool.name, count: toolUsage.get(tool.id) || 0 }))
    .sort((a, b) => b.count - a.count);

  const agentUsage = new Map();
  for (const run of runs) agentUsage.set(run.agentId, (agentUsage.get(run.agentId) || 0) + 1);
  const topAgents = [...agentUsage.entries()]
    .map(([agentId, count]) => ({
      agentId,
      name: (store.agents.get(agentId) || store.templates.get(agentId) || {}).name || 'Deleted agent',
      count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const avgDurationMs = runs.length
    ? Math.round(runs.reduce((sum, r) => sum + (r.durationMs || 0), 0) / runs.length)
    : 0;

  return {
    mode: aiProvider.mode(),
    provider: aiProvider.providerName(),
    totalAgents: agents.length,
    totalTemplates: store.templates.count(),
    totalTools: toolRegistry.allToolIds().length,
    totalRuns: runs.length,
    completedRuns: completed,
    partialRuns: partial,
    failedRuns: failed,
    successRate: runs.length ? Math.round((completed / runs.length) * 100) : 100,
    totalSteps,
    avgDurationMs,
    popularTools,
    topAgents,
    recentRuns: [...runs]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5)
      .map((r) => ({
        id: r.id, agentName: r.agentName, goal: r.goal, status: r.status,
        durationMs: r.durationMs, createdAt: r.createdAt,
      })),
  };
}

module.exports = { getStats };
