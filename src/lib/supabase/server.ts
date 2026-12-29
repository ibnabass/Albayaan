import { createServerClient } from "@supabase/ssr";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { env, hasSupabase } from "@/lib/env";

/** Client Supabase côté serveur, au nom de l'utilisateur connecté (RLS appliquée). */
export async function createClient() {
  if (!hasSupabase()) return null;
  const store = await cookies();
  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* appelé depuis un Server Component */ }
      },
    },
  });
}

/** Client « service_role » : contourne RLS. Serveur uniquement (webhooks, actions admin vérifiées). */
export function createServiceClient() {
  if (!env.supabaseUrl || !env.supabaseServiceKey) throw new Error("SUPABASE_SERVICE_ROLE_KEY manquant");
  return createAdminClient(env.supabaseUrl, env.supabaseServiceKey, { auth: { persistSession: false } });
}
