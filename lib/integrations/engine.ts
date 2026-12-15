import { createHash } from "node:crypto";

export type ExternalProperty = {
  external_id: string;
  external_url?: string | null;
  external_updated_at?: string | null;
  title: string;
  description?: string | null;
  property_type?: string | null;
  country?: string | null;
  city?: string | null;
  street_address?: string | null;
  price?: number | null;
  currency?: string | null;
  area_sqm?: number | null;
  beds?: number | null;
  images?: string[];
  source_status?: string | null;
};

export type NormalizedProperty = {
  external_id: string;
  external_url: string | null;
  external_updated_at: string | null;
  title: string;
  description: string | null;
  property_type: string | null;
  country: string | null;
  city: string | null;
  street_address: string | null;
  price: number | null;
  currency: string | null;
  area_sqm: number | null;
  beds: number | null;
  images: string[];
  source_status: string | null;
};

function cleanText(
  value?: string | null
): string | null {
  if (typeof value !== "string") return null;

  const cleaned = value.trim();

  return cleaned || null;
}

function cleanNumber(
  value?: number | null
): number | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0
  ) {
    throw new Error("Geçersiz sayısal değer.");
  }

  return value;
}

function cleanCurrency(
  value?: string | null
): string | null {
  const currency = cleanText(value)?.toUpperCase();

  if (!currency) return null;

  if (!["EUR", "USD", "TRY"].includes(currency)) {
    throw new Error(
      "Desteklenmeyen para birimi."
    );
  }

  return currency;
}

function cleanUrl(
  value?: string | null
): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" &&
      url.protocol !== "http:"
    ) {
      return null;
    }

    if (url.username || url.password) {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

function cleanDate(
  value?: string | null
): string | null {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString();
}

export function normalizeProperty(
  input: ExternalProperty
): NormalizedProperty {
  const externalId = cleanText(input.external_id);
  const title = cleanText(input.title);

  if (!externalId) {
    throw new Error(
      "Harici ilan numarası zorunludur."
    );
  }

  if (!title) {
    throw new Error(
      "İlan başlığı zorunludur."
    );
  }

  const beds = cleanNumber(input.beds);

  if (beds !== null && !Number.isInteger(beds)) {
    throw new Error(
      "Yatak odası sayısı tam sayı olmalıdır."
    );
  }

  const images = Array.from(
    new Set(
      (input.images ?? [])
        .map((image) => cleanUrl(image))
        .filter(
          (image): image is string =>
            image !== null
        )
    )
  );

  return {
    external_id: externalId,
    external_url: cleanUrl(input.external_url),
    external_updated_at: cleanDate(
      input.external_updated_at
    ),
    title,
    description: cleanText(input.description),
    property_type: cleanText(input.property_type),
    country: cleanText(input.country),
    city: cleanText(input.city),
    street_address: cleanText(
      input.street_address
    ),
    price: cleanNumber(input.price),
    currency: cleanCurrency(input.currency),
    area_sqm: cleanNumber(input.area_sqm),
    beds,
    images,
    source_status: cleanText(
      input.source_status
    ),
  };
}

export function createPropertyHash(
  property: NormalizedProperty
): string {
  const {
    external_updated_at,
    ...content
  } = property;

  return createHash("sha256")
    .update(JSON.stringify(content))
    .digest("hex");
}

export function prepareImport(
  properties: ExternalProperty[]
) {
  const valid: {
    property: NormalizedProperty;
    content_hash: string;
  }[] = [];

  const errors: {
    external_id: string;
    error: string;
  }[] = [];

  const seen = new Set<string>();

  for (const input of properties) {
    try {
      const property = normalizeProperty(input);

      if (seen.has(property.external_id)) {
        throw new Error(
          "Tekrarlanan harici ilan numarası."
        );
      }

      seen.add(property.external_id);

      valid.push({
        property,
        content_hash:
          createPropertyHash(property),
      });
    } catch (error) {
      errors.push({
        external_id:
          input?.external_id || "unknown",
        error:
          error instanceof Error
            ? error.message
            : "Bilinmeyen ilan hatası.",
      });
    }
  }

  return {
    total_received: properties.length,
    total_valid: valid.length,
    total_failed: errors.length,
    valid,
    errors,
  };
}
