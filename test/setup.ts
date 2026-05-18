import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock env variables
process.env.DATABASE_URL = 'postgres://user:pass@localhost:5432/db';
process.env.REDIS_URL = 'redis://localhost:6379';
process.env.OPENAI_API_KEY = 'sk-mock';
