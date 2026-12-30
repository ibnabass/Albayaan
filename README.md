# Academy Al Qalam — أكاديمية القلم

> **أكاديمية القلم للتربية والتعليم والتكوين** — « اِقْرَأْ، تَعَلَّمْ، تَرَبَّ، وَارْتَقِ » · « Lis, apprends, éduque-toi et progresse. »

Plateforme d'enseignement en ligne (langue arabe, Coran, sciences islamiques) — **Next.js 15 (App Router) · Supabase · Stripe · Tailwind CSS**, trilingue FR / AR (RTL) / EN, charte « Manuscrit Contemporain ».

---

## 1. Démarrer en local

```bash
npm install
cp .env.example .env.local     # puis remplir les valeurs
npm run dev                    # http://localhost:3000 → redirige vers /fr, /ar ou /en
```

Sans variables Supabase, le site tourne en **mode démo** : la page Tarifs affiche la grille de départ et l'administration s'ouvre en lecture.

## 2. Supabase (base de données, authentification, stockage)

1. Créer un projet sur supabase.com (région UE recommandée).
2. Appliquer le schéma :
   - avec la CLI : `supabase link --project-ref <ref>` puis `supabase db push`
   - ou coller `supabase/migrations/20261217000000_init.sql` puis `supabase/seed.sql` dans l'éditeur SQL.
3. Renseigner `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
4. Créer le premier administrateur : *Authentication › Users › Invite*, puis dans l'éditeur SQL :
   ```sql
   update public.profiles set role = 'admin' where id = '<uuid de l''utilisateur>';
   ```
5. *Authentication › URL Configuration* : ajouter `<NEXT_PUBLIC_SITE_URL>/auth/callback` aux URL de redirection.
6. Stockage des supports (PDF/audio/vidéo) : prévu à la phase « Bibliothèque » (buckets privés + URL signées).

**Rôles** : `learner` (par défaut), `parent`, `teacher`, `admin` — un utilisateur ne peut pas modifier son propre rôle (trigger + RLS).

## 3. Contenus publics (Phase 1)

Pages : `/[langue]` (accueil), `/formations` (+ fiche), `/enseignants` (+ profil), `/actualites` (+ article), `/contact`, `/al-minbar` (+ conférence), `/bibliotheque`.

- Schéma : `supabase/migrations/20261218000000_public_content.sql` (enseignants, formations, actualités, tableau d'affichage, messages de contact, Al-Minbar, bibliothèque) avec RLS : lecture publique du contenu publié, écriture admin.
- **Contenu d'exemple** : `src/content/sample/*.json` est l'unique source. Sans Supabase, le site l'affiche directement ; avec Supabase, `node scripts/build-sample-seed.mjs` génère `supabase/seed_sample_content.sql` à importer. Tout est marqué `is_sample` (mention « Contenu d'exemple » à l'écran) et se purge avant la mise en ligne (requêtes en fin de migration).
- Contact, inscriptions Al-Minbar et questionnaires passent par des Server Actions (clé `service_role`) ; anti-robots par champ caché + limite d'envois.
- Questionnaires : les bonnes réponses ne quittent jamais le serveur (vue `minbar_questions_public`), la correction est faite côté serveur.
- Bibliothèque : créer un bucket **privé** `library` (fichiers) et un bucket **public** `media` (photos des enseignants). `/api/library/[slug]` exige la connexion pour les ressources « Apprenants » et renvoie une URL signée d'1 h.
- Coordonnées de la page Contact : `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_CONTACT_PHONE`, `NEXT_PUBLIC_CONTACT_ADDRESS`.
- `sitemap.xml` trilingue (hreflang) et `robots.txt` générés automatiquement.

## 3 ter. Inscription & validation (Phase 2)

Parcours `/[langue]/inscription` (assistant en 6 étapes) : compte → formation → test de positionnement → format & créneaux → formule → récapitulatif et paiement.

- Migration `20261219000000_enrolment.sql` : `placement_questions` (+ vue publique sans bonnes réponses), `placement_attempts`, `enrolments` (statuts `pending_payment` → `awaiting_validation` → `active` / `rejected`), liens `payments.enrolment_id` et `subscriptions.enrolment_id`.
- Le test est corrigé côté serveur. Niveau conseillé = 1 + nombre de niveaux consécutifs entièrement réussis, ramené aux niveaux proposés par la formation. L'apprenant peut choisir un autre niveau ; l'admin confirme.
- Paiement : `src/lib/payments/checkout.ts` (Stripe Checkout ou virement avec référence). Le webhook Stripe et la validation d'un virement font passer l'inscription « à valider » (trigger `payments_enrolment`).
- Compte : `supabase.auth.signUp`. Si la confirmation d'e-mail est activée (recommandé), l'apprenant clique le lien et reprend son inscription : le brouillon est gardé dans le navigateur.
- Espace apprenant `/[langue]/espace/inscriptions` : suivi des inscriptions (paiement, validation, groupe, message de l'équipe).
- Back-office `/[langue]/admin` : tableau de bord, Inscriptions (test, niveau confirmé, groupe compatible avec places restantes, note, valider/refuser), Virements, Tarifs, Messages de contact.
- Les boutons « Choisir cette formule » de la page Tarifs ouvrent l'assistant avec la formule présélectionnée (`?formule=pair_monthly&paiement=virement`).

## 3 quater. Organisation des cours (Phase 3)

Migration `20261220000000_scheduling.sql`. Parcours :

1. **Admin → Groupes** : créer un groupe (programme, niveau, format 1/1 · binôme · collectif 5–10, enseignant, fuseau horaire, lien de classe virtuelle).
2. Dans la fiche du groupe : ajouter les apprenants (inscriptions validées compatibles), définir les **créneaux** hebdomadaires, puis **Générer les séances** (8 semaines, fermetures sautées, sans doublon — l'opération peut être relancée).
3. **Admin → Agenda** : vue semaine de toutes les séances + **fermetures** de l'académie (vacances).
4. **Espace enseignant** (`/enseignant`, rôle `teacher` relié à une fiche enseignant par `teachers.profile_id`) : semaine, bouton « Ouvrir la classe » (lien hôte), **appel** (présent / en retard / absent / excusé, sujet de la séance).
5. **Espace apprenant → Emploi du temps** : semaine dans son fuseau horaire, rejoindre la classe 10 min avant, **signaler une absence**, historique et taux d'assiduité.

Le bouton « Rejoindre » passe par `/api/sessions/[id]/join` : contrôle des droits, fenêtre horaire, journal des connexions, puis redirection vers Zoom (ou LiveKit/Daily plus tard, sans changer les pages).

## 3 quinquies. Espace enseignant (Phase 4)

Migration `20261221000000_teaching.sql` (crée aussi le bucket **privé** `course`, 200 Mo max par fichier).

- **Ma semaine** (`/enseignant`) : chiffres clés, semaine de cours, copies en attente.
- **Mes groupes → espace du groupe** : onglets Apprenants (assiduité, moyenne /20, dernier bilan ou dernière récitation), Supports (PDF, Word, audio, vidéo, image ou lien ; visibles ou masqués), Devoirs (échéance dans le fuseau du groupe, barème, support joint, fichier autorisé ou non), Annonces (épinglables).
- **Fiche de suivi d'un apprenant** : bilans par compétences (1 à 5, selon la discipline) avec orientation de niveau, partagés ou internes ; pour le Coran, **suivi de récitation** (sourate, versets vérifiés sur les 114 sourates, mémorisation / révision / lecture, appréciation) et versets acquis par sourate.
- **Copies à corriger** : note (plafonnée au barème par la base), appréciation, ou demande de reprise.
- Côté apprenant, **Mes cours** (`/espace/cours`) : devoirs à rendre (texte et/ou fichier, modifiable jusqu'à la correction, 7 jours de tolérance après l'échéance), supports, annonces, bilans partagés, notes, récitation.

Fichiers : le navigateur envoie directement vers Supabase Storage avec un jeton à usage unique préparé par le serveur après vérification des droits (pas de limite de taille de requête Vercel). Les téléchargements passent par `/api/course-files/...` : la ligne est lue avec la session de l'utilisateur (RLS), puis redirection vers une URL signée de 10 minutes. Un compte enseignant se crée en donnant le rôle `teacher` au profil et en reliant sa fiche : `update teachers set profile_id = '<uuid>' where slug = '...'`.

## 3 sexies. Examens, attestations, espace apprenant (Phase 5)

Migration `20261222000000_exams_certificates.sql`.

- **Espace apprenant** (`/espace`) : tableau de bord (prochain cours avec compte à rebours, à faire, progression par cours, dernières notes, annonces, attestations), Mes cours, Emploi du temps, Examens, Attestations, Inscriptions, Profil (nom, téléphone, langue, fuseau).
- **Examens** : l'enseignant crée un quiz ou un examen de niveau (fenêtre d'ouverture, durée, seuil, nombre de tentatives, correction visible ou non) et ses questions (choix unique, choix multiples, réponse rédigée). L'apprenant passe l'examen avec chronomètre et enregistrement automatique ; à la fin du temps la copie est remise d'office.
- **Sécurité** : les bonnes réponses ne sont jamais envoyées au navigateur ; tout passe par des fonctions SQL (`start_exam`, `exam_paper`, `save_answers`, `submit_attempt`, `grade_text_answers`) qui vérifient l'appartenance au groupe, la fenêtre, le nombre de tentatives et l'heure limite, et corrigent en base.
- **Attestations** : délivrées automatiquement à la réussite d'un examen de niveau (mention selon le pourcentage), ou à la main par l'enseignant (fin de formation, participation). Numéro `AB-AAAA-00001`, code de vérification, **PDF** en français, arabe ou anglais (`/api/certificates/[id]/pdf`) avec QR code vers la page publique **/verifier**.
- PDF : `pdf-lib` + `fontkit` ; le texte est mis en forme puis dessiné en contours (rendu exact de l'arabe). Polices dans `assets/fonts` (incluses au déploiement via `outputFileTracingIncludes`).

## 3 septies. Communication (Phase 6)

Migration `20261223000000_communication.sql`.

- **Messagerie** (`/messages`) : conversations directes, de groupe (enseignant → tout le groupe) et avec l'administration. Qui peut écrire à qui est décidé en base (`can_contact`) : admin ↔ tous, enseignant ↔ apprenants de ses groupes, parent → enseignants de ses enfants. Mises à jour en direct (Supabase Realtime), messages non lus, raccourcis « Écrire à l'enseignant / au groupe / à l'apprenant ».
- **Notifications** (`/notifications`, cloche dans l'en-tête) : créées automatiquement par déclencheurs — nouveau message, devoir, support, examen ouvert, note, devoir à reprendre, attestation, annonce, séance annulée, inscription validée ou refusée, communiqué — et par les **rappels automatiques** (séance la veille et 1 h avant, devoir à rendre sous 24 h, examen qui ferme, conférence Al-Minbar du lendemain, y compris pour les inscrits sans compte). Préférences e-mail par catégorie.
- **E-mails** : gabarit trilingue (sens RTL pour l'arabe) envoyé via **Resend** (`RESEND_API_KEY`, `EMAIL_FROM`). Les e-mails passent par une file (`email_outbox`) ; un message lu dans les 10 minutes n'est pas envoyé par e-mail ; nouvelles tentatives différées en cas d'échec.
- **Tâche planifiée** : `vercel.json` appelle `/api/cron/dispatch` toutes les 15 minutes (protégé par `CRON_SECRET`). Sur l'offre gratuite de Vercel (une exécution par jour), utilisez plutôt Supabase `pg_cron` + `pg_net` ou un service externe pour appeler cette adresse avec l'en-tête `Authorization: Bearer <CRON_SECRET>`.
- **Admin → Communication** : communiqués ciblés (tout le monde, apprenants, enseignants, parents ou un groupe ; FR obligatoire, AR/EN facultatifs ; e-mail ou non), tableau d'affichage (dates de début et de fin), suivi des envois d'e-mails et bouton « Traiter maintenant ».

## 3 octies. Administration complète et statistiques (Phase 7)

Migration `20261224000000_admin.sql` (crée aussi les buckets `media` public et `library` privé).

- **Statistiques** (`/admin/statistiques`) : apprenants actifs, encaissements, assiduité, attestations ; inscriptions et encaissements par mois (6, 12 ou 24 mois) ; réussite aux examens, devoirs rendus ; répartition par discipline, format et statut ; remplissage des groupes ; conférences Al-Minbar ; activité des enseignants. Calculées en base par `admin_stats()` (réservée aux administrateurs). **Exports CSV** (inscriptions, paiements, présences, comptes) lisibles directement dans Excel, protégés contre l'injection de formules.
- **Comptes** (`/admin/comptes`) : recherche, filtre par rôle, changement de rôle (impossible de se retirer ses propres droits ou de supprimer le dernier administrateur), suspension / réactivation (Supabase Auth), liaison d'un compte à sa fiche enseignant, liaison parent → enfant, **invitation par e-mail** avec rôle. Toutes ces actions sont inscrites au **journal d'administration**.
- **Contenus** (`/admin/contenus`) : éditeur trilingue des enseignants, formations (et leurs enseignants), actualités, conférenciers, conférences, questionnaires Al-Minbar et bibliothèque ; photos et fichiers envoyés directement dans le stockage. Les définitions des champs sont dans `src/lib/admin/cms.ts` : seuls ces champs peuvent être écrits. Le site public est mis à jour dès l'enregistrement.
- La suspension et l'invitation demandent `SUPABASE_SERVICE_ROLE_KEY` (déjà nécessaire pour les phases précédentes).

## 3 nonies. Fiabilisation et mise en ligne (Phase 8)

Migration `20261225000000_launch.sql`. **Guide complet de mise en ligne : [DEPLOIEMENT.md](DEPLOIEMENT.md).**

- **Administration › Système** : liste de contrôle de la configuration (sans jamais afficher de secret), dernière exécution de la tâche planifiée, dernier événement Stripe, e-mails en attente, journal des erreurs, suppression du contenu d'exemple.
- **Journal des erreurs** : toute erreur serveur (`src/instrumentation.ts`), navigateur (écrans d'erreur → `/api/log`), webhook Stripe ou tâche planifiée est enregistrée (jetons et clés masqués) ; conservation 90 jours.
- **Limitation de débit** partagée en base (`src/lib/ratelimit.ts`) : contact, inscriptions Al-Minbar, questionnaires, test de positionnement, création de compte, connexion, liens magiques et réinitialisations, vérification d'attestations, exports. Les adresses IP ne sont stockées que sous forme d'empreinte.
- **Mot de passe oublié** et **changement de mot de passe** (`/connexion/nouveau-mot-de-passe`).
- **RGPD** : pages Mentions légales, Confidentialité, Conditions générales (FR/AR/EN, complétées par les variables `LEGAL_*`) ; dans le profil, **export de toutes ses données** (JSON) et **demande de suppression** ; côté admin, **effacement** (anonymisation + conservation des pièces comptables + suppression du compte de connexion).
- **Écrans 404 et d'erreur** dans la charte, trilingues ; **sonde** `/api/health` pour un service de surveillance.
- **Politique de sécurité du contenu (CSP)** et en-têtes renforcés ; webhook Stripe : erreurs remontées pour que Stripe réessaie.
- **Accessibilité** : contrastes renforcés (`gold-600` et `ink-400` assombris pour atteindre 4,5:1), noms accessibles corrigés ; audit axe automatique (WCAG 2.1 AA).
- **Référencement** : image de partage, métadonnées Open Graph, données structurées (EducationalOrganization), pages légales dans le plan du site.

### Tests

```bash
npm run test          # types + tests unitaires (Vitest)
npm run test:db       # migrations + règles de sécurité sur un PostgreSQL de test (variables PGHOST, PGUSER…)
npx next build && npm run test:e2e   # parcours navigateur + accessibilité (Playwright ; « npx playwright install chromium » la première fois)
npm run preflight     # contrôle de .env.local avant mise en ligne (-- --online pour tester les connexions)
```

Les mêmes contrôles tournent sur GitHub à chaque envoi (`.github/workflows/ci.yml`) ; une sauvegarde chiffrée de la base est faite chaque nuit (`.github/workflows/backup.yml`).

## 3 decies. Application installable (Phase 9)

Migration `20261226000000_pwa.sql`. Le site s'installe comme une application (Android, iPhone, ordinateur), sans store.

- **Manifeste par langue** (`/fr|ar|en/manifest.webmanifest`) : nom, sens d'écriture, icônes (dont « maskable »), raccourcis (emploi du temps, cours, messages, Al-Minbar). Icônes dans `public/icons`.
- **Service worker** (`public/sw.js`) : fichiers statiques en cache, pages en « réseau d'abord » avec repli hors ligne (dernière version vue, sinon `/hors-ligne`). Les pages personnelles sont gardées à part et effacées à la déconnexion ; administration, connexion, messages, paiement et API ne sont jamais mis en cache. Une nouvelle version déclenche « Mettre à jour ». Pour forcer une mise à jour du cache, changer `VERSION` en tête du fichier.
- **Barre d'onglets** en bas de l'écran sur téléphone (espaces apprenant et enseignant, et partout une fois installée) ; **déconnexion** (`/auth/signout`) qui retire aussi l'abonnement push de l'appareil.
- **Page `/application`** : présentation, installation guidée selon l'appareil, code QR, questions fréquentes ; bandeau d'installation dans les espaces (téléphone).
- **Notifications push (Web Push)** : activation par appareil dans Notifications, préférences « E-mail / Téléphone » par catégorie, envoi immédiat via un webhook Supabase (`/api/push/hook`), après chaque message, et rattrapage par la tâche planifiée. Sur iPhone : iOS 16.4+, application ajoutée à l'écran d'accueil. Configuration : voir DEPLOIEMENT.md § 6 bis.
- Développement : le service worker n'est actif qu'en production (`npm run build && npm start`), ou avec `NEXT_PUBLIC_SW_DEV=1`.

## 3 undecies. Calculateur d'héritage (farāʾiḍ)

Page publique `/[locale]/heritage` (FR, AR, EN), lien dans le pied de page et le plan du site. Le calcul se fait entièrement dans le navigateur : rien n'est envoyé au serveur ni enregistré.

- **Moteur** : `src/lib/mawarith/engine.ts` (fractions exactes dans `fraction.ts`). Quatre écoles : hanafite, malikite, chafiite, hanbalite.
- **Couvert** : conjoints (jusqu'à 4 épouses), enfants et enfants du fils, parents, grand-père et grands-mères, frères et sœurs germains, consanguins et utérins, neveux, oncles et cousins paternels ; exclusions (ḥajb), ʿawl, radd, ʿUmariyyatān, mushtaraka, akdariyya, grand-père avec frères (méthode de Zayd, muʿādda) ; legs plafonné au tiers.
- **Divergences gérées** : grand-père et frères (hanafites), radd (malikites et chafiites : Trésor public par défaut, option « savants tardifs »), mushtaraka, grand-mère paternelle avec le père (hanbalites).
- **Non couvert** : dhawū al-arḥām, arrière-petits-enfants, enfant à naître, disparu, décès simultanés, testament obligatoire. École jaʿfarite non incluse (système différent).
- **Tests** : `tests/unit/mawarith.test.ts` (25 cas d'école) et `tests/e2e/heritage.spec.ts`.
- **Référence malikite : Seydi El Hadji Malick Sy (RTA), *al-Kawkab al-Munīr li-layl al-farāʾiḍ*.** Son nom figure sur le bouton Malikite, dans le résultat, le tableau comparatif et une section de présentation en bas de page. En mode malikite, chaque part, chaque exclusion et le reliquat sont accompagnés du vers du Cheikh (`src/lib/mawarith/kawkab.ts`). Règles alignées sur le poème : reliquat rendu aux héritiers à part fixe faute de Trésor public juste (al-Ṭurṭūshī ; case « Trésor public régulier » pour l'avis contraire) et cas de la Mālikiyya. Vers relevés dans le mémoire d'El Hadji Malick Diop (UCAD, 2018) : à vérifier sur l'édition imprimée.
- Textes : espace de noms `mawarith` des fichiers de traduction. Avertissement affiché : outil pédagogique, ni fatwa ni acte juridique.

## 3 duodecies. Calculateur de zakat

Page publique `/[locale]/zakat` (FR, AR, EN), lien dans le pied de page et le plan du site. Calcul dans le navigateur, rien n'est enregistré.

- **Moteur** : `src/lib/zakat/engine.ts`, tests `tests/unit/zakat.test.ts` et `tests/e2e/zakat.spec.ts`.
- **Couvert** : argent et comptes, or (avec carats), bijoux portés, argent métal, marchandises, créances, actions, dettes, année lunaire ; récoltes (10 %, 5 %, 7,5 %) ; chameaux, bovins, ovins et caprins ; zakat al-fitr.
- **Divergences gérées** : bijoux portés (soumis chez les hanafites seulement), dettes (non déduites chez les chafiites), or et argent non cumulés chez les chafiites, nisab de l'argent par défaut chez les hanafites, pas de nisab des récoltes chez les hanafites, bêtes nourries soumises chez les malikites seulement, chameaux au-delà de 120 chez les hanafites, zakat al-fitr en argent chez les hanafites.
- **Cinquième choix « al-Qaraḍāwī »** (*Fiqh al-Zakāt*) : nisab de l'or, bijoux portés exemptés, dettes déduites, bêtes au pâturage seulement, zakat al-fitr en argent permise, et onglet « Revenus » : salaires zakatés à l'encaissement (2,5 % s'ils atteignent le nisab), revenus locatifs à 10 % du net ou 5 % du brut. Dans les quatre écoles, cet onglet explique que le revenu rejoint l'épargne et suit l'année.
- **Référence malikite : Seydi El Hadji Malick Sy (RTA), *Kifāyat al-Rāghibīn*, chapitre 10** (divergences des imams sur la zakat des récoltes, p. 491-548) : carte de référence et citations du Cheikh (`src/lib/zakat/kifaya.ts`). Nature de la récolte à choisir ; l'arachide (*gerte*) est zakatée par précaution chez les malikites, versée en graines ; éloge de l'avis d'Abū Ḥanīfa ; billets de banque assimilés à l'or et l'argent (lettre d'al-Nazīfī qu'il rapporte) ; mise en garde contre la zakat versée au propriétaire de la terre ou hors des huit catégories. Citations relevées sur les images des pages : à vérifier sur l'édition.
- **Cours de l'or et de l'argent** : saisis par l'utilisateur (ils changent chaque jour). Valeurs fixes : nisab or 85 g, argent 595 g, récoltes 647 kg et ṣāʿ 2,156 kg (édition corrigée de *Fiqh al-Zakāt*, qui remplace 653 kg).

## 3 terdecies. Questions de fiqh (assistant malikite)

Page publique `/[locale]/fiqh` (FR, AR, EN), lien dans le pied de page et le plan du site.

- **Corpus** (8 ouvrages, 33 960 passages) :
  - *al-Mudawwana al-Kubrā* (4 vol.) ;
  - *al-Tahdhīb fī Ikhtiṣār al-Mudawwana* d'al-Barādhiʿī (vol. 1 à 3 ; le fichier « Ikhtissar 4 » reçu était un doublon du vol. 3) ;
  - *al-Nawādir wa-l-Ziyādāt* d'Ibn Abī Zayd al-Qayrawānī (vol. 1 à 14 ; le vol. 15 ne contient que les index) ;
  - *al-Bayān wa-l-Taḥṣīl* d'Ibn Rushd al-Jadd (vol. 1 à 18 ; les vol. 19 et 20 ne contiennent que les index) ;
  - *al-Tafrīʿ* d'Ibn al-Jallāb (vol. 1 ; les deux fichiers reçus étaient identiques) ;
  - *al-Talqīn* du Qāḍī ʿAbd al-Wahhāb ;
  - *ʿUyūn al-Adilla* d'Ibn al-Qaṣṣār (6 vol.) ;
  - *Bughyat al-Muqtaṣid*, commentaire de la *Bidāyat al-Mujtahid* d'Ibn Rushd al-Ḥafīd par cheikh Muḥammad b. Ḥammūd al-Wāʾilī : tomes 1 à 7 pour l'instant (le tome 7 en partie, jusqu'à la page 4 225 du PDF sur 10 208). Tomes et livres repérés grâce aux signets du PDF (`scripts/fiqh-bughya-outline.json`).

  Préparation : `scripts/fiqh-corpus.py` (OCR Tesseract arabe à 200 dpi, `--psm 6`, puis nettoyage). Texte des auteurs seulement : introductions, notes et index des éditeurs retirés. Les livres scannés ont été passés à l'OCR (quelques fautes possibles). Fichiers : `data/fiqh/corpus.json.gz` (passages, 15 Mo) et `data/fiqh/index.json.gz` (index de recherche, 8 Mo). Le premier appel après un démarrage à froid charge l'index (environ 1 s, 400 Mo de mémoire). Pour compléter la Bughya : OCR des pages 4 226 à 10 208 dans `<dossier>/ocr/bughya/NNNN.txt` (à côté des autres livres), puis, depuis le dossier du projet : `FIQH_ROOT=<dossier> python3 scripts/fiqh-corpus.py` (écrit `<dossier>/passages.jsonl`) et `npx esbuild scripts/build-fiqh-index.ts --bundle --platform=node --outfile=build-index.cjs && node build-index.cjs <dossier>/passages.jsonl` (réécrit `data/fiqh`).
- **Recherche** (gratuite, sans IA) : `src/lib/fiqh/` — normalisation de l'arabe, racinisation légère, classement BM25, glossaire français/anglais → arabe. Route `GET /api/fiqh/search`.
- **Assistant** : `POST /api/fiqh/ask`. La question est traduite en termes arabes du fiqh (modèle rapide), les 12 passages les plus proches sont cherchés, puis la réponse est rédigée dans la langue de l'utilisateur **à partir de ces passages seulement**, avec des renvois [n] vers les sources affichées. Si les passages ne répondent pas, l'assistant le dit. Avertissement : ni fatwa ni avis pour un cas personnel.
- **Coûts et abus** : 15 questions par heure et par IP, plafond global `FIQH_DAILY_LIMIT` par jour. Sans `ANTHROPIC_API_KEY`, ou si l'API ne répond pas, la page donne les passages des livres.
- **Reconstruire l'index** (après ajout d'un livre) : produire un fichier de passages au format JSON Lines, puis
  `npx esbuild scripts/build-fiqh-index.ts --bundle --platform=node --outfile=/tmp/fiqh-index.cjs && node /tmp/fiqh-index.cjs passages.jsonl`.
- Tests : `tests/unit/fiqh.test.ts`, `tests/e2e/fiqh.spec.ts`.

## 3 bis. Tarifs dynamiques

- Table `price_plans` : montant (en centimes), devise, facturation (`monthly`, `per_session`, `one_time`, `free`), format (`group` 5–10, `pair` 1/2, `individual` 1/1), intitulés/description/points forts en FR/AR/EN, visibilité, mise en avant, virement accepté, ordre.
- Modifiables dans **/[langue]/admin/tarifs** (rôle admin). Chaque modification est historisée dans `price_plan_history`.
- Aucun prix n'est écrit dans le code : le paiement Stripe est construit à partir du montant en base au moment du paiement (`price_data`). Changer un tarif dans l'admin suffit.
- Grille de départ (`seed.sql`) : collectif 49 €/mois · binôme 79 €/mois · individuel 120 €/mois ou 25 €/séance · Al-Minbar et test de positionnement gratuits.

## 4. Stripe (paiements, abonnements, factures)

1. Renseigner `STRIPE_SECRET_KEY`.
2. *Developers › Webhooks* : point de terminaison `<NEXT_PUBLIC_SITE_URL>/api/stripe/webhook` avec les événements
   `checkout.session.completed`, `invoice.paid`, `customer.subscription.updated`, `customer.subscription.deleted`, `charge.refunded`
   → copier le secret dans `STRIPE_WEBHOOK_SECRET`.
3. *Settings › Customer emails* : activer l'envoi des reçus (paiements réussis) et des factures, pour que les apprenants les reçoivent automatiquement par e-mail.
4. En local : `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

**Virement bancaire** : l'apprenant reçoit une référence `AB-XXXXXX` et les coordonnées (`BANK_*`). Le paiement reste `awaiting_validation` jusqu'à validation dans **/[langue]/admin/paiements**.

## 5. Visio (architecture interchangeable)

`src/lib/video/` expose une interface `VideoProvider` (`createMeeting`, `getJoinUrl`, `deleteMeeting`).

- `VIDEO_PROVIDER=zoom` (défaut) — mode **liens** : on colle le lien Zoom de chaque séance ; mode **automatique** si `ZOOM_ACCOUNT_ID/CLIENT_ID/CLIENT_SECRET` (app Server-to-Server OAuth) sont fournis.
- `livekit` et `daily` : emplacements prêts, à implémenter le jour de la bascule.
- Chaque séance mémorise son fournisseur (`class_sessions.video_provider`) : changer d'outil ne casse pas l'historique. La salle s'ouvre 10 min avant le début (`canJoin`).

## 6. Déploiement Vercel & domaine

1. Importer le dépôt dans Vercel (framework détecté automatiquement).
2. Ajouter toutes les variables de `.env.example` (Production + Preview).
3. Domaine, e-mails, Stripe réel, tâche planifiée, sauvegardes : suivre [DEPLOIEMENT.md](DEPLOIEMENT.md).

## 7. Structure

```
src/
  app/[locale]/            pages trilingues (accueil, tarifs, connexion, paiement, admin)
  app/api/checkout         création du paiement (Stripe ou virement)
  app/api/stripe/webhook   synchronisation Stripe → base
  app/auth/callback        retour du lien de connexion
  components/site          en-tête, pied de page, ornements (khatam, arches)
  components/pricing       page Tarifs
  components/admin         éditeur de tarifs
  components/home          sections de l'accueil (hero, académie, formations, enseignants, Al-Minbar, bibliothèque, actualités, appel à l'action)
  components/ui            briques partagées (en-têtes de section, arches, filtres, compte à rebours, apparition au défilement)
  components/{programs,teachers,news,minbar,library,contact}   cartes et formulaires par rubrique
  content/sample           contenu d'exemple trilingue (source unique démo + seed)
  components/learner       prototype du tableau de bord apprenant (étape 2, non routé)
  i18n/                    langues, sens de lecture, messages FR/AR/EN
  lib/                     env, supabase, auth & rôles, tarifs, visio, paiements, l10n (dates/langues)
  lib/content              types + requêtes du contenu public (repli sur le contenu d'exemple)
supabase/migrations        schéma + sécurité (RLS)
supabase/seed.sql          référentiel + grille tarifaire de départ
supabase/seed_sample_content.sql   contenu d'exemple (généré)
scripts/build-sample-seed.mjs      générateur du seed d'exemple
preview/                   aperçu autonome des écrans (node preview/build.mjs)
```

## 8. Sécurité (déjà en place)

- Row Level Security sur toutes les tables ; écritures sensibles (webhooks, virements) via la clé `service_role` côté serveur uniquement.
- Double contrôle admin : vérification du rôle dans les Server Actions + politiques RLS.
- Montants toujours relus en base côté serveur (jamais transmis par le navigateur).
- Signature des webhooks Stripe vérifiée ; redirections limitées aux chemins internes.
- En-têtes HTTP : Content-Security-Policy, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, COOP.
- Limitation de débit sur tous les formulaires publics et la connexion ; pots de miel anti-robots.
- Journal des erreurs, sonde de disponibilité, sauvegardes chiffrées quotidiennes (GitHub Actions) en plus de celles de Supabase.
- RGPD : export des données, demande de suppression, anonymisation, cookies strictement nécessaires uniquement.
- Polices auto-hébergées (aucun appel à Google côté visiteur).

Pistes ultérieures : double authentification pour les administrateurs (Supabase MFA), réplication des fichiers du stockage.
