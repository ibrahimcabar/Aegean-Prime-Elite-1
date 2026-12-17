import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { GET as getExchangeRates } from "../../exchange-rates/route";

export const dynamic = "force-dynamic";

const ALLOWED_CURRENCIES = [
  "EUR", "USD", "TRY", "BTC", "ETH", "USDT",
];

const ALLOWED_SORTS = [
  "newest",
  "price_asc",
  "price_desc",
  "area_asc",
  "area_desc",
];

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;

    const search = (params.get("search") || "").trim();
    const type = (params.get("type") || "").trim();

    const countryCode = (
      params.get("countryCode") || ""
    ).trim().toUpperCase();

    const stateCode = (
      params.get("stateCode") || ""
    ).trim().toUpperCase();

    const city = (
      params.get("city") || ""
    ).trim();

    const district = (
      params.get("district") || ""
    ).trim();

    const currency = (
      params.get("currency") || "EUR"
    ).toUpperCase();

    const sort = params.get("sort") || "newest";

    if (
      search.length > 150 ||
      type.length > 80 ||
      city.length > 150 ||
      district.length > 150 ||
      (
        countryCode !== "" &&
        !/^[A-Z]{2}$/.test(countryCode)
      ) ||
      (
        stateCode !== "" &&
        !/^[A-Z0-9-]{1,20}$/.test(stateCode)
      ) ||
      (stateCode !== "" && countryCode === "") ||
      !ALLOWED_CURRENCIES.includes(currency) ||
      !ALLOWED_SORTS.includes(sort)
    ) {
      return NextResponse.json(
        { error: "Invalid search parameters" },
        { status: 400 }
      );
    }

    function readNumber(name: string): number | null {
      const raw = params.get(name);

      if (raw === null || raw.trim() === "") {
        return null;
      }

      const value = Number(raw);

      if (
        !Number.isFinite(value) ||
        value < 0 ||
        value > 1e15
      ) {
        throw new Error(`INVALID_PARAMETER:${name}`);
      }

      return value;
    }

    const page = readNumber("page") ?? 1;
    const minBeds = readNumber("minBeds");
    const minArea = readNumber("minArea");
    const maxArea = readNumber("maxArea");
    const minPrice = readNumber("minPrice");
    const maxPrice = readNumber("maxPrice");

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      page > 100000 ||
      (
        minBeds !== null &&
        (!Number.isInteger(minBeds) || minBeds > 1000)
      ) ||
      (
        minArea !== null &&
        maxArea !== null &&
        minArea > maxArea
      ) ||
      (
        minPrice !== null &&
        maxPrice !== null &&
        minPrice > maxPrice
      )
    ) {
      return NextResponse.json(
        { error: "Invalid filter range" },
        { status: 400 }
      );
    }

    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL;

    const supabaseKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Supabase configuration missing");
    }

    const supabase = createClient(
      supabaseUrl,
      supabaseKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const ratesResponse = await getExchangeRates();

    if (!ratesResponse.ok) {
      return NextResponse.json(
        { error: "Exchange rates unavailable" },
        { status: 503 }
      );
    }

    const exchangeData = await ratesResponse.json();

    const rates: Record<string, number> = {};

    for (const symbol of ALLOWED_CURRENCIES) {
      const value = exchangeData.rates?.[symbol];

      if (
        typeof value === "number" &&
        Number.isFinite(value) &&
        value > 0
      ) {
        rates[symbol] = value;
      }
    }

    if (
      rates.EUR !== 1 ||
      !rates.USD ||
      !rates.TRY ||
      !rates[currency]
    ) {
      return NextResponse.json(
        { error: "Selected currency unavailable" },
        { status: 503 }
      );
    }

    const selectedRate = rates[currency];

    const minPriceEur =
      minPrice === null
        ? null
        : minPrice / selectedRate;

    const maxPriceEur =
      maxPrice === null
        ? null
        : maxPrice / selectedRate;

    if (
      (
        minPriceEur !== null &&
        !Number.isFinite(minPriceEur)
      ) ||
      (
        maxPriceEur !== null &&
        !Number.isFinite(maxPriceEur)
      )
    ) {
      return NextResponse.json(
        { error: "Invalid converted price" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase.rpc(
      "velora_search_properties_v2",
      {
        p_search: search || null,
        p_type: type || null,
        p_min_beds: minBeds,
        p_min_area: minArea,
        p_max_area: maxArea,
        p_min_price_eur: minPriceEur,
        p_max_price_eur: maxPriceEur,
        p_sort: sort,
        p_page: page,
        p_rates: rates,

        p_country_code: countryCode || null,
        p_state_code: stateCode || null,
        p_city: city || null,
        p_district: district || null,
      }
    );

    if (error) {
      console.error("Velora search RPC v2:", error);
      throw new Error("Property search failed");
    }

    const properties = Array.isArray(data?.properties)
      ? data.properties
      : [];

    const propertyIds = properties.map(
      (property: { id: number }) => property.id
    );

    const imagesByProperty: Record<string, string[]> = {};

    if (propertyIds.length > 0) {
      const { data: images, error: imagesError } =
        await supabase
          .from("property_images")
          .select("property_id,image_url,sort_order,id")
          .in("property_id", propertyIds)
          .order("sort_order", { ascending: true })
          .order("id", { ascending: true });

      if (imagesError) {
        console.error(
          "Velora property images:",
          imagesError
        );

        throw new Error("Property images unavailable");
      }

      for (const image of images || []) {
        const key = String(image.property_id);

        if (!imagesByProperty[key]) {
          imagesByProperty[key] = [];
        }

        if (
          image.image_url &&
          !imagesByProperty[key].includes(image.image_url)
        ) {
          imagesByProperty[key].push(image.image_url);
        }
      }
    }

    const enrichedProperties = properties.map(
      (property: {
        id: number;
        image?: string | null;
        price_eur?: number | null;
      }) => {
        const images = [
          ...(property.image ? [property.image] : []),
          ...(imagesByProperty[String(property.id)] || []),
        ];

        return {
          ...property,

          images: [...new Set(images)],

          display_price:
            property.price_eur == null
              ? null
              : Number(
                  (
                    property.price_eur * selectedRate
                  ).toFixed(
                    currency === "BTC" ||
                    currency === "ETH"
                      ? 8
                      : 2
                  )
                ),

          display_currency: currency,
        };
      }
    );

    return NextResponse.json(
      {
        properties: enrichedProperties,

        total: Number(data?.total || 0),

        page: Number(data?.page || page),

        pageSize: 24,

        totalPages: Number(data?.totalPages || 0),

        currency,
        rates,

        locationFilters: {
          countryCode: countryCode || null,
          stateCode: stateCode || null,
          city: city || null,
          district: district || null,
        },

        ratesUpdatedAt:
          exchangeData.updatedAt || null,

        cryptoUpdatedAt:
          exchangeData.cryptoUpdatedAt || null,
      },
      {
        headers: {
          "Cache-Control": "no-store",
          "Content-Type": "application/json; charset=utf-8",
        },
      }
    );
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.startsWith("INVALID_PARAMETER:")
    ) {
      return NextResponse.json(
        {
          error: "Invalid numeric parameter",
          parameter: error.message.split(":")[1],
        },
        { status: 400 }
      );
    }

    console.error("Velora Search API:", error);

    return NextResponse.json(
      { error: "Property search unavailable" },
      { status: 500 }
    );
  }
}
