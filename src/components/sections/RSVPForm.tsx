import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  QrCode,
  RotateCcw,
  Send,
  Users,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { SectionWrapper } from "@/components/primitives/SectionWrapper";
import { SectionProps } from "./SectionProps";
import {
  cancelRSVP,
  findGuestByToken,
  submitRSVP,
} from "@/features/guests/services/guestService";
import { generateQRCodeSVG } from "@/features/guests/services/qrService";
import { RSVPStatus, WeddingGuest } from "@/features/guests/types/guest";

export const RSVPForm: React.FC<SectionProps> = ({
  data,
  guestName,
  guestToken,
  showQr = true,
  embedded = false,
}) => {
  const [currentGuest, setCurrentGuest] = useState<WeddingGuest | null>(() =>
    guestToken ? findGuestByToken(guestToken)?.guest || null : null
  );
  const [name, setName] = useState(
    guestName || currentGuest?.name || data.guest?.name || ""
  );
  const [attendance, setAttendance] = useState<"Hadir" | "Tidak Hadir">("Hadir");
  const [pax, setPax] = useState<string>(() =>
    String(Math.max(1, currentGuest?.rsvpAttendees || 1))
  );
  const [text, setText] = useState("");
  const [localWishes, setLocalWishes] = useState<
    { name: string; status: RSVPStatus; text: string }[]
  >([]);

  useEffect(() => {
    const sync = () => {
      if (!guestToken) {
        setCurrentGuest(null);
        return;
      }
      const found = findGuestByToken(guestToken)?.guest || null;
      setCurrentGuest(found);
      if (found) {
        setName(found.name);
      }
    };
    sync();
    window.addEventListener("sakinah_guests_updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("sakinah_guests_updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, [guestToken]);

  if (data.rsvp?.enabled === false) return null;

  const isConfirmedAttending = currentGuest?.rsvpStatus === "Hadir";
  const isConfirmedAbsent = currentGuest?.rsvpStatus === "Tidak Hadir";

  const qrPayload =
    currentGuest && typeof window !== "undefined"
      ? `${window.location.origin}/invite/${currentGuest.invitationToken}`
      : currentGuest?.invitationToken || "";
  const qrSvg =
    showQr && isConfirmedAttending && currentGuest
      ? generateQRCodeSVG(qrPayload, {
          size: 192,
          color: "#1c1917",
          bgColor: "#ffffff",
          margin: 2,
        })
      : "";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Silakan isi nama Anda.");
      return;
    }

    const parsedPax = parseInt(pax, 10);
    const paxNum =
      attendance === "Hadir"
        ? Number.isFinite(parsedPax) && parsedPax > 0
          ? parsedPax
          : 1
        : 0;

    if (!guestToken) {
      toast.error("RSVP hanya tersedia melalui tautan undangan personal.");
      return;
    }
    const saved = submitRSVP(guestToken, attendance, paxNum, text);
    if (!saved) {
      toast.error("Konfirmasi gagal disimpan. Periksa tautan undangan personal Anda.");
      return;
    }

    setCurrentGuest(saved);
    if (text.trim()) {
      setLocalWishes((prev) => [
        { name: saved.name, status: attendance, text: text.trim() },
        ...prev,
      ]);
      setText("");
    }

    if (attendance === "Hadir") {
      toast.success(
        showQr
          ? "Kehadiran terkonfirmasi! Tiket QR check-in Anda sudah terbit."
          : "Terima kasih! Konfirmasi kehadiran Anda telah tersimpan."
      );
    } else {
      toast.success("Konfirmasi ketidakhadiran tersimpan.");
    }
  };

  const handleCancelAbsent = () => {
    if (!guestToken) return;
    const reset = cancelRSVP(guestToken);
    if (!reset) {
      toast.error("Gagal membatalkan konfirmasi.");
      return;
    }
    setCurrentGuest(reset);
    setAttendance("Hadir");
    setPax("1");
    toast.success("Konfirmasi dibatalkan. Silakan pilih ulang status kehadiran Anda.");
  };

  const handleDownloadQr = () => {
    if (!qrSvg || !currentGuest) return;
    const blob = new Blob([qrSvg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Tiket-QR-${currentGuest.name.replace(/\s+/g, "_")}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Tiket QR berhasil diunduh.");
  };

  const body = (
    <div className="space-y-4">
      {isConfirmedAttending && currentGuest ? (
        <div className="burgundy-rsvp-mockup burgundy-rsvp-locked" data-testid="rsvp-confirmed-hadir">
          <div className="burgundy-rsvp-locked__badge">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Kehadiran Terkonfirmasi</span>
          </div>

          <div className="burgundy-rsvp-locked__summary">
            <div>
              <span>Nama Tamu</span>
              <strong>{currentGuest.name}</strong>
            </div>
            <div>
              <span>Jumlah Hadir</span>
              <strong className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5" />
                {currentGuest.rsvpAttendees || 1} Orang
              </strong>
            </div>
            {currentGuest.rsvpMessage && (
              <div className="burgundy-rsvp-locked__note">
                <span>Ucapan</span>
                <p>"{currentGuest.rsvpMessage}"</p>
              </div>
            )}
          </div>

          {showQr ? (
            <div className="burgundy-rsvp-qr" data-testid="rsvp-qr-ticket">
              <div className="burgundy-rsvp-qr__head">
                <QrCode className="h-4 w-4" />
                <span>TIKET QR CHECK-IN</span>
                <small className={currentGuest.checkInStatus === "Sudah Datang" ? "is-used" : ""}>
                  {currentGuest.checkInStatus === "Sudah Datang" ? "Sudah Check-in" : "Siap Check-in"}
                </small>
              </div>

              <div
                className="burgundy-rsvp-qr__code"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />

              <p className="burgundy-rsvp-qr__serial">{currentGuest.invitationCode}</p>
              <p className="burgundy-rsvp-qr__hint">
                Tunjukkan QR Code ini kepada petugas penerima tamu saat hadir di lokasi acara (berlaku 1x check-in).
              </p>

              <button
                type="button"
                onClick={handleDownloadQr}
                className="burgundy-rsvp-mockup__btn burgundy-rsvp-qr__download"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Unduh Tiket QR</span>
              </button>
            </div>
          ) : (
            <p className="burgundy-rsvp-locked__lock-note">
              Konfirmasi kehadiran telah dikunci (1x pengisian) dan tercatat untuk acara ini.
            </p>
          )}
        </div>
      ) : isConfirmedAbsent && currentGuest ? (
        <div className="burgundy-rsvp-mockup burgundy-rsvp-locked" data-testid="rsvp-confirmed-absent">
          <div className="burgundy-rsvp-locked__badge is-absent">
            <XCircle className="h-4 w-4 shrink-0" />
            <span>Konfirmasi Tidak Hadir</span>
          </div>

          <p className="burgundy-rsvp-locked__lock-note">
            Terima kasih <strong>{currentGuest.name}</strong> telah memberi kabar. Jika rencana Anda berubah dan berkenan hadir, Anda dapat membatalkan konfirmasi ini lalu mengisi ulang.
          </p>

          <button
            type="button"
            onClick={handleCancelAbsent}
            data-testid="rsvp-cancel-btn"
            className="burgundy-rsvp-cancel-btn"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Batalkan</span>
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="burgundy-rsvp-mockup">
          <div className="burgundy-rsvp-mockup__header">
            <span className="text-[11px] font-bold tracking-wider uppercase block">
              {showQr ? "Konfirmasi Kehadiran & Tiket QR" : "Konfirmasi Kehadiran"}
            </span>
          </div>

          <div className="burgundy-rsvp-mockup__field">
            <label htmlFor="rsvp-guest-name">Nama Tamu</label>
            <input
              id="rsvp-guest-name"
              type="text"
              className="burgundy-rsvp-mockup__input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama lengkap..."
              disabled={Boolean(guestToken)}
            />
            {guestToken && (
              <p className="text-[10px] opacity-75 mt-1">
                Nama terkunci sesuai undangan personal Anda.
              </p>
            )}
          </div>

          <div className="burgundy-rsvp-mockup__field">
            <label>Konfirmasi Kehadiran</label>
            <div className="burgundy-rsvp-mockup__options">
              <button
                type="button"
                aria-pressed={attendance === "Hadir"}
                className={attendance === "Hadir" ? "is-selected" : ""}
                onClick={() => setAttendance("Hadir")}
              >
                ✓ Hadir
              </button>
              <button
                type="button"
                aria-pressed={attendance === "Tidak Hadir"}
                className={attendance === "Tidak Hadir" ? "is-selected" : ""}
                onClick={() => setAttendance("Tidak Hadir")}
              >
                Tidak Hadir
              </button>
            </div>
          </div>

          {attendance === "Hadir" && (
            <div className="burgundy-rsvp-mockup__field">
              <label htmlFor="rsvp-guest-pax">Jumlah Tamu Hadir</label>
              <input
                id="rsvp-guest-pax"
                type="number"
                min={1}
                inputMode="numeric"
                className="burgundy-rsvp-mockup__input"
                value={pax}
                onChange={(e) => setPax(e.target.value)}
                placeholder="Masukkan jumlah tamu yang akan hadir"
              />
              {showQr && (
                <p className="text-[10px] opacity-75 mt-1">
                  Tiket QR akan langsung muncul setelah Anda mengirim konfirmasi hadir.
                </p>
              )}
            </div>
          )}

          <div className="burgundy-rsvp-mockup__field">
            <label htmlFor="rsvp-guest-note">Ucapan & Doa Restu (Opsional)</label>
            <textarea
              id="rsvp-guest-note"
              className="burgundy-rsvp-mockup__textarea"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Tuliskan ucapan & doa restu Anda untuk kedua mempelai..."
              rows={3}
            />
          </div>

          <button
            type="submit"
            className="burgundy-rsvp-mockup__btn inline-flex items-center justify-center gap-1.5"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Kirim Konfirmasi Kehadiran</span>
          </button>
        </form>
      )}

      {localWishes.length > 0 && (
        <div className="burgundy-wall">
          <div className="burgundy-wall__title">
            <span>Ucapan Anda</span>
          </div>
          <div className="burgundy-wall__feed">
            {localWishes.map((w, idx) => (
              <div key={idx} className="burgundy-wall__card">
                <div className="burgundy-wall__header">
                  <span className="burgundy-wall__name">{w.name}</span>
                  <span
                    className={`burgundy-wall__status ${
                      w.status === "Tidak Hadir" ? "is-absent" : ""
                    }`}
                  >
                    {w.status}
                  </span>
                </div>
                <p className="burgundy-wall__text">"{w.text}"</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  if (embedded) return body;

  return (
    <SectionWrapper id="rsvp" subTitle="RSVP" title="Konfirmasi Kehadiran & Doa Restu">
      {body}
    </SectionWrapper>
  );
};
