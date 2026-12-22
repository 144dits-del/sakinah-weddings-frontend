import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MobileFrame } from "@/components/preview/MobileFrame";
import { getWeddingBySubdomain, type WeddingData } from "@/lib/dummy-data";
import { normalizeDomain } from "@/features/onboarding/services/onboardingService";
import { extrasForCurrentDraft } from "@/features/invitation/services/localInvitationPreview";

export const Route = createFileRoute("/$slug/kepada/$guest")({ component: GuestSlug });

function GuestSlug() {
  const { slug, guest } = Route.useParams();
  const [wedding, setWedding] = useState<WeddingData | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setWedding(slug === normalizeDomain(slug) ? getWeddingBySubdomain(slug) : null);
    setReady(true);
  }, [slug]);
  if (!ready) return <main className="p-8 text-center">Memuat pratinjau undangan…</main>;
  if (!wedding) return <main className="min-h-screen p-8 text-center">Undangan tidak ditemukan di browser ini. Tautan belum dipublikasikan.</main>;
  const [guestName = "Tamu Kehormatan", guestAddress = ""] = guest.split("-");
  return <main className="flex h-[100dvh] min-h-0 flex-col bg-stone-950">
    <div className="shrink-0 bg-amber-50 px-3 py-2 text-center text-xs text-amber-900">Pratinjau tamu lokal — tautan publik belum aktif.</div>
    <div className="min-h-0 flex-1"><MobileFrame themeId="t15" weddingData={wedding} extras={extrasForCurrentDraft(wedding)} guestName={guestName} guestAddress={guestAddress} embedded /></div>
  </main>;
}
