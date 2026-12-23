/**
 * Resolves the Clinic NestJS API base URL for both browser and server components.
 * Falls back to localhost:5000 during local development.
 */
export function getApiBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.API_URL ||
    'http://localhost:5000';
  return raw.replace(/\/+$/, '');
}
