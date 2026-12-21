
"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { kvkkTexts } from "./texts";

type Language = "tr" | "en" | "de" | "ru" | "ar";

export default function KvkkPage() {
  const [language, setLanguage] =
    useState<Language>("en");

  const [ready, setReady] = useState(false);

  useEffect(() => {
    const queryLanguage = new URLSearchParams(
      window.location.search
    ).get("lang");

    const savedLanguage =
      localStorage.getItem("aegean-language");

    const candidates = [
      queryLanguage,
      savedLanguage,
      document.documentElement.lang,
      "en",
    ];

    const selected = candidates.find(
      (item) =>
        item &&
        ["tr", "en", "de", "ru", "ar"].includes(item)
    );

    setLanguage((selected || "en") as Language);
    setReady(true);
  }, []);

  const t = kvkkTexts[language];

  if (!ready) return null;

  return (
    <main
      dir={language === "ar" ? "rtl" : "ltr"}
      lang={language}
      style={{
        minHeight: "100vh",
        background: "#0b0b0b",
        color: "#dddddd",
        padding: "24px 18px 60px",
        fontFamily: "inherit",
      }}
    >
      <div
        style={{
          maxWidth: "900px",
          margin: "0 auto",
        }}
      >
        <header
          style={{
            textAlign: "center",
            padding: "25px 0",
          }}
        >
          <a href="/">
            <img
              src="/velora-logo.png"
              alt="Velora Prime Elite"
              style={{
                width: "190px",
                maxWidth: "75%",
                height: "auto",
              }}
            />
          </a>
        </header>

        <a
          href={
            language === "en"
              ? "/"
              : `/${language}`
          }
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            color: "#c9a45c",
            textDecoration: "none",
            fontSize: "13px",
            marginBottom: "24px",
          }}
        >
          <ArrowLeft
            size={16}
            style={{
              transform:
                language === "ar"
                  ? "rotate(180deg)"
                  : "none",
            }}
          />
          {t.back}
        </a>

        <article
          style={{
            background: "#111111",
            border: "1px solid #493c25",
            borderRadius: "18px",
            padding: "clamp(20px, 5vw, 45px)",
          }}
        >
          <div
            style={{
              textAlign: "center",
              marginBottom: "35px",
            }}
          >
            <ShieldCheck
              size={48}
              color="#c9a45c"
              strokeWidth={1.3}
            />

            <p
              style={{
                color: "#c9a45c",
                fontSize: "11px",
                letterSpacing: "3px",
                marginTop: "20px",
              }}
            >
              VELORA PRIME ELITE
            </p>

            <h1
              style={{
                color: "#d4af67",
                fontSize: "clamp(23px, 5vw, 34px)",
                lineHeight: 1.5,
                fontWeight: 600,
              }}
            >
              {t.title}
            </h1>

            <div
              style={{
                width: "70px",
                height: "2px",
                background: "#c9a45c",
                margin: "24px auto",
              }}
            />
          </div>

          {t.sections.map((section, index) => (
            <section
              key={index}
              style={{
                marginBottom: "28px",
                paddingBottom: "24px",
                borderBottom: "1px solid #29251d",
              }}
            >
              <h2
                style={{
                  color: "#d4af67",
                  fontSize: "19px",
                  lineHeight: 1.6,
                  marginBottom: "14px",
                }}
              >
                {index + 1}. {section.title}
              </h2>

              <div
                style={{
                  fontSize: "14px",
                  lineHeight: 1.9,
                  color: "#cccccc",
                  whiteSpace: "pre-line",
                  overflowWrap: "anywhere",
                }}
              >
                {section.content}
              </div>
            </section>
          ))}

          <div
            style={{
              textAlign: "center",
              paddingTop: "12px",
              color: "#c9a45c",
            }}
          >
            <strong
              style={{
                fontSize: "15px",
                letterSpacing: "2px",
              }}
            >
              VELORA PRIME ELITE
            </strong>

            <p
              style={{
                fontSize: "11px",
                letterSpacing: "3px",
                color: "#888888",
              }}
            >
              GLOBAL REAL ESTATE
            </p>
          </div>
        </article>

        <footer
          style={{
            textAlign: "center",
            marginTop: "30px",
            color: "#777777",
            fontSize: "12px",
          }}
        >
          © {new Date().getFullYear()} Velora Prime Elite
        </footer>
      </div>
    </main>
  );
}
