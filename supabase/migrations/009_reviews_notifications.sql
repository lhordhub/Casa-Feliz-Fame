alter table public.reviews add column is_hidden boolean not null default false;

create or replace view public.public_reviews as
select
  r.id,
  r.property_id,
  r.rating,
  r.comment,
  r.created_at,
  coalesce(nullif(split_part(p.full_name, ' ', 1), ''), 'Guest') as reviewer_name
from public.reviews r
join public.profiles p on p.id = r.guest_id
where not r.is_hidden;

grant select on public.public_reviews to anon, authenticated;

create function public.submit_review(p_booking_id uuid, p_rating integer, p_comment text default null)
returns public.reviews
language plpgsql
security definer
set search_path = public
as $$
declare
  b public.bookings%rowtype;
  comment_clean text := nullif(btrim(coalesce(p_comment, '')), '');
  result public.reviews;
begin
  if auth.uid() is null
    or not exists (select 1 from public.profiles where id = auth.uid() and is_active) then
    raise exception 'Please sign in to continue.' using errcode = '42501';
  end if;

  select * into b from public.bookings where id = p_booking_id;
  if not found or b.guest_id <> auth.uid() then
    raise exception 'Booking not found.' using errcode = '42501';
  end if;

  if b.status <> 'completed' then
    raise exception 'You can review a stay after you have checked out.' using errcode = '22023';
  end if;

  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Choose a rating from 1 to 5.' using errcode = '22023';
  end if;

  if comment_clean is not null and length(comment_clean) > 1000 then
    raise exception 'Keep your review under 1000 characters.' using errcode = '22023';
  end if;

  begin
    insert into public.reviews (booking_id, guest_id, property_id, rating, comment)
    values (b.id, b.guest_id, b.property_id, p_rating, comment_clean)
    returning * into result;
  exception
    when unique_violation then
      raise exception 'You already reviewed this stay.' using errcode = '22023';
  end;

  return result;
end;
$$;

create function public.set_review_hidden(p_review_id uuid, p_hidden boolean)
returns public.reviews
language plpgsql
security definer
set search_path = public
as $$
declare
  result public.reviews;
begin
  if not public.is_superhost() then
    raise exception 'Only the Superhost can moderate reviews.' using errcode = '42501';
  end if;

  update public.reviews set is_hidden = p_hidden where id = p_review_id returning * into result;
  if not found then
    raise exception 'Review not found.' using errcode = '22023';
  end if;

  return result;
end;
$$;

revoke all on function public.submit_review(uuid, integer, text) from public, anon;
revoke all on function public.set_review_hidden(uuid, boolean) from public, anon;
grant execute on function public.submit_review(uuid, integer, text) to authenticated;
grant execute on function public.set_review_hidden(uuid, boolean) to authenticated;

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text not null default '',
  link text,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index notifications_user_idx on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;

create policy notifications_select_own on public.notifications
  for select to authenticated using (user_id = auth.uid());

create function public.notify_user(p_user uuid, p_title text, p_body text, p_link text)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.notifications (user_id, title, body, link) values (p_user, p_title, p_body, p_link);
$$;

create function public.notify_staff(p_title text, p_body text, p_path text)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.notifications (user_id, title, body, link)
  select id, p_title, p_body,
    case when role = 'superhost' then '/superhost/' || p_path else '/cohost/' || p_path end
  from public.profiles
  where role in ('superhost', 'co_host') and is_active;
$$;

revoke all on function public.notify_user(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.notify_staff(text, text, text) from public, anon, authenticated;

create function public.bookings_notify()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  guest_link text := '/guest/bookings/' || new.id::text;
  summary text := new.reference || ', ' || to_char(new.check_in, 'Mon DD') || ' to ' || to_char(new.check_out, 'Mon DD, YYYY');
begin
  if tg_op = 'INSERT' then
    perform public.notify_staff('New booking request', summary, 'bookings');
    return null;
  end if;

  if new.status is distinct from old.status then
    if new.status = 'approved' then
      perform public.notify_user(new.guest_id, 'Booking approved', summary, guest_link);
    elsif new.status = 'rejected' then
      perform public.notify_user(new.guest_id, 'Booking not accepted', summary, guest_link);
    elsif new.status = 'cancelled' then
      perform public.notify_staff('Booking cancelled', summary, 'bookings');
    elsif new.status = 'checked_in' then
      perform public.notify_user(new.guest_id, 'You are checked in', 'Enjoy your stay. ' || summary, guest_link);
    elsif new.status = 'completed' then
      perform public.notify_user(new.guest_id, 'How was your stay?', 'Leave a review for ' || new.reference, guest_link);
    end if;
  end if;

  if new.payment_status is distinct from old.payment_status then
    if new.payment_status = 'submitted' then
      perform public.notify_staff('Payment proof to verify', summary, 'bookings');
    elsif new.payment_status = 'paid' then
      perform public.notify_user(new.guest_id, 'Payment confirmed', summary, guest_link);
    elsif new.payment_status = 'rejected' then
      perform public.notify_user(new.guest_id, 'Payment proof not accepted', 'Please upload a new proof. ' || new.reference, guest_link);
    end if;
  end if;

  return null;
end;
$$;

create trigger bookings_notify_trg
after insert or update of status, payment_status on public.bookings
for each row execute function public.bookings_notify();

create function public.refunds_notify()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  owner uuid;
  ref text;
begin
  select guest_id, reference into owner, ref from public.bookings where id = new.booking_id;

  if tg_op = 'INSERT' then
    perform public.notify_staff('Refund requested', ref, 'bookings');
    return null;
  end if;

  if new.status is distinct from old.status then
    if new.status = 'processing' then
      perform public.notify_user(owner, 'Refund is being processed', ref, '/guest/bookings/' || new.booking_id::text);
    elsif new.status = 'completed' then
      perform public.notify_user(owner, 'Refund sent', ref, '/guest/bookings/' || new.booking_id::text);
    elsif new.status = 'declined' then
      perform public.notify_user(owner, 'Refund not issued', ref, '/guest/bookings/' || new.booking_id::text);
    end if;
  end if;

  return null;
end;
$$;

create trigger refunds_notify_trg
after insert or update of status on public.refund_requests
for each row execute function public.refunds_notify();

create function public.mark_notifications_read(p_ids uuid[])
returns void
language sql
security definer
set search_path = public
as $$
  update public.notifications set read_at = now()
  where user_id = auth.uid() and read_at is null and id = any (p_ids);
$$;

create function public.mark_all_notifications_read()
returns void
language sql
security definer
set search_path = public
as $$
  update public.notifications set read_at = now() where user_id = auth.uid() and read_at is null;
$$;

revoke all on function public.mark_notifications_read(uuid[]) from public, anon;
revoke all on function public.mark_all_notifications_read() from public, anon;
grant execute on function public.mark_notifications_read(uuid[]) to authenticated;
grant execute on function public.mark_all_notifications_read() to authenticated;
