import "server-only";
import { createClient } from "@/lib/supabase/server";

export type Role = "learner" | "parent" | "teacher" | "admin";
export type Account = { id: string; full_name: string | null; email: string | null; role: Role; locale: string; created_at: string; last_sign_in_at: string | null; banned: boolean; groups: number; enrolments: number; teacher_slug: string | null; children: string | null };
export type AuditEntry = { id: number; actor_id: string | null; action: string; target_type: string | null; target_id: string | null; details: Record<string, unknown>; created_at: string };

const ago = (d: number) => new Date(Date.now() - d * 864e5).toISOString();
const SAMPLE: Account[] = [
  { id: "u1", full_name: "Secrétariat Al Qalam", email: "secretariat@academie-albayan.com", role: "admin", locale: "fr", created_at: ago(120), last_sign_in_at: ago(0.1), banned: false, groups: 0, enrolments: 0, teacher_slug: null, children: null },
  { id: "u2", full_name: "Aïcha Diop", email: "aicha.diop@academie-albayan.com", role: "teacher", locale: "fr", created_at: ago(110), last_sign_in_at: ago(0.4), banned: false, groups: 5, enrolments: 0, teacher_slug: "aicha-diop", children: null },
  { id: "u3", full_name: "Ibrahima Ndiaye", email: "ibrahima.ndiaye@academie-albayan.com", role: "teacher", locale: "fr", created_at: ago(110), last_sign_in_at: ago(1), banned: false, groups: 6, enrolments: 0, teacher_slug: "ibrahima-ndiaye", children: null },
  { id: "u4", full_name: "Fatou Sow", email: "fatou.sow@exemple.org", role: "learner", locale: "fr", created_at: ago(90), last_sign_in_at: ago(0.2), banned: false, groups: 3, enrolments: 3, teacher_slug: null, children: null },
  { id: "u5", full_name: "Mariama Ba", email: "mariama.ba@exemple.org", role: "parent", locale: "fr", created_at: ago(60), last_sign_in_at: ago(3), banned: false, groups: 0, enrolments: 2, teacher_slug: null, children: "Aminata Ba, Ousmane Ba" },
  { id: "u6", full_name: "Youssef Benali", email: "y.benali@exemple.org", role: "learner", locale: "ar", created_at: ago(30), last_sign_in_at: ago(7), banned: false, groups: 1, enrolments: 1, teacher_slug: null, children: null },
  { id: "u7", full_name: "Sarah Martin", email: "sarah.martin@exemple.org", role: "learner", locale: "en", created_at: ago(12), last_sign_in_at: null, banned: false, groups: 0, enrolments: 1, teacher_slug: null, children: null },
  { id: "u8", full_name: "Compte suspendu", email: "spam@exemple.net", role: "learner", locale: "fr", created_at: ago(5), last_sign_in_at: ago(5), banned: true, groups: 0, enrolments: 0, teacher_slug: null, children: null },
];
const SAMPLE_AUDIT: AuditEntry[] = [
  { id: 4, actor_id: "u1", action: "content_save", target_type: "news_posts", target_id: "x", details: { slug: "inscriptions-janvier-2027" }, created_at: ago(0.3) },
  { id: 3, actor_id: "u1", action: "suspend", target_type: "profile", target_id: "u8", details: {}, created_at: ago(4) },
  { id: 2, actor_id: "u1", action: "link_parent", target_type: "profile", target_id: "u5", details: { child: "Aminata Ba" }, created_at: ago(20) },
  { id: 1, actor_id: "u1", action: "role_change", target_type: "profile", target_id: "u2", details: { from: "learner", to: "teacher" }, created_at: ago(110) },
];

export async function getAccounts(search?: string, role?: string): Promise<{ list: Account[]; demo: boolean }> {
  const s = await createClient();
  if (!s) {
    const q = (search ?? "").toLowerCase();
    return { list: SAMPLE.filter((a) => (!role || a.role === role) && (!q || `${a.full_name} ${a.email}`.toLowerCase().includes(q))), demo: true };
  }
  const { data, error } = await s.rpc("admin_users", { p_search: search || null, p_role: role || null, p_limit: 300 });
  if (error) throw new Error(error.message);
  return { list: (data ?? []) as Account[], demo: false };
}

export async function getAudit(limit = 40): Promise<AuditEntry[]> {
  const s = await createClient();
  if (!s) return SAMPLE_AUDIT;
  const { data } = await s.from("admin_audit").select("id, actor_id, action, target_type, target_id, details, created_at").order("created_at", { ascending: false }).limit(limit);
  return (data ?? []) as AuditEntry[];
}

export type AccountRequest = { id: string; user_id: string; name: string | null; reason: string | null; created_at: string };

/** Demandes de suppression en attente (RGPD) */
export async function getPendingRequests(): Promise<AccountRequest[]> {
  const s = await createClient();
  if (!s) return [{ id: "r1", user_id: "u7", name: "Sarah Martin", reason: "Je ne suis plus de cours.", created_at: ago(2) }];
  const { data } = await s.from("account_requests").select("id, user_id, reason, created_at, profiles!account_requests_user_id_fkey(full_name)")
    .eq("status", "pending").order("created_at");
  return (data ?? []).map((r: any) => ({ id: r.id, user_id: r.user_id, reason: r.reason, created_at: r.created_at, name: r.profiles?.full_name ?? null }));
}
