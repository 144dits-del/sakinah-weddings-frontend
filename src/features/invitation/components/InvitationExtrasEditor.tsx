import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { loadInvitationExtras, saveInvitationExtras, videoEmbedUrl, type InvitationExtras, type StoryEntry } from "../services/invitationExtras";
import { BUILTIN_AUDIO_URL } from "@/features/media/services/musicService";

type Mode = "story" | "slides" | "videos" | "gift" | "invitationVideo";
const MAX_IMAGE_BYTES = 900_000;
const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const field = "w-full rounded-md border border-input bg-background px-3 py-2 text-sm";
const button = "rounded-full bg-gold px-5 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50";

async function readImage(file: File): Promise<string> {
  if (!imageTypes.includes(file.type)) throw new Error("Hanya gambar JPEG, PNG, atau WebP yang diterima.");
  if (!file.size || file.size > MAX_IMAGE_BYTES) throw new Error("Gambar harus berukuran maksimal 900 KB dan tidak kosong.");
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Gambar gagal dibaca."));
    reader.readAsDataURL(file);
  });
  if (!/^data:image\/(jpeg|png|webp);base64,/i.test(data)) throw new Error("Format gambar tidak valid.");
  return data;
}

export function InvitationExtrasEditor({ mode, email, couple, date }: { mode: Mode; email: string; couple: string; date: string }) {
  const [extras, setExtras] = useState<InvitationExtras>(() => loadInvitationExtras(email));
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [story, setStory] = useState<StoryEntry>({ date: "", title: "", description: "" });
  const [editing, setEditing] = useState<number | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [bank, setBank] = useState({ bankName: "", accountNumber: "", accountHolder: "" });
  const [instructions, setInstructions] = useState(() => loadInvitationExtras(email).gift.instructions);
  const [rendering, setRendering] = useState(false);
  const [download, setDownload] = useState("");
  const [format, setFormat] = useState<"vertical" | "square">("vertical");
  const [duration, setDuration] = useState<15 | 30>(15);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const downloadRef = useRef("");
  useEffect(() => {
    setExtras(loadInvitationExtras(email));
    setInstructions(loadInvitationExtras(email).gift.instructions);
    setMessage(""); setError("");
  }, [email]);
  useEffect(() => {
    downloadRef.current = download;
  }, [download]);
  useEffect(() => () => {
    stopRef.current?.();
    if (downloadRef.current) URL.revokeObjectURL(downloadRef.current);
  }, []);

  function persist(next: InvitationExtras): boolean {
    setError(""); setMessage("");
    try {
      saveInvitationExtras(email, next);
      setExtras(next);
      setMessage("Draf tersimpan di browser ini (belum dipublikasikan).");
      return true;
    } catch {
      setError("Gagal menyimpan. Penyimpanan browser mungkin penuh atau diblokir. Data sebelumnya tetap utuh; hapus gambar lain atau kosongkan ruang lalu coba lagi.");
      return false;
    }
  }
  async function imageUpload(event: ChangeEvent<HTMLInputElement>, target: "slide" | "qris") {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const image = await readImage(file);
      if (target === "slide") {
        if (extras.slides.length >= 6) throw new Error("Maksimal 6 slide.");
        persist({ ...extras, slides: [...extras.slides, image] });
      } else persist({ ...extras, gift: { ...extras.gift, qrisImage: image } });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Gambar gagal dibaca."); }
  }

  async function makeVideo() {
    setError(""); setMessage("");
    if (!couple.trim() || !date.trim()) { setError("Isi nama mempelai dan tanggal acara sebelum membuat video."); return; }
    if (typeof MediaRecorder === "undefined" || !HTMLCanvasElement.prototype.captureStream) {
      setError("Browser ini tidak mendukung perekaman canvas WebM. Gunakan Chrome/Edge versi terbaru."); return;
    }
    const mime = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(type => MediaRecorder.isTypeSupported(type));
    if (!mime) { setError("Browser ini tidak mendukung encoder WebM."); return; }
    const canvas = document.createElement("canvas");
    canvas.width = format === "vertical" ? 540 : 600;
    canvas.height = format === "vertical" ? 960 : 600;
    const ctx = canvas.getContext("2d");
    if (!ctx) { setError("Canvas tidak tersedia pada browser ini."); return; }
    let stream: MediaStream | null = null;
    let recorder: MediaRecorder;
    let audioContext: AudioContext | null = null;
    let audio: HTMLAudioElement | null = null;
    try {
      stream = canvas.captureStream(24);
      audio = new Audio(BUILTIN_AUDIO_URL);
      audio.loop = true;
      audioContext = new AudioContext();
      await audioContext.resume();
      const output = audioContext.createMediaStreamDestination();
      const source = audioContext.createMediaElementSource(audio);
      source.connect(output);
      await audio.play();
      output.stream.getAudioTracks().forEach(track => stream?.addTrack(track));
      // MediaRecorder receives the audio element's output track, not a title or external video URL.
      recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 1_500_000 });
    } catch (cause) {
      stream?.getTracks().forEach(track => track.stop());
      audio?.pause();
      await audioContext?.close();
      setError(cause instanceof Error ? cause.message : "Berkas musik tidak dapat diputar atau perekaman gagal dimulai."); return;
    }
    if (downloadRef.current) { URL.revokeObjectURL(downloadRef.current); downloadRef.current = ""; setDownload(""); }
    setRendering(true);
    const activeStream = stream;
    const chunks: Blob[] = [];
    let frame = 0;
    let timer: ReturnType<typeof setInterval> | undefined;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let finished = false;
    const stop = () => {
      if (timer) clearInterval(timer);
      if (timeout) clearTimeout(timeout);
      if (recorder.state !== "inactive") recorder.stop();
      activeStream?.getTracks().forEach(track => track.stop());
      audio?.pause();
      void audioContext?.close();
    };
    stopRef.current = stop;
    const draw = () => {
      const w = canvas.width, h = canvas.height;
      const gradient = ctx.createLinearGradient(0, 0, w, h);
      gradient.addColorStop(0, "#231415"); gradient.addColorStop(0.5, "#6b2433"); gradient.addColorStop(1, "#271719");
      ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h);
      const t = frame++ / (24 * duration);
      ctx.strokeStyle = "#d9ad70"; ctx.lineWidth = 2;
      const inset = 25 + Math.sin(t * Math.PI * 2) * 4;
      ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
      ctx.textAlign = "center";
      ctx.fillStyle = "#eecb93"; ctx.font = "22px Georgia, serif";
      ctx.fillText("WALIMATUL 'URS", w / 2, h * .31);
      ctx.fillStyle = "#fff7ed"; ctx.font = `bold ${format === "vertical" ? 42 : 36}px Georgia, serif`;
      const names = couple.length > 28 ? couple.slice(0, 28) + "…" : couple;
      ctx.fillText(names, w / 2, h * .47, w - 80);
      ctx.fillStyle = "#eecb93"; ctx.font = "24px Georgia, serif";
      ctx.fillText("SAVE THE DATE", w / 2, h * .61);
      ctx.fillStyle = "#fff7ed"; ctx.font = "24px Georgia, serif";
      ctx.fillText(date.slice(0, 46), w / 2, h * .68, w - 60);
      ctx.fillStyle = "#eecb93"; ctx.font = "17px Georgia, serif";
      ctx.fillText("Dengan penuh cinta, kami mengundang Anda", w / 2, h * .8, w - 65);
    };
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    recorder.onerror = () => { setError("Encoder video mengalami kesalahan. Tidak ada berkas yang dibuat."); stop(); };
    recorder.onstop = () => {
      stopRef.current = null; setRendering(false);
      if (finished && chunks.length) {
        const blob = new Blob(chunks, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        downloadRef.current = url; setDownload(url);
        setMessage(`Video WebM ${duration} detik selesai dibuat (${(blob.size / 1024 / 1024).toFixed(1)} MB). Unduh sebelum menutup tab.`);
      } else if (finished) setError("Perekaman tidak menghasilkan berkas. Coba browser lain.");
    };
    try {
      draw(); recorder.start(1000); recorderRef.current = recorder;
      timer = setInterval(draw, 1000 / 24);
      timeout = setTimeout(() => { finished = true; stop(); }, duration * 1000);
    } catch { stop(); setRendering(false); setError("Perekaman gagal dimulai."); }
  }

  return <div className="rounded-2xl border border-border bg-card p-6 max-w-3xl space-y-5">
    <h2 className="font-display text-lg font-bold">{{ story: "Cerita Cinta", slides: "Slide Gambar Cover", videos: "Galeri Video", gift: "Kado Digital", invitationVideo: "Video Undangan WebM" }[mode]}</h2>
    {mode !== "invitationVideo" && <p className="text-xs text-muted-foreground">Hanya tersimpan di browser akun ini. Belum tersinkron ke server atau undangan publik.</p>}
    {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    {message && <p role="status" className="text-xs text-emerald-700">{message}</p>}
    {mode === "story" && <div className="space-y-3">
      {extras.story.map((item, i) => <div key={i} className="rounded-lg border p-3 text-sm"><strong>{item.title}</strong> <span className="text-muted-foreground">· {item.date}</span><p className="whitespace-pre-wrap">{item.description}</p><div className="mt-2 flex gap-3"><button type="button" onClick={() => { setStory(item); setEditing(i); }} className="text-gold underline">Edit</button><button type="button" onClick={() => { if (persist({ ...extras, story: extras.story.filter((_, n) => n !== i) })) { setEditing(null); setStory({ date: "", title: "", description: "" }); } }} className="text-red-600 underline">Hapus</button></div></div>)}
      <label className="block text-xs">Tanggal <input type="date" className={field} value={story.date} onChange={e => setStory({ ...story, date: e.target.value })} /></label>
      <label className="block text-xs">Judul <input maxLength={100} className={field} value={story.title} onChange={e => setStory({ ...story, title: e.target.value })} /></label>
      <label className="block text-xs">Cerita <textarea maxLength={2000} className={field} value={story.description} onChange={e => setStory({ ...story, description: e.target.value })} /></label>
      <button type="button" className={button} onClick={() => { if (!story.date || !story.title.trim() || !story.description.trim()) { setError("Tanggal, judul, dan cerita wajib diisi."); return; } const items = [...extras.story]; if (editing === null) items.push({ ...story, title: story.title.trim(), description: story.description.trim() }); else items[editing] = { ...story, title: story.title.trim(), description: story.description.trim() }; if (persist({ ...extras, story: items })) { setEditing(null); setStory({ date: "", title: "", description: "" }); } }}>{editing === null ? "Tambah Cerita" : "Simpan Perubahan"}</button>
      {editing !== null && <button type="button" className="ml-3 text-xs underline" onClick={() => { setEditing(null); setStory({ date: "", title: "", description: "" }); }}>Batal</button>}
    </div>}
    {mode === "slides" && <div className="space-y-3"><p className="text-xs">Maksimal 6 gambar JPEG/PNG/WebP, masing-masing 900 KB. Foto disimpan sebagai data URL lokal.</p><input aria-label="Unggah slide cover" type="file" accept="image/jpeg,image/png,image/webp" onChange={e => void imageUpload(e, "slide")} />{extras.slides.map((src, i) => <div key={i} className="flex items-center gap-3"><img src={src} alt={`Slide ${i + 1}`} className="h-20 w-20 rounded object-cover" /><span className="text-xs">Slide {i + 1}</span><button type="button" className="text-xs text-red-600 underline" onClick={() => persist({ ...extras, slides: extras.slides.filter((_, n) => n !== i) })}>Hapus</button></div>)}</div>}
    {mode === "videos" && <div className="space-y-3"><label className="block text-xs">Tautan HTTPS YouTube atau Vimeo<input className={field} value={videoUrl} placeholder="https://www.youtube.com/watch?v=..." onChange={e => setVideoUrl(e.target.value)} /></label><button type="button" className={button} onClick={() => { const embed = videoEmbedUrl(videoUrl); if (!embed) { setError("Masukkan URL HTTPS YouTube atau Vimeo yang valid."); return; } if (extras.videos.length >= 6) { setError("Maksimal 6 video."); return; } if (extras.videos.some(v => videoEmbedUrl(v) === embed)) { setError("Video ini sudah ada."); return; } if (persist({ ...extras, videos: [...extras.videos, videoUrl.trim()] })) setVideoUrl(""); }}>Tambah Video</button>{extras.videos.map((url, i) => <div key={i} className="rounded-lg border p-3"><iframe title={`Video galeri ${i + 1}`} src={videoEmbedUrl(url) || undefined} loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="aspect-video w-full max-w-md" /><button type="button" className="text-xs text-red-600 underline" onClick={() => persist({ ...extras, videos: extras.videos.filter((_, n) => n !== i) })}>Hapus video</button></div>)}</div>}
    {mode === "gift" && <div className="space-y-4"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={extras.gift.enabled} onChange={e => persist({ ...extras, gift: { ...extras.gift, enabled: e.target.checked } })} /> Aktifkan kado digital</label><p className="text-xs">Rekening dan QRIS hanya draf lokal; jangan bagikan sebelum memeriksa detailnya.</p>{extras.gift.banks.map((b, i) => <div key={i} className="flex gap-3 text-sm"><span>{b.bankName} · {b.accountNumber} · a.n. {b.accountHolder}</span><button type="button" className="text-red-600 underline" onClick={() => persist({ ...extras, gift: { ...extras.gift, banks: extras.gift.banks.filter((_, n) => n !== i) } })}>Hapus</button></div>)}<div className="grid gap-2 sm:grid-cols-3"><label className="text-xs">Bank / e-wallet<input className={field} maxLength={60} value={bank.bankName} onChange={e => setBank({ ...bank, bankName: e.target.value })} /></label><label className="text-xs">Nomor rekening<input className={field} inputMode="numeric" maxLength={30} value={bank.accountNumber} onChange={e => setBank({ ...bank, accountNumber: e.target.value })} /></label><label className="text-xs">Nama pemilik<input className={field} maxLength={100} value={bank.accountHolder} onChange={e => setBank({ ...bank, accountHolder: e.target.value })} /></label></div><button type="button" className={button} onClick={() => { if (!bank.bankName.trim() || !/^[0-9]{5,30}$/.test(bank.accountNumber) || !bank.accountHolder.trim()) { setError("Isi bank, nomor rekening 5–30 digit, dan nama pemilik."); return; } if (extras.gift.banks.length >= 3) { setError("Maksimal 3 rekening."); return; } if (persist({ ...extras, gift: { ...extras.gift, banks: [...extras.gift.banks, { bankName: bank.bankName.trim(), accountNumber: bank.accountNumber, accountHolder: bank.accountHolder.trim() }] } })) setBank({ bankName: "", accountNumber: "", accountHolder: "" }); }}>Tambah Rekening</button><label className="block text-xs">Petunjuk pengiriman<textarea className={field} maxLength={1000} value={instructions} onChange={e => setInstructions(e.target.value)} /></label><button type="button" className={button} onClick={() => persist({ ...extras, gift: { ...extras.gift, instructions: instructions.trim() } })}>Simpan Petunjuk</button><div className="space-y-2"><label className="block text-xs">Unggah gambar QRIS (JPEG/PNG/WebP, maksimal 900 KB)<input className="block mt-2" type="file" accept="image/jpeg,image/png,image/webp" onChange={e => void imageUpload(e, "qris")} /></label>{extras.gift.qrisImage && <div><img src={extras.gift.qrisImage} alt="QRIS tersimpan" className="h-40 max-w-full object-contain" /><button type="button" className="text-xs text-red-600 underline" onClick={() => { const { qrisImage: _removed, ...gift } = extras.gift; persist({ ...extras, gift }); }}>Hapus QRIS</button></div>}</div></div>}
    {mode === "invitationVideo" && <div className="space-y-4 text-sm"><p>Video animasi sederhana berdurasi 15 atau 30 detik dibuat di browser menggunakan Canvas dan MediaRecorder dengan melodi original Sakinah. Tanpa templat sinematik atau unggahan server. Berkas sementara hilang ketika tab ditutup.</p><p>Nama: <strong>{couple || "Belum diisi"}</strong> · Tanggal: <strong>{date || "Belum diisi"}</strong></p><label className="block text-xs">Format video<select className={field} value={format} disabled={rendering} onChange={e => setFormat(e.target.value as "vertical" | "square")}><option value="vertical">Vertikal 9:16</option><option value="square">Persegi 1:1</option></select></label><label className="block text-xs">Durasi video<select className={field} value={duration} disabled={rendering} onChange={e => setDuration(Number(e.target.value) === 30 ? 30 : 15)}><option value={15}>15 detik</option><option value={30}>30 detik</option></select></label><button type="button" className={button} disabled={rendering} onClick={() => void makeVideo()}>{rendering ? `Merekam ${duration} detik…` : `Buat Video WebM ${duration} Detik`}</button>{download && <a className="ml-3 text-gold underline" href={download} download="undangan-pernikahan.webm">Unduh video WebM</a>}<p className="text-xs text-muted-foreground">Kompatibilitas dan ukuran file tergantung browser. Tidak ada ekspor MP4 atau jaminan pemutaran WhatsApp.</p></div>}
  </div>;
}
