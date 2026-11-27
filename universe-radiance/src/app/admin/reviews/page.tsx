import { createClient } from "@/lib/supabase/server";
import { ReviewManager } from "@/components/admin/ReviewManager";
import type { Review } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = { title: "Comments & Reviews" };

export default async function AdminReviewsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("reviews")
    .select("*, products(name)")
    .is("archived_at", null)
    .order("approved", { ascending: true })
    .order("created_at", { ascending: false });

  const reviews: Review[] = (data ?? []).map(
    ({ products, ...review }: { products?: { name: string } | null } & Review) => ({
      ...review,
      product_name: products?.name ?? null,
    })
  );

  return (
    <div>
      <h1 className="font-serif text-3xl text-charcoal">Comments & Reviews</h1>
      <p className="mt-1 text-sm text-charcoal/60">
        Approve, edit, reject, unpublish, or archive customer submissions. Only approved comments and reviews appear publicly.
      </p>
      <div className="mt-6">
        <ReviewManager reviews={reviews} />
      </div>
    </div>
  );
}
