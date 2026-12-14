import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ACCESS_COOKIE, baseUrl, REFRESH_COOKIE } from "@/lib/auth";

type TokenPair = { accessToken: string; refreshToken: string };
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function acceptedDownloadUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const target = new URL(value);
    const api = new URL(baseUrl());
    const basePath = api.pathname.replace(/\/$/, "");
    return (
      target.origin === api.origin &&
      target.protocol === api.protocol &&
      !target.username &&
      !target.password &&
      !target.hash &&
      new RegExp(
        `^${escapeRegex(basePath)}/admin/invoices/[^/]+/pdf/download/[^/]+$`,
      ).test(target.pathname)
    );
  } catch {
    return false;
  }
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function refreshSession(refreshToken: string): Promise<TokenPair | null> {
  const response = await fetch(`${baseUrl()}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
    cache: "no-store",
  });
  const payload: unknown = await response.json().catch(() => null);
  if (
    !response.ok ||
    !isRecord(payload) ||
    typeof payload.accessToken !== "string" ||
    typeof payload.refreshToken !== "string"
  )
    return null;
  return {
    accessToken: payload.accessToken,
    refreshToken: payload.refreshToken,
  };
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin)
    return NextResponse.json(
      { message: "Request origin was not accepted." },
      { status: 403 },
    );

  const payload: unknown = await request.json().catch(() => null);
  const downloadUrl = isRecord(payload) ? payload.downloadUrl : null;
  if (!acceptedDownloadUrl(downloadUrl))
    return NextResponse.json(
      { message: "The invoice download link is invalid." },
      { status: 400 },
    );

  const jar = await cookies();
  let accessToken = jar.get(ACCESS_COOKIE)?.value;
  const refreshToken = jar.get(REFRESH_COOKIE)?.value;
  if (!accessToken && !refreshToken)
    return NextResponse.json({ message: "Sign in required." }, { status: 401 });

  let renewed: TokenPair | null = null;
  try {
    if (!accessToken && refreshToken) {
      renewed = await refreshSession(refreshToken);
      accessToken = renewed?.accessToken;
    }
    if (!accessToken)
      return NextResponse.json(
        { message: "Session expired. Sign in and try again." },
        { status: 401 },
      );

    const call = (token: string) =>
      fetch(downloadUrl, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
        redirect: "manual",
      });
    let upstream = await call(accessToken);
    if (upstream.status === 401 && refreshToken) {
      renewed = await refreshSession(refreshToken);
      if (renewed) upstream = await call(renewed.accessToken);
    }

    const headers = new Headers({ "Cache-Control": "no-store" });
    const contentType = upstream.headers.get("content-type");
    if (contentType) headers.set("Content-Type", contentType);
    const response = new NextResponse(upstream.body, {
      status: upstream.status,
      headers,
    });
    if (renewed) {
      const secure = process.env.NODE_ENV === "production";
      response.cookies.set(ACCESS_COOKIE, renewed.accessToken, {
        httpOnly: true,
        secure,
        sameSite: "lax",
        path: "/",
        maxAge: 900,
      });
      response.cookies.set(REFRESH_COOKIE, renewed.refreshToken, {
        httpOnly: true,
        secure,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
    }
    return response;
  } catch {
    return NextResponse.json(
      { message: "The invoice download service is unavailable." },
      { status: 503 },
    );
  }
}
