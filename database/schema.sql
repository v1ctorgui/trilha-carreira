-- Trilha de Carreira · esquema do banco (Postgres puro, ex.: Neon)
-- Como usar: Neon Console → SQL Editor → cole este arquivo → Run.
-- Depois rode também database/seed.sql (gerado por `npm run db:seed`).
-- É seguro rodar mais de uma vez. Só o servidor do site acessa o banco (via DATABASE_URL).

create extension if not exists pgcrypto;

-- Domínios de e-mail que podem entrar (a checagem é feita no servidor, em src/server/auth.ts).
create table if not exists allowed_domains (
  domain text primary key
);
insert into allowed_domains (domain) values ('programaleiloes.com') on conflict do nothing;

-- Usuários (criados no primeiro login com Google).
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  google_sub text not null unique,
  email text not null unique,
  nome text,
  avatar_url text,
  departamento_slug text,
  cargo_atual_id text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  last_login_at timestamptz not null default now()
);

-- Conteúdo das trilhas.
create table if not exists departments (
  slug text primary key,
  name text not null,
  short text not null,
  start_role_id text not null,
  sectors jsonb not null,
  position int not null default 0
);

create table if not exists roles (
  dept_slug text not null references departments (slug) on delete cascade,
  id text not null,
  title text not null,
  sector text not null,
  stage text not null,
  level text,
  level_name text,
  level_index int,
  level_total int,
  x numeric not null,
  y numeric not null,
  description text not null,
  skills text[] not null default '{}',
  next_ids text[] not null default '{}',
  lateral_ids text[] not null default '{}',
  primary key (dept_slug, id)
);

-- Métrica Estrela-guia: aberturas de detalhes de cargo.
create table if not exists career_clicks (
  id bigint generated always as identity primary key,
  user_id uuid not null references users (id) on delete cascade,
  dept_slug text not null,
  role_id text not null,
  created_at timestamptz not null default now()
);
create index if not exists career_clicks_created_idx on career_clicks (created_at);
create index if not exists career_clicks_user_idx on career_clicks (user_id);

-- Colaboradores distintos que abriram detalhes de cargo, por mês.
create or replace view monthly_active_viewers as
select date_trunc('month', created_at) as month,
       count(distinct user_id) as viewers,
       count(*) as opens
from career_clicks
group by 1
order by 1 desc;

-- Para virar admin (rode no SQL Editor depois do seu primeiro login):
--   update users set is_admin = true where email = 'seu.email@programaleiloes.com';
