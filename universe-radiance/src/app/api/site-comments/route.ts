import { NextResponse } from "next/server";
import { SITE_COMMENT_TYPE_LABELS } from "@/lib/comment-options";
import { sendSiteNotification } from "@/lib/notifications";
import { isRateLimited, requestKey } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type CommentType = keyof typeof SITE_COMMENT_TYPE_LABELS;

export async function POST(request: Request) {
  if (isRateLimited(requestKey(request, "site-comment"), 4)) {
    return NextResponse.json({ error: "Please wait a few minutes before submitting another message." }, { status: 429 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 16000) {
    return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  }

  const raw = await request.text();
  if (raw.length > 16000) {
    return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (typeof body.website === "string" && body.website.trim()) {
    return NextResponse.json({ ok: true });
  }

  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const phone = String(body.phone ?? "").trim();
  const commentType = String(body.comment_type ?? "comment").trim() as CommentType;
  const message = String(body.message ?? "").trim();

  if (name.length < 1 || name.length > 100 || !EMAIL_PATTERN.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Enter your name and a valid email address." }, { status: 400 });
  }
  if (phone.length > 50 || message.length < 1 || message.length > 5000) {
    return NextResponse.json({ error: "Enter a message and keep all fields within the allowed length." }, { status: 400 });
  }
  if (!Object.hasOwn(SITE_COMMENT_TYPE_LABELS, commentType)) {
    return NextResponse.json({ error: "Choose a valid submission type." }, { status: 400 });
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_site_comment", {
    p_name: name,
    p_email: email,
    p_phone: phone,
    p_comment_type: commentType,
    p_message: message,
  });

  if (error) {
    return NextResponse.json({ error: "Could not submit your message. Please try again." }, { status: 500 });
  }

  let emailed = false;
  try {
    emailed = await sendSiteNotification("site-comment", {
      name,
      email,
      phone,
      comment_type: commentType,
      type_label: SITE_COMMENT_TYPE_LABELS[commentType],
      message,
    });
  } catch {
    emailed = false;
  }

  return NextResponse.json({ ok: true, emailed });
}
