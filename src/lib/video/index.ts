/**
 * Visio — architecture modulaire.
 * Le reste de l'application ne parle qu'à `VideoProvider`. Pour passer de Zoom à LiveKit ou Daily.co,
 * on change VIDEO_PROVIDER : les séances déjà créées gardent leur fournisseur (colonne class_sessions.video_provider).
 */
import { env, type VideoProviderId } from "@/lib/env";
import { zoomProvider } from "./zoom";
import { livekitProvider } from "./livekit";
import { dailyProvider } from "./daily";

export type MeetingInput = {
  sessionId: string;
  topic: string;
  startsAt: Date;
  durationMin: number;
  timezone: string;
  /** Lien collé à la main par l'admin/enseignant (mode « liens » de Zoom) */
  manualJoinUrl?: string;
};

export type Meeting = { provider: VideoProviderId | "external"; meetingId?: string; joinUrl: string; hostUrl?: string };

export type Participant = { userId: string; name: string; role: "host" | "attendee" };

export interface VideoProvider {
  id: VideoProviderId;
  /** Le fournisseur peut-il créer des réunions automatiquement (clés API présentes) ? */
  isAutomatic(): boolean;
  createMeeting(input: MeetingInput): Promise<Meeting>;
  /** Lien d'accès pour un participant (LiveKit/Daily génèrent un jeton par personne ; Zoom renvoie le lien de la séance) */
  getJoinUrl(meeting: Meeting, who: Participant): Promise<string>;
  deleteMeeting?(meetingId: string): Promise<void>;
}

const registry: Record<VideoProviderId, VideoProvider> = {
  zoom: zoomProvider,
  livekit: livekitProvider,
  daily: dailyProvider,
};

export function getVideoProvider(id: VideoProviderId = env.videoProvider): VideoProvider {
  return registry[id] ?? zoomProvider;
}

/** La salle s'ouvre 10 minutes avant le début de la séance */
export const JOIN_WINDOW_MIN = 10;
export function canJoin(startsAt: Date, endsAt: Date, now = new Date()) {
  return now.getTime() >= startsAt.getTime() - JOIN_WINDOW_MIN * 60_000 && now < endsAt;
}
