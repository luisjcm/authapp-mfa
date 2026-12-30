import Fastify, { type FastifyError, type FastifyServerOptions } from 'fastify';
import { authRoutes, type AuthRoutesOptions } from './routes/auth.routes.js';

export function buildApp(options: AuthRoutesOptions & { logger?: FastifyServerOptions['logger'] }) {
  const server = Fastify({ logger: options.logger ?? false });

  // Los detalles de un error quedan en el log; el cliente solo recibe un mensaje genérico.
  server.setErrorHandler((error: FastifyError, request, reply) => {
    const status = error.statusCode ?? 500;
    if (status >= 500) request.log.error(error);
    return reply.status(status).send({
      status: 'error',
      message: status >= 500 ? 'Error interno del servidor' : 'Petición inválida',
    });
  });

  server.get('/api/health', async () => ({ status: 'success' }));
  server.register(authRoutes, { prefix: '/api', config: options.config, now: options.now });

  return server;
}
