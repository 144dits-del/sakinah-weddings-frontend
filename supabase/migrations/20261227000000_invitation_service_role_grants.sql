-- New Supabase projects may not grant public tables to service_role automatically.
-- The sakinah-invitations function reads, creates and updates drafts with that role.
grant select, insert, update on public.sakinah_invitations to service_role;
