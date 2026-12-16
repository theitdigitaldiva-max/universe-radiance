"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Category, CategoryImage } from "@/lib/types";
import { ImageUploadField } from "./ImageUploadField";

export function CollectionDisplayManager({
  categories,
  images,
}: {
  categories: Category[];
  images: CategoryImage[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const historyFor = (categoryId: string) =>
    images
      .filter((image) => image.category_id === categoryId)
      .sort((a, b) => b.sort_order - a.sort_order);

  const run = async (categoryId: string, action: (supabase: ReturnType<typeof createClient>) => Promise<void>) => {
    setBusy(categoryId);
    setError("");
    try {
      await action(createClient());
      router.refresh();
    } catch {
      setError("Could not save that change. Please try again.");
    } finally {
      setBusy("");
    }
  };

  const retireCurrent = async (
    supabase: ReturnType<typeof createClient>,
    categoryId: string
  ) => {
    await supabase
      .from("category_images")
      .update({ is_current: false, archived_at: new Date().toISOString() })
      .eq("category_id", categoryId)
      .eq("is_current", true);
  };

  const setPhoto = (category: Category, url: string) =>
    run(category.id, async (supabase) => {
      await retireCurrent(supabase, category.id);
      if (url) {
        const maxOrder = historyFor(category.id).reduce(
          (max, image) => Math.max(max, image.sort_order),
          0
        );
        const { error: insertError } = await supabase
          .from("category_images")
          .insert({
            category_id: category.id,
            url,
            is_current: true,
            sort_order: maxOrder + 1,
          });
        if (insertError) throw insertError;
      }
      const { error: categoryError } = await supabase
        .from("categories")
        .update({ image_url: url || null })
        .eq("id", category.id);
      if (categoryError) throw categoryError;
    });

  const restorePhoto = (category: Category, image: CategoryImage) =>
    run(category.id, async (supabase) => {
      await retireCurrent(supabase, category.id);
      const { error: historyError } = await supabase
        .from("category_images")
        .update({ is_current: true, archived_at: null })
        .eq("id", image.id);
      if (historyError) throw historyError;
      const { error: categoryError } = await supabase
        .from("categories")
        .update({ image_url: image.url })
        .eq("id", category.id);
      if (categoryError) throw categoryError;
    });

  const toggleFeatured = (category: Category, value: boolean) =>
    run(category.id, async (supabase) => {
      const { error: featureError } = await supabase
        .from("categories")
        .update({ is_featured: value })
        .eq("id", category.id);
      if (featureError) throw featureError;
    });

  if (categories.length === 0) {
    return (
      <p className="card p-6 text-sm text-charcoal/60">
        No collections yet. Add one under Categories first, then come back here
        to set its display photo.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-charcoal/60">
        Each collection shows the photo you set here on the homepage. Ticking{" "}
        <span className="font-medium text-charcoal">Featured</span> also puts it
        in the Featured Collections band above the grid. Replacing a photo keeps
        the old one under Recent photos so you can bring it back.
      </p>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {categories.map((category) => {
          const history = historyFor(category.id).filter(
            (image) => !image.is_current
          );
          const isBusy = busy === category.id;

          return (
            <div key={category.id} className="card space-y-4 p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-serif text-lg text-charcoal">
                    {category.name}
                  </h3>
                  <p className="text-xs text-charcoal/45">/{category.slug}</p>
                </div>
                {category.is_featured && (
                  <span className="badge bg-gold/20 text-charcoal">Featured</span>
                )}
              </div>

              <ImageUploadField
                label="Display photo"
                value={category.image_url ?? ""}
                folder="categories"
                removeLabel={category.image_url ? "Archive photo" : "Remove"}
                onChange={(url) => setPhoto(category, url)}
              />

              {category.image_url && (
                <p className="text-xs text-charcoal/45">
                  Archiving hides this photo from the site and keeps it under
                  Recent photos.
                </p>
              )}

              <label className="flex cursor-pointer items-center gap-2 text-sm text-charcoal/80">
                <input
                  type="checkbox"
                  checked={Boolean(category.is_featured)}
                  disabled={isBusy}
                  onChange={(event) =>
                    toggleFeatured(category, event.target.checked)
                  }
                  className="h-4 w-4 accent-plum"
                />
                Show in Featured Collections band
              </label>

              {history.length > 0 && (
                <div>
                  <p className="label-field">Recent photos</p>
                  <div className="mt-2 flex flex-wrap gap-3">
                    {history.slice(0, 6).map((image) => (
                      <div key={image.id} className="w-24">
                        <div className="relative h-16 w-24 overflow-hidden rounded-lg border border-lavender bg-lavender/10">
                          <Image
                            src={image.url}
                            alt="Previous collection photo"
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => restorePhoto(category, image)}
                          className="mt-1 text-[11px] uppercase tracking-wider text-plum hover:underline disabled:opacity-50"
                        >
                          Use this
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
