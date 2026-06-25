/// <reference types="vite/client" />

declare module 'vite-plugin-node-polyfills';

interface ImportMetaEnv {
    readonly VITE_COLLECTION_NAME: string;
    readonly VITE_COLLECTION_ADDRESS: string;
    readonly VITE_SIGNER_KEY: string;
    readonly VITE_SIGNER_ADDRESS: string;
    readonly VITE_SUPABASE_URL: string;
    readonly VITE_SUPABASE_ANON_KEY: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}

/// <reference types="vite/client" />

declare module 'vite-plugin-node-polyfills';