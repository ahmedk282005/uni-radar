-- Mensa dish ratings (#245): who may rate, what everyone sees (averages, never who), and that
-- the person behind a rating is forgotten once the day is over.
-- alice and bob rate; carol is a stranger to both.
begin;
create extension if not exists pgtap with schema extensions;
select plan(27);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local',   '{"display_name":"Bob"}'),
  ('00000000-0000-0000-0000-00000000000c', 'carol@test.local', '{"display_name":"Carol"}');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- What the app gets for one dish, as "average|count|mine|earlier average|earlier count".
create function pg_temp.seen(dish text) returns text language sql as $$
  select concat_ws('|', coalesce(today_average::text, '-'), today_count, coalesce(my_stars::text, '-'),
    coalesce(earlier_average::text, '-'), earlier_count)
  from public.mensa_dish_ratings(array[dish]);
$$;
grant execute on function pg_temp.seen(text) to authenticated;

-- Who may call what.
select ok(not has_function_privilege('anon', 'public.rate_mensa_dish(text, integer)', 'execute'), 'anon cannot rate');
select ok(not has_function_privilege('anon', 'public.mensa_dish_ratings(text[])', 'execute'), 'anon cannot read ratings');
select ok(not has_table_privilege('authenticated', 'private.mensa_ratings', 'select'), 'the app cannot read single ratings');
select ok(not has_table_privilege('authenticated', 'private.mensa_dish_totals', 'select'), 'the app cannot read the totals table');
select ok(not has_function_privilege('authenticated', 'private.fold_mensa_ratings()', 'execute'), 'the app cannot fold ratings');
select set_eq(
  $$select column_name::text from information_schema.columns where table_schema = 'private' and table_name = 'mensa_dish_totals'$$,
  array['dish', 'stars_sum', 'ratings'],
  'the earlier-days totals hold no people and no dates');

select pg_temp.act_as(null);
select throws_ok($$select public.rate_mensa_dish('Currywurst', 4)$$, '42501', null, 'signed out: no rating');

-- Rating.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok($$select public.rate_mensa_dish('Currywurst, Pommes', 4)$$, 'alice rates 4 stars');
select is(pg_temp.seen('Currywurst, Pommes'), '4.0|1|4|-|0', 'she sees her rating and the average');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.rate_mensa_dish('  Currywurst, Pommes ', 2);
select is(pg_temp.seen('Currywurst, Pommes'), '3.0|2|2|-|0', 'bob''s 2 stars (spaces trimmed) count for the same dish');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select is(pg_temp.seen('Currywurst, Pommes'), '3.0|2|-|-|0', 'a stranger sees the average, with no stars of her own');
select is((select count(*)::int from public.mensa_dish_ratings(array['Blumenkohl Korma'])), 0, 'an unrated dish has no row');
select is((select count(*)::int from public.mensa_dish_ratings(array['Currywurst, Pommes', 'Blumenkohl Korma', null])),
  1, 'several dishes at once, only the rated one comes back');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.rate_mensa_dish('Currywurst, Pommes', 5);
select is(pg_temp.seen('Currywurst, Pommes'), '3.5|2|5|-|0', 'rating again replaces it (still one vote)');
select public.rate_mensa_dish('Currywurst, Pommes', 0);
select is(pg_temp.seen('Currywurst, Pommes'), '2.0|1|-|-|0', '0 stars takes it back');

select throws_ok($$select public.rate_mensa_dish('Currywurst, Pommes', 6)$$, '22023', null, 'no 6 stars');
select throws_ok($$select public.rate_mensa_dish('Currywurst, Pommes', -1)$$, '22023', null, 'no negative stars');
select throws_ok($$select public.rate_mensa_dish('   ', 3)$$, '22023', null, 'a dish needs a name');
select throws_ok($$select public.rate_mensa_dish(repeat('x', 201), 3)$$, '22023', null, 'names are at most 200 characters');
select throws_ok($$select * from public.mensa_dish_ratings(array_fill('x'::text, array[61]))$$, '22023', null,
  'at most 60 dishes per question');

-- At most 30 dishes a day each.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select public.rate_mensa_dish('Junk ' || n, 1) from generate_series(1, 30) n;
select throws_ok($$select public.rate_mensa_dish('Junk 31', 1)$$, '54000', null, 'a 31st dish is refused');
select lives_ok($$select public.rate_mensa_dish('Junk 30', 3)$$, 'changing one of the 30 still works');

-- "Download my data".
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is(public.export_my_data() -> 'mensa_ratings_today' -> 0 ->> 'stars', '2', '"Download my data" includes today''s ratings');

-- The day is over: earlier days count as "earlier", and the hourly job forgets who rated.
reset role;
update private.mensa_ratings set rated_on = rated_on - 1 where dish = 'Currywurst, Pommes';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(pg_temp.seen('Currywurst, Pommes'), '-|0|-|2.0|1', 'yesterday''s ratings show as earlier, before the fold too');
select public.rate_mensa_dish('Currywurst, Pommes', 5);

reset role;
select private.fold_mensa_ratings();
select is((select count(*)::int from private.mensa_ratings where rated_on < private.mensa_today()), 0,
  'after the fold no rating from an earlier day is left with a person');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is(pg_temp.seen('Currywurst, Pommes'), '5.0|1|5|2.0|1', 'today''s rating plus the anonymous earlier total');

reset role;
select isnt((select jobid from cron.job where jobname = 'fold-mensa-ratings'), null, 'the fold runs every hour');

select * from finish();
rollback;
