const { Client } = require('pg');
const dotenv = require('dotenv');
const path = require('path');

// Load .env from backend root
dotenv.config({ path: path.resolve(__dirname, '../.env'), override: true });

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error(' DATABASE_URL not set in .env');
  process.exit(1);
}

// Parse the DATABASE_URL to get connection details
let dbName, adminDbUrl;

try {
  const url = new URL(databaseUrl);
  dbName = url.pathname.slice(1); // Remove leading slash
  adminDbUrl = databaseUrl.replace(`/${dbName}`, '/postgres');
} catch (e) {
  // Fallback for non-standard URLs
  const match = databaseUrl.match(/\/([^/?#]+)(?:[?#]|$)/);
  if (!match) {
    console.error(' Invalid DATABASE_URL format');
    process.exit(1);
  }
  dbName = match[1];
  adminDbUrl = databaseUrl.replace(`/${dbName}`, '/postgres');
}

async function createDatabase() {
  const client = new Client({ connectionString: adminDbUrl });

  try {
    await client.connect();
    console.log(' Connected to PostgreSQL admin database');

    // Check if database exists
    const res = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    if (res.rows.length > 0) {
      console.log(` Database '${dbName}' already exists`);
    } else {
      await client.query(`CREATE DATABASE ${dbName}`);
      console.log(` Database '${dbName}' created successfully`);
    }
  } catch (error) {
    console.error(' Failed to create database:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

createDatabase();