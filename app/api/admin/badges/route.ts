import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    // Authenticate the signed-in user
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "You must be signed in." },
        { status: 401 },
      );
    }

    // Verify administrator privileges
    const admin = createAdminClient();

    const { data: adminRole, error: adminError } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (adminError || !adminRole) {
      return NextResponse.json(
        { error: "Administrator access required." },
        { status: 403 },
      );
    }

    // Retrieve users and their manually assigned badges
    const { data: usersData, error: usersError } =
      await admin.auth.admin.listUsers({
        page: 1,
        perPage: 100,
      });

    if (usersError) {
      throw usersError;
    }

    const { data: badges, error: badgesError } = await admin
      .from("user_badges")
      .select("id, user_id, badge_type, created_at");

    if (badgesError) {
      throw badgesError;
    }

    const searchParams = new URL(request.url).searchParams;
    const search = (searchParams.get("search") || "").toLowerCase();

    const users = usersData.users
      .filter((account) => {
        const email = account.email?.toLowerCase() || "";
        const name = account.user_metadata?.full_name?.toLowerCase() || "";

        return !search || email.includes(search) || name.includes(search);
      })
      .map((account) => ({
        id: account.id,
        email: account.email,
        full_name: account.user_metadata?.full_name || null,
        badges: (badges || []).filter((badge) => badge.user_id === account.id),
      }));

    return NextResponse.json({ users });
  } catch (error) {
    console.error("Admin badge lookup error:", error);

    return NextResponse.json(
      { error: "Unable to load users and badges." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "You must be signed in." },
        { status: 401 },
      );
    }

    const admin = createAdminClient();

    const { data: adminRole, error: adminError } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (adminError || !adminRole) {
      return NextResponse.json(
        { error: "Administrator access required." },
        { status: 403 },
      );
    }

    const body = await request.json();
    const { user_id, badge_type } = body;

    if (!user_id || badge_type !== "team") {
      return NextResponse.json(
        { error: "A valid user and Team badge type are required." },
        { status: 400 },
      );
    }

    const { error: badgeError } = await admin.from("user_badges").upsert(
      {
        user_id,
        badge_type: "team",
        awarded_by: user.id,
      },
      {
        onConflict: "user_id,badge_type",
      },
    );

    if (badgeError) {
      throw badgeError;
    }

    return NextResponse.json({
      success: true,
      message: "Team badge awarded successfully.",
    });
  } catch (error) {
    console.error("Admin badge award error:", error);

    return NextResponse.json(
      { error: "Unable to award Team badge." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "You must be signed in." },
        { status: 401 },
      );
    }

    const admin = createAdminClient();

    const { data: adminRole, error: adminError } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (adminError || !adminRole) {
      return NextResponse.json(
        { error: "Administrator access required." },
        { status: 403 },
      );
    }

    const body = await request.json();
    const { user_id, badge_type } = body;

    if (!user_id || badge_type !== "team") {
      return NextResponse.json(
        { error: "Only Team badges can be revoked through this endpoint." },
        { status: 400 },
      );
    }

    const { error: deleteError } = await admin
      .from("user_badges")
      .delete()
      .eq("user_id", user_id)
      .eq("badge_type", "team");

    if (deleteError) {
      throw deleteError;
    }

    return NextResponse.json({
      success: true,
      message: "Team badge revoked successfully.",
    });
  } catch (error) {
    console.error("Admin badge revocation error:", error);

    return NextResponse.json(
      { error: "Unable to revoke Team badge." },
      { status: 500 },
    );
  }
}
