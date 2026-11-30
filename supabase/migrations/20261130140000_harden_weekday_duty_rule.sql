alter table weekday_duty_rule
  drop constraint if exists weekday_duty_rule_check;

alter table weekday_duty_rule
  add constraint weekday_duty_rule_valid_configuration check (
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
  );
