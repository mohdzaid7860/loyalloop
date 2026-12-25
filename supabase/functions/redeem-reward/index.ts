import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createUserSupabaseClient } from '../_shared/supabase.ts';

serve(async (req: Request) => {
  const origin = req.headers.get('Origin');
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(origin) });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405, origin);
  }

  try {
    const supabase = createUserSupabaseClient(req);
    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError || !userData.user) {
      return jsonResponse({ error: 'Authentication required' }, 401, origin);
    }

    const body = await req.json();
    const rewardId = String(body.reward_id ?? '').trim();
    const idempotencyKey = String(body.idempotency_key ?? '').trim();
    const notes = body.notes ? String(body.notes).slice(0, 200) : 'Redeemed free haircut';

    if (!rewardId || idempotencyKey.length < 8) {
      return jsonResponse({ error: 'reward_id and valid idempotency_key are required' }, 400, origin);
    }

    const { data, error } = await supabase.rpc('redeem_reward_atomic', {
      p_reward_id: rewardId,
      p_idempotency_key: idempotencyKey,
      p_notes: notes
    });

    if (error) {
      return jsonResponse({ error: error.message }, 400, origin);
    }

    return jsonResponse(data, 200, origin);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Unexpected server error' }, 500, origin);
  }
});
