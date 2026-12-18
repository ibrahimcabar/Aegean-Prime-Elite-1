import { NextRequest, NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

import {
  prepareRegateProperty,
  REGATE_MAX_BATCH_SIZE,
  REGATE_MAX_BODY_BYTES,
  REGATE_MAX_IMAGES,
} from "../../../../../lib/integrations/regate";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type PreparedProperty = ReturnType<
  typeof prepareRegateProperty
>;

type ImportItem =
  | ({
      kind: "property";
    } & PreparedProperty)
  | {
      kind: "validation_error";
      external_id: string | null;
      error: string;
    };

function isValidApiKey(
  received: string,
  expected: string
) {
  const a = createHash("sha256")
    .update(received)
    .digest();

  const b = createHash("sha256")
    .update(expected)
    .digest();

  return timingSafeEqual(a, b);
}

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("SERVICE_NOT_CONFIGURED");
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function jsonError(
  code: string,
  message: string,
  status: number
) {
  return NextResponse.json(
    {
      success: false,
      code,
      message,
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

async function readRequestBody(
  request: NextRequest
): Promise<string> {
  const reader = request.body?.getReader();

  if (!reader) {
    throw new Error("EMPTY_BODY");
  }

  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      total += value.byteLength;

      if (total > REGATE_MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {});
        throw new Error("PAYLOAD_TOO_LARGE");
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  return Buffer.concat(chunks).toString("utf8");
}

function getExternalId(
  item: unknown
): string | null {
  if (
    !item ||
    typeof item !== "object" ||
    Array.isArray(item)
  ) {
    return null;
  }

  const value = (
    item as Record<string, unknown>
  ).external_id;

  return typeof value === "string"
    ? value.trim().slice(0, 255) || null
    : null;
}

export async function GET() {
  try {
    const supabase = getSupabase();

    const { data, error } = await supabase
      .from("integration_sources")
      .select("is_active")
      .eq("id", 1)
      .eq("name", "Regate Global")
      .eq("integration_type", "api")
      .single();

    if (error || !data) {
      throw new Error("SOURCE_UNAVAILABLE");
    }

    const enabled =
      data.is_active === true &&
      Boolean(process.env.REGATE_API_KEY);

    return NextResponse.json(
      {
        service: "Velora Prime Elite",
        integration: "Regate Global",
        endpoint: "Property Import API",
        version: "2.0",
        status: "online",
        authentication: "Bearer API Key",
        import_enabled: enabled,
        max_batch_size: REGATE_MAX_BATCH_SIZE,
        max_body_bytes: REGATE_MAX_BODY_BYTES,
        max_images_per_property: REGATE_MAX_IMAGES,
        image_format: "HTTPS URLs",
        message: enabled
          ? "Import is enabled."
          : "Import is currently disabled.",
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch {
    return jsonError(
      "SERVICE_UNAVAILABLE",
      "Integration status is unavailable.",
      503
    );
  }
}

export async function POST(request: NextRequest) {
  const expectedKey = process.env.REGATE_API_KEY;

  if (!expectedKey) {
    return jsonError(
      "SERVICE_UNAVAILABLE",
      "Integration is not configured.",
      503
    );
  }

  const authorization =
    request.headers.get("authorization") || "";

  const match =
    authorization.match(/^Bearer\s+(\S+)$/i);

  if (
    !match ||
    !isValidApiKey(match[1], expectedKey)
  ) {
    return jsonError(
      "UNAUTHORIZED",
      "Invalid or missing API key.",
      401
    );
  }

  try {
    const supabase = getSupabase();

    const { data: source, error: sourceError } =
      await supabase
        .from("integration_sources")
        .select("id, is_active")
        .eq("id", 1)
        .eq("name", "Regate Global")
        .eq("integration_type", "api")
        .single();

    if (sourceError || !source) {
      return jsonError(
        "SERVICE_UNAVAILABLE",
        "Integration source is unavailable.",
        503
      );
    }

    if (!source.is_active) {
      return jsonError(
        "IMPORT_NOT_ENABLED",
        "Import is currently disabled.",
        503
      );
    }

    const contentType =
      request.headers.get("content-type") || "";

    if (
      contentType.split(";")[0]
        .trim()
        .toLowerCase() !== "application/json"
    ) {
      return jsonError(
        "UNSUPPORTED_MEDIA_TYPE",
        "Content-Type must be application/json.",
        415
      );
    }

    const contentLength = Number(
      request.headers.get("content-length") || 0
    );

    if (contentLength > REGATE_MAX_BODY_BYTES) {
      return jsonError(
        "PAYLOAD_TOO_LARGE",
        "Maximum request size is 2 MB.",
        413
      );
    }

    let body: unknown;

    try {
      const raw = await readRequestBody(request);
      body = JSON.parse(raw);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "PAYLOAD_TOO_LARGE"
      ) {
        return jsonError(
          "PAYLOAD_TOO_LARGE",
          "Maximum request size is 2 MB.",
          413
        );
      }

      return jsonError(
        "INVALID_JSON",
        "Request body must contain valid JSON.",
        400
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return jsonError(
        "INVALID_BODY",
        "A properties array is required.",
        400
      );
    }

    const payload =
      body as Record<string, unknown>;

    const properties = payload.properties;

    if (
      !Array.isArray(properties) ||
      properties.length < 1 ||
      properties.length > REGATE_MAX_BATCH_SIZE
    ) {
      return jsonError(
        "INVALID_BATCH_SIZE",
        "Send between 1 and 100 properties.",
        400
      );
    }

    const items: ImportItem[] = [];
    const seenIds = new Set<string>();

    for (const item of properties) {
      try {
        const normalized =
          prepareRegateProperty(item);

        const externalId =
          normalized.data.external_id;

        if (seenIds.has(externalId)) {
          throw new Error(
            "DUPLICATE_EXTERNAL_ID"
          );
        }

        seenIds.add(externalId);

        items.push({
          kind: "property",
          ...normalized,
        });
      } catch (error) {
        items.push({
          kind: "validation_error",
          external_id: getExternalId(item),
          error:
            error instanceof Error &&
            /^[A-Z_]{1,80}$/.test(error.message)
              ? error.message
              : "INVALID_PROPERTY",
        });
      }
    }

    const { data: result, error: importError } =
      await supabase.rpc(
        "regate_import_batch_v2",
        {
          p_items: items,
        }
      );

    if (importError || !result) {
      if (
        importError?.message ===
        "REGATE_IMPORT_DISABLED"
      ) {
        return jsonError(
          "IMPORT_NOT_ENABLED",
          "Import is currently disabled.",
          503
        );
      }

      console.error(
        "Regate V2 import RPC failed:",
        importError?.code || "UNKNOWN"
      );

      return jsonError(
        "IMPORT_FAILED",
        "The import could not be completed.",
        500
      );
    }

    const received = Number(result.received);
    const created = Number(result.created);
    const updated = Number(result.updated);
    const unchanged = Number(result.unchanged);
    const skipped = Number(result.skipped);
    const failed = Number(result.failed);

    const counters = [
      received,
      created,
      updated,
      unchanged,
      skipped,
      failed,
    ];

    if (
      !counters.every(
        (value) =>
          Number.isSafeInteger(value) &&
          value >= 0
      ) ||
      received !== properties.length ||
      created +
        updated +
        unchanged +
        skipped +
        failed !== received
    ) {
      return jsonError(
        "INVALID_IMPORT_RESULT",
        "The database returned an invalid import result.",
        500
      );
    }

    const status =
      failed === 0
        ? "success"
        : failed === received
          ? "failed"
          : "partial";

    const batchFailed =
      result.error === "BATCH_IMPORT_FAILED";

    if (
      !batchFailed &&
      (
        !Array.isArray(result.results) ||
        result.results.length !== received
      )
    ) {
      return jsonError(
        "INVALID_IMPORT_RESULT",
        "The database returned incomplete import results.",
        500
      );
    }

    const { error: metadataError } =
      await supabase
        .from("integration_sources")
        .update({
          last_sync_at: new Date().toISOString(),
          last_sync_status: status,
          last_sync_error:
            batchFailed
              ? "BATCH_IMPORT_FAILED"
              : failed > 0
                ? `${failed} properties failed`
                : null,
        })
        .eq("id", 1);

    if (metadataError) {
      console.error(
        "Regate metadata update failed:",
        metadataError.code
      );
    }

    return NextResponse.json(
      {
        success: failed === 0 && !batchFailed,
        status,
        log_id: result.log_id,
        received,
        created,
        updated,
        unchanged,
        skipped,
        failed,
        results: Array.isArray(result.results)
          ? result.results
          : [],
        ...(batchFailed
          ? {
              code: "BATCH_IMPORT_FAILED",
              message:
                "The database import failed.",
            }
          : {}),
      },
      {
        status: batchFailed
          ? 500
          : status === "failed"
            ? 422
            : 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch {
    return jsonError(
      "INTERNAL_SERVER_ERROR",
      "An unexpected integration error occurred.",
      500
    );
  }
}
