import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      provider: 'istanbul',
      exclude: [
        'src/main.ts',
        'src/app/nx-welcome.ts',
        'src/app/app.config.ts',
        'src/app/app.routes.ts',
        '**/*.interfaz.ts',
        '**/*.html',
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 65,
        statements: 80,
      },
      reporter: ['text', 'json', 'json-summary', 'html'],
      reportsDirectory: 'apps/front/coverage/front',
    },
  },
});
