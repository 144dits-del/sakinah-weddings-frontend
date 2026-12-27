// Authenticated owner API. Guests read through publicInvitation.ts instead.
import type { WeddingData } from "@/lib/dummy-data";
import { supabase } from "@/integrations/supabase/client";
import { canonical } from "@/features/invitation/services/draftSync";
import type { PublicWedding } from "../../../../supabase/functions/_shared/publication";

export interface InvitationSummary {
  id: string;
  owner_id: string;
  slug: string;
  wedding_data: WeddingData;
  published_at: string | null;
  published_data?: PublicWedding | null; // absent in list and save responses
  created_at: string;
}

export interface CreateInvitationInput { slug: string; wedding_data: WeddingData }
export interface UpdateInvitationInput { wedding_data: WeddingData }

const validSlug = (slug: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length >= 3 && slug.length <= 63;
async function authFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error || !session?.access_token) throw new Error('Masuk dengan akun Supabase untuk menyimpan undangan.');
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user || user.is_anonymous || user.id !== session.user.id) throw new Error('Sesi tidak valid.');
  const base = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!base || !key) throw new Error('Server undangan belum dikonfigurasi.');
  return fetch(`${base.replace(/\/$/, '')}/functions/v1/sakinah-invitations${path}`, {
    ...init,
    headers: { ...Object.fromEntries(new Headers(init.headers)), Authorization: `Bearer ${session.access_token}`, apikey: key, 'Content-Type': 'application/json' },
  });
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Request failed" }));
    if (String(err.error).startsWith("Slug already exists")) throw new Error("Alamat undangan sudah dipakai. Pilih nama lain di Pengaturan Umum.");
    throw new Error(err.error ?? `HTTP ${res.status}`);
  }
  return res.json();
}

export const invitationApi = {
  async list(): Promise<{ invitations: InvitationSummary[] }> { return handleResponse(await authFetch('/invitations')); },
  async get(slug: string): Promise<{ invitation: InvitationSummary }> {
    if (!validSlug(slug)) throw new Error('Invalid slug');
    return handleResponse(await authFetch(`/invitations/${slug}`));
  },
  async create(input: CreateInvitationInput): Promise<{ invitation: InvitationSummary }> {
    if (!validSlug(input.slug) || input.wedding_data?.subdomain !== input.slug) throw new Error('Invalid invitation');
    return handleResponse(await authFetch('/invitations', { method: 'POST', body: JSON.stringify(input) }));
  },
  async update(slug: string, input: UpdateInvitationInput): Promise<{ invitation: InvitationSummary }> {
    if (!validSlug(slug) || input.wedding_data?.subdomain !== slug) throw new Error('Invalid invitation');
    return handleResponse(await authFetch(`/invitations/${slug}`, { method: 'PATCH', body: JSON.stringify(input) }));
  },
  async setPublished(slug: string, published: boolean): Promise<{ invitation: InvitationSummary }> {
    if (!validSlug(slug)) throw new Error('Invalid slug');
    return handleResponse(await authFetch(`/invitations/${slug}/${published ? 'publish' : 'unpublish'}`, { method: 'POST' }));
  },
};

// Server writes require owner-scoped readback; local drafts are never removed.
export const invitationService = {
  async list(): Promise<InvitationSummary[]> { const { invitations } = await invitationApi.list(); return invitations; },
  async get(slug: string): Promise<InvitationSummary> { const { invitation } = await invitationApi.get(slug); return invitation; },
  async create(input: CreateInvitationInput): Promise<InvitationSummary> {
    const { invitation } = await invitationApi.create(input);
    const { invitation: verified } = await invitationApi.get(input.slug);
    if (verified.id !== invitation.id || verified.slug !== input.slug || canonical(verified.wedding_data) !== canonical(input.wedding_data))
      throw new Error('Server readback did not match; local draft is preserved.');
    return verified;
  },
  async update(slug: string, input: UpdateInvitationInput): Promise<InvitationSummary> {
    const { invitation } = await invitationApi.update(slug, input);
    const { invitation: verified } = await invitationApi.get(slug);
    if (verified.id !== invitation.id || canonical(verified.wedding_data) !== canonical(input.wedding_data))
      throw new Error('Server readback did not match; local draft is preserved.');
    return verified;
  },
  /** Copies the draft stored on the server to the public version, or withdraws it. */
  async setPublished(slug: string, published: boolean): Promise<InvitationSummary> {
    const { invitation } = await invitationApi.setPublished(slug, published);
    if (Boolean(invitation.published_data) !== published) throw new Error('Status publikasi tidak berubah. Coba lagi.');
    return invitation;
  },
  async migrateLocalToServer(slug: string, weddingData: WeddingData): Promise<InvitationSummary> {
    if (!validSlug(slug) || weddingData?.subdomain !== slug) throw new Error('Invalid local draft slug');
    return this.create({ slug, wedding_data: weddingData });
  },
};
