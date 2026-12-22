'use strict';

const { Router } = require('./router');
const agents = require('../controllers/agentsController');
const tools = require('../controllers/toolsController');
const runs = require('../controllers/runsController');
const stats = require('../controllers/statsController');
const { sendSuccess } = require('../middleware/errorHandler');

function createApiRouter() {
  const router = new Router();

  router.get('/api', (req, res) => sendSuccess(res, 200, {
    name: 'AgentDesk BD API',
    version: '1.0.0',
    endpoints: router.list(),
  }));
  router.get('/api/health', stats.health);
  router.get('/api/stats', stats.stats);

  router.get('/api/templates', agents.listTemplates);
  router.post('/api/templates/:id/clone', agents.cloneTemplate);

  router.get('/api/agents', agents.listAgents);
  router.post('/api/agents', agents.createAgent);
  router.get('/api/agents/:id', agents.getAgent);
  router.put('/api/agents/:id', agents.updateAgent);
  router.delete('/api/agents/:id', agents.deleteAgent);
  router.post('/api/agents/:id/runs', runs.createRunForAgent);

  router.get('/api/tools', tools.listTools);
  router.post('/api/tools/:id/execute', tools.executeTool);

  router.get('/api/runs', runs.listRuns);
  router.post('/api/runs', runs.createRun);
  router.get('/api/runs/:id', runs.getRun);
  router.delete('/api/runs/:id', runs.deleteRun);

  return router;
}

module.exports = { createApiRouter };
