"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SITE_COMMENT_TYPE_LABELS, SITE_COMMENT_TYPE_OPTIONS } from "@/lib/comment-options";
import { createClient } from "@/lib/supabase/client";
import type { SiteComment, SiteCommentType } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { DatabaseArchiveButton } from "./ui";

type CommentAction = "publish" | "unpublish" | "reject";

const STATUS_LABELS: Record<SiteComment["status"], string> = {
  pending: "Pending Approval",
  published: "Published",
  rejected: "Rejected",
  unpublished: "Unpublished",
};

const STATUS_CLASSES: Record<SiteComment["status"], string> = {
  pending: "bg-amber-100 text-amber-800",
  published: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
  unpublished: "bg-charcoal/10 text-charcoal/60",
};

export function WebsiteCommentsManager({ comments }: { comments: SiteComment[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({
    name: "",
    comment_type: "comment" as SiteCommentType,
    message: "",
  });
  const [error, setError] = useState("");

  const act = async (comment: SiteComment, action: CommentAction) => {
    setBusy(comment.id + action);
    setError("");
    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("site_comments")
      .update({
        status: action === "publish"
          ? "published"
          : action === "reject" ? "rejected" : "unpublished",
      })
      .eq("id", comment.id);

    setBusy(null);
    if (updateError) {
      setError("Could not update this submission. Please try again.");
      return;
    }
    if (editing === comment.id) setEditing(null);
    router.refresh();
  };

  const startEdit = (comment: SiteComment) => {
    setEditing(comment.id);
    setDraft({
      name: comment.name,
      comment_type: comment.comment_type,
      message: comment.message,
    });
    setError("");
  };

  const saveEdit = async (comment: SiteComment) => {
    if (!draft.name.trim() || !draft.message.trim()) {
      setError("Name and message cannot be empty.");
      return;
    }

    setBusy(comment.id + "edit");
    setError("");
    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("site_comments")
      .update({
        name: draft.name.trim(),
        comment_type: draft.comment_type,
        message: draft.message.trim(),
      })
      .eq("id", comment.id);

    setBusy(null);
    if (updateError) {
      setError("Could not save your edits. Please try again.");
      return;
    }
    setEditing(null);
    router.refresh();
  };

  if (comments.length === 0) {
    return <div className="card py-10 text-center text-charcoal/50">No website comments yet.</div>;
  }

  return (
    <div className="space-y-4">
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {comments.map((comment) => (
        <div key={comment.id} className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-medium text-charcoal">{comment.name}</span>
                <span className="badge bg-lavender/40 text-charcoal/70">
                  {SITE_COMMENT_TYPE_LABELS[comment.comment_type]}
                </span>
                <span className={`badge ${STATUS_CLASSES[comment.status]}`}>
                  {STATUS_LABELS[comment.status]}
                </span>
              </div>
              <p className="mt-2 text-xs text-charcoal/45">{formatDate(comment.created_at)}</p>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-charcoal/75">
                {comment.message}
              </p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-charcoal/55">
                <span>Email: <a className="text-plum hover:underline" href={`mailto:${comment.email}`}>{comment.email}</a></span>
                {comment.phone && <span>Phone: <a className="text-plum hover:underline" href={`tel:${comment.phone}`}>{comment.phone}</a></span>}
                <span className="text-charcoal/40">Private contact details — never shown publicly</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {comment.status !== "published" && (
                <button
                  type="button"
                  onClick={() => act(comment, "publish")}
                  disabled={busy !== null}
                  className="text-xs uppercase tracking-wider text-emerald-700 hover:underline disabled:opacity-40"
                >
                  Publish
                </button>
              )}
              {comment.status === "published" && (
                <button
                  type="button"
                  onClick={() => act(comment, "unpublish")}
                  disabled={busy !== null}
                  className="text-xs uppercase tracking-wider text-charcoal/60 hover:underline disabled:opacity-40"
                >
                  Unpublish
                </button>
              )}
              {comment.status !== "rejected" && (
                <button
                  type="button"
                  onClick={() => act(comment, "reject")}
                  disabled={busy !== null}
                  className="text-xs uppercase tracking-wider text-amber-700 hover:underline disabled:opacity-40"
                >
                  Reject
                </button>
              )}
              <button
                type="button"
                onClick={() => startEdit(comment)}
                disabled={busy !== null}
                className="text-xs uppercase tracking-wider text-plum hover:underline disabled:opacity-40"
              >
                Edit
              </button>
              <DatabaseArchiveButton table="site_comments" id={comment.id} disabled={busy !== null} />
            </div>
          </div>

          {editing === comment.id && (
            <div className="mt-5 border-t border-lavender/50 pt-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-field" htmlFor={`comment-name-${comment.id}`}>Name</label>
                  <input
                    id={`comment-name-${comment.id}`}
                    maxLength={100}
                    value={draft.name}
                    onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-field" htmlFor={`comment-type-${comment.id}`}>Submission Type</label>
                  <select
                    id={`comment-type-${comment.id}`}
                    value={draft.comment_type}
                    onChange={(event) => setDraft({ ...draft, comment_type: event.target.value as SiteCommentType })}
                    className="input-field"
                  >
                    {SITE_COMMENT_TYPE_OPTIONS.map(([value, text]) => (
                      <option key={value} value={value}>{text}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mt-4">
                <label className="label-field" htmlFor={`comment-message-${comment.id}`}>Message</label>
                <textarea
                  id={`comment-message-${comment.id}`}
                  rows={4}
                  maxLength={5000}
                  value={draft.message}
                  onChange={(event) => setDraft({ ...draft, message: event.target.value })}
                  className="input-field"
                />
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => saveEdit(comment)}
                  disabled={busy !== null}
                  className="btn-primary !py-2 text-xs"
                >
                  {busy === comment.id + "edit" ? "Saving..." : "Save Changes"}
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
