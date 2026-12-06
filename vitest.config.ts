import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': import.meta.dirname,
      'server-only': path.resolve(import.meta.dirname, 'tests/stubs/server-only.ts'),
    },
  },
  test: {
    environment: 'node',
    testTimeout: 60_000,
    hookTimeout: 120_000,
    // dummy values for lib/env.ts; integration tests set MONGODB_URI to their in-memory server
    env: {
      PAYLOAD_SECRET: 'test-secret',
      DATABASE_URL: 'mongodb://127.0.0.1:1/unused',
      MONGODB_URI: 'mongodb://127.0.0.1:1/unused',
      BREVO_API_KEY: 'test-key',
      AWS_S3_BUCKET_NAME: 'test-bucket',
      AWS_ACCESS_KEY_ID: 'test-access-key',
      AWS_SECRET_ACCESS_KEY: 'test-secret-key',
      AWS_DEFAULT_REGION: 'auto',
      FRONTEND_URL: 'http://localhost:3000',
    },
  },
})
