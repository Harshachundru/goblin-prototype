import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative paths, so the build works under any GitHub or GitLab Pages address.
  base: './',
  plugins: [react()],
});
