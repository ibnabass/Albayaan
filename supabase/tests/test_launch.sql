grant select,insert,update,delete on all tables in schema public to authenticated;
grant usage on all sequences in schema public to authenticated;
-- rate limit (service role)
select public.hit_rate_limit('t:1', 2, 60) a, public.hit_rate_limit('t:1', 2, 60) b, public.hit_rate_limit('t:1', 2, 60) c_should_be_false;
update public.rate_limits set window_start = now() - interval '2 minutes' where key='t:1';
select public.hit_rate_limit('t:1', 2, 60) after_window_true;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000bb',false) \g /dev/null
do $$ begin perform public.hit_rate_limit('x', 1, 1); raise notice 'BAD learner rate limit'; exception when others then raise notice 'OK learner cannot call hit_rate_limit'; end $$;
do $$ begin perform * from public.rate_limits; raise notice 'rate_limits rows visible: %', (select count(*) from public.rate_limits); end $$;
do $$ begin perform public.purge_sample_content(); raise notice 'BAD learner purge'; exception when others then raise notice 'OK learner cannot purge'; end $$;
do $$ begin perform public.anonymize_account('00000000-0000-0000-0000-0000000000aa'); raise notice 'BAD learner anonymize'; exception when others then raise notice 'OK learner cannot anonymize'; end $$;
do $$ begin insert into public.error_log(source,message) values ('client','x'); raise notice 'BAD learner wrote error_log'; exception when others then raise notice 'OK learner cannot write error_log'; end $$;
select jsonb_object_keys(public.my_data_export()) keys limit 30;
select (public.my_data_export()->'account'->>'full_name') name, public.my_data_export()->'account' ? 'stripe_customer_id' leaks_stripe;
insert into public.account_requests (user_id, reason) values ('00000000-0000-0000-0000-0000000000bb', 'test');
do $$ begin insert into public.account_requests (user_id) values ('00000000-0000-0000-0000-0000000000aa'); raise notice 'BAD request for other'; exception when others then raise notice 'OK cannot request for someone else'; end $$;
do $$ begin insert into public.account_requests (user_id) values ('00000000-0000-0000-0000-0000000000bb'); raise notice 'BAD second pending'; exception when others then raise notice 'OK single pending request'; end $$;
do $$ begin update public.account_requests set status='done' where user_id='00000000-0000-0000-0000-0000000000bb'; raise notice 'BAD learner marked done'; exception when others then raise notice 'OK learner cannot mark request done'; end $$;
reset role;
select count(*) admin_notified from public.notifications where kind='account_request';
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000dd',false) \g /dev/null
select public.sample_content_counts() is not null counts_ok;
do $$ begin perform public.anonymize_account('00000000-0000-0000-0000-0000000000dd'); raise notice 'BAD self anonymize'; exception when others then raise notice 'OK admin cannot anonymize self: %', sqlerrm; end $$;
select public.anonymize_account('00000000-0000-0000-0000-0000000000bb');
select full_name, phone from public.profiles where id='00000000-0000-0000-0000-0000000000bb';
select count(*) remaining_members from public.group_members where learner_id='00000000-0000-0000-0000-0000000000bb';
select count(*) payments_kept from public.payments where user_id='00000000-0000-0000-0000-0000000000bb';
select status from public.account_requests where user_id='00000000-0000-0000-0000-0000000000bb';
select count(*) certs_kept from public.certificates where learner_id='00000000-0000-0000-0000-0000000000bb';
select public.purge_sample_content(false)->'after' after_purge;
reset role;
select public.housekeeping();
