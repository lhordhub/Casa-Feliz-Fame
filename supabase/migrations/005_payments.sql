create function public.submit_payment(
  p_booking_id uuid,
  p_provider text,
  p_reference_number text,
  p_proof_path text
)
returns public.payments
language plpgsql
security definer
set search_path = public
as $$
declare
  b public.bookings%rowtype;
  result public.payments;
  provider_clean text := btrim(coalesce(p_provider, ''));
  reference_clean text := btrim(coalesce(p_reference_number, ''));
begin
  if auth.uid() is null
    or not exists (select 1 from public.profiles where id = auth.uid() and is_active) then
    raise exception 'Please sign in to continue.' using errcode = '42501';
  end if;

  select * into b from public.bookings where id = p_booking_id for update;

  if not found or b.guest_id <> auth.uid() then
    raise exception 'Booking not found.' using errcode = '42501';
  end if;

  if b.payment_method <> 'online' then
    raise exception 'This booking is paid onsite.' using errcode = '22023';
  end if;

  if b.status not in ('pending', 'approved') then
    raise exception 'This booking can no longer accept a payment.' using errcode = '22023';
  end if;

  if b.payment_status not in ('unpaid', 'rejected') then
    raise exception 'A payment for this booking is already submitted or confirmed.' using errcode = '22023';
  end if;

  if provider_clean = '' or length(provider_clean) > 60 then
    raise exception 'Choose the payment method you used.' using errcode = '22023';
  end if;

  if length(reference_clean) < 4 or length(reference_clean) > 64 then
    raise exception 'Enter the reference number from your payment receipt.' using errcode = '22023';
  end if;

  if p_proof_path is null
    or p_proof_path not like (auth.uid()::text || '/' || b.id::text || '/%')
    or not exists (
      select 1 from storage.objects where bucket_id = 'payment-proofs' and name = p_proof_path
    ) then
    raise exception 'Upload your proof of payment first.' using errcode = '22023';
  end if;

  begin
    insert into public.payments (booking_id, method, amount, provider, reference_number, proof_path)
    values (b.id, 'online', b.total_amount, provider_clean, reference_clean, p_proof_path)
    returning * into result;
  exception
    when unique_violation then
      raise exception 'That reference number was already used.' using errcode = '22023';
  end;

  update public.bookings set payment_status = 'submitted' where id = b.id;

  return result;
end;
$$;

create function public.review_payment(
  p_payment_id uuid,
  p_approve boolean,
  p_reason text default null
)
returns public.payments
language plpgsql
security definer
set search_path = public
as $$
declare
  pay public.payments%rowtype;
  b public.bookings%rowtype;
  reason_clean text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if not public.is_staff() then
    raise exception 'Only staff can review payments.' using errcode = '42501';
  end if;

  select * into pay from public.payments where id = p_payment_id for update;
  if not found then
    raise exception 'Payment not found.' using errcode = '22023';
  end if;

  if pay.status <> 'submitted' then
    raise exception 'This payment was already reviewed.' using errcode = '22023';
  end if;

  select * into b from public.bookings where id = pay.booking_id for update;

  if b.status not in ('pending', 'approved', 'checked_in') then
    raise exception 'This booking is closed.' using errcode = '22023';
  end if;

  if not p_approve and reason_clean is null then
    raise exception 'Give a reason for rejecting the payment.' using errcode = '22023';
  end if;

  update public.payments
  set status = case when p_approve then 'verified'::public.payment_record_status
                    else 'rejected'::public.payment_record_status end,
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      rejection_reason = case when p_approve then null else reason_clean end
  where id = pay.id
  returning * into pay;

  update public.bookings
  set payment_status = case when p_approve then 'paid'::public.payment_status
                            else 'rejected'::public.payment_status end
  where id = b.id;

  return pay;
end;
$$;

create function public.record_onsite_payment(p_booking_id uuid)
returns public.payments
language plpgsql
security definer
set search_path = public
as $$
declare
  b public.bookings%rowtype;
  result public.payments;
begin
  if not public.is_staff() then
    raise exception 'Only staff can record payments.' using errcode = '42501';
  end if;

  select * into b from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Booking not found.' using errcode = '22023';
  end if;

  if b.payment_method <> 'onsite' then
    raise exception 'This booking is paid online.' using errcode = '22023';
  end if;

  if b.status not in ('approved', 'checked_in') then
    raise exception 'Approve the booking before recording a payment.' using errcode = '22023';
  end if;

  if b.payment_status <> 'unpaid' then
    raise exception 'This booking is already marked as paid.' using errcode = '22023';
  end if;

  insert into public.payments (booking_id, method, amount, status, reviewed_by, reviewed_at)
  values (b.id, 'onsite', b.total_amount, 'verified', auth.uid(), now())
  returning * into result;

  update public.bookings set payment_status = 'paid' where id = b.id;

  return result;
end;
$$;

create function public.review_booking(p_booking_id uuid, p_approve boolean)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  b public.bookings%rowtype;
begin
  if not public.is_staff() then
    raise exception 'Only staff can review bookings.' using errcode = '42501';
  end if;

  select * into b from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Booking not found.' using errcode = '22023';
  end if;

  if b.status <> 'pending' then
    raise exception 'This booking was already reviewed.' using errcode = '22023';
  end if;

  if p_approve then
    update public.bookings
    set status = 'approved', approved_at = now(), approved_by = auth.uid()
    where id = b.id
    returning * into b;
  else
    update public.bookings set status = 'rejected' where id = b.id returning * into b;
  end if;

  return b;
end;
$$;

revoke all on function public.submit_payment(uuid, text, text, text) from public, anon;
revoke all on function public.review_payment(uuid, boolean, text) from public, anon;
revoke all on function public.record_onsite_payment(uuid) from public, anon;
revoke all on function public.review_booking(uuid, boolean) from public, anon;
grant execute on function public.submit_payment(uuid, text, text, text) to authenticated;
grant execute on function public.review_payment(uuid, boolean, text) to authenticated;
grant execute on function public.record_onsite_payment(uuid) to authenticated;
grant execute on function public.review_booking(uuid, boolean) to authenticated;
