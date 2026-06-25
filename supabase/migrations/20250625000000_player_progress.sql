-- Quantum Charge: cloud save for wallet-linked player progress
-- Run in Supabase SQL Editor or via `supabase db push`

-- Helper: resolve the Solana wallet address for the authenticated Web3 user
create or replace function public.current_wallet_address()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select provider_id
  from auth.identities
  where user_id = auth.uid()
    and provider like 'web3%'
  order by created_at desc
  limit 1;
$$;

revoke all on function public.current_wallet_address() from public;
grant execute on function public.current_wallet_address() to authenticated;

create table if not exists public.player_progress (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users (id) on delete cascade,
    wallet_address text not null,
    energy integer not null default 100 check (energy >= 0 and energy <= 100),
    quantum_tokens_earned integer not null default 0 check (quantum_tokens_earned >= 0),
    upgrades jsonb not null default '{}'::jsonb,
    last_updated timestamptz not null default now(),
    constraint player_progress_user_id_key unique (user_id),
    constraint player_progress_wallet_address_key unique (wallet_address)
);

create index if not exists player_progress_wallet_address_idx
    on public.player_progress (wallet_address);

create index if not exists player_progress_last_updated_idx
    on public.player_progress (last_updated desc);

-- Auto-update last_updated on every write
create or replace function public.set_player_progress_last_updated()
returns trigger
language plpgsql
as $$
begin
    new.last_updated = now();
    return new;
end;
$$;

drop trigger if exists player_progress_set_last_updated on public.player_progress;

create trigger player_progress_set_last_updated
    before update on public.player_progress
    for each row
    execute function public.set_player_progress_last_updated();

alter table public.player_progress enable row level security;

-- SELECT: only own row, wallet must match Web3 identity
create policy "player_progress_select_own"
    on public.player_progress
    for select
    to authenticated
    using (
        auth.uid() = user_id
        and wallet_address = public.current_wallet_address()
    );

-- INSERT: only create a row for yourself
create policy "player_progress_insert_own"
    on public.player_progress
    for insert
    to authenticated
    with check (
        auth.uid() = user_id
        and wallet_address = public.current_wallet_address()
    );

-- UPDATE: only mutate your own row
create policy "player_progress_update_own"
    on public.player_progress
    for update
    to authenticated
    using (
        auth.uid() = user_id
        and wallet_address = public.current_wallet_address()
    )
    with check (
        auth.uid() = user_id
        and wallet_address = public.current_wallet_address()
    );

-- DELETE: optional — allow users to wipe their cloud save
create policy "player_progress_delete_own"
    on public.player_progress
    for delete
    to authenticated
    using (
        auth.uid() = user_id
        and wallet_address = public.current_wallet_address()
    );
