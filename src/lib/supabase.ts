import { createClient } from '@supabase/supabase-js';

// Initialize Supabase only when needed (not during build)
let supabaseAdminInstance: ReturnType<typeof createClient> | null = null;

// Server-only client using the service role key (bypasses RLS).
// No table is open to the public anon key, so every query goes through this client.
export function getSupabaseAdmin() {
  if (typeof window !== 'undefined') {
    throw new Error('getSupabaseAdmin must only be called on the server');
  }

  if (!supabaseAdminInstance) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceKey) {
      throw new Error('NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required');
    }

    supabaseAdminInstance = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabaseAdminInstance;
}
