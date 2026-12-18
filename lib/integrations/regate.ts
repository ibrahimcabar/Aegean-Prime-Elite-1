import "server-only";
import { createHash } from "node:crypto";

const ALLOWED_STATUSES = [
  "active",
  "sold",
  "removed",
  "inactive",
];

const ALLOWED_CURRENCIES = ["EUR", "USD", "TRY"];

export const REGATE_MAX_BATCH_SIZE = 100;
export const REGATE_MAX_IMAGES = 50;
export const REGATE_MAX_BODY_BYTES = 2 * 1024 * 1024;

function requiredText(
  value: unknown,
  field: string,
  maxLength: number
): string {
  if (
    typeof value !== "string" ||
    !value.trim() ||
    value.trim().length > maxLength
  ) {
    throw new Error(`INVALID_${field.toUpperCase()}`);
  }

  return value.trim();
}

function optionalText(
  value: unknown,
  field: string,
  maxLength = 500
): string | null {
  if (value === undefined || value === null) {
    return null;
  }

  if (
    typeof value !== "string" ||
    value.trim().length > maxLength
  ) {
    throw new Error(`INVALID_${field.toUpperCase()}`);
  }

  return value.trim() || null;
}

function optionalNumber(
  value: unknown,
  field: string,
  integer = false
): number | null {
  if (value === undefined || value === null) {
    return null;
  }

  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    (integer &&
      (!Number.isInteger(value) ||
        value > 2147483647))
  ) {
    throw new Error(`INVALID_${field.toUpperCase()}`);
  }

  return value;
}


function validateUrl(
  value: unknown,
  field: string
): string {
  const text = requiredText(value, field, 4096);

  try {
    if (
      /[\s\u0000-\u001F\u007F"<>\\]/u.test(text) ||
      /%22/i.test(text) ||
      !/^https:\/\//i.test(text)
    ) {
      throw new Error();
    }

    const url = new URL(text);

    if (
      url.protocol !== "https:" ||
      !url.hostname ||
      url.username ||
      url.password
    ) {
      throw new Error();
    }

    return url.toString();
  } catch {
    throw new Error(`INVALID_${field.toUpperCase()}`);
  }
}


function validateDate(value: unknown): string {
  const text = requiredText(
    value,
    "external_updated_at",
    64
  );

  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(text)
  ) {
    throw new Error("INVALID_EXTERNAL_UPDATED_AT");
  }

  const date = new Date(text);

  if (!Number.isFinite(date.getTime())) {
    throw new Error("INVALID_EXTERNAL_UPDATED_AT");
  }

  return date.toISOString();
}

export function prepareRegateProperty(input: unknown) {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input)
  ) {
    throw new Error("INVALID_PROPERTY");
  }

  const item = input as Record<string, unknown>;

  const externalId = requiredText(
    item.external_id,
    "external_id",
    255
  );

  const title = requiredText(
    item.title,
    "title",
    500
  );

  const sourceStatus = requiredText(
    item.source_status,
    "source_status",
    30
  ).toLowerCase();

  if (!ALLOWED_STATUSES.includes(sourceStatus)) {
    throw new Error("INVALID_SOURCE_STATUS");
  }

  const currency = optionalText(
    item.currency,
    "currency",
    3
  )?.toUpperCase() ?? null;

  if (
    currency &&
    !ALLOWED_CURRENCIES.includes(currency)
  ) {
    throw new Error("INVALID_CURRENCY");
  }

  const price = optionalNumber(
    item.price,
    "price"
  );

  if (price !== null && !currency) {
    throw new Error("CURRENCY_REQUIRED");
  }

  if (
    !Array.isArray(item.images) ||
    item.images.length > REGATE_MAX_IMAGES
  ) {
    throw new Error("INVALID_IMAGES");
  }

  const images = Array.from(
    new Set(
      item.images.map((image) =>
        validateUrl(image, "image_url")
      )
    )
  );

  const countryCode = optionalText(
    item.country_code,
    "country_code",
    2
  )?.toUpperCase() ?? null;

  if (
    countryCode &&
    !/^[A-Z]{2}$/.test(countryCode)
  ) {
    throw new Error("INVALID_COUNTRY_CODE");
  }

  const data = {
    external_id: externalId,

    external_url:
      item.external_url === undefined ||
      item.external_url === null
        ? null
        : validateUrl(
            item.external_url,
            "external_url"
          ),

    external_updated_at: validateDate(
      item.external_updated_at
    ),

    title,

    description: optionalText(
      item.description,
      "description",
      50000
    ),

    property_type: optionalText(
      item.property_type,
      "property_type"
    ),

    country: optionalText(
      item.country,
      "country"
    ),

    country_code: countryCode,

    state_code: optionalText(
      item.state_code,
      "state_code"
    ),

    state_name: optionalText(
      item.state_name,
      "state_name"
    ),

    city: optionalText(
      item.city,
      "city"
    ),

    city_code: optionalText(
      item.city_code,
      "city_code"
    ),

    district: optionalText(
      item.district,
      "district"
    ),

    street_address: optionalText(
      item.street_address,
      "street_address"
    ),

    price,
    currency,

    area_sqm: optionalNumber(
      item.area_sqm,
      "area_sqm"
    ),

    beds: optionalNumber(
      item.beds,
      "beds",
      true
    ),

    source_status: sourceStatus,
    images,
  };

  const {
    external_updated_at,
    ...hashData
  } = data;

  const contentHash = createHash("sha256")
    .update(JSON.stringify(hashData))
    .digest("hex");

  return {
    data,
    content_hash: contentHash,
  };
}
