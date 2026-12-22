import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { activePackage, getPaymentAccount, startLiveCheckout, type LiveOrder, type LiveEntitlement, type LiveInvitation } from '@/features/payments/liveCheckout';
import { supabase } from '@/integrations/supabase/client';

export const Route = createFileRoute('/billing')({ component: Billing });
function Billing() {
  const [orders, setOrders] = useState<LiveOrder[]>([]);
  const [entitlements, setEntitlements] = useState<LiveEntitlement[]>([]);
  const [invitations, setInvitations] = useState<LiveInvitation[]>([]);
  const [invitationId, setInvitationId] = useState('');
  const [message, setMessage] = useState('Memuat riwayat pembayaran...');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let mounted = true;
    getPaymentAccount().then((result) => {
      if (mounted) { setOrders(result.orders); setEntitlements(result.entitlements); setInvitations(result.invitations); setInvitationId(result.invitations[0]?.id || ''); setMessage(''); }
    }).catch((error) => { if (mounted) setMessage(error.message); });
    return () => { mounted = false; };
  }, []);
  async function purchase(packageId: 'Mawaddah' | 'Warahmah') {
    setBusy(true); setMessage('');
    try { window.location.assign(await startLiveCheckout(packageId, invitationId)); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Checkout gagal.'); setBusy(false); }
  }
  return <main className="mx-auto max-w-2xl space-y-6 p-8">
    <a href="/dashboard">← Dashboard</a>
    <h1 className="text-3xl font-semibold">Paket & pembayaran</h1>
    <label className="block">Undangan <select className="rounded border p-2" value={invitationId} onChange={(event) => setInvitationId(event.target.value)}><option value="">Pilih undangan</option>{invitations.map((invitation) => <option key={invitation.id} value={invitation.id}>{invitation.slug}</option>)}</select></label>
    {!invitations.length && <p>Belum ada undangan tersimpan di server. Draf lokal tidak dapat dibayar; migrasi undangan perlu diselesaikan sebelum checkout.</p>}
    <p>Paket aktif undangan ini: {activePackage(entitlements, invitationId)}. Sakinah gratis selamanya. Perpanjangan paket yang sama menambah 30 hari dari akhir masa aktif; upgrade Mawaddah ke Warahmah mulai 30 hari baru saat pembayaran terverifikasi dan sisa Mawaddah hangus.</p>
    {message && <p role="status">{message}</p>}
    <div className="flex gap-3">{(['Mawaddah', 'Warahmah'] as const).map((name) => <button key={name} type="button" disabled={busy || !invitationId || (name === 'Mawaddah' && activePackage(entitlements, invitationId) === 'Warahmah')} onClick={() => purchase(name)} className="rounded bg-amber-800 p-3 text-white disabled:opacity-50">Bayar {name} · Rp{(name === 'Mawaddah' ? 89000 : 199000).toLocaleString('id-ID')} + kode unik</button>)}</div>
    <p className="text-sm">Checkout hanya tersedia bila backend diaktifkan. Tidak perlu transfer ke rekening di luar halaman QRISGate. Kembali dari QRISGate tidak membuktikan lunas; muat ulang halaman ini untuk status terverifikasi.</p>
    <h2 className="font-semibold">Masa berlaku</h2>
    {entitlements.filter((item) => item.invitation_id === invitationId).length ? entitlements.filter((item) => item.invitation_id === invitationId).map((item, i) => <p key={i}>{item.package_id}: sampai {new Date(item.expires_at).toLocaleString('id-ID')}</p>) : <p>Belum ada paket berbayar aktif.</p>}
    <h2 className="font-semibold">Riwayat pesanan</h2>
    {orders.filter((order) => order.invitation_id === invitationId).map((order) => <div key={order.id} className="rounded border p-3">{order.package_id} · {order.status} · Rp{order.amount_idr.toLocaleString('id-ID')} · {new Date(order.created_at).toLocaleString('id-ID')}{order.status === 'pending' && order.checkout_url && <a className="ml-2 underline" href={order.checkout_url} rel="noopener noreferrer">Lanjutkan pembayaran</a>}</div>)}
    <button type="button" onClick={() => { void supabase.auth.signOut().then(() => { localStorage.removeItem('sakinah_user_email'); window.location.assign('/login'); }); }}>Keluar akun</button>
  </main>;
}
