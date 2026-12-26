"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Category } from "@/lib/types";
import { slugify } from "@/lib/utils";
import { DatabaseArchiveButton } from "./ui";

export function CategoryManager({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    is_featured: false,
    show_description_on_site: false,
    display_on_site: true,
  });
  const [busy, setBusy] = useState(false);

  const startEdit = (category: Category) => {
    setEditing(category);
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description ?? "",
      is_featured: Boolean(category.is_featured),
      show_description_on_site: Boolean(category.show_description_on_site),
      display_on_site: category.display_on_site !== false,
    });
  };

  const reset = () => {
    setEditing(null);
    setForm({
      name: "",
      slug: "",
      description: "",
      is_featured: false,
      show_description_on_site: false,
      display_on_site: true,
    });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const supabase = createClient();
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim() || slugify(form.name),
      description: form.description.trim() || null,
      is_featured: form.is_featured,
      show_description_on_site: form.show_description_on_site,
      display_on_site: form.display_on_site,
    };
    if (editing) {
      await supabase.from("categories").update(payload).eq("id", editing.id);
    } else {
      const max = categories.reduce((m, c) => Math.max(m, c.sort_order), 0);
      await supabase
        .from("categories")
        .insert({ ...payload, sort_order: max + 1 });
    }
    setBusy(false);
    reset();
    router.refresh();
  };

  const toggleFeatured = async (category: Category, value: boolean) => {
    const supabase = createClient();
    await supabase.from("categories").update({ is_featured: value }).eq("id", category.id);
    router.refresh();
  };

  const toggleShowOnSite = async (category: Category, value: boolean) => {
    const supabase = createClient();
    await supabase
      .from("categories")
      .update({ show_description_on_site: value })
      .eq("id", category.id);
    router.refresh();
  };

  const toggleDisplayOnSite = async (category: Category, value: boolean) => {
    const supabase = createClient();
    await supabase
      .from("categories")
      .update({ display_on_site: value })
      .eq("id", category.id);
    router.refresh();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <form onSubmit={save} className="card h-fit space-y-4 p-6">
        <h2 className="font-serif text-xl text-charcoal">
          {editing ? "Edit Category" : "New Category"}
        </h2>
        <div>
          <label className="label-field" htmlFor="cat-name">Name *</label>
          <input
            id="cat-name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="input-field"
          />
        </div>
        <div>
          <label className="label-field" htmlFor="cat-slug">URL name</label>
          <input
            id="cat-slug"
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
            placeholder={slugify(form.name) || "auto-generated"}
            className="input-field"
          />
        </div>
        <div>
          <label className="label-field" htmlFor="cat-desc">Description</label>
          <textarea
            id="cat-desc"
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="input-field"
          />
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-charcoal/80">
          <input
            type="checkbox"
            checked={form.display_on_site}
            onChange={(e) => setForm({ ...form, display_on_site: e.target.checked })}
            className="h-4 w-4 accent-plum"
          />
          Display this collection on the website
        </label>
        <p className="-mt-2 text-xs text-charcoal/45">
          Untick to hide the collection tile and its shop filter while it is empty.
          Pieces already in this collection stay visible in the shop.
        </p>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-charcoal/80">
          <input
            type="checkbox"
            checked={form.show_description_on_site}
            onChange={(e) => setForm({ ...form, show_description_on_site: e.target.checked })}
            className="h-4 w-4 accent-plum"
          />
          Show this description on the homepage collection tiles
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-charcoal/80">
          <input
            type="checkbox"
            checked={form.is_featured}
            onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
            className="h-4 w-4 accent-plum"
          />
          Show in Featured Collections band
        </label>
        <p className="text-xs text-charcoal/45">
          The display photo is set under Site Content &rarr; Collection Display
          Photos, where you can also replace it or bring back an older one.
        </p>
        <div className="flex gap-2">
          <button type="submit" disabled={busy} className="btn-primary !py-2 text-xs">
            {busy ? "Saving..." : editing ? "Save Changes" : "Add Category"}
          </button>
          {editing && (
            <button type="button" onClick={reset} className="btn-outline !py-2 text-xs">
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[740px]">
          <thead className="bg-lavender/15">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-widest text-charcoal/50">Name</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-widest text-charcoal/50">URL name</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-widest text-charcoal/50">Sort Order</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-widest text-charcoal/50">Display on site</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-widest text-charcoal/50">Featured</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-widest text-charcoal/50">Description on site</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-widest text-charcoal/50"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-lavender/30">
            {categories.map((category) => (
              <tr key={category.id}>
                <td className="px-4 py-3 text-sm font-medium text-charcoal">{category.name}</td>
                <td className="px-4 py-3 text-sm text-charcoal/60">{category.slug}</td>
                <td className="px-4 py-3 text-sm text-charcoal/60">{category.sort_order}</td>
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={category.display_on_site !== false}
                    onChange={(e) => toggleDisplayOnSite(category, e.target.checked)}
                    className="h-4 w-4 accent-plum"
                    title="Untick to take this collection off the homepage tiles and shop filters"
                  />
                  {category.display_on_site === false && (
                    <span className="ml-2 text-xs uppercase tracking-wider text-charcoal/45">hidden</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={Boolean(category.is_featured)}
                    onChange={(e) => toggleFeatured(category, e.target.checked)}
                    className="h-4 w-4 accent-plum"
                  />
                </td>
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={Boolean(category.show_description_on_site)}
                    onChange={(e) => toggleShowOnSite(category, e.target.checked)}
                    className="h-4 w-4 accent-plum"
                    title={category.description ? undefined : "This collection has no description yet"}
                  />
                  {!category.description && (
                    <span className="ml-2 text-xs text-charcoal/40">no text</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-3">
                    <button onClick={() => startEdit(category)} className="text-xs uppercase tracking-wider text-plum hover:underline">
                      Edit
                    </button>
                    <DatabaseArchiveButton table="categories" id={category.id} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
