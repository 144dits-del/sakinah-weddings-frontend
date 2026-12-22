import React, { useState, useRef, useEffect } from "react";
import {
  Camera,
  QrCode,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Users,
  Clock,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Keyboard,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  extractInvitationQuery,
  verifyAndCheckIn,
  getCheckInStaffList,
  getGuests,
} from "../services/guestService";
import { WeddingGuest, CheckInVerificationResult } from "../types/guest";

interface QRCodeScannerProps {
  weddingSubdomain: string;
  coupleNames: string;
  staffNameParam?: string;
}

export const QRCodeScanner: React.FC<QRCodeScannerProps> = ({
  weddingSubdomain,
  coupleNames,
  staffNameParam,
}) => {
  const [manualCode, setManualCode] = useState("");
  const [activeStaff, setActiveStaff] = useState<string>(
    staffNameParam || "Rian (Pintu Utama)"
  );
  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Scan Result State
  const [inspectingGuest, setInspectingGuest] = useState<WeddingGuest | null>(null);
  const [verificationResult, setVerificationResult] = useState<CheckInVerificationResult | null>(null);
  const [actualAttendeesInput, setActualAttendeesInput] = useState<number>(1);
  const [lastSuccessGuest, setLastSuccessGuest] = useState<WeddingGuest | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const staffList = getCheckInStaffList(weddingSubdomain);

  // Stop camera on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Kamera tidak didukung pada browser ini. Silakan gunakan input kode manual.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
      toast.success("Kamera aktif. Arahkan ke QR Code undangan tamu.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Tidak dapat mengakses kamera.";
      setCameraError(msg);
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const switchCamera = () => {
    stopCamera();
    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
    setTimeout(() => startCamera(), 300);
  };

  // Process code (from camera decode or manual input)
  const handleVerifyCode = (codeOrToken: string) => {
    if (!codeOrToken.trim()) {
      toast.error("Silakan masukkan kode undangan.");
      return;
    }

    const trimmed = extractInvitationQuery(codeOrToken);
    if (!trimmed) {
      toast.error("Silakan masukkan kode undangan.");
      return;
    }
    // Pre-check guest state without committing yet to let staff confirm attendees
    const guests = getGuests(weddingSubdomain);
    const matched = guests.find(
      (g) =>
        g.invitationToken === trimmed ||
        g.invitationCode.toUpperCase() === trimmed.toUpperCase() ||
        g.id === trimmed
    );

    if (!matched) {
      setInspectingGuest(null);
      setVerificationResult({
        success: false,
        status: "INVALID_CODE",
        message: "QR Code atau Kode Undangan tidak valid atau tidak terdaftar pada acara ini.",
      });
      return;
    }

    if (matched.checkInStatus === "Sudah Datang") {
      setInspectingGuest(matched);
      setVerificationResult({
        success: false,
        status: "ALREADY_CHECKED_IN",
        message: `Undangan ini sudah digunakan pada ${
          matched.checkInTime
            ? new Date(matched.checkInTime).toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "sebelumnya"
        } oleh ${matched.checkInStaff || "Petugas"}.`,
        guest: matched,
      });
      return;
    }

    // Guest is valid and ready for check-in!
    setInspectingGuest(matched);
    setActualAttendeesInput(matched.rsvpAttendees || matched.quota || 1);
    setVerificationResult({
      success: true,
      status: "VALID",
      message: `Undangan Valid atas nama ${matched.name}.`,
      guest: matched,
    });
  };

  // Staff confirms check-in
  const handleConfirmCheckIn = () => {
    if (!inspectingGuest) return;

    const res = verifyAndCheckIn(
      weddingSubdomain,
      inspectingGuest.invitationCode,
      activeStaff,
      actualAttendeesInput
    );

    setVerificationResult(res);
    if (res.success && res.guest) {
      setLastSuccessGuest(res.guest);
      setInspectingGuest(null);
      setManualCode("");
      toast.success(`Check-in berhasil untuk ${res.guest.name}!`);
    } else {
      toast.error(res.message);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      {/* Header Info */}
      <div className="rounded-2xl border border-border bg-card p-5 text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 text-gold text-xs font-semibold">
          <ShieldCheck className="h-4 w-4" />
          Scanner Petugas Meja Penerima Tamu
        </div>
        <h2 className="font-display text-lg font-bold text-foreground">
          Scan QR Code Undangan Pernikahan
        </h2>
        <p className="font-serif text-sm text-gold font-medium">
          {coupleNames || "Radit & Nurul"}
        </p>

        {/* Staff Identity Selector */}
        <div className="pt-2 flex items-center justify-center gap-2 text-xs">
          <span className="text-muted-foreground">Petugas Jaga:</span>
          <select
            value={activeStaff}
            onChange={(e) => setActiveStaff(e.target.value)}
            className="rounded-lg border border-input bg-background px-2.5 py-1 text-xs font-semibold text-foreground shadow-xs"
          >
            {staffList.map((st) => (
              <option key={st.id} value={st.name}>
                {st.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Camera Scanner Viewport */}
      <div className="rounded-2xl border-2 border-border overflow-hidden bg-stone-950 relative shadow-xl">
        {cameraActive ? (
          <div className="relative aspect-[4/3] w-full flex items-center justify-center bg-black">
            <video
              ref={videoRef}
              playsInline
              className="w-full h-full object-cover"
            />
            {/* Viewfinder Target */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-56 h-56 border-2 border-gold rounded-2xl relative animate-pulse shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]">
                <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-white" />
                <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-white" />
                <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-white" />
                <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-white" />
              </div>
            </div>

            <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-2 z-20">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={switchCamera}
                className="rounded-full text-xs gap-1 bg-black/60 text-white hover:bg-black/80"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Ganti Kamera
              </Button>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={stopCamera}
                className="rounded-full text-xs"
              >
                Hentikan Kamera
              </Button>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center space-y-3">
            <div className="h-16 w-16 rounded-full bg-stone-900 border border-stone-800 text-gold flex items-center justify-center mx-auto shadow-inner">
              <Camera className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-white font-semibold text-sm">Pemindai Kamera Aktif</h3>
              <p className="text-stone-400 text-xs mt-1 max-w-xs mx-auto">
                Gunakan kamera HP atau tablet petugas untuk memindai QR code tiket tamu secara instan.
              </p>
            </div>

            {cameraError && (
              <div className="p-2.5 rounded-lg bg-destructive/20 border border-destructive/40 text-red-200 text-xs text-left max-w-sm mx-auto">
                {cameraError}
              </div>
            )}

            <Button
              type="button"
              onClick={startCamera}
              className="bg-gold hover:bg-gold/90 text-primary-foreground font-semibold rounded-full text-xs px-6 h-10 gap-2 shadow-md"
            >
              <Camera className="h-4 w-4" />
              Mulai Pindai Kamera HP
            </Button>
          </div>
        )}
      </div>

      {/* Manual Code Input Fallback */}
      <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Keyboard className="h-4 w-4 text-gold" />
          <Label className="text-xs font-semibold text-foreground">
            Input Kode Undangan Manual (Fallback)
          </Label>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Bila kamera tidak dapat digunakan atau tamu tidak membawa HP, masukkan kode undangan manual (contoh: <span className="font-mono text-gold font-bold">INV-104928</span>).
        </p>
        <div className="flex items-center gap-2">
          <Input
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="Masukkan kode INV-XXXXXX atau token..."
            className="text-xs h-10 font-mono uppercase"
          />
          <Button
            type="button"
            onClick={() => handleVerifyCode(manualCode)}
            className="bg-gold hover:bg-gold/90 text-primary-foreground text-xs h-10 px-5 rounded-xl shrink-0 gap-1.5"
          >
            Cek Kode <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Verification & Check-In Action Modal / Banner */}
      {verificationResult && (
        <div
          className={`rounded-2xl border p-5 shadow-lg space-y-4 animate-in fade-in slide-in-from-bottom-2 ${
            verificationResult.status === "VALID"
              ? "bg-emerald-500/10 border-emerald-500/40 text-foreground"
              : verificationResult.status === "ALREADY_CHECKED_IN"
              ? "bg-amber-500/10 border-amber-500/40 text-foreground"
              : "bg-destructive/10 border-destructive/40 text-foreground"
          }`}
        >
          {/* Status Header */}
          <div className="flex items-start gap-3">
            {verificationResult.status === "VALID" && (
              <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            )}
            {verificationResult.status === "ALREADY_CHECKED_IN" && (
              <AlertTriangle className="h-6 w-6 text-amber-500 shrink-0 mt-0.5" />
            )}
            {verificationResult.status === "INVALID_CODE" && (
              <XCircle className="h-6 w-6 text-destructive shrink-0 mt-0.5" />
            )}

            <div className="space-y-1 flex-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm">
                  {verificationResult.status === "VALID"
                    ? "UNDANGAN VALID"
                    : verificationResult.status === "ALREADY_CHECKED_IN"
                    ? "PERINGATAN: UNDANGAN SUDAH DIGUNAKAN"
                    : "QR CODE / KODE TIDAK VALID"}
                </span>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-background border border-border">
                  {verificationResult.status}
                </span>
              </div>
              <p className="text-xs leading-relaxed opacity-90">
                {verificationResult.message}
              </p>
            </div>
          </div>

          {/* Guest Information Details */}
          {inspectingGuest && (
            <div className="bg-background/80 rounded-xl p-4 border border-border/80 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-muted-foreground text-[10px] block">Nama Tamu</span>
                  <span className="font-bold text-sm text-foreground">{inspectingGuest.name}</span>
                </div>
                <div>
                  <span className="text-muted-foreground text-[10px] block">Kategori</span>
                  <span className="font-semibold text-foreground">{inspectingGuest.category}</span>
                </div>
                <div>
                  <span className="text-muted-foreground text-[10px] block">Kuota Kursi</span>
                  <span className="font-semibold text-foreground">{inspectingGuest.quota} Orang</span>
                </div>
                <div>
                  <span className="text-muted-foreground text-[10px] block">Status RSVP</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {inspectingGuest.rsvpStatus} ({inspectingGuest.rsvpAttendees || inspectingGuest.quota} org)
                  </span>
                </div>
              </div>

              {inspectingGuest.notes && (
                <div className="p-2 rounded bg-muted text-[11px]">
                  <b>Catatan Meja:</b> {inspectingGuest.notes}
                </div>
              )}

              {/* Ready to Check-In: Select Actual Attendees */}
              {verificationResult.status === "VALID" && (
                <div className="pt-2 border-t border-border space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">Jumlah Orang Datang Saat Ini:</Label>
                    <div className="flex items-center gap-1.5">
                      {Array.from({ length: inspectingGuest.quota }, (_, i) => i + 1).map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setActualAttendeesInput(num)}
                          className={`h-8 w-8 rounded-lg text-xs font-bold transition cursor-pointer ${
                            actualAttendeesInput === num
                              ? "bg-gold text-primary-foreground shadow-xs"
                              : "border border-border bg-card hover:bg-muted text-muted-foreground"
                          }`}
                        >
                          {num}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Button
                    type="button"
                    onClick={handleConfirmCheckIn}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-10 rounded-xl gap-2 mt-2 shadow-md cursor-pointer"
                  >
                    <UserCheck className="h-4 w-4" />
                    Konfirmasi Kedatangan ({actualAttendeesInput} Orang)
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Success Notification Banner */}
      {lastSuccessGuest && !inspectingGuest && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0 text-xs">
            <div className="font-bold text-emerald-700 dark:text-emerald-300">
              CHECK-IN BERHASIL!
            </div>
            <p className="text-muted-foreground mt-0.5">
              Selamat datang, <b>{lastSuccessGuest.name}</b> ({lastSuccessGuest.actualAttendees || 1} orang).
              Data kehadiran telah dicatat oleh <b>{lastSuccessGuest.checkInStaff}</b>.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
