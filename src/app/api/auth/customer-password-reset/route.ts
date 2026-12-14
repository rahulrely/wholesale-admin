import { NextResponse } from "next/server";
import { baseUrl } from "@/lib/auth";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return NextResponse.json(
      { message: "Request origin was not accepted." },
      { status: 403 },
    );
  }

  const body: unknown = await request.json().catch(() => null);
  if (
    !isRecord(body) ||
    typeof body.identifier !== "string" ||
    !body.identifier.trim() ||
    typeof body.otp !== "string" ||
    !/^\d{6}$/.test(body.otp) ||
    typeof body.newPassword !== "string" ||
    body.newPassword.length < 12 ||
    body.newPassword.length > 128
  ) {
    return NextResponse.json(
      { message: "Enter an identifier, six-digit code, and a password from 12 to 128 characters." },
      { status: 400 },
    );
  }

  try {
    const upstream = await fetch(`${baseUrl()}/auth/password-reset/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        identifier: body.identifier.trim(),
        otp: body.otp,
        newPassword: body.newPassword,
      }),
      cache: "no-store",
    });
    const payload: unknown = await upstream.json().catch(() => null);
    return NextResponse.json(payload ?? { message: "Password reset response was invalid." }, {
      status: upstream.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { message: "The password reset service is unavailable. Please retry." },
      { status: 503 },
    );
  }
}
