const { checkDatabaseHealth } = require('../config/database');
const env = require('../config/env');

async function getHealthStatus() {
  const dbHealth = await checkDatabaseHealth();

  return {
    service: 'foodorder-backend',
    status: dbHealth.connected ? 'ok' : 'degraded',
    environment: env.NODE_ENV,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: dbHealth.connected ? 'connected' : 'disconnected',
  };
}

module.exports = {
  getHealthStatus,
};
