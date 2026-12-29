
"use client";

import { useEffect, useState } from "react";

type Language = "tr" | "en" | "de" | "ru" | "ar";

const STORAGE_KEY = "velora-cookie-consent";

const translations = {
  tr: {
    title: "Gizliliğiniz bizim için önemli",
    description:
      "Web sitemizin çalışması için zorunlu teknolojiler kullanıyoruz. İzninizle ziyaretçi istatistiklerini analiz ederek kullanıcı deneyimini geliştirmek istiyoruz.",
    accept: "Tümünü kabul et",
    reject: "Tümünü reddet",
    manage: "Çerez tercihlerini yönet",
    necessary: "Zorunlu çerezler",
    analytics: "Analitik çerezler",
    always: "Her zaman aktif",
    save: "Tercihlerimi kaydet",
    privacy: "Gizlilik tercihleri",
    necessaryDesc: "Web sitesinin güvenli ve doğru çalışması için gereklidir.",
    analyticsDesc: "Ziyaretçi istatistiklerini analiz etmemizi sağlar.",
  },
  en: {
    title: "Your privacy matters to us",
    description:
      "We use essential technologies to operate our website. With your permission, we would like to analyse visitor statistics to improve your experience.",
    accept: "Accept all",
    reject: "Reject all",
    manage: "Manage cookie preferences",
    necessary: "Essential cookies",
    analytics: "Analytics cookies",
    always: "Always active",
    save: "Save my preferences",
    privacy: "Privacy preferences",
    necessaryDesc: "Required for the secure and proper operation of the website.",
    analyticsDesc: "Help us analyse visitor statistics.",
  },
  de: {
    title: "Ihre Privatsphäre ist uns wichtig",
    description:
      "Wir verwenden notwendige Technologien für den Betrieb unserer Website. Mit Ihrer Einwilligung möchten wir Besucherstatistiken analysieren und Ihr Nutzererlebnis verbessern.",
    accept: "Alle akzeptieren",
    reject: "Alle ablehnen",
    manage: "Cookie-Einstellungen verwalten",
    necessary: "Notwendige Cookies",
    analytics: "Analyse-Cookies",
    always: "Immer aktiv",
    save: "Einstellungen speichern",
    privacy: "Datenschutzeinstellungen",
    necessaryDesc: "Für den sicheren und ordnungsgemäßen Betrieb der Website erforderlich.",
    analyticsDesc: "Ermöglichen die Analyse von Besucherstatistiken.",
  },
  ru: {
    title: "Ваша конфиденциальность важна для нас",
    description:
      "Мы используем необходимые технологии для работы сайта. С вашего согласия мы анализируем статистику посещений для улучшения сайта.",
    accept: "Принять все",
    reject: "Отклонить все",
    manage: "Настройки файлов cookie",
    necessary: "Необходимые файлы cookie",
    analytics: "Аналитические файлы cookie",
    always: "Всегда активны",
    save: "Сохранить настройки",
    privacy: "Настройки конфиденциальности",
    necessaryDesc: "Необходимы для безопасной работы сайта.",
    analyticsDesc: "Помогают анализировать статистику посещений.",
  },
  ar: {
    title: "خصوصيتك مهمة بالنسبة لنا",
    description:
      "نستخدم التقنيات الضرورية لتشغيل موقعنا الإلكتروني. وبموافقتك، نرغب في تحليل إحصاءات الزوار لتحسين تجربتك.",
    accept: "قبول الكل",
    reject: "رفض الكل",
    manage: "إدارة تفضيلات ملفات تعريف الارتباط",
    necessary: "ملفات تعريف الارتباط الضرورية",
    analytics: "ملفات تعريف الارتباط التحليلية",
    always: "نشطة دائماً",
    save: "حفظ التفضيلات",
    privacy: "إعدادات الخصوصية",
    necessaryDesc: "ضرورية لتشغيل الموقع بشكل آمن وصحيح.",
    analyticsDesc: "تساعدنا في تحليل إحصاءات الزوار.",
  },
};

export default function CookieConsent({
  language = "en",
}: {
  language?: string;
}) {
  const [lang, setLang] = useState<Language>("en");
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [manage, setManage] = useState(false);
  const [analytics, setAnalytics] = useState(false);

  const t = translations[lang];

  useEffect(() => {
    const updateLanguage = () => {
      const pathLanguage = window.location.pathname.split("/")[1];

      const candidates = [
        pathLanguage,
        localStorage.getItem("aegean-language"),
        document.documentElement.lang,
        language,
        "en",
      ];

      const selected = candidates.find(
        (item) =>
          item &&
          Object.prototype.hasOwnProperty.call(translations, item)
      );

      setLang((selected || "en") as Language);
    };

    updateLanguage();

    const observer = new MutationObserver(updateLanguage);

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["lang"],
    });

    const interval = window.setInterval(updateLanguage, 1000);

    
    const clearAnalytics = () => {
      document.cookie =
        "velora_analytics_consent=; Max-Age=0; Path=/; SameSite=Lax; Secure";

      localStorage.removeItem("aegean-visitor-id");
      localStorage.removeItem("analytics_consent");
    };

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const consent = stored ? JSON.parse(stored) : null;

      if (
        consent?.version === 1 &&
        typeof consent.analytics === "boolean" &&
        Number.isFinite(consent.expiresAt) &&
        consent.expiresAt > Date.now()
      ) {
        setAnalytics(consent.analytics);

        if (consent.analytics === true) {
          const remainingSeconds = Math.floor(
            (consent.expiresAt - Date.now()) / 1000
          );

          document.cookie =
            `velora_analytics_consent=v1; Max-Age=${remainingSeconds}; Path=/; SameSite=Lax; Secure`;
        } else {
          clearAnalytics();
        }

        window.dispatchEvent(
          new CustomEvent("velora-consent-changed", {
            detail: consent,
          })
        );
      } else {
        clearAnalytics();
        localStorage.removeItem(STORAGE_KEY);
        setAnalytics(false);
        setVisible(true);
      }
    } catch {
      document.cookie =
        "velora_analytics_consent=; Max-Age=0; Path=/; SameSite=Lax; Secure";

      setAnalytics(false);
      setVisible(true);
    }


    setReady(true);

    return () => {
      observer.disconnect();
      window.clearInterval(interval);
    };
  }, [language]);

  
  function saveConsent(allowAnalytics: boolean) {
    const maxAge = 180 * 24 * 60 * 60;

    const consent = {
      version: 1,
      necessary: true,
      analytics: allowAnalytics,
      timestamp: new Date().toISOString(),
      expiresAt: Date.now() + maxAge * 1000,
    };

    try {
      if (allowAnalytics) {
        document.cookie =
          `velora_analytics_consent=v1; Max-Age=${maxAge}; Path=/; SameSite=Lax; Secure`;
      } else {
        document.cookie =
          "velora_analytics_consent=; Max-Age=0; Path=/; SameSite=Lax; Secure";

        localStorage.removeItem("aegean-visitor-id");
      }

      localStorage.removeItem("analytics_consent");

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(consent)
      );
    } catch {
      document.cookie =
        "velora_analytics_consent=; Max-Age=0; Path=/; SameSite=Lax; Secure";

      setAnalytics(false);
      setVisible(true);
      return;
    }

    setAnalytics(allowAnalytics);
    setVisible(false);
    setManage(false);

    window.dispatchEvent(
      new CustomEvent("velora-consent-changed", {
        detail: consent,
      })
    );
  }


  if (!ready) return null;

  const buttonStyle = {
    padding: "12px 16px",
    border: "1px solid #c9a45c",
    borderRadius: "8px",
    fontSize: "13px",
    fontWeight: 600,
    cursor: "pointer",
    width: "100%",
  } as const;

  return (
    <>
      {visible ? (
        <section
          role="region"
          aria-label={t.title}
          dir={lang === "ar" ? "rtl" : "ltr"}
          style={{
            position: "fixed",
            bottom: "max(16px, env(safe-area-inset-bottom))",
            left: "16px",
            right: "16px",
            margin: "0 auto",
            maxWidth: "440px",
            maxHeight: "80dvh",
            overflowY: "auto",
            zIndex: 99999,
            background: "#101010",
            border: "1px solid #8d713d",
            borderRadius: "16px",
            padding: "22px",
            color: "#ffffff",
            boxShadow: "0 12px 50px rgba(0,0,0,0.55)",
            fontFamily: "inherit",
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              color: "#c9a45c",
              textAlign: "center",
              fontSize: "12px",
              letterSpacing: "2px",
              marginBottom: "16px",
              fontWeight: 600,
            }}
          >
            VELORA PRIME ELITE
          </div>

          <div
            style={{
              height: "1px",
              background: "#40351f",
              marginBottom: "18px",
            }}
          />

          <h2
            style={{
              fontSize: "20px",
              lineHeight: 1.4,
              color: "#d4af67",
              margin: "0 0 12px",
            }}
          >
            {t.title}
          </h2>

          <p
            style={{
              fontSize: "13px",
              lineHeight: 1.8,
              color: "#cccccc",
              marginBottom: "18px",
            }}
          >
            {t.description}
          </p>

          {manage && (
            <div
              style={{
                background: "#181818",
                border: "1px solid #333333",
                borderRadius: "10px",
                padding: "14px",
                marginBottom: "16px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "10px",
                  alignItems: "center",
                }}
              >
                <strong style={{ fontSize: "13px" }}>
                  {t.necessary}
                </strong>

                <span
                  style={{
                    color: "#c9a45c",
                    fontSize: "11px",
                  }}
                >
                  {t.always}
                </span>
              </div>

              <p
                style={{
                  fontSize: "12px",
                  color: "#aaaaaa",
                  lineHeight: 1.6,
                }}
              >
                {t.necessaryDesc}
              </p>

              <hr
                style={{
                  border: 0,
                  borderTop: "1px solid #333333",
                  margin: "14px 0",
                }}
              />

              <label
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "10px",
                  cursor: "pointer",
                }}
              >
                <strong style={{ fontSize: "13px" }}>
                  {t.analytics}
                </strong>

                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(event) =>
                    setAnalytics(event.target.checked)
                  }
                  style={{
                    accentColor: "#c9a45c",
                    width: "20px",
                    height: "20px",
                    cursor: "pointer",
                  }}
                />
              </label>

              <p
                style={{
                  fontSize: "12px",
                  color: "#aaaaaa",
                  lineHeight: 1.6,
                }}
              >
                {t.analyticsDesc}
              </p>
            </div>
          )}

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "9px",
            }}
          >
            <button
              type="button"
              onClick={() => saveConsent(true)}
              style={{
                ...buttonStyle,
                background: "#17140e",
                color: "#d4af67",
              }}
            >
              {t.accept}
            </button>

            <button
              type="button"
              onClick={() => saveConsent(false)}
              style={{
                ...buttonStyle,
                background: "#17140e",
                color: "#d4af67",
              }}
            >
              {t.reject}
            </button>

            <button
              type="button"
              onClick={() =>
                manage
                  ? saveConsent(analytics)
                  : setManage(true)
              }
              style={{
                ...buttonStyle,
                background: "transparent",
                color: "#cccccc",
                borderColor: "#555555",
              }}
            >
              {manage ? t.save : t.manage}
            </button>
          </div>
        </section>
      ) : (
        <button
  type="button"
  className="velora-privacy-trigger"
  aria-label={t.privacy}
  title={t.privacy}
          onClick={() => {
            setManage(true);
            setVisible(true);
          }}
          style={{
            position: "fixed",
            bottom: "max(18px, env(safe-area-inset-bottom))",
            left: "16px",
            zIndex: 9999,
            width: "42px",
            height: "42px",
            borderRadius: "50%",
            border: "1px solid #c9a45c",
            background: "#101010",
            color: "#c9a45c",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            boxShadow: "0 4px 16px rgba(0,0,0,0.3)",
          }}
        >
          <svg
            width="21"
            height="21"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
        </button>
      )}
    </>
  );
}
