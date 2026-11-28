import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { cloudflare } from '@cloudflare/vite-plugin';

export default defineConfig({
  plugins: [react(), cloudflare()],
  environments: { client: { build: { rolldownOptions: { input: ['index.html', 'docs/site-connections.html'] } } } },
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' }
});
