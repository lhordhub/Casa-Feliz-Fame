create table public.passkeys (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  public_key text not null,
  counter bigint not null default 0,
  transports text[],
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

create index passkeys_user_idx on public.passkeys (user_id);

create table public.passkey_challenges (
  id uuid primary key default gen_random_uuid(),
  challenge text not null,
  user_id uuid references auth.users (id) on delete cascade,
  type text not null check (type in ('register', 'login')),
  created_at timestamptz not null default now()
);

create index passkey_challenges_created_idx on public.passkey_challenges (created_at);

alter table public.passkeys enable row level security;
alter table public.passkey_challenges enable row level security;

revoke all on public.passkey_challenges from anon, authenticated;
revoke insert, update on public.passkeys from anon, authenticated;
revoke all on public.passkeys from anon;

create policy passkeys_select_own on public.passkeys
  for select to authenticated using (user_id = auth.uid());

create policy passkeys_delete_own on public.passkeys
  for delete to authenticated using (user_id = auth.uid());
