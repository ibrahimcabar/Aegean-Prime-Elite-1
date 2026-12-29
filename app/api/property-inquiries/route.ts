import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";

export const runtime = "nodejs";

const languages = ["tr", "en", "de", "ru", "ar"];

const inquiryTypes = [
  "information",
  "viewing",
  "purchase",
];

function errorResponse(
  error: string,
  status: number,
  retryAfter?: number
) {
  return NextResponse.json(
    { success: false, error },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        ...(retryAfter
          ? { "Retry-After": String(retryAfter) }
          : {}),
      },
    }
  );
}

function cleanText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function getTrustedClientIp(
  request: NextRequest
): string | null {
  if (process.env.VERCEL !== "1") {
    return null;
  }

  const rawIp = request.headers
    .get("x-vercel-forwarded-for")
    ?.trim();

  if (!rawIp || rawIp.includes(",") || rawIp.includes("%")) {
    return null;
  }

  const version = isIP(rawIp);

  if (version === 4) {
    return rawIp;
  }

  if (version === 6) {
    try {
      const normalized = new URL(
        `http://[${rawIp}]/`
      ).hostname.slice(1, -1).toLowerCase();

      const mapped = normalized.match(
        /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/
      );

      if (mapped) {
        const high = parseInt(mapped[1], 16);
        const low = parseInt(mapped[2], 16);

        return [
          high >> 8,
          high & 255,
          low >> 8,
          low & 255,
        ].join(".");
      }

      return normalized;
    } catch {
      return null;
    }
  }

  return null;
}

export async function POST(request: NextRequest) {
  try {
    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL;

    const serviceRoleKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    const ipHashSecret =
      process.env.INQUIRY_IP_HASH_SECRET;

    if (
      !supabaseUrl ||
      !serviceRoleKey ||
      !ipHashSecret ||
      ipHashSecret.trim().length < 32
    ) {
      return errorResponse(
        "SERVER_CONFIGURATION_ERROR",
        500
      );
    }

    const clientIp = getTrustedClientIp(request);

    if (!clientIp) {
      return errorResponse(
        "CLIENT_IP_UNAVAILABLE",
        503
      );
    }

    const ipHash = createHmac(
      "sha256",
      ipHashSecret
    )
      .update(clientIp)
      .digest("hex");

    const supabase = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    // IP-based rate limit before reading request body
    const {
      data: ipAllowed,
      error: ipLimitError,
    } = await supabase.rpc(
      "check_property_inquiry_ip_limit",
      {
        p_ip_hash: ipHash,
      }
    );

    if (
      ipLimitError ||
      typeof ipAllowed !== "boolean"
    ) {
      console.error(
        "Property inquiry IP limit check failed:",
        ipLimitError?.code || "INVALID_RESULT"
      );

      return errorResponse(
        "RATE_LIMIT_CHECK_FAILED",
        503
      );
    }

    if (!ipAllowed) {
      return errorResponse(
        "INQUIRY_IP_RATE_LIMIT",
        429,
        3600
      );
    }

    const contentType =
      request.headers.get("content-type") || "";

    if (!contentType.includes("application/json")) {
      return errorResponse(
        "INVALID_CONTENT_TYPE",
        415
      );
    }

    const reader = request.body?.getReader();

    if (!reader) {
      return errorResponse("INVALID_REQUEST", 400);
    }

    const decoder = new TextDecoder();
    let rawBody = "";
    let totalBytes = 0;

    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      totalBytes += value.byteLength;

      if (totalBytes > 16384) {
        await reader.cancel();

        return errorResponse(
          "REQUEST_TOO_LARGE",
          413
        );
      }

      rawBody += decoder.decode(value, {
        stream: true,
      });
    }

    rawBody += decoder.decode();

    let body;

    try {
      body = JSON.parse(rawBody);
    } catch {
      return errorResponse("INVALID_JSON", 400);
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return errorResponse("INVALID_REQUEST", 400);
    }

    if (
      typeof body.property_id === "number" &&
      !Number.isSafeInteger(body.property_id)
    ) {
      return errorResponse(
        "INVALID_PROPERTY_ID",
        400
      );
    }

    const propertyId = String(body.property_id ?? "");

    const fullName = cleanText(body.full_name);
    const email = cleanText(body.email).toLowerCase();
    const phone = cleanText(body.phone);
    const message = cleanText(body.message);
    const language = cleanText(body.language) || "en";

    const inquiryType =
      cleanText(body.inquiry_type) || "information";

    const privacyAcknowledged =
      body.privacy_acknowledged === true;

    // Honeypot: basic bot protection
    if (cleanText(body.website)) {
      return errorResponse("INVALID_REQUEST", 400);
    }

    if (
      !/^[1-9]\d{0,18}$/.test(propertyId) ||
      BigInt(propertyId) > BigInt("9223372036854775807")
    ) {
      return errorResponse(
        "INVALID_PROPERTY_ID",
        400
      );
    }

    if (fullName.length < 2 || fullName.length > 150) {
      return errorResponse("INVALID_FULL_NAME", 400);
    }

    if (!email && !phone) {
      return errorResponse("CONTACT_REQUIRED", 400);
    }

    if (
      email &&
      (
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      )
    ) {
      return errorResponse("INVALID_EMAIL", 400);
    }

    if (
      phone &&
      (
        phone.length > 50 ||
        !/^\+?[\d\s().-]+$/.test(phone) ||
        phone.replace(/\D/g, "").length < 7 ||
        phone.replace(/\D/g, "").length > 15
      )
    ) {
      return errorResponse("INVALID_PHONE", 400);
    }

    if (message.length < 1 || message.length > 3000) {
      return errorResponse("INVALID_MESSAGE", 400);
    }

    if (!languages.includes(language)) {
      return errorResponse("INVALID_LANGUAGE", 400);
    }

    if (!inquiryTypes.includes(inquiryType)) {
      return errorResponse(
        "INVALID_INQUIRY_TYPE",
        400
      );
    }

    if (!privacyAcknowledged) {
      return errorResponse(
        "PRIVACY_ACKNOWLEDGMENT_REQUIRED",
        400
      );
    }

    // Verify property information on the server
    const { data: property, error: propertyError } =
      await supabase
        .from("properties")
        .select("id, title, price, currency, owner_id")
        .eq("id", propertyId)
        .eq("status", "active")
        .maybeSingle();

    if (propertyError) {
      console.error(
        "Property inquiry lookup failed:",
        propertyError.code
      );

      return errorResponse(
        "PROPERTY_LOOKUP_FAILED",
        500
      );
    }

    if (!property) {
      return errorResponse(
        "PROPERTY_NOT_AVAILABLE",
        404
      );
    }

    // Save inquiry using verified property data.
    // Database trigger handles duplicate and rate limits.
    const { error: insertError } = await supabase
      .from("property_inquiries")
      .insert({
        property_id: propertyId,
        property_title:
          property.title || `Property #${propertyId}`,
        property_price: property.price,
        property_currency: property.currency,
        partner_id: property.owner_id,

        full_name: fullName,
        email: email || null,
        phone: phone || null,
        message,
        language,
        inquiry_type: inquiryType,
        privacy_acknowledged: true,
        status: "new",
      });

    if (insertError) {
      // Duplicate inquiry protection
      if (
        insertError.code === "P0001" &&
        insertError.message === "DUPLICATE_INQUIRY"
      ) {
        return errorResponse(
          "DUPLICATE_INQUIRY",
          409
        );
      }

      // Hourly inquiry rate limit
      if (
        insertError.code === "P0001" &&
        insertError.message === "INQUIRY_RATE_LIMIT"
      ) {
        return errorResponse(
          "INQUIRY_RATE_LIMIT",
          429,
          3600
        );
      }

      console.error(
        "Property inquiry insert failed:",
        insertError.code
      );

      return errorResponse(
        "INQUIRY_SAVE_FAILED",
        500
      );
    }

    return NextResponse.json(
      { success: true },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

  } catch {
    console.error("Property inquiry unexpected error");

    return errorResponse(
      "INTERNAL_SERVER_ERROR",
      500
    );
  }
}
