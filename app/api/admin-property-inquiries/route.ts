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

const INQUIRY_FIELDS = [
  "id",
  "created_at",
  "updated_at",
  "property_id",
  "property_title",
  "property_price",
  "property_currency",
  "partner_id",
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

function respond(
  body: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
    },
  });
}

async function authorizeAdmin(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    return {
      ok: false as const,
      status: 503,
      error: "SERVER_CONFIGURATION_ERROR",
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
      status: 401,
      error: "UNAUTHORIZED",
    };
  }

  const token = match[1];

  const supabase = createClient(url, key, {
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
  });

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser(token);

  if (userError || !user) {
    return {
      ok: false as const,
      status: 401,
      error: "UNAUTHORIZED",
    };
  }

  const { data: admin, error: adminError } =
    await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

  if (adminError) {
    return {
      ok: false as const,
      status: 503,
      error: "ADMIN_CHECK_FAILED",
    };
  }

  if (!admin) {
    return {
      ok: false as const,
      status: 403,
      error: "FORBIDDEN",
    };
  }

  return {
    ok: true as const,
    supabase,
    userId: user.id,
  };
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export async function GET(request: NextRequest) {
  try {
    const auth = await authorizeAdmin(request);

    if (!auth.ok) {
      return respond(
        { error: auth.error },
        auth.status
      );
    }

    const params = request.nextUrl.searchParams;

    const page = Number(params.get("page") ?? "1");

    const limit = Number(
      params.get("limit") ?? "50"
    );

    const status = params.get("status") || "all";

    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      page > 10000 ||
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      return respond(
        { error: "INVALID_PAGINATION" },
        400
      );
    }

    if (
      status !== "all" &&
      !STATUSES.some((item) => item === status)
    ) {
      return respond(
        { error: "INVALID_STATUS" },
        400
      );
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = auth.supabase
      .from("property_inquiries")
      .select(INQUIRY_FIELDS, {
        count: "exact",
      });

    if (status !== "all") {
      query = query.eq("status", status);
    }

    const { data, error, count } = await query
      .order("created_at", {
        ascending: false,
      })
      .order("id", {
        ascending: false,
      })
      .range(from, to);

    if (error) {
      return respond(
        { error: "INQUIRIES_LOAD_FAILED" },
        500
      );
    }

    const statistics = await Promise.all(
      STATUSES.map(async (item) => {
        const { count, error } =
          await auth.supabase
            .from("property_inquiries")
            .select("id", {
              count: "exact",
              head: true,
            })
            .eq("status", item);

        if (error) {
          throw new Error(
            "STATISTICS_LOAD_FAILED"
          );
        }

        return [item, count ?? 0] as const;
      })
    );

    const stats = Object.fromEntries(statistics);

    const total = Object.values(stats).reduce(
      (sum, value) => sum + value,
      0
    );

    return respond({
      success: true,
      inquiries: data ?? [],
      statistics: {
        ...stats,
        total,
      },
      pagination: {
        page,
        limit,
        total: count ?? 0,
        total_pages: Math.ceil(
          (count ?? 0) / limit
        ),
      },
    });
  } catch {
    return respond(
      { error: "INTERNAL_SERVER_ERROR" },
      500
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await authorizeAdmin(request);

    if (!auth.ok) {
      return respond(
        { error: auth.error },
        auth.status
      );
    }

    const contentType =
      request.headers.get("content-type") || "";

    if (
      contentType.split(";")[0].trim().toLowerCase()
      !== "application/json"
    ) {
      return respond(
        { error: "INVALID_CONTENT_TYPE" },
        415
      );
    }

    let body: unknown;

    try {
      const raw = await request.text();

      if (
        new TextEncoder().encode(raw).length > 4096
      ) {
        return respond(
          { error: "REQUEST_TOO_LARGE" },
          413
        );
      }

      body = JSON.parse(raw);
    } catch {
      return respond(
        { error: "INVALID_JSON" },
        400
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return respond(
        { error: "INVALID_REQUEST" },
        400
      );
    }

    const payload =
      body as Record<string, unknown>;

    const allowedFields = [
      "id",
      "status",
      "follow_up_date",
    ];

    if (
      Object.keys(payload).some(
        (key) => !allowedFields.includes(key)
      )
    ) {
      return respond(
        { error: "INVALID_FIELDS" },
        400
      );
    }

    const rawId = payload.id;

    const id =
      typeof rawId === "number" &&
      Number.isSafeInteger(rawId)
        ? String(rawId)
        : typeof rawId === "string"
          ? rawId
          : "";

    if (
      !/^[1-9]\d{0,18}$/.test(id) ||
      (
        id.length === 19 &&
        id > "9223372036854775807"
      )
    ) {
      return respond(
        { error: "INVALID_INQUIRY_ID" },
        400
      );
    }

    const updates: {
      status?: string;
      follow_up_date?: string | null;
      updated_at?: string;
    } = {};

    if (
      Object.prototype.hasOwnProperty.call(
        payload,
        "status"
      )
    ) {
      if (
        typeof payload.status !== "string" ||
        !STATUSES.some(
          (item) => item === payload.status
        )
      ) {
        return respond(
          { error: "INVALID_STATUS" },
          400
        );
      }

      updates.status = payload.status;
    }

    if (
      Object.prototype.hasOwnProperty.call(
        payload,
        "follow_up_date"
      )
    ) {
      const date = payload.follow_up_date;

      if (date === null) {
        updates.follow_up_date = null;
      } else if (
        typeof date === "string" &&
        validDate(date)
      ) {
        updates.follow_up_date = date;
      } else {
        return respond(
          { error: "INVALID_FOLLOW_UP_DATE" },
          400
        );
      }
    }

    if (Object.keys(updates).length === 0) {
      return respond(
        { error: "NO_CHANGES" },
        400
      );
    }

    updates.updated_at =
      new Date().toISOString();

    const { data, error } =
      await auth.supabase
        .from("property_inquiries")
        .update(updates)
        .eq("id", id)
        .select(INQUIRY_FIELDS)
        .maybeSingle();

    if (error) {
      return respond(
        { error: "INQUIRY_UPDATE_FAILED" },
        500
      );
    }

    if (!data) {
      return respond(
        { error: "INQUIRY_NOT_FOUND" },
        404
      );
    }

    return respond({
      success: true,
      inquiry: data,
    });
  } catch {
    return respond(
      { error: "INTERNAL_SERVER_ERROR" },
      500
    );
  }
}
