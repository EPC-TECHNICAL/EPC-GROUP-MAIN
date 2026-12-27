-- Products (catalog) module. Run AFTER setup.sql and admin_schema.sql. Safe to re-run.
-- Writes go only through /api/products (service role). The browser gets admin-gated SELECT only.
-- Websites read published items through /api/catalog with their x-api-key.

-- ---------------------------------------------------------------- sites: optional modules
-- Feature modules enabled per website. Only 'products' exists for now.
alter table public.sites add column if not exists modules text[] not null default '{}';

do $$ begin
  alter table public.sites
    add constraint sites_modules_allowed check (modules <@ array['products']::text[]);
exception when duplicate_object then null; end $$;

-- Column-level grant: api_key_hash stays ungranted.
grant select (modules) on public.sites to authenticated;

-- ---------------------------------------------------------------- products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 160),
  slug text not null check (slug ~ '^[a-z0-9-]{2,80}$'),
  summary text check (char_length(summary) <= 200),
  description text check (char_length(description) <= 5000),
  category text check (char_length(category) <= 60),
  price numeric(12,2) check (price is null or price >= 0),
  currency text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  unit text check (char_length(unit) <= 20),
  stock integer check (stock is null or stock >= 0),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  images text[] not null default '{}' check (cardinality(images) <= 6),
  attributes jsonb not null default '{}'::jsonb check (jsonb_typeof(attributes) = 'object'),
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_site_slug_key unique (site_id, slug)
);

create index if not exists products_site_status_sort_idx on public.products (site_id, status, sort);

-- ---------------------------------------------------------------- updated_at trigger
create or replace function public.touch_products_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists products_touch_updated_at on public.products;
create trigger products_touch_updated_at
  before update on public.products
  for each row execute function public.touch_products_updated_at();

-- ---------------------------------------------------------------- RLS and grants
alter table public.products enable row level security;

revoke all on public.products from anon;
revoke all on public.products from authenticated;
grant select on public.products to authenticated;

drop policy if exists "Admin read products" on public.products;
create policy "Admin read products" on public.products
  for select to authenticated
  using (public.is_epc_admin());
-- products: intentionally NO insert/update/delete policies. Only the service role (via /api/products) writes.

-- ---------------------------------------------------------------- storage: product images
-- Public bucket for product photos. Anyone can read; only admins write.
-- Each block is wrapped so a project without the storage schema does not abort the whole script.
do $$ begin
  insert into storage.buckets (id, name, public)
  values ('product-images', 'product-images', true)
  on conflict (id) do nothing;
exception when others then
  raise notice 'storage.buckets not available, skipping product-images bucket: %', sqlerrm;
end $$;

do $$ begin
  drop policy if exists "Product images public read" on storage.objects;
  create policy "Product images public read" on storage.objects
    for select to public
    using (bucket_id = 'product-images');
exception when others then
  raise notice 'storage policy (read) skipped: %', sqlerrm;
end $$;

do $$ begin
  drop policy if exists "Product images admin insert" on storage.objects;
  create policy "Product images admin insert" on storage.objects
    for insert to authenticated
    with check (bucket_id = 'product-images' and public.is_epc_admin());
exception when others then
  raise notice 'storage policy (insert) skipped: %', sqlerrm;
end $$;

do $$ begin
  drop policy if exists "Product images admin update" on storage.objects;
  create policy "Product images admin update" on storage.objects
    for update to authenticated
    using (bucket_id = 'product-images' and public.is_epc_admin())
    with check (bucket_id = 'product-images' and public.is_epc_admin());
exception when others then
  raise notice 'storage policy (update) skipped: %', sqlerrm;
end $$;

do $$ begin
  drop policy if exists "Product images admin delete" on storage.objects;
  create policy "Product images admin delete" on storage.objects
    for delete to authenticated
    using (bucket_id = 'product-images' and public.is_epc_admin());
exception when others then
  raise notice 'storage policy (delete) skipped: %', sqlerrm;
end $$;

-- Realtime: skipped. The admin console loads products on demand, so no publication change is needed.
