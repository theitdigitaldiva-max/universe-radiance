import { NextResponse } from "next/server";
import { sendSiteNotification, type NotificationType } from "@/lib/notifications";
import { isRateLimited, requestKey } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const TYPES: NotificationType[] = ["inquiry", "custom", "order", "interest", "review"];

export async function POST(request: Request) {
  if (isRateLimited(requestKey(request, "notify"), 10)) {
    return NextResponse.json({ ok: true, emailed: false }, { status: 429 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 16000) {
    return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  }

  const raw = await request.text();
  if (raw.length > 16000) {
    return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  }

  let body: { type?: string; data?: Record<string, unknown> };
  try {
    body = JSON.parse(raw) as { type?: string; data?: Record<string, unknown> };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const type = body.type ?? "inquiry";
  if (!TYPES.includes(type as NotificationType) || !body.data || typeof body.data !== "object") {
    return NextResponse.json({ error: "Invalid notification type or data." }, { status: 400 });
  }

  try {
    const emailed = await sendSiteNotification(type as NotificationType, body.data);
    return NextResponse.json({ ok: true, emailed });
  } catch {
    return NextResponse.json({ ok: true, emailed: false });
  }
}
