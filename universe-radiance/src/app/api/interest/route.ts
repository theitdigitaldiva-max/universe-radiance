import { NextResponse } from "next/server";
import { sendSiteNotification } from "@/lib/notifications";
import { isRateLimited, requestKey } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  if (isRateLimited(requestKey(request, "interest"))) {
    return NextResponse.json({ error: "Please wait a few minutes before sending another interest request." }, { status: 429 });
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
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const phone = String(body.phone ?? "").trim();
  const message = String(body.message ?? "").trim();
  const size = String(body.size ?? "").trim();
  const quantity = Number(body.quantity ?? 1);

  if (!UUID_PATTERN.test(productId) || name.length < 1 || name.length > 100 || !EMAIL_PATTERN.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Enter a valid name and email address." }, { status: 400 });
  }
  if (phone.length > 50 || message.length > 2000 || size.length > 50) {
    return NextResponse.json({ error: "One or more fields are too long." }, { status: 400 });
  }
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    return NextResponse.json({ error: "Quantity must be between 1 and 99." }, { status: 400 });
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

  const savedMessage = message || "I would like more information about this piece.";
  const { error } = await supabase.from("inquiries").insert({
    name,
    email,
    phone: phone || null,
    subject: `Interested in ${product.name}`,
    message: savedMessage,
    product_id: product.id,
    product_name: product.name,
    size: size || null,
    quantity,
  });

  if (error) {
    return NextResponse.json({ error: "Could not save your request. Please try again." }, { status: 500 });
  }

  let emailed = false;
  try {
    emailed = await sendSiteNotification("interest", {
      product_name: product.name,
      size,
      quantity,
      name,
      email,
      phone,
      message: savedMessage,
    });
  } catch {
    emailed = false;
  }

  return NextResponse.json({ ok: true, emailed });
}
