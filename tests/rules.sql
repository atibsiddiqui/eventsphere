-- Tries the things an attacker or a careless user would try. Any surprise stops the script.
\set ON_ERROR_STOP on
\set QUIET on
\o /dev/null

create function expect_refused(q text, because text) returns void language plpgsql as $$
begin
  execute q;
  raise exception 'TEST FAILED (was allowed): %', q;
exception when others then
  if sqlerrm like 'TEST FAILED%' then raise; end if;
  if position(because in sqlerrm) = 0 then raise exception 'TEST FAILED (wrong reason) for %: %', q, sqlerrm; end if;
end $$;
create function expect(ok boolean, what text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'TEST FAILED: %', what; end if;
  raise notice 'ok  %', what;
end $$;

insert into auth.users(id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test.in', '{"full_name":"Admin"}'),
  ('00000000-0000-0000-0000-00000000000b', 'org@test.in', '{"full_name":"Organizer"}'),
  ('00000000-0000-0000-0000-00000000000c', 'asha@test.in', '{"full_name":"Asha Verma"}'),
  ('00000000-0000-0000-0000-00000000000d', 'ravi@test.in', '{"full_name":"Ravi Singh"}');
update profiles set role = 'admin' where email = 'admin@test.in';
update profiles set role = 'organizer' where email = 'org@test.in';

\set admin '{"sub":"00000000-0000-0000-0000-00000000000a"}'
\set org '{"sub":"00000000-0000-0000-0000-00000000000b"}'
\set asha '{"sub":"00000000-0000-0000-0000-00000000000c"}'
\set ravi '{"sub":"00000000-0000-0000-0000-00000000000d"}'

-- organizer creates a paid event and tries to approve it
set role authenticated;
select set_config('request.jwt.claims', :'org', false);
insert into events(id, owner_id, slug, title, category, venue, city, starts_at, ends_at, fee, capacity, payment_qr_path, approval)
values ('00000000-0000-0000-0000-0000000000e1', auth.uid(), 'rules-test', 'Rules Test', 'Music', 'Hall', 'City',
        now() + interval '10 days', now() + interval '11 days', 100, 2, 'qr.png', 'approved');
update events set approval = 'approved', is_featured = true where slug = 'rules-test';
select expect(approval = 'pending' and not is_featured, 'organizer cannot approve or feature own event') from events where slug = 'rules-test';

select set_config('request.jwt.claims', :'asha', false);
select expect(count(*) = 0, 'unapproved event is invisible to others') from events where slug = 'rules-test';
select expect_refused($$insert into registrations(event_id, full_name, email, phone) values ('00000000-0000-0000-0000-0000000000e1','Asha','a@b.in','9999999999')$$, 'Registration is closed');
select expect_refused($$update profiles set role = 'admin' where id = auth.uid()$$, 'permission denied');

select set_config('request.jwt.claims', :'admin', false);
update events set approval = 'approved' where slug = 'rules-test';

select set_config('request.jwt.claims', :'asha', false);
select expect_refused($$insert into registrations(event_id, full_name, email, phone, status) values ('00000000-0000-0000-0000-0000000000e1','Asha','a@b.in','9999999999','confirmed')$$, 'permission denied');
select expect_refused($$insert into registrations(event_id, full_name, email, phone, proof_path) values ('00000000-0000-0000-0000-0000000000e1','Asha','a@b.in','9999999999', auth.uid() || '/a.png')$$, 'UPI reference');
insert into registrations(event_id, full_name, email, phone, proof_path, payment_ref)
  values ('00000000-0000-0000-0000-0000000000e1', 'Asha Verma', 'a@b.in', '9999999999', auth.uid() || '/a.png', '111111111111');
update registrations set status = 'confirmed';
select expect(status = 'pending', 'attendee cannot approve own payment') from registrations;
select expect_refused($$delete from registrations$$, 'permission denied');
select expect_refused($$insert into reviews(event_id, stars) values ('00000000-0000-0000-0000-0000000000e1', 5)$$, 'Only people who attended');
select expect_refused($$select cancel_booking(id) from registrations$$, 'Only free bookings');
select expect_refused($$select * from payment_orders$$, 'permission denied');
select expect_refused($$select confirm_online_booking('order_x', 'pay_x')$$, 'permission denied');

select set_config('request.jwt.claims', :'ravi', false);
select expect(count(*) = 0, 'others cannot see my booking') from registrations;
select expect_refused($$insert into registrations(event_id, full_name, email, phone, proof_path, payment_ref) values ('00000000-0000-0000-0000-0000000000e1','Ravi','r@b.in','9999999999', auth.uid() || '/r.png','111111111111')$$, 'payment_ref');
select expect((check_in(gen_random_uuid()) ->> 'ok') = 'false', 'attendee cannot check anyone in');

select set_config('request.jwt.claims', :'org', false);
select expect_refused($$delete from events where slug = 'rules-test'$$, 'People have paid');
update registrations set status = 'confirmed';
select expect((check_in(ticket_code, gen_random_uuid()) ->> 'message') like '%wrong event%', 'gate refuses a ticket for another event') from registrations;
select expect((check_in(ticket_code, event_id) ->> 'ok') = 'true', 'gate accepts the right ticket once') from registrations;
select expect((check_in(ticket_code, event_id) ->> 'ok') = 'false', 'the same ticket cannot enter twice') from registrations;

select set_config('request.jwt.claims', :'asha', false);
insert into reviews(event_id, stars, comment) values ('00000000-0000-0000-0000-0000000000e1', 4, 'Good night');
select expect(author = 'Asha', 'review shows only the first name') from reviews;
reset role;

-- the payment server: books once, refunds when full
insert into payment_orders(order_id, event_id, user_id, full_name, email, phone, amount)
  values ('order_1', '00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-00000000000d', 'Ravi Singh', 'r@b.in', '9999999999', 10000),
         ('order_2', '00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-00000000000d', 'Ravi Singh', 'r@b.in', '9999999999', 10000);
set role service_role;
select set_config('request.jwt.claims', '', false);
select expect(confirm_online_booking('order_1', 'pay_1') = 'booked', 'a verified online payment gives a ticket');
select expect(confirm_online_booking('order_1', 'pay_1') = 'booked', 'repeating it does not book twice');
select expect(confirm_online_booking('order_2', 'pay_2') = 'refund_due', 'paying twice is marked for refund');
reset role;
select expect(count(*) = 2, 'exactly two seats are taken') from registrations;

set role anon;
select expect_refused($$select * from registrations$$, 'permission denied');
reset role;
\echo ALL RULE TESTS PASSED
