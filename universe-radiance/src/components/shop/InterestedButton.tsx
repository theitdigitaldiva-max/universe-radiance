"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { formatPeso } from "@/lib/utils";

type Props = {
  productId: string;
  name: string;
  price: number;
  image: string;
  sizes: string[];
  initialSize?: string;
  initialQuantity?: number;
  className?: string;
  label?: string;
};

export function InterestedButton({
  productId,
  name,
  price,
  image,
  sizes,
  initialSize,
  initialQuantity = 1,
  className = "btn-outline flex-1",
  label = "Interested",
}: Props) {
  const titleId = useId();
  const nameId = useId();
  const emailId = useId();
  const phoneId = useId();
  const sizeId = useId();
  const quantityId = useId();
  const messageId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
    size: initialSize ?? sizes[0] ?? "",
    quantity: initialQuantity,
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

  const openModal = () => {
    setForm((current) => ({
      ...current,
      size: initialSize ?? sizes[0] ?? "",
      quantity: initialQuantity,
    }));
    setOpen(true);
  };

  const set = (key: keyof typeof form, value: string | number) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const close = () => {
    setOpen(false);
    if (status === "done") {
      setForm({
        name: "",
        email: "",
        phone: "",
        message: "",
        size: initialSize ?? sizes[0] ?? "",
        quantity: initialQuantity,
        website: "",
      });
    }
    setStatus("idle");
    setError("");
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus("submitting");
    setError("");

    try {
      const response = await fetch("/api/interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: productId, ...form }),
      });
      const data = await response.json();
      if (!response.ok) {
        setStatus("error");
        setError(data.error ?? "Could not send your request. Please try again.");
        return;
      }
      setStatus("done");
    } catch {
      setStatus("error");
      setError("Could not send your request. Please check your connection and try again.");
    }
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={openModal}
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
              <h2 id={titleId} className="font-serif text-2xl text-charcoal">
                {status === "done" ? "Interest Sent" : "Interested in This Piece?"}
              </h2>
              <button
                type="button"
                onClick={close}
                className="rounded-full border border-lavender px-3 py-1 text-sm text-charcoal/60 hover:border-plum hover:text-plum"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="mt-5 flex items-center gap-4 rounded-2xl bg-white p-4">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-lavender/20">
                <Image src={image} alt={name} fill sizes="64px" className="object-cover" />
              </div>
              <div>
                <p className="font-serif text-lg text-charcoal">{name}</p>
                <p className="text-sm text-plum">{formatPeso(price)}</p>
              </div>
            </div>

            {status === "done" ? (
              <div className="py-8 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gold/20">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#8a718a" strokeWidth="2" className="h-7 w-7">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-charcoal/70">
                  Thank you! Your interest has been saved and the shop has been notified.
                </p>
                <button type="button" onClick={close} className="btn-primary mt-6">
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-6 space-y-4">
                <p className="text-sm leading-relaxed text-charcoal/65">
                  Leave your details and we will contact you personally about this piece.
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
                    <label className="label-field" htmlFor={phoneId}>Contact Number</label>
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
                    <label className="label-field" htmlFor={sizeId}>Preferred Size</label>
                    <select
                      id={sizeId}
                      value={form.size}
                      onChange={(event) => set("size", event.target.value)}
                      className="input-field"
                    >
                      <option value="">Not sure yet</option>
                      {sizes.map((size) => <option key={size} value={size}>{size}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="label-field" htmlFor={quantityId}>Quantity</label>
                  <input
                    id={quantityId}
                    type="number"
                    min={1}
                    max={99}
                    required
                    value={form.quantity}
                    onChange={(event) => set("quantity", Number(event.target.value))}
                    className="input-field sm:max-w-32"
                  />
                </div>
                <div>
                  <label className="label-field" htmlFor={messageId}>Message (optional)</label>
                  <textarea
                    id={messageId}
                    rows={4}
                    maxLength={2000}
                    value={form.message}
                    onChange={(event) => set("message", event.target.value)}
                    className="input-field"
                    placeholder="Ask about availability, sizing, gifting, or anything else..."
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
                  {status === "submitting" ? "Sending..." : "Send Interest"}
                </button>
                <p className="text-center text-xs text-charcoal/45">No payment or checkout is required.</p>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
