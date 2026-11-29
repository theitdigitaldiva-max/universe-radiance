"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  new: "bg-amber-100 text-amber-800",
  confirmed: "bg-blue-100 text-blue-800",
  in_discussion: "bg-blue-100 text-blue-800",
  processing: "bg-indigo-100 text-indigo-800",
  quoted: "bg-indigo-100 text-indigo-800",
  ready_for_pickup: "bg-purple-100 text-purple-800",
  accepted: "bg-purple-100 text-purple-800",
  completed: "bg-emerald-100 text-emerald-800",
  replied: "bg-emerald-100 text-emerald-800",
  paid: "bg-emerald-100 text-emerald-800",
  unpaid: "bg-rose-100 text-rose-800",
  cancelled: "bg-gray-200 text-gray-700",
  declined: "bg-gray-200 text-gray-700",
  closed: "bg-gray-200 text-gray-700",
  active: "bg-emerald-100 text-emerald-800",
  draft: "bg-gray-200 text-gray-700",
  archived: "bg-gray-200 text-gray-500",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize", STATUS_COLORS[status] ?? "bg-gray-100 text-gray-700")}>
      {status.replace(/_/g, " ")}
    </span>
  );
}

type ArchiveTable =
  | "products"
  | "categories"
  | "product_images"
  | "reviews"
  | "site_comments"
  | "testimonials"
  | "events";

export function ArchiveButton({
  onArchive,
  label = "Archive",
  disabled = false,
  className = "text-xs uppercase tracking-wider text-red-500 hover:underline",
}: {
  onArchive: () => Promise<void>;
  label?: string;
  disabled?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const confirmArchive = async () => {
    setBusy(true);
    setError("");
    try {
      await onArchive();
      setOpen(false);
    } catch {
      setError("Could not archive this item. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError("");
          setOpen(true);
        }}
        disabled={disabled}
        className={className}
      >
        {label}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-charcoal/60 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busy) setOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="archive-confirm-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onKeyDown={(event) => {
              if (event.key === "Escape" && !busy) setOpen(false);
            }}
          >
            <h2 id="archive-confirm-title" className="font-serif text-xl text-charcoal">
              ARE YOU SURE YOU WANT TO ARCHIVE?
            </h2>
            <p className="mt-2 text-sm text-charcoal/60">
              It will be hidden from the website and moved to Archives, where you can restore it.
            </p>
            {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                autoFocus
                onClick={() => setOpen(false)}
                disabled={busy}
                className="btn-outline !px-6 !py-2 text-xs"
              >
                NO
              </button>
              <button
                type="button"
                onClick={confirmArchive}
                disabled={busy}
                className="rounded-full bg-red-600 px-6 py-2 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {busy ? "ARCHIVING..." : "YES"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function DatabaseArchiveButton({
  table,
  id,
  productStatus,
  ...props
}: {
  table: ArchiveTable;
  id: string;
  productStatus?: "active" | "draft";
} & Omit<React.ComponentProps<typeof ArchiveButton>, "onArchive">) {
  const router = useRouter();

  const archive = async () => {
    const supabase = createClient();
    const archivedAt = new Date().toISOString();
    const payload = table === "products"
      ? { archived_at: archivedAt, status: "archived", archive_previous_status: productStatus === "draft" ? "draft" : "active" }
      : { archived_at: archivedAt };
    const { error } = await supabase.from(table).update(payload).eq("id", id);
    if (error) throw error;
    router.refresh();
  };

  return <ArchiveButton onArchive={archive} {...props} />;
}

export function Th({ children }: { children?: React.ReactNode }) {
  return (
    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-widest text-charcoal/50">
      {children}
    </th>
  );
}

export function Td({
  children,
  className,
  colSpan,
}: {
  children?: React.ReactNode;
  className?: string;
  colSpan?: number;
}) {
  return (
    <td colSpan={colSpan} className={cn("px-4 py-3 text-sm text-charcoal/80", className)}>
      {children}
    </td>
  );
}
