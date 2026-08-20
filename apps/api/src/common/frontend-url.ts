export function frontendUrl(path: string): string {
  const base = (process.env.FRONTEND_URL || process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')[0]
    .trim()
    .replace(/\/+$/, '');
  return `${base}${path}`;
}
