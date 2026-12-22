import React, { useState, useEffect } from "react";
import { Sparkles, Crown, RotateCcw, AlertTriangle, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  PackageTier,
  getEffectivePackage,
  getDemoPackageOverride,
  setDemoPackageOverride,
  isDemoModeActive,
} from "../packagePermissions";
import { toast } from "sonner";

export const DemoPackageSwitcher: React.FC<{ className?: string }> = ({ className = "" }) => {
  const [effectivePkg, setEffectivePkg] = useState<PackageTier>("Sakinah");
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    setEffectivePkg(getEffectivePackage());
    setIsDemo(isDemoModeActive());

    const handlePkgChange = () => {
      setEffectivePkg(getEffectivePackage());
      setIsDemo(isDemoModeActive());
    };

    window.addEventListener("sakinah_package_changed", handlePkgChange);
    return () => window.removeEventListener("sakinah_package_changed", handlePkgChange);
  }, []);

  const handleSelectPackage = (tier: PackageTier) => {
    setDemoPackageOverride(tier);
    setEffectivePkg(tier);
    setIsDemo(true);
    if (tier === "Warahmah") {
      toast.success("Mode Demo Warahmah aktif! Otomatis membuka website full page...", { duration: 3500 });
      try {
        window.open("/preview?mode=fullpage", "_blank");
      } catch (err) {
        console.error("Gagal membuka window popup otomatis:", err);
      }
    } else {
      toast.success(`Mode Demo diaktifkan ke Paket ${tier}. Seluruh fitur paket ini kini terbuka untuk pengujian.`);
    }
  };

  const handleReset = () => {
    setDemoPackageOverride(null);
    setEffectivePkg(getEffectivePackage());
    setIsDemo(false);
    toast.info("Mode Demo direset. Kembali ke paket asli akun.");
  };

  return (
    <div className={`rounded-2xl border border-gold/40 bg-gradient-to-r from-gold/10 via-amber-500/5 to-transparent p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs ${className}`}>
      <div className="flex items-center gap-2.5">
        <div className="h-8 w-8 rounded-xl bg-gold/20 text-gold flex items-center justify-center shrink-0">
          <Sparkles className="h-4 w-4" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-foreground">Development Demo Mode</span>
            {isDemo ? (
              <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                MODE DEMO — Bukan Paket Berbayar
              </span>
            ) : (
              <span className="text-[9px] font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border">
                Paket Asli
              </span>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Coba seluruh fitur terkunci (Musik, Kado Digital, Wedding Wall, Galeri Unlimited, Custom Domain) untuk demo pengujian.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
        <div className="flex items-center bg-card border border-border rounded-xl p-1 shadow-xs">
          {(["Sakinah", "Mawaddah", "Warahmah"] as PackageTier[]).map((tier) => {
            const isSelected = effectivePkg === tier;
            return (
              <button
                key={tier}
                type="button"
                onClick={() => handleSelectPackage(tier)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1 ${
                  isSelected
                    ? "bg-gold text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                }`}
              >
                {tier === "Warahmah" && <Crown className="h-3 w-3" />}
                {tier}
              </button>
            );
          })}
        </div>

        {effectivePkg === "Warahmah" && (
          <a
            href="/preview?mode=fullpage"
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1.5 transition shadow-xs"
            title="Buka pratinjau website full page"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Lihat Website Full Page</span>
          </a>
        )}

        {isDemo && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="text-xs h-8 text-muted-foreground hover:text-destructive gap-1 px-2.5"
            title="Reset ke paket asli"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        )}
      </div>
    </div>
  );
};
