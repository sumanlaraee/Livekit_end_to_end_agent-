const cluster = require('node:cluster');
const os = require('node:os');
const fastify = require('fastify')({ logger: true });
const cors = require('@fastify/cors');
const dotenv = require('dotenv');

dotenv.config();

const agentsRoutes = require('./routes/agents');
const callLogsRoutes = require('./routes/callLogs');
const livekitRoutes = require('./routes/livekit');
const { pool } = require('./db');

async function ensureDatabaseSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS call_logs (
      id UUID PRIMARY KEY,
      agent_id UUID,
      room_name TEXT NOT NULL,
      caller TEXT,
      agent_name TEXT,
      direction TEXT,
      duration TEXT,
      outcome TEXT,
      sentiment TEXT,
      transcript TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
  await pool.query(`ALTER TABLE call_logs ADD COLUMN IF NOT EXISTS transcript TEXT`);
}

if (cluster.isPrimary) {
  const numCPUs = os.cpus().length;
  console.log(`Primary ${process.pid} is running`);

  // Fork workers.
  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }

  cluster.on('exit', (worker, code, signal) => {
    console.log(`Worker ${worker.process.pid} died. Restarting...`);
    cluster.fork();
  });
} else {
  const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:3000';

  fastify.register(cors, {
    origin: corsOrigin,
  });

  fastify.get('/health', async () => ({ status: 'ok' }));

  fastify.register(agentsRoutes, { prefix: '/api/v1' });
  fastify.register(callLogsRoutes, { prefix: '/api/v1' });
  fastify.register(livekitRoutes, { prefix: '/api/v1' });

  fastify.setNotFoundHandler((request, reply) => {
    reply.code(404).send({ error: 'Not Found' });
  });

  fastify.setErrorHandler((error, request, reply) => {
    if (error.validation) {
      return reply.code(400).send({
        error: 'Invalid request',
        issues: error.validation
      });
    }
    request.log.error(error);
    const statusCode =
      error.statusCode && error.statusCode >= 400 ? error.statusCode : 500;
    const message = statusCode === 500 ? 'Internal Server Error' : error.message;
    reply.code(statusCode).send({ error: message });
  });

  const start = async () => {
    try {
      await ensureDatabaseSchema();
      const port = Number(process.env.PORT) || 8000;
      await fastify.listen({ port, host: '0.0.0.0' });
      console.log(`Worker ${process.pid} started on port ${port}`);
    } catch (err) {
      fastify.log.error(err);
      process.exit(1);
    }
  };

  process.on('SIGINT', async () => {
    await fastify.close();
    await pool.end();
    process.exit(0);
  });

  start();
}
