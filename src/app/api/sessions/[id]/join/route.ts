import { NextResponse, type NextRequest } from "next/server";
import { isLocale } from "@/i18n/config";
import { env } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { canJoin, getVideoProvider } from "@/lib/video";
import type { VideoProviderId } from "@/lib/env";

export const runtime = "nodejs";

/**
 * Accès à la classe virtuelle d'une séance.
 * Contrôles : connecté, membre / enseignant du groupe / admin (RLS), fenêtre d'ouverture (10 min avant → fin), séance non annulée.
 * Le lien n'est jamais exposé dans les pages : il est délivré ici, au bon moment, et la connexion est enregistrée.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const l = req.nextUrl.searchParams.get("locale");
  const locale = isLocale(l) ? l : "fr";
  const back = (p: string) => NextResponse.redirect(new URL(p, env.siteUrl));

  const supabase = await createClient();
  if (!supabase) return back(`/${locale}/espace/emploi-du-temps`);
  const user = await getSessionUser();
  if (!user) return back(`/${locale}/connexion?next=${encodeURIComponent(`/${locale}/espace/emploi-du-temps`)}`);

  // RLS : la séance n'est lisible que par les membres du groupe, son enseignant et l'admin
  const { data: s } = await supabase.from("class_sessions")
    .select("id, group_id, starts_at, ends_at, status, video_provider, video_join_url, video_host_url, video_meeting_id, course_groups(teacher_id)")
    .eq("id", id).maybeSingle();
  if (!s || s.status === "cancelled") return NextResponse.json({ error: "not available" }, { status: 404 });
  if (!canJoin(new Date(s.starts_at), new Date(s.ends_at))) return back(`/${locale}/espace/emploi-du-temps`);
  if (!s.video_join_url) return NextResponse.json({ error: "no link yet" }, { status: 404 });

  const isHost = req.nextUrl.searchParams.get("host") === "1" && ((s.course_groups as any)?.teacher_id === user.id || user.role === "admin");
  await createServiceClient().from("session_joins").insert({ session_id: s.id, user_id: user.id });

  const provider = getVideoProvider((s.video_provider === "external" ? "zoom" : s.video_provider) as VideoProviderId);
  const url = await provider.getJoinUrl(
    { provider: s.video_provider, joinUrl: s.video_join_url, hostUrl: s.video_host_url ?? undefined, meetingId: s.video_meeting_id ?? undefined },
    { userId: user.id, name: user.fullName ?? "", role: isHost ? "host" : "attendee" },
  );
  return NextResponse.redirect(url);
}
