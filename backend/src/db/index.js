
// Get connection pool tool from postGresql library
const { Pool } = require('pg');

// “Get the database address from the environment settings
const connectionString = process.env.DATABASE_URL;

// set Database URL in env file, for example: DATABASE_URL=postgresql://user:password@localhost:5432/mydatabase
if (!connectionString) {
  throw new Error('Set DATABASE_URL in env file.');
}

// creates a new connection pool with the specified configuration
const pool = new Pool({
  connectionString,
  max: Number(process.env.PG_POOL_MAX) || 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

// Whenever there’s a problem with the connection pool (e.g., a connection error), it will log the error to the console. 
pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error', err);
});

module.exports = { pool };
