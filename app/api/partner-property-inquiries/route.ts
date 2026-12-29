import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUSES = [
  "new",
  "contacted",
  "viewing_scheduled",
  "negotiation",
  "completed",
  "closed",
] as const;

type InquiryStatus = (typeof STATUSES)[number];

const INQUIRY_FIELDS = [
  "id",
  "created_at",
  "updated_at",
  "property_id",
  "property_title",
  "property_price",
  "property_currency",
  "full_name",
  "email",
  "phone",
  "message",
  "language",
  "inquiry_type",
  "status",
  "privacy_acknowledged",
  "follow_up_date",
].join(",");

const MAX_BODY_BYTES = 4096;

function respond(
  body: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      Vary: "Authorization",
    },
  });
}

function fail(error: string, status: number) {
  return respond(
    {
      success: false,
      error,
    },
    status
  );
}

function isValidStatus(
  value: unknown
): value is InquiryStatus {
  return (
    typeof value === "string" &&
    STATUSES.includes(value as InquiryStatus)
  );
}

function parsePositiveInteger(
  value: string | null,
  fallback: number,
  max: number
) {
  if (value === null) return fallback;

  if (!/^[1-9]\d*$/.test(value)) return null;

  const parsed = Number(value);

  if (
    !Number.isSafeInteger(parsed) ||
    parsed < 1 ||
    parsed > max
  ) {
    return null;
  }

  return parsed;
}

function parseInquiryId(value: unknown) {
  let id: string;

  if (typeof value === "number") {
    if (
      !Number.isSafeInteger(value) ||
      value < 1
    ) {
      return null;
    }

    id = String(value);
  } else if (typeof value === "string") {
    id = value;
  } else {
    return null;
  }

  if (!/^[1-9]\d{0,18}$/.test(id)) {
    return null;
  }

  try {
    if (BigInt(id) > BigInt("9223372036854775807")) {
      return null;
    }
  } catch {
    return null;
  }

  return id;
}

function isValidDate(value: unknown) {
  if (value === null) return true;

  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith("0000-")
  ) {
    return false;
  }

  const date = new Date(
    `${value}T00:00:00.000Z`
  );

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

async function readJsonBody(request: NextRequest) {
  const contentType = request.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();

  if (contentType !== "application/json") {
    return {
      ok: false as const,
      response: fail("INVALID_CONTENT_TYPE", 415),
    };
  }

  const contentLength =
    request.headers.get("content-length");

  if (
    contentLength !== null &&
    Number(contentLength) > MAX_BODY_BYTES
  ) {
    return {
      ok: false as const,
      response: fail("REQUEST_TOO_LARGE", 413),
    };
  }

  if (!request.body) {
    return {
      ok: false as const,
      response: fail("INVALID_JSON", 400),
    };
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", {
    fatal: true,
  });

  let size = 0;
  let raw = "";

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      size += value.byteLength;

      if (size > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {});

        return {
          ok: false as const,
          response: fail("REQUEST_TOO_LARGE", 413),
        };
      }

      raw += decoder.decode(value, {
        stream: true,
      });
    }

    raw += decoder.decode();

    const body: unknown = JSON.parse(raw);

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return {
        ok: false as const,
        response: fail("INVALID_REQUEST", 400),
      };
    }

    return {
      ok: true as const,
      body: body as Record<string, unknown>,
    };
  } catch {
    await reader.cancel().catch(() => {});

    return {
      ok: false as const,
      response: fail("INVALID_JSON", 400),
    };
  } finally {
    reader.releaseLock();
  }
}

async function authorizePartner(
  request: NextRequest
) {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL;

  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return {
      ok: false as const,
      response: fail(
        "SERVER_CONFIGURATION_ERROR",
        503
      ),
    };
  }

  const authorization =
    request.headers.get("authorization") || "";

  const match = authorization.match(
    /^Bearer\s+(\S+)$/i
  );

  if (!match) {
    return {
      ok: false as const,
      response: fail("UNAUTHORIZED", 401),
    };
  }

  const token = match[1];

  const supabase = createClient(
    supabaseUrl,
    supabaseKey,
    {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }
  );

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser(token);

  if (userError || !user) {
    return {
      ok: false as const,
      response: fail("UNAUTHORIZED", 401),
    };
  }

  const {
    data: partner,
    error: partnerError,
  } = await supabase
    .from("partner_profiles")
    .select("user_id, status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (partnerError) {
    return {
      ok: false as const,
      response: fail(
        "PARTNER_CHECK_FAILED",
        503
      ),
    };
  }

  if (!partner || partner.status !== "active") {
    return {
      ok: false as const,
      response: fail("FORBIDDEN", 403),
    };
  }

  return {
    ok: true as const,
    supabase,
    userId: user.id,
  };
}

/* =========================================
   GET — Partner customer inquiries
   ========================================= */

export async function GET(
  request: NextRequest
) {
  try {
    const auth = await authorizePartner(request);

    if (!auth.ok) {
      return auth.response;
    }

    const { supabase, userId } = auth;

    const params = request.nextUrl.searchParams;

    const page = parsePositiveInteger(
      params.get("page"),
      1,
      10000
    );

    const limit = parsePositiveInteger(
      params.get("limit"),
      50,
      100
    );

    if (page === null || limit === null) {
      return fail("INVALID_PAGINATION", 400);
    }

    const status = params.get("status") || "all";

    if (
      status !== "all" &&
      !isValidStatus(status)
    ) {
      return fail("INVALID_STATUS", 400);
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from("property_inquiries")
      .select(INQUIRY_FIELDS, {
        count: "exact",
      })
      .eq("partner_id", userId);

    if (status !== "all") {
      query = query.eq("status", status);
    }

    const [inquiryResult, statusResults] =
      await Promise.all([
        query
          .order("created_at", {
            ascending: false,
          })
          .order("id", {
            ascending: false,
          })
          .range(from, to),

        Promise.all(
          STATUSES.map((item) =>
            supabase
              .from("property_inquiries")
              .select("id", {
                count: "exact",
                head: true,
              })
              .eq("partner_id", userId)
              .eq("status", item)
          )
        ),
      ]);

    if (
      inquiryResult.error ||
      statusResults.some(
        (result) => result.error
      )
    ) {
      return fail(
        "INQUIRIES_LOAD_FAILED",
        500
      );
    }

    const statistics: Record<
      InquiryStatus | "total",
      number
    > = {
      new: 0,
      contacted: 0,
      viewing_scheduled: 0,
      negotiation: 0,
      completed: 0,
      closed: 0,
      total: 0,
    };

    STATUSES.forEach((item, index) => {
      statistics[item] =
        statusResults[index].count ?? 0;

      statistics.total += statistics[item];
    });

    const total = inquiryResult.count ?? 0;

    return respond({
      success: true,
      inquiries: inquiryResult.data ?? [],
      statistics,
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    });
  } catch {
    return fail("INTERNAL_SERVER_ERROR", 500);
  }
}

/* =========================================
   PATCH — Update own customer inquiry
   ========================================= */

export async function PATCH(
  request: NextRequest
) {
  try {
    const auth = await authorizePartner(request);

    if (!auth.ok) {
      return auth.response;
    }

    const { supabase, userId } = auth;

    const parsed = await readJsonBody(request);

    if (!parsed.ok) {
      return parsed.response;
    }

    const body = parsed.body;

    const allowedFields = [
      "id",
      "status",
      "follow_up_date",
    ];

    if (
      Object.keys(body).some(
        (key) => !allowedFields.includes(key)
      )
    ) {
      return fail("INVALID_FIELDS", 400);
    }

    const id = parseInquiryId(body.id);

    if (!id) {
      return fail("INVALID_INQUIRY_ID", 400);
    }

    const updates: Record<string, unknown> = {};

    if (
      Object.prototype.hasOwnProperty.call(
        body,
        "status"
      )
    ) {
      if (!isValidStatus(body.status)) {
        return fail("INVALID_STATUS", 400);
      }

      updates.status = body.status;
    }

    if (
      Object.prototype.hasOwnProperty.call(
        body,
        "follow_up_date"
      )
    ) {
      if (!isValidDate(body.follow_up_date)) {
        return fail(
          "INVALID_FOLLOW_UP_DATE",
          400
        );
      }

      updates.follow_up_date =
        body.follow_up_date;
    }

    if (Object.keys(updates).length === 0) {
      return fail("NO_CHANGES", 400);
    }

    const { data, error } = await supabase
      .from("property_inquiries")
      .update(updates)
      .eq("id", id)
      .eq("partner_id", userId)
      .select(INQUIRY_FIELDS)
      .maybeSingle();

    if (error) {
      return fail(
        "INQUIRY_UPDATE_FAILED",
        500
      );
    }

    if (!data) {
      return fail(
        "INQUIRY_NOT_FOUND",
        404
      );
    }

    return respond({
      success: true,
      inquiry: data,
    });
  } catch {
    return fail("INTERNAL_SERVER_ERROR", 500);
  }
}
