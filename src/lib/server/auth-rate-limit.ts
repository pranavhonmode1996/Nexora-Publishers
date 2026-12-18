import 'server-only';

type LimitState = { count: number; resetAt: number };
const attempts = new Map<string, LimitState>();
export function consumeAuthAttempt(key: string, maxAttempts = 5, windowMs = 60_000) {
  const now = Date.now();
  if (attempts.size > 2_000) {
    for (const [storedKey, state] of attempts) if (state.resetAt <= now) attempts.delete(storedKey);
  }

  const state = attempts.get(key);
  if (!state || state.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (state.count >= maxAttempts) {
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((state.resetAt - now) / 1000)) };
  }

  state.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
