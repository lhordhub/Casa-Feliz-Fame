create function public.cancel_booking(
  p_booking_id uuid,
  p_reason text default null,
  p_refund_provider text default null,
  p_refund_account_name text default null,
  p_refund_account_number text default null
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  b public.bookings%rowtype;
  prop public.properties%rowtype;
  pay public.payments%rowtype;
  reason_clean text := nullif(btrim(coalesce(p_reason, '')), '');
  provider_clean text := btrim(coalesce(p_refund_provider, ''));
  name_clean text := btrim(coalesce(p_refund_account_name, ''));
  number_clean text := btrim(coalesce(p_refund_account_number, ''));
  stay_start timestamptz;
  needs_refund boolean;
begin
  if auth.uid() is null
    or not exists (select 1 from public.profiles where id = auth.uid() and is_active) then
    raise exception 'Please sign in to continue.' using errcode = '42501';
  end if;

  select * into b from public.bookings where id = p_booking_id for update;

  if not found or b.guest_id <> auth.uid() then
    raise exception 'Booking not found.' using errcode = '42501';
  end if;

  if b.status not in ('pending', 'approved') then
    raise exception 'This booking can no longer be cancelled.' using errcode = '22023';
  end if;

  if now() > b.created_at + interval '24 hours' then
    raise exception 'The 24-hour cancellation window has passed.' using errcode = '22023';
  end if;

  select * into prop from public.properties where id = b.property_id;
  stay_start := (b.check_in + prop.checkin_time) at time zone prop.timezone;

  if now() >= stay_start then
    raise exception 'This stay has already started.' using errcode = '22023';
  end if;

  if b.payment_method = 'onsite' and b.payment_status = 'paid' then
    raise exception 'This booking was already paid onsite. Please contact the host to cancel.'
      using errcode = '22023';
  end if;

  needs_refund := b.payment_method = 'online' and b.payment_status in ('paid', 'submitted');

  if needs_refund then
    if provider_clean = '' or name_clean = '' or number_clean = ''
      or length(provider_clean) > 60 or length(name_clean) > 120 or length(number_clean) > 60 then
      raise exception 'Enter the account where we should send your refund.' using errcode = '22023';
    end if;

    select * into pay
    from public.payments
    where booking_id = b.id and status in ('verified', 'submitted') and method = 'online'
    order by submitted_at desc
    limit 1;

    insert into public.refund_requests (
      booking_id, payment_id, amount, refund_provider, account_name, account_number
    )
    values (b.id, pay.id, b.total_amount, provider_clean, name_clean, number_clean);
  end if;

  insert into public.cancellation_records (booking_id, cancelled_by, reason, was_paid)
  values (b.id, auth.uid(), reason_clean, needs_refund);

  update public.bookings set status = 'cancelled' where id = b.id returning * into b;

  return b;
end;
$$;

create function public.process_refund(
  p_refund_id uuid,
  p_status public.refund_status,
  p_reference_number text default null,
  p_notes text default null
)
returns public.refund_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.refund_requests%rowtype;
  reference_clean text := nullif(btrim(coalesce(p_reference_number, '')), '');
  notes_clean text := nullif(btrim(coalesce(p_notes, '')), '');
begin
  if not public.is_staff() then
    raise exception 'Only staff can process refunds.' using errcode = '42501';
  end if;

  select * into r from public.refund_requests where id = p_refund_id for update;
  if not found then
    raise exception 'Refund request not found.' using errcode = '22023';
  end if;

  if r.status in ('completed', 'declined') then
    raise exception 'This refund is already closed.' using errcode = '22023';
  end if;

  if p_status = 'requested' or p_status = r.status then
    raise exception 'Choose a different status.' using errcode = '22023';
  end if;

  if p_status = 'completed' and reference_clean is null then
    raise exception 'Enter the reference number of the refund you sent.' using errcode = '22023';
  end if;

  if p_status = 'declined' and notes_clean is null then
    raise exception 'Explain why the refund is declined.' using errcode = '22023';
  end if;

  update public.refund_requests
  set status = p_status,
      processed_by = auth.uid(),
      processed_at = now(),
      reference_number = coalesce(reference_clean, reference_number),
      notes = coalesce(notes_clean, notes)
  where id = r.id
  returning * into r;

  return r;
end;
$$;

revoke all on function public.cancel_booking(uuid, text, text, text, text) from public, anon;
revoke all on function public.process_refund(uuid, public.refund_status, text, text) from public, anon;
grant execute on function public.cancel_booking(uuid, text, text, text, text) to authenticated;
grant execute on function public.process_refund(uuid, public.refund_status, text, text) to authenticated;
