/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_PAYMENT_CURRENCY?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
