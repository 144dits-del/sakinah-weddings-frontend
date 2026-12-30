import { useState } from 'react';
import { getBaseDomain } from '@/lib/utils';
import { activateFreeWedding, calculateCheckout, createPendingOrder } from '../services/onboardingService';
import type { OnboardingProgress, OnboardingOrder } from '../types/onboarding';
import { OnboardingShell, primaryButton, secondaryButton, useOnboarding } from './OnboardingShell';

const money = (amount: number) => amount === 0 ? 'Gratis' : `Rp${amount.toLocaleString('id-ID')}`;
function CheckoutView({ email, progress }: { email: string; progress: OnboardingProgress }) {
  const [pending, setPending] = useState<OnboardingOrder | null>(progress.order?.packageId === progress.packageId ? progress.order : null);
  const [error, setError] = useState('');
  const summary = calculateCheckout(progress);
  const free = summary.packageId === 'p1' && summary.total === 0;
  const complete = () => {
    setError('');
    try {
      if (free) {
        activateFreeWedding(email);
        window.location.href = '/dashboard';
      } else if (summary.packageId === 'p2' || summary.packageId === 'p3') {
        setPending(createPendingOrder(email));
      } else setError('Pilih paket sebelum melanjutkan.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Tidak dapat menyimpan draft. Silakan coba lagi.'); }
  };
  return <OnboardingShell step="checkout" eyebrow="Langkah terakhir" title={pending ? 'Pesanan simulasi tercatat' : 'Tinjau sebelum melanjutkan'} subtitle={pending ? 'Statusnya masih menunggu. Tidak ada pembayaran yang terjadi atau fitur premium yang diaktifkan.' : free ? 'Periksa kembali detail pilihan kalian.' : 'Periksa kembali detail pilihan kalian. Ini adalah simulasi lokal tanpa gateway pembayaran.'}>
    <div className="grid max-w-4xl gap-5 md:grid-cols-[minmax(0,1fr)_260px]">
      <div className="min-w-0 rounded-2xl border border-[#dfd3c2] bg-white p-6 shadow-sm sm:p-8">
        {pending && <div role="status" className="mb-7 rounded-xl bg-[#f6efe4] p-5"><p className="font-semibold text-[#715741]">Menunggu pembayaran (simulasi)</p><p className="mt-2 break-all text-xs text-[#82756a]">Nomor pesanan lokal: {pending.id}</p><p className="mt-3 text-sm leading-6 text-[#715741]">Belum ada instruksi transfer atau transaksi. Premium tidak aktif. Simpan nomor ini hanya sebagai referensi demo di browser ini.</p></div>}
        <h2 className="font-display text-2xl">Rincian pilihan</h2>
        <dl className="mt-6 divide-y divide-[#eee4d8] text-sm">
          <div className="flex justify-between gap-4 py-4"><dt className="text-[#82756a]">Paket</dt><dd className="font-semibold">{summary.packageName || 'Belum dipilih'}</dd></div>
          <div className="flex justify-between gap-4 py-4"><dt className="text-[#82756a]">Pasangan</dt><dd className="text-right font-semibold">{progress.weddingData.groom.fullName || '—'} & {progress.weddingData.bride.fullName || '—'}</dd></div>
          <div className="flex justify-between gap-4 py-4"><dt className="text-[#82756a]">Alamat undangan</dt><dd className="max-w-[65%] break-words text-right font-semibold">{progress.domainSkipped ? 'Dilewati · draft lokal' : progress.domainPending ? `${getBaseDomain()}/${progress.domainPending} (belum aktif)` : 'Belum dipilih'}</dd></div>
          {progress.customDomain && <div className="flex justify-between gap-4 py-4"><dt className="text-[#82756a]">Permintaan domain</dt><dd className="max-w-[65%] break-words text-right">{progress.customDomain} (belum aktif)</dd></div>}
        </dl>
        {error && <p role="alert" className="mt-5 rounded-lg bg-[#fff1e9] p-4 text-sm text-[#91452d]">{error}</p>}
        <div className="mt-8 flex flex-wrap gap-3"><a href="/onboarding/domain" className={secondaryButton}>← Ubah alamat</a>{!pending && <button type="button" onClick={complete} disabled={!summary.packageId} className={primaryButton}>{free ? 'Buat draft gratis →' : 'Buat pesanan simulasi →'}</button>}</div>
      </div>
      <aside className="h-fit rounded-2xl bg-[#755a3d] p-6 text-white"><p className="text-xs font-bold uppercase tracking-[.2em] text-[#e4cdb1]">Ringkasan</p><p className="mt-7 font-display text-4xl">{money(summary.total)}</p><p className="mt-2 text-xs text-[#f1e3d2]">{free ? 'Tanpa biaya' : 'Harga tertera hanya simulasi'}</p><div className="mt-8 border-t border-white/25 pt-5 text-sm leading-7 text-[#f1e3d2]">{free ? 'Draft tersimpan di browser ini dulu. Simpan ke server dan publikasikan dari dashboard, tanpa biaya.' : 'Membuat pesanan tidak memberi akses premium. Status tetap pending sampai ada sistem pembayaran nyata.'}</div></aside>
    </div>
  </OnboardingShell>;
}
export function CheckoutStep() { const state = useOnboarding('checkout'); return state ? <CheckoutView email={state.email} progress={state.progress} /> : null; }
