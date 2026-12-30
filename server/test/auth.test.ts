import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';
import { buildApp } from '../src/app.js';
import { hashPassword } from '../src/auth/password.js';
import type { Config } from '../src/config.js';
import { generateTotpCode, generateTotpSecret } from '../src/utils/totp.js';

const password = 'una-clave-de-prueba';
let config: Config;

before(async () => {
  config = { email: 'ana@example.com', passwordHash: await hashPassword(password), totpSecret: generateTotpSecret() };
});

function setup() {
  const clock = { time: 1_800_000_000_000 };
  const app = buildApp({ config, now: () => clock.time });
  const login = (body: object = { email: config.email, password }) =>
    app.inject({ method: 'POST', url: '/api/auth/login', payload: body });
  const verify = (challengeToken: string, code: string) =>
    app.inject({ method: 'POST', url: '/api/auth/verify', payload: { challengeToken, code } });
  const token = async (): Promise<string> => (await login()).json().challengeToken;
  const goodCode = () => generateTotpCode({ secret: config.totpSecret, timestamp: clock.time });
  const badCode = () => {
    const valid = [-30_000, 0, 30_000].map((d) =>
      generateTotpCode({ secret: config.totpSecret, timestamp: clock.time + d }));
    return ['000000', '111111', '222222', '333333'].find((c) => !valid.includes(c))!;
  };
  return { clock, login, verify, token, goodCode, badCode };
}

describe('acceso', () => {
  test('rechaza contraseña o correo incorrectos', async () => {
    const { login } = setup();
    assert.equal((await login({ email: config.email, password: 'otra' })).statusCode, 401);
    assert.equal((await login({ email: 'x@example.com', password })).statusCode, 401);
  });

  test('rechaza cuerpos inválidos sin filtrar detalles', async () => {
    const { login } = setup();
    const res = await login({ email: 5 });
    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.json(), { status: 'error', message: 'Petición inválida' });
  });

  test('completa el acceso con contraseña y código', async () => {
    const { token, verify, goodCode } = setup();
    assert.equal((await verify(await token(), goodCode())).statusCode, 200);
  });

  test('no acepta un código sin haber pasado por la contraseña', async () => {
    const { verify, goodCode } = setup();
    assert.equal((await verify('a'.repeat(64), goodCode())).statusCode, 401);
  });

  test('rechaza un código incorrecto', async () => {
    const { token, verify, badCode } = setup();
    assert.equal((await verify(await token(), badCode())).statusCode, 401);
  });

  test('no permite reutilizar un código', async () => {
    const { token, verify, goodCode } = setup();
    const code = goodCode();
    assert.equal((await verify(await token(), code)).statusCode, 200);
    assert.equal((await verify(await token(), code)).statusCode, 401);
  });

  test('el desafío expira a los 5 minutos', async () => {
    const { clock, token, verify, goodCode } = setup();
    const challenge = await token();
    clock.time += 5 * 60 * 1000;
    assert.equal((await verify(challenge, goodCode())).statusCode, 401);
  });

  test('anula el desafío tras 5 códigos fallidos', async () => {
    const { token, verify, goodCode, badCode } = setup();
    const challenge = await token();
    for (let i = 0; i < 5; i++) await verify(challenge, badCode());
    assert.equal((await verify(challenge, goodCode())).statusCode, 401);
  });

  test('bloquea la IP tras 10 fallos y la libera al pasar la ventana', async () => {
    const { clock, login } = setup();
    for (let i = 0; i < 10; i++) await login({ email: config.email, password: 'mala' });
    assert.equal((await login()).statusCode, 429);
    clock.time += 15 * 60 * 1000;
    assert.equal((await login()).statusCode, 200);
  });
});
