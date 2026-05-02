import { getPrisma } from "@/lib/prisma";
import { isGoogleCalendarEnvConfigured } from "@/lib/google-calendar-config";

export type GoogleCalendarUiMode = "hidden" | "connect" | "connected";

export async function getGoogleCalendarUiMode(): Promise<GoogleCalendarUiMode> {
  if (!isGoogleCalendarEnvConfigured()) {
    return "hidden";
  }
  try {
    const row = await getPrisma().googleCalendarIntegration.findUnique({
      where: { id: "default" },
    });
    return row?.refreshToken ? "connected" : "connect";
  } catch {
    return "hidden";
  }
}
