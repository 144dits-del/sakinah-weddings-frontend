import { parseWedding, type WeddingData } from "@/lib/dummy-data";

/** Published copy for guests; runs during server rendering too. Null when not published. */
export async function getPublishedInvitation(slug: string): Promise<WeddingData | null> {
  const base = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!base || !key) throw new Error("Server undangan belum dikonfigurasi.");
  const res = await fetch(`${base.replace(/\/$/, "")}/rest/v1/rpc/sakinah_published_invitation`, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ p_slug: slug }),
  });
  // 404: the publication migration is not installed yet, so nothing can be published.
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parseWedding(await res.text());
}
