// mobile/src/api/auth.ts

// La URL del servidor se define en mobile/.env (ver .env.example).
// En un teléfono físico usa la IP LAN de tu máquina, no localhost.
const API_URL = process.env.EXPO_PUBLIC_API_URL;

interface ErrorResponse {
  message?: string;
}

export interface LoginResponse {
  challengeToken: string;
}

async function post<T>(path: string, body: Record<string, string>): Promise<T> {
  if (!API_URL) throw new Error('Falta EXPO_PUBLIC_API_URL en mobile/.env');

  const response = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const error = (await response.json().catch(() => ({}))) as ErrorResponse;
    throw new Error(error.message || 'Error al conectar con el servidor');
  }

  return (await response.json()) as T;
}

export const loginRequest = (email: string, password: string) =>
  post<LoginResponse>('/auth/login', { email, password });

export const verifyRequest = (challengeToken: string, code: string) =>
  post<{ status: 'success' }>('/auth/verify', { challengeToken, code });
