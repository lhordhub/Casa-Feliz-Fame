create extension if not exists btree_gist;

create type public.user_role as enum ('guest', 'superhost', 'co_host');
create type public.booking_status as enum ('pending', 'approved', 'rejected', 'cancelled', 'checked_in', 'completed');
create type public.payment_method as enum ('onsite', 'online');
create type public.payment_status as enum ('unpaid', 'submitted', 'paid', 'rejected');
create type public.payment_record_status as enum ('submitted', 'verified', 'rejected');
create type public.refund_status as enum ('requested', 'processing', 'completed', 'declined');
create type public.image_category as enum ('hero', 'gallery', 'bedroom', 'bathroom', 'living_room', 'kitchen', 'amenity');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  phone text,
  role public.user_role not null default 'guest',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index profiles_single_superhost on public.profiles (role) where role = 'superhost';
create unique index profiles_email_unique on public.profiles (lower(email));

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  address text not null default '',
  latitude numeric(9, 6) check (latitude between -90 and 90),
  longitude numeric(9, 6) check (longitude between -180 and 180),
  timezone text not null default 'Asia/Manila',
  price_per_night numeric(10, 2) not null check (price_per_night >= 0),
  cleaning_fee numeric(10, 2) not null default 0 check (cleaning_fee >= 0),
  service_fee numeric(10, 2) not null default 0 check (service_fee >= 0),
  bedrooms smallint not null default 1 check (bedrooms >= 0),
  beds smallint not null default 1 check (beds >= 0),
  bathrooms smallint not null default 1 check (bathrooms >= 0),
  max_guests smallint not null default 2 check (max_guests > 0),
  house_rules text not null default '',
  checkin_instructions text not null default '',
  checkout_instructions text not null default '',
  checkin_time time not null default '14:00',
  checkout_time time not null default '11:00',
  contact_email text,
  contact_phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index properties_single_row on public.properties ((true));

create table public.property_images (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  storage_path text not null,
  category public.image_category not null default 'gallery',
  caption text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index property_images_lookup on public.property_images (property_id, category, sort_order);

create table public.amenities (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  icon text,
  created_at timestamptz not null default now()
);

create table public.property_amenities (
  property_id uuid not null references public.properties (id) on delete cascade,
  amenity_id uuid not null references public.amenities (id) on delete cascade,
  primary key (property_id, amenity_id)
);

create table public.property_availability (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  reason text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create index property_availability_range on public.property_availability (property_id, start_date, end_date);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  guest_id uuid not null references public.profiles (id) on delete restrict,
  property_id uuid not null references public.properties (id) on delete restrict,
  check_in date not null,
  check_out date not null,
  guest_count smallint not null check (guest_count > 0),
  nights integer generated always as (check_out - check_in) stored,
  price_per_night numeric(10, 2) not null check (price_per_night >= 0),
  cleaning_fee numeric(10, 2) not null default 0 check (cleaning_fee >= 0),
  service_fee numeric(10, 2) not null default 0 check (service_fee >= 0),
  total_amount numeric(10, 2) not null check (total_amount >= 0),
  payment_method public.payment_method not null,
  payment_status public.payment_status not null default 'unpaid',
  status public.booking_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  approved_at timestamptz,
  approved_by uuid references public.profiles (id) on delete set null,
  checked_in_at timestamptz,
  checked_in_by uuid references public.profiles (id) on delete set null,
  checked_out_at timestamptz,
  checked_out_by uuid references public.profiles (id) on delete set null,
  constraint bookings_dates_valid check (check_out > check_in),
  constraint bookings_total_matches check (
    total_amount = (check_out - check_in) * price_per_night + cleaning_fee + service_fee
  ),
  constraint bookings_no_overlap exclude using gist (
    property_id with =,
    daterange(check_in, check_out, '[)') with &&
  ) where (status in ('pending', 'approved', 'checked_in'))
);

create index bookings_guest_idx on public.bookings (guest_id, created_at desc);
create index bookings_status_idx on public.bookings (status, created_at desc);
create index bookings_check_in_idx on public.bookings (check_in);

create table public.payment_accounts (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  account_name text not null,
  account_number text not null,
  qr_path text,
  instructions text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  method public.payment_method not null,
  amount numeric(10, 2) not null check (amount > 0),
  provider text,
  reference_number text,
  proof_path text,
  status public.payment_record_status not null default 'submitted',
  submitted_at timestamptz not null default now(),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payments_review_recorded check (
    status = 'submitted' or (reviewed_by is not null and reviewed_at is not null)
  )
);

create unique index payments_one_verified on public.payments (booking_id) where status = 'verified';
create unique index payments_reference_unique on public.payments (lower(reference_number))
  where reference_number is not null and status <> 'rejected';
create index payments_booking_idx on public.payments (booking_id);

create table public.booking_qr_tokens (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  issued_at timestamptz not null default now(),
  used_at timestamptz,
  revoked_at timestamptz
);

create table public.checkin_records (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  action text not null check (action in ('check_in', 'check_out')),
  performed_by uuid not null references public.profiles (id) on delete restrict,
  performed_at timestamptz not null default now(),
  notes text,
  unique (booking_id, action)
);

create table public.cancellation_records (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  cancelled_by uuid references public.profiles (id) on delete set null,
  reason text,
  was_paid boolean not null default false,
  cancelled_at timestamptz not null default now()
);

create table public.refund_requests (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  payment_id uuid references public.payments (id) on delete set null,
  amount numeric(10, 2) not null check (amount > 0),
  refund_provider text not null,
  account_name text not null,
  account_number text not null,
  status public.refund_status not null default 'requested',
  requested_at timestamptz not null default now(),
  processed_by uuid references public.profiles (id) on delete set null,
  processed_at timestamptz,
  reference_number text,
  notes text,
  updated_at timestamptz not null default now(),
  constraint refund_processing_recorded check (status = 'requested' or processed_by is not null)
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  guest_id uuid not null references public.profiles (id) on delete cascade,
  property_id uuid not null references public.properties (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create index reviews_property_idx on public.reviews (property_id, created_at desc);

create table public.email_logs (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings (id) on delete set null,
  recipient text not null,
  event text not null,
  status text not null check (status in ('sent', 'failed')),
  error text,
  created_at timestamptz not null default now()
);

create unique index email_logs_sent_once on public.email_logs (booking_id, event)
  where status = 'sent' and booking_id is not null;

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
create index audit_logs_created_idx on public.audit_logs (created_at desc);

create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger properties_updated_at before update on public.properties
  for each row execute function public.set_updated_at();
create trigger bookings_updated_at before update on public.bookings
  for each row execute function public.set_updated_at();
create trigger payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();
create trigger payment_accounts_updated_at before update on public.payment_accounts
  for each row execute function public.set_updated_at();
create trigger refund_requests_updated_at before update on public.refund_requests
  for each row execute function public.set_updated_at();

create function public.current_app_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() and is_active
$$;

create function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_app_role() in ('superhost', 'co_host'), false)
$$;

create function public.is_superhost()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_app_role() = 'superhost', false)
$$;

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone, role)
  values (
    new.id,
    new.email,
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'phone'), ''),
    'guest'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if new.id <> old.id or new.email <> old.email then
    raise exception 'This profile field cannot be changed' using errcode = '42501';
  end if;

  if new.role <> old.role then
    raise exception 'Roles cannot be changed' using errcode = '42501';
  end if;

  if new.is_active <> old.is_active then
    if not public.is_superhost() then
      raise exception 'Only the Superhost can change account status' using errcode = '42501';
    end if;
    if old.role = 'superhost' then
      raise exception 'The Superhost account cannot be deactivated' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

create trigger profiles_guard_update before update on public.profiles
  for each row execute function public.guard_profile_update();

create function public.set_booking_reference()
returns trigger
language plpgsql
as $$
begin
  if new.reference is null or new.reference = '' then
    new.reference := 'CF-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  end if;
  return new;
end;
$$;

create trigger bookings_set_reference before insert on public.bookings
  for each row execute function public.set_booking_reference();

create function public.check_booking_not_blocked()
returns trigger
language plpgsql
as $$
begin
  if new.status in ('pending', 'approved', 'checked_in') then
    perform pg_advisory_xact_lock(hashtext(new.property_id::text));
    if exists (
      select 1
      from public.property_availability a
      where a.property_id = new.property_id
        and daterange(a.start_date, a.end_date, '[]') && daterange(new.check_in, new.check_out, '[)')
    ) then
      raise exception 'The selected dates are not available' using errcode = '23P01';
    end if;
  end if;
  return new;
end;
$$;

create trigger bookings_check_blocked before insert or update of check_in, check_out, status, property_id
  on public.bookings
  for each row execute function public.check_booking_not_blocked();

create function public.check_block_not_booked()
returns trigger
language plpgsql
as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.property_id::text));
  if exists (
    select 1
    from public.bookings b
    where b.property_id = new.property_id
      and b.status in ('pending', 'approved', 'checked_in')
      and daterange(b.check_in, b.check_out, '[)') && daterange(new.start_date, new.end_date, '[]')
  ) then
    raise exception 'These dates overlap an active booking' using errcode = '23P01';
  end if;
  return new;
end;
$$;

create trigger availability_check_booked before insert or update on public.property_availability
  for each row execute function public.check_block_not_booked();

create function public.log_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  details jsonb;
begin
  if tg_op = 'INSERT' then
    details := jsonb_build_object(
      'status', to_jsonb(new) ->> 'status',
      'payment_status', to_jsonb(new) ->> 'payment_status'
    );
  else
    details := jsonb_build_object(
      'from_status', to_jsonb(old) ->> 'status',
      'to_status', to_jsonb(new) ->> 'status',
      'from_payment_status', to_jsonb(old) ->> 'payment_status',
      'to_payment_status', to_jsonb(new) ->> 'payment_status'
    );
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), lower(tg_op), tg_table_name, new.id, details);

  return null;
end;
$$;

create trigger bookings_audit_insert after insert on public.bookings
  for each row execute function public.log_status_change();
create trigger bookings_audit_update after update on public.bookings
  for each row
  when (old.status is distinct from new.status or old.payment_status is distinct from new.payment_status)
  execute function public.log_status_change();
create trigger payments_audit_insert after insert on public.payments
  for each row execute function public.log_status_change();
create trigger payments_audit_update after update on public.payments
  for each row when (old.status is distinct from new.status)
  execute function public.log_status_change();
create trigger refunds_audit_insert after insert on public.refund_requests
  for each row execute function public.log_status_change();
create trigger refunds_audit_update after update on public.refund_requests
  for each row when (old.status is distinct from new.status)
  execute function public.log_status_change();

create function public.log_row_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  old_row jsonb;
  new_row jsonb;
  target_id uuid;
begin
  if tg_op in ('UPDATE', 'DELETE') then
    old_row := to_jsonb(old) - 'updated_at';
    target_id := old.id;
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    new_row := to_jsonb(new) - 'updated_at';
    target_id := new.id;
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values (
    auth.uid(),
    lower(tg_op),
    tg_table_name,
    target_id,
    jsonb_build_object('old', old_row, 'new', new_row)
  );

  return null;
end;
$$;

create trigger properties_audit after update on public.properties
  for each row execute function public.log_row_change();
create trigger payment_accounts_audit after insert or update or delete on public.payment_accounts
  for each row execute function public.log_row_change();
create trigger availability_audit after insert or update or delete on public.property_availability
  for each row execute function public.log_row_change();
create trigger profiles_audit after update on public.profiles
  for each row
  when (old.role is distinct from new.role or old.is_active is distinct from new.is_active)
  execute function public.log_row_change();

create function public.get_unavailable_dates(
  p_from date default current_date,
  p_to date default (current_date + 365)
)
returns table (start_date date, end_date date)
language sql
stable
security definer
set search_path = public
as $$
  select b.check_in, b.check_out
  from public.bookings b
  where b.status in ('pending', 'approved', 'checked_in')
    and b.check_out > p_from
    and b.check_in < p_to
  union all
  select a.start_date, a.end_date + 1
  from public.property_availability a
  where a.end_date >= p_from
    and a.start_date < p_to
  order by 1
$$;

grant execute on function public.get_unavailable_dates(date, date) to anon, authenticated;

create view public.public_reviews as
select
  r.id,
  r.property_id,
  r.rating,
  r.comment,
  r.created_at,
  coalesce(nullif(split_part(p.full_name, ' ', 1), ''), 'Guest') as reviewer_name
from public.reviews r
join public.profiles p on p.id = r.guest_id;

grant select on public.public_reviews to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.properties enable row level security;
alter table public.property_images enable row level security;
alter table public.amenities enable row level security;
alter table public.property_amenities enable row level security;
alter table public.property_availability enable row level security;
alter table public.bookings enable row level security;
alter table public.payment_accounts enable row level security;
alter table public.payments enable row level security;
alter table public.booking_qr_tokens enable row level security;
alter table public.checkin_records enable row level security;
alter table public.cancellation_records enable row level security;
alter table public.refund_requests enable row level security;
alter table public.reviews enable row level security;
alter table public.email_logs enable row level security;
alter table public.audit_logs enable row level security;

create policy profiles_select_self on public.profiles
  for select to authenticated using (id = auth.uid());
create policy profiles_select_staff on public.profiles
  for select to authenticated
  using (public.is_superhost() or (public.is_staff() and role = 'guest'));
create policy profiles_update_self on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_update_superhost on public.profiles
  for update to authenticated
  using (public.is_superhost() and (role = 'co_host' or id = auth.uid()))
  with check (public.is_superhost() and (role = 'co_host' or id = auth.uid()));

create policy properties_select_public on public.properties
  for select to anon, authenticated using (true);
create policy properties_update_superhost on public.properties
  for update to authenticated using (public.is_superhost()) with check (public.is_superhost());

create policy property_images_select_public on public.property_images
  for select to anon, authenticated using (true);
create policy property_images_write_superhost on public.property_images
  for all to authenticated using (public.is_superhost()) with check (public.is_superhost());

create policy amenities_select_public on public.amenities
  for select to anon, authenticated using (true);
create policy amenities_write_superhost on public.amenities
  for all to authenticated using (public.is_superhost()) with check (public.is_superhost());

create policy property_amenities_select_public on public.property_amenities
  for select to anon, authenticated using (true);
create policy property_amenities_write_superhost on public.property_amenities
  for all to authenticated using (public.is_superhost()) with check (public.is_superhost());

create policy availability_select_staff on public.property_availability
  for select to authenticated using (public.is_staff());
create policy availability_write_superhost on public.property_availability
  for all to authenticated using (public.is_superhost()) with check (public.is_superhost());

create policy bookings_select on public.bookings
  for select to authenticated using (guest_id = auth.uid() or public.is_staff());

create policy payment_accounts_select on public.payment_accounts
  for select to authenticated using (is_active or public.is_superhost());
create policy payment_accounts_write_superhost on public.payment_accounts
  for all to authenticated using (public.is_superhost()) with check (public.is_superhost());

create policy payments_select on public.payments
  for select to authenticated
  using (
    public.is_staff()
    or exists (select 1 from public.bookings b where b.id = payments.booking_id and b.guest_id = auth.uid())
  );

create policy qr_tokens_select_owner on public.booking_qr_tokens
  for select to authenticated
  using (exists (select 1 from public.bookings b where b.id = booking_qr_tokens.booking_id and b.guest_id = auth.uid()));

create policy checkin_records_select on public.checkin_records
  for select to authenticated
  using (
    public.is_staff()
    or exists (select 1 from public.bookings b where b.id = checkin_records.booking_id and b.guest_id = auth.uid())
  );

create policy cancellation_records_select on public.cancellation_records
  for select to authenticated
  using (
    public.is_staff()
    or exists (select 1 from public.bookings b where b.id = cancellation_records.booking_id and b.guest_id = auth.uid())
  );

create policy refund_requests_select on public.refund_requests
  for select to authenticated
  using (
    public.is_staff()
    or exists (select 1 from public.bookings b where b.id = refund_requests.booking_id and b.guest_id = auth.uid())
  );

create policy reviews_select on public.reviews
  for select to authenticated using (guest_id = auth.uid() or public.is_staff());

create policy email_logs_select_superhost on public.email_logs
  for select to authenticated using (public.is_superhost());

create policy audit_logs_select_superhost on public.audit_logs
  for select to authenticated using (public.is_superhost());

insert into storage.buckets (id, name, public)
values
  ('property-images', 'property-images', true),
  ('payment-qr', 'payment-qr', false),
  ('payment-proofs', 'payment-proofs', false)
on conflict (id) do nothing;

create policy property_images_storage_write on storage.objects
  for all to authenticated
  using (bucket_id = 'property-images' and public.is_superhost())
  with check (bucket_id = 'property-images' and public.is_superhost());

create policy payment_qr_storage_read on storage.objects
  for select to authenticated using (bucket_id = 'payment-qr');
create policy payment_qr_storage_write on storage.objects
  for all to authenticated
  using (bucket_id = 'payment-qr' and public.is_superhost())
  with check (bucket_id = 'payment-qr' and public.is_superhost());

create policy payment_proofs_storage_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'payment-proofs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy payment_proofs_storage_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'payment-proofs'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff())
  );

insert into public.properties (name, description, price_per_night)
values ('Casa Feliz @ Fame', 'Property description coming soon.', 2500.00);

insert into public.amenities (name, icon) values
  ('Wi-Fi', 'wifi'),
  ('Air conditioning', 'snowflake'),
  ('Kitchen', 'cooking-pot'),
  ('Free parking', 'car'),
  ('Swimming pool', 'waves'),
  ('Washing machine', 'washing-machine'),
  ('TV', 'tv'),
  ('Hot water', 'droplets'),
  ('Garden', 'trees'),
  ('Security cameras', 'shield-check'),
  ('Dedicated workspace', 'laptop');
