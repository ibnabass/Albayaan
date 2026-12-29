-- Notifications push : réservation des envois et droits sur les abonnements
insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values
  ('00000000-0000-0000-0000-0000000000bb', 'https://push.example.org/fatou', 'k', 'a');
delete from public.notifications;
select public.notify('00000000-0000-0000-0000-0000000000bb', 'announcement', '{"group":"Coran"}', '/fr/espace', null);
select public.notify('00000000-0000-0000-0000-0000000000aa', 'announcement', '{"group":"Coran"}', '/fr/espace', null);
do $$ declare n int; begin
  select count(*) into n from public.claim_push_batch(50);
  if n = 1 then raise notice 'OK only subscribed user is pushed'; else raise notice 'BAD pushed %', n; end if;
  select count(*) into n from public.claim_push_batch(50);
  if n = 0 then raise notice 'OK no double push'; else raise notice 'BAD double push %', n; end if;
end $$;
-- catégorie désactivée
insert into public.notification_settings (user_id, push_courses) values ('00000000-0000-0000-0000-0000000000bb', false)
  on conflict (user_id) do update set push_courses = false;
select public.notify('00000000-0000-0000-0000-0000000000bb', 'announcement', '{"group":"Coran"}', '/fr/espace', null);
do $$ begin
  if (select count(*) from public.claim_push_batch(50)) = 0 then raise notice 'OK category preference respected'; else raise notice 'BAD category ignored'; end if;
end $$;
-- message regroupé : nouveau push
select public.notify('00000000-0000-0000-0000-0000000000bb', 'message', '{"from":"Aïcha"}', '/fr/messages', '11111111-1111-1111-1111-111111111111', true);
select count(*) from public.claim_push_batch(50) \g /dev/null
update public.notifications set created_at = created_at - interval '1 minute' where kind = 'message';
select public.notify('00000000-0000-0000-0000-0000000000bb', 'message', '{"from":"Aïcha"}', '/fr/messages', '11111111-1111-1111-1111-111111111111', true);
do $$ begin
  if (select count(*) from public.claim_push_batch(50)) = 1 then raise notice 'OK merged message pushed again'; else raise notice 'BAD merged message not pushed'; end if;
end $$;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000aa',false) \g /dev/null
do $$ begin
  if (select count(*) from public.push_subscriptions) = 0 then raise notice 'OK teacher cannot see learner devices'; else raise notice 'BAD devices visible'; end if;
  perform public.claim_push_batch(5); raise notice 'BAD user can claim pushes';
exception when others then raise notice 'OK user cannot claim pushes'; end $$;
do $$ begin
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values ('00000000-0000-0000-0000-0000000000aa', 'https://push.example.org/x', 'k', 'a');
  raise notice 'BAD direct insert allowed';
exception when others then raise notice 'OK subscriptions only through the server'; end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000bb',false) \g /dev/null
do $$ begin
  if (select count(*) from public.push_subscriptions) = 1 then raise notice 'OK learner sees own device'; else raise notice 'BAD own device hidden'; end if;
end $$;
reset role;
