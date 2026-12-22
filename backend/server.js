'use strict';

const config = require('./src/config/env');
const { createApp } = require('./src/app');

const server = createApp();

server.listen(config.port, config.host, () => {
  const modeLabel = config.isDemoMode
    ? 'Offline Demo Mode (local tools, no API key)'
    : `Live AI Mode (${config.ai.provider})`;
  console.log('');
  console.log(`  ${config.appName} — AI Agent Workflow Builder`);
  console.log(`  Running at  http://localhost:${config.port}`);
  console.log(`  API docs    http://localhost:${config.port}/api`);
  console.log(`  Mode        ${modeLabel}`);
  console.log('');
});

process.on('SIGINT', () => {
  console.log('\nShutting down…');
  server.close(() => process.exit(0));
});
