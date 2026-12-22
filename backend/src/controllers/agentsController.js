'use strict';

const agentService = require('../services/agentService');
const { sendSuccess } = require('../middleware/errorHandler');

function listTemplates(req, res) {
  sendSuccess(res, 200, agentService.listTemplates());
}

function cloneTemplate(req, res, { params, body }) {
  sendSuccess(res, 201, agentService.cloneTemplate(params.id, body));
}

function listAgents(req, res) {
  sendSuccess(res, 200, agentService.listAgents());
}

function getAgent(req, res, { params }) {
  sendSuccess(res, 200, agentService.getAgent(params.id));
}

function createAgent(req, res, { body }) {
  sendSuccess(res, 201, agentService.createAgent(body));
}

function updateAgent(req, res, { params, body }) {
  sendSuccess(res, 200, agentService.updateAgent(params.id, body));
}

function deleteAgent(req, res, { params }) {
  sendSuccess(res, 200, agentService.deleteAgent(params.id));
}

module.exports = {
  listTemplates, cloneTemplate,
  listAgents, getAgent, createAgent, updateAgent, deleteAgent,
};
