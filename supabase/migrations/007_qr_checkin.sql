create function public.sync_booking_qr()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'approved' and new.payment_status = 'paid' then
    insert into public.booking_qr_tokens (booking_id) values (new.id)
    on conflict (booking_id) do nothing;
  end if;

  if new.status in ('cancelled', 'rejected') then
    update public.booking_qr_tokens
    set revoked_at = now()
    where booking_id = new.id and revoked_at is null and used_at is null;
  end if;

  return null;
end;
$$;

create trigger bookings_sync_qr
after insert or update of status, payment_status on public.bookings
for each row execute function public.sync_booking_qr();

insert into public.booking_qr_tokens (booking_id)
select id from public.bookings where status = 'approved' and payment_status = 'paid'
on conflict (booking_id) do nothing;

create function public.checkin_blocker(b public.bookings, t public.booking_qr_tokens)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  prop public.properties%rowtype;
  today date;
begin
  select * into prop from public.properties where id = b.property_id;
  today := (now() at time zone prop.timezone)::date;

  if t.revoked_at is not null then
    return 'This QR code is no longer valid.';
  end if;

  if t.used_at is not null then
    return 'This QR code was already used on '
      || to_char(t.used_at at time zone prop.timezone, 'Mon DD, YYYY HH12:MI AM') || '.';
  end if;

  if b.status <> 'approved' then
    return 'This booking is not approved for check-in.';
  end if;

  if b.payment_status <> 'paid' then
    return 'Payment has not been confirmed.';
  end if;

  if today < b.check_in then
    return 'Check-in opens on ' || to_char(b.check_in, 'Mon DD, YYYY') || '.';
  end if;

  if today >= b.check_out then
    return 'This booking has already ended.';
  end if;

  return null;
end;
$$;

revoke all on function public.checkin_blocker(public.bookings, public.booking_qr_tokens) from public, anon, authenticated;

create function public.preview_checkin(p_token uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  t public.booking_qr_tokens%rowtype;
  b public.bookings%rowtype;
  guest public.profiles%rowtype;
  blocker text;
begin
  if not public.is_staff() then
    raise exception 'Only staff can scan QR codes.' using errcode = '42501';
  end if;

  select * into t from public.booking_qr_tokens where token = p_token;
  if not found then
    raise exception 'This QR code is not recognised.' using errcode = '22023';
  end if;

  select * into b from public.bookings where id = t.booking_id;
  select * into guest from public.profiles where id = b.guest_id;
  blocker := public.checkin_blocker(b, t);

  return jsonb_build_object(
    'can_check_in', blocker is null,
    'reason', blocker,
    'reference', b.reference,
    'guest_name', coalesce(guest.full_name, guest.email),
    'guest_email', guest.email,
    'check_in', b.check_in,
    'check_out', b.check_out,
    'nights', b.nights,
    'guest_count', b.guest_count,
    'status', b.status,
    'payment_status', b.payment_status
  );
end;
$$;

create function public.check_in_with_token(p_token uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.booking_qr_tokens%rowtype;
  b public.bookings%rowtype;
  guest public.profiles%rowtype;
  blocker text;
begin
  if not public.is_staff() then
    raise exception 'Only staff can check guests in.' using errcode = '42501';
  end if;

  select * into t from public.booking_qr_tokens where token = p_token for update;
  if not found then
    raise exception 'This QR code is not recognised.' using errcode = '22023';
  end if;

  select * into b from public.bookings where id = t.booking_id for update;
  blocker := public.checkin_blocker(b, t);
  if blocker is not null then
    raise exception '%', blocker using errcode = '22023';
  end if;

  update public.booking_qr_tokens set used_at = now() where id = t.id;

  update public.bookings
  set status = 'checked_in', checked_in_at = now(), checked_in_by = auth.uid()
  where id = b.id
  returning * into b;

  insert into public.checkin_records (booking_id, action, performed_by)
  values (b.id, 'check_in', auth.uid());

  select * into guest from public.profiles where id = b.guest_id;

  return jsonb_build_object(
    'reference', b.reference,
    'guest_name', coalesce(guest.full_name, guest.email),
    'check_in', b.check_in,
    'check_out', b.check_out,
    'guest_count', b.guest_count,
    'status', b.status
  );
end;
$$;

create function public.check_out_booking(p_booking_id uuid)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  b public.bookings%rowtype;
begin
  if not public.is_staff() then
    raise exception 'Only staff can check guests out.' using errcode = '42501';
  end if;

  select * into b from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Booking not found.' using errcode = '22023';
  end if;

  if b.status <> 'checked_in' then
    raise exception 'Only checked-in guests can be checked out.' using errcode = '22023';
  end if;

  update public.bookings
  set status = 'completed', checked_out_at = now(), checked_out_by = auth.uid()
  where id = b.id
  returning * into b;

  insert into public.checkin_records (booking_id, action, performed_by)
  values (b.id, 'check_out', auth.uid());

  return b;
end;
$$;

revoke all on function public.preview_checkin(uuid) from public, anon;
revoke all on function public.check_in_with_token(uuid) from public, anon;
revoke all on function public.check_out_booking(uuid) from public, anon;
grant execute on function public.preview_checkin(uuid) to authenticated;
grant execute on function public.check_in_with_token(uuid) to authenticated;
grant execute on function public.check_out_booking(uuid) to authenticated;
