-- Données de départ — modifiables ensuite depuis l'Espace Administration.

insert into public.disciplines (id, name, sort_order) values
  ('arabic',           '{"fr":"Langue arabe","ar":"اللغة العربية","en":"Arabic language"}', 1),
  ('quran',            '{"fr":"Coran","ar":"القرآن الكريم","en":"Qur''an"}', 2),
  ('islamic_sciences', '{"fr":"Sciences islamiques","ar":"العلوم الإسلامية","en":"Islamic sciences"}', 3)
on conflict (id) do nothing;

insert into public.levels (discipline_id, rank, name)
select d.id, l.rank, l.name::jsonb
from public.disciplines d
cross join (values
  (1, '{"fr":"Initiation","ar":"تمهيدي","en":"Starter"}'),
  (2, '{"fr":"Fondamental","ar":"أساسي","en":"Foundation"}'),
  (3, '{"fr":"Intermédiaire","ar":"متوسّط","en":"Intermediate"}'),
  (4, '{"fr":"Avancé","ar":"متقدّم","en":"Advanced"}')
) as l(rank, name)
on conflict (discipline_id, rank) do nothing;

-- Grille tarifaire de départ (montants en centimes)
insert into public.price_plans (code, product, course_format, billing, amount_cents, currency, label, description, features, is_featured, sort_order) values
  ('group_monthly', 'course', 'group', 'monthly', 4900, 'EUR',
   '{"fr":"Cours collectifs","ar":"الدروس الجماعية","en":"Group lessons"}',
   '{"fr":"Une petite classe de 5 à 10 apprenants, vivante et suivie.","ar":"قسم صغير من 5 إلى 10 متعلّمين، حيوي ومتابَع.","en":"A small, lively class of 5 to 10 learners, closely followed."}',
   '[{"fr":"Classe virtuelle en direct","ar":"قسم افتراضي مباشر","en":"Live virtual classroom"},
     {"fr":"Supports et replays","ar":"وسائل وتسجيلات","en":"Materials and replays"},
     {"fr":"Suivi de progression","ar":"متابعة التقدّم","en":"Progress tracking"}]',
   false, 10),
  ('pair_monthly', 'course', 'pair', 'monthly', 7900, 'EUR',
   '{"fr":"Cours en binôme","ar":"الدروس الثنائية","en":"Pair lessons"}',
   '{"fr":"À deux, pour progresser ensemble et s''entraîner mutuellement.","ar":"اثنان معًا، للتقدّم المشترك والتدرّب المتبادل.","en":"Two learners progressing together and practising with each other."}',
   '[{"fr":"Classe virtuelle en direct","ar":"قسم افتراضي مباشر","en":"Live virtual classroom"},
     {"fr":"Supports et replays","ar":"وسائل وتسجيلات","en":"Materials and replays"},
     {"fr":"Suivi de progression","ar":"متابعة التقدّم","en":"Progress tracking"}]',
   false, 20),
  ('individual_monthly', 'course', 'individual', 'monthly', 12000, 'EUR',
   '{"fr":"Cours individuels","ar":"الدروس الفردية","en":"One-to-one lessons"}',
   '{"fr":"Un enseignant, un apprenant : programme et rythme sur mesure.","ar":"أستاذ ومتعلّم: برنامج وإيقاع على المقاس.","en":"One teacher, one learner: a programme and pace made to measure."}',
   '[{"fr":"Programme personnalisé","ar":"برنامج مخصّص","en":"Personalised programme"},
     {"fr":"Horaires adaptés","ar":"مواعيد مرنة","en":"Flexible schedule"},
     {"fr":"Suivi de progression","ar":"متابعة التقدّم","en":"Progress tracking"}]',
   true, 30),
  ('individual_session', 'course', 'individual', 'per_session', 2500, 'EUR',
   '{"fr":"Séance individuelle","ar":"حصّة فردية","en":"Single one-to-one session"}',
   '{"fr":"À l''unité, sans engagement.","ar":"بالحصّة، دون التزام.","en":"Pay as you go, no commitment."}',
   '[]', false, 31),
  ('minbar_free', 'minbar', null, 'free', 0, 'EUR',
   '{"fr":"Conférences Al-Minbar","ar":"محاضرات المنبر","en":"Al-Minbar lectures"}',
   '{"fr":"Accès libre sur inscription, chaque mois.","ar":"دخول حرّ بالتسجيل، كل شهر.","en":"Free access on registration, every month."}',
   '[]', false, 40),
  ('placement_free', 'placement_test', null, 'free', 0, 'EUR',
   '{"fr":"Test de positionnement","ar":"اختبار تحديد المستوى","en":"Placement test"}',
   '{"fr":"Pour commencer au bon niveau.","ar":"للبدء من المستوى المناسب.","en":"To start at the right level."}',
   '[]', false, 50)
on conflict (code) do nothing;
