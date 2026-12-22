-- Sakinah payment isolation: client roles have SELECT only. Apply only to the verified Sakinah project.
create schema if not exists sakinah_private;
revoke all on schema sakinah_private from public, anon, authenticated;
create table public.sakinah_packages (
  id text primary key check (id in ('Mawaddah', 'Warahmah')),
  amount_idr bigint not null check (amount_idr > 0),
  currency text not null default 'IDR' check (currency = 'IDR'),
  version integer not null default 1 check (version > 0)
);
insert into public.sakinah_packages(id, amount_idr) values ('Mawaddah', 89000), ('Warahmah', 199000);

-- An invitation has its own owner and subscription. A local preview slug is never proof of ownership.
create table public.sakinah_invitations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 3 and 63),
  created_at timestamptz not null default now()
);
create index sakinah_invitations_owner_idx on public.sakinah_invitations(owner_id);

create table public.sakinah_orders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete restrict,
  invitation_id uuid not null references public.sakinah_invitations(id) on delete restrict,
  package_id text not null references public.sakinah_packages(id),
  amount_idr bigint not null check (amount_idr > 0),
  catalog_version integer not null,
  currency text not null default 'IDR' check (currency = 'IDR'),
  status text not null default 'pending' check (status in ('pending','paid','expired','cancelled','failed')),
  provider text not null default 'qrisgate' check (provider = 'qrisgate'),
  provider_order_id text unique,
  provider_total_idr bigint,
  unique_code integer,
  checkout_url text,
  provider_expires_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((provider_order_id is null and provider_total_idr is null and unique_code is null and checkout_url is null)
      or (provider_order_id is not null and provider_total_idr = amount_idr + unique_code and unique_code > 0 and checkout_url is not null))
);
create index sakinah_orders_owner_idx on public.sakinah_orders(owner_id, created_at desc);
create table public.sakinah_payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'qrisgate',
  delivery_id text not null,
  order_id uuid not null references public.sakinah_orders(id),
  event_type text not null,
  payload_hash text not null,
  received_at timestamptz not null default now(),
  unique (provider, delivery_id)
);
create table public.sakinah_entitlements (
  order_id uuid primary key references public.sakinah_orders(id),
  owner_id uuid not null references auth.users(id) on delete restrict,
  invitation_id uuid not null references public.sakinah_invitations(id) on delete restrict,
  package_id text not null references public.sakinah_packages(id),
  granted_at timestamptz not null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  check (expires_at > granted_at)
);
create index sakinah_entitlements_invitation_idx on public.sakinah_entitlements(invitation_id, expires_at desc);
create index sakinah_entitlements_owner_idx on public.sakinah_entitlements(owner_id, expires_at desc);

alter table public.sakinah_packages enable row level security;
alter table public.sakinah_invitations enable row level security;
alter table public.sakinah_orders enable row level security;
alter table public.sakinah_payment_events enable row level security;
alter table public.sakinah_entitlements enable row level security;
revoke all on public.sakinah_packages, public.sakinah_invitations, public.sakinah_orders, public.sakinah_payment_events, public.sakinah_entitlements from anon, authenticated;
grant select on public.sakinah_packages to anon, authenticated;
grant select, insert on public.sakinah_invitations to authenticated;
grant select on public.sakinah_orders, public.sakinah_entitlements to authenticated;
create policy sakinah_catalog_read on public.sakinah_packages for select to anon, authenticated using (true);
create policy sakinah_invitations_read on public.sakinah_invitations for select to authenticated using (owner_id = (select auth.uid()));
create policy sakinah_invitations_create on public.sakinah_invitations for insert to authenticated with check (owner_id = (select auth.uid()));
create policy sakinah_owner_orders on public.sakinah_orders for select to authenticated using (owner_id = (select auth.uid()));
create policy sakinah_owner_entitlements on public.sakinah_entitlements for select to authenticated using (owner_id = (select auth.uid()));

-- RPCs are available to the server's service role only. Never grant authenticated EXECUTE.
create function public.sakinah_create_order(p_owner uuid, p_invitation uuid, p_package text)
returns public.sakinah_orders language plpgsql security definer set search_path = '' as $$
declare result public.sakinah_orders;
begin
  if p_owner is null or p_package not in ('Mawaddah','Warahmah') then raise exception 'Invalid order'; end if;
  if not exists (select 1 from public.sakinah_invitations where id = p_invitation and owner_id = p_owner) then
    raise exception 'Invitation unavailable';
  end if;
  -- Downgrades have no defined proration rule. Do not sell an ineffective lower tier.
  if p_package = 'Mawaddah' and exists (
    select 1 from public.sakinah_entitlements where invitation_id = p_invitation
      and package_id = 'Warahmah' and revoked_at is null and expires_at > now()
  ) then raise exception 'Cannot downgrade active Warahmah'; end if;
  insert into public.sakinah_orders(owner_id, invitation_id, package_id, amount_idr, catalog_version)
    select p_owner, p_invitation, id, amount_idr, version from public.sakinah_packages where id = p_package and currency = 'IDR'
    returning * into result;
  if result.id is null then raise exception 'Package unavailable'; end if;
  return result;
end; $$;

create function public.sakinah_attach_transaction(p_order uuid, p_transaction text, p_total bigint, p_code integer, p_url text, p_expires timestamptz)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.sakinah_orders set provider_order_id = p_transaction, provider_total_idr = p_total,
    unique_code = p_code, checkout_url = p_url, provider_expires_at = p_expires, updated_at = now()
  where id = p_order and status = 'pending' and provider_order_id is null
    and p_total = amount_idr + p_code and p_code > 0;
  return found;
end; $$;

-- Atomic reconciliation: lock order, validate all provider fields, dedupe delivery, then grant once.
create function public.sakinah_reconcile_payment(p_delivery text, p_event text, p_order uuid,
  p_transaction text, p_base bigint, p_code integer, p_total bigint, p_hash text)
returns text language plpgsql security definer set search_path = '' as $$
declare o public.sakinah_orders; prior public.sakinah_payment_events;
current_expiry timestamptz; current_package text; next_expiry timestamptz;
begin
  if p_delivery is null or length(p_delivery) not between 1 and 128 or p_event not in ('payment.paid','payment.expired','payment.cancelled')
    or p_hash !~ '^[a-f0-9]{64}$' then raise exception 'Invalid event'; end if;
  select * into o from public.sakinah_orders where id = p_order for update;
  if not found or o.provider_order_id is null or o.provider_order_id <> p_transaction
     or o.amount_idr <> p_base or o.unique_code <> p_code or o.provider_total_idr <> p_total or o.currency <> 'IDR'
     or p_total <> p_base + p_code then raise exception 'Transaction mismatch'; end if;
  select * into prior from public.sakinah_payment_events where provider = 'qrisgate' and delivery_id = p_delivery;
  if found then
    if prior.order_id <> p_order or prior.event_type <> p_event or prior.payload_hash <> p_hash then raise exception 'Delivery collision'; end if;
    return 'duplicate';
  end if;
  insert into public.sakinah_payment_events(provider, delivery_id, order_id, event_type, payload_hash)
    values ('qrisgate', p_delivery, p_order, p_event, p_hash);
  if o.status = 'paid' then return 'ignored'; end if;
  -- A verified late payment wins over an earlier expiry/cancellation notification.
  if p_event = 'payment.paid' then
    if o.status not in ('pending', 'expired', 'cancelled') then return 'ignored'; end if;
    -- Serialize all successful payments for one invitation, including separate pending orders.
    perform 1 from public.sakinah_invitations where id = o.invitation_id for update;
    select package_id, expires_at into current_package, current_expiry
      from public.sakinah_entitlements
      where invitation_id = o.invitation_id and revoked_at is null and expires_at > now()
      order by granted_at desc limit 1;
    -- An older pending Mawaddah payment must not silently remove an upgraded tier.
    -- Keep the webhook unacknowledged for manual reconciliation/refund.
    if current_package = 'Warahmah' and o.package_id = 'Mawaddah' then
      raise exception 'Late downgrade payment requires reconciliation';
    end if;
    if o.package_id = 'Warahmah' and current_package = 'Mawaddah' then
      -- Upgrade starts immediately, without credit for the former Mawaddah expiry.
      update public.sakinah_entitlements set revoked_at = now()
        where invitation_id = o.invitation_id and revoked_at is null and expires_at > now();
      next_expiry := now() + interval '30 days';
    elsif current_package = o.package_id and current_expiry > now() then
      -- Same-plan renewal extends the current invitation, not the owner's other invitations.
      next_expiry := greatest(now(), current_expiry) + interval '30 days';
    else
      next_expiry := now() + interval '30 days';
    end if;
    update public.sakinah_orders set status = 'paid', paid_at = now(), updated_at = now() where id = o.id;
    insert into public.sakinah_entitlements(order_id, owner_id, invitation_id, package_id, granted_at, expires_at)
      values(o.id, o.owner_id, o.invitation_id, o.package_id, now(), next_expiry);
    return 'paid';
  end if;
  if o.status <> 'pending' then return 'ignored'; end if;
  update public.sakinah_orders set status = case when p_event = 'payment.expired' then 'expired' else 'cancelled' end,
    updated_at = now() where id = o.id;
  return 'closed';
end; $$;

revoke all on function public.sakinah_create_order(uuid,uuid,text), public.sakinah_attach_transaction(uuid,text,bigint,integer,text,timestamptz),
  public.sakinah_reconcile_payment(text,text,uuid,text,bigint,integer,bigint,text) from public, anon, authenticated;
grant execute on function public.sakinah_create_order(uuid,uuid,text), public.sakinah_attach_transaction(uuid,text,bigint,integer,text,timestamptz),
  public.sakinah_reconcile_payment(text,text,uuid,text,bigint,integer,bigint,text) to service_role;
