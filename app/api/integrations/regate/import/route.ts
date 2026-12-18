import { NextRequest, NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function isValidApiKey(received: string, expected: string) {
  const a = createHash("sha256").update(received).digest();
  const b = createHash("sha256").update(expected).digest();

  return timingSafeEqual(a, b);
}

export async function GET() {
  return NextResponse.json(
    {
      service: "Velora Prime Elite",
      integration: "Regate Global",
      endpoint: "Property Import API",
      version: "1.0",
      status: "online",
      authentication: "Bearer API Key",
      import_enabled: false,
      message: "Import configuration is in progress.",
    },
    { status: 200 }
  );
}

export async function POST(request: NextRequest) {
  const expectedKey = process.env.REGATE_API_KEY;

  if (!expectedKey) {
    return NextResponse.json(
      {
        success: false,
        code: "SERVICE_UNAVAILABLE",
        message: "Integration is not configured.",
      },
      { status: 503 }
    );
  }

  const authorization =
    request.headers.get("authorization") || "";

  const match = authorization.match(/^Bearer\s+(\S+)$/i);

  if (!match || !isValidApiKey(match[1], expectedKey)) {
    return NextResponse.json(
      {
        success: false,
        code: "UNAUTHORIZED",
        message: "Invalid or missing API key.",
      },
      { status: 401 }
    );
  }

  return NextResponse.json(
    {
      success: false,
      authenticated: true,
      code: "IMPORT_NOT_ENABLED",
      message: "Authentication successful. Import is not enabled yet.",
    },
    { status: 503 }
  );
}
