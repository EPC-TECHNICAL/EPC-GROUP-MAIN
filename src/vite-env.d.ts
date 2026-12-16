/// <reference types="vite/client" />

interface ImportMetaEnv {
  VITE_SUPABASE_PROJECT_ID: string
  VITE_SUPABASE_KEY: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
