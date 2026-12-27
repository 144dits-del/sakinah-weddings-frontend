import { Button } from "@/components/ui/button";
import type { ServerSync } from "@/features/invitation/services/draftSync";

const messages: Record<ServerSync["status"], string> = {
  loading: "Memeriksa undangan di server…",
  unavailable: "Server undangan tidak dapat dihubungi. Perubahan tetap tersimpan di browser ini.",
  "local-only": "Undangan ini baru tersimpan di browser ini.",
  unsaved: "Ada perubahan di browser ini yang belum tersimpan di server.",
  synced: "Data mempelai, acara, dan alamat sudah tersimpan di server.",
  conflict:
    "Isi undangan di server berbeda dengan yang ada di browser ini. Pilih versi yang dipakai.",
};

interface ServerSyncCardProps {
  sync: ServerSync;
  slug: string;
  busy: boolean;
  onRetry: () => void;
  onSave: (overwrite: boolean) => void;
  onUseServer: () => void;
}

export function ServerSyncCard({
  sync,
  slug,
  busy,
  onRetry,
  onSave,
  onUseServer,
}: ServerSyncCardProps) {
  const { status } = sync;
  const button = "rounded-full text-xs";
  return (
    <section
      aria-label="Penyimpanan server"
      className="mb-6 rounded-2xl border border-border bg-card p-4 text-sm"
    >
      <p role="status">{messages[status]}</p>
      <p className="mt-1 text-xs text-muted-foreground">
        Undangan belum dipublikasikan. Foto, daftar tamu, kado, musik, dan pengaturan lain hanya ada
        di browser ini.
      </p>
      {status === "local-only" && (
        <p className="mt-1 text-xs text-muted-foreground">
          {slug
            ? `Alamat "${slug}" belum bisa diganti setelah disimpan ke server.`
            : "Simpan nama alamat di Pengaturan Umum sebelum menyimpan ke server."}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2 empty:hidden">
        {status === "unavailable" && (
          <Button size="sm" variant="outline" className={button} disabled={busy} onClick={onRetry}>
            Coba lagi
          </Button>
        )}
        {(status === "local-only" || status === "unsaved") && (
          <Button
            size="sm"
            className={button}
            disabled={busy || (status === "local-only" && !slug)}
            onClick={() => onSave(false)}
          >
            {busy ? "Menyimpan…" : "Simpan ke server"}
          </Button>
        )}
        {status === "conflict" && (
          <>
            <Button
              size="sm"
              variant="outline"
              className={button}
              disabled={busy}
              onClick={() =>
                window.confirm(
                  "Ganti isi di browser ini dengan versi server? Perubahan di browser ini akan hilang.",
                ) && onUseServer()
              }
            >
              Pakai versi server
            </Button>
            <Button
              size="sm"
              variant="outline"
              className={button}
              disabled={busy}
              onClick={() =>
                window.confirm(
                  "Timpa versi server dengan isi browser ini? Versi server akan hilang.",
                ) && onSave(true)
              }
            >
              Pakai versi browser ini
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
