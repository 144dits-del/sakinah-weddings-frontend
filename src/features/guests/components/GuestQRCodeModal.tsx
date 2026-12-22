import React, { useRef } from "react";
import { Download, Share2, Copy, Check, QrCode, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { WeddingGuest } from "../types/guest";
import { generateQRCodeSVG } from "../services/qrService";
import { generateWhatsAppInvitationText } from "../services/guestService";

interface GuestQRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  guest: WeddingGuest | null;
  coupleNames: string;
  baseUrl?: string;
}

export const GuestQRCodeModal: React.FC<GuestQRCodeModalProps> = ({
  isOpen,
  onClose,
  guest,
  coupleNames,
  baseUrl,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = React.useState(false);

  if (!guest) return null;

  const origin = baseUrl || (typeof window !== "undefined" ? window.location.origin : "https://sakinahweb.id");
  const invitationUrl = `${origin}/invite/${guest.invitationToken}`;
  const qrSvg = generateQRCodeSVG(invitationUrl, { size: 180, color: "#1c1917", bgColor: "#ffffff" });

  const handleCopyLink = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(invitationUrl);
      setCopied(true);
      toast.success("Tautan undangan personal berhasil disalin!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShareWhatsApp = () => {
    const text = generateWhatsAppInvitationText(guest, coupleNames, invitationUrl);
    const cleanPhone = guest.whatsapp.replace(/\D/g, "");
    const waPhone = cleanPhone.startsWith("0") ? `62${cleanPhone.slice(1)}` : cleanPhone.startsWith("62") ? cleanPhone : `62${cleanPhone}`;
    const url = `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
  };

  const handleDownloadSVG = () => {
    const blob = new Blob([qrSvg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `QR-Undangan-${guest.name.replace(/\s+/g, "_")}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("QR Code berhasil diunduh.");
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md p-6 bg-card border-border">
        <DialogHeader className="flex flex-row items-center justify-between pb-2 border-b border-border">
          <DialogTitle className="text-sm font-display font-semibold flex items-center gap-2">
            <QrCode className="h-4 w-4 text-gold" />
            Kartu Undangan Digital & Tiket Masuk
          </DialogTitle>
        </DialogHeader>

        {/* Digital Card Pass */}
        <div
          ref={cardRef}
          className="my-3 rounded-2xl border-2 border-gold/40 bg-gradient-to-b from-stone-900 to-stone-950 p-6 text-stone-100 shadow-xl relative overflow-hidden text-center select-none"
        >
          {/* Decorative Corner Ornaments */}
          <div className="absolute top-2 left-2 text-gold/30 text-[10px] font-mono tracking-widest">❖ SAKINAHWEB</div>
          <div className="absolute top-2 right-2 text-gold/40 text-[9px] font-mono uppercase">{guest.category}</div>

          <div className="mt-4 mb-2 space-y-1">
            <span className="text-[10px] uppercase tracking-widest text-gold/90 font-semibold">
              WEDDING INVITATION & PASS
            </span>
            <h3 className="font-serif text-xl font-bold tracking-tight text-white">
              {coupleNames || "Radit & Nurul"}
            </h3>
          </div>

          <div className="my-3 py-2 border-y border-stone-800/80 space-y-1">
            <div className="text-[11px] text-stone-400">Kepada Yth. Bapak/Ibu/Saudara/i:</div>
            <div className="font-display text-base font-bold text-gold">{guest.name}</div>
            <div className="text-[11px] text-stone-300">
              {guest.rsvpStatus === "Hadir" && guest.rsvpAttendees ? (
                <>
                  Jumlah Tamu Hadir:{" "}
                  <span className="font-semibold text-white">{guest.rsvpAttendees} Orang</span>
                </>
              ) : (
                <>
                  Kuota Kursi:{" "}
                  <span className="font-semibold text-white">{guest.quota} Orang</span>
                </>
              )}
              {guest.notes && <span className="ml-2 text-stone-400">({guest.notes})</span>}
            </div>
            <div className="pt-1">
              <span
                className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                  guest.checkInStatus === "Sudah Datang"
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                    : "bg-gold/15 text-gold border-gold/30"
                }`}
              >
                {guest.checkInStatus === "Sudah Datang" ? "Sudah Check-in" : "Siap Check-in"}
              </span>
            </div>
          </div>

          {/* QR Code Container */}
          <div className="my-4 inline-block p-3 rounded-2xl bg-white shadow-md">
            <div dangerouslySetInnerHTML={{ __html: qrSvg }} />
          </div>

          <div className="space-y-1">
            <div className="font-mono text-xs font-semibold tracking-wider text-gold">
              {guest.invitationCode}
            </div>
            <p className="text-[10px] text-stone-400 max-w-xs mx-auto leading-relaxed">
              Tunjukkan QR Code ini kepada petugas ketika menghadiri acara pernikahan.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-1">
          <div className="grid grid-cols-3 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadSVG}
              className="text-xs rounded-xl h-9 gap-1.5"
            >
              <Download className="h-3.5 w-3.5 text-gold" />
              Unduh QR
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyLink}
              className="text-xs rounded-xl h-9 gap-1.5"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5 text-gold" />}
              {copied ? "Tersalin" : "Salin Link"}
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={handleShareWhatsApp}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs rounded-xl h-9 gap-1.5"
            >
              <Share2 className="h-3.5 w-3.5" />
              WhatsApp
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
