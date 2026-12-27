import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface PublishCardProps {
  url: string;
  /** Undefined while the published copy cannot be read. */
  published: boolean | undefined;
  hasChanges: boolean;
  disabled: boolean;
  onPublish: () => void;
  onUnpublish: () => void;
}

export function PublishCard({
  url,
  published,
  hasChanges,
  disabled,
  onPublish,
  onUnpublish,
}: PublishCardProps) {
  const button = "rounded-full text-xs";
  const copy = () =>
    navigator.clipboard.writeText(url).then(
      () => toast.success("Tautan disalin."),
      () => toast.error("Tautan tidak dapat disalin. Salin langsung dari teks di kartu ini."),
    );
  return (
    <section
      aria-label="Publikasi undangan"
      className="mb-6 rounded-2xl border border-border bg-card p-4 text-sm"
    >
      <p role="status">
        {published === undefined
          ? "Status publikasi belum dapat diperiksa. Muat ulang halaman untuk mencoba lagi."
          : !published
            ? "Undangan belum dipublikasikan. Tamu belum bisa membukanya."
            : hasChanges
              ? "Undangan sudah tayang, tetapi perubahan terakhir belum terlihat tamu."
              : "Undangan sudah tayang. Siapa pun yang punya tautannya bisa membukanya."}
      </p>
      {published && (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 block break-all font-mono text-xs text-gold underline"
        >
          {url}
        </a>
      )}
      <p className="mt-1 text-xs text-muted-foreground">
        Tamu melihat nama mempelai dan orang tua, jadwal, serta lokasi. Foto, kado, pilihan musik,
        ucapan, dan daftar tamu belum ikut tayang.
      </p>
      {published !== undefined && (
        <div className="mt-3 flex flex-wrap gap-2">
          {(!published || hasChanges) && (
            <Button size="sm" className={button} disabled={disabled} onClick={onPublish}>
              {published ? "Perbarui undangan" : "Publikasikan"}
            </Button>
          )}
          {published && (
            <>
              <Button size="sm" variant="outline" className={button} onClick={copy}>
                Salin tautan
              </Button>
              <Button
                size="sm"
                variant="outline"
                className={button}
                disabled={disabled}
                onClick={() =>
                  window.confirm(
                    "Tarik undangan? Tamu tidak bisa membukanya sampai dipublikasikan lagi.",
                  ) && onUnpublish()
                }
              >
                Tarik undangan
              </Button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
