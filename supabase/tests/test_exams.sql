grant select,insert,update,delete on all tables in schema public to authenticated;
grant usage on all sequences in schema public to authenticated;
insert into exams(id,group_id,title,kind,opens_at,closes_at,duration_min,pass_mark,is_published,created_by) values
 ('66666666-6666-6666-6666-666666666666','22222222-2222-2222-2222-222222222222','Examen niveau 2','level',now()-interval '1 hour',now()+interval '1 day',30,60,true,'00000000-0000-0000-0000-0000000000aa');
insert into exam_questions(id,exam_id,position,type,prompt,options,correct,points) values
 ('77777777-0000-0000-0000-000000000001','66666666-6666-6666-6666-666666666666',1,'single','Q1',array['a','b','c'],array[1],2),
 ('77777777-0000-0000-0000-000000000002','66666666-6666-6666-6666-666666666666',2,'multiple','Q2',array['a','b','c'],array[0,2],2),
 ('77777777-0000-0000-0000-000000000003','66666666-6666-6666-6666-666666666666',3,'text','Q3 libre','{}','{}',1);
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000bb',false) \g /dev/null
select count(*) learner_sees_questions_0 from exam_questions;
select public.start_exam('66666666-6666-6666-6666-666666666666') is not null as started;
select (public.exam_paper((select id from exam_attempts limit 1))->'questions'->0->'correct') = 'null'::jsonb as correct_hidden;
select public.start_exam('66666666-6666-6666-6666-666666666666') = (select id from exam_attempts limit 1) as resume_same;
update exam_attempts set score = 100;
select count(*) direct_update_blocked_0 from exam_attempts where score = 100;
select public.submit_attempt((select id from exam_attempts limit 1), '{"77777777-0000-0000-0000-000000000001":[1],"77777777-0000-0000-0000-000000000002":[2,0],"77777777-0000-0000-0000-000000000003":"Ma réponse"}');
select status, auto_score, score from exam_attempts;
do $$ begin perform public.start_exam('66666666-6666-6666-6666-666666666666'); raise notice 'BAD 2nd attempt'; exception when others then raise notice 'OK only 1 attempt: %', sqlerrm; end $$;
do $$ begin perform public.grade_text_answers((select id from exam_attempts limit 1), '{"77777777-0000-0000-0000-000000000003":1}', 'x'); raise notice 'BAD learner grades'; exception when others then raise notice 'OK learner cannot grade'; end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000aa',false) \g /dev/null
select public.grade_text_answers((select id from exam_attempts limit 1), '{"77777777-0000-0000-0000-000000000003":5}', 'Très bien');
select status, score, max_score, percent, passed from exam_attempts;
select serial, verify_code ~ '^[0-9A-F]{10}$' code_ok, learner_name, mention, level_rank from certificates;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000cc',false) \g /dev/null
select count(*) outsider_certs_0 from certificates;
do $$ begin perform public.start_exam('66666666-6666-6666-6666-666666666666'); raise notice 'BAD outsider'; exception when others then raise notice 'OK outsider cannot start'; end $$;
reset role;
select verify_code as vc from public.certificates limit 1 \gset
set role anon;
select public.verify_certificate(:'vc')->>'serial' as anon_verify, public.verify_certificate('NOPE') is null as unknown_null;
reset role;
insert into exams(id,group_id,title,opens_at,closes_at,duration_min,is_published) values ('66666666-6666-6666-6666-666666666667','22222222-2222-2222-2222-222222222222','Quiz',now()-interval '2 hour',now()+interval '1 day',10,true);
insert into exam_questions(exam_id,type,prompt,options,correct) values ('66666666-6666-6666-6666-666666666667','single','Q?',array['x','y'],array[0]);
insert into exam_attempts(id,exam_id,learner_id,deadline_at,started_at,max_score,answers) select '88888888-8888-8888-8888-888888888888','66666666-6666-6666-6666-666666666667','00000000-0000-0000-0000-0000000000bb',now()-interval '20 min',now()-interval '30 min',1, jsonb_build_object(q.id::text, '[0]'::jsonb) from exam_questions q where exam_id='66666666-6666-6666-6666-666666666667';
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000bb',false) \g /dev/null
select public.save_answers('88888888-8888-8888-8888-888888888888','{}') as late_save_accepted;
select public.exam_paper('88888888-8888-8888-8888-888888888888')->'attempt'->>'status' as expired_status, (select percent from exam_attempts where id='88888888-8888-8888-8888-888888888888') pct;
reset role;
