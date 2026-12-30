-- EventSphere database. Run this whole file ONCE in Supabase: SQL Editor > New query > Run.
-- It needs a project without these tables (a new project is simplest).

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  full_name text not null default '' check (char_length(full_name) <= 100),
  role text not null default 'attendee' check (role in ('attendee','organizer','admin'))
);

create table organizations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid unique references profiles(id) on delete set null,
  name text not null unique check (char_length(name) <= 100),
  type text not null check (type in ('College','College Fest','City','Club')),
  city text not null check (char_length(city) <= 80),
  about text not null default '' check (char_length(about) <= 2000)
);

create table events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references profiles(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,80}$'),
  title text not null check (char_length(title) between 3 and 120),
  category text not null check (category in ('Stand-up','Music','Hackathon','Coding','Marathon','Cultural','Gaming','Conference','Wedding','Meetup')),
  tagline text not null default '' check (char_length(tagline) <= 160),
  description text not null default '' check (char_length(description) <= 4000),
  venue text not null, city text not null,
  starts_at timestamptz not null, ends_at timestamptz not null,
  fee int not null default 0 check (fee between 0 and 100000),
  capacity int not null default 100 check (capacity between 1 and 1000000),
  payment_qr_path text,
  incharge_name text not null default 'Event desk',
  incharge_phone text not null default '',
  incharge_email text not null default '',
  volunteer_info text not null default 'Join the crew: help with entry, guidance and stage support.',
  instructions text[] not null default '{}',
  agenda jsonb not null default '[]',
  prizes jsonb not null default '[]' check (jsonb_typeof(prizes) = 'array' and jsonb_array_length(prizes) <= 10),
  team jsonb not null default '[]' check (jsonb_typeof(team) = 'array' and jsonb_array_length(team) <= 20),
  rules text[] not null default '{}',
  logo_path text,
  cover_path text,
  lineup jsonb not null default '[]' check (jsonb_typeof(lineup) = 'array' and jsonb_array_length(lineup) <= 9),
  is_featured boolean not null default false,
  is_published boolean not null default true,
  organization_id uuid references organizations(id) on delete set null,
  approval text not null default 'pending' check (approval in ('pending','approved','rejected')),
  review_note text not null default '' check (char_length(review_note) <= 500),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 100),
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text not null check (phone ~ '^[0-9+ ()-]{7,20}$'),
  ticket_code uuid not null unique default gen_random_uuid(),
  proof_path text,
  status text not null default 'pending' check (status in ('pending','confirmed','rejected')),
  checked_in_at timestamptz,
  accepted_rules boolean not null default false,
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);

create table volunteers (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 100),
  phone text not null check (phone ~ '^[0-9+ ()-]{7,20}$'),
  availability text not null check (char_length(availability) <= 200),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  duty text not null default '' check (char_length(duty) <= 100),
  attended_at timestamptz,
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);

create table sponsor_inquiries (
  id uuid primary key default gen_random_uuid(),
  company text not null check (char_length(company) <= 200),
  contact_name text not null check (char_length(contact_name) <= 100),
  email text not null check (char_length(email) <= 200),
  phone text check (char_length(phone) <= 30),
  tier text not null check (tier in ('Bronze','Silver','Gold')),
  message text check (char_length(message) <= 2000),
  created_at timestamptz not null default now()
);

create table organizer_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  org_name text not null check (char_length(org_name) <= 100),
  org_type text not null check (org_type in ('College','College Fest','City','Club')),
  city text not null check (char_length(city) <= 80),
  phone text not null check (char_length(phone) <= 30),
  details text not null check (char_length(details) <= 2000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

-- Helpers
create function is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from profiles where id = auth.uid() and role = 'admin') $$;

create function can_manage(eid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select is_admin() or exists(
     select 1 from events e join profiles p on p.id = e.owner_id
     where e.id = eid and p.id = auth.uid() and p.role = 'organizer') $$;

create function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name)
  values (new.id, coalesce(new.email,''), left(coalesce(new.raw_user_meta_data->>'full_name',''),100));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();
-- Accounts created before this file was run
insert into profiles (id, email) select id, coalesce(email,'') from auth.users on conflict do nothing;

-- Every event needs admin approval. An organizer who changes it sends it back for review.
create function guard_event() returns trigger language plpgsql security definer set search_path = public as $$
declare skip text[] := array['is_published','capacity','approval','review_note','is_featured','organization_id','owner_id','updated_at'];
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
create trigger guard_event before insert or update on events for each row execute function guard_event();

-- Ticket holders keep seeing their event even while it is under review
create function has_ticket(eid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from registrations where event_id = eid and user_id = auth.uid()) $$;

-- Status, ticket code and capacity are decided by the database, never by the browser
create function prepare_registration() returns trigger language plpgsql security definer set search_path = public as $$
declare ev events;
begin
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
  end if;
  new.user_id := auth.uid();
  new.status := case when ev.fee > 0 then 'pending' else 'confirmed' end;
  new.ticket_code := gen_random_uuid();
  new.checked_in_at := null;
  new.created_at := now();
  return new;
end $$;
create trigger prepare_registration before insert on registrations for each row execute function prepare_registration();

create function seats_taken() returns table(event_id uuid, taken bigint)
language sql stable security definer set search_path = public as
$$ select r.event_id, count(*) from registrations r where r.status <> 'rejected' group by r.event_id $$;

create function check_in(code uuid) returns json language plpgsql security definer set search_path = public as $$
declare r registrations;
begin
  select * into r from registrations where ticket_code = code for update;
  if not found or not can_manage(r.event_id) then
    return json_build_object('ok', false, 'message', 'Ticket not found for your events');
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

-- Attendance can only be changed by the event's managers
create function mark_attendance(reg_id uuid, present boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  update registrations set checked_in_at = case when present then coalesce(checked_in_at, now()) end
    where id = reg_id and status = 'confirmed' and can_manage(event_id);
  if not found then raise exception 'Only confirmed bookings of your events can be marked'; end if;
end $$;

create function mark_volunteer(vol_id uuid, present boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  update volunteers set attended_at = case when present then coalesce(attended_at, now()) end
    where id = vol_id and status = 'approved' and can_manage(event_id);
  if not found then raise exception 'Only approved volunteers of your events can be marked'; end if;
end $$;

create function review_application(app_id uuid, approve boolean) returns void
language plpgsql security definer set search_path = public as $$
declare a organizer_applications;
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  update organizer_applications set status = case when approve then 'approved' else 'rejected' end
    where id = app_id and status = 'pending' returning * into a;
  if approve and a.id is not null then
    insert into organizations (owner_id, name, type, city) values (a.user_id, a.org_name, a.org_type, a.city)
      on conflict (owner_id) do nothing;
    update profiles set role = 'organizer' where id = a.user_id and role = 'attendee';
  end if;
end $$;

-- Used once by you, from the SQL editor only
create function make_admin(admin_email text) returns text language plpgsql set search_path = public as $$
begin
  update profiles set role = 'admin' where lower(email) = lower(admin_email);
  if not found then return 'No account with that email. Sign up on the website first.'; end if;
  return admin_email || ' is now an admin';
end $$;
revoke execute on function make_admin(text) from public, anon, authenticated;

-- Permissions and Row Level Security
alter table profiles enable row level security;
alter table events enable row level security;
alter table organizations enable row level security;
alter table registrations enable row level security;
alter table volunteers enable row level security;
alter table sponsor_inquiries enable row level security;
alter table organizer_applications enable row level security;

revoke all on organizations, profiles, events, registrations, volunteers, sponsor_inquiries, organizer_applications from anon, authenticated;
grant select on events, organizations to anon, authenticated;
grant insert, update, delete on events to authenticated;
grant select on profiles to authenticated;
grant update (full_name) on profiles to authenticated;
grant select on registrations, volunteers, sponsor_inquiries, organizer_applications to authenticated;
grant insert (event_id, full_name, email, phone, proof_path, accepted_rules) on registrations to authenticated;
grant update (status), delete on registrations to authenticated;
grant insert (event_id, full_name, phone, availability) on volunteers to authenticated;
grant update (status, duty) on volunteers to authenticated;
grant insert (company, contact_name, email, phone, tier, message) on sponsor_inquiries to anon, authenticated;
grant insert (org_name, org_type, city, phone, details) on organizer_applications to authenticated;

create policy "own or admin profile" on profiles for select using (id = auth.uid() or is_admin());
create policy "rename self" on profiles for update using (id = auth.uid());

create policy "public organizations" on organizations for select using (true);
create policy "see approved, own or booked" on events for select using (
  (is_published and approval = 'approved') or owner_id = auth.uid() or is_admin() or has_ticket(id));
create policy "organizers create" on events for insert with check (
  is_admin() or (owner_id = auth.uid() and exists(select 1 from profiles where id = auth.uid() and role = 'organizer')));
create policy "managers update" on events for update using (can_manage(id)) with check (is_admin() or owner_id = auth.uid());
create policy "managers delete" on events for delete using (can_manage(id));

create policy "own or managed" on registrations for select using (user_id = auth.uid() or can_manage(event_id));
create policy "register self" on registrations for insert with check (user_id = auth.uid());
create policy "managers decide" on registrations for update using (can_manage(event_id));
create policy "managers remove" on registrations for delete using (can_manage(event_id));

create policy "own or managed volunteers" on volunteers for select using (user_id = auth.uid() or can_manage(event_id));
create policy "managers update volunteers" on volunteers for update using (can_manage(event_id));
create policy "volunteer self" on volunteers for insert with check (user_id = auth.uid());

create policy "anyone can inquire" on sponsor_inquiries for insert with check (true);
create policy "admin reads inquiries" on sponsor_inquiries for select using (is_admin());

create policy "own or admin applications" on organizer_applications for select using (user_id = auth.uid() or is_admin());
create policy "apply self" on organizer_applications for insert with check (user_id = auth.uid());

-- Storage: organizer payment QRs are public, payment screenshots are private
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('event-media', 'event-media', true, 3145728, array['image/png','image/jpeg','image/webp']),
  ('payment-qr', 'payment-qr', true, 2097152, array['image/png','image/jpeg','image/webp']),
  ('payment-proofs', 'payment-proofs', false, 5242880, array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;

create policy "upload own qr" on storage.objects for insert to authenticated with check (
  bucket_id = 'payment-qr' and name like auth.uid()::text || '/%'
  and exists(select 1 from public.profiles where id = auth.uid() and role in ('organizer','admin')));
create policy "upload event photos" on storage.objects for insert to authenticated with check (
  bucket_id = 'event-media' and name like auth.uid()::text || '/%'
  and exists(select 1 from public.profiles where id = auth.uid() and role in ('organizer','admin')));
create policy "upload own proof" on storage.objects for insert to authenticated with check (
  bucket_id = 'payment-proofs' and name like auth.uid()::text || '/%');
create policy "read proof" on storage.objects for select to authenticated using (
  bucket_id = 'payment-proofs' and (name like auth.uid()::text || '/%'
  or exists(select 1 from public.registrations r where r.proof_path = storage.objects.name and public.can_manage(r.event_id))));

-- Sample organizations and events (made up: edit or delete them)
insert into organizations (name,type,city,about)
select * from jsonb_to_recordset($seed$[
 {
  "name": "City Events Collective",
  "type": "City",
  "city": "Prayagraj",
  "about": "Concerts and festivals for the whole city."
 },
 {
  "name": "Riverside College",
  "type": "College",
  "city": "Prayagraj",
  "about": "Hackathons, seminars and campus activities."
 },
 {
  "name": "Tarang Fest Committee",
  "type": "College Fest",
  "city": "Prayagraj",
  "about": "The annual student fest: comedy, culture and more."
 },
 {
  "name": "Campus Makers Club",
  "type": "Club",
  "city": "Prayagraj",
  "about": "Student coders who practise, compete and learn."
 }
]$seed$::jsonb) as x(name text,type text,city text,about text);

insert into events (slug,title,category,tagline,description,venue,city,starts_at,ends_at,fee,capacity,is_featured,lineup,agenda,prizes,team,instructions,rules,organization_id,approval)
select slug,title,category,tagline,description,venue,city,starts_at,ends_at,fee,capacity,is_featured,lineup,agenda,prizes,team,
  array(select jsonb_array_elements_text(instructions)), array(select jsonb_array_elements_text(rules)),
  (select id from organizations o where o.name = x.organization), 'approved'
from jsonb_to_recordset($seed$[
 {
  "slug": "laugh-riot",
  "title": "Laugh Riot",
  "category": "Stand-up",
  "tagline": "One mic. Big laughs.",
  "description": "A stand-up night with a student open mic, a headline set and sketch comedy.",
  "venue": "College Auditorium",
  "city": "Prayagraj",
  "organization": "Tarang Fest Committee",
  "starts_at": "2027-02-06T18:00:00+05:30",
  "ends_at": "2027-02-06T21:00:00+05:30",
  "fee": 249,
  "capacity": 350,
  "is_featured": false,
  "prizes": [
   {
    "place": "Open mic winner",
    "amount": 15000
   },
   {
    "place": "Runner up",
    "amount": 7000
   },
   {
    "place": "Audience choice",
    "amount": 3000
   }
  ],
  "rules": [
   "Open mic sets are limited to 5 minutes.",
   "No hate speech or targeting of audience members.",
   "Do not record performances without permission.",
   "Judges' decisions are final."
  ],
  "instructions": [
   "Keep your phone on silent.",
   "Recommended for ages 16 and above."
  ],
  "team": [
   {
    "name": "Zoya Ahmed",
    "role": "Show producer"
   },
   {
    "name": "Dev Malhotra",
    "role": "Host"
   },
   {
    "name": "Tanya Roy",
    "role": "Stage manager"
   }
  ],
  "lineup": [
   {
    "name": "Host Dev"
   },
   {
    "name": "Open Mic Stars"
   },
   {
    "name": "Headliner Rohan"
   },
   {
    "name": "Sketch Duo"
   }
  ],
  "agenda": [
   {
    "time": "6:00 PM",
    "title": "Doors open"
   },
   {
    "time": "6:30 PM",
    "title": "Open mic"
   },
   {
    "time": "7:45 PM",
    "title": "Headline set"
   },
   {
    "time": "8:30 PM",
    "title": "Prizes"
   }
  ]
 },
 {
  "slug": "neon-nights",
  "title": "Neon Nights",
  "category": "Music",
  "tagline": "Two stages. One electric night.",
  "description": "A battle of bands, headline DJ sets and a light show under the open sky.",
  "venue": "Riverside Grounds",
  "city": "Prayagraj",
  "organization": "City Events Collective",
  "starts_at": "2027-02-20T17:00:00+05:30",
  "ends_at": "2027-02-20T22:30:00+05:30",
  "fee": 499,
  "capacity": 2000,
  "is_featured": true,
  "prizes": [
   {
    "place": "Winning band",
    "amount": 50000
   },
   {
    "place": "Runner up",
    "amount": 25000
   },
   {
    "place": "Best vocalist",
    "amount": 10000
   }
  ],
  "rules": [
   "Bands get 12 minutes including sound check.",
   "Only original or properly licensed music.",
   "Judges' decisions are final.",
   "Any form of harassment means removal without refund."
  ],
  "instructions": [
   "Carry a photo ID and your ticket QR.",
   "No outside food, drinks or sharp objects."
  ],
  "team": [
   {
    "name": "Aarav Mishra",
    "role": "Fest convener"
   },
   {
    "name": "Ira Khan",
    "role": "Stage head"
   },
   {
    "name": "Kabir Sen",
    "role": "Sponsorship lead"
   },
   {
    "name": "Meher Das",
    "role": "Volunteer head"
   }
  ],
  "lineup": [
   {
    "name": "The Night Owls"
   },
   {
    "name": "DJ Ira"
   },
   {
    "name": "Kabir Live"
   },
   {
    "name": "Neon Strings"
   }
  ],
  "agenda": [
   {
    "time": "5:00 PM",
    "title": "Gates open"
   },
   {
    "time": "6:00 PM",
    "title": "Battle of bands"
   },
   {
    "time": "8:30 PM",
    "title": "Headline DJ"
   },
   {
    "time": "10:00 PM",
    "title": "Prize night"
   }
  ]
 },
 {
  "slug": "hackstorm",
  "title": "HackStorm 24",
  "category": "Hackathon",
  "tagline": "24 hours. One idea. Build it.",
  "description": "Teams of up to four design and ship a working prototype, with mentors through the night.",
  "venue": "Innovation Block",
  "city": "Prayagraj",
  "organization": "Riverside College",
  "starts_at": "2027-03-13T09:00:00+05:30",
  "ends_at": "2027-03-14T11:00:00+05:30",
  "fee": 199,
  "capacity": 400,
  "is_featured": false,
  "prizes": [
   {
    "place": "First prize",
    "amount": 75000
   },
   {
    "place": "Second prize",
    "amount": 40000
   },
   {
    "place": "Third prize",
    "amount": 20000
   },
   {
    "place": "Best first-year team",
    "amount": 10000
   }
  ],
  "rules": [
   "Teams of 2 to 4; every member registers.",
   "All code must be written during the event.",
   "Open-source libraries are allowed if credited.",
   "Plagiarised projects are disqualified."
  ],
  "instructions": [
   "Bring laptops, chargers and college ID.",
   "Food and rest area are provided."
  ],
  "team": [
   {
    "name": "Dr. A. Rao",
    "role": "Faculty coordinator"
   },
   {
    "name": "Sana Ali",
    "role": "Student lead"
   },
   {
    "name": "Vikram Jain",
    "role": "Tech support"
   },
   {
    "name": "Priya Nair",
    "role": "Judging desk"
   }
  ],
  "lineup": [
   {
    "name": "Mentor Rao"
   },
   {
    "name": "Mentor Ali"
   },
   {
    "name": "Mentor Jain"
   }
  ],
  "agenda": [
   {
    "time": "9:00 AM",
    "title": "Check-in"
   },
   {
    "time": "10:00 AM",
    "title": "Hacking begins"
   },
   {
    "time": "10:00 PM",
    "title": "Mentor round"
   },
   {
    "time": "9:00 AM",
    "title": "Demos and results"
   }
  ]
 },
 {
  "slug": "code-clash",
  "title": "Code Clash",
  "category": "Coding",
  "tagline": "Solve fast. Debug faster.",
  "description": "An individual coding competition with six problems, a live leaderboard and three hours on the clock.",
  "venue": "Computer Lab 1",
  "city": "Prayagraj",
  "organization": "Campus Makers Club",
  "starts_at": "2027-03-27T10:00:00+05:30",
  "ends_at": "2027-03-27T13:30:00+05:30",
  "fee": 0,
  "capacity": 200,
  "is_featured": false,
  "prizes": [
   {
    "place": "First prize",
    "amount": 30000
   },
   {
    "place": "Second prize",
    "amount": 15000
   },
   {
    "place": "Third prize",
    "amount": 8000
   },
   {
    "place": "Best first-year coder",
    "amount": 5000
   }
  ],
  "rules": [
   "Individual participation only.",
   "C, C++, Java, Python and JavaScript are allowed.",
   "Copying code or using AI assistants during the contest disqualifies you.",
   "Ties are broken by total time."
  ],
  "instructions": [
   "Bring your college ID.",
   "Reach the lab 30 minutes early."
  ],
  "team": [
   {
    "name": "Priya Nair",
    "role": "Contest lead"
   },
   {
    "name": "Vikram Jain",
    "role": "Problem setter"
   },
   {
    "name": "Sana Ali",
    "role": "Proctor"
   }
  ],
  "lineup": [
   {
    "name": "Problem Setters"
   },
   {
    "name": "Judge Panel"
   },
   {
    "name": "Proctors"
   }
  ],
  "agenda": [
   {
    "time": "10:00 AM",
    "title": "Briefing"
   },
   {
    "time": "10:15 AM",
    "title": "Contest begins"
   },
   {
    "time": "1:15 PM",
    "title": "Results and prizes"
   }
  ]
 }
]$seed$::jsonb) as x(
  slug text,title text,category text,tagline text,description text,venue text,city text,organization text,
  starts_at timestamptz,ends_at timestamptz,fee int,capacity int,is_featured boolean,lineup jsonb,agenda jsonb,
  prizes jsonb,team jsonb,instructions jsonb,rules jsonb);
