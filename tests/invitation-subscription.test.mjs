import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
test('orders and entitlements are bound to persistent owner-scoped invitations', () => {
  const sql = source('../supabase/migrations/20261115000000_qrisgate_subscriptions.sql');
  assert.match(sql, /create table public\.sakinah_invitations\s*\([\s\S]*?owner_id uuid not null references auth\.users\(id\)/i);
  assert.match(sql, /create table public\.sakinah_orders\s*\([\s\S]*?invitation_id uuid not null references public\.sakinah_invitations\(id\)/i);
  assert.match(sql, /create table public\.sakinah_entitlements\s*\([\s\S]*?invitation_id uuid not null references public\.sakinah_invitations\(id\)/i);
  assert.match(sql, /where id = p_invitation and owner_id = p_owner/i);
});
test('renewal extends the same invitation from later of current expiry or paid time', () => {
  const sql = source('../supabase/migrations/20261115000000_qrisgate_subscriptions.sql');
  assert.match(sql, /greatest\(now\(\),\s*current_expiry\) \+ interval '30 days'/i);
});
test('Mawaddah to Warahmah upgrade forfeits remaining days and restarts from paid time', () => {
  const sql = source('../supabase/migrations/20261115000000_qrisgate_subscriptions.sql');
  assert.match(sql, /if o\.package_id = 'Warahmah' and current_package = 'Mawaddah' then[\s\S]*?now\(\) \+ interval '30 days'/i);
});
test('out-of-order Mawaddah paid event cannot downgrade active Warahmah', () => {
  const sql = source('../supabase/migrations/20261115000000_qrisgate_subscriptions.sql');
  assert.match(sql, /if current_package = 'Warahmah' and o\.package_id = 'Mawaddah' then\s*raise exception/i);
});
test('client requests checkout for explicit selected invitation and computes no cross-invitation premium', () => {
  const client = source('../src/features/payments/liveCheckout.ts');
  assert.match(client, /startLiveCheckout\(packageId: PackageTier, invitationId: string\)/);
  assert.match(client, /activePackage\(entitlements: LiveEntitlement\[\], invitationId: string\)/);
  assert.match(client, /e\.invitation_id === invitationId/);
});
