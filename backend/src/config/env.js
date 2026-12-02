import dotenv from 'dotenv';

dotenv.config();

/**
 * Centralized environment configuration loaded from .env.
 * Keeps all local runtime settings (port, MongoDB URI, Ollama URL, model name) in one place.
 */
export const env = {
  PORT: parseInt(process.env.PORT || '5000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',
  MONGO_URI: process.env.MONGO_URI || 'mongodb://localhost:27017/interviewgenai',
  LLM_URL: (process.env.LLM_URL || 'http://localhost:11434').replace(/\/+$/, ''),
  MODEL_NAME: process.env.MODEL_NAME || 'llama3',
  LLM_TIMEOUT_MS: parseInt(process.env.LLM_TIMEOUT_MS || '60000', 10),
  MAX_MAIN_QUESTIONS: parseInt(process.env.MAX_MAIN_QUESTIONS || '8', 10),
  USE_MOCK_LLM: process.env.USE_MOCK_LLM === 'true',
};
