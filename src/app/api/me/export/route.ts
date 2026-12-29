import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

/** RGPD (droit d'accès et portabilité) : toutes les données personnelles du compte connecté, au format JSON */
export async function GET() {
  const supabase = await createClient();
  if (!supabase) {
    return new NextResponse(JSON.stringify({ demo: true, note: "Exemple : en production, ce fichier contient toutes vos données personnelles." }, null, 2), {
      headers: { "content-type": "application/json; charset=utf-8", "content-disposition": 'attachment; filename="albayan-mes-donnees.json"', "cache-control": "no-store" },
    });
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!(await rateLimit("export", user.id))) return NextResponse.json({ error: "too many requests" }, { status: 429 });
  const { data, error } = await supabase.rpc("my_data_export");
  if (error) return NextResponse.json({ error: "export failed" }, { status: 500 });
  const day = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: { "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="albayan-mes-donnees-${day}.json"`, "cache-control": "no-store" },
  });
}
