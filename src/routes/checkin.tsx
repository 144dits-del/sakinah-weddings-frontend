import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { QRCodeScanner } from "@/features/guests/components/QRCodeScanner";
import { getStoredWeddingData } from "@/lib/dummy-data";
import { canUseFeature, getEffectivePackage } from "@/features/packages/packagePermissions";
import { QrCode, ShieldCheck, UserCheck, ArrowLeft, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/checkin")({
  component: CheckinStaffRoute,
});

function CheckinStaffRoute() {
  const [weddingSubdomain, setWeddingSubdomain] = useState("");
  const [coupleNames, setCoupleNames] = useState("Pernikahan");
  const [qrEnabled, setQrEnabled] = useState(false);

  useEffect(() => {
    const data = getStoredWeddingData();
    if (data && data.subdomain) {
      setWeddingSubdomain(data.subdomain);
      const names = `${data.groom.nickname || data.groom.fullName} & ${data.bride.nickname || data.bride.fullName}`;
      setCoupleNames(names);
    }
  }, []);

  useEffect(() => {
    const refresh = () => setQrEnabled(canUseFeature(getEffectivePackage(), "qr_rsvp"));
    refresh();
    window.addEventListener("sakinah_package_changed", refresh);
    return () => window.removeEventListener("sakinah_package_changed", refresh);
  }, []);

  if (!qrEnabled) {
    return (
      <main className="min-h-screen bg-stone-950 text-stone-100 flex items-center justify-center p-6">
        <div className="max-w-sm space-y-4 text-center">
          <QrCode className="mx-auto h-10 w-10 text-gold" />
          <h1 className="text-xl font-semibold">Check-in QR untuk paket PRO</h1>
          <p className="text-sm text-stone-400">Upgrade ke Mawaddah (PRO) atau Warahmah untuk mengakses scanner QR.</p>
          <Button onClick={() => (window.location.href = "/dashboard?tab=Petugas%20Check-in")}>Kembali ke Dashboard</Button>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col">
      {/* Mobile-Friendly App Header */}
      <header className="sticky top-0 z-30 border-b border-stone-800 bg-stone-900/90 backdrop-blur-md px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-gold/20 text-gold flex items-center justify-center font-bold">
            <QrCode className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-xs font-bold text-white flex items-center gap-1.5">
              <span>Scanner Petugas Acara</span>
              <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-400 font-normal border border-emerald-500/30">
                Akses Terbatas
              </span>
            </h1>
            <p className="text-[10px] text-stone-400 flex items-center gap-1">
              <Heart className="h-2.5 w-2.5 text-gold inline" /> {coupleNames}
            </p>
          </div>
        </div>

        <Button
          size="sm"
          variant="ghost"
          onClick={() => (window.location.href = "/dashboard")}
          className="text-[11px] text-stone-400 hover:text-white h-7 px-2"
        >
          <ArrowLeft className="h-3 w-3 mr-1" /> Dashboard
        </Button>
      </header>

      {/* Main Scanner Container */}
      <main className="flex-1 p-3 md:p-6 max-w-xl mx-auto w-full">
        <QRCodeScanner
          weddingSubdomain={weddingSubdomain}
          coupleNames={coupleNames}
        />
      </main>

      <footer className="text-center p-3 text-[10px] text-stone-500 border-t border-stone-900">
        SakinahWeb Receptionist Check-in Portal &bull; Aman & Terenkripsi
      </footer>
    </div>
  );
}
