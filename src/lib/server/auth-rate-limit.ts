import 'server-only';

type LimitState = { count: number; resetAt: number };
const attempts = new Map<string, LimitState>();
const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 5;

export function consumeAuthAttempt(key: string) {
  const now = Date.now();
  if (attempts.size > 2_000) {
    for (const [storedKey, state] of attempts) if (state.resetAt <= now) attempts.delete(storedKey);
  }

  const state = attempts.get(key);
  if (!state || state.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (state.count >= MAX_ATTEMPTS) {
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((state.resetAt - now) / 1000)) };
  }

  state.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
