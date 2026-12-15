
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

import { previewPropertyImport } from "../../../lib/integrations/repository";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const token = request.headers
      .get("authorization")
      ?.replace(/^Bearer\s+/i, "")
      .trim();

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

    const { data: admin, error: adminError } =
      await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (adminError || !admin) {
      return NextResponse.json(
        { error: "Yönetici yetkisi gerekli." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Geçersiz istek içeriği." },
        { status: 400 }
      );
    }

    const sourceId = body.source_id;
    const properties = body.properties;

    if (
      typeof sourceId !== "number" ||
      !Number.isSafeInteger(sourceId) ||
      sourceId <= 0
    ) {
      return NextResponse.json(
        { error: "Geçerli bir kaynak ID gerekli." },
        { status: 400 }
      );
    }

    if (!Array.isArray(properties)) {
      return NextResponse.json(
        { error: "İlan listesi gerekli." },
        { status: 400 }
      );
    }

    if (
      properties.length === 0 ||
      properties.length > 500
    ) {
      return NextResponse.json(
        {
          error:
            "Tek istekte 1 ile 500 arasında ilan gönderilebilir.",
        },
        { status: 400 }
      );
    }

    if (
      properties.some(
        (property) =>
          !property ||
          typeof property !== "object" ||
          Array.isArray(property)
      )
    ) {
      return NextResponse.json(
        { error: "Geçersiz ilan verisi." },
        { status: 400 }
      );
    }

    const result = await previewPropertyImport(
      sourceId,
      properties
    );

    return NextResponse.json({
      success: true,
      ...result,
    });

  } catch (error) {
    console.error(
      "Integration preview error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error: "İlan aktarımı önizlemesi oluşturulamadı.",
        database_writes: 0,
      },
      { status: 500 }
    );
  }
}
