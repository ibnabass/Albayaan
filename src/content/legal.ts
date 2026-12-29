import type { Locale } from "@/i18n/config";

/**
 * Textes légaux (FR / AR / EN). Les informations propres à l'académie viennent des variables
 * d'environnement LEGAL_* (voir .env.example) et remplacent les marqueurs {entity}, {address}…
 * La version française fait foi. À faire relire par un juriste avant la mise en ligne.
 */
export type LegalPage = "mentions" | "privacy" | "terms";
export type LegalDoc = { title: string; lead: string; sections: { h: string; p: string[] }[] };

export const LEGAL_SLUGS: Record<LegalPage, string> = { mentions: "mentions-legales", privacy: "confidentialite", terms: "conditions" };
export const LEGAL_UPDATED = "2026-12-19";

const FR: Record<LegalPage, LegalDoc> = {
  mentions: {
    title: "Mentions légales",
    lead: "Informations sur l'éditeur et l'hébergement du site {site}.",
    sections: [
      { h: "Éditeur", p: ["{entity} — {status}.", "Immatriculation : {registration}.", "Adresse : {address}.", "Contact : {email}{phone}.", "{vat}"] },
      { h: "Directeur de la publication", p: ["{director}."] },
      { h: "Hébergement", p: [
        "Site : Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis — vercel.com.",
        "Base de données, comptes et fichiers : Supabase Inc. — supabase.com. Les données sont hébergées dans un centre de données situé dans l'Union européenne.",
      ] },
      { h: "Propriété intellectuelle", p: [
        "Les textes, supports de cours, enregistrements, éléments graphiques et la marque « Académie Al-Bayan » sont protégés. Toute reproduction ou diffusion sans autorisation écrite de l'académie est interdite, sauf usage personnel dans le cadre de la formation.",
        "Polices de caractères sous licence libre (SIL Open Font License) : Playfair Display, Plus Jakarta Sans, Amiri, IBM Plex Sans Arabic. Icônes : Lucide (licence ISC).",
      ] },
      { h: "Signaler un contenu", p: ["Pour signaler un contenu ou une erreur, écrivez à {email}."] },
    ],
  },
  privacy: {
    title: "Politique de confidentialité",
    lead: "Comment l'académie collecte, utilise et protège vos données personnelles, et comment exercer vos droits.",
    sections: [
      { h: "Responsable du traitement", p: ["{entity}, {address}. Pour toute question relative à vos données : {privacyEmail}."] },
      { h: "Données collectées", p: [
        "Compte : nom, adresse e-mail, téléphone (facultatif), langue, fuseau horaire, rôle.",
        "Inscription : formation choisie, niveau, résultats du test de positionnement, format et créneaux souhaités, informations sur l'apprenant inscrit par un parent.",
        "Paiement : formule, montants, références de virement, identifiants Stripe. Les numéros de carte sont traités uniquement par Stripe et ne sont jamais reçus par l'académie.",
        "Suivi pédagogique : présences, devoirs et copies, notes, bilans, suivi de récitation, examens, attestations.",
        "Communication : messages échangés sur la plateforme, notifications, préférences d'e-mails.",
        "Al-Minbar et contact : nom et e-mail d'inscription aux conférences, réponses aux questionnaires, messages du formulaire de contact.",
        "Données techniques : journaux de connexion aux classes virtuelles, journaux d'erreurs, empreinte (non réversible) de l'adresse IP pour limiter les abus.",
      ] },
      { h: "Finalités et bases légales", p: [
        "Exécution du contrat de formation : création du compte, inscription, organisation des cours, suivi pédagogique, attestations, messagerie.",
        "Obligation légale : conservation des pièces comptables et factures.",
        "Intérêt légitime : sécurité de la plateforme (prévention des abus, journal des erreurs), amélioration des formations, statistiques internes anonymisées.",
        "Consentement : inscription aux conférences Al-Minbar et réception des communiqués, que vous pouvez désactiver à tout moment dans vos préférences de notifications.",
      ] },
      { h: "Destinataires et sous-traitants", p: [
        "Vos données sont accessibles uniquement aux personnes qui en ont besoin : votre enseignant (pour ses groupes), l'administration de l'académie et, pour les mineurs, le parent responsable du compte.",
        "Sous-traitants techniques : Supabase (hébergement des données, Union européenne), Vercel (hébergement du site), Stripe (paiement par carte), Resend (envoi des e-mails), Zoom (classes virtuelles). Certains sont établis aux États-Unis ; les transferts sont encadrés par les clauses contractuelles types de la Commission européenne ou le cadre de protection des données UE–États-Unis.",
        "Aucune donnée n'est vendue ni utilisée à des fins publicitaires.",
      ] },
      { h: "Durées de conservation", p: [
        "Compte et suivi pédagogique : pendant la durée de la relation, puis 3 ans après la dernière activité, sauf demande de suppression.",
        "Pièces comptables (paiements, factures) : 10 ans, conformément au Code de commerce ; elles sont détachées de votre identité en cas de suppression du compte.",
        "Attestations délivrées : conservées pour permettre leur vérification par un tiers.",
        "Messages du formulaire de contact : 3 ans. Journaux d'erreurs : 90 jours. Historique des e-mails envoyés : 6 mois. Données anti-abus : 24 heures.",
      ] },
      { h: "Mineurs", p: ["Les apprenants de moins de 15 ans sont inscrits par un parent ou responsable légal, qui gère le compte et peut exercer leurs droits."] },
      { h: "Vos droits", p: [
        "Vous disposez d'un droit d'accès, de rectification, d'effacement, de limitation, d'opposition et de portabilité de vos données.",
        "Depuis votre espace (Profil › Mes données), vous pouvez télécharger l'ensemble de vos données au format JSON et demander la suppression de votre compte. Vous pouvez aussi écrire à {privacyEmail}. Nous répondons dans un délai d'un mois.",
        "Si vous estimez que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la CNIL (cnil.fr).",
      ] },
      { h: "Cookies", p: [
        "Le site n'utilise que des cookies strictement nécessaires à son fonctionnement : la session de connexion (cookies « sb-… ») et la langue choisie (« NEXT_LOCALE »). Ils ne nécessitent pas de consentement.",
        "Aucun cookie de mesure d'audience, de publicité ou de réseau social n'est déposé. Les polices sont hébergées par le site lui-même. Seuls les replays des conférences Al-Minbar sont intégrés depuis YouTube, en mode « confidentialité renforcée » (youtube-nocookie.com), uniquement sur les pages de replay.",
      ] },
      { h: "Sécurité", p: ["Connexions chiffrées (HTTPS), mots de passe chiffrés par le service d'authentification, contrôle d'accès en base de données pour chaque rôle, fichiers privés accessibles uniquement par des liens temporaires, sauvegardes quotidiennes."] },
    ],
  },
  terms: {
    title: "Conditions générales",
    lead: "Conditions d'utilisation de la plateforme et conditions de vente des formations de l'académie.",
    sections: [
      { h: "Objet", p: ["Les présentes conditions régissent l'utilisation du site {site} et l'inscription aux formations de {entity} (langue arabe, Coran, sciences islamiques), en cours individuels, en binôme ou en groupe, à distance."] },
      { h: "Compte", p: ["L'inscription nécessite un compte personnel. Vous vous engagez à fournir des informations exactes et à garder votre mot de passe confidentiel. Un parent peut inscrire et suivre un enfant mineur depuis son propre compte."] },
      { h: "Inscription et test de positionnement", p: ["Le test de positionnement est gratuit et indicatif. L'académie confirme le niveau et l'affectation dans un groupe compatible. L'inscription devient définitive après paiement et validation par l'administration ; en cas d'impossibilité d'affectation, les sommes versées sont intégralement remboursées."] },
      { h: "Tarifs", p: ["Les tarifs en vigueur sont affichés sur la page Tarifs et rappelés avant le paiement. {vat} Les conférences Al-Minbar et le test de positionnement sont gratuits."] },
      { h: "Paiement", p: [
        "Paiement par carte via Stripe (abonnement mensuel ou paiement à la séance) ou par virement bancaire avec la référence indiquée. Les factures et reçus sont envoyés par e-mail et disponibles dans votre espace.",
        "L'abonnement mensuel est reconduit chaque mois. Il peut être résilié à tout moment par message à l'académie ; la résiliation prend effet à la fin de la période déjà payée.",
      ] },
      { h: "Droit de rétractation", p: ["Si vous êtes un consommateur, vous disposez de 14 jours après l'inscription pour vous rétracter, par message à {email}. Si vous avez demandé que les cours commencent avant la fin de ce délai, le montant correspondant aux séances déjà suivies reste dû."] },
      { h: "Déroulement des cours", p: [
        "Les cours ont lieu en classe virtuelle aux horaires communiqués dans l'emploi du temps, affiché dans votre fuseau horaire. Le lien de connexion est accessible depuis votre espace peu avant chaque séance.",
        "Merci de signaler toute absence depuis votre espace dès que possible. Les modalités de rattrapage sont précisées par l'enseignant du groupe. Une séance annulée par l'académie est reportée ou remboursée.",
        "Une attitude respectueuse est attendue envers les enseignants et les autres apprenants ; tout manquement grave peut entraîner la suspension du compte.",
      ] },
      { h: "Supports et attestations", p: ["Les supports de cours sont réservés à un usage personnel. Les attestations sont délivrées selon les résultats aux examens de niveau ou la participation ; chacune porte un code permettant sa vérification en ligne."] },
      { h: "Responsabilité", p: ["L'académie met tout en œuvre pour assurer la disponibilité de la plateforme mais ne peut garantir l'absence d'interruption, notamment en cas de maintenance ou de défaillance d'un service tiers (connexion internet, visioconférence)."] },
      { h: "Données personnelles", p: ["Le traitement de vos données est décrit dans la politique de confidentialité."] },
      { h: "Litiges", p: ["Les présentes conditions sont soumises au droit français. En cas de différend, une solution amiable est recherchée en priorité. Le consommateur peut recourir gratuitement au médiateur de la consommation : {mediator}."] },
    ],
  },
};

const EN: Record<LegalPage, LegalDoc> = {
  mentions: {
    title: "Legal notice",
    lead: "Information about the publisher and hosting of {site}.",
    sections: [
      { h: "Publisher", p: ["{entity} — {status}.", "Registration: {registration}.", "Address: {address}.", "Contact: {email}{phone}.", "{vat}"] },
      { h: "Publication director", p: ["{director}."] },
      { h: "Hosting", p: [
        "Website: Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, United States — vercel.com.",
        "Database, accounts and files: Supabase Inc. — supabase.com. Data is hosted in a data centre located in the European Union.",
      ] },
      { h: "Intellectual property", p: [
        "Texts, course materials, recordings, graphic elements and the “Al-Bayan Academy” name are protected. Any reproduction or distribution without the academy's written permission is prohibited, except for personal use within a course.",
        "Open-licence typefaces (SIL Open Font License): Playfair Display, Plus Jakarta Sans, Amiri, IBM Plex Sans Arabic. Icons: Lucide (ISC licence).",
      ] },
      { h: "Reporting content", p: ["To report content or an error, write to {email}."] },
    ],
  },
  privacy: {
    title: "Privacy policy",
    lead: "How the academy collects, uses and protects your personal data, and how to exercise your rights. The French version prevails.",
    sections: [
      { h: "Data controller", p: ["{entity}, {address}. For any question about your data: {privacyEmail}."] },
      { h: "Data we collect", p: [
        "Account: name, email address, phone (optional), language, time zone, role.",
        "Enrolment: chosen programme, level, placement test results, preferred format and time slots, details of a learner enrolled by a parent.",
        "Payment: plan, amounts, bank transfer references, Stripe identifiers. Card numbers are handled by Stripe only and never reach the academy.",
        "Learning records: attendance, homework and submissions, grades, progress reports, recitation records, exams, certificates.",
        "Communication: messages exchanged on the platform, notifications, email preferences.",
        "Al-Minbar and contact: name and email used to register for talks, questionnaire answers, contact form messages.",
        "Technical data: virtual-class join logs, error logs, a non-reversible fingerprint of the IP address to prevent abuse.",
      ] },
      { h: "Purposes and legal bases", p: [
        "Performance of the training contract: account, enrolment, class organisation, learning follow-up, certificates, messaging.",
        "Legal obligation: keeping accounting records and invoices.",
        "Legitimate interest: platform security (abuse prevention, error log), improving courses, anonymised internal statistics.",
        "Consent: Al-Minbar registrations and announcements, which you can switch off at any time in your notification preferences.",
      ] },
      { h: "Recipients and processors", p: [
        "Your data is only available to those who need it: your teacher (for their groups), the academy's administration and, for minors, the parent who manages the account.",
        "Technical processors: Supabase (data hosting, European Union), Vercel (website hosting), Stripe (card payments), Resend (email delivery), Zoom (virtual classes). Some are based in the United States; transfers rely on the European Commission's standard contractual clauses or the EU–US Data Privacy Framework.",
        "No data is sold or used for advertising.",
      ] },
      { h: "Retention", p: [
        "Account and learning records: for the duration of the relationship, then 3 years after the last activity, unless you ask for deletion.",
        "Accounting records (payments, invoices): 10 years, as required by French law; they are detached from your identity if your account is deleted.",
        "Issued certificates: kept so that third parties can verify them.",
        "Contact form messages: 3 years. Error logs: 90 days. Sent email history: 6 months. Anti-abuse data: 24 hours.",
      ] },
      { h: "Minors", p: ["Learners under 15 are enrolled by a parent or legal guardian, who manages the account and can exercise their rights."] },
      { h: "Your rights", p: [
        "You have the right to access, rectify, erase, restrict, object to and port your data.",
        "From your space (Profile › My data) you can download all your data as a JSON file and request the deletion of your account. You can also write to {privacyEmail}. We reply within one month.",
        "If you believe your rights are not respected, you may lodge a complaint with the CNIL (cnil.fr).",
      ] },
      { h: "Cookies", p: [
        "The site only uses cookies that are strictly necessary: the sign-in session (“sb-…” cookies) and your chosen language (“NEXT_LOCALE”). They do not require consent.",
        "No analytics, advertising or social-network cookies are set. Fonts are served by the site itself. Only Al-Minbar replays are embedded from YouTube, in privacy-enhanced mode (youtube-nocookie.com), and only on replay pages.",
      ] },
      { h: "Security", p: ["Encrypted connections (HTTPS), passwords hashed by the authentication service, database access control for every role, private files available only through temporary links, daily backups."] },
    ],
  },
  terms: {
    title: "Terms and conditions",
    lead: "Terms of use of the platform and terms of sale of the academy's courses. The French version prevails.",
    sections: [
      { h: "Purpose", p: ["These terms govern the use of {site} and enrolment in the courses of {entity} (Arabic, Qur'an, Islamic sciences), taught online one-to-one, in pairs or in groups."] },
      { h: "Account", p: ["Enrolling requires a personal account. You agree to provide accurate information and keep your password confidential. A parent may enrol and follow a minor from their own account."] },
      { h: "Enrolment and placement test", p: ["The placement test is free and indicative. The academy confirms the level and places the learner in a suitable group. Enrolment becomes final after payment and approval by the administration; if no placement is possible, all sums paid are refunded in full."] },
      { h: "Prices", p: ["Current prices are shown on the Pricing page and confirmed before payment. {vat} Al-Minbar talks and the placement test are free."] },
      { h: "Payment", p: [
        "Payment by card through Stripe (monthly subscription or pay per session) or by bank transfer with the reference provided. Invoices and receipts are emailed and available in your space.",
        "The monthly subscription renews every month. It can be cancelled at any time by messaging the academy; cancellation takes effect at the end of the period already paid.",
      ] },
      { h: "Right of withdrawal", p: ["If you are a consumer, you have 14 days after enrolling to withdraw, by writing to {email}. If you asked for classes to start before the end of that period, the amount for sessions already attended remains due."] },
      { h: "Classes", p: [
        "Classes take place in a virtual classroom at the times shown in your timetable, in your own time zone. The joining link is available in your space shortly before each session.",
        "Please report any absence from your space as early as possible. Make-up arrangements are set by the group's teacher. A session cancelled by the academy is rescheduled or refunded.",
        "Respectful conduct towards teachers and fellow learners is expected; serious misconduct may lead to suspension of the account.",
      ] },
      { h: "Materials and certificates", p: ["Course materials are for personal use only. Certificates are issued according to level exam results or attendance; each carries a code allowing online verification."] },
      { h: "Liability", p: ["The academy does its best to keep the platform available but cannot guarantee uninterrupted service, in particular during maintenance or when a third-party service (internet connection, video conferencing) fails."] },
      { h: "Personal data", p: ["The processing of your data is described in the privacy policy."] },
      { h: "Disputes", p: ["These terms are governed by French law. An amicable solution is sought first in case of dispute. Consumers may refer the matter free of charge to the consumer mediator: {mediator}."] },
    ],
  },
};

const AR: Record<LegalPage, LegalDoc> = {
  mentions: {
    title: "البيانات القانونية",
    lead: "معلومات عن الجهة الناشرة واستضافة الموقع {site}.",
    sections: [
      { h: "الجهة الناشرة", p: ["{entity} — {status}.", "التسجيل: {registration}.", "العنوان: {address}.", "التواصل: {email}{phone}.", "{vat}"] },
      { h: "مدير النشر", p: ["{director}."] },
      { h: "الاستضافة", p: [
        "الموقع: Vercel Inc.، 440 N Barranca Ave #4133، Covina، CA 91723، الولايات المتحدة — vercel.com.",
        "قاعدة البيانات والحسابات والملفات: Supabase Inc. — supabase.com. تُستضاف البيانات في مركز بيانات داخل الاتحاد الأوروبي.",
      ] },
      { h: "الملكية الفكرية", p: [
        "النصوص والمواد الدراسية والتسجيلات والعناصر الرسومية واسم «أكاديمية البيان» محمية. يُمنع نسخها أو نشرها دون إذن كتابي من الأكاديمية، إلا للاستعمال الشخصي في إطار الدراسة.",
        "خطوط برخصة حرة (SIL Open Font License): Playfair Display وPlus Jakarta Sans وAmiri وIBM Plex Sans Arabic. الأيقونات: Lucide (رخصة ISC).",
      ] },
      { h: "الإبلاغ عن محتوى", p: ["للإبلاغ عن محتوى أو خطأ، راسلونا على {email}."] },
    ],
  },
  privacy: {
    title: "سياسة الخصوصية",
    lead: "كيف تجمع الأكاديمية بياناتك الشخصية وتستعملها وتحميها، وكيف تمارس حقوقك. النص الفرنسي هو المرجع.",
    sections: [
      { h: "المسؤول عن المعالجة", p: ["{entity}، {address}. لكل سؤال يتعلق ببياناتك: {privacyEmail}."] },
      { h: "البيانات التي نجمعها", p: [
        "الحساب: الاسم، البريد الإلكتروني، الهاتف (اختياري)، اللغة، المنطقة الزمنية، الدور.",
        "التسجيل: البرنامج المختار، المستوى، نتائج اختبار تحديد المستوى، الصيغة والأوقات المفضلة، بيانات المتعلّم الذي يسجّله وليّ أمره.",
        "الدفع: الصيغة، المبالغ، مراجع التحويل البنكي، معرّفات Stripe. أرقام البطاقات تعالجها Stripe وحدها ولا تصل إلى الأكاديمية أبدًا.",
        "المتابعة التعليمية: الحضور، الواجبات والأوراق، الدرجات، التقارير، متابعة التلاوة، الامتحانات، الشهادات.",
        "التواصل: الرسائل المتبادلة على المنصة، الإشعارات، تفضيلات البريد الإلكتروني.",
        "المنبر والتواصل: الاسم والبريد المستعمَلان للتسجيل في المحاضرات، أجوبة الاستبيانات، رسائل نموذج التواصل.",
        "بيانات تقنية: سجلات الدخول إلى الفصول الافتراضية، سجلات الأخطاء، بصمة غير قابلة للعكس لعنوان IP للحدّ من الإساءة.",
      ] },
      { h: "الأغراض والأسس القانونية", p: [
        "تنفيذ عقد التعليم: الحساب، التسجيل، تنظيم الدروس، المتابعة التعليمية، الشهادات، المراسلة.",
        "الالتزام القانوني: حفظ الوثائق المحاسبية والفواتير.",
        "المصلحة المشروعة: أمان المنصة (منع الإساءة، سجل الأخطاء)، تحسين البرامج، إحصاءات داخلية مجهولة الهوية.",
        "الموافقة: التسجيل في محاضرات المنبر وتلقّي البلاغات، ويمكنك إيقافها متى شئت من تفضيلات الإشعارات.",
      ] },
      { h: "المستفيدون والمعالِجون", p: [
        "لا يطّلع على بياناتك إلا من يحتاج إليها: معلّمك (لمجموعاته)، وإدارة الأكاديمية، ووليّ الأمر المسؤول عن حساب القاصر.",
        "المعالِجون التقنيون: Supabase (استضافة البيانات، الاتحاد الأوروبي)، Vercel (استضافة الموقع)، Stripe (الدفع بالبطاقة)، Resend (إرسال البريد)، Zoom (الفصول الافتراضية). بعضهم في الولايات المتحدة، وتخضع عمليات النقل للبنود التعاقدية النموذجية للمفوضية الأوروبية أو لإطار حماية البيانات بين الاتحاد الأوروبي والولايات المتحدة.",
        "لا تُباع أي بيانات ولا تُستعمل لأغراض إعلانية.",
      ] },
      { h: "مدة الحفظ", p: [
        "الحساب والمتابعة التعليمية: طوال مدة العلاقة، ثم 3 سنوات بعد آخر نشاط، ما لم تطلب الحذف.",
        "الوثائق المحاسبية (المدفوعات، الفواتير): 10 سنوات وفق القانون الفرنسي، وتُفصل عن هويتك عند حذف الحساب.",
        "الشهادات الصادرة: تُحفظ ليتمكّن الغير من التحقق منها.",
        "رسائل نموذج التواصل: 3 سنوات. سجلات الأخطاء: 90 يومًا. سجل الرسائل المرسلة: 6 أشهر. بيانات منع الإساءة: 24 ساعة.",
      ] },
      { h: "القاصرون", p: ["يُسجَّل المتعلّمون دون 15 سنة من قِبل وليّ الأمر أو الوصي القانوني، وهو الذي يدير الحساب ويمارس حقوقهم."] },
      { h: "حقوقك", p: [
        "لك حق الاطلاع على بياناتك وتصحيحها وحذفها وتقييد معالجتها والاعتراض عليها ونقلها.",
        "من فضائك (الملف الشخصي › بياناتي) يمكنك تنزيل جميع بياناتك بصيغة JSON وطلب حذف حسابك. ويمكنك أيضًا مراسلة {privacyEmail}. نجيب خلال شهر.",
        "إن رأيت أن حقوقك لم تُحترم، يمكنك تقديم شكوى إلى الهيئة الفرنسية لحماية البيانات CNIL ‏(cnil.fr).",
      ] },
      { h: "ملفات تعريف الارتباط", p: [
        "لا يستعمل الموقع إلا ملفات الارتباط الضرورية لعمله: جلسة الدخول (ملفات «sb-…») واللغة المختارة («NEXT_LOCALE»)، ولا تحتاج إلى موافقة.",
        "لا توجد ملفات لقياس الزيارات أو للإعلانات أو لشبكات التواصل. الخطوط مستضافة على الموقع نفسه. ولا يُدمج من YouTube إلا تسجيلات محاضرات المنبر، بوضع «الخصوصية المعزَّزة» (youtube-nocookie.com)، وفي صفحات التسجيلات فقط.",
      ] },
      { h: "الأمان", p: ["اتصالات مشفّرة (HTTPS)، كلمات مرور مشفّرة لدى خدمة المصادقة، ضبط صلاحيات كل دور داخل قاعدة البيانات، ملفات خاصة لا تُفتح إلا بروابط مؤقتة، نسخ احتياطية يومية."] },
    ],
  },
  terms: {
    title: "الشروط العامة",
    lead: "شروط استعمال المنصة وشروط بيع برامج الأكاديمية. النص الفرنسي هو المرجع.",
    sections: [
      { h: "الموضوع", p: ["تنظّم هذه الشروط استعمال الموقع {site} والتسجيل في برامج {entity} (اللغة العربية، القرآن الكريم، العلوم الشرعية) عن بُعد، فرديًا أو ثنائيًا أو في مجموعة."] },
      { h: "الحساب", p: ["يتطلب التسجيل حسابًا شخصيًا. تلتزم بتقديم معلومات صحيحة والحفاظ على سرية كلمة المرور. ويمكن لوليّ الأمر تسجيل ابنه القاصر ومتابعته من حسابه."] },
      { h: "التسجيل واختبار تحديد المستوى", p: ["اختبار تحديد المستوى مجاني وإرشادي. تؤكّد الأكاديمية المستوى وتُلحق المتعلّم بمجموعة مناسبة. يصبح التسجيل نهائيًا بعد الدفع واعتماد الإدارة، وإن تعذّر الإلحاق تُرَدّ المبالغ كاملة."] },
      { h: "الأسعار", p: ["الأسعار المعمول بها معروضة في صفحة الأسعار وتُذكَّر قبل الدفع. {vat} محاضرات المنبر واختبار تحديد المستوى مجانية."] },
      { h: "الدفع", p: [
        "الدفع بالبطاقة عبر Stripe (اشتراك شهري أو دفع لكل حصة) أو بالتحويل البنكي مع المرجع المحدد. تُرسَل الفواتير والإيصالات بالبريد وتتوفر في فضائك.",
        "يتجدد الاشتراك الشهري كل شهر، ويمكن إلغاؤه في أي وقت برسالة إلى الأكاديمية، ويسري الإلغاء في نهاية الفترة المدفوعة.",
      ] },
      { h: "حق العدول", p: ["إن كنت مستهلكًا فلك 14 يومًا بعد التسجيل للعدول، برسالة إلى {email}. وإن طلبت بدء الدروس قبل انقضاء هذه المدة، يبقى ثمن الحصص التي حضرتها مستحقًا."] },
      { h: "سير الدروس", p: [
        "تُقام الدروس في فصل افتراضي في المواعيد الظاهرة في جدولك بحسب منطقتك الزمنية، ويُتاح رابط الدخول في فضائك قبيل كل حصة.",
        "يُرجى الإبلاغ عن أي غياب من فضائك في أقرب وقت. يحدد معلّم المجموعة كيفية التعويض. الحصة التي تلغيها الأكاديمية تؤجَّل أو يُردّ ثمنها.",
        "يُنتظر الاحترام في التعامل مع المعلّمين وسائر المتعلّمين، وقد يؤدي الإخلال الجسيم إلى تعليق الحساب.",
      ] },
      { h: "المواد والشهادات", p: ["المواد الدراسية للاستعمال الشخصي فقط. تُمنح الشهادات بحسب نتائج امتحانات المستوى أو الحضور، ولكل شهادة رمز يتيح التحقق منها على الإنترنت."] },
      { h: "المسؤولية", p: ["تبذل الأكاديمية وسعها لضمان توفر المنصة، لكنها لا تضمن عدم الانقطاع، لا سيما عند الصيانة أو تعطل خدمة خارجية (الاتصال بالإنترنت، الاجتماعات المرئية)."] },
      { h: "البيانات الشخصية", p: ["معالجة بياناتك مبيّنة في سياسة الخصوصية."] },
      { h: "النزاعات", p: ["تخضع هذه الشروط للقانون الفرنسي، ويُسعى أولًا إلى حلّ ودّي عند أي خلاف. ويمكن للمستهلك اللجوء مجانًا إلى وسيط الاستهلاك: {mediator}."] },
    ],
  },
};

export const LEGAL: Record<Locale, Record<LegalPage, LegalDoc>> = { fr: FR, en: EN, ar: AR };
