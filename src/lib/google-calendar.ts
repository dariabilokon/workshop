import { google } from "googleapis";
import { getPrisma } from "@/lib/prisma";
import { getGoogleOAuthRedirectUri } from "@/lib/google-calendar-config";

export async function getCalendarOAuthClient() {
  const id = process.env.GOOGLE_CLIENT_ID?.trim();
  const secret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!id || !secret) return null;

  const integration = await getPrisma().googleCalendarIntegration.findUnique({
    where: { id: "default" },
  });
  if (!integration?.refreshToken) return null;

  const oauth2Client = new google.auth.OAuth2(
    id,
    secret,
    getGoogleOAuthRedirectUri(),
  );
  oauth2Client.setCredentials({
    refresh_token: integration.refreshToken,
  });
  return oauth2Client;
}

/**
 * Створює подію в основному календарі (1 година від дедлайну).
 */
export async function insertTaskEventInGoogleCalendar(input: {
  title: string;
  deadline: Date;
}): Promise<void> {
  const auth = await getCalendarOAuthClient();
  if (!auth) {
    throw new Error("GOOGLE_CALENDAR_NOT_CONNECTED");
  }

  const calendar = google.calendar({ version: "v3", auth });
  const start = input.deadline;
  const end = new Date(start.getTime() + 60 * 60 * 1000);

  await calendar.events.insert({
    calendarId: "primary",
    requestBody: {
      summary: input.title,
      description: "Додано з FlowPool",
      start: {
        dateTime: start.toISOString(),
        timeZone: "Europe/Kyiv",
      },
      end: {
        dateTime: end.toISOString(),
        timeZone: "Europe/Kyiv",
      },
    },
  });
}
