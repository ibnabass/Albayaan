import type { VideoProvider } from "./index";

/**
 * Daily.co — emplacement prêt pour une bascule future.
 * À implémenter avec l'API REST Daily : POST /rooms (nom = sessionId, exp = fin de séance),
 * puis POST /meeting-tokens par participant (is_owner pour l'enseignant) dans getJoinUrl.
 * Variable : DAILY_API_KEY.
 */
export const dailyProvider: VideoProvider = {
  id: "daily",
  isAutomatic: () => false,
  async createMeeting() { throw new Error("Daily.co n'est pas encore activé (VIDEO_PROVIDER=daily)"); },
  async getJoinUrl() { throw new Error("Daily.co n'est pas encore activé"); },
};
