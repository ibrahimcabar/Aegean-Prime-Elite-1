import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
export const dynamic = "force-dynamic";

async function authorizeAdmin(request: NextRequest) {
  const token = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "");

  if (!token) {
    return { error: "Oturum gerekli.", status: 401 } as const;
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
    return { error: "Geçersiz oturum.", status: 401 } as const;
  }

  const { data: admin, error: adminError } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError || !admin) {
    return { error: "Yönetici yetkisi gerekli.", status: 403 } as const;
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceKey) {
    return {
      error: "Sunucu yapılandırma hatası.",
      status: 500,
    } as const;
  }

  const service = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceKey,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );

  return { service } as const;
}

export async function GET(request: NextRequest) {
  try {
    const auth = await authorizeAdmin(request);

    if ("error" in auth) {
      return NextResponse.json(
        { error: auth.error },
        { status: auth.status }
      );
    }

    const { service } = auth;
const params = request.nextUrl.searchParams;

if (params.get("mode") === "search") {
  const search = (params.get("search") || "").trim();
  const page = Number(params.get("page") || "1");
  const pageSize = 24;

  if (
    search.length > 150 ||
    !Number.isInteger(page) ||
    page < 1 ||
    page > 100000
  ) {
    return NextResponse.json(
      { error: "Geçersiz arama parametreleri." },
      { status: 400 }
    );
  }

  let propertyQuery = service
    .from("properties")
    .select(
      "id, title, city, country, image, price, currency",
      { count: "exact" }
    )
    .eq("status", "active");

  if (/^#?\d+$/.test(search)) {
    const propertyId = Number(search.replace(/^#/, ""));

    if (
      !Number.isSafeInteger(propertyId) ||
      propertyId <= 0
    ) {
      return NextResponse.json(
        { error: "Geçersiz ilan numarası." },
        { status: 400 }
      );
    }

    propertyQuery = propertyQuery.eq("id", propertyId);
  } else if (search) {
    const safeSearch = search
      .replace(/[^\p{L}\p{N}\s-]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (!safeSearch) {
      return NextResponse.json(
        { error: "Geçersiz arama metni." },
        { status: 400 }
      );
    }

    propertyQuery = propertyQuery.or(
      `title.ilike.%${safeSearch}%,city.ilike.%${safeSearch}%,country.ilike.%${safeSearch}%`
    );
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data: properties, count, error } =
    await propertyQuery
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to);

  if (error) {
    console.error("Showcase property search:", error);

    return NextResponse.json(
      { error: "İlanlar alınamadı." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      success: true,
      properties: properties || [],
      total: count || 0,
      page,
      pageSize,
      totalPages: Math.ceil((count || 0) / pageSize),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
    const { data: selected, error: selectedError } =
      await service
        .from("homepage_showcase")
        .select("position, property_id")
        .order("position", { ascending: true });

    if (selectedError) {
      console.error(selectedError);

      return NextResponse.json(
        { error: "Vitrin seçimleri alınamadı." },
        { status: 500 }
      );
    }

    const { data: showcase, error: showcaseError } =
      await service.rpc("velora_homepage_showcase");

    if (showcaseError) {
      console.error(showcaseError);

      return NextResponse.json(
        { error: "Vitrin önizlemesi alınamadı." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        selected: selected || [],
        showcase: showcase || [],
        maxSelections: 6,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Homepage showcase GET:", error);

    return NextResponse.json(
      { error: "Sunucu hatası." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await authorizeAdmin(request);

    if ("error" in auth) {
      return NextResponse.json(
        { error: auth.error },
        { status: auth.status }
      );
    }

    const { service } = auth;

    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Geçersiz istek." },
        { status: 400 }
      );
    }

    const propertyIds = body?.property_ids;

    if (!Array.isArray(propertyIds)) {
      return NextResponse.json(
        { error: "İlan listesi gerekli." },
        { status: 400 }
      );
    }

    if (propertyIds.length > 6) {
      return NextResponse.json(
        { error: "En fazla 6 ilan seçilebilir." },
        { status: 400 }
      );
    }

    if (
      propertyIds.some(
        (id: unknown) =>
          typeof id !== "number" ||
          !Number.isSafeInteger(id) ||
          id <= 0
      )
    ) {
      return NextResponse.json(
        { error: "Geçersiz ilan ID." },
        { status: 400 }
      );
    }

    if (new Set(propertyIds).size !== propertyIds.length) {
      return NextResponse.json(
        { error: "Aynı ilan birden fazla seçilemez." },
        { status: 400 }
      );
    }

    const { data, error } = await service.rpc(
      "velora_save_homepage_showcase",
      {
        p_property_ids: propertyIds,
      }
    );

    if (error) {
      console.error("Homepage showcase save:", error);

      return NextResponse.json(
        {
          error:
            error.code === "P0001"
              ? error.message
              : "Vitrin kaydedilemedi.",
        },
        {
          status: error.code === "P0001" ? 400 : 500,
        }
      );
    }
revalidatePath("/");
revalidatePath("/tr");
revalidatePath("/en");
revalidatePath("/de");
revalidatePath("/ru");
revalidatePath("/ar");
    return NextResponse.json({
      success: true,
      result: data,
    });
  } catch (error) {
    console.error("Homepage showcase POST:", error);

    return NextResponse.json(
      { error: "Sunucu hatası." },
      { status: 500 }
    );
  }
}
