"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Property = {
  id: number;
  title: string;
  city: string;
  country: string;
  price: number;
  currency: string;
  image: string | null;
  beds: number | null;
  area_sqm: number | null;
  description: string | null;
  street_address: string | null;
};

export default function PropertyDetail() {
  const params = useParams();
  const [property, setProperty] = useState<Property | null>(null);
  const [images, setImages] = useState<string[]>([]);
const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);
const [selectedCurrency, setSelectedCurrency] = useState("");
useEffect(() => {
  const savedCurrency = localStorage.getItem("velora-currency");

  if (
    savedCurrency &&
    ["EUR", "USD", "TRY", "BTC", "ETH", "USDT"].includes(savedCurrency)
  ) {
    setSelectedCurrency(savedCurrency);
  }
}, []);
const [exchangeRates, setExchangeRates] = useState<
  Record<string, number> | null
>(null);
  useEffect(() => {
  const loadExchangeRates = async () => {
    try {
      const response = await fetch("/api/exchange-rates");

      if (!response.ok) {
        throw new Error("Exchange rates unavailable");
      }

      const data = await response.json();

      if (data.base === "EUR" && data.rates) {
        setExchangeRates(data.rates);
      }
    } catch (error) {
      console.error("Exchange rate error:", error);
    }
  };

  loadExchangeRates();

  const interval = setInterval(loadExchangeRates, 60000);

  return () => clearInterval(interval);
}, []);
  useEffect(() => {
  if (!property?.id) return;

  if (localStorage.getItem("analytics_consent") !== "accepted") {
    return;
  }

  const visitorId = localStorage.getItem("aegean-visitor-id");

  if (!visitorId) return;

  fetch("/api/visitor-track", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      event_type: "property_view",
      page_path: window.location.pathname,
      property_id: String(property.id),
      language: localStorage.getItem("aegean-language") || "en",
      visitor_id: visitorId,
    }),
  }).catch((error) => {
    console.error("İlan takip hatası:", error);
  });
}, [property?.id]);
  useEffect(() => {
    async function loadProperty() {
      const { data, error } = await supabase
        .from("properties")
        .select("*")
        .eq("id", params.id)
        .single();

      if (!error && data) {
  setProperty(data);

  const { data: photos, error: photosError } = await supabase
    .from("property_images")
    .select("image_url")
    .eq("property_id", data.id)
    .order("sort_order", { ascending: true });

  const photoUrls = photosError
    ? []
    : (photos || []).map((photo) => photo.image_url);

  setImages(
  [...new Set([
    ...(data.image ? [data.image] : []),
    ...photoUrls
  ])]
);
  setActiveImage(0);
}
      setLoading(false);
    }

    loadProperty();
  }, [params.id]);
const formatPropertyPrice = (
  price: number,
  originalCurrency: string
): string => {
  let amount = price;
  let currency = originalCurrency;

  const fromRate = exchangeRates?.[originalCurrency];
  const toRate = exchangeRates?.[selectedCurrency];

  if (
    selectedCurrency &&
    selectedCurrency !== originalCurrency &&
    fromRate && toRate &&
    Number.isFinite(fromRate) &&
    Number.isFinite(toRate) &&
    fromRate > 0 && toRate > 0
  ) {
    amount = (price / fromRate) * toRate;
    currency = selectedCurrency;
  }

  if (["BTC", "ETH", "USDT"].includes(currency)) {
    const symbols: Record<string, string> = {
      BTC: "₿",
      ETH: "Ξ",
      USDT: "₮",
    };

    return `≈ ${symbols[currency]} ${amount.toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits:
        currency === "BTC" ? 4 :
        currency === "ETH" ? 3 : 2,
    })} ${currency}`;
  }

  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
};
  if (loading) return <main style={{ padding: 30 }}>Loading...</main>;

  if (!property) {
    return <main style={{ padding: 30 }}>Property not found.</main>;
  }

  return (
    <main style={{
      maxWidth: 1100,
      margin: "auto",
      padding: "30px 20px",
      color: "#222"
    }}>
      <a href="/" style={{ color: "#b89b68" }}>
        ← Back to Properties
      </a>

      <h1 style={{ marginTop: 30 }}>{property.title}</h1>

      <p>{property.city}, {property.country}</p>

      {images.length > 0 && (
  <div>
    <img
      src={images[activeImage]}
      alt={property.title}
      style={{
        width: "100%",
        maxHeight: 550,
        objectFit: "cover",
        borderRadius: 12
      }}
    />

    {images.length > 1 && (
      <div style={{
        display: "flex",
        justifyContent: "center",
        gap: 15,
        marginTop: 15
      }}>
        <button
          type="button"
          onClick={() => setActiveImage((activeImage - 1 + images.length) % images.length)}
        >
          ❮ Önceki
        </button>

        <span>{activeImage + 1} / {images.length}</span>

        <button
          type="button"
          onClick={() => setActiveImage((activeImage + 1) % images.length)}
        >
          Sonraki ❯
        </button>
      </div>
    )}
  </div>
)}
        
<select
  aria-label="Select currency"
  value={selectedCurrency || property.currency || "EUR"}
  onChange={(e) => {
    setSelectedCurrency(e.target.value);
    localStorage.setItem("velora-currency", e.target.value);
  }}
  style={{
    marginTop: 25,
    padding: "12px 18px",
    border: "1px solid #b99a60",
    borderRadius: 10,
    background: "#18382c",
    color: "#ffffff",
    fontSize: 16,
    fontWeight: 600,
    cursor: "pointer"
  }}
>
  <option value="TRY">₺ TRY</option>
  <option value="EUR">€ EUR</option>
  <option value="USD">$ USD</option>
  <option value="BTC" disabled={!exchangeRates?.BTC}>₿ BTC</option>
  <option value="ETH" disabled={!exchangeRates?.ETH}>Ξ ETH</option>
  <option value="USDT" disabled={!exchangeRates?.USDT}>₮ USDT</option>
</select>
      <h2 style={{ color: "#b89b68", marginTop: 25 }}>
  {formatPropertyPrice(
    property.price,
    property.currency || "EUR"
  )}
</h2>

      <p>🛏️ {property.beds ?? 0} Bedrooms</p>
      <p>📐 {property.area_sqm ?? 0} m²</p>

      <h2>Property Description</h2>
      <p>{property.description || "No description available."}</p>

      {property.street_address && (
        <p>📍 {property.street_address}</p>
      )}
    </main>
  );
}
