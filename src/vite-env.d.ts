/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_AUTH_MODE?: 'mock' | 'sgr'
  readonly VITE_SGR_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
