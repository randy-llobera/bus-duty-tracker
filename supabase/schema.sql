create extension if not exists "pgcrypto";

create table if not exists person (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('main', 'substitute'))
);

create table if not exists trip (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  period text not null check (period in ('morning', 'afternoon')),
  person_id uuid references person(id) on delete set null,
  unique (date, period)
);

create table if not exists closure_day (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  academic_year text not null
);
