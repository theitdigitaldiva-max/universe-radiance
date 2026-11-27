import { NextResponse } from "next/server";
import { sendSiteNotification } from "@/lib/notifications";
import { isRateLimited, requestKey } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  if (isRateLimited(requestKey(request, "review"), 4)) {
    return NextResponse.json({ error: "Please wait a few minutes before submitting another comment or review." }, { status: 429 });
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

  const productId = String(body.product_id ?? "").trim();
  const authorName = String(body.author_name ?? "").trim();
  const title = String(body.title ?? "").trim();
  const comment = String(body.body ?? "").trim();
  const rating = body.rating === "" || body.rating === null || body.rating === undefined
    ? null
    : Number(body.rating);

  if (!UUID_PATTERN.test(productId) || authorName.length < 1 || authorName.length > 100 || comment.length < 1 || comment.length > 5000) {
    return NextResponse.json({ error: "Enter your name and a comment or review." }, { status: 400 });
  }
  if (title.length > 150) {
    return NextResponse.json({ error: "The title is too long." }, { status: 400 });
  }
  if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) {
    return NextResponse.json({ error: "Rating must be between 1 and 5 stars." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: product } = await supabase
    .from("products")
    .select("id, name")
    .eq("id", productId)
    .eq("status", "active")
    .is("archived_at", null)
    .single();

  if (!product) {
    return NextResponse.json({ error: "This product is no longer available." }, { status: 404 });
  }

  const { error } = await supabase.from("reviews").insert({
    product_id: product.id,
    author_name: authorName,
    rating,
    title: title || null,
    body: comment,
    approved: false,
    moderation_status: "pending",
  });

  if (error) {
    return NextResponse.json({ error: "Could not submit your comment or review. Please try again." }, { status: 500 });
  }

  let emailed = false;
  try {
    emailed = await sendSiteNotification("review", {
      product_name: product.name,
      author_name: authorName,
      rating,
      title,
      body: comment,
    });
  } catch {
    emailed = false;
  }

  return NextResponse.json({ ok: true, emailed });
}
