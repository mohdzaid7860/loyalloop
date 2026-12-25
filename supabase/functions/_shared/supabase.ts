import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.7';

export function createUserSupabaseClient(req: Request) {
  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const authHeader = req.headers.get('Authorization') ?? '';

  return createClient(url, anonKey, {
    global: {
      headers: authHeader ? { Authorization: authHeader } : {}
    },
    auth: { persistSession: false }
  });
}
