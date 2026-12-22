import { useEffect, useRef, useState } from "react";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getGuests } from "../services/guestService";
import { exportGuestLinksCsv, guestLink, importGuestRows, parseGuestExcel } from "../services/guestImport";
import type { WeddingGuest } from "../types/guest";

export function GuestLinkImport({ weddingSubdomain }: { weddingSubdomain: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [guests, setGuests] = useState<WeddingGuest[]>([]);
  const [busy, setBusy] = useState(false);
  // Seed guests are examples, not contacts supplied by the owner.
  const realGuests = guests.filter((guest) => !guest.id.startsWith("gst_demo_"));
  useEffect(() => {
    const refresh = () => setGuests(getGuests(weddingSubdomain));
    refresh();
    window.addEventListener("sakinah_guests_updated", refresh);
    return () => window.removeEventListener("sakinah_guests_updated", refresh);
  }, [weddingSubdomain]);

  const handleImport = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      const rows = await parseGuestExcel(file);
      const result = importGuestRows(weddingSubdomain, rows);
      setGuests(getGuests(weddingSubdomain));
      toast.success(`${result.added} tamu ditambahkan, ${result.skipped} duplikat dilewati.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal membaca Excel.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleExport = () => {
    if (!realGuests.length) return;
    const content = exportGuestLinksCsv(realGuests, window.location.origin);
    const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `tautan-tamu-${weddingSubdomain || "undangan"}.csv`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section className="max-w-2xl space-y-4 rounded-2xl border border-border bg-card p-6">
      <div>
        <h2 className="flex items-center gap-2 font-display text-lg font-bold"><FileSpreadsheet className="h-5 w-5 text-gold" /> Impor Excel & tautan personal</h2>
        <p className="mt-1 text-xs text-muted-foreground">Gratis. Impor .xlsx dengan header <strong>Nama</strong> (wajib), WhatsApp, Alamat, Kuota (opsional). Tiap nama mendapat tautan unik; impor ulang tidak mengganti tautan lama.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <input ref={inputRef} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr-only" aria-label="Pilih Excel daftar tamu" onChange={(event) => void handleImport(event.target.files?.[0])} />
        <Button type="button" onClick={() => inputRef.current?.click()} disabled={busy || !weddingSubdomain.trim()}><Upload className="mr-2 h-4 w-4" />{busy ? "Mengimpor…" : "Upload Excel Tamu"}</Button>
        <Button type="button" variant="outline" onClick={handleExport} disabled={!realGuests.length}><Download className="mr-2 h-4 w-4" />Unduh Semua Link (CSV)</Button>
      </div>
      <p className="text-xs text-amber-700">Tautan dibuat untuk pratinjau lokal. Belum bisa dibagikan ke tamu lintas perangkat sebelum data tamu dan undangan dipublikasikan di server. File Excel diproses di browser ini saja.</p>
      <div className="max-h-64 overflow-y-auto rounded-xl border border-border" aria-label="Daftar tautan personal">
        {realGuests.length === 0 ? <p className="p-4 text-xs text-muted-foreground">Belum ada tamu yang Anda tambahkan; data contoh tidak ikut diekspor.</p> : realGuests.map((guest) => (
          <div key={guest.id} className="flex flex-col gap-1 border-b border-border p-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
            <span className="truncate text-xs font-semibold">{guest.name}</span>
            <span className="min-w-0 truncate font-mono text-[10px] text-muted-foreground" title={guestLink(window.location.origin, guest)}>{guestLink(window.location.origin, guest)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
