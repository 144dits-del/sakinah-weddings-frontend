import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { MobileFrame } from "@/components/preview/MobileFrame";
import { emptyWedding, getStoredWeddingData, type WeddingData } from "@/lib/dummy-data";
import { loadInvitationExtras, emptyInvitationExtras, type InvitationExtras } from "@/features/invitation/services/invitationExtras";
import { getEffectivePackage } from "@/features/packages/packagePermissions";

export const Route = createFileRoute("/preview")({
  validateSearch: (search) => z.object({
    theme: z.string().optional(),
    invitationId: z.string().optional(),
    to: z.string().optional(),
    mode: z.string().optional(),
  }).parse(search),
  component: Preview,
});

function Preview() {
  const { to, mode } = Route.useSearch();
  const [wedding, setWedding] = useState<WeddingData>(emptyWedding);
  const [extras, setExtras] = useState<InvitationExtras>(emptyInvitationExtras);
  const [aesthetic, setAesthetic] = useState<"genz" | "classic">("genz");
  const [isFullPage, setIsFullPage] = useState<boolean>(false);
  const selectedTemplate = "t15";
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const refresh = () => {
      const current = getStoredWeddingData();
      setWedding(current);
      setExtras(loadInvitationExtras(localStorage.getItem("sakinah_user_email") || ""));
      if (getEffectivePackage() === "Warahmah" || mode === "fullpage") {
        setIsFullPage(true);
      }
      setLoaded(true);
    };
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("sakinah_template_changed", refresh);
    window.addEventListener("sakinah_package_changed", refresh);
    window.addEventListener("sakinah_invitation_extras_changed", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("sakinah_template_changed", refresh);
      window.removeEventListener("sakinah_package_changed", refresh);
      window.removeEventListener("sakinah_invitation_extras_changed", refresh);
    };
  }, [mode]);

  return (
    <main className="h-[100dvh] md:min-h-screen md:h-auto bg-stone-950 flex flex-col">
      <div className={`mx-auto w-full ${isFullPage ? "max-w-4xl" : "max-w-[430px]"} px-3 py-2 flex items-center justify-between shrink-0 bg-stone-900/90 border-b border-stone-800 text-xs transition-all duration-300`}>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAesthetic((prev) => (prev === "genz" ? "classic" : "genz"))}
            className="px-2.5 py-1 rounded-full text-[11px] font-semibold border flex items-center gap-1 cursor-pointer transition bg-stone-800 hover:bg-stone-700 text-stone-200 border-stone-700"
            title="Klik untuk beralih mode tema"
          >
            <span>{aesthetic === "genz" ? "✨ Sage Gen-Z" : "🍷 Burgundy Klasik"}</span>
            <span className="text-[9px] text-stone-400">⇆ Ganti</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFullPage((prev) => !prev)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border flex items-center gap-1 cursor-pointer transition ${
              isFullPage
                ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                : "bg-stone-800 hover:bg-stone-700 text-stone-200 border-stone-700"
            }`}
            title="Klik untuk beralih antara Mode Full Page dan Mode HP"
          >
            <span>{isFullPage ? "🖥️ Full Page" : "📱 Frame HP"}</span>
          </button>
        </div>
        <Link to="/dashboard" search={{ tab: "Dashboard" }} className="text-stone-300 hover:text-white px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-stone-700/60 transition font-medium">Kembali ke Dashboard</Link>
      </div>
      {!loaded ? <p className="p-8 text-center text-white">Memuat pratinjau…</p>
        : !wedding.groom.fullName && !wedding.bride.fullName ? (
          <p className="p-8 text-center text-white">Isi data kedua mempelai di dashboard terlebih dahulu.</p>
        ) : (
          <div className="flex-1 min-h-0 md:h-[840px] md:flex-none flex justify-center"><MobileFrame themeId={selectedTemplate} weddingData={wedding} extras={extras} guestName={to || "Tamu Undangan"} embedded aesthetic={aesthetic} fullPage={isFullPage} /></div>
        )}
    </main>
  );
}
