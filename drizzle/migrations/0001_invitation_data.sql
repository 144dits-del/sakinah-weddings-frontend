-- Staged local schema only. Existing invitation IDs, owners, slugs and payment rows are retained.
-- Publication is NOT writable by browser roles: public routes still read local drafts.
alter table public.sakinah_invitations
  add column if not exists wedding_data jsonb not null default '{}'::jsonb,
  add column if not exists published_at timestamptz;

alter table public.sakinah_invitations
  add constraint sakinah_wedding_data_bounded check (
    jsonb_typeof(wedding_data) = 'object'
    and octet_length(wedding_data::text) <= 65536
  );

-- Existing authenticated INSERT policy allowed *all* columns. Restrict it so clients cannot
-- forge a publication timestamp or payload via PostgREST. Checkout may still create
-- an owner-scoped invitation with its original owner/slug columns.
revoke insert on public.sakinah_invitations from authenticated;
grant insert (owner_id, slug) on public.sakinah_invitations to authenticated;
-- No authenticated UPDATE grant: published_at and owner_id remain server-controlled.
create index if not exists sakinah_invitations_slug_published_idx
  on public.sakinah_invitations(slug) where published_at is not null;