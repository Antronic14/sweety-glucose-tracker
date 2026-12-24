import app from './app.js';
import { env } from './config/env.js';
import { disconnectPrisma, prisma } from './config/prisma.js';

async function startServer() {
  try {
    await prisma.$connect();

    const server = app.listen(env.PORT, () => {
      console.log(`Sweety API listening on port ${env.PORT} (${env.NODE_ENV})`);
      console.log(`Configured timezone: ${env.APP_TIMEZONE}`);
    });

    const shutdown = async (signal) => {
      console.log(`Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectPrisma();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('Failed to start Sweety API:', err.message);
    await disconnectPrisma();
    process.exit(1);
  }
}

startServer();
