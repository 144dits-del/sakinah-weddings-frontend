import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { verifyWebhook, validateTransaction } from '../supabase/functions/_shared/qrisgate.ts';

const source = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const secret = 'test-webhook-secret';
const encoder = new TextEncoder();
async function signed(body, timestamp = Math.floor(Date.now() / 1000)) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(`${timestamp}.${body}`)));
  return { timestamp: String(timestamp), signature: [...signature].map((x) => x.toString(16).padStart(2, '0')).join('') };
}

test('raw bytes and current signed timestamp are required', async () => {
  const body = '{"event":"payment.paid"}';
  const { signature, timestamp } = await signed(body);
  assert.equal(await verifyWebhook(encoder.encode(body), timestamp, signature, secret), true);
  assert.equal(await verifyWebhook(encoder.encode(body + ' '), timestamp, signature, secret), false);
  assert.equal(await verifyWebhook(encoder.encode(body), timestamp, '00'.repeat(32), secret), false);
  assert.equal(await verifyWebhook(encoder.encode(body), String(Number(timestamp) - 301), signature, secret), false);
  assert.equal(await verifyWebhook(encoder.encode(body), String(Number(timestamp) + 301), signature, secret), false);
  assert.equal(await verifyWebhook(encoder.encode(body), 'garbage', signature, secret), false);
});

test('provider response must match immutable server price and checkout origin', () => {
  const good = { transaction_id: 'trx_abc123', external_order_id: 'order-1', base_amount: 89000, total_amount: 89007, unique_code: 7, checkout_url: 'https://qrisgate.web.id/pay/trx_abc123', expires_at: new Date(Date.now() + 60000).toISOString() };
  assert.deepEqual(validateTransaction(good, 'order-1', 89000).total_amount, 89007);
  for (const changes of [{ base_amount: 10 }, { total_amount: 89008 }, { unique_code: -1 }, { external_order_id: 'order-2' }, { checkout_url: 'https://qrisgate.web.id.evil.test/pay/trx_abc123' }, { checkout_url: 'http://qrisgate.web.id/pay/trx_abc123' }]) {
    assert.throws(() => validateTransaction({ ...good, ...changes }, 'order-1', 89000));
  }
});

test('migration denies browser mutations, pins prices and grants 30 days atomically', () => {
  const sql = source('../supabase/migrations/20261115000000_qrisgate_subscriptions.sql');
  assert.match(sql, /89000[\s\S]*199000/);
  assert.match(sql, /revoke all on .* from anon, authenticated/i);
  assert.match(sql, /interval '30 days'/i);
  assert.match(sql, /unique \(provider, delivery_id\)/i);
  assert.match(sql, /auth\.users/i);
});
