import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MobileFrame } from "@/components/preview/MobileFrame";
import { getWeddingBySubdomain, type WeddingData } from "@/lib/dummy-data";
import { normalizeDomain } from "@/features/onboarding/services/onboardingService";
import { extrasForCurrentDraft } from "@/features/invitation/services/localInvitationPreview";

export const Route = createFileRoute("/$slug")({ component: InvitationSlug });

function InvitationSlug() {
  const { slug } = Route.useParams();
  const [wedding, setWedding] = useState<WeddingData | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setWedding(slug === normalizeDomain(slug) ? getWeddingBySubdomain(slug) : null);
    setReady(true);
  }, [slug]);

  if (!ready) return <main className="p-8 text-center">Memuat pratinjau undangan…</main>;
  if (!wedding) return <main className="grid min-h-screen place-items-center p-8 text-center"><div>
    <h1 className="font-serif text-2xl">Undangan tidak ditemukan di browser ini</h1>
    <p className="mt-3 text-sm">Alamat sakinah.studio/{slug} belum diverifikasi atau dipublikasikan. Draft hanya dapat dibuka di browser tempat undangan disimpan.</p>
  </div></main>;
  return <main className="flex h-[100dvh] min-h-0 flex-col bg-stone-950">
    <div className="shrink-0 bg-amber-50 px-3 py-2 text-center text-xs text-amber-900">Pratinjau lokal — belum menjadi undangan publik.</div>
    <div className="min-h-0 flex-1"><MobileFrame themeId="t15" weddingData={wedding} extras={extrasForCurrentDraft(wedding)} embedded /></div>
  </main>;
}
