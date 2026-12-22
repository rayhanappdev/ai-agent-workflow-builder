'use strict';

const runService = require('../services/runService');
const { sendSuccess } = require('../middleware/errorHandler');

async function createRun(req, res, { body }) {
  sendSuccess(res, 201, await runService.createRun(body));
}

async function createRunForAgent(req, res, { params, body }) {
  sendSuccess(res, 201, await runService.createRun({ ...body, agentId: params.id }));
}

function listRuns(req, res, { query }) {
  sendSuccess(res, 200, runService.listRuns({
    agentId: query.get('agentId') || undefined,
    limit: query.get('limit') || undefined,
  }));
}

function getRun(req, res, { params }) {
  sendSuccess(res, 200, runService.getRun(params.id));
}

function deleteRun(req, res, { params }) {
  sendSuccess(res, 200, runService.deleteRun(params.id));
}

module.exports = { createRun, createRunForAgent, listRuns, getRun, deleteRun };
