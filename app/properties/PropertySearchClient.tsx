
"use client";

import {
  useEffect,
  useState,
  type FormEvent,
  type TouchEvent,
} from "react";

import Link from "next/link";
import LocationSelector, {
  emptyLocation,
  type LocationValue,
} from "../components/LocationSelector";
import { useSearchParams } from "next/navigation";

import {
  Search,
  MapPin,
  BedDouble,
  Ruler,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Globe2,
  ArrowLeft,
  RotateCcw,
  LoaderCircle,
  Building2,
  AlertCircle,
} from "lucide-react";

type Language = "tr" | "en" | "de" | "ru" | "ar";

type Currency =
  | "EUR"
  | "TRY"
  | "USD"
  | "BTC"
  | "ETH"
  | "USDT";

type Property = {
  id: number;
  title: string | null;
  title_translations?: Record<string, string>;
  property_type: string | null;
    country: string | null;
  country_code?: string | null;
  state_code?: string | null;
  state_name?: string | null;
  city: string | null;
  city_code?: string | null;
  district?: string | null;
  price: number | null;
  currency: string | null;
  area_sqm: number | null;
  beds: number | null;
  image: string | null;
  images: string[];
  display_price: number | null;
  display_currency: Currency;
};

type SearchResult = {
  properties: Property[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  rates: Record<string, number>;
};

type Filters = {
  search: string;
  type: string;
  minBeds: string;
  minArea: string;
  maxArea: string;
  minPrice: string;
  maxPrice: string;
  countryCode: string;
  stateCode: string;
  city: string;
  district: string;
};

const currencies: Currency[] = [
  "EUR", "TRY", "USD", "BTC", "ETH", "USDT",
];

const languages: Language[] = [
  "tr", "en", "de", "ru", "ar",
];

const emptyFilters: Filters = {
  search: "",
  type: "",
  minBeds: "",
  minArea: "",
  maxArea: "",
  minPrice: "",
  maxPrice: "",
  countryCode: "",
  stateCode: "",
  city: "",
  district: "",
};

const locales: Record<Language, string> = {
  tr: "tr-TR",
  en: "en-GB",
  de: "de-DE",
  ru: "ru-RU",
  ar: "ar-AE",
};

const translations = {
  tr: {
    home: "Ana Sayfa",
    eyebrow: "GLOBAL REAL ESTATE COLLECTION",
    title: "Hayalinizdeki Gayrimenkulü Keşfedin",
    subtitle: "Sınırların ötesinde, seçkin yaşam fırsatları.",
    location: "Şehir, ülke veya bölge",
    type: "Gayrimenkul türü",
    all: "Tüm gayrimenkuller",
    villa: "Villa",
    apartment: "Daire",
    beds: "Minimum oda",
    minArea: "Min. m²",
    maxArea: "Maks. m²",
    minPrice: "Minimum fiyat",
    maxPrice: "Maksimum fiyat",
    search: "Gayrimenkul Ara",
    reset: "Temizle",
    filters: "Gelişmiş filtreler",
    results: "gayrimenkul bulundu",
    newest: "En yeni ilanlar",
    priceAsc: "Fiyat: Artan",
    priceDesc: "Fiyat: Azalan",
    areaAsc: "Metrekare: Artan",
    areaDesc: "Metrekare: Azalan",
    details: "İlanı İncele",
    loading: "Gayrimenkuller yükleniyor...",
    noResults: "Aramanıza uygun gayrimenkul bulunamadı.",
    error: "İlanlar yüklenemedi. Lütfen tekrar deneyin.",
    retry: "Tekrar Dene",
    page: "Sayfa",
    priceOnRequest: "Fiyat için iletişime geçin",
    invalidRange: "Minimum değer maksimum değerden büyük olamaz.",
  },
  en: {
    home: "Home",
    eyebrow: "GLOBAL REAL ESTATE COLLECTION",
    title: "Discover Your Dream Property",
    subtitle: "Exclusive living opportunities beyond borders.",
    location: "City, country or region",
    type: "Property type",
    all: "All properties",
    villa: "Villa",
    apartment: "Apartment",
    beds: "Minimum bedrooms",
    minArea: "Min. m²",
    maxArea: "Max. m²",
    minPrice: "Minimum price",
    maxPrice: "Maximum price",
    search: "Search Properties",
    reset: "Reset",
    filters: "Advanced filters",
    results: "properties found",
    newest: "Newest listings",
    priceAsc: "Price: Low to high",
    priceDesc: "Price: High to low",
    areaAsc: "Area: Low to high",
    areaDesc: "Area: High to low",
    details: "View Property",
    loading: "Loading properties...",
    noResults: "No properties match your search.",
    error: "Unable to load properties. Please try again.",
    retry: "Try Again",
    page: "Page",
    priceOnRequest: "Price on request",
    invalidRange: "Minimum values cannot exceed maximum values.",
  },
  de: {
    home: "Startseite",
    eyebrow: "GLOBAL REAL ESTATE COLLECTION",
    title: "Entdecken Sie Ihre Traumimmobilie",
    subtitle: "Exklusive Wohnmöglichkeiten über Grenzen hinweg.",
    location: "Stadt, Land oder Region",
    type: "Immobilientyp",
    all: "Alle Immobilien",
    villa: "Villa",
    apartment: "Wohnung",
    beds: "Min. Schlafzimmer",
    minArea: "Min. m²",
    maxArea: "Max. m²",
    minPrice: "Mindestpreis",
    maxPrice: "Höchstpreis",
    search: "Immobilien suchen",
    reset: "Zurücksetzen",
    filters: "Erweiterte Filter",
    results: "Immobilien gefunden",
    newest: "Neueste Angebote",
    priceAsc: "Preis: Aufsteigend",
    priceDesc: "Preis: Absteigend",
    areaAsc: "Fläche: Aufsteigend",
    areaDesc: "Fläche: Absteigend",
    details: "Immobilie ansehen",
    loading: "Immobilien werden geladen...",
    noResults: "Keine passenden Immobilien gefunden.",
    error: "Immobilien konnten nicht geladen werden.",
    retry: "Erneut versuchen",
    page: "Seite",
    priceOnRequest: "Preis auf Anfrage",
    invalidRange: "Der Mindestwert darf den Höchstwert nicht überschreiten.",
  },
  ru: {
    home: "Главная",
    eyebrow: "GLOBAL REAL ESTATE COLLECTION",
    title: "Найдите недвижимость своей мечты",
    subtitle: "Эксклюзивные возможности без границ.",
    location: "Город, страна или регион",
    type: "Тип недвижимости",
    all: "Вся недвижимость",
    villa: "Вилла",
    apartment: "Квартира",
    beds: "Мин. спален",
    minArea: "Мин. м²",
    maxArea: "Макс. м²",
    minPrice: "Минимальная цена",
    maxPrice: "Максимальная цена",
    search: "Найти недвижимость",
    reset: "Сбросить",
    filters: "Расширенные фильтры",
    results: "объектов найдено",
    newest: "Новые объявления",
    priceAsc: "Цена: по возрастанию",
    priceDesc: "Цена: по убыванию",
    areaAsc: "Площадь: по возрастанию",
    areaDesc: "Площадь: по убыванию",
    details: "Подробнее",
    loading: "Загрузка недвижимости...",
    noResults: "Подходящие объекты не найдены.",
    error: "Не удалось загрузить недвижимость.",
    retry: "Повторить",
    page: "Страница",
    priceOnRequest: "Цена по запросу",
    invalidRange: "Минимум не может превышать максимум.",
  },
  ar: {
    home: "الرئيسية",
    eyebrow: "GLOBAL REAL ESTATE COLLECTION",
    title: "اكتشف عقار أحلامك",
    subtitle: "فرص سكنية حصرية تتجاوز الحدود.",
    location: "المدينة أو الدولة أو المنطقة",
    type: "نوع العقار",
    all: "جميع العقارات",
    villa: "فيلا",
    apartment: "شقة",
    beds: "الحد الأدنى للغرف",
    minArea: "أقل مساحة",
    maxArea: "أكبر مساحة",
    minPrice: "أقل سعر",
    maxPrice: "أعلى سعر",
    search: "ابحث عن عقار",
    reset: "إعادة ضبط",
    filters: "عوامل تصفية متقدمة",
    results: "عقار تم العثور عليه",
    newest: "الأحدث",
    priceAsc: "السعر: تصاعدي",
    priceDesc: "السعر: تنازلي",
    areaAsc: "المساحة: تصاعدي",
    areaDesc: "المساحة: تنازلي",
    details: "عرض العقار",
    loading: "جار تحميل العقارات...",
    noResults: "لم يتم العثور على عقارات مطابقة.",
    error: "تعذر تحميل العقارات.",
    retry: "حاول مجدداً",
    page: "صفحة",
    priceOnRequest: "السعر عند الطلب",
    invalidRange: "لا يمكن أن يتجاوز الحد الأدنى الحد الأقصى.",
  },
};

function formatPrice(
  price: number | null,
  currency: Currency,
  language: Language,
  fallback: string
) {
  if (price === null || !Number.isFinite(price)) {
    return fallback;
  }

  if (["BTC", "ETH", "USDT"].includes(currency)) {
    return `${new Intl.NumberFormat(
      locales[language],
      {
        maximumFractionDigits:
          currency === "USDT" ? 2 : 8,
      }
    ).format(price)} ${currency}`;
  }

  return new Intl.NumberFormat(locales[language], {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(price);
}
function formatPropertyLocation(
  property: Property,
  language: Language
) {
  const originalCountry = property.country?.trim() || "";

  const countryCode = (
    property.country_code ||
    (["turkey", "türkiye", "turkiye"].includes(
      originalCountry.toLowerCase()
    )
      ? "TR"
      : "")
  ).trim().toUpperCase();

  let countryName = originalCountry;

  if (/^[A-Z]{2}$/.test(countryCode)) {
    try {
      countryName =
        new Intl.DisplayNames([language], {
          type: "region",
        }).of(countryCode) || originalCountry;
    } catch {
      countryName = originalCountry;
    }
  }

  if (
    countryCode === "TR" &&
    (language === "tr" || language === "en")
  ) {
    countryName = "Türkiye";
  }

  const flag = /^[A-Z]{2}$/.test(countryCode)
    ? String.fromCodePoint(
        ...countryCode.split("").map(
          (char) => 127397 + char.charCodeAt(0)
        )
      )
    : "";

  const parts: string[] = [];
  const seen = new Set<string>();

  for (const item of [
    countryName,
    property.state_name,
    property.city,
    property.district,
  ]) {
    const name = item?.trim();

    if (!name) continue;

    const key = name
      .replace(/[İIı]/g, "i")
      .toLowerCase();

    if (seen.has(key)) continue;

    seen.add(key);
    parts.push(name);
  }

  return [flag, parts.join(" / ")]
    .filter(Boolean)
    .join(" ");
}
function PropertyCard({
  property,
  language,
}: {
  property: Property;
  language: Language;
}) {
  const t = translations[language];
  const [imageIndex, setImageIndex] = useState(0);
  const [touchStart, setTouchStart] = useState(0);

  const images =
    property.images?.length > 0
      ? property.images
      : property.image
        ? [property.image]
        : [];

  const title =
    property.title_translations?.[language] ||
    property.title ||
    t.type;

  function moveImage(direction: number) {
    if (images.length < 2) return;

    setImageIndex(
      (current) =>
        (current + direction + images.length) %
        images.length
    );
  }

  function handleTouchEnd(
    event: TouchEvent<HTMLDivElement>
  ) {
    const end = event.changedTouches[0].clientX;
    const distance = touchStart - end;

    if (Math.abs(distance) > 45) {
      moveImage(distance > 0 ? 1 : -1);
    }
  }

  const typeLabel =
    property.property_type?.toLowerCase() === "villa"
      ? t.villa
      : property.property_type?.toLowerCase() === "apartment"
        ? t.apartment
        : property.property_type;

  return (
    <article className="vps-card">
      <div
        className="vps-card-media"
        onTouchStart={(event) =>
          setTouchStart(event.touches[0].clientX)
        }
        onTouchEnd={handleTouchEnd}
      >
        {images.length > 0 ? (
          <img
            src={images[imageIndex] || images[0]}
            alt={title}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="vps-image-placeholder">
            <Building2 size={36} />
          </div>
        )}

        {typeLabel && (
          <span className="vps-type-badge">
            {typeLabel}
          </span>
        )}

        {images.length > 1 && (
          <>
            <button
              type="button"
              className="vps-image-arrow vps-image-prev"
              onClick={() => moveImage(-1)}
              aria-label="Previous image"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              className="vps-image-arrow vps-image-next"
              onClick={() => moveImage(1)}
              aria-label="Next image"
            >
              <ChevronRight size={18} />
            </button>

            <span className="vps-image-count">
              {imageIndex + 1} / {images.length}
            </span>
          </>
        )}
      </div>

      <div className="vps-card-content">
        <div className="vps-card-price">
          {formatPrice(
            property.display_price,
            property.display_currency,
            language,
            t.priceOnRequest
          )}
        </div>

        <h2 className="vps-card-title">
          <Link href={`/ilan/${property.id}`}>
            {title}
          </Link>
        </h2>

        <div className="vps-card-location">
  <span>
    {formatPropertyLocation(property, language)}
  </span>
</div>

        <div className="vps-card-specs">
          {property.beds !== null && (
            <span>
              <BedDouble size={17} />
              {property.beds}
            </span>
          )}

          {property.area_sqm !== null && (
            <span>
              <Ruler size={17} />
              {property.area_sqm} m²
            </span>
          )}
        </div>

        <Link
          className="vps-card-link"
          href={`/ilan/${property.id}`}
        >
          {t.details}
          <ChevronRight size={15} />
        </Link>
      </div>
    </article>
  );
}

export default function PropertySearchClient() {
  const searchParams = useSearchParams();

  const [language, setLanguage] =
    useState<Language>("en");

  const [currency, setCurrency] =
    useState<Currency>("EUR");

  const [filters, setFilters] =
    useState<Filters>({ ...emptyFilters });

  const [appliedFilters, setAppliedFilters] =
    useState<Filters>({ ...emptyFilters });

  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [result, setResult] =
    useState<SearchResult | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [retry, setRetry] = useState(0);

  const [validationError, setValidationError] =
    useState(false);

  const t = translations[language];

  useEffect(() => {
    const storedLanguage =
      localStorage.getItem("aegean-language");

    const requestedLanguage =
      searchParams.get("lang") || storedLanguage;

    if (
      requestedLanguage &&
      languages.includes(requestedLanguage as Language)
    ) {
      setLanguage(requestedLanguage as Language);

      localStorage.setItem(
        "aegean-language",
        requestedLanguage
      );
    }

    const storedCurrency =
      localStorage.getItem("velora-currency");

    const requestedCurrency =
      searchParams.get("currency") || storedCurrency;

    if (
      requestedCurrency &&
      currencies.includes(requestedCurrency as Currency)
    ) {
      setCurrency(requestedCurrency as Currency);

      localStorage.setItem(
        "velora-currency",
        requestedCurrency
      );
    }

    const initialFilters: Filters = {
  search: searchParams.get("search") || "",
  type: searchParams.get("type") || "",
  minBeds: searchParams.get("minBeds") || "",
  minArea: searchParams.get("minArea") || "",
  maxArea: searchParams.get("maxArea") || "",
  minPrice: searchParams.get("minPrice") || "",
  maxPrice: searchParams.get("maxPrice") || "",
  countryCode: searchParams.get("countryCode") || "",
  stateCode: searchParams.get("stateCode") || "",
  city: searchParams.get("city") || "",
  district: searchParams.get("district") || "",
};

    setFilters(initialFilters);
    setAppliedFilters(initialFilters);

    const initialSort = searchParams.get("sort");

    if (
      initialSort &&
      [
        "newest",
        "price_asc",
        "price_desc",
        "area_asc",
        "area_desc",
      ].includes(initialSort)
    ) {
      setSort(initialSort);
    }

    const initialPage = Number(
      searchParams.get("page") || 1
    );

    if (
      Number.isInteger(initialPage) &&
      initialPage > 0 &&
      initialPage <= 100000
    ) {
      setPage(initialPage);
    }

    setReady(true);
  }, [searchParams]);

  useEffect(() => {
    if (!ready) return;

    const controller = new AbortController();

    async function loadProperties() {
      setLoading(true);
      setError(false);

      try {
        const params = new URLSearchParams({
          currency,
          sort,
          page: String(page),
        });

        for (const [key, value] of Object.entries(
          appliedFilters
        )) {
          if (value.trim()) {
            params.set(key, value.trim());
          }
        }

        const response = await fetch(
          `/api/properties/search?${params.toString()}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error("Search failed");
        }

        const data: SearchResult = await response.json();

        if (controller.signal.aborted) return;

        setResult(data);
      } catch {
        if (!controller.signal.aborted) {
          setError(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProperties();

    return () => controller.abort();
  }, [
    ready,
    appliedFilters,
    currency,
    sort,
    page,
    retry,
  ]);

  function updateFilter(
    key: keyof Filters,
    value: string
  ) {
    setFilters((current) => ({
      ...current,
      [key]: value,
    }));
  }
function updateLocation(value: LocationValue) {
  setFilters((current) => ({
    ...current,
    countryCode: value.countryCode,
    stateCode: value.stateCode,
    city: value.countryCode === "TR" ? "" : value.city,
    district: value.district,
  }));
}
  function changeLanguage(value: Language) {
    setLanguage(value);

    localStorage.setItem(
      "aegean-language",
      value
    );
  }

  function changeCurrency(value: Currency) {
    setCurrency(value);

    localStorage.setItem(
      "velora-currency",
      value
    );

    setFilters((current) => ({
      ...current,
      minPrice: "",
      maxPrice: "",
    }));

    setAppliedFilters((current) => ({
      ...current,
      minPrice: "",
      maxPrice: "",
    }));

    setPage(1);
  }

  function submitSearch(event: FormEvent) {
    event.preventDefault();

    const invalidPrice =
      filters.minPrice !== "" &&
      filters.maxPrice !== "" &&
      Number(filters.minPrice) >
        Number(filters.maxPrice);

    const invalidArea =
      filters.minArea !== "" &&
      filters.maxArea !== "" &&
      Number(filters.minArea) >
        Number(filters.maxArea);

    if (invalidPrice || invalidArea) {
      setValidationError(true);
      return;
    }

    setValidationError(false);
    setAppliedFilters({ ...filters });
    setPage(1);
  }

  function resetFilters() {
    setFilters({ ...emptyFilters });
    setAppliedFilters({ ...emptyFilters });
    setSort("newest");
    setPage(1);
    setValidationError(false);
  }

  function goToPage(nextPage: number) {
    if (
      nextPage < 1 ||
      nextPage > (result?.totalPages || 1)
    ) {
      return;
    }

    setPage(nextPage);

    document
      .getElementById("vps-results")
      ?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
  }

  const totalPages = result?.totalPages || 0;

  const visiblePages = Array.from(
    { length: Math.min(5, totalPages) },
    (_, index) =>
      Math.max(
        1,
        Math.min(page - 2, totalPages - 4)
      ) + index
  );

  return (
    <main
      className="vps-page"
      dir={language === "ar" ? "rtl" : "ltr"}
      lang={language}
    >
      <header className="vps-header">
        <div className="vps-header-inner">
          <Link
            href={`/${language}`}
            className="vps-brand"
          >
            <img
              src="/velora-logo.png"
              alt="Velora Prime Elite"
            />
          </Link>

          <div className="vps-header-controls">
            <div className="vps-language-control">
              <Globe2 size={16} />

              <select
                value={language}
                aria-label="Language"
                onChange={(event) =>
                  changeLanguage(
                    event.target.value as Language
                  )
                }
              >
                {languages.map((item) => (
                  <option key={item} value={item}>
                    {item.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <select
              className="vps-currency-control"
              value={currency}
              aria-label="Currency"
              onChange={(event) =>
                changeCurrency(
                  event.target.value as Currency
                )
              }
            >
              {currencies.map((item) => (
                <option
                  key={item}
                  value={item}
                  disabled={
                    !!result?.rates &&
                    !result.rates[item] &&
                    item !== currency
                  }
                >
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <section className="vps-hero">
        <div className="vps-hero-inner">
          <Link
            href={`/${language}`}
            className="vps-back"
          >
            <ArrowLeft size={15} />
            {t.home}
          </Link>

          <div className="vps-eyebrow">
            {t.eyebrow}
          </div>

          <h1>{t.title}</h1>
          <p className="vps-subtitle">{t.subtitle}</p>

          <form
            className="vps-search-form"
            onSubmit={submitSearch}
          >
            <LocationSelector
  language={language}
  value={{
    ...emptyLocation,
    countryCode: filters.countryCode,
    stateCode: filters.stateCode,
    city: filters.city,
    district: filters.district,
  }}
  onChange={updateLocation}
/>
            <div className="vps-primary-filters">
              <div className="vps-location-input">
                <MapPin size={20} />

                <input
                  value={filters.search}
                  placeholder={t.location}
                  aria-label={t.location}
                  maxLength={150}
                  onChange={(event) =>
                    updateFilter(
                      "search",
                      event.target.value
                    )
                  }
                />
              </div>

              <select
                value={filters.type}
                aria-label={t.type}
                onChange={(event) =>
                  updateFilter(
                    "type",
                    event.target.value
                  )
                }
              >
                <option value="">{t.all}</option>
                <option value="Villa">{t.villa}</option>
                <option value="Apartment">
                  {t.apartment}
                </option>
              </select>

              <button
                type="button"
                className="vps-filter-toggle"
                aria-expanded={advanced}
                onClick={() =>
                  setAdvanced((current) => !current)
                }
              >
                <SlidersHorizontal size={18} />
                {t.filters}
              </button>
            </div>

            <div className="vps-price-filters">
              <input
                type="number"
                min="0"
                step="any"
                value={filters.minPrice}
                aria-label={t.minPrice}
                placeholder={`${t.minPrice} (${currency})`}
                onChange={(event) =>
                  updateFilter(
                    "minPrice",
                    event.target.value
                  )
                }
              />

              <input
                type="number"
                min="0"
                step="any"
                value={filters.maxPrice}
                aria-label={t.maxPrice}
                placeholder={`${t.maxPrice} (${currency})`}
                onChange={(event) =>
                  updateFilter(
                    "maxPrice",
                    event.target.value
                  )
                }
              />
            </div>

            {advanced && (
              <div className="vps-advanced-filters">
                <input
                  type="number"
                  min="0"
                  max="1000"
                  step="1"
                  value={filters.minBeds}
                  aria-label={t.beds}
                  placeholder={t.beds}
                  onChange={(event) =>
                    updateFilter(
                      "minBeds",
                      event.target.value
                    )
                  }
                />

                <input
                  type="number"
                  min="0"
                  step="any"
                  value={filters.minArea}
                  aria-label={t.minArea}
                  placeholder={t.minArea}
                  onChange={(event) =>
                    updateFilter(
                      "minArea",
                      event.target.value
                    )
                  }
                />

                <input
                  type="number"
                  min="0"
                  step="any"
                  value={filters.maxArea}
                  aria-label={t.maxArea}
                  placeholder={t.maxArea}
                  onChange={(event) =>
                    updateFilter(
                      "maxArea",
                      event.target.value
                    )
                  }
                />
              </div>
            )}

            {validationError && (
              <div className="vps-validation">
                {t.invalidRange}
              </div>
            )}

            <div className="vps-form-actions">
              <button
                type="button"
                className="vps-reset-button"
                onClick={resetFilters}
              >
                <RotateCcw size={16} />
                {t.reset}
              </button>

              <button
                type="submit"
                className="vps-search-button"
              >
                <Search size={19} />
                {t.search}
              </button>
            </div>
          </form>
        </div>
      </section>

      <section
        className="vps-results"
        id="vps-results"
      >
        <div className="vps-results-toolbar">
          <div
            className="vps-result-count"
            aria-live="polite"
          >
            <strong>
              {loading
                ? "..."
                : error
                  ? "—"
                  : (result?.total || 0).toLocaleString(
                      locales[language]
                    )}
            </strong>
            {" "}{t.results}
          </div>

          <select
            className="vps-sort"
            value={sort}
            aria-label={t.newest}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
          >
            <option value="newest">{t.newest}</option>
            <option value="price_asc">{t.priceAsc}</option>
            <option value="price_desc">{t.priceDesc}</option>
            <option value="area_asc">{t.areaAsc}</option>
            <option value="area_desc">{t.areaDesc}</option>
          </select>
        </div>

        {loading ? (
          <div className="vps-state">
            <LoaderCircle
              size={32}
              className="vps-spinner"
            />
            <p>{t.loading}</p>
          </div>
        ) : error ? (
          <div className="vps-state">
            <AlertCircle size={34} />
            <p>{t.error}</p>

            <button
              type="button"
              onClick={() =>
                setRetry((current) => current + 1)
              }
            >
              {t.retry}
            </button>
          </div>
        ) : !result?.properties.length ? (
          <div className="vps-state">
            <Building2 size={38} />
            <p>{t.noResults}</p>

            <button
              type="button"
              onClick={resetFilters}
            >
              {t.reset}
            </button>
          </div>
        ) : (
          <div className="vps-grid">
            {result.properties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                language={language}
              />
            ))}
          </div>
        )}

        {!loading && !error && totalPages > 1 && (
          <nav
            className="vps-pagination"
            aria-label={t.page}
          >
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => goToPage(page - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft size={20} />
            </button>

            {visiblePages.map((item) => (
              <button
                type="button"
                key={item}
                className={
                  item === page ? "active" : ""
                }
                aria-current={
                  item === page ? "page" : undefined
                }
                onClick={() => goToPage(item)}
              >
                {item}
              </button>
            ))}

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => goToPage(page + 1)}
              aria-label="Next page"
            >
              <ChevronRight size={20} />
            </button>
          </nav>
        )}

        {!loading && !error && totalPages > 0 && (
          <div className="vps-page-info">
            {t.page} {page} / {totalPages}
          </div>
        )}
      </section>

      <footer className="vps-footer">
        <img
          src="/velora-logo.png"
          alt="Velora Prime Elite"
        />
        <p>GLOBAL REAL ESTATE</p>
        <small>
          © {new Date().getFullYear()} Velora Prime Elite
        </small>
      </footer>
    </main>
  );
}
