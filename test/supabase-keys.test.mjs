// The service key: the new sb_secret_ key first, the legacy JWT as a fallback, and the
// headers each one needs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { authHeaders, serviceKeyOf } from '../indexer/src/supabase.js';
import { loadConfig } from '../indexer/src/config.js';

test('a new secret key goes in apikey only; a legacy JWT also goes as Bearer', () => {
  assert.deepEqual(authHeaders('sb_secret_abc'), { apikey: 'sb_secret_abc' });
  assert.deepEqual(authHeaders('eyJa.b.c'), { apikey: 'eyJa.b.c', authorization: 'Bearer eyJa.b.c' });
});

test('SUPABASE_SECRET_KEY wins over the legacy key, which still works alone', () => {
  assert.equal(serviceKeyOf({ SUPABASE_SECRET_KEY: 'sb_secret_a', SUPABASE_SERVICE_ROLE_KEY: 'eyJold' }), 'sb_secret_a');
  assert.equal(serviceKeyOf({ SUPABASE_SERVICE_ROLE_KEY: 'eyJold' }), 'eyJold');
  assert.equal(serviceKeyOf({}), undefined);
  const env = { SUPABASE_URL: 'https://example.supabase.co' };
  assert.equal(loadConfig({ ...env, SUPABASE_SECRET_KEY: 'sb_secret_a', SUPABASE_SERVICE_ROLE_KEY: 'eyJold' }).supabase.key, 'sb_secret_a');
  assert.equal(loadConfig({ ...env, SUPABASE_SERVICE_ROLE_KEY: 'eyJold' }).supabase.key, 'eyJold');
});
