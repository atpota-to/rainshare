// The Supabase Edge Function at /functions/v1/rainshare-agree: Rainshare's ledger of who has
// agreed to its terms. What it does is in ./handler.js. It's deployed with JWT checking off,
// since it checks what it's told against the network itself (see there), and the site and the
// CLI call it without a key.
import { createHandler } from './handler.js';

// The key: the project's new default secret key (SUPABASE_SECRET_KEYS, which Supabase gives every
// function), else the legacy SUPABASE_SERVICE_ROLE_KEY until Supabase retires it.
function serviceKey(){
  try { const k = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default; if (k) return k; } catch {}
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
}

Deno.serve(createHandler({ supabaseUrl: Deno.env.get('SUPABASE_URL'), serviceKey: serviceKey() }));
