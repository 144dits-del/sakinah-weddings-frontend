import React from "react";
import { Crown, Check, ArrowRight, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PACKAGE_CATALOG, type PackageTier } from "../packagePermissions";

interface PackageUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetTierDefault?: PackageTier;
  onSuccess?: () => void;
}

export const PackageUpgradeModal: React.FC<PackageUpgradeModalProps> = ({
  isOpen,
  onClose,
  targetTierDefault = "Mawaddah",
}) => {
  const selectedTarget: PackageTier = targetTierDefault === 'Sakinah' ? 'Mawaddah' : targetTierDefault;
  const targetMeta = PACKAGE_CATALOG[selectedTarget];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg p-6 bg-card border-border">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle className="text-base font-display font-semibold flex items-center gap-2">
            <Crown className="h-4 w-4 text-gold" /> Upgrade Paket Undangan Digital
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Current Package Indicator */}
          <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-muted/30 text-xs">
            <span className="text-muted-foreground">Paket Aktif Saat Ini:</span>
            <span className="font-bold text-foreground font-display px-2.5 py-0.5 rounded-full bg-muted border border-border">
              Lihat paket aktif per undangan di halaman pembayaran.
            </span>
          </div>

          {/* Select Target Tier */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-foreground">Pilih Paket Tujuan:</label>
            <div className="grid grid-cols-2 gap-3">
              {(["Mawaddah", "Warahmah"] as PackageTier[]).map((tier) => {
                const isSelected = selectedTarget === tier;
                const meta = PACKAGE_CATALOG[tier];
                return (
                  <div
                    key={tier}
                    onClick={() => { window.location.href = '/billing'; }}
                    className={`p-3.5 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between text-left ${
                      isSelected
                        ? "border-gold bg-gold/5 shadow-xs"
                        : "border-border bg-card hover:border-gold/40"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-display font-bold text-sm text-foreground">
                          {meta.displayName}
                        </span>
                        {meta.badge && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold bg-gold/20 text-gold">
                            {meta.badge}
                          </span>
                        )}
                      </div>
                      <div className="mt-2">
                        {meta.originalPrice && (
                          <span className="text-[10px] text-muted-foreground line-through mr-1.5">
                            Rp{meta.originalPrice.toLocaleString("id-ID")}
                          </span>
                        )}
                        <span className="text-base font-bold font-display text-gold">
                          Rp{meta.price.toLocaleString("id-ID")}
                        </span>
                        <span className="text-[10px] text-muted-foreground block">30 hari per undangan setelah pembayaran terverifikasi</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Feature Highlights of Target Tier */}
          <div className="rounded-2xl border border-border bg-muted/20 p-4 space-y-2">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-gold" />
              Fitur yang Anda dapatkan di {targetMeta.displayName}:
            </span>
            <ul className="space-y-1.5 text-xs text-muted-foreground pt-1">
              {targetMeta.features.slice(0, 5).map((f, i) => (
                <li key={i} className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Pricing Summary */}
          <div className="rounded-xl border border-gold/40 bg-card p-3 flex items-center justify-between text-xs">
            <div>
              <span className="text-muted-foreground block text-[11px]">Harga paket (tanpa proration):</span>
              <span className="text-lg font-bold font-display text-gold">
                Rp{targetMeta.price.toLocaleString("id-ID")}
              </span>
            </div>
            <div className="text-right text-[10px] text-muted-foreground">
              <span>Upgrade Warahmah mulai 30 hari baru; sisa Mawaddah hangus.</span>
            </div>
          </div>
        </div>

        <DialogFooter className="pt-2 border-t border-border flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="rounded-full text-xs"
          >
            Batal
          </Button>
          <Button asChild size="sm" className="bg-gold hover:bg-gold/90 text-primary-foreground font-semibold rounded-full text-xs gap-1.5 px-5 shadow-xs">
            <a href="/billing">Pilih undangan & bayar <ArrowRight className="h-3.5 w-3.5" /></a>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
