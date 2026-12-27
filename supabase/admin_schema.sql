-- EPC Admin Console schema. Run AFTER setup.sql in the Supabase SQL editor.
-- All writes from websites and all sensitive data go through the Vercel /api functions
-- (service role key, server-side only). The browser only gets admin-gated SELECTs.

-- ---------------------------------------------------------------- sites
-- One row per connected website. Only the SHA-256 hash of its API key is stored.
create table if not exists public.sites (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  domain text check (char_length(domain) <= 253),
  api_key_hash text not null unique,
  key_prefix text not null,
  active boolean not null default true,
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- events
-- Everything pushed in by the websites (queries, contact forms, orders, alerts).
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  type text not null default 'query' check (type in ('contact','query','order','signup','alert','other')),
  title text not null check (char_length(title) between 1 and 200),
  body text check (char_length(body) <= 5000),
  from_name text check (char_length(from_name) <= 160),
  from_email text check (char_length(from_email) <= 254),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'new' check (status in ('new','seen','done')),
  created_at timestamptz not null default now()
);
create index if not exists events_created_idx on public.events (created_at desc);
create index if not exists events_site_idx on public.events (site_id, created_at desc);
create index if not exists events_status_idx on public.events (status);

-- ---------------------------------------------------------------- employees
-- phone_enc / notes_enc hold AES-256-GCM ciphertext (format "v1:iv:tag:data", base64).
-- Encryption happens in /api/employees. No client policy exists, so the browser cannot read this table.
create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 2 and 160),
  email text not null check (char_length(email) <= 254),
  role_title text check (char_length(role_title) <= 120),
  department text check (char_length(department) <= 80),
  site_id uuid references public.sites(id) on delete set null,
  status text not null default 'active' check (status in ('active','on_leave','inactive')),
  hired_on date,
  phone_enc text,
  notes_enc text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists employees_email_idx on public.employees (lower(email));

-- ---------------------------------------------------------------- outbound mail log
create table if not exists public.outbound_messages (
  id uuid primary key default gen_random_uuid(),
  to_email text not null,
  subject text not null check (char_length(subject) between 1 and 200),
  body text not null check (char_length(body) <= 20000),
  sent_by uuid references auth.users(id) on delete set null,
  status text not null check (status in ('sent','failed')),
  provider_id text,
  error text,
  created_at timestamptz not null default now()
);
create index if not exists outbound_created_idx on public.outbound_messages (created_at desc);

-- ---------------------------------------------------------------- RLS
alter table public.sites enable row level security;
alter table public.events enable row level security;
alter table public.employees enable row level security;
alter table public.outbound_messages enable row level security;

revoke all on public.sites, public.events, public.employees, public.outbound_messages from anon, authenticated;

-- Admin read access (key hash is excluded by column-level grant).
grant select (id, name, slug, domain, key_prefix, active, last_seen_at, created_at) on public.sites to authenticated;
grant select on public.events to authenticated;
grant update (status) on public.events to authenticated;
grant select on public.outbound_messages to authenticated;

drop policy if exists "Admin read sites" on public.sites;
drop policy if exists "Admin read events" on public.events;
drop policy if exists "Admin update events" on public.events;
drop policy if exists "Admin read outbound" on public.outbound_messages;

create policy "Admin read sites" on public.sites for select to authenticated using (public.is_epc_admin());
create policy "Admin read events" on public.events for select to authenticated using (public.is_epc_admin());
create policy "Admin update events" on public.events for update to authenticated
  using (public.is_epc_admin()) with check (public.is_epc_admin());
create policy "Admin read outbound" on public.outbound_messages for select to authenticated using (public.is_epc_admin());
-- employees: intentionally NO policies. Only the service role (via /api/employees) can touch it.

-- ---------------------------------------------------------------- realtime
-- Lets the admin bell receive new events live. RLS still applies to each subscriber.
do $$ begin
  alter publication supabase_realtime add table public.events;
exception when duplicate_object then null; end $$;

-- The public website form also feeds the live bell/toasts.
do $$ begin
  alter publication supabase_realtime add table public.contact_submissions;
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------- hardening
-- Anonymous visitors may only INSERT contact_submissions (never read, update or delete).
revoke all on public.contact_submissions from anon;
grant insert (name, company, email, phone, message) on public.contact_submissions to anon;
-- Reject obviously malformed emails at the database, whatever client inserts them. NOT VALID keeps old rows untouched.
do $$ begin
  alter table public.contact_submissions
    add constraint contact_email_format check (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$') not valid;
exception when duplicate_object then null; end $$;
