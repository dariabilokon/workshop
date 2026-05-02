import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import crypto from "crypto";
import {
  getAppBaseUrl,
  getGoogleOAuthRedirectUri,
  isGoogleCalendarEnvConfigured,
} from "@/lib/google-calendar-config";

export async function GET() {
  if (!isGoogleCalendarEnvConfigured()) {
    return NextResponse.redirect(
      new URL("/?gcal_error=config", getAppBaseUrl()),
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID!.trim();
  const redirectUri = getGoogleOAuthRedirectUri();
  const state = crypto.randomBytes(16).toString("hex");

  const cookieStore = await cookies();
  cookieStore.set("gcal_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
    sameSite: "lax",
  });

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set(
    "scope",
    "https://www.googleapis.com/auth/calendar.events",
  );
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("state", state);

  return NextResponse.redirect(url.toString());
}
