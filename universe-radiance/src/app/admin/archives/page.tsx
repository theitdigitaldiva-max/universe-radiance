import { createClient as createServiceClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { ArchivesManager } from "@/components/admin/ArchivesManager";
import { SITE_COMMENT_TYPE_LABELS } from "@/lib/comment-options";
import { isSuperadmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import type { ArchiveEntry, SiteCommentType } from "@/lib/types";
import { formatDate, formatPeso } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Archives" };

function summarize(value: string | null | undefined) {
  const text = value?.trim() ?? "";
  return text.length > 160 ? `${text.slice(0, 157)}...` : text;
}

function relationName(relation: { name: string } | { name: string }[] | null) {
  return Array.isArray(relation) ? relation[0]?.name : relation?.name;
}

export default async function AdminArchivesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const [
    { data: products },
    { data: categories },
    { data: images },
    { data: reviews },
    { data: websiteComments },
    { data: testimonials },
    { data: events },
  ] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, price, archived_at, created_at, archive_previous_status, category:categories(name)")
      .or("archived_at.not.is.null,status.eq.archived")
      .order("archived_at", { ascending: false }),
    supabase
      .from("categories")
      .select("id, name, slug, archived_at")
      .not("archived_at", "is", null)
      .order("archived_at", { ascending: false }),
    supabase
      .from("product_images")
      .select("id, url, alt, archived_at, product:products(name)")
      .not("archived_at", "is", null)
      .order("archived_at", { ascending: false }),
    supabase
      .from("reviews")
      .select("id, author_name, title, body, moderation_status, archived_at, product:products(name)")
      .not("archived_at", "is", null)
      .order("archived_at", { ascending: false }),
    supabase
      .from("site_comments")
      .select("id, name, comment_type, message, status, archived_at")
      .not("archived_at", "is", null)
      .order("archived_at", { ascending: false }),
    supabase
      .from("testimonials")
      .select("id, author_name, quote, archived_at")
      .not("archived_at", "is", null)
      .order("archived_at", { ascending: false }),
    supabase
      .from("events")
      .select("id, title, event_date, location, archived_at")
      .not("archived_at", "is", null)
      .order("archived_at", { ascending: false }),
  ]);

  const entries: ArchiveEntry[] = [
    ...(products ?? []).map((product) => ({
      kind: "products" as const,
      id: product.id,
      title: product.name,
      detail: `${formatPeso(Number(product.price))}${relationName(product.category) ? ` · ${relationName(product.category)}` : ""} · Restores as ${product.archive_previous_status === "draft" ? "draft" : "active"}`,
      archived_at: product.archived_at ?? product.created_at,
      previous_status: product.archive_previous_status === "draft" ? "draft" as const : "active" as const,
    })),
    ...(categories ?? []).map((category) => ({
      kind: "categories" as const,
      id: category.id,
      title: category.name,
      detail: category.slug,
      archived_at: category.archived_at,
    })),
    ...(images ?? []).map((image) => ({
      kind: "product_images" as const,
      id: image.id,
      title: image.alt || "Product image",
      detail: relationName(image.product) ? `Image for ${relationName(image.product)}` : "Product image",
      archived_at: image.archived_at,
      image_url: image.url,
    })),
    ...(reviews ?? []).map((review) => ({
      kind: "reviews" as const,
      id: review.id,
      title: review.title || `Comment by ${review.author_name}`,
      detail: [relationName(review.product), summarize(review.body)].filter(Boolean).join(" · "),
      archived_at: review.archived_at,
    })),
    ...(websiteComments ?? []).map((comment) => ({
      kind: "site_comments" as const,
      id: comment.id,
      title: `${SITE_COMMENT_TYPE_LABELS[comment.comment_type as SiteCommentType]} by ${comment.name}`,
      detail: [`Restores as ${comment.status}`, summarize(comment.message)].join(" · "),
      archived_at: comment.archived_at,
    })),
    ...(testimonials ?? []).map((testimonial) => ({
      kind: "testimonials" as const,
      id: testimonial.id,
      title: testimonial.author_name,
      detail: summarize(testimonial.quote),
      archived_at: testimonial.archived_at,
    })),
    ...(events ?? []).map((event) => ({
      kind: "events" as const,
      id: event.id,
      title: event.title,
      detail: [formatDate(event.event_date), event.location].filter(Boolean).join(" · "),
      archived_at: event.archived_at,
    })),
  ];

  const canManageAdmins = isSuperadmin(user);
  if (canManageAdmins && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const service = createServiceClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );
    const { data } = await service.auth.admin.listUsers({ perPage: 200 });
    for (const admin of data?.users ?? []) {
      if ((admin.email ?? "").toLowerCase() === user.email?.toLowerCase()) continue;
      const metadataArchive = admin.user_metadata?.archived_at;
      const bannedUntil = new Date(admin.banned_until ?? 0).getTime();
      const archivedAt = typeof metadataArchive === "string"
        ? metadataArchive
        : bannedUntil > Date.now() ? admin.banned_until : null;
      if (!archivedAt) continue;
      entries.push({
        kind: "admins",
        id: admin.id,
        title: admin.email ?? "Admin account",
        detail: admin.last_sign_in_at
          ? `Admin account · Last login ${formatDate(admin.last_sign_in_at)}`
          : "Admin account · Never logged in",
        archived_at: archivedAt,
      });
    }
  }

  entries.sort((a, b) => new Date(b.archived_at).getTime() - new Date(a.archived_at).getTime());

  return (
    <div>
      <h1 className="font-serif text-3xl text-charcoal">Archives</h1>
      <p className="mt-1 max-w-2xl text-sm text-charcoal/60">
        Archived items are hidden from the website and their active admin lists. Restore them here whenever you need them again.
      </p>
      <div className="mt-6">
        <ArchivesManager entries={entries} canManageAdmins={canManageAdmins} />
      </div>
    </div>
  );
}
