
"use client";

import { useEffect, useState } from "react";

const translations = {
  en: {
    offline: "Internet connection lost",
    waiting: "Waiting for connection...",
    online: "Connection restored",
    restored: "You can continue browsing.",
  },
  tr: {
    offline: "İnternet bağlantınız kesildi",
    waiting: "Bağlantınız bekleniyor...",
    online: "Bağlantınız yeniden sağlandı",
    restored: "Kaldığınız yerden devam edebilirsiniz.",
  },
  de: {
    offline: "Internetverbindung unterbrochen",
    waiting: "Warten auf Verbindung...",
    online: "Verbindung wiederhergestellt",
    restored: "Sie können jetzt fortfahren.",
  },
  ru: {
    offline: "Интернет-соединение потеряно",
    waiting: "Ожидание подключения...",
    online: "Соединение восстановлено",
    restored: "Вы можете продолжить работу.",
  },
  ar: {
    offline: "انقطع الاتصال بالإنترنت",
    waiting: "في انتظار الاتصال...",
    online: "تم استعادة الاتصال",
    restored: "يمكنك متابعة التصفح الآن.",
  },
};

type Language = keyof typeof translations;

type Status = "hidden" | "offline" | "online";

export default function ConnectionStatus({
  language = "en",
}: {
  language?: string;
}) {
  const [status, setStatus] =
    useState<Status>("hidden");

  const [activeLanguage, setActiveLanguage] =
    useState<Language>("en");

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    let wasOffline = !navigator.onLine;

    function updateLanguage() {
      let savedLanguage = "";

      try {
        savedLanguage =
          localStorage.getItem("aegean-language") || "";
      } catch {}

      const pathLanguage =
        window.location.pathname.split("/")[1];

      const selected = [
        pathLanguage,
        savedLanguage,
        language,
        "en",
      ].find((lang) =>
        Object.prototype.hasOwnProperty.call(
          translations,
          lang
        )
      );

      setActiveLanguage(
        (selected || "en") as Language
      );
    }

    function handleOffline() {
      clearTimeout(timer);
      updateLanguage();
      wasOffline = true;
      setStatus("offline");
    }

    function handleOnline() {
      if (!wasOffline) return;

      clearTimeout(timer);
      updateLanguage();
      wasOffline = false;
      setStatus("online");

      timer = setTimeout(() => {
        setStatus("hidden");
      }, 3000);
    }

    updateLanguage();

    if (wasOffline) {
      handleOffline();
    }

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);

    return () => {
      clearTimeout(timer);
      window.removeEventListener(
        "offline",
        handleOffline
      );
      window.removeEventListener(
        "online",
        handleOnline
      );
    };
  }, [language]);

  const text = translations[activeLanguage];
  const isOffline = status === "offline";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      dir={activeLanguage === "ar" ? "rtl" : "ltr"}
      style={{
        position: "fixed",
        top: "calc(env(safe-area-inset-top, 0px) + 12px)",
        left: "50%",
        transform: "translateX(-50%)",
        width: "calc(100% - 24px)",
        maxWidth: "460px",
        zIndex: 9999,
        pointerEvents: "none",
      }}
    >
      {status !== "hidden" && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            padding: "16px 18px",
            borderRadius: "14px",
            background: "#10251d",
            border: `1px solid ${
              isOffline ? "#b99a62" : "#8ed6a5"
            }`,
            boxShadow: "0 12px 40px rgba(0,0,0,0.28)",
            color: isOffline ? "#e2c68e" : "#8ed6a5",
          }}
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={{ flexShrink: 0 }}
          >
            <path d="M2 8.5a16 16 0 0 1 20 0" />
            <path d="M5 12a11 11 0 0 1 14 0" />
            <path d="M8.5 15.5a5 5 0 0 1 7 0" />
            <circle cx="12" cy="19" r="1" />
            {isOffline && <path d="M3 3l18 18" />}
          </svg>

          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: "14px",
                fontWeight: 700,
                lineHeight: 1.4,
              }}
            >
              {isOffline ? text.offline : text.online}
            </div>

            <div
              style={{
                marginTop: "5px",
                fontSize: "12px",
                color: "#d1dcd5",
                lineHeight: 1.5,
              }}
            >
              {isOffline ? text.waiting : text.restored}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
