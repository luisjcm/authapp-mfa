import { buildApp } from './app.js';
import { loadConfig } from './config.js';

const server = buildApp({ config: loadConfig(), logger: true });

try {
  // 0.0.0.0 permite que el teléfono llegue al servidor desde la red local.
  await server.listen({ port: Number(process.env.PORT) || 3000, host: '0.0.0.0' });
} catch (error) {
  server.log.error(error);
  process.exit(1);
}
