export interface Config {
  email: string;
  passwordHash: string;
  totpSecret: string;
}

/** Lee las credenciales del entorno. El servidor no arranca si falta alguna. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const read = (name: string): string => {
    const value = env[name]?.trim();
    if (!value) throw new Error(`Falta ${name}. Ejecuta "pnpm setup-user" para crear el archivo .env.`);
    return value;
  };

  return {
    email: read('AUTH_EMAIL').toLowerCase(),
    passwordHash: read('AUTH_PASSWORD_HASH'),
    totpSecret: read('AUTH_TOTP_SECRET'),
  };
}
