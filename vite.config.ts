/// <reference types="vite/client" />

import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindwind/vite';
import { fileURLToPath } from 'node:url';
// import { nodePolyfills } from 'vite-plugin-node-polyfills';   // ← dihapus sementara

const __dirname = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],     // nodePolyfills() dihapus
  resolve: {
    alias: {
      "@": path.resolve(__dirname, './src')
    }
  }
});