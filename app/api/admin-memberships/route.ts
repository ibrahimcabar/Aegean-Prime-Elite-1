import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const token = request.headers
      .get("authorization")
      ?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return NextResponse.json(
        { error: "Yönetici oturumu gerekli." },
        { status: 401 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        global: {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Geçersiz oturum." },
        { status: 401 }
      );
    }

    const { data, error } = await supabase.rpc(
      "admin_list_memberships"
    );

    if (error) {
      console.error("Membership list error:", error);

      return NextResponse.json(
        {
          error:
            error.code === "42501"
              ? "Yönetici yetkiniz bulunmuyor."
              : "Üyelik bilgileri alınamadı.",
        },
        {
          status: error.code === "42501" ? 403 : 500,
        }
      );
    }

    return NextResponse.json(
      { memberships: data ?? [] },
      {
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );
  } catch (error) {
    console.error("Admin memberships error:", error);

    return NextResponse.json(
      { error: "Sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
export async function POST(request: NextRequest) {
  try {
    const token = request.headers
      .get("authorization")
      ?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return NextResponse.json(
        { error: "Oturum gerekli." },
        { status: 401 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        global: {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const { data: authData, error: authError } =
      await supabase.auth.getUser(token);

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: "Geçersiz oturum." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Geçersiz istek." },
        { status: 400 }
      );
    }

    const {
      user_id,
      action,
      days,
      reason,
      request_id,
    } = body;

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    const allowedActions = [
  "extend_trial",
  "extend_subscription",
  "renew_subscription",
  "grant_lifetime_free",
  "revoke_lifetime_free",
];

    if (
      typeof user_id !== "string" ||
      !uuidPattern.test(user_id) ||
      typeof request_id !== "string" ||
      !uuidPattern.test(request_id) ||
      !allowedActions.includes(action) ||
      typeof reason !== "string" ||
      reason.trim().length < 5 ||
      reason.trim().length > 1000
    ) {
      return NextResponse.json(
        { error: "Geçersiz üyelik işlemi." },
        { status: 400 }
      );
    }

    if (
  action === "grant_lifetime_free" ||
  action === "revoke_lifetime_free"
) {
      if (days !== null) {
        return NextResponse.json(
          { error: "Süresiz üyelikte gün belirtilmez." },
          { status: 400 }
        );
      }
    } else if (![7, 15, 30, 90, 365].includes(days)) {
      return NextResponse.json(
        { error: "Geçersiz üyelik süresi." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase.rpc(
      "admin_manage_membership",
      {
        p_user_id: user_id,
        p_action: action,
        p_days: days,
        p_reason: reason.trim(),
        p_request_id: request_id,
      }
    );

    if (error) {
      if (error.code === "42501") {
        return NextResponse.json(
          { error: "Yönetici yetkisi gerekli." },
          { status: 403 }
        );
      }

      if (error.code === "P0001") {
        return NextResponse.json(
          { error: error.message },
          { status: 400 }
        );
      }

      console.error("Membership RPC error:", error);

      return NextResponse.json(
        { error: "Üyelik işlemi tamamlanamadı." },
        { status: 500 }
      );
    }

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "private, no-store",
      },
    });

  } catch (error) {
    console.error("Membership management error:", error);

    return NextResponse.json(
      { error: "Sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
