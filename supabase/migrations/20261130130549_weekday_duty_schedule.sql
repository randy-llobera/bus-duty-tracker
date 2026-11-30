-- Run this in Supabase for databases created before weekday_duty_rule
create table if not exists weekday_duty_rule (
  id uuid primary key default gen_random_uuid(),
  academic_year text not null,
  weekday smallint not null check (weekday between 1 and 5),
  mode text not null check (mode in ('fixed', 'alternating')),
  fixed_person_id uuid references person(id) on delete restrict,
  first_person_id uuid references person(id) on delete restrict,
  second_person_id uuid references person(id) on delete restrict,
  anchor_date date,
  anchor_person_id uuid references person(id) on delete restrict,
  unique (academic_year, weekday),
  check (
    (mode = 'fixed'
      and fixed_person_id is not null
      and first_person_id is null
      and second_person_id is null
      and anchor_date is null
      and anchor_person_id is null)
    or
    (mode = 'alternating'
      and fixed_person_id is null
      and first_person_id is not null
      and second_person_id is not null
      and first_person_id <> second_person_id
      and anchor_date is not null
      and anchor_person_id is not null
      and anchor_person_id in (first_person_id, second_person_id))
  )
);

create or replace function validate_weekday_duty_rule_people()
returns trigger
language plpgsql
as $$
begin
  if exists (
    select 1
    from person
    where id in (
      new.fixed_person_id,
      new.first_person_id,
      new.second_person_id,
      new.anchor_person_id
    )
      and type <> 'main'
  ) then
    raise exception 'Weekday duty rules can only reference main teachers';
  end if;

  return new;
end;
$$;

drop trigger if exists weekday_duty_rule_people_are_main on weekday_duty_rule;
create trigger weekday_duty_rule_people_are_main
before insert or update on weekday_duty_rule
for each row execute function validate_weekday_duty_rule_people();
