import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin/AdminShell";
import { SignOutButton } from "@/components/admin/SignOutButton";
import { isAdminUser } from "@/lib/admin";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = (await headers()).get("x-pathname") ?? "";
  const isAuthPage = pathname === "/admin/login" || pathname === "/admin/reset-password";

  if (isAuthPage) return <>{children}</>;

  if (!user) redirect("/admin/login");

  if (user && !isAdminUser(user)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-lavender/15 px-4">
        <div className="card max-w-md p-8 text-center">
          <h1 className="font-serif text-2xl text-charcoal">No admin access</h1>
          <p className="mt-2 text-sm text-charcoal/60">
            The account <strong>{user.email}</strong> is not an admin. Log out
            and sign in with an admin account.
          </p>
          <SignOutButton />
        </div>
      </div>
    );
  }

  const [
    { count: pendingOrders },
    { count: newInquiries },
    { count: pendingReviews },
    { count: pendingWebsiteComments },
  ] = await Promise.all([
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("inquiries").select("id", { count: "exact", head: true }).eq("status", "new"),
    supabase.from("reviews").select("id", { count: "exact", head: true }).eq("moderation_status", "pending").is("archived_at", null),
    supabase.from("site_comments").select("id", { count: "exact", head: true }).eq("status", "pending").is("archived_at", null),
  ]);

  const badges: Record<string, number | null> = {
    "/admin/orders": pendingOrders,
    "/admin/inquiries": newInquiries,
    "/admin/reviews": pendingReviews,
    "/admin/comments": pendingWebsiteComments,
  };

  return (
    <AdminShell email={user?.email ?? ""} badges={badges}>
      {children}
    </AdminShell>
  );
}
