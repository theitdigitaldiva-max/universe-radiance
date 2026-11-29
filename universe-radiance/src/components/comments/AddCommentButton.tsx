"use client";

import { useEffect, useId, useRef, useState } from "react";
import { SITE_COMMENT_TYPE_OPTIONS } from "@/lib/comment-options";
import type { SiteCommentType } from "@/lib/types";

export function AddCommentButton({
  className = "btn-primary",
  label = "Add Comment",
}: {
  className?: string;
  label?: string;
}) {
  const titleId = useId();
  const nameId = useId();
  const emailId = useId();
  const phoneId = useId();
  const typeId = useId();
  const messageId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    comment_type: "comment" as SiteCommentType,
    message: "",
    website: "",
  });

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      buttonRef.current?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (open || status !== "done") return;
    setForm({
      name: "",
      email: "",
      phone: "",
      comment_type: "comment",
      message: "",
      website: "",
    });
    setStatus("idle");
  }, [open, status]);

  const close = () => {
    setOpen(false);
    setError("");
    if (status !== "done") setStatus("idle");
  };

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus("submitting");
    setError("");

    try {
      const response = await fetch("/api/site-comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) {
        setStatus("error");
        setError(data.error ?? "Could not send your message. Please try again.");
        return;
      }
      setStatus("done");
    } catch {
      setStatus("error");
      setError("Could not send your message. Please check your connection and try again.");
    }
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(true)}
        className={className}
      >
        {label}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-charcoal/60 p-0 sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-ivory p-6 shadow-2xl sm:max-w-lg sm:rounded-3xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="section-eyebrow">We Are Listening</p>
                <h2 id={titleId} className="mt-1 font-serif text-2xl text-charcoal">
                  {status === "done" ? "Message Received" : "Send Us a Message"}
                </h2>
              </div>
              <button
                type="button"
                onClick={close}
                className="rounded-full border border-lavender px-3 py-1 text-sm text-charcoal/60 hover:border-plum hover:text-plum"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            {status === "done" ? (
              <div className="py-8 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gold/20">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#8a718a" strokeWidth="2" className="h-7 w-7">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-charcoal/70">
                  Thank you for sharing your thoughts. Your message is pending approval and
                  will appear on the website only after the admin publishes it.
                </p>
                <button type="button" onClick={close} className="btn-primary mt-6">
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-6 space-y-4">
                <p className="text-sm leading-relaxed text-charcoal/65">
                  Share a comment, feedback, suggestion, or question. Your contact details stay
                  private, and your message is reviewed before it appears on the website.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label-field" htmlFor={nameId}>Your Name *</label>
                    <input
                      id={nameId}
                      required
                      maxLength={100}
                      autoFocus
                      autoComplete="name"
                      value={form.name}
                      onChange={(event) => set("name", event.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-field" htmlFor={emailId}>Email *</label>
                    <input
                      id={emailId}
                      type="email"
                      required
                      maxLength={254}
                      autoComplete="email"
                      value={form.email}
                      onChange={(event) => set("email", event.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-field" htmlFor={phoneId}>Phone (optional)</label>
                    <input
                      id={phoneId}
                      type="tel"
                      maxLength={50}
                      autoComplete="tel"
                      value={form.phone}
                      onChange={(event) => set("phone", event.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-field" htmlFor={typeId}>Submission Type</label>
                    <select
                      id={typeId}
                      value={form.comment_type}
                      onChange={(event) => set("comment_type", event.target.value as SiteCommentType)}
                      className="input-field"
                    >
                      {SITE_COMMENT_TYPE_OPTIONS.map(([value, text]) => (
                        <option key={value} value={value}>{text}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="label-field" htmlFor={messageId}>Message *</label>
                  <textarea
                    id={messageId}
                    rows={5}
                    required
                    maxLength={5000}
                    value={form.message}
                    onChange={(event) => set("message", event.target.value)}
                    className="input-field"
                    placeholder="Write your comment, feedback, suggestion, or question here..."
                  />
                </div>
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                  value={form.website}
                  onChange={(event) => set("website", event.target.value)}
                />
                {status === "error" && <p className="text-sm text-red-600">{error}</p>}
                <button type="submit" disabled={status === "submitting"} className="btn-primary w-full">
                  {status === "submitting" ? "Submitting..." : "Submit"}
                </button>
                <p className="text-center text-xs text-charcoal/45">
                  By submitting, you agree that your message may be published after review.
                  Your email and phone number will never be shown publicly.
                </p>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
