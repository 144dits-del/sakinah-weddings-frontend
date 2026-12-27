import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

// Static guards only: these do not execute SQL, Edge Functions, browser auth or RLS.
test('staged migration retains checkout schema and does not grant client publication writes', () => {
  const sql = source('../supabase/migrations/20261121000000_invitation_data.sql');
  assert.match(sql, /add column if not exists wedding_data jsonb/);
  assert.match(sql, /add column if not exists published_at timestamptz/);
  assert.match(sql, /octet_length\(wedding_data::text\) <= 65536/);
  assert.doesNotMatch(sql, /current_package|create policy .*update|grant update/i);
  assert.match(sql, /revoke insert on public\.sakinah_invitations from authenticated/);
  assert.match(sql, /grant insert \(owner_id, slug\) on public\.sakinah_invitations to authenticated/);
});

test('Edge source rejects arbitrary origins, unverified users and publication/deletion', () => {
  const fn = source('../supabase/functions/sakinah-invitations/index.ts');
  assert.match(fn, /SAKINAH_APP_ORIGIN/);
  assert.match(fn, /req\.headers\.get\('origin'\) !== origin/);
  assert.match(fn, /scoped\.auth\.getUser\(token\)/);
  assert.match(fn, /user\.is_anonymous/);
  assert.match(fn, /validWedding/);
  assert.match(fn, /65536/);
  assert.match(fn, /eq\('owner_id', user\.id\)/);
  assert.doesNotMatch(fn, /current_package|published_at: new Date|\.delete\(/);
});

test('frontend source uses Supabase session, readback and no offline success fallback', () => {
  const svc = source('../src/features/invitation/api/invitationService.ts');
  assert.match(svc, /supabase\.auth\.getSession\(\)/);
  assert.match(svc, /supabase\.auth\.getUser\(\)/);
  assert.match(svc, /const \{ invitation: verified \} = await invitationApi\.get\(input\.slug\)/);
  assert.doesNotMatch(svc, /sakinah_access_token|localStorage|removeLocalWeddingData|async publish\(/);
  const card = source('../src/features/invitation/components/ServerSyncCard.tsx');
  assert.match(card, /Undangan belum dipublikasikan/);
});

test('service role can store drafts on projects without automatic table grants', () => {
  const sql = source('../supabase/migrations/20261227000000_invitation_service_role_grants.sql');
  assert.match(sql, /grant select, insert, update on public\.sakinah_invitations to service_role/);
});
