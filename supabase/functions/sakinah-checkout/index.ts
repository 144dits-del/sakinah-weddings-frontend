import { createClient } from 'npm:@supabase/supabase-js@2';
import { validateTransaction } from '../_shared/qrisgate.ts';

const origin = Deno.env.get('SAKINAH_APP_ORIGIN');
const cors = { 'Access-Control-Allow-Origin': origin || '', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', Vary: 'Origin' };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const url = Deno.env.get('SUPABASE_URL')!;
const publicKey = Deno.env.get('SUPABASE_ANON_KEY')!;
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

Deno.serve(async (request) => {
  if (!origin || request.headers.get('origin') !== origin) return reply({ error: 'Origin not allowed' }, 403);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST' && request.method !== 'GET') return reply({ error: 'Method not allowed' }, 405);
  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return reply({ error: 'Authentication required' }, 401);
  const scoped = createClient(url, publicKey, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
  const { data: { user }, error: authError } = await scoped.auth.getUser(token);
  if (authError || !user || user.is_anonymous) return reply({ error: 'Authentication required' }, 401);
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
  if (request.method === 'GET') {
    // User-scoped RLS applies even if an attacker supplies a different owner ID.
    const [orders, entitlements, invitations] = await Promise.all([
      scoped.from('sakinah_orders').select('id,invitation_id,package_id,amount_idr,currency,status,checkout_url,created_at,provider_expires_at,paid_at').order('created_at', { ascending: false }).limit(50),
      scoped.from('sakinah_entitlements').select('invitation_id,package_id,expires_at,revoked_at,granted_at').gt('expires_at', new Date().toISOString()),
      scoped.from('sakinah_invitations').select('id,slug').order('created_at', { ascending: false }).limit(50),
    ]);
    if (orders.error || entitlements.error || invitations.error) return reply({ error: 'Unable to read orders' }, 503);
    return reply({ orders: orders.data, entitlements: entitlements.data?.filter((e) => !e.revoked_at), invitations: invitations.data });
  }
  if (Deno.env.get('SAKINAH_PAYMENTS_ENABLED') !== 'true') return reply({ error: 'Checkout unavailable' }, 503);
  let body: unknown;
  try { body = await request.json(); } catch { return reply({ error: 'Invalid request' }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 2 ||
    !['Mawaddah', 'Warahmah'].includes((body as { packageId?: string }).packageId || '') ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test((body as { invitationId?: string }).invitationId || ''))
    return reply({ error: 'Only packageId and invitationId are accepted' }, 400);
  const apiKey = Deno.env.get('QRISGATE_API_KEY');
  if (!apiKey) return reply({ error: 'Checkout unavailable' }, 503);
  const { data: order, error: orderError } = await admin.rpc('sakinah_create_order', { p_owner: user.id, p_invitation: (body as { invitationId: string }).invitationId, p_package: (body as { packageId: string }).packageId });
  if (orderError || !order) return reply({ error: 'Unable to create order' }, 503);
  // Never automatically retry an ambiguous provider request: it may have allocated a transaction.
  try {
    const provider = await fetch('https://qrisgate.web.id/api/v1/transactions', {
      method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ external_order_id: order.id, amount: order.amount_idr,
        customer_name: user.email || 'Sakinah customer', return_url: `${origin}/dashboard` }),
      signal: AbortSignal.timeout(15000),
    });
    if (!provider.ok) return reply({ error: 'Provider unavailable; contact support before retrying', orderId: order.id }, 502);
    const response = await provider.json();
    const tx = validateTransaction(response.data, order.id, order.amount_idr);
    const { data: attached, error } = await admin.rpc('sakinah_attach_transaction', { p_order: order.id,
      p_transaction: tx.transaction_id, p_total: tx.total_amount, p_code: tx.unique_code,
      p_url: tx.checkout_url, p_expires: tx.expires_at });
    if (error || !attached) return reply({ error: 'Checkout reconciliation required; contact support', orderId: order.id }, 503);
    return reply({ orderId: order.id, checkoutUrl: tx.checkout_url, totalIdr: tx.total_amount, expiresAt: tx.expires_at }, 201);
  } catch {
    return reply({ error: 'Checkout reconciliation required; contact support before retrying', orderId: order.id }, 503);
  }
});
