# AuthApp MFA

App móvil (Expo) y servidor (Fastify) con acceso en dos pasos: contraseña y código TOTP (RFC 6238).

## Puesta en marcha

Requiere Node 22 o superior y pnpm.

```bash
# Servidor
cd server
pnpm install
pnpm setup-user   # crea .env y muestra la clave para tu app de autenticación
pnpm dev

# App móvil
cd ../mobile
pnpm install
cp .env.example .env   # pon la IP LAN del servidor
pnpm start
```

## Cómo funciona el acceso

| Endpoint | Cuerpo | Respuesta |
| --- | --- | --- |
| `POST /api/auth/login` | `email`, `password` | `challengeToken`, válido 5 minutos |
| `POST /api/auth/verify` | `challengeToken`, `code` | `status: success` |

- La contraseña se guarda como hash scrypt.
- El código solo se acepta junto al `challengeToken` del paso anterior y no se puede reutilizar.
- Cada desafío admite 5 intentos. Con 10 fallos, la IP queda bloqueada 15 minutos.
- El riesgo según el User-Agent se registra en el log. El segundo factor es siempre obligatorio.

## Pruebas

```bash
cd server
pnpm typecheck
pnpm test
```

## Limitaciones

- Un solo usuario; desafíos y bloqueos viven en memoria y se pierden al reiniciar.
- El servidor no emite sesión: la app no protege recursos remotos.
- Usa HTTP en la red local. Para exponerlo fuera, ponlo detrás de HTTPS.
- Las Notas Seguras se guardan sin cifrar y la bóveda muestra datos de ejemplo.
