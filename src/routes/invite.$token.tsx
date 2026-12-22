import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MobileFrame } from "@/components/preview/MobileFrame";
import { getWeddingBySubdomain, type WeddingData } from "@/lib/dummy-data";
import { findGuestByToken } from "@/features/guests/services/guestService";
import { extrasForCurrentDraft } from "@/features/invitation/services/localInvitationPreview";
import { WeddingGuest } from "@/features/guests/types/guest";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/invite/$token")({
  component: InviteTokenRoute,
});

function InviteTokenRoute() {
  const { token } = Route.useParams();
  const [guest, setGuest] = useState<WeddingGuest | null>(null);
  const [wedding, setWedding] = useState<WeddingData | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (token) {
      const match = findGuestByToken(token);
      if (match) {
        // A token must never be displayed against another couple's local draft.
        const w = getWeddingBySubdomain(match.weddingId);
        if (w?.subdomain === match.weddingId) {
          setGuest(match.guest);
          setWedding(w);
        } else {
          setGuest(null);
          setWedding(null);
        }
      } else {
        setGuest(null);
        setWedding(null);
      }
    }
    setLoaded(true);
  }, [token]);

  if (!loaded) {
    return (
      <main className="min-h-screen bg-stone-950 text-stone-200 flex items-center justify-center p-6 text-center text-xs">
        Memuat undangan pernikahan...
      </main>
    );
  }

  if (!guest || !wedding) {
    return (
      <main className="min-h-screen bg-stone-950 text-stone-200 flex items-center justify-center p-6 text-center">
        <div className="max-w-md p-6 rounded-2xl border border-stone-800 bg-stone-900 space-y-4">
          <ShieldAlert className="h-10 w-10 text-amber-500 mx-auto" />
          <h1 className="font-serif text-xl font-bold text-white">Undangan Tidak Ditemukan</h1>
          <p className="text-xs text-stone-400 leading-relaxed">
            Tautan undangan personal tidak valid atau belum terdaftar pada sistem demo lokal. Pastikan Anda membuka tautan yang benar.
          </p>
          <Button
            size="sm"
            onClick={() => (window.location.href = "/")}
            className="rounded-full text-xs bg-gold hover:bg-gold/90 text-primary-foreground gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Beranda
          </Button>
        </div>
      </main>
    );
  }

  const selectedTheme =
    localStorage.getItem(`sakinah_selected_template_${wedding.subdomain}`) ||
    localStorage.getItem("sakinah_selected_template") ||
    "t15";

  return (
    <MobileFrame
      themeId={selectedTheme}
      weddingData={wedding}
      extras={extrasForCurrentDraft(wedding)}
      guestName={guest.name}
      guestAddress={guest.address}
      guestToken={guest.invitationToken}
      guestQuota={guest.quota}
    />
  );
}
