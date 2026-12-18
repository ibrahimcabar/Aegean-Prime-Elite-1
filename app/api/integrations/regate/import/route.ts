import { NextRequest, NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

import {
  prepareRegateProperty,
  REGATE_MAX_BATCH_SIZE,
  REGATE_MAX_BODY_BYTES,
} from "../../../../../lib/integrations/regate";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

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
        await reader.cancel();
        throw new Error("PAYLOAD_TOO_LARGE");
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  return Buffer.concat(chunks).toString("utf8");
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
        version: "1.0",
        status: "online",
        authentication: "Bearer API Key",
        import_enabled: enabled,
        max_batch_size: REGATE_MAX_BATCH_SIZE,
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

    const payload = body as Record<string, unknown>;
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

    const prepared: ReturnType<
      typeof prepareRegateProperty
    >[] = [];

    const validIndexes: number[] = [];

    const validationErrors: {
      index: number;
      action: string;
      external_id: string | null;
      error: string;
    }[] = [];

    const seenIds = new Set<string>();

    for (let i = 0; i < properties.length; i++) {
      const item = properties[i];

      try {
        const normalized =
          prepareRegateProperty(item);

        const externalId =
          normalized.data.external_id;

        if (seenIds.has(externalId)) {
          throw new Error("DUPLICATE_EXTERNAL_ID");
        }

        seenIds.add(externalId);

        prepared.push(normalized);
        validIndexes.push(i);
      } catch (error) {
        validationErrors.push({
          index: i,
          action: "failed",
          external_id:
            item &&
            typeof item === "object" &&
            typeof item.external_id === "string"
              ? item.external_id.slice(0, 255)
              : null,
          error:
            error instanceof Error &&
            /^[A-Z_]{1,80}$/.test(error.message)
              ? error.message
              : "INVALID_PROPERTY",
        });
      }
    }

    if (prepared.length === 0) {
      return NextResponse.json(
        {
          success: false,
          status: "failed",
          received: properties.length,
          created: 0,
          updated: 0,
          unchanged: 0,
          skipped: 0,
          failed: validationErrors.length,
          results: validationErrors,
        },
        { status: 422 }
      );
    }

    const { data: result, error: importError } =
      await supabase.rpc("regate_import_batch", {
        p_items: prepared,
      });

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
        "Regate import RPC failed:",
        importError?.code || "UNKNOWN"
      );

      return jsonError(
        "IMPORT_FAILED",
        "The import could not be completed.",
        500
      );
    }

    if (!Array.isArray(result.results)) {
      return jsonError(
        "BATCH_IMPORT_FAILED",
        "The database import failed.",
        500
      );
    }

    const failed =
      Number(result.failed || 0) +
      validationErrors.length;

    const status =
      failed === 0
        ? "success"
        : failed === properties.length
          ? "failed"
          : "partial";

    const results = [
      ...result.results.map(
        (
          item: Record<string, unknown>,
          index: number
        ) => ({
          ...item,
          index: validIndexes[index],
        })
      ),
      ...validationErrors,
    ].sort(
      (a, b) => Number(a.index) - Number(b.index)
    );

    const { error: metadataError } =
      await supabase
        .from("integration_sources")
        .update({
          last_sync_at: new Date().toISOString(),
          last_sync_status: status,
          last_sync_error:
            failed > 0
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
        success: failed === 0,
        status,
        log_id: result.log_id,
        received: properties.length,
        created: Number(result.created || 0),
        updated: Number(result.updated || 0),
        unchanged: Number(result.unchanged || 0),
        skipped: Number(result.skipped || 0),
        failed,
        results,
      },
      {
        status: status === "failed" ? 422 : 200,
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
