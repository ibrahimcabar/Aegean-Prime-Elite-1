import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(
    {
      service: "Velora Prime Elite",
      integration: "Regate Global",
      endpoint: "Property Import API",
      version: "1.0",
      status: "online",
      import_enabled: false,
      message: "Endpoint is online. Awaiting integration configuration.",
    },
    { status: 200 }
  );
}

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      code: "IMPORT_NOT_ENABLED",
      message: "Import is awaiting integration configuration.",
    },
    { status: 503 }
  );
}
