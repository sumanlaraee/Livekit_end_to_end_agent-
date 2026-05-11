
// Get the tool that makes random unique IDs
const { randomUUID } = require('crypto');

// Get the database connection pool from the db.js file
const { pool } = require('../db');

// schema for listing call logs with two optional query parameters: limit and offset
const CallLogListSchema = {
  querystring: {
    type: 'object',
    properties: {
      limit: { type: 'integer', minimum: 1, maximum: 100, default: 50 },
      offset: { type: 'integer', minimum: 0, default: 0 }
    }
  }
};

//schema for single call log id , id must be provided. 
const CallLogIdSchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' }
    }
  }
};

const CallLogCreateSchema = {
  body: {
    type: 'object',
    properties: {
      id: { type: 'string', format: 'uuid' },
      agent_id: { type: 'string', format: 'uuid' },
      room_name: { type: 'string' },
      caller: { type: 'string' },
      agent_name: { type: 'string' },
      direction: { type: 'string' },
      duration: { type: 'string' },
      outcome: { type: 'string' },
      sentiment: { type: 'string' },
      transcript: { type: 'string' }
    },
    additionalProperties: false
  }
};

const TranscriptSchema = {
  body: {
    type: 'object',
    properties: {
      transcript: { type: 'string' },
      append: { type: 'boolean', default: true }
    },
    required: ['transcript'],
    additionalProperties: false
  }
};

module.exports = async function callLogsRoutes(fastify) {
  fastify.get('/call-logs', { schema: CallLogListSchema }, async (request) => {
    const { limit, offset } = request.query;
    const { rows } = await pool.query(
      `SELECT id, caller, agent_name AS agent, direction, duration, outcome, sentiment, created_at, transcript IS NOT NULL AS has_transcript
       FROM call_logs
       ORDER BY created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    return rows.map((row) => ({
      id: row.id,
      caller: row.caller || 'Unknown',
      agent: row.agent || 'Unknown',
      direction: row.direction || 'Inbound',
      duration: row.duration || '0m 0s',
      outcome: row.outcome || 'Unknown',
      sentiment: row.sentiment || 'Neutral',
      dateTime: row.created_at ? row.created_at.toISOString() : null,
      hasTranscript: row.has_transcript,
    }));
  });

  fastify.post('/call-logs', { schema: CallLogCreateSchema }, async (request, reply) => {
    const id = request.body.id || randomUUID();
    const {
      agent_id,
      room_name,
      caller,
      agent_name,
      direction,
      duration,
      outcome,
      sentiment,
      transcript,
    } = request.body;

    await pool.query(
      `INSERT INTO call_logs (id, agent_id, room_name, caller, agent_name, direction, duration, outcome, sentiment, transcript)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [id, agent_id, room_name, caller, agent_name, direction, duration, outcome, sentiment, transcript || '']
    );

    reply.code(201).send({ id, status: 'created' });
  });

  fastify.put('/call-logs/:id/transcript', { schema: { params: CallLogIdSchema.params, body: TranscriptSchema.body } }, async (request, reply) => {
    const { id } = request.params;
    const { transcript, append } = request.body;

    const query = append
      ? `UPDATE call_logs SET transcript = CASE WHEN transcript IS NULL OR transcript = '' THEN $1 ELSE transcript || E'\n' || $1 END, updated_at = NOW() WHERE id = $2 RETURNING id`
      : `UPDATE call_logs SET transcript = $1, updated_at = NOW() WHERE id = $2 RETURNING id`;

    const { rows } = await pool.query(query, [transcript, id]);

    if (rows.length === 0) {
      return reply.code(404).send({ error: 'Call log not found' });
    }

    return { id: rows[0].id, status: 'updated' };
  });

  fastify.get('/call-logs/:id/transcript', { schema: { params: CallLogIdSchema.params, querystring: { type: 'object', properties: { download: { type: 'boolean' } } } } }, async (request, reply) => {
    const { id } = request.params;
    const download = request.query.download === true || request.query.download === 'true';

    const { rows } = await pool.query('SELECT transcript FROM call_logs WHERE id = $1', [id]);
    if (rows.length === 0) {
      return reply.code(404).send({ error: 'Transcript not found' });
    }

    const transcript = rows[0].transcript || '';
    if (download) {
      reply.header('Content-Type', 'text/plain; charset=utf-8');
      reply.header('Content-Disposition', `attachment; filename="transcript-${id}.txt"`);
      return transcript;
    }

    return { id, transcript };
  });
};
