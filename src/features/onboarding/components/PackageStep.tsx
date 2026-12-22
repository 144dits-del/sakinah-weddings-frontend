import { useState } from 'react';
import { saveOnboardingProgress } from '../services/onboardingService';
import type { PackageId } from '../types/onboarding';
import { OnboardingShell, primaryButton, useOnboarding } from './OnboardingShell';

const plans: { id: PackageId; name: string; price: number; note: string; features: string[] }[] = [
  { id: 'p1', name: 'Sakinah', price: 0, note: 'Untuk memulai cerita kalian', features: ['Template gratis', 'RSVP dasar', 'Galeri hingga 10 foto'] },
  { id: 'p2', name: 'Mawaddah', price: 89000, note: 'Lebih banyak ruang untuk kenangan', features: ['Pilihan template premium*', 'RSVP & galeri lebih luas*', 'Kado digital*'] },
  { id: 'p3', name: 'Warahmah', price: 199000, note: 'Untuk perayaan yang istimewa', features: ['Termasuk fitur Mawaddah*', 'Permintaan domain khusus*', 'Desain & dukungan prioritas*'] },
];
export function PackageStep() {
  const state = useOnboarding('package');
  const [choice, setChoice] = useState<PackageId | null>(null);
  if (!state) return null;
  const selected = choice ?? state.progress.packageId;
  const next = () => {
    if (!selected) return;
    saveOnboardingProgress(state.email, { packageId: selected, step: 'couple' });
    window.location.href = '/onboarding/couple';
  };
  return <OnboardingShell step="package" eyebrow="Pilihan awal" title="Pilih cara merayakan" subtitle="Mulai dari yang sederhana, lalu isi kisah kalian. Harga paket ini hanya ditampilkan untuk simulasi; tidak ada transaksi di sini.">
    <div className="grid gap-4 xl:grid-cols-3">{plans.map((plan) => <button type="button" key={plan.id} aria-pressed={selected === plan.id} onClick={() => setChoice(plan.id)} className={`min-w-0 rounded-2xl border p-6 text-left transition hover:border-[#a27b51] hover:shadow-md focus-visible:outline-2 focus-visible:outline-[#755a3d] ${selected === plan.id ? 'border-[#755a3d] bg-[#f2e9da] shadow-md' : 'border-[#dfd3c2] bg-white'}`}>
      <span className="flex items-center justify-between gap-3"><span className="font-display text-2xl">{plan.name}</span><span className={`grid size-6 shrink-0 place-items-center rounded-full border ${selected === plan.id ? 'border-[#755a3d] bg-[#755a3d] text-white' : 'border-[#cbbb9f]'}`} aria-hidden="true">{selected === plan.id ? '✓' : ''}</span></span>
      <span className="mt-2 block text-sm text-[#776d62]">{plan.note}</span>
      <span className="mt-8 block text-3xl font-semibold tracking-tight">{plan.price === 0 ? 'Gratis' : `Rp${plan.price.toLocaleString('id-ID')}`}</span><span className="mt-1 block text-xs text-[#82756a]">{plan.price === 0 ? 'Tanpa biaya' : 'Simulasi harga sekali bayar'}</span>
      <span className="mt-7 block border-t border-[#e4d8ca] pt-5 text-xs font-bold uppercase tracking-[.16em] text-[#967552]">Yang termasuk</span>
      <ul className="mt-4 space-y-3 text-sm text-[#62594f]">{plan.features.map((feature) => <li key={feature} className="flex gap-2"><span aria-hidden="true" className="text-[#9a7650]">✓</span>{feature}</li>)}</ul>
    </button>)}</div>
    <p className="mt-5 text-xs leading-6 text-[#82756a]">*Fitur premium belum aktif sampai pembayaran nyata diverifikasi. Alur ini tidak memproses pembayaran.</p>
    <div className="mt-8 flex flex-wrap items-center justify-between gap-4"><span className="text-sm text-[#82756a]">{selected ? `${plans.find((plan) => plan.id === selected)?.name} dipilih` : 'Pilih satu paket untuk melanjutkan.'}</span><button type="button" className={primaryButton} disabled={!selected} onClick={next}>Lanjut: data pasangan <span className="ml-2" aria-hidden="true">→</span></button></div>
  </OnboardingShell>;
}
