import type { CourseFormat } from "@/lib/pricing";
import type { ContentLang, DisciplineId } from "@/lib/content/types";
import type { ByLevel } from "./placement";

export type EnrolmentStatus = "pending_payment" | "awaiting_validation" | "active" | "rejected" | "cancelled";
export type Slot = "morning" | "afternoon" | "evening" | "weekend";
export const SLOTS: Slot[] = ["morning", "afternoon", "evening", "weekend"];

/** Inscription telle qu'affichée (espace apprenant et administration) */
export type Enrolment = {
  id: string;
  learner_name: string;
  contact_email: string;
  contact_phone: string | null;
  program_slug: string;
  discipline_id: DisciplineId;
  requested_level: number;
  confirmed_level: number | null;
  format: CourseFormat;
  preferred_slots: Slot[];
  timezone: string;
  notes: string | null;
  plan_code: string;
  payment_method: "stripe" | "bank_transfer";
  payment_status: string | null;
  payment_reference: string | null;
  status: EnrolmentStatus;
  locale: ContentLang;
  admin_note: string | null;
  group_name: string | null;
  placement: { score: number; max: number; recommended: number; by_level: ByLevel } | null;
  created_at: string;
  is_sample: boolean;
};

/** Données envoyées par l'assistant d'inscription */
export type EnrolmentDraft = {
  programSlug: string;
  level: number;
  format: CourseFormat;
  slots: Slot[];
  timezone: string;
  notes: string;
  learnerName: string;
  forSomeoneElse: boolean;
  planCode: string;
  method: "stripe" | "bank_transfer";
  placementAttemptId: string | null;
};

/** Couleur des pastilles de statut (charte) */
export const STATUS_TONE: Record<EnrolmentStatus, string> = {
  pending_payment: "bg-gold/15 text-gold-600", awaiting_validation: "bg-emerald/10 text-emerald", active: "bg-emerald text-parchment",
  rejected: "bg-[#9B3B2E]/10 text-[#9B3B2E]", cancelled: "bg-ink/10 text-ink-600",
};

