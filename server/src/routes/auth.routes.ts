import { randomBytes } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type { Config } from '../config.js';
import { FailureLimiter } from '../auth/limiter.js';
import { verifyPassword } from '../auth/password.js';
import { evaluateRisk } from '../auth/risk.js';
import { matchTotpCounter } from '../utils/totp.js';

const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const MAX_CODE_ATTEMPTS = 5;
const MAX_FAILURES = 10;
const FAILURE_WINDOW_MS = 15 * 60 * 1000;

interface Challenge {
  expiresAt: number;
  attempts: number;
}

export interface AuthRoutesOptions {
  config: Config;
  now?: () => number;
}

const text = (maxLength: number) => ({ type: 'string', minLength: 1, maxLength });

export async function authRoutes(server: FastifyInstance, { config, now = Date.now }: AuthRoutesOptions) {
  const challenges = new Map<string, Challenge>();
  const failures = new FailureLimiter(MAX_FAILURES, FAILURE_WINDOW_MS, now);
  let lastUsedCounter = 0;

  const tooMany = { status: 'error', message: 'Demasiados intentos. Espera unos minutos.' };

  server.post<{ Body: { email: string; password: string } }>(
    '/auth/login',
    {
      schema: {
        body: {
          type: 'object',
          required: ['email', 'password'],
          properties: { email: text(254), password: text(128) },
        },
      },
    },
    async (request, reply) => {
      if (failures.isBlocked(request.ip)) return reply.status(429).send(tooMany);

      const { email, password } = request.body;
      // La contraseña se comprueba siempre, para no revelar por tiempo si el correo existe.
      const passwordOk = await verifyPassword(password, config.passwordHash);

      if (!passwordOk || email.trim().toLowerCase() !== config.email) {
        failures.fail(request.ip);
        return reply.status(401).send({ status: 'error', message: 'Credenciales inválidas' });
      }

      request.log.info({ risk: evaluateRisk(request.headers['user-agent'] ?? '') }, 'Contraseña correcta');

      for (const [token, challenge] of challenges) {
        if (challenge.expiresAt <= now()) challenges.delete(token);
      }
      const challengeToken = randomBytes(32).toString('hex');
      challenges.set(challengeToken, { expiresAt: now() + CHALLENGE_TTL_MS, attempts: 0 });

      return { status: 'success', challengeToken };
    },
  );

  server.post<{ Body: { challengeToken: string; code: string } }>(
    '/auth/verify',
    {
      schema: {
        body: {
          type: 'object',
          required: ['challengeToken', 'code'],
          properties: { challengeToken: text(64), code: { type: 'string', pattern: '^[0-9]{6}$' } },
        },
      },
    },
    async (request, reply) => {
      if (failures.isBlocked(request.ip)) return reply.status(429).send(tooMany);

      const { challengeToken, code } = request.body;
      const challenge = challenges.get(challengeToken);

      if (!challenge || challenge.expiresAt <= now()) {
        challenges.delete(challengeToken);
        return reply.status(401).send({ status: 'error', message: 'La sesión expiró. Inicia sesión de nuevo.' });
      }

      const counter = matchTotpCounter(code, { secret: config.totpSecret, timestamp: now() });

      if (counter === null || counter <= lastUsedCounter) {
        failures.fail(request.ip);
        challenge.attempts += 1;
        if (challenge.attempts >= MAX_CODE_ATTEMPTS) challenges.delete(challengeToken);
        return reply.status(401).send({ status: 'error', message: 'Código inválido o ya usado' });
      }

      lastUsedCounter = counter;
      challenges.delete(challengeToken);
      failures.reset(request.ip);
      return { status: 'success' };
    },
  );
}
