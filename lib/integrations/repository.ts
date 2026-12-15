import "server-only";

import { createClient } from "@supabase/supabase-js";
import {
  prepareImport,
  type ExternalProperty,
} from "./engine";

function getIntegrationClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Entegrasyon veritabanı bağlantısı eksik."
    );
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function getIntegrationSource(
  sourceId: number
) {
  const supabase = getIntegrationClient();

  const { data, error } = await supabase
    .from("integration_sources")
    .select(
      "id, name, integration_type, owner_id, is_active, auto_sync"
    )
    .eq("id", sourceId)
    .single();

  if (error || !data) {
    throw new Error(
      "Entegrasyon kaynağı bulunamadı."
    );
  }

  return data;
}

export async function getExistingPropertyLinks(
  sourceId: number,
  externalIds: string[]
) {
  if (externalIds.length === 0) {
    return [];
  }

  const supabase = getIntegrationClient();

  const links: {
    id: number;
    property_id: number;
    external_id: string;
    content_hash: string | null;
  }[] = [];

  const batchSize = 100;

  for (
    let index = 0;
    index < externalIds.length;
    index += batchSize
  ) {
    const batch = externalIds.slice(
      index,
      index + batchSize
    );

    const { data, error } = await supabase
      .from("integration_property_links")
      .select(
        "id, property_id, external_id, content_hash"
      )
      .eq("source_id", sourceId)
      .in("external_id", batch);

    if (error) {
      throw new Error(
        "Mevcut ilan bağlantıları okunamadı."
      );
    }

    links.push(...(data ?? []));
  }

  return links;
}

export async function previewPropertyImport(
  sourceId: number,
  properties: ExternalProperty[]
) {
  const source =
    await getIntegrationSource(sourceId);

  const prepared = prepareImport(properties);

  const externalIds = prepared.valid.map(
    (item) => item.property.external_id
  );

  const existingLinks =
    await getExistingPropertyLinks(
      sourceId,
      externalIds
    );

  const linkMap = new Map(
    existingLinks.map((link) => [
      link.external_id,
      link,
    ])
  );

  const items = prepared.valid.map((item) => {
    const existing = linkMap.get(
      item.property.external_id
    );

    let action:
      | "create"
      | "update"
      | "unchanged";

    if (!existing) {
      action = "create";
    } else if (
      existing.content_hash === item.content_hash
    ) {
      action = "unchanged";
    } else {
      action = "update";
    }

    return {
      external_id: item.property.external_id,
      title: item.property.title,
      property_id: existing?.property_id ?? null,
      action,
      content_hash: item.content_hash,
      property: item.property,
    };
  });

  return {
    source_id: source.id,
    source_name: source.name,
    source_active: source.is_active,
    mode: "preview",
    total_received: prepared.total_received,
    total_valid: prepared.total_valid,
    total_failed: prepared.total_failed,

    total_new: items.filter(
      (item) => item.action === "create"
    ).length,

    total_updated: items.filter(
      (item) => item.action === "update"
    ).length,

    total_unchanged: items.filter(
      (item) => item.action === "unchanged"
    ).length,

    database_writes: 0,
    items,
    errors: prepared.errors,
  };
}
