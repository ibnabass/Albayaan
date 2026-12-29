grant select,insert,update,delete on all tables in schema public to authenticated;
-- setup: names, admin dd, outsider cc
update profiles set full_name='Aïcha Diop' where id='00000000-0000-0000-0000-0000000000aa';
update profiles set full_name='Fatou Sow' where id='00000000-0000-0000-0000-0000000000bb';
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000000dd','admin@x') on conflict do nothing;
insert into profiles(id,full_name) values ('00000000-0000-0000-0000-0000000000dd','Secrétariat') on conflict (id) do nothing;
update profiles set role='admin' where id='00000000-0000-0000-0000-0000000000dd';
update profiles set role='teacher' where id='00000000-0000-0000-0000-0000000000aa';
update auth.users set email='fatou@x.org' where id='00000000-0000-0000-0000-0000000000bb';
update auth.users set email='aicha@x.org' where id='00000000-0000-0000-0000-0000000000aa';
delete from notifications; delete from email_outbox;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000bb',false) \g /dev/null
select string_agg(name||':'||role, ', ') learner_contacts from my_contacts();
select public.start_conversation('00000000-0000-0000-0000-0000000000aa', null, 'Question madd', 'Salam, combien de temps dure le madd lāzim ?') as c1 \gset
do $$ begin perform public.start_conversation('00000000-0000-0000-0000-0000000000cc', null, 'x','y'); raise notice 'BAD contact outsider'; exception when others then raise notice 'OK cannot contact outsider'; end $$;
select public.start_conversation('00000000-0000-0000-0000-0000000000aa', null, 'Autre', 'Deuxième message') = :'c1' as direct_reused;
select public.start_conversation(null, null, 'Facture', 'Bonjour, pouvez-vous m''envoyer ma facture ?') is not null as support_ok;
do $$ begin perform public.start_conversation(null, '22222222-2222-2222-2222-222222222222', 'x','y'); raise notice 'BAD learner group msg'; exception when others then raise notice 'OK learner cannot write to group'; end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000aa',false) \g /dev/null
select count(*) teacher_notifs, max((data->>'count')::int) merged_count from notifications;
select kind, unread, participants from my_conversations();
select jsonb_array_length(conversation_thread(:'c1')->'messages') msgs;
select count(*) unread_after_open from notifications where read_at is null;
insert into messages(conversation_id, sender_id, body) values (:'c1', '00000000-0000-0000-0000-0000000000aa', 'Six temps.');
select public.start_conversation(null, '22222222-2222-2222-2222-222222222222', 'Rappel', 'Révisez Al-Mulk') is not null as group_conv;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000cc',false) \g /dev/null
select count(*) outsider_conversations_0 from conversations;
select set_config('t.c1', :'c1', false) \g /dev/null
do $$ begin insert into messages(conversation_id, sender_id, body) values (current_setting('t.c1')::uuid, '00000000-0000-0000-0000-0000000000cc', 'intrus'); raise notice 'BAD outsider posted'; exception when others then raise notice 'OK outsider cannot post'; end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000dd',false) \g /dev/null
select count(*) admin_support_threads from my_conversations() where kind='support';
reset role;
-- triggers: announcement, homework, cancellation, grading
insert into group_announcements(group_id, body) values ('22222222-2222-2222-2222-222222222222','Pas de cours lundi');
insert into assignments(group_id,title,due_at) values ('22222222-2222-2222-2222-222222222222','Devoir test', now()+interval '10 hour');
update class_sessions set status='cancelled' where id='33333333-3333-3333-3333-333333333333';
update notification_settings set email_courses=false where false;
insert into notification_settings(user_id,email_courses) values ('00000000-0000-0000-0000-0000000000bb', true) on conflict do nothing;
select kind, count(*) from notifications where user_id='00000000-0000-0000-0000-0000000000bb' group by 1 order by 1;
select kind, to_email, scheduled_for > now() delayed from email_outbox order by created_at;
-- preferences off → no email
update notification_settings set email_courses=false where user_id='00000000-0000-0000-0000-0000000000bb';
insert into group_announcements(group_id, body) values ('22222222-2222-2222-2222-222222222222','Deuxième annonce');
select count(*) as announcement_emails_still_1 from email_outbox where kind='announcement';
-- reminders (insert a session tomorrow)
insert into class_sessions(group_id,starts_at,ends_at) values ('22222222-2222-2222-2222-222222222222', now()+interval '20 hour', now()+interval '21 hour');
select public.queue_reminders() as reminders_first, public.queue_reminders() as reminders_second;
select kind, count(*) from notifications where kind in ('session_day','homework_due') group by 1;
-- communiqué
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000dd',false) \g /dev/null
insert into communiques(id, subject, body, audience) values ('99999999-9999-9999-9999-999999999999','{"fr":"Vacances"}','{"fr":"L''académie ferme du 28 décembre au 2 janvier."}','learners');
select public.send_communique('99999999-9999-9999-9999-999999999999') recipients;
do $$ begin perform public.send_communique('99999999-9999-9999-9999-999999999999'); raise notice 'BAD resend'; exception when others then raise notice 'OK no double send'; end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000bb',false) \g /dev/null
do $$ begin perform public.send_communique('99999999-9999-9999-9999-999999999999'); raise notice 'BAD learner sends'; exception when others then raise notice 'OK learner cannot send communique'; end $$;
do $$ begin insert into notifications(user_id,kind) values ('00000000-0000-0000-0000-0000000000aa','message'); raise notice 'BAD forge notif'; exception when others then raise notice 'OK cannot forge notification'; end $$;
select count(*) fatou_sees_own_notifs from notifications;
reset role;
