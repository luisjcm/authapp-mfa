// Crea el archivo .env con el usuario, la contraseña (como hash) y el secreto TOTP.
import { existsSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { hashPassword } from '../src/auth/password.js';
import { generateTotpSecret } from '../src/utils/totp.js';

if (existsSync('.env')) {
  console.error('Ya existe .env. Bórralo si quieres crear un usuario nuevo.');
  process.exit(1);
}

let muted = false;
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!muted) process.stdout.write(chunk);
    done();
  },
});
const rl = createInterface({ input: process.stdin, output, terminal: true });

const email = (await rl.question('Correo: ')).trim().toLowerCase();
process.stdout.write('Contraseña (mínimo 12 caracteres, no se muestra): ');
muted = true;
const password = await rl.question('');
muted = false;
rl.close();
process.stdout.write('\n');

if (!email.includes('@') || password.length < 12 || password.length > 128) {
  console.error('Correo inválido o contraseña fuera de 12 a 128 caracteres.');
  process.exit(1);
}

const secret = generateTotpSecret();
writeFileSync(
  '.env',
  `AUTH_EMAIL=${email}\nAUTH_PASSWORD_HASH=${await hashPassword(password)}\nAUTH_TOTP_SECRET=${secret}\nPORT=3000\n`,
  { mode: 0o600 },
);

console.log('\n.env creado. Agrega esta clave en tu app de autenticación (no la compartas):');
console.log(`  ${secret}`);
console.log(`  otpauth://totp/AuthApp:${encodeURIComponent(email)}?secret=${secret}&issuer=AuthApp`);
