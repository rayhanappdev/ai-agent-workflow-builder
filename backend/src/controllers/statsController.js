'use strict';

const config = require('../config/env');
const statsService = require('../services/statsService');
const aiProvider = require('../services/aiProvider');
const { sendSuccess } = require('../middleware/errorHandler');

function health(req, res) {
  sendSuccess(res, 200, {
    status: 'ok',
    app: config.appName,
    mode: aiProvider.mode(),
    provider: aiProvider.providerName(),
    demoMode: config.isDemoMode,
    timezone: config.timezone,
    time: new Date().toISOString(),
  });
}

function stats(req, res) {
  sendSuccess(res, 200, statsService.getStats());
}

module.exports = { health, stats };
