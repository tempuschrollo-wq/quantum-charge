import path from 'path';
import { createRequire } from 'node:module';
import type { Plugin } from 'vite';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const rootRequire = createRequire(import.meta.url);

function resolveNobleSha3(importer?: string): string | undefined {
    const targets = ['@noble/hashes/sha3', '@noble/hashes/sha3.js'];
    const resolvers = importer
        ? [createRequire(importer), rootRequire]
        : [rootRequire];

    for (const resolve of resolvers) {
        for (const target of targets) {
            try {
                return resolve.resolve(target);
            } catch {
                // try next resolver / target
            }
        }
    }
}

// mpl-core imports "@noble/hashes/sha3"; noble-hashes v2 only exports "./sha3.js"
function nobleHashesSha3(): Plugin {
    return {
        name: 'noble-hashes-sha3',
        enforce: 'pre',
        resolveId(source, importer) {
            if (source !== '@noble/hashes/sha3') return;
            return resolveNobleSha3(importer);
        }
    };
}

export default defineConfig({
    // nodePolyfills() dihapus sementara karena menyebabkan build error di Cloudflare
    plugins: [nobleHashesSha3(), react(), tailwindcss()],
    define: {
        global: 'globalThis'
    },
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src')
        }
    }
});
