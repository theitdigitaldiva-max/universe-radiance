import { createClient as createServiceClient, type User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSuperadmin, SUPERADMIN_EMAIL } from "@/lib/admin";

export const dynamic = "force-dynamic";

function serviceClient() {
  return createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

async function requireSuperadmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isSuperadmin(user)) return null;
  return user;
}

function isArchivedUser(user: User) {
  return typeof user.user_metadata?.archived_at === "string"
    || new Date(user.banned_until ?? 0).getTime() > Date.now();
}

export async function GET(request: Request) {
  const caller = await requireSuperadmin();
  if (!caller) {
    return NextResponse.json({ error: "Only the super admin can manage admin accounts." }, { status: 403 });
  }

  const service = serviceClient();
  const { data, error } = await service.auth.admin.listUsers({ perPage: 200 });
  if (error) {
    return NextResponse.json({ error: "Could not load admin accounts." }, { status: 500 });
  }

  const archivedOnly = new URL(request.url).searchParams.get("view") === "archived";
  const users = (data.users ?? [])
    .filter((user) => archivedOnly ? isArchivedUser(user) : !isArchivedUser(user))
    .map((u) => ({
      id: u.id,
      email: u.email ?? "",
      created_at: u.created_at,
      last_sign_in_at: u.last_sign_in_at ?? null,
      archived_at: typeof u.user_metadata?.archived_at === "string" ? u.user_metadata.archived_at : null,
      is_you: u.id === caller.id,
      is_superadmin: (u.email ?? "").toLowerCase() === SUPERADMIN_EMAIL,
    }))
    .sort((a, b) => a.email.localeCompare(b.email));

  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  const caller = await requireSuperadmin();
  if (!caller) {
    return NextResponse.json({ error: "Only the super admin can manage admin accounts." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid Gmail or email address." }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }

  const service = serviceClient();
  const { error } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { role: "admin" },
  });

  if (error) {
    const message = error.message.toLowerCase().includes("already")
      ? "That email is already registered."
      : "Could not create the admin account. Please try again.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request) {
  const caller = await requireSuperadmin();
  if (!caller) {
    return NextResponse.json({ error: "Only the super admin can manage admin accounts." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "").trim();
  const archived = body?.archived;
  if (!id || typeof archived !== "boolean") {
    return NextResponse.json({ error: "Missing account id or archive action." }, { status: 400 });
  }
  if (id === caller.id) {
    return NextResponse.json(
      { error: "You cannot archive your own super admin account." },
      { status: 400 }
    );
  }

  const service = serviceClient();
  const { data: target, error: lookupError } = await service.auth.admin.getUserById(id);
  if (lookupError || !target.user) {
    return NextResponse.json({ error: "Could not find that admin account." }, { status: 404 });
  }
  if ((target.user.email ?? "").toLowerCase() === SUPERADMIN_EMAIL) {
    return NextResponse.json({ error: "The super admin account cannot be archived." }, { status: 400 });
  }

  const userMetadata = { ...target.user.user_metadata };
  if (archived) {
    userMetadata.archived_at = new Date().toISOString();
  } else {
    delete userMetadata.archived_at;
  }

  const { error } = await service.auth.admin.updateUserById(id, {
    ban_duration: archived ? "876000h" : "none",
    user_metadata: userMetadata,
  });
  if (error) {
    return NextResponse.json({ error: "Could not update that account. Please try again." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
