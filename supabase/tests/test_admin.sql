grant select,insert,update,delete on all tables in schema public to authenticated;
grant usage on all sequences in schema public to authenticated;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000bb',false) \g /dev/null
do $$ begin perform public.admin_stats(); raise notice 'BAD learner stats'; exception when others then raise notice 'OK learner cannot read stats'; end $$;
do $$ begin perform * from public.admin_users(); raise notice 'BAD learner users'; exception when others then raise notice 'OK learner cannot list users'; end $$;
do $$ begin perform public.set_user_role('00000000-0000-0000-0000-0000000000bb','admin'); raise notice 'BAD self promote'; exception when others then raise notice 'OK learner cannot promote'; end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000dd',false) \g /dev/null
select count(*) users_listed, count(*) filter (where role='teacher') teachers from public.admin_users();
select full_name, email from public.admin_users('fatou');
do $$ begin perform public.set_user_role('00000000-0000-0000-0000-0000000000dd','learner'); raise notice 'BAD self demote'; exception when others then raise notice 'OK admin cannot demote self: %', sqlerrm; end $$;
select public.set_user_role('00000000-0000-0000-0000-0000000000cc','teacher');
select public.link_parent('00000000-0000-0000-0000-0000000000cc','00000000-0000-0000-0000-0000000000bb', true);
select role from profiles where id='00000000-0000-0000-0000-0000000000cc';
select action, details from admin_audit order by id;
select jsonb_pretty(public.admin_stats(3)) is not null as stats_ok, public.admin_stats(3)->'totals' totals, jsonb_array_length(public.admin_stats(3)->'months') months;
select public.admin_stats()->'exams' exams, public.admin_stats()->'attendance' att, public.admin_stats()->'fill' fill;
reset role;
