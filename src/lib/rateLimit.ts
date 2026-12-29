/**
 * A simple limit held in memory. Each server instance counts separately and forgets on restart,
 * so this slows abuse down but doesn't rule it out.
 */
export function createRateLimit(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (key: string, now = Date.now()): boolean => {
    if (hits.size > 5000) hits.clear();
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    const allowed = recent.length < max;
    if (allowed) recent.push(now);
    hits.set(key, recent);
    return allowed;
  };
}
