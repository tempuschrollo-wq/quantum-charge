/// <reference types="vite/client" />
declare module 'vite-plugin-node-polyfills';

import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { nodePolyfills } from 'vite-plugin-node-polyfills';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

// https://vite.dev/config/
// import { nodePolyfills } from 'vite-plugin-node-polyfills';   // disabled for now

export default defineConfig({
  plugins: [react(), tailwindcss()],   // nodePolyfills() dihapus sementara
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src')
        }
    }
});
