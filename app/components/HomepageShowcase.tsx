"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pause,
  Play,
} from "lucide-react";

type ShowcaseProperty = {
  id: number;
  title: string;
  image?: string;
  city?: string;
  country?: string;
  price?: number;
  currency?: string;
};

type HomepageShowcaseProps = {
  language: string;
  properties?: ShowcaseProperty[];
  selectedCurrency?: string;
  formatPrice?: (
    price: number,
    currency: string
  ) => string;
};

const translations = {
  tr: {
    kicker: "VELORA PRIME ELITE",
    heading: "Ayrıcalıklı fırsatları keşfedin.",
    project: "ÖZEL PROJE",
    projectTitle: "Golden Life",
    projectLocation: "Antalya, Türkiye",
    projectButton: "Projeyi keşfet",
    partnership: "GLOBAL İŞ ORTAKLIĞI",
    partnershipTitle: "İlk 30 gün ücretsiz",
    partnershipLocation: "Uluslararası gayrimenkul pazarı",
    partnershipButton: "İş ortağımız olun",
    property: "GAYRİMENKUL KOLEKSİYONU",
    propertyButton: "İlanı incele",
    previous: "Önceki",
    next: "Sonraki",
    pause: "Otomatik kaydırmayı durdur",
    play: "Otomatik kaydırmayı başlat",
  },
  en: {
    kicker: "VELORA PRIME ELITE",
    heading: "Discover exclusive opportunities.",
    project: "SPECIAL PROJECT",
    projectTitle: "Golden Life",
    projectLocation: "Antalya, Türkiye",
    projectButton: "Explore project",
    partnership: "GLOBAL PARTNERSHIP",
    partnershipTitle: "First 30 days free",
    partnershipLocation: "International real estate market",
    partnershipButton: "Become a partner",
    property: "PROPERTY COLLECTION",
    propertyButton: "View property",
    previous: "Previous",
    next: "Next",
    pause: "Pause automatic scrolling",
    play: "Start automatic scrolling",
  },
  de: {
    kicker: "VELORA PRIME ELITE",
    heading: "Entdecken Sie exklusive Möglichkeiten.",
    project: "EXKLUSIVES PROJEKT",
    projectTitle: "Golden Life",
    projectLocation: "Antalya, Türkei",
    projectButton: "Projekt entdecken",
    partnership: "GLOBALE PARTNERSCHAFT",
    partnershipTitle: "Die ersten 30 Tage kostenlos",
    partnershipLocation: "Internationaler Immobilienmarkt",
    partnershipButton: "Partner werden",
    property: "IMMOBILIENKOLLEKTION",
    propertyButton: "Immobilie ansehen",
    previous: "Zurück",
    next: "Weiter",
    pause: "Automatischen Wechsel pausieren",
    play: "Automatischen Wechsel starten",
  },
  ru: {
    kicker: "VELORA PRIME ELITE",
    heading: "Откройте эксклюзивные возможности.",
    project: "ОСОБЫЙ ПРОЕКТ",
    projectTitle: "Golden Life",
    projectLocation: "Анталья, Турция",
    projectButton: "Подробнее о проекте",
    partnership: "ГЛОБАЛЬНОЕ ПАРТНЁРСТВО",
    partnershipTitle: "Первые 30 дней бесплатно",
    partnershipLocation: "Международный рынок недвижимости",
    partnershipButton: "Стать партнёром",
    property: "КОЛЛЕКЦИЯ НЕДВИЖИМОСТИ",
    propertyButton: "Посмотреть объект",
    previous: "Назад",
    next: "Далее",
    pause: "Приостановить прокрутку",
    play: "Запустить прокрутку",
  },
  ar: {
    kicker: "VELORA PRIME ELITE",
    heading: "اكتشف الفرص الحصرية.",
    project: "مشروع خاص",
    projectTitle: "Golden Life",
    projectLocation: "أنطاليا، تركيا",
    projectButton: "اكتشف المشروع",
    partnership: "شراكة عالمية",
    partnershipTitle: "أول 30 يومًا مجانًا",
    partnershipLocation: "سوق العقارات الدولي",
    partnershipButton: "كن شريكًا معنا",
    property: "مجموعة العقارات",
    propertyButton: "عرض العقار",
    previous: "السابق",
    next: "التالي",
    pause: "إيقاف التمرير التلقائي",
    play: "تشغيل التمرير التلقائي",
  },
};

export default function HomepageShowcase({
  language,
  properties = [],
  selectedCurrency = "EUR",
  formatPrice,
}: HomepageShowcaseProps) {
  const t =
    translations[
      language as keyof typeof translations
    ] ?? translations.en;

  const trackRef = useRef<HTMLDivElement>(null);

  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reducedMotion, setReducedMotion] =
    useState(false);

  const [activeIndex, setActiveIndex] = useState(0);

  const propertyCards = properties
    .filter((property) => Boolean(property.image))
    .slice(0, 6)
    .map((property) => ({
      id: `property-${property.id}`,
      category: t.property,
      title: property.title,
      location: [
        property.city,
        property.country,
      ]
        .filter(Boolean)
        .join(", "),
      image: property.image || "",
      href: `/ilan/${property.id}`,
      button: t.propertyButton,
      price:
        formatPrice &&
        Number.isFinite(Number(property.price)) &&
        Number(property.price) > 0
          ? formatPrice(
              Number(property.price),
              property.currency || "TRY"
            )
          : "",
    }));

  const cards = [
    {
      id: "golden-life",
      category: t.project,
      title: t.projectTitle,
      location: t.projectLocation,
      image:
        "/golden-life/50991BE5-186E-470A-9857-4E8F5C432CAF.png",
      href: "/projects/golden-life",
      button: t.projectButton,
      price: "",
    },
    ...propertyCards,
    {
      id: "partnership",
      category: t.partnership,
      title: t.partnershipTitle,
      location: t.partnershipLocation,
      image: "",
      href: "#packages",
      button: t.partnershipButton,
      price: "",
    },
  ];

  useEffect(() => {
    const media = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const update = () => {
      setReducedMotion(media.matches);
    };

    update();

    media.addEventListener("change", update);

    return () => {
      media.removeEventListener("change", update);
    };
  }, []);

  function move(direction: number) {
    const track = trackRef.current;

    if (!track) return;

    const firstCard =
      track.querySelector<HTMLElement>(
        ".velora-showcase-card"
      );

    if (!firstCard) return;

    const gap =
      parseFloat(
        window.getComputedStyle(track).columnGap
      ) || 0;

    const distance =
      firstCard.getBoundingClientRect().width + gap;

    const maximumScroll =
      track.scrollWidth - track.clientWidth;

    const behavior = reducedMotion
      ? "instant"
      : "smooth";

    if (maximumScroll <= 1) return;

    if (
      direction > 0 &&
      track.scrollLeft >= maximumScroll - 5
    ) {
      track.scrollTo({
        left: 0,
        behavior,
      });

      return;
    }

    if (
      direction < 0 &&
      track.scrollLeft <= 5
    ) {
      track.scrollTo({
        left: maximumScroll,
        behavior,
      });

      return;
    }

    track.scrollBy({
      left: distance * direction,
      behavior,
    });
  }

  useEffect(() => {
    if (
      paused ||
      interacting ||
      focused ||
      reducedMotion
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      if (!document.hidden) {
        move(1);
      }
    }, 5000);

    return () => window.clearInterval(interval);
  }, [
    paused,
    interacting,
    focused,
    reducedMotion,
    cards.length,
  ]);

  function updateActiveIndex() {
    const track = trackRef.current;

    if (!track) return;

    const firstCard =
      track.querySelector<HTMLElement>(
        ".velora-showcase-card"
      );

    if (!firstCard) return;

    const gap =
      parseFloat(
        window.getComputedStyle(track).columnGap
      ) || 0;

    const distance =
      firstCard.getBoundingClientRect().width + gap;

    if (distance <= 0) return;

    setActiveIndex(
      Math.min(
        cards.length - 1,
        Math.max(
          0,
          Math.round(track.scrollLeft / distance)
        )
      )
    );
  }

  return (
    <section
      className="velora-showcase"
      aria-label={t.heading}
      dir={language === "ar" ? "rtl" : "ltr"}
    >
      <div className="velora-showcase-header">
        <div>
          <div className="velora-showcase-kicker">
            {t.kicker}
          </div>

          <h2>{t.heading}</h2>
        </div>

        <div
          className="velora-showcase-controls"
          dir="ltr"
        >
          {!reducedMotion && (
            <button
              type="button"
              aria-label={paused ? t.play : t.pause}
              onClick={() => setPaused(!paused)}
            >
              {paused ? (
                <Play size={17} />
              ) : (
                <Pause size={17} />
              )}
            </button>
          )}

          <button
            type="button"
            aria-label={t.previous}
            onClick={() => move(-1)}
          >
            <ChevronLeft size={22} />
          </button>

          <button
            type="button"
            aria-label={t.next}
            onClick={() => move(1)}
          >
            <ChevronRight size={22} />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="velora-showcase-track"
        dir="ltr"
        onScroll={updateActiveIndex}
        onMouseEnter={() => setInteracting(true)}
        onMouseLeave={() => setInteracting(false)}
        onTouchStart={() => setInteracting(true)}
        onTouchEnd={() => setInteracting(false)}
        onTouchCancel={() => setInteracting(false)}
        onFocusCapture={() => setFocused(true)}
        onBlurCapture={(event) => {
          if (
            !event.currentTarget.contains(
              event.relatedTarget as Node | null
            )
          ) {
            setFocused(false);
          }
        }}
      >
        {cards.map((card) => (
          <a
            key={card.id}
            href={card.href}
            className={
              "velora-showcase-card" +
              (!card.image
                ? " velora-showcase-card-brand"
                : "")
            }
            dir={language === "ar" ? "rtl" : "ltr"}
          >
            {card.image ? (
              <img
                src={card.image}
                alt={card.title}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="velora-showcase-image"
              />
            ) : (
              <img
                src="/velora-logo.png"
                alt="Velora Prime Elite"
                loading="lazy"
                className="velora-showcase-logo"
              />
            )}

            <div className="velora-showcase-overlay" />

            <div className="velora-showcase-content">
              <span className="velora-showcase-category">
                {card.category}
              </span>

              <h3>{card.title}</h3>

              {card.location && (
                <div className="velora-showcase-location">
                  <MapPin size={14} />
                  <span>{card.location}</span>
                </div>
              )}

              {card.price && (
                <strong className="velora-showcase-price">
                  {card.price}
                </strong>
              )}

              <div className="velora-showcase-link">
                {card.button}
                <ArrowUpRight size={17} />
              </div>
            </div>
          </a>
        ))}
      </div>

      <div className="velora-showcase-footer">
        <div
          className="velora-showcase-progress"
          aria-hidden="true"
        >
          <div
            style={{
              width: `${
                ((activeIndex + 1) / cards.length) * 100
              }%`,
            }}
          />
        </div>

        <a
          className="velora-showcase-all"
          href={`/properties?lang=${encodeURIComponent(
            language
          )}&currency=${encodeURIComponent(
            selectedCurrency
          )}`}
        >
          {t.propertyButton === "İlanı incele"
            ? "Tüm ilanlar"
            : language === "de"
            ? "Alle Immobilien"
            : language === "ru"
            ? "Все объекты"
            : language === "ar"
            ? "جميع العقارات"
            : "All properties"}

          <ArrowUpRight size={16} />
        </a>
      </div>
    </section>
  );
}
