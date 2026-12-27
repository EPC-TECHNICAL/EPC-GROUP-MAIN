import { createClient } from '@supabase/supabase-js';

const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
const url = projectId
  ? (projectId.startsWith('http') ? projectId : `https://${projectId}.supabase.co`)
  : (import.meta.env.VITE_SUPABASE_URL || import.meta.env.NEXT_PUBLIC_SUPABASE_URL);
const key = import.meta.env.VITE_SUPABASE_KEY
  || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  || import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// PKCE keeps OAuth tokens out of the URL hash, which this app uses for routing (/#/admin).
export const supabase = url && key && !url.includes('your-project')
  ? createClient(url, key, { auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true } })
  : null;
