import { SUPERADMIN_EMAIL } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

const RESEND_API_URL = "https://api.resend.com/emails";

export type NotificationType = "inquiry" | "custom" | "order" | "interest" | "review" | "site-comment";
export type NotificationData = Record<string, unknown>;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function row(label: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "";
  return `<tr><td style="padding:6px 12px 6px 0;color:#6b7280;vertical-align:top;white-space:nowrap;">${label}</td><td style="padding:6px 0;">${escapeHtml(String(value))}</td></tr>`;
}

export async function sendSiteNotification(
  type: NotificationType,
  data: NotificationData
): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;

  let recipients = (process.env.NOTIFY_EMAIL ?? SUPERADMIN_EMAIL)
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  try {
    const supabase = await createClient();
    const { data: setting } = await supabase
      .from("site_content")
      .select("value")
      .eq("key", "notify_email")
      .single();
    const configured = typeof setting?.value === "string"
      ? setting.value.split(",").map((item) => item.trim().toLowerCase()).filter(Boolean)
      : [];
    if (configured.length > 0) recipients = configured;
  } catch {
    recipients = [SUPERADMIN_EMAIL];
  }

  if (!recipients.includes(SUPERADMIN_EMAIL)) recipients.unshift(SUPERADMIN_EMAIL);
  recipients = Array.from(new Set(recipients));

  const titles: Record<NotificationType, string> = {
    inquiry: "New inquiry on Universe Radiance",
    custom: "New custom-order request on Universe Radiance",
    order: "New order request on Universe Radiance",
    interest: "New product interest on Universe Radiance",
    review: "New comment / review on Universe Radiance",
    "site-comment": "New website comment on Universe Radiance",
  };

  const fields: Array<[string, NotificationData[string]]> =
    type === "order"
      ? [
          ["Order number", data.order_number],
          ["Name", data.customer_name],
          ["Email", data.email],
          ["Phone", data.phone],
          ["Address", data.address],
          ["Notes", data.notes],
          ["Items", data.items],
          ["Total", data.total],
        ]
      : type === "custom"
        ? [
            ["Name", data.name],
            ["Email", data.email],
            ["Phone", data.phone],
            ["Preferred stones", data.preferred_gemstones],
            ["Size", data.bracelet_size],
            ["Budget", data.budget_range],
            ["Design preferences", data.design_preferences],
            ["Instructions", data.additional_instructions],
          ]
        : type === "interest"
          ? [
              ["Product", data.product_name],
              ["Size", data.size],
              ["Quantity", data.quantity],
              ["Name", data.name],
              ["Email", data.email],
              ["Phone", data.phone],
              ["Message", data.message],
            ]
          : type === "site-comment"
            ? [
                ["Type", data.type_label],
                ["Name", data.name],
                ["Email", data.email],
                ["Phone", data.phone],
                ["Message", data.message],
              ]
            : type === "review"
            ? [
                ["Product", data.product_name],
                ["Name", data.author_name],
                ["Rating", data.rating ? `${data.rating} / 5` : "No rating"],
                ["Title", data.title],
                ["Comment / review", data.body],
              ]
            : [
                ["Name", data.name],
                ["Email", data.email],
                ["Phone", data.phone],
                ["Subject", data.subject],
                ["Message", data.message],
              ];

  const title = titles[type];
  const rows = fields.map(([label, value]) => row(label, value)).join("");
  const subjectDetail = data.subject || data.product_name || data.title || data.type_label;
  const html = `
    <div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px;">
      <h1 style="font-size:20px;color:#3d2c3a;margin:0 0 16px;">${title}</h1>
      <table style="border-collapse:collapse;font-size:14px;color:#111827;">${rows}</table>
      <p style="margin:20px 0 0;font-size:12px;color:#9ca3af;">
        ${data.email
          ? "This message was sent from the Universe Radiance website. Reply directly to the customer's email address above."
          : "This submission is pending approval in the Universe Radiance admin site."}
      </p>
    </div>`;

  const response = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "Universe Radiance <onboarding@resend.dev>",
      to: recipients,
      reply_to: data.email || undefined,
      subject: `${title}${subjectDetail ? `: ${subjectDetail}` : ""}`,
      html,
    }),
  });

  return response.ok;
}
