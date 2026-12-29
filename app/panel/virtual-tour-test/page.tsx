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

export default function VirtualTourTestPage() {
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [tourId, setTourId] = useState<number | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [imagePath, setImagePath] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function checkUser() {
      try {
        const { data, error } =
          await supabase.auth.getUser();

        setAuthorized(
          !error && data.user?.id === TEST_USER
        );
      } finally {
        setChecking(false);
      }
    }

    checkUser();
  }, []);

  async function verifyUser() {
    const { data, error } =
      await supabase.auth.getUser();

    if (error || data.user?.id !== TEST_USER) {
      throw new Error("Yetkisiz kullanıcı.");
    }
  }

  async function createTour() {
    setBusy(true);
    setMessage("");

    try {
      await verifyUser();

      const { data: existing, error: readError } =
        await supabase
          .from("property_virtual_tours")
          .select("id, status, title")
          .eq("property_id", PROPERTY_ID)
          .maybeSingle();

      if (readError) throw readError;

      if (existing) {
        if (
          existing.status !== "draft" ||
          existing.title !== "VELORA 360 LIVE TEST"
        ) {
          throw new Error("Mevcut tur test için uygun değil.");
        }

        setTourId(Number(existing.id));
        setMessage("Mevcut test turu bulundu.");
        return;
      }

      const { data, error } = await supabase.rpc(
        "create_property_virtual_tour",
        {
          p_property_id: PROPERTY_ID,
          p_title: "VELORA 360 LIVE TEST",
        }
      );

      if (error) throw error;

      setTourId(Number(data));
      setMessage("Test turu oluşturuldu.");
    } catch (error) {
      setMessage(
        (error as { message?: string }).message ||
          "İşlem başarısız."
      );
    } finally {
      setBusy(false);
    }
  }

  async function uploadImage() {
    if (!tourId || !file) return;

    setBusy(true);
    setMessage("");

    try {
      await verifyUser();

      if (
        !["image/jpeg", "image/webp"].includes(file.type)
      ) {
        throw new Error("Sadece JPEG veya WebP yüklenebilir.");
      }

      if (file.size > 10 * 1024 * 1024) {
        throw new Error("Fotoğraf en fazla 10 MB olabilir.");
      }

      const extension =
        file.type === "image/webp" ? "webp" : "jpg";

      const path =
        `${PROPERTY_ID}/${tourId}/` +
        `${crypto.randomUUID()}.${extension}`;

      const { error } = await supabase.storage
        .from("property-virtual-tours")
        .upload(path, file, {
          contentType: file.type,
          upsert: false,
        });

      if (error) throw error;

      setImagePath(path);
      setMessage("Fotoğraf başarıyla yüklendi.");
    } catch (error) {
      setMessage(
        (error as { message?: string }).message ||
          "Yükleme başarısız."
      );
    } finally {
      setBusy(false);
    }
  }

  if (checking) {
    return <p>Yetki kontrol ediliyor...</p>;
  }

  if (!authorized) {
    return <p>Bu test ekranına erişim yetkiniz yok.</p>;
  }

  return (
    <main
      style={{
        maxWidth: 600,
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

      <button
        disabled={busy || tourId !== null}
        onClick={createTour}
        style={{ padding: 12, margin: "16px 0" }}
      >
        Test turu oluştur
      </button>

      {tourId !== null && (
        <>
          <p>Tur ID: {tourId}</p>

          <input
            type="file"
            accept="image/jpeg,image/webp"
            disabled={busy || !!imagePath}
            onChange={(event) =>
              setFile(event.target.files?.[0] || null)
            }
          />

          <button
            disabled={busy || !file || !!imagePath}
            onClick={uploadImage}
            style={{
              display: "block",
              padding: 12,
              margin: "16px 0",
            }}
          >
            Fotoğraf yükle
          </button>
        </>
      )}

      {busy && <p>İşlem devam ediyor...</p>}

      {message && <p>{message}</p>}

      {imagePath && (
        <div>
          <strong>Fotoğraf yolu:</strong>
          <p>{imagePath}</p>
        </div>
      )}
    </main>
  );
}
