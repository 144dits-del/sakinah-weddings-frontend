import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MobileFrame } from "@/components/preview/MobileFrame";
import { getWeddingBySubdomain, type WeddingData } from "@/lib/dummy-data";
import { extrasForCurrentDraft } from "@/features/invitation/services/localInvitationPreview";
import { normalizeDomain } from "@/features/onboarding/services/onboardingService";
import { findGuestBySlug } from "@/features/guests/services/guestService";
import { type WeddingGuest } from "@/features/guests/types/guest";
import { Heart, ShieldAlert, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/wedding/$slug/$guest")({
  component: WeddingGuestRoute,
});

/**
 * /wedding/:slug/:guest — Halaman undangan personal per tamu.
 * Mawaddah  → RSVP aktif, tanpa QR check-in
 * Warahmah  → RSVP aktif + QR muncul setelah submit "Hadir"
 *
 * :slug    = subdomain pasangan, misal "raditya-dila"
 * :guest   = slug nama tamu,     misal "budi-santoso"
 */
function WeddingGuestRoute() {
  const { slug, guest: guestSlug } = Route.useParams();
  const [wedding, setWedding] = useState<WeddingData | null>(null);
  const [guestData, setGuestData] = useState<WeddingGuest | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const normalized = normalizeDomain(slug);
    if (normalized !== slug) {
      setReady(true);
      return;
    }
    const w = getWeddingBySubdomain(normalized);
    if (!w) {
      setReady(true);
      return;
    }
    setWedding(w);
    // Cari tamu berdasarkan slug nama
    const found = findGuestBySlug(normalized, guestSlug);
    setGuestData(found);
    setReady(true);
  }, [slug, guestSlug]);

  if (!ready) {
    return (
      <main className="min-h-screen bg-stone-950 text-stone-200 flex items-center justify-center p-6 text-sm text-center">
        Memuat undangan…
      </main>
    );
  }

  if (!wedding) {
    return (
      <main className="min-h-screen bg-stone-950 text-stone-200 flex items-center justify-center p-6 text-center">
        <div className="max-w-sm p-6 rounded-2xl border border-stone-800 bg-stone-900 space-y-4">
          <ShieldAlert className="h-10 w-10 text-amber-500 mx-auto" />
          <h1 className="font-serif text-xl font-bold text-white">
            Undangan tidak ditemukan
          </h1>
          <p className="text-xs text-stone-400 leading-relaxed">
            Tautan <code className="text-gold">/wedding/{slug}</code> belum
            dipublikasikan atau belum ada di perangkat ini.
          </p>
          <Button
            size="sm"
            onClick={() => (window.location.href = "/")}
            className="rounded-full text-xs bg-gold hover:bg-gold/90 text-primary-foreground gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Beranda
          </Button>
        </div>
      </main>
    );
  }

  // Tamu tidak ditemukan di daftar — undangan tidak valid
  if (!guestData) {
    return (
      <main className="min-h-screen bg-stone-950 text-stone-200 flex items-center justify-center p-6 text-center">
        <div className="max-w-sm p-6 rounded-2xl border border-stone-800 bg-stone-900 space-y-4">
          <Heart className="h-10 w-10 text-gold opacity-60 mx-auto" />
          <h1 className="font-serif text-xl font-bold text-white">
            Tamu tidak terdaftar
          </h1>
          <p className="text-xs text-stone-400 leading-relaxed">
            Tautan undangan untuk{" "}
            <span className="text-gold font-semibold">{guestSlug}</span> tidak
            ditemukan pada pernikahan ini. Pastikan tautan yang Anda gunakan
            benar.
          </p>
        </div>
      </main>
    );
  }

  const selectedTheme =
    (typeof window !== "undefined" &&
      (localStorage.getItem(`sakinah_selected_template_${wedding.subdomain}`) ||
        localStorage.getItem("sakinah_selected_template"))) ||
    "t15";

  return (
    <main className="flex h-[100dvh] min-h-0 flex-col bg-stone-950">
      {/*
        Pass guestToken → MobileFrame akan:
        - Menampilkan sapaan nama tamu
        - Menampilkan RSVPForm dengan tombol Hadir/Tidak Hadir
        - Menampilkan QR check-in setelah RSVP "Hadir" jika tier = Warahmah
      */}
      <MobileFrame
        themeId={selectedTheme}
        weddingData={wedding}
        extras={extrasForCurrentDraft(wedding)}
        guestName={guestData.name}
        guestAddress={guestData.address}
        guestToken={guestData.invitationToken}
        guestQuota={guestData.quota}
        embedded
      />
    </main>
  );
}
