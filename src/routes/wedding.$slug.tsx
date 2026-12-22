import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MobileFrame } from "@/components/preview/MobileFrame";
import { getWeddingBySubdomain, type WeddingData } from "@/lib/dummy-data";
import { extrasForCurrentDraft } from "@/features/invitation/services/localInvitationPreview";
import { normalizeDomain } from "@/features/onboarding/services/onboardingService";
import { Heart } from "lucide-react";

export const Route = createFileRoute("/wedding/$slug")({
  component: WeddingPublicRoute,
});

/**
 * /wedding/:slug — Halaman undangan Sakinah (satu link untuk semua tamu).
 * Tidak menampilkan RSVP maupun QR check-in.
 */
function WeddingPublicRoute() {
  const { slug } = Route.useParams();
  const isGuestRoute = useRouterState({
    select: (state) => state.matches.some((match) => match.routeId === "/wedding/$slug/$guest"),
  });
  const [wedding, setWedding] = useState<WeddingData | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const normalized = normalizeDomain(slug);
    setWedding(normalized === slug ? getWeddingBySubdomain(normalized) : null);
    setReady(true);
  }, [slug]);

  // The personal invitation is a nested route; render its Outlet instead of
  // this public Sakinah page so its RSVP and QR workflow can mount.
  if (isGuestRoute) return <Outlet />;

  if (!ready) {
    return (
      <main className="min-h-screen bg-stone-950 text-stone-200 flex items-center justify-center p-6 text-center text-sm">
        Memuat undangan…
      </main>
    );
  }

  if (!wedding) {
    return (
      <main className="min-h-screen bg-stone-950 text-stone-200 flex items-center justify-center p-6 text-center">
        <div className="max-w-sm space-y-4">
          <Heart className="mx-auto h-10 w-10 text-gold opacity-60" />
          <h1 className="font-serif text-xl font-bold text-white">
            Undangan tidak ditemukan
          </h1>
          <p className="text-sm text-stone-400 leading-relaxed">
            Tautan <code className="text-gold">/wedding/{slug}</code> belum
            aktif atau belum dipublikasikan.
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
      {/* Sakinah: satu link umum, tanpa RSVP, tanpa QR */}
      <MobileFrame
        themeId={selectedTheme}
        weddingData={wedding}
        extras={extrasForCurrentDraft(wedding)}
        tierOverride="Sakinah"
        embedded
        // Tidak pass guestToken sehingga RSVP & QR tidak muncul (Sakinah)
      />
    </main>
  );
}
