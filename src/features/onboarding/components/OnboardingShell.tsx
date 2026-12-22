import { useEffect, useState, type ReactNode } from 'react';
import { getNextOnboardingPath, getOnboardingProgress } from '../services/onboardingService';
import type { OnboardingProgress, OnboardingStep } from '../types/onboarding';

const steps: { id: OnboardingStep; title: string }[] = [
  { id: 'package', title: 'Paket' }, { id: 'couple', title: 'Pasangan' },
  { id: 'domain', title: 'Alamat' }, { id: 'checkout', title: 'Ringkasan' },
];

export function useOnboarding(step: OnboardingStep) {
  const [state, setState] = useState<{ email: string; progress: OnboardingProgress } | null>(null);
  useEffect(() => {
    const email = localStorage.getItem('sakinah_user_email')?.trim().toLowerCase();
    if (!email) { window.location.replace('/register'); return; }
    try {
      const progress = getOnboardingProgress(email);
      if (progress.completed) { window.location.replace('/dashboard'); return; }
      // Previous steps stay accessible to let couples revise an existing draft.
      if (steps.findIndex((item) => item.id === step) > steps.findIndex((item) => item.id === progress.step)) {
        window.location.replace(getNextOnboardingPath(email)); return;
      }
      setState({ email, progress });
    } catch { window.location.replace('/register'); }
  }, [step]);
  return state;
}

export function OnboardingShell({ step, eyebrow, title, subtitle, children }: {
  step: OnboardingStep; eyebrow: string; title: string; subtitle: string; children: ReactNode;
}) {
  const active = steps.findIndex((item) => item.id === step);
  return <main className="min-h-screen bg-[#faf7f1] text-[#352a24]" style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}>
    <div className="mx-auto max-w-6xl px-5 pb-20 pt-6 sm:px-8 sm:pt-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#dfd3c2] pb-6">
        <a href="/" className="font-display text-2xl text-[#755a3d]">Sakinah<span className="text-[#b38c58]">Web</span></a>
        <span className="rounded-full border border-[#d6c5ad] px-4 py-2 text-xs font-semibold tracking-wide text-[#765c46]">SIMULASI LOKAL · BUKAN LAYANAN AKTIF</span>
      </header>
      <div className="grid gap-10 pt-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16 lg:pt-16">
        <aside className="lg:sticky lg:top-10 lg:self-start">
          <p className="mb-5 text-xs font-bold uppercase tracking-[.2em] text-[#a27b51]">Perjalanan kalian</p>
          <ol className="grid grid-cols-4 gap-2 lg:grid-cols-1 lg:gap-4" aria-label="Tahapan pembuatan undangan">
            {steps.map((item, index) => <li key={item.id} aria-current={index === active ? 'step' : undefined} className={`flex min-w-0 items-center gap-3 rounded-xl p-2 text-xs sm:text-sm ${index === active ? 'bg-[#755a3d] text-white' : 'text-[#8d8074]'}`}>
              <span className={`grid size-8 shrink-0 place-items-center rounded-full border ${index === active ? 'border-white/50' : 'border-[#cfc2b3]'}`}>{String(index + 1).padStart(2, '0')}</span>
              <span className="truncate">{item.title}</span>
            </li>)}
          </ol>
          <p className="mt-7 hidden text-sm leading-7 text-[#8d8074] lg:block">Setiap pilihan disimpan hanya di browser ini. Tidak ada akun, pembayaran, atau publikasi sungguhan.</p>
        </aside>
        <section className="min-w-0">
          <p className="mb-3 text-xs font-bold uppercase tracking-[.23em] text-[#a27b51]">{eyebrow} · Langkah {active + 1} dari 4</p>
          <h1 className="font-display text-4xl leading-tight sm:text-5xl">{title}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#756b61] sm:text-base">{subtitle}</p>
          <div className="mt-9">{children}</div>
        </section>
      </div>
    </div>
  </main>;
}

export const primaryButton = 'inline-flex min-h-12 items-center justify-center rounded-full bg-[#755a3d] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#59412c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#755a3d] disabled:cursor-not-allowed disabled:opacity-50';
export const secondaryButton = 'inline-flex min-h-12 items-center justify-center rounded-full border border-[#ccbba6] px-6 py-3 text-sm font-semibold text-[#755a3d] transition hover:bg-[#efe6d9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#755a3d]';
export const fieldClass = 'mt-2 block min-h-12 w-full rounded-xl border border-[#d5c8b9] bg-white px-4 py-3 text-sm text-[#352a24] outline-none focus:border-[#755a3d] focus:ring-2 focus:ring-[#755a3d]/20';
