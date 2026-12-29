import { env } from "@/lib/env";
import type { VideoProvider, MeetingInput, Meeting } from "./index";

/**
 * Zoom — deux modes :
 *  1. « Liens » (par défaut) : l'admin/enseignant colle le lien Zoom de la séance dans l'emploi du temps.
 *  2. « Automatique » : si ZOOM_ACCOUNT_ID / CLIENT_ID / CLIENT_SECRET sont définis (app Server-to-Server OAuth),
 *     la réunion est créée via l'API Zoom.
 */
let cachedToken: { value: string; exp: number } | null = null;

async function zoomToken() {
  if (cachedToken && cachedToken.exp > Date.now() + 60_000) return cachedToken.value;
  const basic = Buffer.from(`${env.zoom.clientId}:${env.zoom.clientSecret}`).toString("base64");
  const res = await fetch(`https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(env.zoom.accountId)}`, {
    method: "POST", headers: { Authorization: `Basic ${basic}` }, cache: "no-store",
  });
  if (!res.ok) throw new Error(`Zoom OAuth ${res.status}`);
  const json = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = { value: json.access_token, exp: Date.now() + json.expires_in * 1000 };
  return cachedToken.value;
}

export const zoomProvider: VideoProvider = {
  id: "zoom",
  isAutomatic: () => Boolean(env.zoom.accountId && env.zoom.clientId && env.zoom.clientSecret),

  async createMeeting(input: MeetingInput): Promise<Meeting> {
    if (!this.isAutomatic()) {
      if (!input.manualJoinUrl) throw new Error("Lien Zoom requis (mode liens)");
      const url = new URL(input.manualJoinUrl);
      if (!/(^|\.)zoom\.us$/.test(url.hostname)) throw new Error("Le lien doit être un lien zoom.us");
      return { provider: "zoom", joinUrl: url.toString() };
    }
    const token = await zoomToken();
    const res = await fetch("https://api.zoom.us/v2/users/me/meetings", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        topic: input.topic, type: 2, start_time: input.startsAt.toISOString(), duration: input.durationMin, timezone: input.timezone,
        settings: { waiting_room: true, join_before_host: false, mute_upon_entry: true },
      }),
    });
    if (!res.ok) throw new Error(`Zoom create meeting ${res.status}`);
    const m = (await res.json()) as { id: number; join_url: string; start_url: string };
    return { provider: "zoom", meetingId: String(m.id), joinUrl: m.join_url, hostUrl: m.start_url };
  },

  async getJoinUrl(meeting, who) {
    return who.role === "host" && meeting.hostUrl ? meeting.hostUrl : meeting.joinUrl;
  },

  async deleteMeeting(meetingId) {
    if (!this.isAutomatic()) return;
    const token = await zoomToken();
    await fetch(`https://api.zoom.us/v2/meetings/${meetingId}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
  },
};
