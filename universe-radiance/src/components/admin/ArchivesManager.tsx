"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { ArchiveEntry, ArchiveKind } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

const CATEGORY_LABELS: Record<ArchiveKind, string> = {
  products: "Products",
  categories: "Categories",
  product_images: "Product Images",
  reviews: "Comments & Reviews",
  site_comments: "Website Comments",
  testimonials: "Testimonials",
  events: "Events",
  admins: "Admin Accounts",
};

const CATEGORY_ORDER: ArchiveKind[] = [
  "products",
  "categories",
  "product_images",
  "reviews",
  "site_comments",
  "testimonials",
  "events",
  "admins",
];

export function ArchivesManager({
  entries,
  canManageAdmins,
}: {
  entries: ArchiveEntry[];
  canManageAdmins: boolean;
}) {
  const router = useRouter();
  const [active, setActive] = useState<"all" | ArchiveKind>("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const categories = CATEGORY_ORDER.filter((kind) => kind !== "admins" || canManageAdmins);
  const visible = active === "all"
    ? entries
    : entries.filter((entry) => entry.kind === active);

  const restore = async (entry: ArchiveEntry) => {
    setBusy(`${entry.kind}:${entry.id}`);
    setError("");

    try {
      if (entry.kind === "admins") {
        const response = await fetch("/api/admin-users", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: entry.id, archived: false }),
        });
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error ?? "Could not restore this admin account.");
        }
      } else {
        const supabase = createClient();
        const payload = entry.kind === "products"
          ? {
              archived_at: null,
              status: entry.previous_status === "draft" ? "draft" : "active",
              archive_previous_status: null,
            }
          : { archived_at: null };
        const { error: restoreError } = await supabase
          .from(entry.kind)
          .update(payload)
          .eq("id", entry.id);
        if (restoreError) throw restoreError;
      }
      router.refresh();
    } catch {
      setError("Could not restore this item. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2" aria-label="Archive categories">
        <button
          type="button"
          onClick={() => setActive("all")}
          aria-pressed={active === "all"}
          className={cn(
            "rounded-full border px-4 py-2 text-xs font-medium transition",
            active === "all"
              ? "border-plum bg-plum text-ivory"
              : "border-lavender bg-white text-charcoal/70 hover:border-plum"
          )}
        >
          All Archives ({entries.length})
        </button>
        {categories.map((kind) => {
          const count = entries.filter((entry) => entry.kind === kind).length;
          return (
            <button
              key={kind}
              type="button"
              onClick={() => setActive(kind)}
              aria-pressed={active === kind}
              className={cn(
                "rounded-full border px-4 py-2 text-xs font-medium transition",
                active === kind
                  ? "border-plum bg-plum text-ivory"
                  : "border-lavender bg-white text-charcoal/70 hover:border-plum"
              )}
            >
              {CATEGORY_LABELS[kind]} ({count})
            </button>
          );
        })}
      </div>

      {error && <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="mt-6 space-y-3">
        {visible.map((entry) => {
          const key = `${entry.kind}:${entry.id}`;
          return (
            <div key={key} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
              {entry.image_url && (
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-lavender/20">
                  <Image
                    src={entry.image_url}
                    alt={entry.title}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-charcoal">{entry.title}</p>
                  <span className="badge bg-gray-200 text-gray-600">{CATEGORY_LABELS[entry.kind]}</span>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-charcoal/60">{entry.detail}</p>
                <p className="mt-2 text-xs text-charcoal/45">Archived {formatDate(entry.archived_at)}</p>
              </div>
              <button
                type="button"
                onClick={() => restore(entry)}
                disabled={busy !== null}
                className="btn-outline shrink-0 !px-5 !py-2 text-xs disabled:opacity-40"
              >
                {busy === key ? "RESTORING..." : "RESTORE"}
              </button>
            </div>
          );
        })}

        {visible.length === 0 && (
          <div className="card py-12 text-center text-charcoal/50">
            {active === "all"
              ? "No archived items yet."
              : `No archived ${CATEGORY_LABELS[active].toLowerCase()} yet.`}
          </div>
        )}
      </div>
    </div>
  );
}
