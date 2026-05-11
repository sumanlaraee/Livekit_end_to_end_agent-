const { randomUUID } = require('crypto');
// const { pool } = require('..');
const { pool } = require('../db');
const AgentConfigSchema = {
  type: 'object',
  required: ['name'],
  properties: {
    name: { type: 'string', minLength: 1 },
    identity: {
      type: 'object',
      properties: {
        name: { type: 'string', default: 'Agent' },
        system_prompt: { type: 'string', default: '' },
        language: { type: 'string', default: 'en-US' }
      },
      additionalProperties: true,
      default: {}
    },
    llm: {
      type: 'object',
      properties: {
        provider: { type: 'string', enum: ['openrouter', 'groq', 'openai'], default: 'groq' },
        model: { type: 'string', default: 'llama-3.1-8b-instant' },
        temperature: { type: 'number', default: 0.7 }
      },
      additionalProperties: true,
      default: {}
    },
    stt: {
      type: 'object',
      properties: {
        provider: { type: 'string', enum: ['deepgram', 'local', 'openai'], default: 'deepgram' },
        model: { type: 'string', default: 'nova-3' }
      },
      additionalProperties: true,
      default: {}
    },
    tts: {
      type: 'object',
      properties: {
        provider: { type: 'string', enum: ['cartesia', 'local', 'openai'], default: 'cartesia' },
        voice_id: { type: 'string', default: '' },
        model: { type: 'string', default: 'sonic-3' },
        speed: { type: 'number', default: 1.0 }
      },
      additionalProperties: true,
      default: {}
    },
    tools: { type: 'object', additionalProperties: true, default: {} },
    guardrails: { type: 'object', additionalProperties: true, default: {} },
    knowledge_base: { type: 'object', additionalProperties: true, default: {} }
  },
  additionalProperties: true
};

const AgentCreateSchema = {
  body: {
    type: 'object',
    required: ['config'],
    properties: {
      id: { type: 'string', format: 'uuid' },
      config: AgentConfigSchema
    }
  }
};

const AgentUpdateSchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' }
    }
  },
  body: {
    type: 'object',
    required: ['config'],
    properties: {
      config: AgentConfigSchema
    }
  }
};

const AgentIdSchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' }
    }
  }
};

const AgentListSchema = {
  querystring: {
    type: 'object',
    properties: {
      limit: { type: 'integer', minimum: 1, maximum: 100, default: 50 },
      offset: { type: 'integer', minimum: 0, default: 0 }
    }
  }
};

const normalizeConfig = (config) => {
  if (typeof config === 'string') {
    try {
      return JSON.parse(config);
    } catch {
      return null;
    }
  }
  return config ?? null;
};

module.exports = async function agentsRoutes(fastify) {
  fastify.get('/agents', { schema: AgentListSchema }, async (request) => {
    const { limit, offset } = request.query;
    const { rows } = await pool.query(
      'SELECT id, name, created_at FROM agents ORDER BY created_at DESC LIMIT $1 OFFSET $2',
      [limit, offset]
    );

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      created_at: row.created_at ? row.created_at.toISOString() : null,
    }));
  });

  fastify.post('/agents', { schema: AgentCreateSchema }, async (request, reply) => {
    const agentId = request.body.id || randomUUID();
    const config = request.body.config;

    await pool.query(
      'INSERT INTO agents (id, name, config) VALUES ($1, $2, $3)',
      [agentId, config.name, JSON.stringify(config)],
    );

    reply.code(201).send({ id: agentId, status: 'created' });
  });

  fastify.get('/agents/:id', { schema: AgentIdSchema }, async (request, reply) => {
    const { id } = request.params;
    const { rows } = await pool.query(
      'SELECT id, name, config, created_at FROM agents WHERE id = $1',
      [id],
    );

    if (rows.length === 0) {
      return reply.code(404).send({ error: 'Agent not found' });
    }

    const row = rows[0];
    return {
      id: row.id,
      name: row.name,
      config: normalizeConfig(row.config),
      created_at: row.created_at ? row.created_at.toISOString() : null,
    };
  });

  fastify.put('/agents/:id', { schema: AgentUpdateSchema }, async (request, reply) => {
    const { id } = request.params;
    const config = request.body.config;

    const { rows } = await pool.query(
      'UPDATE agents SET name = $1, config = $2 WHERE id = $3 RETURNING id',
      [config.name, JSON.stringify(config), id],
    );

    if (rows.length === 0) {
      return reply.code(404).send({ error: 'Agent not found' });
    }

    return { id: rows[0].id, status: 'updated' };
  });

  fastify.delete('/agents/:id', { schema: AgentIdSchema }, async (request, reply) => {
    const { id } = request.params;
    const { rows } = await pool.query(
      'DELETE FROM agents WHERE id = $1 RETURNING id',
      [id],
    );

    if (rows.length === 0) {
      return reply.code(404).send({ error: 'Agent not found' });
    }

    return { id: rows[0].id, status: 'deleted' };
  });
};
