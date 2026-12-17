"use client";

import { useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

export default function SecurityTestPage() {
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  async function runTest() {
    setLoading(true);
    setResult("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setResult("Oturum bulunamadı. Önce giriş yap.");
        return;
      }

      const response = await fetch(
        "/api/admin-homepage-showcase?mode=search&page=1",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          cache: "no-store",
        }
      );

      if (response.status === 403) {
        setResult(
          "BAŞARILI — HTTP 403: Yönetici erişimi engellendi."
        );
      } else if (response.status === 200) {
        setResult(
          "HTTP 200: Erişim sağlandı. Hesap yetkisini kontrol et."
        );
      } else {
        setResult(
          `HTTP ${response.status}: Sonuç incelenmeli.`
        );
      }
    } catch {
      setResult("Test sırasında bağlantı hatası oluştu.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#18382c",
        color: "#ffffff",
        padding: "40px 20px",
        textAlign: "center",
      }}
    >
      <h1 style={{ color: "#d6bd88" }}>
        Velora Security Test
      </h1>

      <p>Yönetici API erişim kontrolü</p>

      <button
        onClick={runTest}
        disabled={loading}
        style={{
          background: "#d6bd88",
          color: "#18382c",
          border: "none",
          borderRadius: "12px",
          padding: "16px 24px",
          fontWeight: 700,
          marginTop: "20px",
        }}
      >
        {loading ? "Test ediliyor..." : "Güvenlik Testini Başlat"}
      </button>

      {result && (
        <div
          style={{
            marginTop: "24px",
            padding: "20px",
            border: "1px solid #d6bd88",
            borderRadius: "12px",
          }}
        >
          {result}
        </div>
      )}
    </main>
  );
}
