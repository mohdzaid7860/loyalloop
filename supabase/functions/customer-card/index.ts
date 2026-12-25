import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createUserSupabaseClient } from '../_shared/supabase.ts';

serve(async (req: Request) => {
  const origin = req.headers.get('Origin');
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(origin) });
  }
  if (req.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed' }, 405, origin);
  }

  try {
    const url = new URL(req.url);
    const token = (url.searchParams.get('token') ?? '').trim();
    if (token.length < 16) {
      return jsonResponse({ error: 'Invalid card token' }, 400, origin);
    }

    const supabase = createUserSupabaseClient(req);
    const { data, error } = await supabase.rpc('get_customer_card_by_token', {
      p_card_token: token
    });

    if (error) {
      return jsonResponse({ error: error.message }, 400, origin);
    }
    if (!data) {
      return jsonResponse({ error: 'Loyalty card not found or expired' }, 404, origin);
    }

    return jsonResponse(data, 200, origin);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Unexpected server error' }, 500, origin);
  }
});
