import { WebsiteCommentsManager } from "@/components/admin/WebsiteCommentsManager";
import { createClient } from "@/lib/supabase/server";
import type { SiteComment } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = { title: "Website Comments" };

type CommentWithDetails = SiteComment & {
  site_comment_details: { email: string; phone: string | null } | null;
};

export default async function AdminWebsiteCommentsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("site_comments")
    .select("*, site_comment_details(email, phone)")
    .is("archived_at", null)
    .order("created_at", { ascending: false });

  const comments: SiteComment[] = (data ?? []).map(
    ({ site_comment_details, ...comment }: CommentWithDetails) => ({
      ...comment,
      email: site_comment_details?.email ?? "",
      phone: site_comment_details?.phone ?? null,
    })
  );

  return (
    <div>
      <h1 className="font-serif text-3xl text-charcoal">Website Comments</h1>
      <p className="mt-1 max-w-3xl text-sm text-charcoal/60">
        Review homepage comments, feedback, suggestions, and questions. Publish a submission
        before it appears on the website. Contact details are visible only to admins.
      </p>
      <div className="mt-6">
        <WebsiteCommentsManager comments={comments} />
      </div>
    </div>
  );
}
