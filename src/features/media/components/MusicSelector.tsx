import React, { useEffect, useState } from "react";
import { Music } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { canUseFeature, getEffectivePackage, type PackageTier } from "@/features/packages/packagePermissions";
import {
  BUILTIN_MUSIC, DEFAULT_MUSIC, BUILTIN_AUDIO_URL, getMusicSelection, parseYouTubeVideoUrl,
  saveMusicSelection, type MusicSelection,
} from "../services/musicService";

interface MusicSelectorProps {
  weddingSubdomain: string;
  onOpenUpgrade?: () => void;
  /** Optional demo tier supplied by dashboard; effective package is used otherwise. */
  tier?: PackageTier;
}

/** Saves a browser-local selection; neither a track name nor a YouTube link is an audio file. */
export const MusicSelector: React.FC<MusicSelectorProps> = ({ weddingSubdomain, onOpenUpgrade, tier }) => {
  const [activeTier, setActiveTier] = useState<PackageTier>(tier || getEffectivePackage());
  const [selection, setSelection] = useState<MusicSelection>(() => getMusicSelection(weddingSubdomain));
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const embedUrl = selection.kind === "youtube" ? parseYouTubeVideoUrl(selection.url) : null;

  useEffect(() => {
    const update = () => setActiveTier(tier || getEffectivePackage());
    update();
    window.addEventListener("sakinah_package_changed", update);
    return () => window.removeEventListener("sakinah_package_changed", update);
  }, [tier]);
  useEffect(() => {
    const draft = getMusicSelection(weddingSubdomain);
    setSelection(draft);
    setYoutubeUrl(draft.kind === "youtube" ? draft.url : "");
  }, [weddingSubdomain]);

  const choose = (value: MusicSelection) => {
    if (!saveMusicSelection(weddingSubdomain, value)) {
      toast.error("Pilihan tidak tersimpan. Periksa penyimpanan browser Anda.");
      return;
    }
    setSelection(value);
    toast.success("Pilihan musik tersimpan sebagai draf di browser ini.");
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-6 max-w-2xl space-y-4">
      <div>
        <h2 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
          <Music className="h-5 w-5 text-gold" /> Pilihan Musik Undangan
        </h2>
        <p className="text-xs text-muted-foreground mt-1">
          Pilihan hanya tersimpan di browser ini. Melodi Sakinah adalah audio original yang dapat diputar
          setelah tamu membuka undangan; judul lagu lama belum mempunyai berkas audio. Browser dapat
          membatasi pemutaran otomatis—tamu bisa memakai tombol suara.
        </p>
      </div>
      <div className="space-y-2">
        {BUILTIN_MUSIC.map(title => {
          const unavailable = title !== DEFAULT_MUSIC && title !== "Tanpa Audio";
          const selected = selection.kind === "builtin" && selection.title === title;
          return <div key={title} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border bg-muted/10 text-xs">
            <span>{title}{title === DEFAULT_MUSIC ? " — siap diputar" : unavailable ? " — audio belum tersedia" : ""}</span>
            <Button type="button" size="sm" variant="outline" disabled={unavailable} onClick={() => choose({ kind: "builtin", title })}>
              {selected ? (unavailable ? "Draf lama" : "✓ Dipilih") : unavailable ? "Belum tersedia" : "Pilih"}
            </Button>
          </div>;
        })}
      </div>
      <div className="border-t border-border pt-4 space-y-2">
        <label htmlFor="sakinah-audio-preview" className="text-xs font-medium">Dengarkan melodi original</label>
        <audio id="sakinah-audio-preview" controls preload="none" src={BUILTIN_AUDIO_URL} className="w-full" />
        <p className="text-xs text-muted-foreground">Pemutar ini hanya untuk pratinjau. Undangan mengikuti pilihan yang tersimpan setelah dibuka.</p>
      </div>
      <div className="border-t border-border pt-4 space-y-2">
        <h3 className="text-sm font-semibold">Lagu YouTube eksternal · Pro (Mawaddah) & Warahmah</h3>
        <p className="text-xs text-muted-foreground">
          YouTube tidak menyediakan URL berkas audio langsung untuk tag audio undangan.
          Tautan hanya bisa ditonton lewat pemutar embed YouTube dengan kontrol pengguna;
          tidak menjadi musik latar otomatis. Video dapat dibatasi oleh pemiliknya.
        </p>
        {!canUseFeature(activeTier, "external_music") ? (
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span>Input tautan YouTube tersedia pada paket Mawaddah atau Warahmah. Melodi original bawaan gratis untuk semua paket.</span>
            {onOpenUpgrade && <Button type="button" variant="outline" size="sm" onClick={onOpenUpgrade}>Lihat Upgrade</Button>}
          </div>
        ) : (
          <>
            <label htmlFor="music-youtube-url" className="text-xs font-medium">URL video YouTube (youtube.com/watch atau youtu.be)</label>
            <div className="flex gap-2">
              <Input id="music-youtube-url" type="url" value={youtubeUrl} onChange={e => setYoutubeUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." />
              <Button type="button" disabled={!parseYouTubeVideoUrl(youtubeUrl)} onClick={() => choose({ kind: "youtube", url: youtubeUrl.trim() })}>Simpan</Button>
            </div>
            {youtubeUrl && !parseYouTubeVideoUrl(youtubeUrl) && <p role="alert" className="text-xs text-destructive">Gunakan tautan video YouTube yang valid.</p>}
            {embedUrl && (
              <div className="space-y-2">
                <p className="text-xs">Draf video terpilih (putar secara manual):</p>
                <iframe title="Pratinjau video YouTube" src={embedUrl} allow="encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" className="w-full aspect-video rounded-lg border border-border" />
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};
