const { AccessToken } = require('livekit-server-sdk');

const TokenRequestSchema = {
  type: 'object',
  required: ['agentId'],
  properties: {
    agentId: { type: 'string' }
  }
};

module.exports = async function livekitRoutes(fastify) {
  fastify.post(
    '/livekit/token',
    { schema: { body: TokenRequestSchema } },
    async (request, reply) => {
      try {
        const { agentId } = request.body;

        const apiKey = process.env.LIVEKIT_API_KEY;
        const apiSecret = process.env.LIVEKIT_API_SECRET;

        if (!apiKey || !apiSecret) {
          throw new Error('LiveKit API key or secret not configured');
        }

        const roomName = `${agentId}-${Date.now()}`;
        const identity = `user_${Math.random().toString(36).substring(7)}`;

        const token = new AccessToken(apiKey, apiSecret, {
          identity,
        });

        token.addGrant({
          roomJoin: true,
          room: roomName,
          canPublish: true,
          canSubscribe: true,
        });

        return reply.send({
          token: await token.toJwt(),
          // Browser needs wss:// (TLS) — worker uses ws:// internally
          url: process.env.LIVEKIT_PUBLIC_URL || 'wss://ikit.arcsip.io'
        });
      } catch (error) {
        request.log.error(error);
        return reply.code(500).send({
          error: 'Failed to generate token',
          message: error.message
        });
      }
    }
  );
};
