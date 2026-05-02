import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import {
  getAppBaseUrl,
  getGoogleOAuthRedirectUri,
} from "@/lib/google-calendar-config";

export async function GET(req: NextRequest) {
  const base = getAppBaseUrl();
  const searchParams = req.nextUrl.searchParams;
  const err = searchParams.get("error");
  const code = searchParams.get("code");
  const state = searchParams.get("state");

  const cookieStore = await cookies();
  const savedState = cookieStore.get("gcal_oauth_state")?.value;
  cookieStore.delete("gcal_oauth_state");

  if (err) {
    return NextResponse.redirect(new URL(`/?gcal_error=${encodeURIComponent(err)}`, base));
  }
  if (!code || !state || state !== savedState) {
    return NextResponse.redirect(new URL("/?gcal_error=state", base));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const redirectUri = getGoogleOAuthRedirectUri();
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/?gcal_error=config", base));
  }

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });

  const tokens = (await tokenRes.json()) as {
    refresh_token?: string;
    access_token?: string;
    error?: string;
  };

  if (tokens.error || (!tokens.refresh_token && !tokens.access_token)) {
    return NextResponse.redirect(new URL("/?gcal_error=token", base));
  }

  let refreshToken = tokens.refresh_token;
  if (!refreshToken) {
    const existing = await getPrisma().googleCalendarIntegration.findUnique({
      where: { id: "default" },
    });
    refreshToken = existing?.refreshToken;
  }

  if (!refreshToken) {
    return NextResponse.redirect(
      new URL("/?gcal_error=no_refresh", base),
    );
  }

  await getPrisma().googleCalendarIntegration.upsert({
    where: { id: "default" },
    create: { id: "default", refreshToken },
    update: { refreshToken },
  });

  return NextResponse.redirect(new URL("/?gcal_connected=1", base));
}
