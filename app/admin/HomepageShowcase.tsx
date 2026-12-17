"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Star,
  Search,
  ArrowUp,
  ArrowDown,
  X,
  Save,
  RotateCcw,
  Eye,
  Plus,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Property = {
  id: number;
  title: string;
  city?: string | null;
  country?: string | null;
  image?: string | null;
  images?: string[];
  price?: number | null;
  currency?: string | null;
};

type Selection = {
  position: number;
  property_id: number;
};

const gold = "#d6bd88";

const panelStyle: CSSProperties = {
  background: "#171b18",
  border: "1px solid #3d3a30",
  borderRadius: 16,
  padding: 18,
  color: "#ffffff",
  minWidth: 0,
};

const buttonStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  padding: "11px 14px",
  border: "1px solid #66583d",
  borderRadius: 8,
  background: "#252b26",
  color: gold,
  cursor: "pointer",
  fontSize: 13,
  fontWeight: 600,
};

const goldButton: CSSProperties = {
  ...buttonStyle,
  background: gold,
  color: "#14251c",
  borderColor: gold,
};

function PropertyPhoto({ property }: { property?: Property }) {
  const src = property?.images?.[0] || property?.image;

  return (
    <div
      style={{
        width: 76,
        height: 62,
        flexShrink: 0,
        borderRadius: 8,
        overflow: "hidden",
        background: "#303830",
        display: "grid",
        placeItems: "center",
      }}
    >
      {src ? (
        <img
          src={src}
          alt={property?.title || "Gayrimenkul"}
          loading="lazy"
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      ) : (
        <Star size={22} color={gold} />
      )}
    </div>
  );
}

export default function HomepageShowcase() {
  const [selected, setSelected] = useState<number[]>([]);
  const [savedIds, setSavedIds] = useState<number[]>([]);
  const [preview, setPreview] = useState<Property[]>([]);
  const [catalog, setCatalog] = useState<Record<number, Property>>({});
  const [results, setResults] = useState<Property[]>([]);

  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [searchError, setSearchError] = useState("");
  const [message, setMessage] = useState("");

  const dirty =
    JSON.stringify(selected) !== JSON.stringify(savedIds);

  async function adminRequest(
    method: "GET" | "POST",
    ids?: number[]
  ) {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      throw new Error("Yönetici oturumu bulunamadı.");
    }

    const response = await fetch(
      "/api/admin-homepage-showcase",
      {
        method,
        cache: "no-store",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        ...(method === "POST"
          ? {
              body: JSON.stringify({
                property_ids: ids,
              }),
            }
          : {}),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "İşlem başarısız.");
    }

    return data;
  }

  function rememberProperties(properties: Property[]) {
    setCatalog((previous) => {
      const next = { ...previous };

      for (const property of properties) {
        next[property.id] = property;
      }

      return next;
    });
  }

  async function loadShowcase() {
    setLoading(true);
    setError("");

    try {
      const data = await adminRequest("GET");

      const ids = (data.selected as Selection[])
        .slice()
        .sort((a, b) => a.position - b.position)
        .map((item) => Number(item.property_id));

      const properties: Property[] = data.showcase || [];

      setSelected(ids);
      setSavedIds(ids);
      setPreview(properties);
      rememberProperties(properties);
      setLoaded(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Vitrin yüklenemedi."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadShowcase();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function searchProperties() {
      setSearching(true);
      setSearchError("");

      try {
        const {
  data: { session },
  error: sessionError,
} = await supabase.auth.getSession();

if (controller.signal.aborted) return;

if (sessionError || !session?.access_token) {
  throw new Error("Yönetici oturumu gerekli.");
}

const params = new URLSearchParams({
  mode: "search",
  search: appliedQuery,
  page: String(page),
});

const response = await fetch(
  `/api/admin-homepage-showcase?${params.toString()}`,
  {
    headers: {
      Authorization: `Bearer ${session.access_token}`,
    },
    cache: "no-store",
    signal: controller.signal,
  }
);

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "İlanlar alınamadı.");
        }

        if (controller.signal.aborted) return;

        const properties: Property[] = data.properties || [];

        setResults(properties);
        setTotal(data.total || 0);
        setTotalPages(Math.max(1, data.totalPages || 1));
        rememberProperties(properties);
      } catch (err) {
        if (controller.signal.aborted) return;

        setResults([]);
        setTotal(0);
        setTotalPages(1);
        setSearchError(
          err instanceof Error ? err.message : "Arama başarısız."
        );
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    }

    void searchProperties();

    return () => controller.abort();
  }, [appliedQuery, page]);

  function addProperty(property: Property) {
    if (saving || !loaded) return;

    rememberProperties([property]);

    setSelected((previous) => {
      if (
        previous.length >= 6 ||
        previous.includes(property.id)
      ) {
        return previous;
      }

      return [...previous, property.id];
    });

    setMessage("");
  }

  function removeProperty(id: number) {
    setSelected((previous) =>
      previous.filter((item) => item !== id)
    );
    setMessage("");
  }

  function moveProperty(index: number, direction: number) {
    setSelected((previous) => {
      const target = index + direction;

      if (target < 0 || target >= previous.length) {
        return previous;
      }

      const next = [...previous];

      [next[index], next[target]] = [
        next[target],
        next[index],
      ];

      return next;
    });

    setMessage("");
  }

  async function saveShowcase(ids: number[]) {
    if (saving || !loaded) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await adminRequest("POST", ids);

      setSelected([...ids]);
      setSavedIds([...ids]);

      try {
        const data = await adminRequest("GET");
        const properties: Property[] = data.showcase || [];

        setPreview(properties);
        rememberProperties(properties);

        setMessage(
          ids.length
            ? "Vitrin başarıyla kaydedildi."
            : "Otomatik vitrin etkinleştirildi."
        );
      } catch {
        setMessage(
          "Vitrin kaydedildi ancak önizleme yenilenemedi."
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Vitrin kaydedilemedi."
      );
    } finally {
      setSaving(false);
    }
  }

  const locked = saving || loading || !loaded;

  return (
    <div
      style={{
        display: "grid",
        gap: 18,
        width: "100%",
        minWidth: 0,
        color: "#ffffff",
      }}
    >
      <div
        style={{
          ...panelStyle,
          background:
            "linear-gradient(135deg,#101712,#25372a)",
          borderColor: "#8d7951",
          padding: 24,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <Star size={27} color={gold} />

          <h2
            style={{
              color: gold,
              margin: 0,
              fontSize: 23,
            }}
          >
            Vitrin Yönetimi
          </h2>
        </div>

        <p
          style={{
            color: "#b9c2ba",
            fontSize: 13,
            lineHeight: 1.8,
          }}
        >
          Ana sayfanızda gösterilecek gayrimenkulleri seçin,
          sıralayın ve global portföyünüzü yönetin.
        </p>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            marginTop: 18,
          }}
        >
          <div style={{ ...panelStyle, flex: "1 1 120px" }}>
            <small style={{ color: "#b9c2ba" }}>
              Seçilen ilan
            </small>

            <div
              style={{
                color: gold,
                fontSize: 30,
                fontWeight: 700,
                marginTop: 6,
              }}
            >
              {selected.length}/6
            </div>
          </div>

          <div style={{ ...panelStyle, flex: "1 1 120px" }}>
            <small style={{ color: "#b9c2ba" }}>
              Yayındaki mod
            </small>

            <div
              style={{
                color: gold,
                fontSize: 18,
                fontWeight: 700,
                marginTop: 12,
              }}
            >
              {!loaded
                ? "—"
                : savedIds.length
                ? "Özel vitrin"
                : "Otomatik"}
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            ...panelStyle,
            color: "#ffb4b4",
            borderColor: "#8c4545",
          }}
        >
          {error}
          {!loaded && (
            <button
              type="button"
              style={{ ...buttonStyle, marginTop: 12 }}
              onClick={() => void loadShowcase()}
            >
              Tekrar dene
            </button>
          )}
        </div>
      )}

      {message && (
        <div
          role="status"
          style={{
            ...panelStyle,
            color: "#b9e7bf",
            borderColor: "#467450",
          }}
        >
          {message}
        </div>
      )}

      <div style={panelStyle}>
        <h3 style={{ color: gold, marginTop: 0 }}>
          Seçilen vitrin ilanları
        </h3>

        <p style={{ color: "#b9c2ba", fontSize: 13 }}>
          Okları kullanarak ilanların ana sayfadaki
          sıralamasını değiştirebilirsiniz.
        </p>

        {loading ? (
          <p>Vitrin yükleniyor...</p>
        ) : selected.length === 0 ? (
          <div
            style={{
              border: "1px dashed #66583d",
              borderRadius: 10,
              padding: 24,
              textAlign: "center",
              color: "#b9c2ba",
              fontSize: 13,
            }}
          >
            Özel ilan seçilmedi. Boş alanlar en yeni aktif
            ilanlarla otomatik olarak doldurulur.
          </div>
        ) : (
          selected.map((id, index) => {
            const property = catalog[id];

            return (
              <div
                key={id}
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 10,
                  padding: 12,
                  marginBottom: 10,
                  border: "1px solid #3d3a30",
                  borderRadius: 10,
                  background: "#202720",
                }}
              >
                <span
                  style={{
                    color: gold,
                    fontWeight: 700,
                    fontSize: 18,
                  }}
                >
                  {index + 1}
                </span>

                <PropertyPhoto property={property} />

                <div style={{ flex: "1 1 110px", minWidth: 0 }}>
                  <strong
                    style={{
                      fontSize: 13,
                      overflowWrap: "anywhere",
                    }}
                  >
                    {property?.title || `İlan #${id}`}
                  </strong>

                  <div
                    style={{
                      color: "#aeb8ae",
                      fontSize: 11,
                      marginTop: 6,
                    }}
                  >
                    {property?.city || ""} · #{id}
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: 5,
                    marginLeft: "auto",
                  }}
                >
                  <button
                    type="button"
                    aria-label="Yukarı taşı"
                    disabled={locked || index === 0}
                    onClick={() => moveProperty(index, -1)}
                    style={buttonStyle}
                  >
                    <ArrowUp size={15} />
                  </button>

                  <button
                    type="button"
                    aria-label="Aşağı taşı"
                    disabled={
                      locked || index === selected.length - 1
                    }
                    onClick={() => moveProperty(index, 1)}
                    style={buttonStyle}
                  >
                    <ArrowDown size={15} />
                  </button>

                  <button
                    type="button"
                    aria-label="Vitrinden kaldır"
                    disabled={locked}
                    onClick={() => removeProperty(id)}
                    style={{
                      ...buttonStyle,
                      color: "#ffb4b4",
                    }}
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>
            );
          })
        )}

        {dirty && (
          <p style={{ color: gold, fontSize: 12 }}>
            Kaydedilmemiş değişiklikleriniz var.
          </p>
        )}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            marginTop: 20,
          }}
        >
          <button
            type="button"
            disabled={locked || !dirty}
            onClick={() => void saveShowcase(selected)}
            style={{
              ...goldButton,
              flex: "1 1 160px",
              opacity: locked || !dirty ? 0.5 : 1,
            }}
          >
            <Save size={17} />
            {saving ? "Kaydediliyor..." : "Vitrini Kaydet"}
          </button>

          <button
            type="button"
            disabled={locked}
            onClick={() => {
              if (
                window.confirm(
                  "Özel vitrin seçimleri kaldırılsın mı?"
                )
              ) {
                void saveShowcase([]);
              }
            }}
            style={{
              ...buttonStyle,
              flex: "1 1 160px",
            }}
          >
            <RotateCcw size={17} />
            Otomatik Vitrine Dön
          </button>
        </div>
      </div>

      <div style={panelStyle}>
        <h3 style={{ color: gold, marginTop: 0 }}>
          Portföyden ilan seç
        </h3>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setAppliedQuery(query.trim());
          }}
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="İlan adı, şehir, ülke veya #ID..."
            maxLength={150}
            style={{
              flex: "1 1 150px",
              minWidth: 0,
              padding: 13,
              background: "#101712",
              color: "#ffffff",
              border: "1px solid #66583d",
              borderRadius: 8,
              fontSize: 13,
            }}
          />

          <button type="submit" style={goldButton}>
            <Search size={17} />
            Ara
          </button>
        </form>

        <p style={{ color: "#aeb8ae", fontSize: 12 }}>
          {searching ? "İlanlar aranıyor..." : `${total} aktif ilan`}
        </p>

        {searchError && (
          <p role="alert" style={{ color: "#ffb4b4" }}>
            {searchError}
          </p>
        )}

        {!searching && !searchError && results.length === 0 && (
          <p style={{ color: "#b9c2ba", fontSize: 13 }}>
            Aramanıza uygun ilan bulunamadı.
          </p>
        )}

        {!searching &&
          results.map((property) => {
            const isSelected = selected.includes(property.id);

            return (
              <div
                key={property.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                  padding: 12,
                  marginBottom: 10,
                  background: "#202720",
                  border: "1px solid #3d3a30",
                  borderRadius: 10,
                }}
              >
                <PropertyPhoto property={property} />

                <div
                  style={{
                    flex: "1 1 100px",
                    minWidth: 0,
                  }}
                >
                  <strong
                    style={{
                      fontSize: 13,
                      overflowWrap: "anywhere",
                    }}
                  >
                    {property.title}
                  </strong>

                  <div
                    style={{
                      fontSize: 11,
                      color: "#aeb8ae",
                      marginTop: 6,
                    }}
                  >
                    {property.city}, {property.country}
                  </div>

                  <div
                    style={{
                      color: gold,
                      fontSize: 11,
                      marginTop: 5,
                    }}
                  >
                    İlan #{property.id}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={
                    locked ||
                    isSelected ||
                    selected.length >= 6
                  }
                  onClick={() => addProperty(property)}
                  style={{
                    ...buttonStyle,
                    opacity:
                      locked ||
                      isSelected ||
                      selected.length >= 6
                        ? 0.45
                        : 1,
                  }}
                >
                  <Plus size={15} />
                  {isSelected ? "Seçildi" : "Ekle"}
                </button>
              </div>
            );
          })}

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: 12,
            marginTop: 20,
          }}
        >
          <button
            type="button"
            aria-label="Önceki sayfa"
            disabled={page <= 1 || searching}
            onClick={() => setPage((value) => value - 1)}
            style={buttonStyle}
          >
            <ChevronLeft size={17} />
          </button>

          <span style={{ color: gold, fontSize: 13 }}>
            {page} / {totalPages}
          </span>

          <button
            type="button"
            aria-label="Sonraki sayfa"
            disabled={page >= totalPages || searching}
            onClick={() => setPage((value) => value + 1)}
            style={buttonStyle}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>

      <div style={panelStyle}>
        <h3
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            color: gold,
            marginTop: 0,
          }}
        >
          <Eye size={20} />
          Yayındaki vitrin
        </h3>

        <p style={{ color: "#aeb8ae", fontSize: 12 }}>
          Son yüklenen kayıtlı ana sayfa sıralaması.
        </p>

        {preview.map((property, index) => (
          <div
            key={property.id}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "12px 0",
              borderBottom: "1px solid #3d3a30",
            }}
          >
            <span style={{ color: gold, fontWeight: 700 }}>
              {index + 1}
            </span>

            <PropertyPhoto property={property} />

            <div style={{ flex: 1, minWidth: 0 }}>
              <strong
                style={{
                  fontSize: 13,
                  overflowWrap: "anywhere",
                }}
              >
                {property.title}
              </strong>

              <div
                style={{
                  color: "#aeb8ae",
                  fontSize: 11,
                  marginTop: 6,
                }}
              >
                {property.city}
              </div>

              <div
                style={{
                  color: gold,
                  fontSize: 10,
                  marginTop: 5,
                }}
              >
                {savedIds.includes(property.id)
                  ? "ÖZEL SEÇİM"
                  : "OTOMATİK"}
              </div>
            </div>
          </div>
        ))}

        <a
          href="/tr"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            ...buttonStyle,
            marginTop: 20,
            width: "100%",
            boxSizing: "border-box",
            textDecoration: "none",
          }}
        >
          <Eye size={17} />
          Canlı Ana Sayfayı Gör
        </a>
      </div>
    </div>
  );
}
