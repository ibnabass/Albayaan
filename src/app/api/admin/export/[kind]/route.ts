import { NextResponse, type NextRequest } from "next/server";
import { hasSupabase } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { toCsv } from "@/lib/csv";

export const runtime = "nodejs";

/** Exports CSV (séparateur « ; », UTF-8 avec BOM : s'ouvre directement dans Excel). Administrateurs uniquement. */
const csv = toCsv;

export async function GET(req: NextRequest, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const months = Math.min(Math.max(Number(req.nextUrl.searchParams.get("mois")) || 12, 1), 36);
  const since = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() - months + 1, 1)).toISOString();
  let rows: Record<string, unknown>[] = [], cols: string[] = [];

  if (!hasSupabase()) {
    rows = [{ note: "Mode démo : branchez Supabase pour exporter les données réelles." }]; cols = ["note"];
  } else {
    const user = await getSessionUser();
    if (!user || user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
    const s = (await createClient())!;
    if (kind === "enrolments") {
      cols = ["created_at", "learner_name", "contact_email", "contact_phone", "discipline_id", "requested_level", "confirmed_level", "format", "status", "payment_method", "timezone", "locale"];
      rows = (await s.from("enrolments").select(cols.join(", ")).gte("created_at", since).order("created_at")).data as never ?? [];
    } else if (kind === "payments") {
      cols = ["created_at", "method", "status", "amount_cents", "currency", "reference", "stripe_invoice_id", "validated_at"];
      rows = (await s.from("payments").select(cols.join(", ")).gte("created_at", since).order("created_at")).data as never ?? [];
      rows = rows.map((r) => ({ ...r, amount_cents: (Number(r.amount_cents) / 100).toFixed(2).replace(".", ",") }));
      cols[cols.indexOf("amount_cents")] = "amount_cents";
    } else if (kind === "attendance") {
      cols = ["date", "group", "learner", "status", "note"];
      const { data } = await s.from("attendance").select("status, note, learner_id, class_sessions!inner(starts_at, course_groups(name))").gte("class_sessions.starts_at", since).limit(20000);
      const ids = [...new Set((data ?? []).map((r: any) => r.learner_id))];
      const names = new Map(((await s.rpc("admin_users", { p_limit: 1000 })).data ?? []).filter((u: any) => ids.includes(u.id)).map((u: any) => [u.id, u.full_name]));
      rows = (data ?? []).map((r: any) => ({ date: r.class_sessions.starts_at, group: r.class_sessions.course_groups?.name, learner: names.get(r.learner_id) ?? r.learner_id, status: r.status, note: r.note }));
    } else if (kind === "accounts") {
      cols = ["full_name", "email", "role", "locale", "created_at", "last_sign_in_at", "banned", "groups", "enrolments"];
      rows = ((await s.rpc("admin_users", { p_limit: 1000 })).data ?? []) as Record<string, unknown>[];
    } else return NextResponse.json({ error: "unknown export" }, { status: 404 });
  }
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv(rows, cols), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="al-bayan-${kind}-${date}.csv"`, "Cache-Control": "no-store" },
  });
}
