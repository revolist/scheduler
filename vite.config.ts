import { defineConfig, transformWithOxc } from 'vite';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import angular from '@analogjs/vite-plugin-angular';
import react from '@vitejs/plugin-react';
import vue from '@vitejs/plugin-vue';

const require = createRequire(import.meta.url);
let hasPdfJs = false;
try {
  require.resolve('pdfjs-dist/build/pdf.mjs');
  hasPdfJs = true;
} catch {
  // PDF viewing is an optional UI feature; Scheduler does not require it.
}

export default defineConfig(({ mode }) => ({
  base: './',
  build: {
    rollupOptions: { external: hasPdfJs ? [] : [/^pdfjs-dist(?:\/|$)/] },
  },
  resolve: {
    alias: {
      ...(mode === 'test'
        ? {
            '@revolist/revogrid-column-date': fileURLToPath(
              new URL('./tests/revogrid-column-date.stub.ts', import.meta.url),
            ),
          }
        : {}),
    },
    ...(mode === 'angular' ? { mainFields: ['module'] } : {}),
  },
  plugins: [
    ...(mode === 'angular'
      ? [
          {
            name: 'angular-build-tsx',
            enforce: 'pre' as const,
            transform: (code: string, id: string) =>
              /\.tsx(?:\?|$)/.test(id)
                ? transformWithOxc(code, id, {
                    lang: 'tsx',
                    jsx: { runtime: 'automatic' },
                  })
                : undefined,
          },
          angular(),
        ]
      : []),
    react(),
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) =>
            tag.startsWith('revo-') || tag.startsWith('revogr-'),
        },
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.ts'],
    exclude: ['tests/e2e/**'],
    server: { deps: { inline: true } },
  },
}));
