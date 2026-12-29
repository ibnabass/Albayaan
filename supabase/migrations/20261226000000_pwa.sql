-- ════════════════════════════════════════════════════════════════════
-- Phase 9 — Application web installable (PWA) : notifications push
--   · abonnements push par appareil (Web Push, clés VAPID)
--   · préférences « sur le téléphone » par catégorie, à côté des e-mails
--   · file d'envoi : chaque notification est envoyée une seule fois (push_sent_at)
-- ════════════════════════════════════════════════════════════════════

create table if not exists public.push_subscriptions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  endpoint     text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh       text not null check (char_length(p256dh) <= 200),
  auth         text not null check (char_length(auth) <= 100),
  locale       text not null default 'fr' check (locale in ('fr', 'ar', 'en')),
  user_agent   text check (char_length(user_agent) <= 300),
  failures     int not null default 0,
  created_at   timestamptz not null default now(),
  last_used_at timestamptz
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
-- Chacun voit et retire ses appareils ; l'enregistrement passe par le serveur (clé de service, après contrôle de session)
drop policy if exists push_own_read on public.push_subscriptions;
create policy push_own_read on public.push_subscriptions for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists push_own_delete on public.push_subscriptions;
create policy push_own_delete on public.push_subscriptions for delete using (user_id = auth.uid());

alter table public.notification_settings add column if not exists push_messages  boolean not null default true;
alter table public.notification_settings add column if not exists push_courses   boolean not null default true;
alter table public.notification_settings add column if not exists push_reminders boolean not null default true;
alter table public.notification_settings add column if not exists push_news      boolean not null default true;

alter table public.notifications add column if not exists push_sent_at timestamptz;
create index if not exists notifications_push_pending_idx on public.notifications (created_at) where push_sent_at is null;

/**
 * Réserve un lot de notifications à pousser (récentes, non encore envoyées, destinataire abonné,
 * catégorie autorisée). Les notifications réservées sont marquées tout de suite : un envoi concurrent
 * (webhook + tâche planifiée) ne les reprend pas. Serveur uniquement.
 */
drop function if exists public.claim_push_batch(int);
create or replace function public.claim_push_batch(p_limit int default 100)
returns table (id uuid, user_id uuid, kind text, data jsonb, link text, ref_id uuid, timezone text)
language plpgsql security definer set search_path = public as $$
begin
  -- Notifications qu'on ne poussera jamais (pas d'appareil, catégorie coupée, trop anciennes) : marquées sans envoi
  update public.notifications n set push_sent_at = now()
   where n.push_sent_at is null
     and (n.created_at < now() - interval '2 hours'
          or not exists (select 1 from public.push_subscriptions s where s.user_id = n.user_id)
          or coalesce((select case public.notif_category(n.kind)
                                when 'messages' then st.push_messages when 'courses' then st.push_courses
                                when 'reminders' then st.push_reminders when 'news' then st.push_news end
                         from public.notification_settings st where st.user_id = n.user_id), true) = false);
  return query
  with picked as (
    select n.id from public.notifications n
     where n.push_sent_at is null
     order by n.created_at
     limit greatest(1, least(p_limit, 500))
     for update skip locked
  )
  update public.notifications n set push_sent_at = now()
    from picked
   where n.id = picked.id
  returning n.id, n.user_id, n.kind, n.data, n.link, n.ref_id,
            coalesce((select p.timezone from public.profiles p where p.id = n.user_id), 'Europe/Paris');
end $$;
revoke all on function public.claim_push_batch(int) from public, anon, authenticated;
grant execute on function public.claim_push_batch(int) to service_role;

-- Message regroupé dans une notification non lue (notify … p_merge) : on renvoie un push,
-- qui remplace le précédent sur l'appareil (même étiquette)
create or replace function public.notifications_repush() returns trigger
language plpgsql as $$
begin
  if new.read_at is null and new.data is distinct from old.data and new.created_at > old.created_at then
    new.push_sent_at := null;
  end if;
  return new;
end $$;
drop trigger if exists notifications_repush on public.notifications;
create trigger notifications_repush before update on public.notifications for each row execute function public.notifications_repush();
