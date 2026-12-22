"use client";
import type { WeddingData } from "@/lib/dummy-data";

// Disabled until server-backed public reading, expiry gates and dashboard hydration exist.
// A saved row alone is not a shareable or published invitation.
export function MigrateToServerButton({ slug, weddingData }: { slug: string; weddingData?: WeddingData }) {
  return <div className="rounded-lg border border-border bg-card p-4 text-sm" role="status">
    <p>Undangan {slug} masih berupa draf lokal{weddingData ? '' : ' (data belum lengkap)'}.</p>
    <button type="button" disabled className="mt-2 rounded-full bg-muted px-5 py-2 text-xs opacity-60">Pindahkan ke Server — belum tersedia</button>
    <p className="mt-2 text-xs text-muted-foreground">Jangan bagikan tautan dahulu. Draf tetap tersimpan di browser ini; publikasi dan akses lintas perangkat belum tersedia.</p>
  </div>;
}