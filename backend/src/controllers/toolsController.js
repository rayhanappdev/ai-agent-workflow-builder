'use strict';

const toolRegistry = require('../services/tools/toolRegistry');
const { sendSuccess } = require('../middleware/errorHandler');

function listTools(req, res) {
  sendSuccess(res, 200, toolRegistry.listTools());
}

function executeTool(req, res, { params, body }) {
  // Accept both { input: {...} } and a flat tool input object.
  const input = body && typeof body.input === 'object' && body.input !== null
    ? body.input
    : body;
  sendSuccess(res, 200, toolRegistry.executeTool(params.id, input));
}

module.exports = { listTools, executeTool };
