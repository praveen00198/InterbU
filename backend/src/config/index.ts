import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('5000').transform((val) => parseInt(val, 10)),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  API_PREFIX: z.string().default('/api/v1'),

  JWT_SECRET: z.string().default('development_jwt_secret_must_be_overridden_in_production_min_32_chars'),
  JWT_ACCESS_EXPIRY: z.string().default('15m'),
  JWT_REFRESH_EXPIRY: z.string().default('7d'),

  // Support both MONGO_URI and legacy MONGODB_URI
  MONGO_URI: z.string().optional(),
  MONGODB_URI: z.string().default('mongodb://localhost:27017/interviewgenai'),

  // Local LLM via Ollama (100% offline default)
  AI_PROVIDER: z.enum(['ollama', 'mock', 'gemini']).default('ollama'),
  LLM_URL: z.string().default('http://localhost:11434'),
  MODEL_NAME: z.string().default('llama3'),
  LLM_TIMEOUT_MS: z.string().default('60000').transform((val) => parseInt(val, 10)),
  LLM_FALLBACK_TO_MOCK: z.string().default('true').transform((val) => val !== 'false'),
  DEFAULT_MAIN_QUESTIONS: z.string().default('8').transform((val) => parseInt(val, 10)),

  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-2.5-flash'),

  PLATFORM_A_SECRET: z.string().default('platform_a_shared_secret_key_development_32_chars'),
  PLATFORM_A_WEBHOOK_SECRET: z.string().default('platform_a_webhook_secret_key_development_32_chars'),
  PLATFORM_A_WEBHOOK_URL: z.string().default('http://localhost:4000/api/webhooks/interview-completed'),

  SANDBOX_TIMEOUT_MS: z.string().default('5000').transform((val) => parseInt(val, 10)),
  SANDBOX_MAX_MEMORY_MB: z.string().default('128').transform((val) => parseInt(val, 10)),
  SANDBOX_MAX_OUTPUT_KB: z.string().default('64').transform((val) => parseInt(val, 10)),

  STORAGE_LOCAL_DIR: z.string().default('./storage/uploads'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.format());
  throw new Error('Invalid environment configuration');
}

export const config = {
  ...parsed.data,
  MONGODB_URI: parsed.data.MONGO_URI || parsed.data.MONGODB_URI,
};
export type Config = typeof config;
