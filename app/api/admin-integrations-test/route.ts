import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  prepareImport,
  normalizeProperty,
  createPropertyHash,
  type ExternalProperty,
} from "../../../lib/integrations/engine";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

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

    const sample: ExternalProperty = {
      external_id: "TEST-001",
      title: "Velora Test Villa",
      description: "Otomatik aktarım test ilanı.",
      property_type: "Villa",
      country: "Türkiye",
      city: "Antalya",
      price: 250000,
      currency: "EUR",
      area_sqm: 180,
      beds: 4,
      images: [
        "https://example.com/villa-1.jpg",
        "https://example.com/villa-1.jpg",
        "https://example.com/villa-2.jpg",
        "invalid-url",
      ],
      source_status: "active",
    };

    const prepared = prepareImport([
      sample,
      {
        ...sample,
        title: "Tekrarlanan ilan",
      },
      {
        ...sample,
        external_id: "TEST-002",
        price: -5000,
      },
      {
        ...sample,
        external_id: "TEST-003",
        currency: "INVALID",
      },
      {
        ...sample,
        external_id: "TEST-004",
        title: " ",
      },
    ]);

    const original = normalizeProperty(sample);

    const changed = normalizeProperty({
      ...sample,
      price: 240000,
    });

    const unchanged = normalizeProperty({
      ...sample,
    });

    const originalHash =
      createPropertyHash(original);

    const changedHash =
      createPropertyHash(changed);

    const unchangedHash =
      createPropertyHash(unchanged);

    const tests = [
      {
        name: "Geçerli ilan kontrolü",
        passed: prepared.valid.some(
          (item) =>
            item.property.external_id === "TEST-001"
        ),
      },
      {
        name: "Mükerrer ilan kontrolü",
        passed: prepared.errors.some(
          (item) =>
            item.external_id === "TEST-001" &&
            item.error.includes("Tekrarlanan")
        ),
      },
      {
        name: "Negatif fiyat kontrolü",
        passed: prepared.errors.some(
          (item) =>
            item.external_id === "TEST-002"
        ),
      },
      {
        name: "Para birimi kontrolü",
        passed: prepared.errors.some(
          (item) =>
            item.external_id === "TEST-003"
        ),
      },
      {
        name: "Fotoğraf temizleme kontrolü",
        passed:
          original.images.length === 2 &&
          original.images.includes(
            "https://example.com/villa-1.jpg"
          ) &&
          original.images.includes(
            "https://example.com/villa-2.jpg"
          ),
      },
      {
        name: "Boş başlık kontrolü",
        passed: prepared.errors.some(
          (item) =>
            item.external_id === "TEST-004"
        ),
      },
      {
        name: "Fiyat değişikliği kontrolü",
        passed: originalHash !== changedHash,
      },
      {
        name: "Değişmeyen ilan kontrolü",
        passed: originalHash === unchangedHash,
      },
    ];

    const passed = tests.filter(
      (test) => test.passed
    ).length;

    return NextResponse.json(
      {
        engine: "Velora Import Engine 1.0",
        mode: "dry-run",
        success: passed === tests.length,
        total_tests: tests.length,
        passed_tests: passed,
        failed_tests: tests.length - passed,
        database_writes: 0,
        tests,
        preparation: {
          total_received: prepared.total_received,
          total_valid: prepared.total_valid,
          total_failed: prepared.total_failed,
          errors: prepared.errors,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Aktarım motoru test hatası." },
      { status: 500 }
    );
  }
}
