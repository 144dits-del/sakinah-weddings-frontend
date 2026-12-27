import React, { useEffect, useState } from "react";
import { CheckCircle2, Download, QrCode, RotateCcw, Users, XCircle } from "lucide-react";
import type { InvitationData } from "@/lib/types/invitation-data";
import type { InvitationExtras } from "@/features/invitation/services/invitationExtras";
import { canUseFeature, type PackageTier } from "@/features/packages/packagePermissions";
import { RSVPForm } from "@/components/sections/RSVPForm";
import { generateQRCodeSVG } from "@/features/guests/services/qrService";
import { v195Sections } from "./v195Sections";
import { eventTimestamp, mapLinks, remainingTime, safeImageUrl, videoEmbed } from "./burgundyMedia"; // Only vetted URLs become embeds.

interface BurgundyProps {
  data: InvitationData;
  page: "cover" | "contents";
  tier: PackageTier;
  guestName?: string;
  guestAddress?: string;
  guestToken?: string;
  guestQuota?: number;
  onOpenInvitation?: () => void;
  tab?: "home" | "acara" | "galeri" | "rsvp";
  extras?: InvitationExtras;
  mainEvent?: "akad" | "resepsi";
  timezone?: string;
  aesthetic?: "classic" | "genz";
  published?: boolean;
}

const dateText = (value?: string, options?: Intl.DateTimeFormatOptions) => {
  if (!value) return "Tanggal menyusul";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : new Intl.DateTimeFormat("id-ID", {
    day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta", ...options,
  }).format(d);
};

const Countdown: React.FC<{ target: number }> = ({ target }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const units = remainingTime(target, now);
  return <div className="burgundy-countdown" role="timer" aria-label={now >= target ? "Hari pernikahan telah tiba" : `Menuju acara: ${units[0]} hari, ${units[1]} jam, ${units[2]} menit`}>
    {now >= target ? <p>Hari bahagia telah tiba</p> : units.map((unit, i) => <div key={i}><strong>{String(unit).padStart(2, "0")}</strong><span>{["Hari", "Jam", "Menit", "Detik"][i]}</span></div>)}
  </div>;
};

export const BurgundyInvitation: React.FC<BurgundyProps> = ({
  data, page, tier, guestName, guestAddress, guestToken, guestQuota, onOpenInvitation, tab = "home", extras, mainEvent, timezone,
  aesthetic = "genz",
  published = false,
}) => {
  // Sample song, counter, dress code and hashtags were never entered by the couple.
  const showDemoExtras = aesthetic === "genz" && !published;
  const [activePhoto, setActivePhoto] = useState<string | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [activeVideo, setActiveVideo] = useState<string | null>(null);
  const [openMaps, setOpenMaps] = useState<number[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [loveCount, setLoveCount] = useState(1420);
  const [hearts, setHearts] = useState<{ id: number; left: number }[]>([]);
  const [copiedTag, setCopiedTag] = useState(false);

  // RSVP & Wedding Wall interactive state for demo / preview
  const [demoGuestName, setDemoGuestName] = useState(guestName || "Tamu Undangan");
  const [demoAttendance, setDemoAttendance] = useState<"Hadir" | "Tidak Hadir">("Hadir");
  const [demoPax, setDemoPax] = useState("1");
  const [demoMessage, setDemoMessage] = useState("");
  const [demoSubmitted, setDemoSubmitted] = useState(false);
  const [demoRsvpStatus, setDemoRsvpStatus] = useState<"idle" | "Hadir" | "Tidak Hadir">("idle");
  const [demoConfirmedPax, setDemoConfirmedPax] = useState<number>(1);
  const [demoWishes, setDemoWishes] = useState<Array<{ name: string; attendance: string; text: string; time: string }>>(() => [
    { name: "Alissa & Rama", attendance: "Hadir", text: "Selamat menempuh hidup baru Radit & Nabila! Semoga selalu dilimpahkan keberkahan dan kebahagiaan seumur hidup.", time: "Baru saja" },
    { name: "Dimas Pratama", attendance: "Hadir", text: "Barakallahu lakuma wa baraka alaikuma wa jama'a bainakuma fii khoir. Sakinah mawaddah warahmah selalu!", time: "1 jam yang lalu" },
    { name: "Fathia Zahra", attendance: "Hadir", text: "Congrats bestiee! Lancar sampai hari H yaa, can't wait to see both of you ✨", time: "3 jam yang lalu" },
  ]);

  useEffect(() => {
    setDemoRsvpStatus("idle");
    setDemoSubmitted(false);
  }, [tier]);

  const handleDemoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!demoGuestName.trim()) {
      alert("Silakan masukkan nama Anda.");
      return;
    }
    if (tier === "Sakinah" && !demoMessage.trim()) {
      alert("Silakan tuliskan ucapan atau doa restu Anda.");
      return;
    }
    if (demoMessage.trim()) {
      const newEntry = {
        name: demoGuestName.trim(),
        attendance: tier === "Sakinah" ? "" : demoAttendance,
        text: demoMessage.trim(),
        time: "Baru saja",
      };
      setDemoWishes((prev) => [newEntry, ...prev]);
      setLoveCount((c) => c + 1);
    }
    if (tier !== "Sakinah") {
      const parsedPax = parseInt(demoPax, 10);
      setDemoConfirmedPax(
        demoAttendance === "Hadir" ? (Number.isFinite(parsedPax) && parsedPax > 0 ? parsedPax : 1) : 0
      );
      setDemoRsvpStatus(demoAttendance);
    }
    setDemoSubmitted(true);
    setDemoMessage("");
  };

  const demoQrSvg =
    canUseFeature(tier, "rsvp_unlimited") && demoRsvpStatus === "Hadir"
      ? generateQRCodeSVG(
          `demo_warahmah:${data.couple.groom.nickname}-${data.couple.bride.nickname}:${demoGuestName.trim() || "Tamu"}:${demoConfirmedPax}`,
          { size: 184, color: "#1c1917", bgColor: "#ffffff", margin: 2 }
        )
      : "";

  const handleSendLove = () => {
    setLoveCount((c) => c + 1);
    const newId = Date.now() + Math.random();
    const newLeft = 20 + Math.random() * 60;
    setHearts((prev) => [...prev.slice(-8), { id: newId, left: newLeft }]);
    setTimeout(() => {
      setHearts((prev) => prev.filter((h) => h.id !== newId));
    }, 1200);
  };

  const first = data.events.find(event => mainEvent && event.label.toLowerCase().includes(mainEvent)) || data.events[0];
  const target = eventTimestamp(first, timezone);
  const slides = canUseFeature(tier, "photo_slideshow") ? (extras?.slides || []).map(safeImageUrl).filter((url): url is string => !!url) : [];
  const story = canUseFeature(tier, "love_story") ? (extras ? extras.story : data.loveStory || []) : [];
  const gift = canUseFeature(tier, "gift_registry") ? (extras ? extras.gift : data.gift) : null;
  const videoUrls = canUseFeature(tier, "video_gallery") ? (extras?.videos || []).map(videoEmbed).filter((url): url is string => !!url) : [];
  useEffect(() => { setActiveVideo(null); }, [tab]);
  useEffect(() => { setSlideIndex(0); }, [extras?.slides]);
  useEffect(() => {
    if (page !== "cover" || slides.length < 2) return;
    const timer = window.setInterval(() => setSlideIndex(current => (current + 1) % slides.length), 4500);
    return () => window.clearInterval(timer);
  }, [page, slides.length]);
  const bride = data.couple.bride.nickname || data.couple.bride.fullName || "Mempelai Wanita";
  const groom = data.couple.groom.nickname || data.couple.groom.fullName || "Mempelai Pria";
  const names = `${bride} & ${groom}`;
  const polaroidPhoto = data.cover.coverImageUrl || data.couple.bride.photoUrl || data.couple.groom.photoUrl;
  const images = data.gallery?.images || [];
  const plan = v195Sections(tier, images.length);
  const sections = new Set(plan.sections);

  if (page === "cover") return (
    <main
      className={`burgundy-invitation burgundy-cover ${aesthetic === "genz" ? "is-genz" : ""}`}
      data-theme="t15"
      data-aesthetic={aesthetic}
      aria-label="Sampul undangan"
    >
      <div className="burgundy-pearls" aria-hidden="true">✦ · ✦ · ✦</div>
      <p className="burgundy-overline">{aesthetic === "genz" ? "✦ SPECIAL WEDDING INVITATION ✦" : "THE WEDDING OF"}</p>
      <h1>{bride}<span>&amp;</span>{groom}</h1>
      <p className="burgundy-date">{dateText(first?.date, { weekday: "long" })}</p>
      {slides.length > 0 && <div className="burgundy-cover-slides" aria-label="Slide sampul">
        <img src={slides[slideIndex % slides.length]} alt={`Slide sampul ${slideIndex % slides.length + 1}`} />
        {slides.length > 1 && <div className="burgundy-slide-controls"><button type="button" onClick={() => setSlideIndex((slideIndex + slides.length - 1) % slides.length)} aria-label="Slide sebelumnya">‹</button><span>{slideIndex % slides.length + 1} / {slides.length}</span><button type="button" onClick={() => setSlideIndex((slideIndex + 1) % slides.length)} aria-label="Slide berikutnya">›</button></div>}
      </div>}
      <div className="burgundy-envelope">
        {aesthetic === "genz" && <div className="genz-tape" aria-hidden="true" />}
        <div className="burgundy-envelope__flap" aria-hidden="true" />
        <div className="burgundy-letter">
          <p>{aesthetic === "genz" ? "YOU ARE INVITED BESTIE ✨" : "UNDANGAN PERNIKAHAN"}</p>
          <span>Kepada Yth.</span>
          <b>{guestName || data.guest?.name || "Tamu Undangan"}</b>
          {guestAddress ? <small>di {guestAddress}</small> : <small>di Tempat</small>}
        </div>
        <span className="burgundy-seal" aria-hidden="true">{aesthetic === "genz" ? "♥" : "❦"}</span>
      </div>
      <button className="burgundy-action" type="button" onClick={onOpenInvitation}>
        {aesthetic === "genz" ? "Buka Undangan ✨" : "Buka Undangan"} <span aria-hidden="true">↗</span>
      </button>
      <p className="burgundy-cover__foot">Dengan penuh cinta, kami mengundang Anda</p>
    </main>
  );

  return (
    <article
      className={`burgundy-invitation burgundy-story ${aesthetic === "genz" ? "is-genz" : ""}`}
      data-theme="t15"
      data-aesthetic={aesthetic}
      aria-label={`Undangan pernikahan ${names}`}
    >
      {tab === "home" && <section className="burgundy-panel burgundy-nav-home">
        <div className="burgundy-panel__inner">
          <p className="burgundy-overline">{aesthetic === "genz" ? "✨ OFFICIAL WEDDING INVITATION ✨" : "✦ THE WEDDING OF ✦"}</p>
          <h2>{bride}<span> &amp; </span>{groom}</h2>
          {aesthetic === "genz" ? (
            <div className="genz-polaroid-card">
              <div className="genz-tape" aria-hidden="true" />
              {polaroidPhoto ? (
                <img src={polaroidPhoto} alt={`Foto ${names}`} />
              ) : (
                <div className="burgundy-portrait-empty" style={{ height: "200px" }} aria-hidden="true">
                  <span className="burgundy-portrait-empty__icon">📸</span>
                  <span>OUR MOMENTS</span>
                </div>
              )}
              <div className="genz-polaroid-caption">
                the beginning of us 🤍
              </div>
            </div>
          ) : (
            <div className="burgundy-nav-portrait">
              {data.cover.coverImageUrl ? <img src={data.cover.coverImageUrl} alt={`Foto ${names}`} /> : <div className="burgundy-portrait-empty" aria-hidden="true"><span className="burgundy-portrait-empty__icon">❦</span><span>FOTO PASANGAN</span></div>}
            </div>
          )}

          {showDemoExtras && (
            <div className="genz-player-widget">
              <div className="genz-vinyl">💿</div>
              <div className="genz-player-info">
                <div className="genz-player-label">Now Playing • Wedding Track</div>
                <div className="genz-player-title">Dua Cincin • Lo-Fi Acoustic</div>
              </div>
              <div className="genz-waveforms" aria-hidden="true">
                <span /><span /><span /><span /><span />
              </div>
            </div>
          )}

          <p>Dengan penuh cinta, kami mengundang {guestName || "Bapak/Ibu/Saudara/i"} untuk hadir dan merayakan hari bahagia kami.</p>
          <p className="burgundy-date">{dateText(first?.date, { weekday: "long" })}</p>
          {target !== null && <><p className="burgundy-overline">MENUJU HARI BAHAGIA</p><Countdown target={target} /></>}

          {showDemoExtras && (
            <div className="genz-love-section">
              {hearts.map((h) => (
                <span
                  key={h.id}
                  className="genz-floating-heart"
                  style={{ left: `${h.left}%` }}
                >
                  💖
                </span>
              ))}
              <button
                type="button"
                className="genz-love-btn"
                onClick={handleSendLove}
              >
                <span>Kirim Cinta &amp; Doa ✨</span>
                <span>❤️</span>
              </button>
              <p className="genz-love-counter">
                {loveCount.toLocaleString("id-ID")} doa restu telah terkirim
              </p>
            </div>
          )}
        </div>
      </section>}
      {tab === "home" && sections.has("opening") && <section className="burgundy-panel burgundy-intro">
        <div className="burgundy-panel__inner">
          <p className="burgundy-ornament" aria-hidden="true">✦ ❀ ✦</p>
          <p className="burgundy-overline">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
          <h2>{names}</h2>
          <p className="burgundy-date">{dateText(first?.date, { weekday: "long" })}</p>
          <p className="burgundy-intro__copy">Dengan rahmat Allah SWT, kami mengundang {guestName || "Bapak/Ibu/Saudara/i"} untuk hadir dan memberikan doa restu pada hari bahagia kami.</p>
          {data.openingQuote?.text && <blockquote>“{data.openingQuote.text}”<cite>{data.openingQuote.source}</cite></blockquote>}
        </div>
      </section>}

      {tab === "home" && sections.has("couple") && <section className="burgundy-panel burgundy-couple">
        <div className="burgundy-panel__inner">
          <p className="burgundy-overline">DUA HATI, SATU JANJI</p>
          <h2>Mempelai</h2>
          {[data.couple.bride, data.couple.groom].map((person, i) => (
            <React.Fragment key={i}>
              {i > 0 && <span className="burgundy-ampersand">&amp;</span>}
              <div className="burgundy-person">
                {person.photoUrl ? <img src={person.photoUrl} alt={`Foto ${person.fullName}`} loading="lazy" /> : <div className="burgundy-person__placeholder" aria-hidden="true">✿</div>}
                <p className="burgundy-overline">{i === 0 ? "MEMPELAI WANITA" : "MEMPELAI PRIA"}</p>
                <h3>{person.fullName || (i === 0 ? "Mempelai Wanita" : "Mempelai Pria")}</h3>
                {person.parentInfo && <p>{person.parentInfo}</p>}
              </div>
            </React.Fragment>
          ))}
        </div>
      </section>}

      {tab === "acara" && sections.has("events") && <section className="burgundy-panel burgundy-events">
        <div className="burgundy-panel__inner">
          <p className="burgundy-overline">SAVE THE DATE</p>
          <h2>Rangkaian Acara</h2>
          {data.events.length > 0 ? (
            data.events.map((event, i) => <div className="burgundy-event" key={`${event.label}-${i}`}>
              <p className="burgundy-overline">SESI {String(i + 1).padStart(2, "0")}</p>
              <h3>{event.label}</h3>
              <strong>{dateText(event.date, { weekday: "long" })}</strong>
              <p>{event.timeStart}{event.timeEnd && event.timeEnd !== event.timeStart ? ` – ${event.timeEnd}` : ""}</p>
              <div className="burgundy-event__rule" aria-hidden="true" />
              <p>{event.venueName}</p>
              {event.venueAddress && event.venueAddress !== event.venueName && <p>{event.venueAddress}</p>}
              {(() => {
                const links = mapLinks(event.mapUrl, event.venueName, event.venueAddress);
                return <>{links.href && <a href={links.href} target="_blank" rel="noopener noreferrer">Lihat lokasi ↗</a>}
                  {links.embed && <><button className="burgundy-map-toggle" type="button" aria-expanded={openMaps.includes(i)} onClick={() => setOpenMaps(current => current.includes(i) ? current.filter(index => index !== i) : [...current, i])}>{openMaps.includes(i) ? "Tutup peta" : "Tampilkan peta"}</button>
                    {openMaps.includes(i) && <iframe className="burgundy-map" title={`Peta ${event.label}`} src={links.embed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />}</>}
                </>;
              })()}
            </div>)
          ) : (
            <div className="burgundy-event" style={{ textAlign: "center", padding: "1.5rem 1rem" }}>
              <p className="burgundy-overline">SEGERA HADIR</p>
              <h3>Jadwal Acara</h3>
              <p style={{ fontSize: "0.85rem", opacity: 0.85 }}>Detail tanggal dan lokasi akad &amp; resepsi sedang disiapkan.</p>
            </div>
          )}

          {showDemoExtras && (
            <div className="genz-dresscode-card">
              <p className="burgundy-overline">OUTFIT INSPIRATION</p>
              <h3 style={{ fontSize: "1.35rem", margin: "6px 0 2px", color: "#283618", fontWeight: 700 }}>
                Aesthetic Dress Code 🎨
              </h3>
              <p style={{ fontSize: "0.8rem", color: "#606c38" }}>
                Nuansa Matcha, Sage, Warm Cream &amp; Terracotta
              </p>
              <div className="genz-swatches">
                <div className="genz-swatch-item">
                  <div className="genz-swatch-circle" style={{ background: "#52796F" }} />
                  <span className="genz-swatch-label">Matcha</span>
                </div>
                <div className="genz-swatch-item">
                  <div className="genz-swatch-circle" style={{ background: "#354F52" }} />
                  <span className="genz-swatch-label">Sage</span>
                </div>
                <div className="genz-swatch-item">
                  <div className="genz-swatch-circle" style={{ background: "#FEFAE0" }} />
                  <span className="genz-swatch-label">Cream</span>
                </div>
                <div className="genz-swatch-item">
                  <div className="genz-swatch-circle" style={{ background: "#DDA15E" }} />
                  <span className="genz-swatch-label">Oat</span>
                </div>
                <div className="genz-swatch-item">
                  <div className="genz-swatch-circle" style={{ background: "#E07A5F" }} />
                  <span className="genz-swatch-label">Terracotta</span>
                </div>
              </div>
              <p style={{ fontSize: "0.76rem", color: "#666", maxWidth: "30ch", margin: "0 auto", lineHeight: 1.5 }}>
                Outfit santai elegan atau formal aesthetic sangat kami sambut. Bersiaplah untuk foto polaroid bersama kami! 📸
              </p>
            </div>
          )}
        </div>
      </section>}

      {tab === "home" && sections.has("love-story") && story.length > 0 && <section className="burgundy-panel burgundy-extras">
        <div className="burgundy-panel__inner"><p className="burgundy-overline">KISAH KAMI</p><h2>Our Story</h2>
          {story.map((item, i) => <div className="burgundy-story-item" key={i}><small>{item.date}</small><h3>{item.title}</h3><p>{item.description}</p></div>)}
        </div>
      </section>}

      {tab === "galeri" && <section className="burgundy-panel burgundy-gallery">
        <div className="burgundy-panel__inner"><p className="burgundy-overline">✦ MOMEN KAMI ✦</p><h2>Galeri Kami</h2>
          <p>Setiap foto menyimpan cerita indah kami.</p>
          {images.length === 0 && videoUrls.length === 0 && (
            <div className="burgundy-gallery-empty">
              <div className="burgundy-gallery-empty__icon" aria-hidden="true">✦ ❀ ✦</div>
              <h3>Momen Bahagia</h3>
              <p>Foto dan video kenangan akan segera ditampilkan untuk melengkapi hari istimewa ini.</p>
              <span className="burgundy-gallery-empty__notice">Galeri Foto &amp; Video</span>
            </div>
          )}
          <div className="burgundy-gallery__grid">{images.slice(0, plan.maxPhotos).map((image, i) => <button type="button" key={`${image.url}-${i}`} onClick={() => setActivePhoto(image.url)} aria-label={`Perbesar foto ${i + 1}`}><img src={image.url} alt={image.caption || `Foto ${i + 1}`} loading="lazy" /></button>)}</div>
          {videoUrls.length > 0 && <div className="burgundy-videos"><p className="burgundy-overline">VIDEO KENANGAN</p><h3>Potret Bergerak</h3>
            {videoUrls.map((url, i) => <div className="burgundy-video" key={`${url}-${i}`}>{activeVideo === url ? <><iframe title={`Video pernikahan ${i + 1}`} src={url} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen /><button type="button" onClick={() => setActiveVideo(null)}>Tutup video</button></> : <button type="button" onClick={() => setActiveVideo(url)}>Putar video {i + 1} ▶</button>}</div>)}
          </div>}

          {showDemoExtras && (
            <div className="genz-hashtag-box">
              <p className="burgundy-overline">OFFICIAL HASHTAGS</p>
              <h3 style={{ fontSize: "1.25rem", margin: "6px 0 8px", color: "#283618", fontWeight: 700 }}>
                Tag Momen Seru Kalian 📸
              </h3>
              <p style={{ fontSize: "0.78rem", color: "#606c38", marginBottom: "12px" }}>
                Gunakan hashtag resmi ini saat mengunggah di Instagram Story &amp; TikTok:
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "6px" }}>
                <span className="genz-tag-pill">#DitsNabilaEverAfter</span>
                <span className="genz-tag-pill">#FromDMsToAltar</span>
              </div>
              <button
                type="button"
                className="burgundy-copy-btn"
                style={{ marginTop: "14px", marginInline: "auto" }}
                onClick={() => {
                  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
                    navigator.clipboard.writeText("#DitsNabilaEverAfter #FromDMsToAltar");
                  }
                  setCopiedTag(true);
                  setTimeout(() => setCopiedTag(false), 2000);
                }}
              >
                <span>{copiedTag ? "✓ Tersalin ke Clipboard!" : "⎘ Salin Semua Hashtag"}</span>
              </button>
            </div>
          )}
        </div>
      </section>}

      {tab === "rsvp" && <section className="burgundy-panel burgundy-rsvp">
        <div className="burgundy-panel__inner"><p className="burgundy-overline">{tier === "Sakinah" ? "✦ DOA RESTU ✦" : "✦ KONFIRMASI KEHADIRAN ✦"}</p><h2>{tier === "Sakinah" ? "Ucapan & Doa Restu" : "RSVP"}</h2>
          {tier === "Sakinah" ? (
            <div className="burgundy-rsvp-preview-box">
              <p className="burgundy-empty">Tuliskan ucapan dan doa restu untuk kedua mempelai. Pratinjau ini hanya tersimpan sementara di halaman ini.</p>
              <form onSubmit={handleDemoSubmit} className="burgundy-rsvp-mockup">
                {demoSubmitted && <div className="burgundy-rsvp-success">✓ Ucapan ditambahkan ke pratinjau di halaman ini.</div>}
                <div className="burgundy-rsvp-mockup__field">
                  <label htmlFor="sakinah-wish-name">Nama Tamu</label>
                  <input id="sakinah-wish-name" className="burgundy-rsvp-mockup__input" type="text" value={demoGuestName} onChange={(e) => setDemoGuestName(e.target.value)} placeholder="Nama Anda" />
                </div>
                <div className="burgundy-rsvp-mockup__field">
                  <label htmlFor="sakinah-wish-message">Ucapan &amp; Doa Restu</label>
                  <textarea id="sakinah-wish-message" className="burgundy-rsvp-mockup__textarea" value={demoMessage} onChange={(e) => setDemoMessage(e.target.value)} placeholder="Tuliskan ucapan atau doa restu untuk kedua mempelai..." rows={3} />
                </div>
                <button type="submit" className="burgundy-rsvp-mockup__btn">Kirim Ucapan (Pratinjau)</button>
              </form>
              {demoWishes.some((wish) => !wish.attendance) && <div className="burgundy-wall">
                <div className="burgundy-wall__title">✦ UCAPAN &amp; DOA RESTU</div>
                <div className="burgundy-wall__feed">
                  {demoWishes.filter((wish) => !wish.attendance).map((wish, idx) => (
                    <div key={idx} className="burgundy-wall__card">
                      <div className="burgundy-wall__header"><span className="burgundy-wall__name">{wish.name}</span><span className="burgundy-wall__time">{wish.time}</span></div>
                      <p className="burgundy-wall__text">"{wish.text}"</p>
                    </div>
                  ))}
                </div>
              </div>}
            </div>
          ) : !canUseFeature(tier, "rsvp_unlimited") ? (
            guestToken ? (
              <RSVPForm data={data} guestName={guestName} guestToken={guestToken} guestQuota={guestQuota} showQr={false} embedded />
            ) : (
            <div className="burgundy-rsvp-preview-box">
              <p className="burgundy-empty">RSVP personal aktif pada paket Mawaddah tanpa tiket QR check-in. Halaman ini hanya pratinjau; tidak mengirim data.</p>
              {demoRsvpStatus === "Hadir" ? (
                <div className="burgundy-rsvp-mockup burgundy-rsvp-locked">
                  <div className="burgundy-rsvp-locked__badge">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Kehadiran Terkonfirmasi (Demo)</span>
                  </div>
                  <div className="burgundy-rsvp-locked__summary">
                    <div>
                      <span>Nama Tamu</span>
                      <strong>{demoGuestName.trim() || "Tamu Undangan"}</strong>
                    </div>
                    <div>
                      <span>Jumlah Hadir</span>
                      <strong className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {demoConfirmedPax} Orang
                      </strong>
                    </div>
                  </div>
                  <p className="burgundy-rsvp-locked__lock-note">
                    Paket Mawaddah mengunci konfirmasi kehadiran tanpa menerbitkan tiket QR check-in.
                  </p>
                  <button
                    type="button"
                    onClick={() => { setDemoRsvpStatus("idle"); setDemoSubmitted(false); }}
                    className="burgundy-rsvp-cancel-btn"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Ulangi Pratinjau</span>
                  </button>
                </div>
              ) : demoRsvpStatus === "Tidak Hadir" ? (
                <div className="burgundy-rsvp-mockup burgundy-rsvp-locked">
                  <div className="burgundy-rsvp-locked__badge is-absent">
                    <XCircle className="h-4 w-4 shrink-0" />
                    <span>Konfirmasi Tidak Hadir (Demo)</span>
                  </div>
                  <p className="burgundy-rsvp-locked__lock-note">
                    Status tidak hadir tersimpan pada pratinjau ini. Tamu dapat menekan Batalkan untuk mengonfirmasi hadir kembali.
                  </p>
                  <button
                    type="button"
                    onClick={() => { setDemoRsvpStatus("idle"); setDemoSubmitted(false); setDemoAttendance("Hadir"); }}
                    className="burgundy-rsvp-cancel-btn"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Batalkan</span>
                  </button>
                </div>
              ) : (
              <form onSubmit={handleDemoSubmit} className="burgundy-rsvp-mockup">
                <div className="burgundy-rsvp-mockup__header">
                  <p className="burgundy-overline">PRATINJAU FORM RSVP TAMU (DEMO)</p>
                </div>
                {demoSubmitted && (
                  <div className="burgundy-rsvp-success">
                    <span>✓ Ucapan tersimpan di Wedding Wall demo lokal!</span>
                  </div>
                )}
                <div className="burgundy-rsvp-mockup__field">
                  <label>Nama Tamu</label>
                  <input
                    className="burgundy-rsvp-mockup__input"
                    type="text"
                    value={demoGuestName}
                    onChange={(e) => setDemoGuestName(e.target.value)}
                    placeholder="Ketik nama Anda di sini..."
                  />
                </div>
                <div className="burgundy-rsvp-mockup__field">
                  <label>Konfirmasi Kehadiran</label>
                  <div className="burgundy-rsvp-mockup__options">
                    <button
                      type="button"
                      onClick={() => setDemoAttendance("Hadir")}
                      className={demoAttendance === "Hadir" ? "is-selected" : ""}
                    >
                      ✓ Hadir
                    </button>
                    <button
                      type="button"
                      onClick={() => setDemoAttendance("Tidak Hadir")}
                      className={demoAttendance === "Tidak Hadir" ? "is-selected" : ""}
                    >
                      Tidak Hadir
                    </button>
                  </div>
                </div>
                {demoAttendance === "Hadir" && (
                  <div className="burgundy-rsvp-mockup__field">
                    <label>Jumlah Tamu</label>
                    <input
                      className="burgundy-rsvp-mockup__input"
                      type="number"
                      min={1}
                      inputMode="numeric"
                      value={demoPax}
                      onChange={(e) => setDemoPax(e.target.value)}
                      placeholder="Jumlah tamu hadir"
                    />
                  </div>
                )}
                <div className="burgundy-rsvp-mockup__field">
                  <label>Ucapan &amp; Doa Restu (Opsional)</label>
                  <textarea
                    className="burgundy-rsvp-mockup__textarea"
                    value={demoMessage}
                    onChange={(e) => setDemoMessage(e.target.value)}
                    placeholder="Tuliskan ucapan atau doa restu untuk kedua mempelai di sini..."
                    rows={3}
                  />
                </div>
                <button type="submit" className="burgundy-rsvp-mockup__btn">
                  Kirim Konfirmasi (Pratinjau)
                </button>
              </form>
              )}

              <div className="burgundy-wall">
                <div className="burgundy-wall__title">
                  <span>✦ WEDDING WALL • UCAPAN TAMU</span>
                  <span className="text-[10px] font-normal opacity-70">({demoWishes.length} Doa Terkirim)</span>
                </div>
                <div className="burgundy-wall__feed">
                  {demoWishes.map((w, idx) => (
                    <div key={idx} className="burgundy-wall__card">
                      <div className="burgundy-wall__header">
                        <span className="burgundy-wall__name">{w.name}</span>
                        <div className="burgundy-wall__meta">
                          <span className={`burgundy-wall__status ${w.attendance === "Tidak Hadir" ? "is-absent" : ""}`}>{w.attendance}</span>
                          <span className="burgundy-wall__time">{w.time}</span>
                        </div>
                      </div>
                      <p className="burgundy-wall__text">"{w.text}"</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            )
          ) : data.rsvp?.enabled === false ? <p className="burgundy-empty">Konfirmasi kehadiran belum dibuka.</p> : guestToken ? <RSVPForm data={data} guestName={guestName} guestToken={guestToken} guestQuota={guestQuota} showQr embedded /> : (
            <div className="burgundy-rsvp-preview-box">
              <p className="burgundy-empty">Form RSVP &amp; Wedding Wall interaktif untuk pengujian demo. Pratinjau ini tidak mengirim data ke server.</p>
              {demoRsvpStatus === "Hadir" ? (
                <div className="burgundy-rsvp-mockup burgundy-rsvp-locked" data-testid="demo-rsvp-qr-card">
                  <div className="burgundy-rsvp-locked__badge">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Kehadiran Terkonfirmasi</span>
                  </div>
                  <div className="burgundy-rsvp-locked__summary">
                    <div>
                      <span>Nama Tamu</span>
                      <strong>{demoGuestName.trim() || "Tamu Undangan"}</strong>
                    </div>
                    <div>
                      <span>Jumlah Hadir</span>
                      <strong className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {demoConfirmedPax} Orang
                      </strong>
                    </div>
                  </div>
                  <div className="burgundy-rsvp-qr">
                    <div className="burgundy-rsvp-qr__head">
                      <QrCode className="h-4 w-4" />
                      <span>TIKET QR CHECK-IN (DEMO)</span>
                      <small>Siap Check-in</small>
                    </div>
                    <div
                      className="burgundy-rsvp-qr__code"
                      dangerouslySetInnerHTML={{ __html: demoQrSvg }}
                    />
                    <p className="burgundy-rsvp-qr__serial">DEMO-WARAHMAH-QR</p>
                    <p className="burgundy-rsvp-qr__hint">
                      QR Code langsung muncul setelah tamu mengonfirmasi Hadir dan menekan submit.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (!demoQrSvg) return;
                        const blob = new Blob([demoQrSvg], { type: "image/svg+xml" });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = "Tiket-QR-Demo.svg";
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                      }}
                      className="burgundy-rsvp-mockup__btn burgundy-rsvp-qr__download"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Unduh Tiket QR</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setDemoRsvpStatus("idle"); setDemoSubmitted(false); }}
                    className="burgundy-rsvp-cancel-btn"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Ulangi Pratinjau</span>
                  </button>
                </div>
              ) : demoRsvpStatus === "Tidak Hadir" ? (
                <div className="burgundy-rsvp-mockup burgundy-rsvp-locked">
                  <div className="burgundy-rsvp-locked__badge is-absent">
                    <XCircle className="h-4 w-4 shrink-0" />
                    <span>Konfirmasi Tidak Hadir (Demo)</span>
                  </div>
                  <p className="burgundy-rsvp-locked__lock-note">
                    QR Check-in tidak diterbitkan karena tamu memilih Tidak Hadir. Tekan Batalkan untuk kembali ke form konfirmasi hadir.
                  </p>
                  <button
                    type="button"
                    onClick={() => { setDemoRsvpStatus("idle"); setDemoSubmitted(false); setDemoAttendance("Hadir"); }}
                    className="burgundy-rsvp-cancel-btn"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Batalkan</span>
                  </button>
                </div>
              ) : (
              <form onSubmit={handleDemoSubmit} className="burgundy-rsvp-mockup">
                <div className="burgundy-rsvp-mockup__header">
                  <p className="burgundy-overline">FORM RSVP &amp; UCAPAN TAMU (MODE DEMO WARAHMAH)</p>
                </div>
                {demoSubmitted && (
                  <div className="burgundy-rsvp-success">
                    <span>✓ Doa restu Anda berhasil dikirim ke Wedding Wall!</span>
                  </div>
                )}
                <div className="burgundy-rsvp-mockup__field">
                  <label>Nama Tamu</label>
                  <input
                    className="burgundy-rsvp-mockup__input"
                    type="text"
                    value={demoGuestName}
                    onChange={(e) => setDemoGuestName(e.target.value)}
                    placeholder="Ketik nama Anda di sini..."
                  />
                </div>
                <div className="burgundy-rsvp-mockup__field">
                  <label>Konfirmasi Kehadiran</label>
                  <div className="burgundy-rsvp-mockup__options">
                    <button
                      type="button"
                      onClick={() => setDemoAttendance("Hadir")}
                      className={demoAttendance === "Hadir" ? "is-selected" : ""}
                    >
                      ✓ Hadir
                    </button>
                    <button
                      type="button"
                      onClick={() => setDemoAttendance("Tidak Hadir")}
                      className={demoAttendance === "Tidak Hadir" ? "is-selected" : ""}
                    >
                      Tidak Hadir
                    </button>
                  </div>
                </div>
                {demoAttendance === "Hadir" && (
                  <div className="burgundy-rsvp-mockup__field">
                    <label>Jumlah Tamu</label>
                    <input
                      className="burgundy-rsvp-mockup__input"
                      type="number"
                      min={1}
                      inputMode="numeric"
                      value={demoPax}
                      onChange={(e) => setDemoPax(e.target.value)}
                      placeholder="Jumlah tamu hadir"
                    />
                  </div>
                )}
                <div className="burgundy-rsvp-mockup__field">
                  <label>Ucapan &amp; Doa Restu (Opsional)</label>
                  <textarea
                    className="burgundy-rsvp-mockup__textarea"
                    value={demoMessage}
                    onChange={(e) => setDemoMessage(e.target.value)}
                    placeholder="Tuliskan doa restu untuk kedua mempelai di sini..."
                    rows={3}
                  />
                </div>
                <button type="submit" className="burgundy-rsvp-mockup__btn">
                  Kirim Konfirmasi &amp; Doa Restu
                </button>
              </form>
              )}

              <div className="burgundy-wall">
                <div className="burgundy-wall__title">
                  <span>✦ WEDDING WALL • UCAPAN TAMU</span>
                  <span className="text-[10px] font-normal opacity-70">({demoWishes.length} Doa Terkirim)</span>
                </div>
                <div className="burgundy-wall__feed">
                  {demoWishes.map((w, idx) => (
                    <div key={idx} className="burgundy-wall__card">
                      <div className="burgundy-wall__header">
                        <span className="burgundy-wall__name">{w.name}</span>
                        <div className="burgundy-wall__meta">
                          <span className={`burgundy-wall__status ${w.attendance === "Tidak Hadir" ? "is-absent" : ""}`}>{w.attendance}</span>
                          <span className="burgundy-wall__time">{w.time}</span>
                        </div>
                      </div>
                      <p className="burgundy-wall__text">"{w.text}"</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>}

      {tab === "rsvp" && sections.has("gift") && gift?.enabled && (gift.banks.length > 0 || !!(extras?.gift.instructions || extras?.gift.qrisImage)) && <section className="burgundy-panel burgundy-extras burgundy-gift">
        <div className="burgundy-panel__inner"><p className="burgundy-overline">TANDA KASIH</p><h2>Kado Digital</h2>
          <p className="burgundy-gift__intro">
            Doa restu Anda merupakan karunia terindah bagi kami. Bagi keluarga dan kerabat yang ingin memberikan tanda kasih secara digital, dapat melalui {safeImageUrl(extras?.gift.qrisImage) ? "rekening atau QRIS berikut:" : "nomor rekening berikut:"}
          </p>
          <div className="burgundy-gift__cards">
            {gift.banks.map((bank, i) => (
              <div className="burgundy-bank-card" key={i}>
                <div className="burgundy-bank-card__header">
                  <span className="burgundy-bank-card__name">{bank.bankName}</span>
                  <button
                    type="button"
                    className="burgundy-copy-btn"
                    onClick={() => {
                      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
                        navigator.clipboard.writeText(bank.accountNumber);
                      }
                      setCopiedIndex(i);
                      setTimeout(() => setCopiedIndex(null), 2000);
                    }}
                  >
                    <span aria-hidden="true">{copiedIndex === i ? "✓" : "⎘"}</span>
                    <span>{copiedIndex === i ? "Tersalin" : "Salin Rekening"}</span>
                  </button>
                </div>
                <div className="burgundy-bank-card__number">{bank.accountNumber}</div>
                <div className="burgundy-bank-card__holder">a.n. {bank.accountHolder}</div>
              </div>
            ))}
          </div>
          {extras && <>{extras.gift.instructions && !extras.gift.instructions.toLowerCase().includes("karunia terindah") && <p className="burgundy-gift__instructions">{extras.gift.instructions}</p>}{safeImageUrl(extras.gift.qrisImage) && <img className="burgundy-gift__qris" src={safeImageUrl(extras.gift.qrisImage)!} alt="Kode QR kado digital" loading="lazy" />}</>}
        </div>
      </section>}

      {tab === "home" && <footer className="burgundy-panel burgundy-footer"><div className="burgundy-panel__inner"><p className="burgundy-ornament" aria-hidden="true">✦ ❀ ✦</p><p>Atas kehadiran dan doa restunya, kami mengucapkan terima kasih.</p><h2>{names}</h2><small>UNDANGAN DIGITAL SAKINAHWEB</small></div></footer>}
      {activePhoto && <div className="burgundy-lightbox" role="presentation" onClick={() => setActivePhoto(null)}><div role="dialog" aria-modal="true" aria-label="Foto galeri"><button type="button" onClick={() => setActivePhoto(null)} aria-label="Tutup foto">×</button><img src={activePhoto} alt="Foto galeri diperbesar" /></div></div>}
    </article>
  );
};
