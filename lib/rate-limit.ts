import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

/**
 * One limiter per sensitive action, keyed by "action:identifier" (identifier
 * is usually the client IP, sometimes combined with the submitted email so a
 * single IP can't be used to hammer one specific account).
 */
const limiters = {
  login: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "60 s"),
    prefix: "ratelimit:login",
  }),
  register: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(3, "10 m"),
    prefix: "ratelimit:register",
  }),
  "forgot-password": new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(3, "10 m"),
    prefix: "ratelimit:forgot-password",
  }),
  "mfa-verify": new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "60 s"),
    prefix: "ratelimit:mfa-verify",
  }),
} as const;

export type RateLimitAction = keyof typeof limiters;

export async function checkRateLimit(action: RateLimitAction, identifier: string) {
  const { success, remaining, reset } = await limiters[action].limit(identifier);
  return { success, remaining, reset };
}
