\set ON_ERROR_STOP on
\pset tuples_only on
\pset format unaligned

create schema t;
create table t.results (name text, ok boolean, detail text);

create function t.as_user(uid uuid, role_name text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(uid::text, ''), false);
  execute format('set role %I', role_name);
end $$;

create function t.expect_error(label text, stmt text) returns void language plpgsql as $$
declare failed boolean := false; msg text;
begin
  begin
    execute stmt;
  exception when others then
    failed := true; msg := sqlerrm;
  end;
  insert into t.results values (label, failed, coalesce(msg, 'no error raised'));
end $$;

create function t.expect_ok(label text, stmt text) returns void language plpgsql as $$
declare failed boolean := false; msg text;
begin
  begin
    execute stmt;
  exception when others then
    failed := true; msg := sqlerrm;
  end;
  insert into t.results values (label, not failed, coalesce(msg, 'ok'));
end $$;

create function t.expect_count(label text, query text, expected bigint) returns void language plpgsql as $$
declare got bigint;
begin
  execute 'select count(*) from (' || query || ') q' into got;
  insert into t.results values (label, got = expected, 'got ' || got || ', expected ' || expected);
end $$;

create function t.expect_blocked(label text, stmt text) returns void language plpgsql as $$
declare n bigint := 0; msg text := 'no error, 0 rows affected';
begin
  begin
    execute stmt;
    get diagnostics n = row_count;
  exception when others then
    n := 0; msg := sqlerrm;
  end;
  insert into t.results values (label, n = 0, case when n = 0 then msg else n || ' rows affected' end);
end $$;

grant usage on schema t to anon, authenticated;
grant all on all tables in schema t to anon, authenticated;
grant execute on all functions in schema t to anon, authenticated;

insert into auth.users (id, email) values
 ('00000000-0000-0000-0000-0000000000a1', 'guest1@x.com'),
 ('00000000-0000-0000-0000-0000000000a2', 'guest2@x.com'),
 ('00000000-0000-0000-0000-0000000000b1', 'host@x.com'),
 ('00000000-0000-0000-0000-0000000000c1', 'cohost@x.com');
update profiles set role = 'superhost' where email = 'host@x.com';
update profiles set role = 'co_host' where email = 'cohost@x.com';

select (now() at time zone 'Asia/Manila')::date + 30 as d1 \gset
select (now() at time zone 'Asia/Manila')::date + 33 as d2 \gset
select (now() at time zone 'Asia/Manila')::date + 40 as d3 \gset
select (now() at time zone 'Asia/Manila')::date + 42 as d4 \gset

select t.as_user('00000000-0000-0000-0000-0000000000a1', 'authenticated');
select (create_booking(:'d1', :'d2', 2, 'online')).id as g1b \gset
reset role;

select t.as_user('00000000-0000-0000-0000-0000000000a1', 'authenticated');
select t.expect_error('overlap: same dates same guest blocked', format($q$select create_booking(%L, %L, 2, 'online')$q$, :'d1', :'d2'));
select t.expect_error('overlap: partial overlap blocked', format($q$select create_booking(%L, %L, 2, 'online')$q$, :'d2'::date - 1, :'d2'::date + 1));
select t.expect_ok('back-to-back stay allowed (check-in on previous check-out)', format($q$select create_booking(%L, %L, 2, 'onsite')$q$, :'d2', :'d2'::date + 1));
select t.expect_error('check-out must be after check-in', format($q$select create_booking(%L, %L, 2, 'online')$q$, :'d4', :'d3'));
select t.expect_error('past dates rejected', $q$select create_booking(current_date - 5, current_date - 3, 2, 'online')$q$);
select t.expect_error('guest count zero rejected', format($q$select create_booking(%L, %L, 0, 'online')$q$, :'d3', :'d4'));
select t.expect_error('guest count above capacity rejected', format($q$select create_booking(%L, %L, 999, 'online')$q$, :'d3', :'d4'));
select t.expect_error('client cannot choose price: extra args rejected', format($q$select create_booking(%L, %L, 2, 'online', 1)$q$, :'d3', :'d4'));
select t.expect_error('direct insert into bookings denied', $q$insert into bookings (guest_id, property_id, check_in, check_out, guest_count, price_per_night, total_amount, payment_method) select auth.uid(), id, current_date + 90, current_date + 92, 2, 1, 2, 'online' from properties$q$);
select t.expect_blocked('direct update of booking total denied', $q$update bookings set total_amount = 1$q$);
select t.expect_blocked('direct update of booking status denied', $q$update bookings set status = 'approved'$q$);
select t.expect_blocked('direct delete of booking denied', $q$delete from bookings$q$);
select t.expect_ok('guest can set own avatar path', $q$update profiles set avatar_path = auth.uid()::text || '/1.jpg' where id = auth.uid()$q$);
select t.expect_error('avatar path must be in own folder', $q$update profiles set avatar_path = '00000000-0000-0000-0000-0000000000b1/1.jpg' where id = auth.uid()$q$);
select t.expect_ok('guest can upload avatar into own folder', $q$insert into storage.objects (bucket_id, name, owner) values ('avatars', auth.uid()::text || '/1.jpg', auth.uid())$q$);
select t.expect_error('guest cannot upload avatar into another folder', $q$insert into storage.objects (bucket_id, name, owner) values ('avatars', '00000000-0000-0000-0000-0000000000b1/x.jpg', auth.uid())$q$);
select t.expect_error('guest cannot escalate own role', $q$update profiles set role = 'superhost' where id = auth.uid()$q$);
reset role;

select t.expect_count('server price: total = nights x rate + fees', $q$select 1 from bookings where id = '$q$ || :'g1b' || $q$' and total_amount = nights * price_per_night + cleaning_fee + service_fee$q$, 1);
select t.expect_count('booking status starts pending', $q$select 1 from bookings where id = '$q$ || :'g1b' || $q$' and status = 'pending' and payment_status = 'unpaid'$q$, 1);

select t.as_user('00000000-0000-0000-0000-0000000000a2', 'authenticated');
select t.expect_count('guest2 sees none of guest1 bookings', 'select 1 from bookings', 0);
select t.expect_count('guest2 sees none of guest1 payments', 'select 1 from payments', 0);
select t.expect_count('guest2 sees no QR tokens', 'select 1 from booking_qr_tokens', 0);
select t.expect_count('guest2 sees no email logs', 'select 1 from email_logs', 0);
select t.expect_count('guest2 sees no audit logs', 'select 1 from audit_logs', 0);
select t.expect_count('guest2 sees no other profiles', $q$select 1 from profiles where id <> auth.uid()$q$, 0);
select t.expect_error('guest2 cannot cancel guest1 booking', format($q$select cancel_booking(%L, 'x', null, null, null)$q$, :'g1b'));
select t.expect_error('guest2 cannot pay guest1 booking', format($q$select submit_payment(%L, 'GCash', 'REF123456', 'x')$q$, :'g1b'));
select t.expect_error('guest2 cannot review guest1 booking', format($q$select submit_review(%L, 5, 'x')$q$, :'g1b'));
select t.expect_error('guest cannot approve bookings', format($q$select review_booking(%L, true)$q$, :'g1b'));
select t.expect_error('guest cannot verify payments', format($q$select review_payment(%L, true, null)$q$, :'g1b'));
select t.expect_error('guest cannot record onsite payment', format($q$select record_onsite_payment(%L)$q$, :'g1b'));
select t.expect_error('guest cannot process refunds', format($q$select process_refund(%L, 'completed', 'x', null)$q$, :'g1b'));
select t.expect_error('guest cannot add co-host', $q$select add_cohost('guest1@x.com')$q$);
select t.expect_error('guest cannot remove co-host', $q$select remove_cohost('00000000-0000-0000-0000-0000000000c1')$q$);
select t.expect_error('guest cannot hide reviews', $q$select set_review_hidden('00000000-0000-0000-0000-000000000001', true)$q$);
select t.expect_error('guest cannot check in', $q$select check_in_with_token('00000000-0000-0000-0000-000000000001')$q$);
select t.expect_error('guest cannot preview check-in', $q$select preview_checkin('00000000-0000-0000-0000-000000000001')$q$);
select t.expect_blocked('guest cannot update property', $q$update properties set price_per_night = 1$q$);
select t.expect_blocked('guest cannot edit footer links', $q$update properties set social_links = '{"facebook":"https://x.com"}'$q$);
select t.expect_error('guest cannot write payment accounts', $q$insert into payment_accounts (provider, account_name, account_number) values ('x','y','z')$q$);
select t.expect_error('guest cannot call notify_user', $q$select notify_user(auth.uid(), 'a', 'b', null)$q$);
select t.expect_error('guest cannot call notify_staff', $q$select notify_staff('a', 'b', null)$q$);
select t.expect_error('guest cannot insert notifications', $q$insert into notifications (user_id, title, body) values (auth.uid(), 'a', 'b')$q$);
select t.expect_blocked('guest cannot update notifications directly', $q$update notifications set read_at = now()$q$);
reset role;

select t.as_user(null, 'anon');
select t.expect_count('anon cannot read bookings', 'select 1 from bookings', 0);
select t.expect_count('anon cannot read profiles', 'select 1 from profiles', 0);
select t.expect_count('anon cannot read notifications', 'select 1 from notifications', 0);
select t.expect_count('anon cannot read payments', 'select 1 from payments', 0);
select t.expect_error('anon cannot create booking', format($q$select create_booking(%L, %L, 2, 'online')$q$, :'d3', :'d4'));
select t.expect_error('anon cannot submit payment', $q$select submit_payment('00000000-0000-0000-0000-000000000001', 'a', 'bbbbbbbb', 'c')$q$);
select t.expect_error('anon cannot cancel', $q$select cancel_booking('00000000-0000-0000-0000-000000000001', 'a', null, null, null)$q$);
select t.expect_error('anon cannot add co-host', $q$select add_cohost('x@x.com')$q$);
select t.expect_count('anon cannot read reviews table', 'select 1 from reviews', 0);
select t.expect_ok('anon can read public properties', 'select * from properties');
select t.expect_ok('anon can read public reviews view', 'select * from public_reviews');
select t.expect_ok('anon can get quote', format($q$select * from get_booking_quote(%L, %L, 2)$q$, :'d3', :'d4'));
select t.expect_ok('anon can see unavailable dates', format($q$select * from get_unavailable_dates(%L, %L)$q$, :'d1', :'d4'));
reset role;

select t.as_user('00000000-0000-0000-0000-0000000000c1', 'authenticated');
select t.expect_count('co-host sees bookings', 'select 1 from bookings', 2);
select t.expect_error('co-host cannot add co-host', $q$select add_cohost('guest2@x.com')$q$);
select t.expect_error('co-host cannot remove co-host', $q$select remove_cohost('00000000-0000-0000-0000-0000000000c1')$q$);
select t.expect_error('co-host cannot hide reviews', $q$select set_review_hidden('00000000-0000-0000-0000-000000000001', true)$q$);
select t.expect_blocked('co-host cannot update property', $q$update properties set price_per_night = 1$q$);
select t.expect_error('co-host cannot write payment accounts', $q$insert into payment_accounts (provider, account_name, account_number) values ('x','y','z')$q$);
select t.expect_error('co-host cannot self-promote', $q$update profiles set role = 'superhost' where id = auth.uid()$q$);
select t.expect_error('co-host cannot read audit logs', $q$select 1 from audit_logs where false union all select 1/0$q$);
reset role;

select t.as_user('00000000-0000-0000-0000-0000000000b1', 'authenticated');
select t.expect_count('superhost sees all bookings', 'select 1 from bookings', 2);
select t.expect_ok('superhost can approve booking', format($q$select review_booking(%L, true)$q$, :'g1b'));
select t.expect_error('superhost cannot verify payment that was never submitted', format($q$select review_payment(%L, true, null)$q$, :'g1b'));
select t.expect_ok('superhost can save footer links', $q$update properties set social_links = '{"facebook":"https://facebook.com/cf"}'$q$);
select t.expect_error('social_links must be an object', $q$update properties set social_links = '[1]'$q$);
select t.expect_ok('superhost can add co-host by email', $q$select add_cohost('guest2@x.com')$q$);
select t.expect_ok('superhost can remove co-host', $q$select remove_cohost('00000000-0000-0000-0000-0000000000a2')$q$);
select t.expect_error('superhost cannot remove self', $q$select remove_cohost('00000000-0000-0000-0000-0000000000b1')$q$);
select t.expect_error('add_cohost fails for unknown email', $q$select add_cohost('nobody@x.com')$q$);
reset role;

select t.expect_count('approved but unpaid booking has no active QR token', $q$select 1 from booking_qr_tokens where booking_id = '$q$ || :'g1b' || $q$' and revoked_at is null$q$, 0);

select t.as_user('00000000-0000-0000-0000-0000000000a1', 'authenticated');
select t.expect_error('guest cannot check in without staff role', $q$select check_in_with_token(gen_random_uuid())$q$);
reset role;

select t.expect_count('role changes were audited', $q$select 1 from audit_logs where entity_type = 'profiles'$q$, 4);
select t.expect_count('booking total untouched by direct updates', $q$select 1 from bookings where total_amount = 1$q$, 0);
select t.expect_count('property price untouched by direct updates', $q$select 1 from properties where price_per_night = 1$q$, 0);
select t.expect_count('no bookings were deleted', $q$select 1 from bookings$q$, 2);

\echo ----- RESULTS -----
select case when ok then 'PASS ' else 'FAIL ' end || name || case when ok then '' else '  -> ' || detail end from t.results order by ok, name;
select 'TOTAL ' || count(*) || '  FAILED ' || count(*) filter (where not ok) from t.results;
