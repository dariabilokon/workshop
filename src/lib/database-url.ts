/**
 * Neon інколи додає `channel_binding=require` — з `pg` це може ламати з'єднання.
 * Прибираємо параметр, зберігаючи решту рядка.
 */
export function normalizeDatabaseUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return trimmed;
  try {
    const u = new URL(trimmed);
    u.searchParams.delete("channel_binding");
    return u.toString();
  } catch {
    return trimmed;
  }
}

export function looksLikeLocalhostTemplate(url: string): boolean {
  return /localhost|127\.0\.0\.1/.test(url);
}
