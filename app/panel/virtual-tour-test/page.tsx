"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

const TEST_USER =
  "25befdaa-579c-48f9-a1f0-36a0f4baffa9";

const PROPERTY_ID = 34;
const TOUR_ID = 8;
const BUCKET = "property-virtual-tours";
const URL_DURATION = 60;

export default function VirtualTourTestPage() {
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [sceneTitle, setSceneTitle] = useState("");
  const [imageLoaded, setImageLoaded] = useState(false);
  const [expiresAt, setExpiresAt] = useState(0);
  const [remaining, setRemaining] = useState(0);
const [lastSignedUrl, setLastSignedUrl] = useState("");
const [serverTest, setServerTest] = useState("");
const [serverTesting, setServerTesting] = useState(false);
  useEffect(() => {
    async function checkUser() {
      try {
        const { data, error } =
          await supabase.auth.getUser();

        setAuthorized(
          !error && data.user?.id === TEST_USER
        );
      } catch {
        setAuthorized(false);
      } finally {
        setChecking(false);
      }
    }

    checkUser();
  }, []);

  useEffect(() => {
    if (!expiresAt) return;

    function updateTimer() {
      const seconds = Math.max(
        0,
        Math.ceil((expiresAt - Date.now()) / 1000)
      );

      setRemaining(seconds);

      if (seconds === 0) {
        setImageUrl("");
        setImageLoaded(false);
        setMessage("İmzalı bağlantının süresi doldu.");
      }
    }

    updateTimer();

    const timer = window.setInterval(updateTimer, 1000);

    return () => window.clearInterval(timer);
  }, [expiresAt]);

  async function verifyUser() {
    const { data, error } =
      await supabase.auth.getUser();

    if (error || data.user?.id !== TEST_USER) {
      throw new Error("Yetkisiz kullanıcı.");
    }
  }

  async function viewScene(
    sceneId: number,
    title: string
  ) {
    setBusy(true);
    setMessage("");
    setImageUrl("");
    setImageLoaded(false);
    setExpiresAt(0);
    setRemaining(0);
    setSceneTitle(title);

    try {
      await verifyUser();

      const {
        data: imagePath,
        error: pathError,
      } = await supabase.rpc(
        "get_virtual_tour_scene_image_path",
        {
          p_scene_id: sceneId,
        }
      );

      if (pathError) throw pathError;

      if (
        typeof imagePath !== "string" ||
        !imagePath.startsWith(
          `${PROPERTY_ID}/${TOUR_ID}/`
        )
      ) {
        throw new Error("Geçersiz fotoğraf yolu.");
      }

      const requestedAt = Date.now();

      const {
        data: signedData,
        error: signedError,
      } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(imagePath, URL_DURATION);

      if (signedError) throw signedError;

      if (!signedData?.signedUrl) {
        throw new Error(
          "İmzalı bağlantı oluşturulamadı."
        );
      }

      setExpiresAt(
        requestedAt + URL_DURATION * 1000
      );

      setImageUrl(signedData.signedUrl);
setLastSignedUrl(signedData.signedUrl);
setServerTest("");
      setMessage(
        "İmzalı bağlantı başarıyla oluşturuldu."
      );
    } catch (error) {
      setMessage(
        (error as { message?: string }).message ||
          "Fotoğraf görüntülenemedi."
      );
    } finally {
      setBusy(false);
    }
  }

  if (checking) {
    return <p>Yetki kontrol ediliyor...</p>;
  }

  if (!authorized) {
    return (
      <p>Bu test ekranına erişim yetkiniz yok.</p>
    );
  }

  return (
    <main
      style={{
        maxWidth: 700,
        margin: "40px auto",
        padding: 24,
        background: "#101010",
        color: "#ffffff",
        borderRadius: 16,
        border: "1px solid #b99a55",
        overflowWrap: "anywhere",
      }}
    >
      <h1 style={{ color: "#d4af37" }}>
        Velora 360° Test
      </h1>

      <p>Test ilanı: {PROPERTY_ID}</p>
      <p>Tur ID: {TOUR_ID}</p>

      <h2>Güvenli fotoğraf görüntüleme</h2>

      <button
        disabled={busy}
        onClick={() => viewScene(1, "Salon")}
        style={{
          padding: 14,
          margin: "8px 0",
          width: "100%",
          background: "#d4af37",
          color: "#101010",
          border: "none",
          borderRadius: 8,
          fontWeight: 600,
        }}
      >
        Salon fotoğrafını görüntüle
      </button>

      <button
        disabled={busy}
        onClick={() => viewScene(2, "Mutfak")}
        style={{
          padding: 14,
          margin: "8px 0",
          width: "100%",
          background: "#d4af37",
          color: "#101010",
          border: "none",
          borderRadius: 8,
          fontWeight: 600,
        }}
      >
        Mutfak fotoğrafını görüntüle
      </button>

      {busy && (
        <p>Güvenli bağlantı oluşturuluyor...</p>
      )}

      {message && <p>{message}</p>}
{lastSignedUrl && remaining === 0 && !busy && (
  <div style={{ marginTop: 20 }}>
    <button
      disabled={serverTesting}
      onClick={async () => {
        setServerTesting(true);
        setServerTest("Sunucu kontrol ediliyor...");

        try {
          await verifyUser();

          const response = await fetch(lastSignedUrl, {
            method: "GET",
            cache: "no-store",
            credentials: "omit",
          });

          if ([400, 401, 403].includes(response.status)) {
            setServerTest(
              `BAŞARILI: Eski bağlantı reddedildi. HTTP ${response.status}`
            );
          } else if (response.ok) {
            setServerTest(
              `UYARI: Eski bağlantı hâlâ çalışıyor. HTTP ${response.status}`
            );
          } else {
            setServerTest(
              `BELİRSİZ SONUÇ: HTTP ${response.status}`
            );
          }
        } catch {
          setServerTest(
            "Test doğrulanamadı. Ağ veya bağlantı hatası."
          );
        } finally {
          setServerTesting(false);
        }
      }}
      style={{
        padding: 14,
        width: "100%",
        background: "#d4af37",
        color: "#101010",
        border: "none",
        borderRadius: 8,
        fontWeight: 600,
      }}
    >
      {serverTesting
        ? "Kontrol ediliyor..."
        : "Süresi dolan bağlantıyı test et"}
    </button>

    {serverTest && <p>{serverTest}</p>}
  </div>
)}
      {imageUrl && (
        <section style={{ marginTop: 24 }}>
          <h2 style={{ color: "#d4af37" }}>
            {sceneTitle}
          </h2>

          <p>
            Bağlantının kalan süresi: {remaining} saniye
          </p>

          <img
            key={imageUrl}
            src={imageUrl}
            alt={sceneTitle}
            onLoad={() => {
              setImageLoaded(true);
              setMessage(
                "Fotoğraf başarıyla görüntülendi."
              );
            }}
            onError={() => {
              setImageLoaded(false);
              setMessage(
                "Fotoğraf yüklenirken hata oluştu."
              );
            }}
            style={{
              width: "100%",
              height: "auto",
              borderRadius: 12,
              border: "1px solid #b99a55",
            }}
          />

          {imageLoaded && (
            <p style={{ color: "#4ade80" }}>
              ✓ Gerçek fotoğraf erişimi başarılı.
            </p>
          )}
        </section>
      )}
    </main>
  );
}
