create function public.validate_booking_request(
  p_check_in date,
  p_check_out date,
  p_guest_count integer
)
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
  select * into prop from public.properties limit 1;

  if not found or prop.price_per_night <= 0 then
    return 'This property is not open for booking yet.';
  end if;

  if p_check_in is null or p_check_out is null then
    return 'Choose your check-in and check-out dates.';
  end if;

  today := (now() at time zone prop.timezone)::date;

  if p_check_in < today then
    return 'Check-in cannot be in the past.';
  end if;

  if p_check_out <= p_check_in then
    return 'Check-out must be after check-in.';
  end if;

  if p_check_out - p_check_in > 365 then
    return 'Stays are limited to 365 nights.';
  end if;

  if p_guest_count is null or p_guest_count < 1 then
    return 'Enter the number of guests.';
  end if;

  if p_guest_count > prop.max_guests then
    return 'This property fits up to ' || prop.max_guests || ' guests.';
  end if;

  if exists (
    select 1
    from public.bookings b
    where b.property_id = prop.id
      and b.status in ('pending', 'approved', 'checked_in')
      and daterange(b.check_in, b.check_out, '[)') && daterange(p_check_in, p_check_out, '[)')
  ) or exists (
    select 1
    from public.property_availability a
    where a.property_id = prop.id
      and daterange(a.start_date, a.end_date, '[]') && daterange(p_check_in, p_check_out, '[)')
  ) then
    return 'Some of those nights are not available.';
  end if;

  return null;
end;
$$;

revoke all on function public.validate_booking_request(date, date, integer) from public, anon, authenticated;

create function public.get_booking_quote(
  p_check_in date,
  p_check_out date,
  p_guest_count integer default 1
)
returns table (
  nights integer,
  price_per_night numeric,
  cleaning_fee numeric,
  service_fee numeric,
  total_amount numeric,
  available boolean,
  reason text
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  prop public.properties%rowtype;
  night_count integer;
  message text;
begin
  select * into prop from public.properties limit 1;

  if not found then
    return query select 0, 0::numeric, 0::numeric, 0::numeric, 0::numeric, false,
      'This property is not open for booking yet.'::text;
    return;
  end if;

  message := public.validate_booking_request(p_check_in, p_check_out, p_guest_count);
  night_count := coalesce(p_check_out - p_check_in, 0);

  if night_count < 0 then
    night_count := 0;
  end if;

  return query select
    night_count,
    prop.price_per_night,
    prop.cleaning_fee,
    prop.service_fee,
    night_count * prop.price_per_night + prop.cleaning_fee + prop.service_fee,
    message is null,
    message;
end;
$$;

revoke all on function public.get_booking_quote(date, date, integer) from public;
grant execute on function public.get_booking_quote(date, date, integer) to anon, authenticated;

create function public.create_booking(
  p_check_in date,
  p_check_out date,
  p_guest_count integer,
  p_payment_method public.payment_method
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  prop public.properties%rowtype;
  message text;
  pending_count integer;
  result public.bookings;
begin
  if auth.uid() is null
    or not exists (select 1 from public.profiles where id = auth.uid() and is_active) then
    raise exception 'Please sign in to make a reservation.' using errcode = '42501';
  end if;

  select * into prop from public.properties limit 1;

  message := public.validate_booking_request(p_check_in, p_check_out, p_guest_count);
  if message is not null then
    raise exception '%', message using errcode = '22023';
  end if;

  select count(*) into pending_count
  from public.bookings
  where guest_id = auth.uid() and status = 'pending';

  if pending_count >= 3 then
    raise exception 'You already have 3 pending reservations. Please wait for them to be reviewed.'
      using errcode = '22023';
  end if;

  begin
    insert into public.bookings (
      guest_id, property_id, check_in, check_out, guest_count,
      price_per_night, cleaning_fee, service_fee, total_amount, payment_method
    )
    values (
      auth.uid(), prop.id, p_check_in, p_check_out, p_guest_count,
      prop.price_per_night, prop.cleaning_fee, prop.service_fee,
      (p_check_out - p_check_in) * prop.price_per_night + prop.cleaning_fee + prop.service_fee,
      p_payment_method
    )
    returning * into result;
  exception
    when exclusion_violation then
      raise exception 'Those dates were just taken. Please choose different dates.'
        using errcode = '23P01';
  end;

  return result;
end;
$$;

revoke all on function public.create_booking(date, date, integer, public.payment_method) from public, anon;
grant execute on function public.create_booking(date, date, integer, public.payment_method) to authenticated;
