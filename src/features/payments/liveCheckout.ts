import { supabase } from '@/integrations/supabase/client';
import type { PackageTier } from '@/features/packages/packagePermissions';

export type LiveInvitation = { id: string; slug: string };
export type LiveOrder = { id: string; invitation_id: string; package_id: string; amount_idr: number; currency: string; status: string; checkout_url: string | null; created_at: string; provider_expires_at: string | null; paid_at: string | null };
export type LiveEntitlement = { invitation_id: string; package_id: string; expires_at: string; granted_at: string; revoked_at: string | null };

export async function getPaymentAccount(): Promise<{ orders: LiveOrder[]; entitlements: LiveEntitlement[]; invitations: LiveInvitation[] }> {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user || user.is_anonymous) throw new Error('Masuk dengan akun terverifikasi untuk melihat pembayaran.');
  const { data, error } = await supabase.functions.invoke('sakinah-checkout', { method: 'GET' });
  if (error || !data || !Array.isArray(data.orders) || !Array.isArray(data.entitlements) || !Array.isArray(data.invitations)) throw new Error('Riwayat pembayaran belum tersedia.');
  return data;
}

export async function startLiveCheckout(packageId: PackageTier, invitationId: string): Promise<string> {
  if (packageId !== 'Mawaddah' && packageId !== 'Warahmah') throw new Error('Paket tidak tersedia.');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(invitationId)) throw new Error('Pilih undangan yang telah disimpan di server.');
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user || user.is_anonymous) throw new Error('Masuk dengan akun terverifikasi sebelum membeli.');
  const { data, error } = await supabase.functions.invoke('sakinah-checkout', { body: { packageId, invitationId } });
  if (error || !data?.checkoutUrl) throw new Error('Checkout belum tersedia. Jangan transfer dana.');
  const target = new URL(data.checkoutUrl);
  if (target.protocol !== 'https:' || target.hostname !== 'qrisgate.web.id' || target.port || target.username || target.password ||
      !/^\/pay\/trx_[a-zA-Z0-9]+$/.test(target.pathname)) throw new Error('Alamat checkout tidak valid.');
  return target.href;
}

export function activePackage(entitlements: LiveEntitlement[], invitationId: string): PackageTier {
  const now = Date.now();
  const current = entitlements.filter((e) => e.invitation_id === invitationId && !e.revoked_at && Date.parse(e.expires_at) > now)
    .sort((a, b) => Date.parse(b.granted_at) - Date.parse(a.granted_at));
  return current[0]?.package_id === 'Warahmah' ? 'Warahmah' : current[0]?.package_id === 'Mawaddah' ? 'Mawaddah' : 'Sakinah';
}
