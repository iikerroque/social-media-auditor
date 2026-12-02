-- =====================================================================
-- Social Media Auditor · Esquema inicial
-- Ejecutar en Supabase: SQL Editor > New query > pegar y ejecutar,
-- o con la CLI: `supabase db push`.
-- Todas las tablas tienen RLS: cada usuario solo accede a sus filas.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- users
-- Perfil público vinculado a auth.users (se crea automáticamente al registrarse).
create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text check (char_length(full_name) <= 120),
  company text check (char_length(company) <= 120),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- brands
create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  sector text not null default '' check (char_length(sector) <= 120),
  website text not null default '' check (char_length(website) <= 300),
  description text not null default '' check (char_length(description) <= 2000),
  audience text not null default '' check (char_length(audience) <= 1000),
  location text not null default '' check (char_length(location) <= 160),
  goal text not null default '' check (char_length(goal) <= 160),
  is_demo boolean not null default false,
  content_analysis jsonb,
  created_at timestamptz not null default now()
);
create index if not exists brands_user_idx on public.brands (user_id);

-- ---------------------------------------------------------------- audits
create table if not exists public.audits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.users (id) on delete cascade,
  brand_id uuid not null references public.brands (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  status text not null default 'draft' check (status in ('draft', 'analyzing', 'completed', 'failed')),
  period_start date,
  period_end date,
  global_score smallint check (global_score between 0 and 100),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint audits_period_chk check (period_start is null or period_end is null or period_start <= period_end)
);
create index if not exists audits_user_idx on public.audits (user_id, created_at desc);
create index if not exists audits_brand_idx on public.audits (brand_id);

-- ---------------------------------------------------------------- social_profiles
create table if not exists public.social_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.users (id) on delete cascade,
  audit_id uuid not null references public.audits (id) on delete cascade,
  network text not null check (network in ('instagram', 'tiktok', 'facebook', 'linkedin', 'youtube', 'x')),
  url text not null default '',
  username text not null default '',
  followers integer check (followers >= 0),
  posts_per_week numeric(5, 2) check (posts_per_week >= 0 and posts_per_week <= 100),
  bio text not null default '' check (char_length(bio) <= 500),
  has_link_in_bio boolean not null default false,
  has_contact_info boolean not null default false,
  branded_avatar boolean not null default false,
  notes text not null default '' check (char_length(notes) <= 1000),
  source text not null default 'manual' check (source in ('manual', 'csv', 'integration', 'estimate', 'demo')),
  unique (audit_id, network)
);

-- ---------------------------------------------------------------- competitors
create table if not exists public.competitors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.users (id) on delete cascade,
  audit_id uuid not null references public.audits (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  website text not null default '',
  sector text not null default '',
  network text not null default 'instagram' check (network in ('instagram', 'tiktok', 'facebook', 'linkedin', 'youtube', 'x')),
  profile_url text not null default '',
  followers integer check (followers >= 0),
  posts_per_week numeric(5, 2) check (posts_per_week >= 0),
  engagement_rate numeric(6, 2) check (engagement_rate >= 0 and engagement_rate <= 100),
  formats text[] not null default '{}',
  pillars text[] not null default '{}',
  strengths text not null default '',
  weaknesses text not null default '',
  source text not null default 'manual' check (source in ('manual', 'csv', 'integration', 'estimate', 'demo'))
);

-- Máximo cinco competidores por auditoría.
create or replace function public.enforce_competitor_limit()
returns trigger language plpgsql as $$
begin
  if (select count(*) from public.competitors where audit_id = new.audit_id) >= 5 then
    raise exception 'Una auditoría admite como máximo 5 competidores';
  end if;
  return new;
end;
$$;
drop trigger if exists competitors_limit on public.competitors;
create trigger competitors_limit before insert on public.competitors
  for each row execute function public.enforce_competitor_limit();

-- ---------------------------------------------------------------- metrics
create table if not exists public.metrics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.users (id) on delete cascade,
  audit_id uuid not null references public.audits (id) on delete cascade,
  network text not null check (network in ('instagram', 'tiktok', 'facebook', 'linkedin', 'youtube', 'x')),
  reach bigint check (reach >= 0),
  impressions bigint check (impressions >= 0),
  interactions bigint check (interactions >= 0),
  likes bigint check (likes >= 0),
  comments bigint check (comments >= 0),
  shares bigint check (shares >= 0),
  saves bigint check (saves >= 0),
  views bigint check (views >= 0),
  clicks bigint check (clicks >= 0),
  followers_gained integer,
  posts_published integer check (posts_published >= 0),
  source text not null default 'manual' check (source in ('manual', 'csv', 'integration', 'estimate', 'demo')),
  unique (audit_id, network)
);

-- ---------------------------------------------------------------- posts
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.users (id) on delete cascade,
  brand_id uuid not null references public.brands (id) on delete cascade,
  network text not null check (network in ('instagram', 'tiktok', 'facebook', 'linkedin', 'youtube', 'x')),
  image_url text,
  text text not null default '' check (char_length(text) <= 5000),
  format text not null check (format in ('reel', 'carrusel', 'imagen', 'video', 'story', 'articulo')),
  category text not null check (category in ('educativo', 'inspiracional', 'promocional', 'comunidad', 'entretenimiento', 'corporativo', 'producto', 'testimonios')),
  published_at date not null,
  likes integer check (likes >= 0),
  comments integer check (comments >= 0),
  shares integer check (shares >= 0),
  saves integer check (saves >= 0),
  reach integer check (reach >= 0),
  views integer check (views >= 0),
  source text not null default 'manual' check (source in ('manual', 'csv', 'integration', 'estimate', 'demo')),
  created_at timestamptz not null default now()
);
create index if not exists posts_brand_idx on public.posts (brand_id, published_at desc);

-- ---------------------------------------------------------------- audit_results
create table if not exists public.audit_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.users (id) on delete cascade,
  audit_id uuid not null unique references public.audits (id) on delete cascade,
  global_score smallint check (global_score between 0 and 100),
  data_coverage numeric(5, 2) not null default 0 check (data_coverage between 0 and 100),
  provisional boolean not null default false,
  categories jsonb not null default '[]',
  executive_summary text not null default '',
  conclusions text not null default '',
  key_problems jsonb not null default '[]',
  opportunities jsonb not null default '[]',
  competitor_insights jsonb not null default '[]',
  content_analysis jsonb,
  narrative_source text not null default 'rules' check (narrative_source in ('ai', 'rules', 'demo')),
  model text,
  warnings jsonb not null default '[]',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- action_plans
create table if not exists public.action_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.users (id) on delete cascade,
  audit_id uuid not null unique references public.audits (id) on delete cascade,
  start_date date not null,
  objectives jsonb not null default '[]',
  kpis jsonb not null default '[]',
  content_types jsonb not null default '[]',
  weekly_focus jsonb not null default '[]',
  narrative_source text not null default 'rules' check (narrative_source in ('ai', 'rules', 'demo')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- action_items
create table if not exists public.action_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.users (id) on delete cascade,
  plan_id uuid not null references public.action_plans (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '',
  priority text not null check (priority in ('alta', 'media', 'baja')),
  due_date date not null,
  week smallint not null check (week between 1 and 5),
  category text not null,
  expected_result text not null default '',
  status text not null default 'pendiente' check (status in ('pendiente', 'en_curso', 'completada')),
  position integer not null default 0
);
create index if not exists action_items_plan_idx on public.action_items (plan_id, position);

-- ---------------------------------------------------------------- reports
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.users (id) on delete cascade,
  audit_id uuid not null references public.audits (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists reports_user_idx on public.reports (user_id, created_at desc);

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.users enable row level security;
alter table public.brands enable row level security;
alter table public.audits enable row level security;
alter table public.social_profiles enable row level security;
alter table public.competitors enable row level security;
alter table public.metrics enable row level security;
alter table public.posts enable row level security;
alter table public.audit_results enable row level security;
alter table public.action_plans enable row level security;
alter table public.action_items enable row level security;
alter table public.reports enable row level security;

drop policy if exists "users_self" on public.users;
create policy "users_self" on public.users
  for all using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "brands_owner" on public.brands;
create policy "brands_owner" on public.brands
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Las tablas hijas exigen además que la fila padre pertenezca al mismo usuario.
drop policy if exists "audits_owner" on public.audits;
create policy "audits_owner" on public.audits
  for all using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.brands b where b.id = brand_id and b.user_id = auth.uid()));

drop policy if exists "posts_owner" on public.posts;
create policy "posts_owner" on public.posts
  for all using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.brands b where b.id = brand_id and b.user_id = auth.uid()));

do $$
declare t text;
begin
  foreach t in array array['social_profiles', 'competitors', 'metrics', 'audit_results', 'action_plans', 'reports'] loop
    execute format('drop policy if exists "%1$s_owner" on public.%1$s', t);
    execute format(
      'create policy "%1$s_owner" on public.%1$s for all using (user_id = auth.uid()) with check (user_id = auth.uid() and exists (select 1 from public.audits a where a.id = audit_id and a.user_id = auth.uid()))',
      t
    );
  end loop;
end $$;

drop policy if exists "action_items_owner" on public.action_items;
create policy "action_items_owner" on public.action_items
  for all using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.action_plans p where p.id = plan_id and p.user_id = auth.uid()));
