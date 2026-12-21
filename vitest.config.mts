import {defineConfig} from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['lcov', 'text-summary'],
      // Raise the floor as coverage grows. Do not lower it to merge a change.
      thresholds: {
        lines: 63,
        statements: 60,
      },
    },
  },
});
