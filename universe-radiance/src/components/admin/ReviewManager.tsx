"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Review } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Stars } from "@/components/ui/Stars";

type ReviewAction = "approve" | "reject" | "unpublish" | "delete";

const STATUS_LABELS: Record<Review["moderation_status"], string> = {
  pending: "Pending Approval",
  approved: "Approved",
  rejected: "Rejected",
  unpublished: "Unpublished",
};

const STATUS_CLASSES: Record<Review["moderation_status"], string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
  unpublished: "bg-charcoal/10 text-charcoal/60",
};

export function ReviewManager({ reviews }: { reviews: Review[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ author_name: "", rating: null as number | null, title: "", body: "" });
  const [error, setError] = useState("");

  const act = async (review: Review, action: ReviewAction) => {
    if (action === "delete" && !window.confirm(`Delete the comment / review by ${review.author_name}? This cannot be undone.`)) {
      return;
    }

    setBusy(review.id + action);
    setError("");
    const supabase = createClient();
    const { error: updateError } = action === "delete"
      ? await supabase.from("reviews").delete().eq("id", review.id)
      : await supabase.from("reviews").update(
          action === "approve"
            ? { approved: true, moderation_status: "approved" }
            : {
                approved: false,
                moderation_status: action === "reject" ? "rejected" : "unpublished",
              }
        ).eq("id", review.id);

    setBusy(null);
    if (updateError) {
      setError("Could not update this submission. Please try again.");
      return;
    }
    if (editing === review.id) setEditing(null);
    router.refresh();
  };

  const startEdit = (review: Review) => {
    setEditing(review.id);
    setDraft({
      author_name: review.author_name,
      rating: review.rating,
      title: review.title ?? "",
      body: review.body,
    });
    setError("");
  };

  const saveEdit = async (review: Review) => {
    if (!draft.author_name.trim() || !draft.body.trim()) {
      setError("Name and comment / review cannot be empty.");
      return;
    }

    setBusy(review.id + "edit");
    setError("");
    const supabase = createClient();
    const { error: updateError } = await supabase.from("reviews").update({
      author_name: draft.author_name.trim(),
      rating: draft.rating,
      title: draft.title.trim() || null,
      body: draft.body.trim(),
    }).eq("id", review.id);

    setBusy(null);
    if (updateError) {
      setError("Could not save your edits. Please try again.");
      return;
    }
    setEditing(null);
    router.refresh();
  };

  if (reviews.length === 0) {
    return <div className="card py-10 text-center text-charcoal/50">No comments or reviews yet.</div>;
  }

  return (
    <div className="space-y-4">
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {reviews.map((review) => (
        <div key={review.id} className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                {review.rating !== null ? (
                  <Stars rating={review.rating} />
                ) : (
                  <span className="text-xs uppercase tracking-wider text-charcoal/45">No rating</span>
                )}
                <span className="text-sm font-medium text-charcoal">{review.author_name}</span>
                <span className={`badge ${STATUS_CLASSES[review.moderation_status]}`}>
                  {STATUS_LABELS[review.moderation_status]}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-charcoal/45">
                {review.product_name && <span>Product: {review.product_name}</span>}
                <span>{formatDate(review.created_at.slice(0, 10))}</span>
              </div>
              {review.title && <p className="mt-2 font-medium text-charcoal">{review.title}</p>}
              <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-charcoal/75">{review.body}</p>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {review.moderation_status !== "approved" && (
                <button
                  type="button"
                  onClick={() => act(review, "approve")}
                  disabled={busy !== null}
                  className="text-xs uppercase tracking-wider text-emerald-700 hover:underline disabled:opacity-40"
                >
                  Approve
                </button>
              )}
              {review.moderation_status === "approved" && (
                <button
                  type="button"
                  onClick={() => act(review, "unpublish")}
                  disabled={busy !== null}
                  className="text-xs uppercase tracking-wider text-charcoal/60 hover:underline disabled:opacity-40"
                >
                  Unpublish
                </button>
              )}
              {review.moderation_status !== "rejected" && (
                <button
                  type="button"
                  onClick={() => act(review, "reject")}
                  disabled={busy !== null}
                  className="text-xs uppercase tracking-wider text-amber-700 hover:underline disabled:opacity-40"
                >
                  Reject
                </button>
              )}
              <button
                type="button"
                onClick={() => startEdit(review)}
                disabled={busy !== null}
                className="text-xs uppercase tracking-wider text-plum hover:underline disabled:opacity-40"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => act(review, "delete")}
                disabled={busy !== null}
                className="text-xs uppercase tracking-wider text-red-500 hover:underline disabled:opacity-40"
              >
                Delete
              </button>
            </div>
          </div>

          {editing === review.id && (
            <div className="mt-5 border-t border-lavender/50 pt-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-field" htmlFor={`edit-name-${review.id}`}>Name</label>
                  <input
                    id={`edit-name-${review.id}`}
                    maxLength={100}
                    value={draft.author_name}
                    onChange={(event) => setDraft({ ...draft, author_name: event.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-field" htmlFor={`edit-rating-${review.id}`}>Rating</label>
                  <select
                    id={`edit-rating-${review.id}`}
                    value={draft.rating ?? ""}
                    onChange={(event) => setDraft({
                      ...draft,
                      rating: event.target.value ? Number(event.target.value) : null,
                    })}
                    className="input-field"
                  >
                    <option value="">No rating</option>
                    {[5, 4, 3, 2, 1].map((rating) => (
                      <option key={rating} value={rating}>{rating} {rating === 1 ? "star" : "stars"}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mt-4">
                <label className="label-field" htmlFor={`edit-title-${review.id}`}>Title</label>
                <input
                  id={`edit-title-${review.id}`}
                  maxLength={150}
                  value={draft.title}
                  onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                  className="input-field"
                />
              </div>
              <div className="mt-4">
                <label className="label-field" htmlFor={`edit-body-${review.id}`}>Comment / Review</label>
                <textarea
                  id={`edit-body-${review.id}`}
                  rows={4}
                  maxLength={5000}
                  value={draft.body}
                  onChange={(event) => setDraft({ ...draft, body: event.target.value })}
                  className="input-field"
                />
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => saveEdit(review)}
                  disabled={busy !== null}
                  className="btn-primary !py-2 text-xs"
                >
                  {busy === review.id + "edit" ? "Saving..." : "Save Changes"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  disabled={busy !== null}
                  className="btn-outline !py-2 text-xs"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
