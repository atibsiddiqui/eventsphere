-- EventSphere upgrade. Run AFTER setup.sql: Supabase > SQL Editor > New query > paste all of this > Run.
-- Safe to run again. It keeps your accounts, events and bookings.

begin;

-- 1. UPI reference number for paid bookings. One payment can pay for only one live booking.
alter table registrations add column if not exists payment_ref text;
alter table registrations drop constraint if exists registrations_payment_ref_check;
alter table registrations add constraint registrations_payment_ref_check check (payment_ref ~ '^[0-9]{12}$');
create unique index if not exists registrations_payment_ref_key on registrations (payment_ref) where status <> 'rejected';
grant insert (payment_ref) on registrations to authenticated;
-- Bookings are rejected, never deleted, from the website
revoke delete on registrations from authenticated;
alter table registrations add column if not exists payment_id text; -- set for online (Razorpay) payments

create or replace function prepare_registration() returns trigger language plpgsql security definer set search_path = public as $$
declare ev events;
begin
  if auth.uid() is null then return new; end if;  -- payment server or SQL editor
  select * into ev from events where id = new.event_id for update;
  if not found or not ev.is_published or ev.approval <> 'approved' or ev.starts_at <= now() then
    raise exception 'Registration is closed for this event';
  end if;
  if (select count(*) from registrations where event_id = ev.id and status <> 'rejected') >= ev.capacity then
    raise exception 'This event is sold out';
  end if;
  if cardinality(ev.rules) > 0 and not new.accepted_rules then
    raise exception 'Please accept the rules and regulations';
  end if;
  if ev.fee > 0 then
    if ev.payment_qr_path is null then raise exception 'The organizer has not opened payments yet'; end if;
    if new.proof_path is null or new.proof_path not like auth.uid()::text || '/%' then
      raise exception 'Payment screenshot is required';
    end if;
    if new.payment_ref is null then raise exception 'Enter the 12-digit UPI reference number of your payment'; end if;
  else
    new.proof_path := null;
    new.payment_ref := null;
  end if;
  new.payment_id := null;
  new.user_id := auth.uid();
  new.status := case when ev.fee > 0 then 'pending' else 'confirmed' end;
  new.ticket_code := gen_random_uuid();
  new.checked_in_at := null;
  new.created_at := now();
  return new;
end $$;

-- 2. A rejected payment can be sent again (before, that person could never book)
create or replace function resubmit_payment(reg_id uuid, ref text, proof text) returns void
language plpgsql security definer set search_path = public as $$
declare r registrations; ev events;
begin
  select * into r from registrations where id = reg_id and user_id = auth.uid() and status = 'rejected';
  if not found then raise exception 'Only your own rejected booking can be sent again'; end if;
  select * into ev from events where id = r.event_id for update;
  if not ev.is_published or ev.approval <> 'approved' or ev.starts_at <= now() then
    raise exception 'Registration is closed for this event';
  end if;
  if (select count(*) from registrations where event_id = ev.id and status <> 'rejected') >= ev.capacity then
    raise exception 'This event is sold out';
  end if;
  if ev.fee = 0 or r.payment_id is not null then raise exception 'Contact the event incharge about this booking'; end if;
  if proof is null or proof not like auth.uid()::text || '/%' then raise exception 'Payment screenshot is required'; end if;
  if ref is null then raise exception 'Enter the 12-digit UPI reference number of your payment'; end if;
  update registrations set status = 'pending', payment_ref = ref, proof_path = proof
    where id = r.id and status = 'rejected';
  if not found then raise exception 'This booking was already updated. Refresh the page.'; end if;
end $$;
revoke execute on function resubmit_payment(uuid, text, text) from public, anon;
grant execute on function resubmit_payment(uuid, text, text) to authenticated;

-- 3. Gate check-in knows which event the gate is for
drop function if exists check_in(uuid);
create or replace function check_in(code uuid, eid uuid default null) returns json language plpgsql security definer set search_path = public as $$
declare r registrations; event_title text;
begin
  select * into r from registrations where ticket_code = code for update;
  if not found or not can_manage(r.event_id) then
    return json_build_object('ok', false, 'message', 'Ticket not found for your events');
  end if;
  if eid is not null and r.event_id <> eid then
    select e.title into event_title from events e where e.id = r.event_id;
    return json_build_object('ok', false, 'message', r.full_name || ': wrong event. This ticket is for ' || event_title);
  end if;
  if r.status <> 'confirmed' then
    return json_build_object('ok', false, 'message', r.full_name || ': ticket is ' || r.status);
  end if;
  if r.checked_in_at is not null then
    return json_build_object('ok', false, 'message', r.full_name || ' already checked in');
  end if;
  update registrations set checked_in_at = now() where id = r.id;
  return json_build_object('ok', true, 'message', 'Welcome, ' || r.full_name);
end $$;

-- 4. Organizers cannot delete an event that people have paid for
create or replace function guard_event_delete() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not is_admin() and exists(
    select 1 from registrations where event_id = old.id and status <> 'rejected' and (proof_path is not null or payment_id is not null)) then
    raise exception 'People have paid for this event. Untick Published to hide it, or ask an admin to delete it.';
  end if;
  return old;
end $$;
drop trigger if exists guard_event_delete on events;
create trigger guard_event_delete before delete on events for each row execute function guard_event_delete();

-- 5. Winners, shown on the event page and printed on certificates
alter table events add column if not exists winners jsonb not null default '[]';
alter table events drop constraint if exists events_winners_check;
alter table events add constraint events_winners_check
  check (jsonb_typeof(winners) = 'array' and jsonb_array_length(winners) <= 10 and length(winners::text) <= 3000);

-- Same approval rule as before; adding winners does not send the event back for review
create or replace function guard_event() returns trigger language plpgsql security definer set search_path = public as $$
declare skip text[] := array['is_published','capacity','approval','review_note','is_featured','organization_id','owner_id','updated_at','winners'];
begin
  new.updated_at := clock_timestamp();
  if auth.uid() is null then return new; end if;  -- SQL editor
  if is_admin() then
    if tg_op = 'INSERT' then new.approval := 'approved'; end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.approval := 'pending'; new.review_note := ''; new.is_featured := false;
    new.organization_id := (select id from organizations where owner_id = auth.uid());
  else
    new.owner_id := old.owner_id; new.organization_id := old.organization_id; new.is_featured := old.is_featured;
    if (to_jsonb(new) - skip) is distinct from (to_jsonb(old) - skip) then
      new.approval := 'pending'; new.review_note := '';
    else
      new.approval := old.approval; new.review_note := old.review_note;
    end if;
  end if;
  return new;
end $$;

-- 6. Online payments (used only when the Razorpay keys are set on the website's server)
create table if not exists payment_orders (
  order_id text primary key,
  event_id uuid not null references events(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 100),
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text not null check (phone ~ '^[0-9+ ()-]{7,20}$'),
  amount int not null check (amount > 0),
  payment_id text,
  state text not null default 'created' check (state in ('created','booked','refund_due','refunded')),
  created_at timestamptz not null default now()
);
alter table payment_orders enable row level security;
revoke all on payment_orders from anon, authenticated;
grant select, insert, update on payment_orders to service_role;

-- May this person start paying? Returns the amount in paise.
create or replace function online_booking_amount(uid uuid, eid uuid, accepted boolean) returns int
language plpgsql security definer set search_path = public as $$
declare ev events;
begin
  select * into ev from events where id = eid;
  if not found or not ev.is_published or ev.approval <> 'approved' or ev.starts_at <= now() then
    raise exception 'Registration is closed for this event';
  end if;
  if ev.fee = 0 then raise exception 'This event is free'; end if;
  if exists(select 1 from registrations where event_id = eid and user_id = uid and status <> 'rejected') then
    raise exception 'You already have a booking for this event';
  end if;
  if (select count(*) from registrations where event_id = eid and status <> 'rejected') >= ev.capacity then
    raise exception 'This event is sold out';
  end if;
  if cardinality(ev.rules) > 0 and not accepted then raise exception 'Please accept the rules and regulations'; end if;
  return ev.fee * 100;
end $$;

-- Called by the server after Razorpay says the money arrived. Safe to call twice.
create or replace function confirm_online_booking(ref text, pay text) returns text
language plpgsql security definer set search_path = public as $$
declare o payment_orders; ev events; r registrations;
begin
  select * into o from payment_orders where order_id = ref for update;
  if not found then raise exception 'Unknown payment order'; end if;
  if o.state <> 'created' then return o.state; end if;
  select * into ev from events where id = o.event_id for update;
  select * into r from registrations where event_id = o.event_id and user_id = o.user_id;
  -- paid twice, or the last seat went while this person was paying: give the money back
  if r.status = 'confirmed' or ((r.id is null or r.status = 'rejected') and
     (select count(*) from registrations where event_id = ev.id and status <> 'rejected') >= ev.capacity) then
    update payment_orders set state = 'refund_due', payment_id = pay where order_id = ref;
    return 'refund_due';
  end if;
  insert into registrations (event_id, user_id, full_name, email, phone, accepted_rules, status, payment_id)
    values (o.event_id, o.user_id, o.full_name, o.email, o.phone, true, 'confirmed', pay)
    on conflict (event_id, user_id) do update set status = 'confirmed', payment_id = excluded.payment_id, payment_ref = null, proof_path = null;
  update payment_orders set state = 'booked', payment_id = pay where order_id = ref;
  return 'booked';
end $$;
revoke execute on function online_booking_amount(uuid, uuid, boolean), confirm_online_booking(text, text) from public, anon, authenticated;
grant execute on function online_booking_amount(uuid, uuid, boolean), confirm_online_booking(text, text) to service_role;

-- 7. Cancel a free booking (the seat opens up again)
create or replace function cancel_booking(reg_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from registrations r using events e
    where r.id = reg_id and r.user_id = auth.uid() and e.id = r.event_id and e.starts_at > now()
      and r.status <> 'rejected' and r.checked_in_at is null and r.proof_path is null and r.payment_id is null;
  if not found then
    raise exception 'Only free bookings can be cancelled here, before the event starts. Otherwise contact the event incharge.';
  end if;
end $$;
revoke execute on function cancel_booking(uuid) from public, anon;
grant execute on function cancel_booking(uuid) to authenticated;

-- A rejected booking cannot be approved again if the event has filled up meanwhile
create or replace function guard_booking_update() returns trigger language plpgsql security definer set search_path = public as $$
declare seats int;
begin
  if old.status = 'rejected' and new.status <> 'rejected' then
    select capacity into seats from events where id = new.event_id for update;
    if (select count(*) from registrations where event_id = new.event_id and status <> 'rejected') >= seats then
      raise exception 'This event is sold out';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_booking_update on registrations;
create trigger guard_booking_update before update on registrations for each row execute function guard_booking_update();

-- 8. Reviews, only from people whose attendance was marked
create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  author text not null default '',
  stars int not null check (stars between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);
create or replace function prepare_review() returns trigger language plpgsql security definer set search_path = public as $$
declare who text;
begin
  select full_name into who from registrations
    where event_id = new.event_id and user_id = auth.uid() and checked_in_at is not null;
  if not found then raise exception 'Only people who attended can review this event'; end if;
  new.user_id := auth.uid();
  new.author := left(split_part(btrim(who), ' ', 1), 40); -- first name only
  new.created_at := now();
  return new;
end $$;
drop trigger if exists prepare_review on reviews;
create trigger prepare_review before insert on reviews for each row execute function prepare_review();
alter table reviews enable row level security;
revoke all on reviews from anon, authenticated;
grant select on reviews to anon, authenticated;
grant insert (event_id, stars, comment) on reviews to authenticated;
grant delete on reviews to authenticated;
drop policy if exists "public reviews" on reviews;
create policy "public reviews" on reviews for select using (true);
drop policy if exists "review self" on reviews;
create policy "review self" on reviews for insert with check (user_id = auth.uid());
-- only the admin can remove one, so organizers cannot hide bad reviews
drop policy if exists "admin removes reviews" on reviews;
create policy "admin removes reviews" on reviews for delete using (is_admin());

-- 9. Spam limits
update organizer_applications a set status = 'rejected' where status = 'pending' and exists (
  select 1 from organizer_applications b where b.user_id = a.user_id and b.status = 'pending' and (b.created_at, b.id) > (a.created_at, a.id));
create unique index if not exists organizer_applications_one_pending on organizer_applications (user_id) where status = 'pending';

create or replace function limit_inquiries() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from sponsor_inquiries where lower(email) = lower(new.email) and created_at > now() - interval '1 day') >= 3
     or (select count(*) from sponsor_inquiries where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Too many inquiries right now. Please try again later.';
  end if;
  return new;
end $$;
drop trigger if exists limit_inquiries on sponsor_inquiries;
create trigger limit_inquiries before insert on sponsor_inquiries for each row execute function limit_inquiries();

drop policy if exists "volunteer self" on volunteers;
create policy "volunteer self" on volunteers for insert with check (
  user_id = auth.uid() and exists(select 1 from events e where e.id = event_id and e.is_published and e.approval = 'approved'));

commit;

notify pgrst, 'reload schema';
