import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  /* Vitest = test runner with the same commands as Jest (describe / it / expect) */
  test: {
    environment: 'jsdom',
    globals: false,
  },
});
