begin;

create table public.service_lots (
  id bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null default 'Lote atual',
  target_cents bigint not null default 50000 check (target_cents > 0),
  grouping_mode text not null default 'automatic' check (grouping_mode in ('automatic', 'manual')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (id, owner_id)
);

create unique index service_lots_one_active_per_owner
  on public.service_lots (owner_id)
  where is_active;

create table public.service_slips (
  id bigint generated always as identity primary key,
  lot_id bigint not null,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  sequence integer not null check (sequence > 0),
  amount_cents bigint not null check (amount_cents > 0),
  service_date date,
  description text,
  manual_group_id integer check (manual_group_id is null or manual_group_id > 0),
  created_at timestamptz not null default now(),
  constraint service_slips_lot_owner_fk
    foreign key (lot_id, owner_id)
    references public.service_lots (id, owner_id)
    on delete cascade,
  constraint service_slips_lot_sequence_unique unique (lot_id, sequence)
);

create index service_slips_owner_idx on public.service_slips (owner_id);

alter table public.service_lots enable row level security;
alter table public.service_slips enable row level security;

create policy "owners select their service lots"
  on public.service_lots for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy "owners insert their service lots"
  on public.service_lots for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy "owners update their service lots"
  on public.service_lots for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "owners delete their service lots"
  on public.service_lots for delete to authenticated
  using ((select auth.uid()) = owner_id);

create policy "owners select their service slips"
  on public.service_slips for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy "owners insert their service slips"
  on public.service_slips for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy "owners update their service slips"
  on public.service_slips for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "owners delete their service slips"
  on public.service_slips for delete to authenticated
  using ((select auth.uid()) = owner_id);

-- Supabase applies broad default grants to new tables; keep only the roles/privileges needed here.
revoke all on table public.service_lots, public.service_slips from anon, authenticated;
revoke all on sequence public.service_lots_id_seq, public.service_slips_id_seq from anon, authenticated;
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.service_lots, public.service_slips to authenticated;
grant usage, select on sequence public.service_lots_id_seq, public.service_slips_id_seq to authenticated;

commit;
