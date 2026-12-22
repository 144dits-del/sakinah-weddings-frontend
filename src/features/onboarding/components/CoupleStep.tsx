import { useState, type FormEvent } from 'react';
import { saveOnboardingProgress } from '../services/onboardingService';
import type { OnboardingProgress } from '../types/onboarding';
import { fieldClass, OnboardingShell, primaryButton, secondaryButton, useOnboarding } from './OnboardingShell';

type FormDraft = { groomName: string; groomNick: string; brideName: string; brideNick: string; phone: string; date: string; time: string; place: string };
function draftFrom(progress: OnboardingProgress): FormDraft {
  return { groomName: progress.weddingData.groom.fullName, groomNick: progress.weddingData.groom.nickname,
    brideName: progress.weddingData.bride.fullName, brideNick: progress.weddingData.bride.nickname,
    phone: progress.phone, date: progress.weddingData.akad.date, time: progress.weddingData.akad.start, place: progress.weddingData.akad.venue };
}
function CoupleForm({ email, progress }: { email: string; progress: OnboardingProgress }) {
  const [draft, setDraft] = useState(() => draftFrom(progress));
  const [error, setError] = useState('');
  const save = (values: FormDraft, step: 'couple' | 'domain' = 'couple') => saveOnboardingProgress(email, {
    step, phone: values.phone.trim(), weddingData: {
      groom: { ...progress.weddingData.groom, fullName: values.groomName.trim(), nickname: values.groomNick.trim() },
      bride: { ...progress.weddingData.bride, fullName: values.brideName.trim(), nickname: values.brideNick.trim() },
      akad: { ...progress.weddingData.akad, date: values.date, start: values.time, venue: values.place.trim() },
    },
  });
  const update = (field: keyof FormDraft, value: string) => { const next = { ...draft, [field]: value }; setDraft(next); save(next); setError(''); };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.groomName.trim() || !draft.brideName.trim() || !draft.phone.trim()) { setError('Nama lengkap kedua pasangan dan nomor telepon wajib diisi.'); return; }
    if (draft.groomNick.trim().length > 10 || draft.brideNick.trim().length > 10) { setError('Nama panggilan maksimal 10 karakter.'); return; }
    if (!/^\+?[0-9\s()-]{8,20}$/.test(draft.phone.trim())) { setError('Masukkan nomor telepon yang valid (8–20 karakter).'); return; }
    save(draft, 'domain'); window.location.href = '/onboarding/domain';
  };
  const input = (label: string, field: keyof FormDraft, required = false, type = 'text', maxLength?: number) => <label className="block text-sm font-semibold text-[#55453a]">{label}{required && <span className="ml-1 text-[#a45541]">*</span>}
    <input className={fieldClass} type={type} value={draft[field]} onChange={(event) => update(field, event.target.value)} required={required} maxLength={maxLength} autoComplete={field === 'phone' ? 'tel' : 'off'} />
  </label>;
  return <OnboardingShell step="couple" eyebrow="Cerita berdua" title="Tentang kalian berdua" subtitle="Isi nama yang ingin tampil di undangan. Tanggal, waktu, dan tempat boleh ditambahkan nanti. Perubahan tersimpan otomatis di browser ini.">
    <form onSubmit={submit} noValidate className="rounded-2xl border border-[#dfd3c2] bg-white p-5 shadow-sm sm:p-8">
      <div className="grid gap-9 md:grid-cols-2">
        <fieldset className="space-y-5"><legend className="mb-5 font-display text-2xl">Mempelai pertama</legend>{input('Nama lengkap', 'groomName', true)}{input('Nama panggilan', 'groomNick', false, 'text', 10)}<p className="text-xs text-[#85776c]">Maksimal 10 karakter untuk nama panggilan.</p></fieldset>
        <fieldset className="space-y-5"><legend className="mb-5 font-display text-2xl">Mempelai kedua</legend>{input('Nama lengkap', 'brideName', true)}{input('Nama panggilan', 'brideNick', false, 'text', 10)}<p className="text-xs text-[#85776c]">Maksimal 10 karakter untuk nama panggilan.</p></fieldset>
      </div>
      <div className="mt-9 border-t border-[#ede3d8] pt-8"><h2 className="font-display text-2xl">Detail acara</h2><p className="mt-1 text-sm text-[#85776c]">Hanya nomor telepon yang wajib diisi. Jangan gunakan data sensitif untuk demo ini.</p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">{input('Nomor telepon', 'phone', true, 'tel')}{input('Tanggal (opsional)', 'date', false, 'date')}{input('Waktu (opsional)', 'time', false, 'time')}{input('Tempat (opsional)', 'place')}</div>
      </div>
      {error && <p role="alert" className="mt-6 rounded-lg bg-[#fff1e9] p-4 text-sm text-[#91452d]">{error}</p>}
      <div className="mt-9 flex flex-wrap justify-between gap-3"><a href="/onboarding/package" onClick={() => save(draft)} className={secondaryButton}>← Kembali ke paket</a><button type="submit" className={primaryButton}>Lanjut: alamat undangan →</button></div>
    </form>
  </OnboardingShell>;
}
export function CoupleStep() { const state = useOnboarding('couple'); return state ? <CoupleForm email={state.email} progress={state.progress} /> : null; }
