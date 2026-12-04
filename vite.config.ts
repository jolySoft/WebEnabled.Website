import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { configDefaults } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { contentPlugin } from './vite-plugins/content.ts';

export default defineConfig({
  plugins: [
    react(),
    contentPlugin(fileURLToPath(new URL('design_assets/content', import.meta.url))),
  ],
  test: {
    environment: 'jsdom',
    // Playwright runs e2e/ (npm run test:e2e), not Vitest.
    exclude: [...configDefaults.exclude, 'e2e/**'],
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}', 'vite-plugins/**/*.ts'],
      exclude: [
        'src/main.tsx',
        'src/entry-server.ts',
        'src/test/**',
        '**/*.test.{ts,tsx}',
        '**/*.d.ts',
        'vite-plugins/fixtures/**',
      ],
      reporter: ['text', 'json-summary'],
      thresholds: { lines: 80, branches: 80 },
    },
  },
});
