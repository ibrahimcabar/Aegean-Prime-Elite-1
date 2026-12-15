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

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publicKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const serviceKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !publicKey || !serviceKey) {
      return NextResponse.json(
        { error: "Sunucu yapılandırması eksik." },
        { status: 500 }
      );
    }

    const supabase = createClient(url, publicKey, {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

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

    const server = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const [sourcesResult, logsResult] =
      await Promise.all([
        server
          .from("integration_sources")
          .select(`
            id,
            created_at,
            name,
            website_url,
            integration_type,
            owner_id,
            is_active,
            auto_sync,
            sync_interval_minutes,
            last_sync_at,
            last_sync_status
          `)
          .order("created_at", { ascending: false }),

        server
          .from("integration_sync_logs")
          .select(`
            id,
            source_id,
            started_at,
            finished_at,
            sync_type,
            status,
            total_received,
            total_created,
            total_updated,
            total_unchanged,
            total_unpublished,
            total_failed
          `)
          .order("started_at", { ascending: false })
          .limit(100),
      ]);

    if (sourcesResult.error || logsResult.error) {
      return NextResponse.json(
        { error: "Entegrasyon verileri alınamadı." },
        { status: 500 }
      );
    }

    const sources = sourcesResult.data ?? [];

    const counts = await Promise.all(
      sources.map(async (source) => {
        const { count, error } = await server
          .from("integration_property_links")
          .select("id", {
            count: "exact",
            head: true,
          })
          .eq("source_id", source.id);

        if (error) {
          throw new Error("İlan sayısı alınamadı.");
        }

        return {
          ...source,
          imported_properties: count ?? 0,
        };
      })
    );

    return NextResponse.json(
      {
        sources: counts,
        logs: logsResult.data ?? [],
        summary: {
          total_sources: counts.length,
          active_sources: counts.filter(
            (source) => source.is_active
          ).length,
          automatic_sources: counts.filter(
            (source) => source.is_active && source.auto_sync
          ).length,
          total_imported_properties: counts.reduce(
            (total, source) =>
              total + source.imported_properties,
            0
          ),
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
      { error: "Beklenmeyen sunucu hatası." },
      { status: 500 }
    );
  }
}
