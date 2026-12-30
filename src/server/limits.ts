// Rate limits: a token bucket per connection and a sliding window per key (IP).
export function tokenBucket(rate: number, burst: number) {
  let tokens = burst;
  let last: number | null = null;
  return {
    take(now: number): boolean {
      if (last !== null) tokens = Math.min(burst, tokens + ((now - last) / 1000) * rate);
      last = now;
      if (tokens < 1) return false;
      tokens -= 1;
      return true;
    },
  };
}

export function windowLimit(limit: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return {
    hit(key: string, now: number): boolean {
      const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      if (recent.length >= limit) { hits.set(key, recent); return false; }
      recent.push(now);
      hits.set(key, recent);
      return true;
    },
    sweep(now: number): void {
      for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
    },
  };
}
