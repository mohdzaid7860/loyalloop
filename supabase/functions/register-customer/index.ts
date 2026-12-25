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
    const body = await req.json();

    const businessQrToken = String(body.business_qr_token ?? '').trim();
    const fullName = String(body.full_name ?? '').trim();
    const mobile = String(body.mobile ?? '').trim();
    const email = body.email ? String(body.email).trim() : null;
    const marketingConsent = Boolean(body.marketing_consent);

    if (!businessQrToken || fullName.length < 2 || mobile.length < 7) {
      return jsonResponse({ error: 'Invalid registration details' }, 400, origin);
    }

    const { data, error } = await supabase.rpc('register_customer_by_qr', {
      p_business_qr_token: businessQrToken,
      p_full_name: fullName,
      p_mobile: mobile,
      p_email: email,
      p_marketing_consent: marketingConsent
    });

    if (error) {
      return jsonResponse({ error: error.message }, 400, origin);
    }

    return jsonResponse(data, 200, origin);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Unexpected server error' }, 500, origin);
  }
});
