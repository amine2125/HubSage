import { z } from 'zod';

/**
 * Validated server configuration. Read lazily so that `next build` and unit
 * tests do not require every secret to be present.
 */
const schema = z.object({
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  OPENAI_API_KEY: z.string().min(1),
  OPENAI_CHAT_MODEL: z.string().default('gpt-4o'),
  OPENAI_ANALYSIS_MODEL: z.string().default('gpt-4o-mini'),
  OPENAI_EMBEDDING_MODEL: z.string().default('text-embedding-3-small'),
  NEXTAUTH_SECRET: z.string().min(32, 'NEXTAUTH_SECRET must be at least 32 characters'),
  GITHUB_CLIENT_ID: z.string().min(1),
  GITHUB_CLIENT_SECRET: z.string().min(1),
  /** Token used for webhook-triggered work, when no user token is available. */
  GITHUB_TOKEN: z.string().optional(),
  /** HMAC secret configured on the GitHub webhook. Webhooks are refused while unset. */
  GITHUB_WEBHOOK_SECRET: z.string().min(16).optional(),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

export function env(): Env {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
      throw new Error(`Invalid server configuration:\n${issues}`);
    }
    cached = parsed.data;
  }
  return cached;
}

/**
 * Demo mode serves built-in fixtures instead of Postgres/Redis/OpenAI so the
 * interface can be explored without any infrastructure. Never enabled implicitly.
 */
export function isDemo(): boolean {
  return process.env.HUBSAGE_DEMO === '1';
}
