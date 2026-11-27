"use client";

import { useState } from "react";
import type { Review } from "@/lib/types";
import { Stars } from "@/components/ui/Stars";

export function ReviewSection({
  productId,
  productName,
  reviews,
}: {
  productId: string;
  productName: string;
  reviews: Review[];
}) {
  const [form, setForm] = useState<{
    author_name: string;
    rating: number | null;
    title: string;
    body: string;
    website: string;
  }>({ author_name: "", rating: null, title: "", body: "", website: "" });
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus("submitting");
    setMessage("");

    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: productId, ...form }),
      });
      const data = await response.json();
      if (!response.ok) {
        setStatus("error");
        setMessage(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      setStatus("done");
      setMessage("Thank you! Your comment or review will appear after admin approval.");
      setForm({ author_name: "", rating: null, title: "", body: "", website: "" });
    } catch {
      setStatus("error");
      setMessage("Something went wrong. Please check your connection and try again.");
    }
  };

  const ratedReviews = reviews.filter(
    (review): review is Review & { rating: number } => review.rating !== null
  );
  const average = ratedReviews.length > 0
    ? ratedReviews.reduce((sum, review) => sum + review.rating, 0) / ratedReviews.length
    : 0;

  return (
    <section className="mt-14">
      <h2 className="font-serif text-2xl text-charcoal">Customer Comments & Reviews</h2>

      {reviews.length > 0 ? (
        <>
          {ratedReviews.length > 0 && (
            <div className="mt-3 flex items-center gap-3">
              <Stars rating={Math.round(average)} />
              <span className="text-sm text-charcoal/60">
                {average.toFixed(1)} · {ratedReviews.length}{" "}
                {ratedReviews.length === 1 ? "rating" : "ratings"}
              </span>
            </div>
          )}
          <div className="mt-6 space-y-4">
            {reviews.map((review) => (
              <article key={review.id} className="rounded-2xl bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {review.rating !== null ? (
                    <Stars rating={review.rating} />
                  ) : (
                    <span className="badge">Comment</span>
                  )}
                  <span className="text-xs text-charcoal/50">
                    {new Date(review.created_at).toLocaleDateString("en-PH", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                </div>
                {review.title && (
                  <h3 className="mt-2 font-medium text-charcoal">{review.title}</h3>
                )}
                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-charcoal/80">{review.body}</p>
                <p className="mt-3 text-xs uppercase tracking-widest text-plum">
                  — {review.author_name}
                </p>
              </article>
            ))}
          </div>
        </>
      ) : (
        <p className="mt-3 text-sm text-charcoal/60">
          No comments or reviews yet — be the first to share your experience with{" "}
          {productName}.
        </p>
      )}

      {status === "done" ? (
        <div className="mt-6 rounded-2xl border border-gold bg-gold/10 p-5 text-sm text-charcoal">
          <p>{message}</p>
          <button type="button" onClick={() => setStatus("idle")} className="btn-outline mt-4">
            Write Another
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 rounded-2xl bg-white p-6 shadow-sm">
          <h3 className="font-serif text-xl text-charcoal">Add a Comment / Write a Review</h3>
          <p className="mt-1 text-sm text-charcoal/55">
            Ratings are optional. Every submission is pending approval before it appears publicly.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-field" htmlFor="review-name">Your Name *</label>
              <input
                id="review-name"
                required
                maxLength={100}
                autoComplete="name"
                value={form.author_name}
                onChange={(event) => setForm({ ...form, author_name: event.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field" htmlFor="review-rating">Rating (optional)</label>
              <select
                id="review-rating"
                value={form.rating ?? ""}
                onChange={(event) => setForm({
                  ...form,
                  rating: event.target.value ? Number(event.target.value) : null,
                })}
                className="input-field"
              >
                <option value="">No rating — comment only</option>
                {[5, 4, 3, 2, 1].map((rating) => (
                  <option key={rating} value={rating}>{rating} {rating === 1 ? "star" : "stars"}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-4">
            <label className="label-field" htmlFor="review-title">Title (optional)</label>
            <input
              id="review-title"
              maxLength={150}
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              className="input-field"
            />
          </div>
          <div className="mt-4">
            <label className="label-field" htmlFor="review-body">Comment / Review *</label>
            <textarea
              id="review-body"
              required
              rows={4}
              maxLength={5000}
              value={form.body}
              onChange={(event) => setForm({ ...form, body: event.target.value })}
              className="input-field"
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
            onChange={(event) => setForm({ ...form, website: event.target.value })}
          />
          {status === "error" && <p className="mt-3 text-sm text-red-600">{message}</p>}
          <button type="submit" disabled={status === "submitting"} className="btn-primary mt-5">
            {status === "submitting" ? "Submitting..." : "Submit Comment / Review"}
          </button>
        </form>
      )}
    </section>
  );
}
