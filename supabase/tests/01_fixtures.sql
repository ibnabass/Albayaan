-- Données de test : un enseignant (aa), une apprenante (bb), un compte extérieur (cc), un administrateur (dd),
-- un groupe Coran en binôme (aa enseigne à bb).
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000aa', 'aicha@x.org'),
  ('00000000-0000-0000-0000-0000000000bb', 'fatou@x.org'),
  ('00000000-0000-0000-0000-0000000000cc', 'outsider@x.org'),
  ('00000000-0000-0000-0000-0000000000dd', 'admin@x.org');
update public.profiles set full_name = 'Aïcha Diop', role = 'teacher' where id = '00000000-0000-0000-0000-0000000000aa';
update public.profiles set full_name = 'Fatou Sow' where id = '00000000-0000-0000-0000-0000000000bb';
update public.profiles set role = 'admin', full_name = 'Secrétariat' where id = '00000000-0000-0000-0000-0000000000dd';
insert into public.course_groups (id, name, discipline_id, format, teacher_id, capacity_min, capacity_max, program_id)
values ('22222222-2222-2222-2222-222222222222', 'Coran — binôme', 'quran', 'pair', '00000000-0000-0000-0000-0000000000aa', 1, 2,
        (select id from public.programs where discipline_id = 'quran' order by sort_order limit 1));
insert into public.group_members (group_id, learner_id) values ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-0000000000bb');
