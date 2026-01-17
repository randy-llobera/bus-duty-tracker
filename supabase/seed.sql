insert into person (name, type)
select 'Teacher A', 'main'
where not exists (
  select 1 from person where name = 'Teacher A' and type = 'main'
);

insert into person (name, type)
select 'Teacher B', 'main'
where not exists (
  select 1 from person where name = 'Teacher B' and type = 'main'
);
