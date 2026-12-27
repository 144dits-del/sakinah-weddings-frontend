-- Guests read a separate published copy, never the owner's draft.
-- Browser roles still cannot write either column; the sakinah-invitations function does.
alter table public.sakinah_invitations
  add column if not exists published_data jsonb;

alter table public.sakinah_invitations
  add constraint sakinah_published_data_valid check (
    (published_at is null) = (published_data is null)
    and (published_data is null or (
      jsonb_typeof(published_data) = 'object'
      and octet_length(published_data::text) <= 65536
    ))
  );

-- The only public read: one published copy by exact address. The table stays closed to anon.
create or replace function public.sakinah_published_invitation(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select published_data
  from public.sakinah_invitations
  where slug = p_slug and published_at is not null
$$;

revoke all on function public.sakinah_published_invitation(text) from public;
grant execute on function public.sakinah_published_invitation(text) to anon, authenticated, service_role;
