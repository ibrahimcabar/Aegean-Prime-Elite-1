import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function PATCH(request: NextRequest) {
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
    const id = body?.id;
    const status = body?.status;

    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      !["active", "rejected"].includes(status)
    ) {
      return NextResponse.json(
        { error: "Geçersiz ilan veya durum." },
        { status: 400 }
      );
    }

    let translationUpdates = {};
    let translationWarning: string | null = null;

    if (status === "active") {
      const { data: property, error: propertyError } =
        await supabase
          .from("properties")
          .select("title, description")
          .eq("id", id)
          .eq("status", "pending")
          .maybeSingle();

      if (propertyError || !property) {
        return NextResponse.json(
          { error: "Bekleyen ilan bulunamadı." },
          { status: 404 }
        );
      }

      try {
        const secret = process.env.PROPERTY_TRANSLATION_SECRET;

        if (!secret) {
          throw new Error("Çeviri sistemi yapılandırılmamış.");
        }

        const translationResponse = await fetch(
          new URL("/api/translate-property", request.url),
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-translation-secret": secret,
            },
            body: JSON.stringify({
              title: property.title,
              description: property.description || "",
            }),
            cache: "no-store",
            signal: AbortSignal.timeout(8000),
          }
        );

        const translation = await translationResponse.json();

        if (
          !translationResponse.ok ||
          !translation.success ||
          !translation.title_translations ||
          !translation.description_translations
        ) {
          throw new Error("Otomatik çeviri başarısız.");
        }

        translationUpdates = {
          title_translations: translation.title_translations,
          description_translations:
            translation.description_translations,
        };
      } catch (translationError) {
        console.warn(
          "İlan çeviri hatası:",
          id,
          translationError
        );

        translationWarning =
          "İlan yayınlandı ancak otomatik çeviri tamamlanamadı.";
      }
    }

    const { data, error } = await supabase
      .from("properties")
      .update({ status, ...translationUpdates })
      .eq("id", id)
      .eq("status", "pending")
      .select("id, status")
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { error: "İlan güncellenemedi." },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "Bekleyen ilan bulunamadı." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      property: data,
      warning: translationWarning,
    });
  } catch {
    return NextResponse.json(
      { error: "Sunucu hatası." },
      { status: 500 }
    );
  }
}
