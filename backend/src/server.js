const app = require('./app');
const env = require('./config/env');
const { disconnectDatabase } = require('./config/database');

const server = app.listen(env.PORT, () => {
  console.log(`FoodOrder backend running on port ${env.PORT} (${env.NODE_ENV})`);
});

async function shutdown(signal) {
  console.log(`Received ${signal}. Closing server gracefully...`);
  server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
