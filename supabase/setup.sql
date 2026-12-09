-- Run in the Supabase SQL editor. Then create an Auth user in the dashboard
-- and add that user's UUID to public.admin_users (see README).

create table if not exists public.contact_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 160),
  company text check (char_length(company) <= 160),
  email text not null check (char_length(email) <= 254),
  phone text check (char_length(phone) <= 40),
  message text not null check (char_length(message) between 10 and 5000),
  status text not null default 'new' check (status in ('new', 'read', 'responded', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists contact_submissions_created_at_idx on public.contact_submissions (created_at desc);
create index if not exists contact_submissions_status_idx on public.contact_submissions (status);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);

revoke all on public.admin_users from anon, authenticated;

create or replace function public.is_epc_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()));
$$;

revoke all on function public.is_epc_admin() from public;
grant execute on function public.is_epc_admin() to authenticated;

alter table public.contact_submissions enable row level security;
alter table public.admin_users enable row level security;

drop policy if exists "Allow public inserts" on public.contact_submissions;
drop policy if exists "Allow authenticated read" on public.contact_submissions;
drop policy if exists "Allow authenticated update" on public.contact_submissions;
drop policy if exists "Public contact insert" on public.contact_submissions;
drop policy if exists "Admin contact read" on public.contact_submissions;
drop policy if exists "Admin contact update" on public.contact_submissions;

create policy "Public contact insert" on public.contact_submissions
  for insert to anon, authenticated with check (status = 'new');
create policy "Admin contact read" on public.contact_submissions
  for select to authenticated using (public.is_epc_admin());
create policy "Admin contact update" on public.contact_submissions
  for update to authenticated using (public.is_epc_admin()) with check (public.is_epc_admin());

revoke insert on public.contact_submissions from anon, authenticated;
grant insert (name, company, email, phone, message) on public.contact_submissions to anon, authenticated;
revoke update on public.contact_submissions from authenticated;
grant select, update(status) on public.contact_submissions to authenticated;
