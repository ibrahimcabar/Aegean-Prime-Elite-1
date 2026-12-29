"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import "./property-detail.css";
import PropertyInquiryForm from "./PropertyInquiryForm";
import {
  MapPin,
  BedDouble,
  Ruler,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  ImageIcon,
} from "lucide-react";
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Property = {
  id: number;
  title: string;
  city: string;
  country: string;
    country_code: string | null;
  state_code: string | null;
  state_name: string | null;
  city_code: string | null;
  district: string | null;
  price: number;
  currency: string;
  image: string | null;
  beds: number | null;
  area_sqm: number | null;
  description: string | null;
  street_address: string | null;
};
function formatPropertyLocation(property: Property) {
  const code = property.country_code?.toUpperCase();

  const flag = code && /^[A-Z]{2}$/.test(code)
    ? String.fromCodePoint(
        ...Array.from(code).map(
          (char) => 127397 + char.charCodeAt(0)
        )
      )
    : "";

  const country = code === "TR"
    ? "Türkiye"
    : property.country;

  const parts = [
    country,
    property.state_name,
    property.city,
    property.district,
  ].filter(Boolean);

  return `${flag} ${[...new Set(parts)].join(" / ")}`.trim();
}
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
    const propertyId = property?.id;

    if (!propertyId) return;

    let propertyViewSent = false;

    const trackPropertyView = () => {
      try {
        const stored = localStorage.getItem(
          "velora-cookie-consent"
        );

        const consent = stored
          ? JSON.parse(stored)
          : null;

        const allowed =
          consent?.version === 1 &&
          consent.analytics === true &&
          Number.isFinite(consent.expiresAt) &&
          consent.expiresAt > Date.now();

        if (!allowed) {
          localStorage.removeItem("analytics_consent");
          localStorage.removeItem("aegean-visitor-id");
          return;
        }

        if (propertyViewSent) return;

        let visitorId = localStorage.getItem(
          "aegean-visitor-id"
        );

        if (!visitorId) {
          visitorId = crypto.randomUUID();

          localStorage.setItem(
            "aegean-visitor-id",
            visitorId
          );
        }

        propertyViewSent = true;

        fetch("/api/visitor-track", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            event_type: "property_view",
            page_path: window.location.pathname,
            property_id: String(propertyId),
            language:
              localStorage.getItem("aegean-language") ||
              "en",
            visitor_id: visitorId,
          }),
        }).catch((error) => {
          console.error("Property tracking error:", error);
        });
      } catch (error) {
        console.error("Consent check error:", error);
      }
    };

    trackPropertyView();

    window.addEventListener(
      "velora-consent-changed",
      trackPropertyView
    );

    window.addEventListener(
      "storage",
      trackPropertyView
    );

    return () => {
      window.removeEventListener(
        "velora-consent-changed",
        trackPropertyView
      );

      window.removeEventListener(
        "storage",
        trackPropertyView
      );
    };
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
  <main className="vpe-detail">
    <header className="vpe-header">
      <a href="/">
        <img
          src="/velora-logo.png"
          alt="Velora Prime Elite"
          className="vpe-logo"
        />
      </a>

      <a href="/" className="vpe-back">
        <ArrowLeft
          size={15}
          style={{
            verticalAlign: "middle",
            marginRight: 6
          }}
        />
        Back to Properties
      </a>
    </header>

    <div className="vpe-container">
      <div className="vpe-eyebrow">
        VELORA PRIME ELITE — GLOBAL REAL ESTATE
      </div>

      <h1 className="vpe-title">
        {property.title}
      </h1>

      <div className="vpe-location">
  <MapPin size={17} />
  {formatPropertyLocation(property)}
</div>

      <div className="vpe-layout">
        <div className="vpe-gallery">
          {images.length > 0 ? (
            <>
              <div className="vpe-main-image">
                <img
                  src={images[activeImage]}
                  alt={property.title}
                />

                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="vpe-gallery-button vpe-prev"
                      aria-label="Previous image"
                      onClick={() =>
                        setActiveImage(
                          (activeImage - 1 + images.length) %
                            images.length
                        )
                      }
                    >
                      <ChevronLeft size={22} />
                    </button>

                    <button
                      type="button"
                      className="vpe-gallery-button vpe-next"
                      aria-label="Next image"
                      onClick={() =>
                        setActiveImage(
                          (activeImage + 1) % images.length
                        )
                      }
                    >
                      <ChevronRight size={22} />
                    </button>
                  </>
                )}

                <div className="vpe-counter">
                  {activeImage + 1} / {images.length}
                </div>
              </div>

              {images.length > 1 && (
                <div className="vpe-thumbnails">
                  {images.map((image, index) => (
                    <button
                      key={image}
                      type="button"
                      aria-label={`View image ${index + 1}`}
                      aria-pressed={activeImage === index}
                      className={`vpe-thumbnail ${
                        activeImage === index ? "active" : ""
                      }`}
                      onClick={() => setActiveImage(index)}
                    >
                      <img
                        src={image}
                        alt={`${property.title} ${index + 1}`}
                        loading="lazy"
                      />
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div
              className="vpe-main-image"
              style={{
                display: "grid",
                placeItems: "center"
              }}
            >
              <ImageIcon size={48} color="#b99a62" />
            </div>
          )}
        </div>

        <div className="vpe-sidebar">
  <aside className="vpe-price-card">
          <div className="vpe-price-label">
            PROPERTY PRICE
          </div>

          <select
            className="vpe-currency"
            aria-label="Select currency"
            value={
              selectedCurrency ||
              property.currency ||
              "EUR"
            }
            onChange={(e) => {
              setSelectedCurrency(e.target.value);
              localStorage.setItem(
                "velora-currency",
                e.target.value
              );
            }}
          >
            <option value="TRY">₺ TRY</option>
            <option value="EUR">€ EUR</option>
            <option value="USD">$ USD</option>
            <option
              value="BTC"
              disabled={!exchangeRates?.BTC}
            >
              ₿ BTC
            </option>
            <option
              value="ETH"
              disabled={!exchangeRates?.ETH}
            >
              Ξ ETH
            </option>
            <option
              value="USDT"
              disabled={!exchangeRates?.USDT}
            >
              ₮ USDT
            </option>
          </select>

          <h2 className="vpe-price">
            {formatPropertyPrice(
              property.price,
              property.currency || "EUR"
            )}
          </h2>

          {selectedCurrency &&
            selectedCurrency !==
              (property.currency || "EUR") && (
              <div className="vpe-original-price">
                Original price:{" "}
                {property.price.toLocaleString("tr-TR")}{" "}
                {property.currency || "EUR"}
              </div>
            )}

          <p className="vpe-rate-note">
            Converted prices are indicative and subject
            to exchange rate fluctuations. If rates are
            unavailable, the original price is displayed.
            Cryptocurrency values are for reference only.
          </p>

          <div className="vpe-features">
            <div className="vpe-feature">
              <BedDouble size={25} />
              <strong>{property.beds ?? "—"}</strong>
              <span>Bedrooms</span>
            </div>

            <div className="vpe-feature">
              <Ruler size={25} />
              <strong>
                {property.area_sqm ?? "—"} m²
              </strong>
              <span>Living Area</span>
            </div>
          </div>
        </aside>

<PropertyInquiryForm
  key={property.id}
  propertyId={property.id}
  privacyUrl="/kvkk"
/>

</div>
      </div>

      <section className="vpe-description">
        <div className="vpe-eyebrow">
          DISCOVER THE PROPERTY
        </div>

        <h2 className="vpe-section-title">
          Property Description
        </h2>

        <div className="vpe-description-text">
          {property.description ||
            "No description available."}
        </div>

        {property.street_address && (
          <div className="vpe-address">
            <MapPin size={18} />
            {property.street_address}
          </div>
        )}
      </section>
    </div>
  </main>
);
}
