# Mise en ligne — Académie Al-Bayan

Guide pas à pas pour publier la plateforme sur **academie-albayan.com**. Comptez une demi-journée, plus le délai de propagation DNS (quelques minutes à 24 h).

À chaque étape, la page **Administration › Système** du site indique ce qui est prêt et ce qui manque. Sur votre ordinateur, `npm run preflight` fait le même contrôle sur votre fichier `.env.local`, et `npm run preflight -- --online` teste aussi les connexions.

> Les commandes sont écrites pour PowerShell (Windows), à lancer depuis le dossier du projet `C:\Users\NIANG MOR\Desktop\Mor\Albayaan`.

---

## 0. Comptes à créer

| Service | Rôle | Offre conseillée |
|---|---|---|
| GitHub | héberge le code (dépôt **privé**), lance les contrôles et les sauvegardes | Gratuite |
| Supabase | base de données, comptes, fichiers | **Pro** : sauvegardes quotidiennes, pas de mise en veille du projet |
| Vercel | héberge le site | **Pro** : obligatoire pour un usage commercial, et pour la tâche planifiée toutes les 15 min |
| Stripe | paiements par carte, abonnements, factures | Sans abonnement (commission par paiement) |
| Resend | envoi des e-mails (notifications, rappels, connexion) | Gratuite pour commencer |
| Bureau d'enregistrement du domaine | academie-albayan.com | — |
| Zoom (facultatif) | création automatique des réunions | Selon votre usage |

---

## 1. Mettre le code sur GitHub

1. Créez un dépôt **privé** vide sur GitHub, par exemple `academie-albayan`.
2. Dans le dossier du projet :

```powershell
git init
git add .
git commit -m "Académie Al-Bayan : première version"
git branch -M main
git remote add origin https://github.com/<votre-compte>/academie-albayan.git
git push -u origin main
```

> Les deux fichiers d'automatisation GitHub sont livrés dans le dossier `outils-github` (l'outil de copie ne peut pas écrire directement dans un dossier `.github`). Avant le premier `git add`, renommez-le :
>
> ```powershell
> Rename-Item outils-github .github
> ```

Le fichier `.gitignore` exclut déjà `.env.local`, `node_modules`, `.next` et les sauvegardes : **aucun secret ne part sur GitHub**.

L'onglet **Actions** du dépôt lance alors automatiquement les contrôles (`.github/workflows/ci.yml`) : types, tests unitaires, construction du site, parcours dans un navigateur, accessibilité, migrations et règles de sécurité de la base. Une coche verte est requise avant chaque mise en production.

---

## 2. Supabase (production)

1. **New project** → nom `academie-albayan`, région **Europe** (Paris `eu-west-3` ou Francfort `eu-central-1`), mot de passe de base de données fort (conservez-le dans un gestionnaire de mots de passe).
2. Appliquez les migrations :

```powershell
npx supabase login
npx supabase link --project-ref <identifiant-du-projet>
npm run db:push
```

3. Chargez les référentiels (disciplines, niveaux, tarifs, questions du test) :
   *Project Settings › Database › Connection string* (mode **Session**), puis :

```powershell
$env:SUPABASE_DB_URL = "postgresql://postgres.<ref>:<mot-de-passe>@<hôte>:5432/postgres"
psql $env:SUPABASE_DB_URL -f supabase/seed.sql
# Facultatif : contenu d'exemple pour présenter le site avant d'avoir les vrais contenus
psql $env:SUPABASE_DB_URL -f supabase/seed_sample_content.sql
```

4. **Authentication › URL Configuration**
   - Site URL : `https://academie-albayan.com`
   - Redirect URLs : `https://academie-albayan.com/auth/callback` (ajoutez aussi l'adresse `*.vercel.app` du projet pour les aperçus)
5. **Authentication › Providers › Email** : confirmation d'e-mail **activée**, mot de passe de 8 caractères minimum.
6. **Authentication › Emails › SMTP Settings** : branchez Resend (voir § 4) — sans cela, Supabase n'envoie que quelques e-mails de connexion par heure.
7. **Authentication › Email Templates** : traduisez les modèles (confirmation, lien magique, réinitialisation) ; gardez la variable `{{ .ConfirmationURL }}`.
8. **Premier administrateur** : inscrivez-vous sur le site avec votre adresse, puis dans *SQL Editor* :

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'votre-adresse@academie-albayan.com');
```

Les autres comptes (enseignants, secrétariat) s'invitent ensuite depuis **Administration › Comptes**.

---

## 3. Domaine

Chez votre bureau d'enregistrement, laissez la zone DNS ouverte : vous y ajouterez les enregistrements de Vercel (§ 6) et de Resend (§ 4).

---

## 4. Resend (e-mails)

1. **Domains › Add domain** : `academie-albayan.com` (ou un sous-domaine d'envoi, par ex. `mail.academie-albayan.com`).
2. Ajoutez dans votre DNS les enregistrements indiqués (SPF, DKIM, et un DMARC `v=DMARC1; p=none;` pour commencer). Attendez le statut **Verified**.
3. **API Keys › Create** (accès « Sending ») → `RESEND_API_KEY`.
4. `EMAIL_FROM="Académie Al-Bayan <notifications@academie-albayan.com>"`, `EMAIL_REPLY_TO=contact@academie-albayan.com`.
5. Dans Supabase (§ 2.6) : hôte `smtp.resend.com`, port `465`, utilisateur `resend`, mot de passe = la clé API, expéditeur = la même adresse.

---

## 5. Stripe

1. Activez le compte (identité, coordonnées bancaires de l'académie).
2. **Paramètres › Image de marque** : logo, couleurs (émeraude `#0D4A3E`, argent `#A7B4AF`).
3. **Paramètres › E-mails clients** : activez l'envoi des reçus et des factures.
4. **Développeurs › Webhooks › Ajouter un point de terminaison**
   - URL : `https://academie-albayan.com/api/stripe/webhook`
   - Événements : `checkout.session.completed`, `invoice.paid`, `customer.subscription.updated`, `customer.subscription.deleted`, `charge.refunded`
   - Copiez le **secret de signature** → `STRIPE_WEBHOOK_SECRET`
5. **Développeurs › Clés API** : clé secrète `sk_live_…` → `STRIPE_SECRET_KEY`.

> Faites d'abord tout le parcours en **mode test** (clés `sk_test_…`, carte `4242 4242 4242 4242`) sur l'adresse d'aperçu Vercel, puis passez aux clés réelles pour la production.

Les montants viennent toujours de la base (Administration › Tarifs) : aucun produit n'est à créer dans Stripe.

---

## 6. Vercel

1. **Add New › Project** → importez le dépôt GitHub. Le cadre Next.js est détecté.
2. **Settings › Functions › Region** : Paris (`cdg1`) ou Francfort (`fra1`), au plus près de Supabase.
3. **Settings › Environment Variables** — pour l'environnement **Production** (reprenez `.env.example`) :

| Variable | Valeur |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://academie-albayan.com` |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase › Project Settings › API |
| `SUPABASE_SERVICE_ROLE_KEY` | idem (clé **service_role** — jamais dans une variable `NEXT_PUBLIC_…`) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | § 5 |
| `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO` | § 4 |
| `CRON_SECRET` | une longue chaîne aléatoire (40 caractères ou plus) |
| `BANK_ACCOUNT_HOLDER`, `BANK_IBAN`, `BANK_BIC` | coordonnées pour les virements |
| `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_CONTACT_PHONE`, `NEXT_PUBLIC_CONTACT_ADDRESS` | page Contact |
| `LEGAL_ENTITY_NAME`, `LEGAL_STATUS`, `LEGAL_REGISTRATION`, `LEGAL_ADDRESS`, `LEGAL_PUBLICATION_DIRECTOR`, `LEGAL_PRIVACY_EMAIL`, `LEGAL_VAT_NOTE`, `LEGAL_MEDIATOR` | pages légales |
| `ZOOM_ACCOUNT_ID`, `ZOOM_CLIENT_ID`, `ZOOM_CLIENT_SECRET` | facultatif |

   Pour l'environnement **Preview**, utilisez les clés Stripe **de test** (et idéalement un second projet Supabase) afin que les essais ne touchent jamais aux vraies données.

4. **Deploy**. Puis **Settings › Domains** : ajoutez `academie-albayan.com` et `www.academie-albayan.com` (redirection vers le domaine principal) et créez chez votre bureau d'enregistrement les enregistrements indiqués par Vercel. Le certificat HTTPS est automatique.
5. **Tâche planifiée** : `vercel.json` déclare `/api/cron/dispatch` toutes les 15 minutes (rappels, e-mails, entretien). Vercel l'appelle avec `CRON_SECRET`. Vérifiez dans **Administration › Système** que « Tâche planifiée » passe au vert dans le quart d'heure.

   *Si vous restez temporairement sur l'offre gratuite de Vercel* (limitée à une exécution par jour, sinon le déploiement échoue) : mettez `"schedule": "0 6 * * *"` dans `vercel.json`, puis faites appeler l'adresse toutes les 15 min par Supabase (*Database › Extensions* : activez `pg_cron` et `pg_net`, puis dans *SQL Editor*) :

```sql
select cron.schedule('albayan-dispatch', '*/15 * * * *', $$
  select net.http_get(
    url := 'https://academie-albayan.com/api/cron/dispatch',
    headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>')
  )
$$);
```

6. Après chaque modification de variable, **redéployez** (Deployments › … › Redeploy) : les valeurs sont figées à la construction.

---

## 6 bis. Application et notifications push

L'application s'installe depuis le site (page `/fr/application`) : rien à publier dans un store.

1. Générez une paire de clés VAPID (une seule fois, à conserver) :

```powershell
npx web-push generate-vapid-keys
```

2. Dans Vercel (Production), ajoutez : `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (clé publique), `VAPID_PRIVATE_KEY` (clé privée), `VAPID_SUBJECT=mailto:contact@academie-albayan.com`, `PUSH_WEBHOOK_SECRET` (longue chaîne aléatoire). Redéployez.
3. **Envoi immédiat** — Supabase › *Database › Webhooks › Create a new hook* :
   - Table : `public.notifications`, événements **Insert** et **Update**
   - Type : HTTP Request, méthode `POST`, URL `https://academie-albayan.com/api/push/hook`
   - En-tête HTTP : `x-webhook-secret` = la valeur de `PUSH_WEBHOOK_SECRET`

   Sans ce webhook, les notifications partent quand même, au passage suivant de la tâche planifiée (15 min au plus), et immédiatement pour les messages.
4. Test : sur un téléphone, installez l'application, ouvrez **Notifications › Activer les notifications**, puis **Tester**.

> Ne changez pas les clés VAPID une fois en service : tous les appareils devraient réactiver les notifications.

## 6 ter. Assistant de fiqh (facultatif)

La page `/fiqh` fonctionne sans configuration en **recherche dans les livres**. Pour activer l'assistant qui rédige les réponses :

1. Connectez-vous à la **Claude Console** (platform.claude.com ; l'ancienne adresse console.anthropic.com y redirige) avec le compte de l'académie. Achetez des **crédits prépayés** (Billing) : ils sont valables un an. Laissez la recharge automatique désactivée, ou fixez une **limite de dépense** (Limits) si vous l'activez.
2. Créez une clé API (Settings › API keys › Create key) : elle ne s'affiche **qu'une seule fois**, copiez-la tout de suite. Ajoutez-la dans Vercel : `ANTHROPIC_API_KEY` (et dans `.env.local` pour l'essai en local). Ne la collez jamais dans un message ni dans le code. Pour la production, préférez une clé dédiée, distincte de celle des essais, que vous pourrez révoquer sans rien casser.
3. Facultatif : `FIQH_DAILY_LIMIT` (500 questions par jour par défaut), `FIQH_MODEL` et `FIQH_MODEL_FAST` pour changer de modèle (si la console indique qu'un modèle n'est plus disponible, remplacez-le par l'un de ceux qu'elle propose).
4. Redéployez, puis posez une question sur `/fr/fiqh` : la réponse doit citer ses sources [1], [2]…

Mémoire : la page `/fiqh` charge un index d'environ 400 Mo en mémoire ; gardez la mémoire des fonctions Vercel à 1 Go au moins (2 Go par défaut avec Fluid Compute).

Coût indicatif : de l'ordre d'un centime par question avec les modèles par défaut. La clé ne quitte jamais le serveur.

**Livres de fiqh dans la bibliothèque.** Les PDF du dossier `fiqh/` (Mudawwana, Tahdhīb, Talqīn, Tafrīʿ, Nawādir, Bayān, ʿUyūn al-Adilla, Bughyat al-Muqtaṣid : 48 fichiers, environ 600 Mo) se versent dans la bibliothèque numérique avec une seule commande, lancée depuis le dossier du projet une fois Supabase configuré :

```powershell
npm run library:import -- --dry-run   # vérifie que les 48 fichiers sont bien là
npm run library:import                # envoie les fichiers et crée les fiches
```

Le catalogue (titres FR/AR/EN, auteurs, descriptions, nombre de pages) est dans `scripts/library-fiqh.json`. Les livres sont **réservés aux apprenants connectés** par défaut : ce sont des éditions modernes protégées par le droit d'auteur, ne les passez en accès libre (`"access": "public"`) qu'avec l'accord des éditeurs. Le fichier de la Bughya pèse 193 Mo : sur Supabase, relevez d'abord la taille maximale des fichiers (Storage › Settings) au-delà de 200 Mo. La commande peut être relancée sans risque : ce qui est déjà en ligne n'est pas renvoyé. Le dossier `fiqh/` est exclu de Git.

## 7. Sauvegardes

- **Supabase Pro** fait une sauvegarde quotidienne automatique (Database › Backups).
- **Copie indépendante chiffrée** : le dépôt contient `.github/workflows/backup.yml`, qui sauvegarde chaque nuit la base (schémas `public` et `auth`) en la chiffrant (AES-256) et la conserve 30 jours dans GitHub. Dans *GitHub › Settings › Secrets and variables › Actions*, créez :
  - `SUPABASE_DB_URL` : chaîne de connexion (mode Session)
  - `BACKUP_PASSPHRASE` : une phrase secrète, **à conserver aussi ailleurs** (sans elle, la sauvegarde est illisible)

  Lancez-la une première fois à la main : *Actions › Sauvegarde › Run workflow*.
- Les **fichiers** (supports de cours, copies, bibliothèque) sont dans Supabase Storage et ne sont pas inclus dans ces copies. Téléchargez-les ponctuellement depuis le tableau de bord Supabase, ou activez la réplication de stockage si votre offre la propose.

**Restaurer** une sauvegarde (sur un projet vide ou de secours) :

```powershell
gpg --decrypt albayan-AAAAMMJJ-HHMM.dump.gpg > albayan.dump
pg_restore --no-owner --clean --if-exists -d "<chaîne de connexion du projet cible>" albayan.dump
```

Testez la restauration une fois sur un projet Supabase de secours : une sauvegarde non testée n'est pas une sauvegarde.

---

## 8. Surveillance

- **Administration › Système** : état de la configuration, dernière exécution de la tâche planifiée, dernier événement Stripe, e-mails en attente, **journal des erreurs** (serveur, navigateur, webhooks, tâches planifiées ; conservé 90 jours).
- **Sonde de disponibilité** : `https://academie-albayan.com/api/health` répond `200` quand le site et la base fonctionnent, `503` sinon. Branchez-la sur un service de surveillance gratuit (UptimeRobot, Better Stack…) pour être alerté par e-mail ou SMS.
- Vercel › Logs pour le détail des requêtes.

---

## 9. Liste de contrôle du jour J

- [ ] `npm run preflight -- --online` sans point bloquant
- [ ] Administration › Système : tous les voyants au vert (ou justifiés)
- [ ] Vrais contenus saisis (Administration › Contenus) : enseignants, formations, conférence Al-Minbar, actualités, bibliothèque
- [ ] Tarifs vérifiés (Administration › Tarifs)
- [ ] Contenu d'exemple supprimé (Administration › Système)
- [ ] Pages légales relues par un juriste ; textes arabes relus
- [ ] Parcours complet en mode test : inscription → test → paiement carte → validation → groupe → séance → devoir → examen → attestation
- [ ] Virement : référence affichée, validation dans Administration › Virements
- [ ] E-mails reçus (inscription, rappel, message) et non classés en indésirables
- [ ] Passage de Stripe en mode réel, redéploiement, un paiement réel de faible montant puis remboursement
- [ ] Sonde `/api/health` surveillée
- [ ] Première sauvegarde GitHub réussie et phrase secrète rangée en lieu sûr
- [ ] Application installée sur un Android et un iPhone, notification d'essai reçue

## 10. Mettre à jour le site ensuite

1. Modifiez le code dans le dossier local, testez avec `npm run dev`.
2. `npm run test` (types + tests unitaires).
3. Nouvelle migration éventuelle : `npm run db:push`.
4. `git add . ; git commit -m "…" ; git push` → les contrôles GitHub passent, Vercel déploie automatiquement.
5. En cas de problème : Vercel › Deployments › version précédente › **Promote to Production** (retour arrière immédiat).
