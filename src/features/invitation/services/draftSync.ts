import {
  emptyWedding,
  getStoredWeddingData,
  parseWedding,
  setStoredWeddingData,
  type WeddingData,
} from "../../../lib/dummy-data.ts";

export type ServerSync =
  | { status: "loading" | "unavailable" | "local-only"; slug: null }
  | { status: "synced" | "unsaved" | "conflict"; slug: string };

type ServerRow = { slug: string; wedding_data: WeddingData };

export interface DraftApi {
  list(): Promise<ServerRow[]>;
  get(slug: string): Promise<ServerRow>;
  create(input: { slug: string; wedding_data: WeddingData }): Promise<ServerRow>;
  update(slug: string, input: { wedding_data: WeddingData }): Promise<ServerRow>;
}

// PostgreSQL jsonb normalizes object key ordering; compare semantic values, not serialized order.
export const canonical = (value: unknown): string =>
  JSON.stringify(value, (_, item: unknown) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)))
      : item,
  );

// Photos are data URLs that exceed the 64 KB server limit, so they stay in this browser.
export const toServerDraft = (data: WeddingData): WeddingData => ({
  ...data,
  groom: { ...data.groom, photoUrl: undefined },
  bride: { ...data.bride, photoUrl: undefined },
});

const sameDraft = (a: WeddingData, b: WeddingData): boolean =>
  canonical(toServerDraft(a)) === canonical(toServerDraft(b));
// Same rule as getStoredWeddingData: a draft without any name does not count as one.
const isEmpty = (data: WeddingData): boolean => !data.groom.fullName && !data.bride.fullName;

// The last draft known to match the server tells which side changed since then.
const baseKey = (email: string) =>
  `sakinah_server_draft_${encodeURIComponent(email.trim().toLowerCase())}`;
const readBase = (email: string) => parseWedding(localStorage.getItem(baseKey(email)));
const writeBase = (email: string, data: WeddingData) =>
  localStorage.setItem(baseKey(email), JSON.stringify(toServerDraft(data)));

// Checkout can create a row with an empty wedding_data object.
const readRow = (row: ServerRow): WeddingData => ({
  ...(parseWedding(JSON.stringify(row.wedding_data)) ?? emptyWedding),
  subdomain: row.slug,
});

export function compareDrafts(
  local: WeddingData,
  server: WeddingData,
  base: WeddingData | null,
): "synced" | "use-server" | "unsaved" | "conflict" {
  if (sameDraft(local, server)) return "synced";
  if (isEmpty(server)) return "unsaved";
  if (isEmpty(local) || (base && sameDraft(local, base))) return "use-server";
  return base && sameDraft(server, base) ? "unsaved" : "conflict";
}

function storeServerDraft(email: string, server: WeddingData) {
  const local = getStoredWeddingData();
  setStoredWeddingData({
    ...server,
    groom: { ...server.groom, photoUrl: local.groom.photoUrl },
    bride: { ...server.bride, photoUrl: local.bride.photoUrl },
  });
  writeBase(email, server);
}

/** Load the server draft into this browser unless that would discard local edits. */
export async function openServerDraft(api: DraftApi, email: string): Promise<ServerSync> {
  const rows = await api.list();
  const local = getStoredWeddingData();
  const row = rows.find((item) => item.slug === local.subdomain) ?? rows[0];
  if (!row) return { status: "local-only", slug: null };
  const server = readRow(row);
  const decision = compareDrafts(local, server, readBase(email));
  if (decision === "use-server") storeServerDraft(email, server);
  else if (decision === "synced") writeBase(email, server);
  return { status: decision === "use-server" ? "synced" : decision, slug: row.slug };
}

/** Save the stored local draft; `overwrite` is only for an explicit choice by the user. */
export async function saveServerDraft(
  api: DraftApi,
  email: string,
  slug: string | null,
  overwrite = false,
): Promise<ServerSync> {
  const stored = getStoredWeddingData();
  if (isEmpty(stored)) throw new Error("Isi nama mempelai sebelum menyimpan ke server.");
  if (!slug) {
    if (!stored.subdomain) throw new Error("Simpan nama alamat undangan terlebih dahulu.");
    await api.create({ slug: stored.subdomain, wedding_data: toServerDraft(stored) });
    writeBase(email, stored);
    return { status: "synced", slug: stored.subdomain };
  }
  // The server row keeps its address; renaming it is not supported.
  const local = { ...stored, subdomain: slug };
  if (!overwrite) {
    const decision = compareDrafts(local, readRow(await api.get(slug)), readBase(email));
    if (decision === "conflict" || decision === "use-server") return { status: "conflict", slug };
  }
  await api.update(slug, { wedding_data: toServerDraft(local) });
  if (stored.subdomain !== slug) setStoredWeddingData(local);
  writeBase(email, local);
  return { status: "synced", slug };
}

/** Replace the local draft with the server version after the user chose it. */
export async function restoreServerDraft(
  api: DraftApi,
  email: string,
  slug: string,
): Promise<ServerSync> {
  storeServerDraft(email, readRow(await api.get(slug)));
  return { status: "synced", slug };
}
