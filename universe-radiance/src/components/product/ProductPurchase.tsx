"use client";

import { useState } from "react";
import { InterestedButton } from "@/components/shop/InterestedButton";

type Props = {
  productId: string;
  name: string;
  price: number;
  image: string;
  sizes: string[];
  stock: number;
};

export function ProductPurchase({ productId, name, price, image, sizes, stock }: Props) {
  const [size, setSize] = useState(sizes[0] ?? "");
  const [quantity, setQuantity] = useState(1);
  const inStock = stock > 0;

  return (
    <div className="space-y-5">
      <div>
        <span className="label-field">Bracelet Size</span>
        <div className="flex flex-wrap gap-2">
          {sizes.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setSize(item)}
              className={`rounded-full border px-4 py-2 text-sm transition ${
                size === item
                  ? "border-plum bg-plum text-ivory"
                  : "border-lavender bg-white text-charcoal hover:border-plum"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div>
          <span className="label-field">Quantity</span>
          <div className="flex items-center rounded-full border border-lavender bg-white">
            <button
              type="button"
              onClick={() => setQuantity((current) => Math.max(1, current - 1))}
              className="px-4 py-2 text-lg text-plum"
              aria-label="Decrease quantity"
            >
              −
            </button>
            <span className="w-8 text-center text-sm font-medium">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((current) => Math.min(99, current + 1))}
              className="px-4 py-2 text-lg text-plum"
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>
        </div>
        <p className="text-sm text-charcoal/60">
          {inStock ? `${stock} available` : "Made to order — ships in 5–7 days"}
        </p>
      </div>

      <InterestedButton
        productId={productId}
        name={name}
        price={price}
        image={image}
        sizes={sizes}
        initialSize={size}
        initialQuantity={quantity}
        className="btn-primary w-full sm:w-auto"
      />
      <p className="text-xs leading-relaxed text-charcoal/50">
        We will confirm availability and arrange payment personally. No online checkout is required.
      </p>
    </div>
  );
}
