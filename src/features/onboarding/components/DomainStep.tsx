import { useState, type FormEvent } from 'react';
import { checkDomainAvailability, normalizeDomain, saveOnboardingProgress } from '../services/onboardingService';
import type { OnboardingProgress } from '../types/onboarding';
import { fieldClass, OnboardingShell, primaryButton, secondaryButton, useOnboarding } from './OnboardingShell';

function DomainForm({ email, progress }: { email: string; progress: OnboardingProgress }) {
  const [slug, setSlug] = useState(progress.domainPending || progress.weddingData.subdomain);
  const [custom, setCustom] = useState(progress.customDomain);
  const [error, setError] = useState('');
  const normalized = normalizeDomain(slug);
  const availability = slug.trim() ? checkDomainAvailability(slug, email) : null;
  const saveDraft = (nextSlug: string, nextCustom: string) => saveOnboardingProgress(email, { domainPending: nextSlug, customDomain: nextCustom, domainSkipped: false });
  const skip = () => {
    saveOnboardingProgress(email, { step: 'checkout', domainPending: '', customDomain: '', domainSkipped: true, weddingData: { subdomain: '' } });
    window.location.href = '/onboarding/checkout';
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (progress.packageId === 'p1') { setError('Paket gratis hanya dapat diselesaikan sebagai draft lokal. Pilih Lewati alamat untuk melanjutkan.'); return; }
    if (!slug.trim() && !custom.trim()) { setError('Masukkan alamat undangan atau pilih Lewati alamat.'); return; }
    if (slug.trim() && !availability?.locallyAvailable) { setError('Alamat ini belum dapat digunakan untuk simulasi lokal.'); return; }
    saveOnboardingProgress(email, { step: 'checkout', domainPending: slug.trim() ? normalized : '', customDomain: custom.trim(), domainSkipped: false, weddingData: { subdomain: '' } });
    window.location.href = '/onboarding/checkout';
  };
  return <OnboardingShell step="domain" eyebrow="Alamat undangan" title="Rumah untuk kisah kalian" subtitle="Coba nama pendek yang mudah diingat. Pengecekan ini hanya terhadap draft pada browser ini, bukan ketersediaan domain di internet.">
    <form onSubmit={submit} className="max-w-3xl rounded-2xl border border-[#dfd3c2] bg-white p-5 shadow-sm sm:p-8">
      <label className="block text-sm font-semibold text-[#55453a]">Nama alamat undangan
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-[#d5c8b9] bg-white pr-4 focus-within:ring-2 focus-within:ring-[#755a3d]/20">
          <span className="pl-4 text-xs font-semibold text-[#755a3d]">sakinah.studio/</span>
          <input aria-label="Nama alamat undangan" value={slug} onChange={(event) => { setSlug(event.target.value); saveDraft(event.target.value, custom); setError(''); }} className="min-h-12 min-w-0 flex-1 rounded-xl px-1 text-sm outline-none" placeholder="nama-kalian" maxLength={63} />
        </div>
        <span className="mt-2 block text-xs text-[#82756a]">Pratinjau format: sakinah.studio/{normalized || 'nama-kalian'} — belum menjadi alamat publik.</span>
      </label>
      {availability && <p className={`mt-3 text-sm ${availability.locallyAvailable ? 'text-[#496851]' : 'text-[#a45541]'}`} role="status">{availability.locallyAvailable ? `“${availability.slug}” belum dipakai di browser ini; ketersediaan global belum diverifikasi.` : availability.reason === 'local-collision' ? 'Nama ini sudah dipakai oleh draft lain di browser ini.' : 'Gunakan 3–63 karakter huruf kecil, angka, dan tanda hubung; nama khusus tidak tersedia.'}</p>}
      <p className="mt-4 text-xs leading-6 text-[#82756a]">Memilih nama hanya menyimpan draft di browser ini, tidak mengaktifkan sakinah.studio/nama-kalian. Publikasi dan ketersediaan global memerlukan pemeriksaan server.</p>
      <div className="mt-8 border-t border-[#ede3d8] pt-7"><label className="block text-sm font-semibold text-[#55453a]">Permintaan domain milik sendiri (opsional)
        <input className={fieldClass} type="text" value={custom} onChange={(event) => { setCustom(event.target.value); saveDraft(slug, event.target.value); setError(''); }} placeholder="contoh: kisahkami.com" maxLength={253} />
      </label><p className="mt-2 text-xs leading-6 text-[#82756a]">Hanya catatan permintaan; domain khusus tidak terdaftar, terverifikasi, atau aktif dalam demo ini.</p></div>
      {progress.packageId === 'p1' && <p className="mt-6 rounded-xl bg-[#f6efe4] p-4 text-sm leading-6 text-[#715741]">Untuk paket gratis, lewati pilihan alamat agar bisa membuat draft lokal. Alamat internet tidak dapat diaktifkan dari browser ini.</p>}
      {error && <p role="alert" className="mt-5 rounded-lg bg-[#fff1e9] p-4 text-sm text-[#91452d]">{error}</p>}
      <div className="mt-9 flex flex-wrap gap-3"><a href="/onboarding/couple" className={secondaryButton}>← Kembali</a><button type="button" onClick={skip} className={secondaryButton}>Lewati alamat</button><button type="submit" className={primaryButton}>Lanjut ke ringkasan →</button></div>
    </form>
  </OnboardingShell>;
}
export function DomainStep() { const state = useOnboarding('domain'); return state ? <DomainForm email={state.email} progress={state.progress} /> : null; }
