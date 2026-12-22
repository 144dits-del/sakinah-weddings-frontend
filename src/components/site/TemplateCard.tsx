import { Eye, Check, Sparkles, Smartphone, Music2, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Template } from "@/lib/dummy-data";
import { Link } from "@tanstack/react-router";

export function TemplateCard({ t }: { t: Template }) {
  return (
    <div className="group rounded-3xl border border-border/80 bg-card overflow-hidden shadow-md hover:shadow-2xl transition-all duration-300 flex flex-col">
      {/* Thumbnail / Visual Mockup Header */}
      <div className="relative aspect-[3/4] bg-gradient-to-b from-[#5a1c2d] via-[#3d1522] to-[#250912] overflow-hidden flex flex-col justify-between p-5 text-white select-none">
        {/* Decorative background aura */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_25%,rgba(199,169,121,0.22),transparent_70%)] pointer-events-none" />
        <div className="absolute inset-3 border border-[#c7a979]/30 rounded-2xl pointer-events-none" />

        {/* Top Badges */}
        <div className="relative z-10 flex items-center justify-between w-full">
          <div className="flex gap-1.5 flex-wrap">
            <Badge className="bg-[#c7a979] text-[#2d0c16] font-semibold hover:bg-[#d5b98a] border-none shadow-sm text-[11px] px-2.5 py-0.5">
              <Sparkles className="h-3 w-3 mr-1 inline" />
              Desain Aktif
            </Badge>
            <Badge variant="outline" className="border-[#c7a979]/50 text-[#fff8ee] bg-black/25 backdrop-blur-sm text-[11px] px-2.5 py-0.5">
              Mobile 4-Tab
            </Badge>
          </div>
          <span className="text-[10px] uppercase tracking-widest text-[#dec2a2] font-mono">
            EDISI 2026
          </span>
        </div>

        {/* Central Invitation Miniature */}
        <div className="relative z-10 my-auto text-center py-4 px-2">
          <div className="w-10 h-10 mx-auto mb-3 rounded-full bg-[#7a223a] border border-[#d4b58a]/60 shadow-[0_4px_16px_rgba(0,0,0,0.4)] flex items-center justify-center text-[#ffecb3] text-lg font-serif">
            ❦
          </div>
          <p className="text-[10px] uppercase tracking-[0.25em] text-[#dec2a2] font-serif mb-1.5">
            WALIMATUL 'URS
          </p>
          <h3 className="font-display text-2xl md:text-3xl font-normal text-[#fff9f0] tracking-wide leading-tight">
            Raditya <span className="font-serif italic text-[#dec2a2] text-xl">&amp;</span> Nabila
          </h3>
          <p className="mt-2 text-[11px] text-[#ebd4bc] font-light max-w-[20ch] mx-auto leading-relaxed">
            Sabtu, 28 November 2026 · Jakarta Selatan
          </p>

          {/* Mini Dock Mockup */}
          <div className="mt-5 inline-flex items-center gap-1 bg-[#1a060d]/70 backdrop-blur-md border border-[#c7a979]/40 rounded-full px-3 py-1 text-[9px] text-[#ebd4bc]">
            <span className="bg-[#7a223a] text-white px-2 py-0.5 rounded-full font-medium">Home</span>
            <span className="opacity-70 px-1">Acara</span>
            <span className="opacity-70 px-1">Galeri</span>
            <span className="opacity-70 px-1">RSVP</span>
          </div>
        </div>

        {/* Bottom Swatches Strip */}
        <div className="relative z-10 flex items-center justify-between pt-2 border-t border-[#c7a979]/20 text-[11px] text-[#dec2a2]">
          <span className="font-serif italic">Palet Warna Resmi</span>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-full bg-[#551a29] border border-[#c7a979]/60 shadow-sm" title="Deep Burgundy" />
            <span className="w-3.5 h-3.5 rounded-full bg-[#39131e] border border-[#c7a979]/60 shadow-sm" title="Dark Maroon" />
            <span className="w-3.5 h-3.5 rounded-full bg-[#c7a979] border border-white/40 shadow-sm" title="Champagne Gold" />
            <span className="w-3.5 h-3.5 rounded-full bg-[#fff8ee] border border-stone-300 shadow-sm" title="Ivory White" />
          </div>
        </div>
      </div>

      {/* Card Details & Actions */}
      <div className="p-6 space-y-4 flex-1 flex flex-col justify-between bg-card">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-xl font-bold text-foreground">
                {t.name}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Tema mobile premium dengan sistem navigasi 4-tab interaktif
              </p>
            </div>
            <span className="font-mono text-xs font-semibold px-2 py-1 rounded-md bg-secondary text-secondary-foreground">
              {t.type === "gratis" ? "Tersedia" : "Premium"}
            </span>
          </div>

          {/* Feature Highlights */}
          <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-[#8c6b38] flex-shrink-0" />
              <span>Amplop &amp; Wax Seal 3D</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Smartphone className="h-3.5 w-3.5 text-[#8c6b38] flex-shrink-0" />
              <span>Navigasi Dock Bawah</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Music2 className="h-3.5 w-3.5 text-[#8c6b38] flex-shrink-0" />
              <span>Audio Latar Otomatis</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Gift className="h-3.5 w-3.5 text-[#8c6b38] flex-shrink-0" />
              <span>Kado &amp; Salin Rekening</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-2 flex gap-3">
          <Link to="/preview" search={{ theme: t.id }} target="_blank" className="flex-1">
            <Button
              variant="outline"
              size="default"
              className="w-full cursor-pointer hover:bg-secondary/70 border-border text-foreground font-medium text-xs h-10 rounded-xl"
            >
              <Eye className="h-4 w-4 mr-1.5" />
              Buka Pratinjau
            </Button>
          </Link>
          <Link to="/wizard" className="flex-1">
            <Button
              size="default"
              className="w-full bg-[#6e1e33] hover:bg-[#83253e] text-[#fff8ee] cursor-pointer font-medium text-xs h-10 rounded-xl shadow-md transition-all"
            >
              Gunakan Desain
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
