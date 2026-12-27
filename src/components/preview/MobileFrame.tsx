import React, { useState, useRef, useEffect } from "react";
import { Volume2, VolumeX, ArrowUp, QrCode, House, CalendarDays, Images, MessageCircle } from "lucide-react";
import { ACTIVE_THEME } from "@/lib/active-theme";
import { WeddingData, dummyWedding } from "@/lib/dummy-data";
import { weddingToInvitation } from "@/lib/dummy-invitation";
import { resolveTheme } from "@/lib/theme-resolver";

import { BurgundyInvitation } from "./BurgundyInvitation";
import { canUseFeature, getEffectivePackage, type PackageTier } from "@/features/packages/packagePermissions";
import type { InvitationExtras } from "@/features/invitation/services/invitationExtras";
import { builtinAudioUrl, DEFAULT_MUSIC_SELECTION, getEffectiveMusicSelection, parseYouTubeVideoUrl, type MusicSelection } from "@/features/media/services/musicService";
import { findGuestByToken } from "@/features/guests/services/guestService";
import { GuestQRCodeModal } from "@/features/guests/components/GuestQRCodeModal";

interface MobileFrameProps {
  themeId?: string;
  weddingData?: WeddingData;
  guestName?: string;
  guestAddress?: string;
  guestToken?: string;
  guestQuota?: number;
  tierOverride?: PackageTier;
  embedded?: boolean;
  extras?: InvitationExtras;
  aesthetic?: "classic" | "genz";
  fullPage?: boolean;
  /** Guest view: only server data, nothing from this browser and no demo content. */
  published?: boolean;
}

export const MobileFrame: React.FC<MobileFrameProps> = ({
  themeId = ACTIVE_THEME.id,
  weddingData = dummyWedding,
  guestName,
  guestAddress,
  guestToken,
  guestQuota,
  tierOverride,
  embedded = false,
  extras,
  aesthetic = "genz",
  fullPage = false,
  published = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isPlayingSound, setIsPlayingSound] = useState(false);
  const [rawTier, setRawTier] = useState<PackageTier>(() => getEffectivePackage());
  const readMusic = () => published
    ? DEFAULT_MUSIC_SELECTION
    : getEffectiveMusicSelection(weddingData.subdomain, getEffectivePackage());
  const [musicSelection, setMusicSelection] = useState<MusicSelection>(readMusic);

  const [audioError, setAudioError] = useState("");
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"home" | "acara" | "galeri" | "rsvp">("home");
  const tabs = [
    { id: "home" as const, label: "Home", Icon: House },
    { id: "acara" as const, label: "Acara", Icon: CalendarDays },
    { id: "galeri" as const, label: "Galeri", Icon: Images },
    { id: "rsvp" as const, label: "RSVP", Icon: MessageCircle },
  ].filter(({ id }) => !published || id === "home" || id === "acara"); // gallery and wishes are not on the server yet

  const scrollRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [matchedGuest, setMatchedGuest] = useState(() =>
    guestToken ? findGuestByToken(guestToken)?.guest || null : null
  );

  // Personal guest invitation routes (/wedding/:slug/:guest, /invite/:token) belong to Mawaddah/Warahmah;
  // when opened in a fresh guest browser where demo override is unset ("Sakinah"), default to Warahmah so RSVP + QR work.
  const tier: PackageTier =
    tierOverride ?? (guestToken && matchedGuest && rawTier === "Sakinah" ? "Warahmah" : rawTier);

  const themeConfig = resolveTheme(themeId);
  const invitation = weddingToInvitation(weddingData, themeConfig.id, published ? [] : undefined);
  const musicUrl = canUseFeature(tier, "bg_music") ? builtinAudioUrl(musicSelection) : null;
  const mainEvent = weddingData.mainEvent;

  useEffect(() => {
    const refresh = () => {
      setRawTier(getEffectivePackage());
      setMusicSelection(readMusic());
    };
    refresh();
    window.addEventListener("sakinah_music_updated", refresh);
    window.addEventListener("sakinah_package_changed", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("sakinah_music_updated", refresh);
      window.removeEventListener("sakinah_package_changed", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [weddingData.subdomain, published]);

  useEffect(() => { setAudioError(""); }, [musicUrl]);
  const externalVideo = tier === "Warahmah" && musicSelection.kind === "youtube"
    ? parseYouTubeVideoUrl(musicSelection.url) : null;

  useEffect(() => {
    const syncGuest = () => {
      setMatchedGuest(guestToken ? findGuestByToken(guestToken)?.guest || null : null);
    };
    syncGuest();
    window.addEventListener("sakinah_guests_updated", syncGuest);
    window.addEventListener("storage", syncGuest);
    return () => {
      window.removeEventListener("sakinah_guests_updated", syncGuest);
      window.removeEventListener("storage", syncGuest);
    };
  }, [guestToken]);

  const coupleTitle = `${weddingData.groom.nickname || weddingData.groom.fullName} & ${weddingData.bride.nickname || weddingData.bride.fullName}`;

  useEffect(() => {
    setIsPlayingSound(false);
    if (!musicUrl) { audioRef.current = null; return; }
    const audio = new Audio(musicUrl);
    audio.loop = true;
    audio.preload = "none";
    audioRef.current = audio;
    const onError = () => setAudioError("Berkas audio tidak dapat dimuat. Periksa koneksi atau pilih Tanpa Audio.");
    audio.addEventListener("error", onError);
    if (isOpen) {
      audio.play().then(() => setIsPlayingSound(true)).catch(() => {
        setIsPlayingSound(false);
        setAudioError("Browser membatasi pemutaran otomatis. Ketuk tombol suara untuk mencoba lagi.");
      });
    }
    return () => {
      audio.pause();
      audio.removeEventListener("error", onError);
      if (audioRef.current === audio) audioRef.current = null;
    };
  }, [musicUrl]);

  const playAudio = (audio: HTMLAudioElement) => {
    setAudioError("");
    audio.play().then(() => setIsPlayingSound(true)).catch(() => {
      setIsPlayingSound(false);
      setAudioError("Browser membatasi pemutaran otomatis. Ketuk tombol suara untuk mencoba lagi.");
    });
  };

  useEffect(() => {
    if (!isOpen || !musicUrl || !audioRef.current) return;
    const audio = audioRef.current;
    const sync = () => setIsPlayingSound(!audio.paused);
    audio.addEventListener("pause", sync);
    audio.addEventListener("ended", sync);
    audio.addEventListener("error", sync);
    return () => {
      audio.removeEventListener("pause", sync);
      audio.removeEventListener("ended", sync);
      audio.removeEventListener("error", sync);
    };
  }, [isOpen, musicUrl]);

  const handleOpenGate = () => {
    setIsOpen(true);
    if (musicUrl && audioRef.current) {
      playAudio(audioRef.current);
    }
  };

  const toggleSound = () => {
    if (!audioRef.current) return;
    if (isPlayingSound) {
      audioRef.current.pause();
      setIsPlayingSound(false);
    } else {
      playAudio(audioRef.current);
    }
  };

  const handleScroll = () => {
    if (scrollRef.current) {
      if (scrollRef.current.scrollTop > 300) {
        setShowScrollTop(true);
      } else {
        setShowScrollTop(false);
      }
    }
  };

  const scrollToTop = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const switchTab = (tab: typeof activeTab) => {
    setActiveTab(tab);
    setShowScrollTop(false);
    scrollRef.current?.scrollTo({ top: 0, behavior: "auto" });
  };

  return (
    <div className={`${embedded ? "w-full h-full" : "min-h-screen w-full md:py-6"} bg-stone-950 flex justify-center items-center px-0`}>
      {/* The frame owns its scroll area; the bottom nav remains outside it. */}
      <div 
        data-theme={themeConfig.id}
        data-aesthetic={aesthetic}
        className={`w-full ${fullPage ? "max-w-4xl md:rounded-2xl md:border-2 md:border-stone-800" : "max-w-[430px]"} ${embedded ? "h-full" : "h-[100dvh] md:h-[840px]"} bg-[var(--color-bg,#FFFFFF)] text-[var(--color-text,#09090B)] ${embedded ? "" : fullPage ? "" : "md:rounded-[2.5rem] md:border-4 md:border-stone-800"} overflow-hidden shadow-2xl relative flex flex-col pt-[env(safe-area-inset-top)] ${aesthetic === "genz" ? "is-genz" : ""}`}
      >
        {/* Floating Sound Toggle */}
        {isOpen && musicUrl && (
          <button
            type="button"
            className="absolute top-4 right-4 z-40 w-10 h-10 rounded-full bg-[var(--color-surface,#fff8ee)]/90 backdrop-blur text-[var(--color-primary,#681e32)] shadow-md border border-[var(--color-secondary,#c7a979)]/40 flex items-center justify-center cursor-pointer active:scale-95 hover:scale-105 transition"
            onClick={toggleSound}
            aria-label="Toggle Sound"
          >
            {isPlayingSound ? <Volume2 className="h-4 w-4 animate-pulse" /> : <VolumeX className="h-4 w-4 opacity-60" />}
          </button>
        )}

        {isOpen && audioError && <p role="alert" className="absolute top-16 right-3 z-40 max-w-[240px] rounded-lg bg-stone-950 p-2 text-xs text-white">{audioError}</p>}
        {isOpen && externalVideo && (
          <details className="absolute top-3 left-3 z-40 max-w-[230px] rounded-lg bg-stone-950/95 p-2 text-xs text-white shadow-lg">
            <summary className="cursor-pointer">Putar video musik eksternal</summary>
            <p className="mt-2">Video YouTube diputar manual, bukan audio latar otomatis. Pemutaran dapat dibatasi pemilik video.</p>
            <iframe title="Video musik eksternal undangan" src={externalVideo} className="mt-2 aspect-video w-[210px]" loading="lazy" allow="encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
          </details>
        )}

        {/* Floating Scroll to Top */}
        {isOpen && showScrollTop && (
          <button
            type="button"
            className="absolute bottom-24 right-4 z-40 w-10 h-10 rounded-full bg-[var(--color-primary,#681e32)] text-[#fff8ee] shadow-xl flex items-center justify-center cursor-pointer active:scale-95 hover:brightness-110 transition border border-[#d4b58a]/40"
            onClick={scrollToTop}
            aria-label="Scroll to Top"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        )}

        {!isOpen ? (
          <div className="w-full h-full overflow-y-auto overscroll-contain">
            <BurgundyInvitation data={invitation} tier={tier} extras={extras} mainEvent={mainEvent} timezone={weddingData.timezone} page="cover" guestName={guestName} guestAddress={guestAddress} onOpenInvitation={handleOpenGate} aesthetic={aesthetic} />
          </div>
        ) : (
          <>
            <div ref={scrollRef} onScroll={handleScroll} data-testid="invitation-scroll" className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none w-full animate-fade-in">
              <BurgundyInvitation data={invitation} tier={tier} extras={extras} mainEvent={mainEvent} timezone={weddingData.timezone} page="contents" tab={activeTab} guestName={guestName} guestAddress={guestAddress} guestToken={guestToken} guestQuota={guestQuota} aesthetic={aesthetic} published={published} />
            </div>
            <nav className="burgundy-bottom-nav" aria-label="Navigasi undangan" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
              {tabs.map(({ id, label, Icon }) => (
                <button key={id} type="button" onClick={() => switchTab(id)} aria-current={activeTab === id ? "page" : undefined} className={activeTab === id ? "is-active" : ""}>
                  <Icon size={18} strokeWidth={1.7} aria-hidden="true" /><span>{id === "rsvp" && tier === "Sakinah" ? "Ucapan" : label}</span>
                </button>
              ))}
            </nav>
          </>
        )}

        {/* Floating QR Pass Ticket Button (Warahmah, only after confirming Hadir) */}
        {isOpen && matchedGuest && canUseFeature(tier, "rsvp_unlimited") && matchedGuest.rsvpStatus === "Hadir" && (
          <button
            type="button"
            onClick={() => setQrModalOpen(true)}
            className="fixed md:absolute bottom-24 left-5 z-40 px-3.5 py-2 rounded-full bg-stone-900/90 text-gold border border-gold/40 shadow-xl flex items-center gap-1.5 text-xs font-semibold backdrop-blur-md cursor-pointer hover:bg-stone-900 active:scale-95 transition"
            aria-label="Lihat Tiket QR"
          >
            <QrCode className="h-4 w-4" />
            <span>Tiket QR Masuk</span>
          </button>
        )}

        {/* QR Pass Modal */}
        {matchedGuest && canUseFeature(tier, "rsvp_unlimited") && matchedGuest.rsvpStatus === "Hadir" && (
          <GuestQRCodeModal
            isOpen={qrModalOpen}
            onClose={() => setQrModalOpen(false)}
            guest={matchedGuest}
            coupleNames={coupleTitle}
          />
        )}
      </div>
    </div>
  );
};

export default MobileFrame;
