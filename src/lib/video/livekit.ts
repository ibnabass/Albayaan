import type { VideoProvider } from "./index";

/**
 * LiveKit — emplacement prêt pour une bascule future.
 * À implémenter avec `livekit-server-sdk` : une salle par séance (nom = sessionId),
 * puis un jeton d'accès signé par participant (AccessToken + roomJoin) dans getJoinUrl.
 * Variables : LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET.
 */
export const livekitProvider: VideoProvider = {
  id: "livekit",
  isAutomatic: () => false,
  async createMeeting() { throw new Error("LiveKit n'est pas encore activé (VIDEO_PROVIDER=livekit)"); },
  async getJoinUrl() { throw new Error("LiveKit n'est pas encore activé"); },
};
