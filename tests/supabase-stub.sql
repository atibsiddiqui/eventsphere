-- A small stand-in for what Supabase provides, so the rules can be tested on plain PostgreSQL.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users(id uuid primary key default gen_random_uuid(), email text unique, pw text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as
$$ select (nullif(current_setting('request.jwt.claims', true), '')::json ->> 'sub')::uuid $$;
create schema storage;
create table storage.buckets(id text primary key, name text, public bool, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects(bucket_id text, name text, data bytea);
alter table storage.objects enable row level security;
grant usage on schema public to anon, authenticated, service_role;
grant usage on schema auth, storage to anon, authenticated;
grant select, insert on storage.objects to anon, authenticated;
