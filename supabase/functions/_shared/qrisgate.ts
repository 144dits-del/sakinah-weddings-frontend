// Shared by checkout, webhook and offline contract tests. No credentials live here.
const decoder = new TextDecoder();
const encoder = new TextEncoder();

export async function verifyWebhook(raw: Uint8Array, timestamp: string | null, signature: string | null, secret: string, now = Date.now()): Promise<boolean> {
  if (!secret || !timestamp || !/^\d{10}$/.test(timestamp) || !signature || Math.abs(now / 1000 - Number(timestamp)) > 300) return false;
  const hex = signature.replace(/^sha256=/i, '');
  if (!/^[a-f\d]{64}$/i.test(hex)) return false;
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const data = new Uint8Array([...encoder.encode(timestamp + '.'), ...raw]);
  const bytes = Uint8Array.from(hex.match(/../g)!, (pair) => Number.parseInt(pair, 16));
  return crypto.subtle.verify('HMAC', key, bytes, data);
}

export type Transaction = { transaction_id: string; external_order_id: string; base_amount: number; total_amount: number; unique_code: number; checkout_url: string; expires_at: string };
export function validateTransaction(value: unknown, orderId: string, amount: number): Transaction {
  if (!value || typeof value !== 'object') throw Error('Invalid provider response');
  const tx = value as Transaction;
  let url: URL;
  try { url = new URL(tx.checkout_url); } catch { throw Error('Invalid checkout URL'); }
  if (!/^trx_[a-zA-Z0-9]+$/.test(tx.transaction_id) || tx.external_order_id !== orderId ||
      tx.base_amount !== amount || !Number.isSafeInteger(tx.total_amount) || !Number.isSafeInteger(tx.unique_code) ||
      tx.unique_code < 1 || tx.total_amount !== amount + tx.unique_code ||
      url.protocol !== 'https:' || url.hostname !== 'qrisgate.web.id' || url.port || url.username || url.password ||
      url.pathname !== `/pay/${tx.transaction_id}` || Number.isNaN(Date.parse(tx.expires_at))) throw Error('Provider transaction mismatch');
  return tx;
}

export function parseWebhook(raw: Uint8Array): Record<string, unknown> {
  const value = JSON.parse(decoder.decode(raw));
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid webhook');
  return value;
}
