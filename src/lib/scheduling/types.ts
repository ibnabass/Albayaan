import type { CourseFormat } from "@/lib/pricing";
import type { DisciplineId } from "@/lib/content/types";
import type { L10n } from "@/lib/l10n";

export type AttendanceStatus = "present" | "late" | "absent" | "excused";
export const ATTENDANCE: AttendanceStatus[] = ["present", "late", "absent", "excused"];

export type Schedule = { id: string; weekday: number; start_time: string; duration_min: number; starts_on: string; ends_on: string };

export type Member = { learner_id: string; enrolment_id: string | null; name: string };

export type Group = {
  id: string; name: string; program_slug: string | null; discipline_id: DisciplineId; level_rank: number | null; format: CourseFormat;
  teacher_slug: string | null; teacher_name: string | null; teacher_id: string | null; capacity_min: number; capacity_max: number;
  timezone: string; video_url: string | null; is_open: boolean; members: Member[]; schedules: Schedule[]; is_sample: boolean;
};

export type Session = {
  id: string; group_id: string; group_name: string; discipline_id: DisciplineId; format: CourseFormat; teacher_name: string | null;
  topic: string | null; starts_at: string; ends_at: string; status: "scheduled" | "live" | "done" | "cancelled";
  cancelled_reason: string | null; is_makeup: boolean; timezone: string;
};

export type AttendanceRow = { session_id: string; learner_id: string; status: AttendanceStatus; note: string | null };
export type AbsenceNotice = { session_id: string; learner_id: string; reason: string; created_at: string };
export type Closure = { id: string; starts_on: string; ends_on: string; label: L10n };

export const ATTENDANCE_TONE: Record<AttendanceStatus, string> = {
  present: "bg-emerald text-parchment", late: "bg-gold text-ink", absent: "bg-[#9B3B2E] text-parchment", excused: "bg-parchment-200 text-ink-600",
};

/** Taux d'assiduité : présent ou en retard / séances avec appel */
export function attendanceRate(rows: AttendanceRow[]) {
  if (!rows.length) return null;
  return Math.round((rows.filter((r) => r.status === "present" || r.status === "late").length / rows.length) * 100);
}
