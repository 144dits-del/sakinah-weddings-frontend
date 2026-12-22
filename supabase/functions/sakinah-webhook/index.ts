import { createClient } from 'npm:@supabase/supabase-js@2';
import { parseWebhook, verifyWebhook } from '../_shared/qrisgate.ts';

const respond = (status: number) => new Response(status === 200 ? 'received' : 'rejected', { status });
Deno.serve(async (request) => {
  if (request.method !== 'POST') return respond(405);
  const secret = Deno.env.get('QRISGATE_WEBHOOK_SECRET');
  if (!secret) return respond(503);
  const raw = new Uint8Array(await request.arrayBuffer());
  if (raw.length > 16_384) return respond(413);
  const timestamp = request.headers.get('x-qrisgate-timestamp');
  const signature = request.headers.get('x-qrisgate-signature');
  const delivery = request.headers.get('x-qrisgate-delivery-id');
  const event = request.headers.get('x-qrisgate-event');
  if (!delivery || delivery.length > 128 || !event || !await verifyWebhook(raw, timestamp, signature, secret)) return respond(401);
  let payload: Record<string, unknown>;
  try { payload = parseWebhook(raw); } catch { return respond(400); }
  if (event !== payload.event || !['payment.paid', 'payment.expired', 'payment.cancelled'].includes(event) ||
      typeof payload.external_order_id !== 'string' || !/^[0-9a-f-]{36}$/i.test(payload.external_order_id) ||
      typeof payload.transaction_id !== 'string' || !/^trx_[a-zA-Z0-9]+$/.test(payload.transaction_id) ||
      !Number.isSafeInteger(payload.base_amount) || !Number.isSafeInteger(payload.total_amount) ||
      !Number.isSafeInteger(payload.unique_code)) return respond(400);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', raw));
  const hash = [...digest].map((x) => x.toString(16).padStart(2, '0')).join('');
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { error } = await admin.rpc('sakinah_reconcile_payment', {
    p_delivery: delivery, p_event: event, p_order: payload.external_order_id,
    p_transaction: payload.transaction_id, p_base: payload.base_amount,
    p_code: payload.unique_code, p_total: payload.total_amount, p_hash: hash,
  });
  // A mismatch or temporarily unattached transaction is never acknowledged as paid.
  return error ? respond(409) : respond(200);
});
