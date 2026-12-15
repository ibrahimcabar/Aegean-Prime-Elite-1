"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Network,
  Globe2,
  RefreshCw,
  History,
  Database,
  Link2,
  Clock,
  Inbox,
  AlertCircle,
} from "lucide-react";

import "./integration-center.css";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type IntegrationSource = {
  id: number;
  name: string;
  website_url: string | null;
  integration_type: string;
  is_active: boolean;
  auto_sync: boolean;
  sync_interval_minutes: number;
  last_sync_at: string | null;
  last_sync_status: string | null;
  imported_properties: number;
};

type SyncLog = {
  id: number;
  source_id: number;
  started_at: string;
  finished_at: string | null;
  sync_type: string;
  status: string;
  total_received: number;
  total_created: number;
  total_updated: number;
  total_unchanged: number;
  total_unpublished: number;
  total_failed: number;
};

type Summary = {
  total_sources: number;
  active_sources: number;
  automatic_sources: number;
  total_imported_properties: number;
};

type IntegrationData = {
  sources: IntegrationSource[];
  logs: SyncLog[];
  summary: Summary;
};

export default function IntegrationCenter() {
  const [data, setData] =
    useState<IntegrationData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
const [testLoading, setTestLoading] = useState(false);

const [testError, setTestError] = useState("");

const [testResult, setTestResult] = useState<{
  success: boolean;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  database_writes: number;
  tests: {
    name: string;
    passed: boolean;
  }[];
} | null>(null);
  const [previewLoading, setPreviewLoading] =
  useState(false);

const [previewError, setPreviewError] =
  useState("");

const [previewResult, setPreviewResult] =
  useState<{
    success: boolean;
    source_id: number;
    source_name: string;
    source_active: boolean;
    mode: string;
    total_received: number;
    total_valid: number;
    total_failed: number;
    total_new: number;
    total_updated: number;
    total_unchanged: number;
    database_writes: number;
    items: {
      external_id: string;
      title: string;
      property_id: number | null;
      action: "create" | "update" | "unchanged";
    }[];
  } | null>(null);
  
async function runPreviewTest(sourceId: number) {
  setPreviewLoading(true);
  setPreviewError("");
  setPreviewResult(null);

  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      throw new Error(
        "Yönetici oturumu bulunamadı."
      );
    }

    const properties = [
      {
        external_id: "velora-preview-001",
        title: "Test - Antalya Luxury Villa",
        property_type: "villa",
        country: "Türkiye",
        city: "Antalya",
        price: 450000,
        currency: "EUR",
        area_sqm: 280,
        beds: 4,
        images: [],
        source_status: "active",
      },
      {
        external_id: "velora-preview-002",
        title: "Test - Bodrum Sea View Villa",
        property_type: "villa",
        country: "Türkiye",
        city: "Bodrum",
        price: 850000,
        currency: "EUR",
        area_sqm: 350,
        beds: 5,
        images: [],
        source_status: "active",
      },
      {
        external_id: "velora-preview-003",
        title: "Test - Istanbul Residence",
        property_type: "apartment",
        country: "Türkiye",
        city: "İstanbul",
        price: 275000,
        currency: "EUR",
        area_sqm: 145,
        beds: 3,
        images: [],
        source_status: "active",
      },
      {
        external_id: "velora-preview-004",
        title: "Test - Izmir Penthouse",
        property_type: "apartment",
        country: "Türkiye",
        city: "İzmir",
        price: 390000,
        currency: "EUR",
        area_sqm: 210,
        beds: 4,
        images: [],
        source_status: "active",
      },
      {
        external_id: "velora-preview-005",
        title: "Test - Alanya Apartment",
        property_type: "apartment",
        country: "Türkiye",
        city: "Alanya",
        price: 165000,
        currency: "EUR",
        area_sqm: 110,
        beds: 2,
        images: [],
        source_status: "active",
      },
      {
        external_id: "velora-preview-invalid",
        title: "Test - Invalid Property",
        price: -1000,
        currency: "EUR",
        images: [],
      },
    ];

    const response = await fetch(
      "/api/admin-integrations-preview",
      {
        method: "POST",
        headers: {
          Authorization:
            `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
        body: JSON.stringify({
          source_id: sourceId,
          properties,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.error ||
          "Önizleme testi başarısız."
      );
    }

    setPreviewResult(result);
  } catch (err) {
    setPreviewError(
      err instanceof Error
        ? err.message
        : "Beklenmeyen önizleme hatası."
    );
  } finally {
    setPreviewLoading(false);
  }
}

  async function runEngineTest() {
  setTestLoading(true);
  setTestError("");
  setTestResult(null);

  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      throw new Error(
        "Yönetici oturumu bulunamadı."
      );
    }

    const response = await fetch(
      "/api/admin-integrations-test",
      {
        method: "GET",
        headers: {
          Authorization:
            `Bearer ${session.access_token}`,
        },
        cache: "no-store",
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error ||
          "Aktarım motoru testi başarısız."
      );
    }

    setTestResult(result);
  } catch (err) {
    setTestError(
      err instanceof Error
        ? err.message
        : "Beklenmeyen test hatası."
    );
  } finally {
    setTestLoading(false);
  }
}
  async function loadIntegrations() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error(
          "Yönetici oturumu bulunamadı."
        );
      }

      const response = await fetch(
        "/api/admin-integrations",
        {
          method: "GET",
          headers: {
            Authorization:
              `Bearer ${session.access_token}`,
          },
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error ||
            "Entegrasyon verileri alınamadı."
        );
      }

      setData(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Beklenmeyen bir hata oluştu."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadIntegrations();
  }, []);

  function formatDate(value: string | null) {
    if (!value) return "Henüz yapılmadı";

    return new Date(value).toLocaleString(
      "tr-TR",
      {
        dateStyle: "medium",
        timeStyle: "short",
      }
    );
  }

  function statusLabel(status: string) {
    const labels: Record<string, string> = {
      pending: "Belirlenmedi",
      running: "Devam ediyor",
      success: "Başarılı",
      partial: "Kısmen başarılı",
      failed: "Başarısız",
      manual: "Manuel",
      automatic: "Otomatik",
    };

    return labels[status] || status.toUpperCase();
  }

  const summary = data?.summary;

  return (
    <section className="vic-container">
      <div className="vic-header">
        <div className="vic-heading">
          <Network size={28} />

          <div>
            <h2>İlan Entegrasyonları</h2>
            <p>
              VELORA PRIME ELITE · INTEGRATION CENTER
            </p>
          </div>
        </div>

        <button
          type="button"
          className="vic-refresh"
          onClick={loadIntegrations}
          disabled={loading}
          aria-label="Verileri yenile"
        >
          <RefreshCw
            size={18}
            className={loading ? "vic-spin" : ""}
          />
        </button>
      </div>

      {error && (
        <div className="vic-error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading && !data && (
        <div className="vic-empty">
          <RefreshCw
            size={30}
            className="vic-spin"
          />
          <p>Entegrasyonlar yükleniyor...</p>
        </div>
      )}

      {data && (
        <>
          <div className="vic-stats">
            <div className="vic-stat">
              <Globe2 size={21} />
              <span>Toplam kaynak</span>
              <strong>
                {summary?.total_sources ?? 0}
              </strong>
            </div>

            <div className="vic-stat">
              <Link2 size={21} />
              <span>Aktif bağlantı</span>
              <strong>
                {summary?.active_sources ?? 0}
              </strong>
            </div>

            <div className="vic-stat">
              <Database size={21} />
              <span>Aktarılan ilan</span>
              <strong>
                {summary?.total_imported_properties ?? 0}
              </strong>
            </div>

            <div className="vic-stat">
              <Clock size={21} />
              <span>Otomatik aktarım</span>
              <strong>
                {summary?.automatic_sources ?? 0}
              </strong>
            </div>
          </div>

          <div className="vic-section-title">
            <Globe2 size={20} />
            <h3>Entegrasyon kaynakları</h3>
          </div>

          {data.sources.length === 0 && (
            <div className="vic-empty">
              <Inbox size={32} />
              <p>Henüz kaynak eklenmedi.</p>
            </div>
          )}

          <div className="vic-sources">
            {data.sources.map((source) => (
              <article
                className="vic-source"
                key={source.id}
              >
                <div className="vic-source-header">
                  <div className="vic-source-icon">
                    <Globe2 size={26} />
                  </div>

                  <div className="vic-source-name">
                    <h3>{source.name}</h3>
                    <p>{source.website_url || "—"}</p>
                  </div>

                  <span
                    className={
                      source.is_active
                        ? "vic-badge vic-active"
                        : "vic-badge vic-pending"
                    }
                  >
                    {source.is_active
                      ? "Aktif"
                      : "Beklemede"}
                  </span>
                </div>

                <div className="vic-details">
                  <div>
                    <span>Bağlantı türü</span>
                    <strong>
                      {statusLabel(
                        source.integration_type
                      )}
                    </strong>
                  </div>

                  <div>
                    <span>Aktarılan ilan</span>
                    <strong>
                      {source.imported_properties}
                    </strong>
                  </div>

                  <div>
                    <span>Güncelleme aralığı</span>
                    <strong>
                      {source.sync_interval_minutes}
                      {" dakika"}
                    </strong>
                  </div>

                  <div>
                    <span>Otomatik aktarım</span>
                    <strong>
                      {source.auto_sync
                        ? "Açık"
                        : "Kapalı"}
                    </strong>
                  </div>

                  <div>
                    <span>Son senkronizasyon</span>
                    <strong>
                      {formatDate(
                        source.last_sync_at
                      )}
                    </strong>
                  </div>

                  <div>
                    <span>Son işlem durumu</span>
                    <strong>
                      {source.last_sync_status
                        ? statusLabel(
                            source.last_sync_status
                          )
                        : "—"}
                    </strong>
                  </div>
                </div>

                <button
                  type="button"
                  className="vic-sync-button"
                  disabled
                >
                  <RefreshCw size={17} />
                  Şimdi senkronize et
                </button>

<section className="integration-engine-test">
  <div className="integration-test-header">
    <h3>İlan Aktarım Önizlemesi</h3>
    <p>Velora Import Preview 1.0</p>
  </div>

  <p>
    Örnek ilanları veritabanına kaydetmeden
    analiz edin.
  </p>

  <button
    type="button"
    className="integration-test-button"
    onClick={() => runPreviewTest(source.id)}
    disabled={previewLoading}
  >
    {previewLoading
      ? "Önizleme hazırlanıyor..."
      : "Önizleme Testini Başlat"}
  </button>

  {previewError && (
    <div className="integration-test-error">
      {previewError}
    </div>
  )}

  {previewResult &&
    previewResult.source_id === source.id && (
      <div className="integration-test-results">
        <div className="integration-test-summary">
          <div>
            <strong>
              {previewResult.total_received}
            </strong>
            <span>Alınan İlan</span>
          </div>

          <div>
            <strong style={{ color: "#4ade80" }}>
              {previewResult.total_valid}
            </strong>
            <span>Geçerli</span>
          </div>

          <div>
            <strong style={{ color: "#4ade80" }}>
              {previewResult.total_new}
            </strong>
            <span>Yeni İlan</span>
          </div>

          <div>
            <strong style={{ color: "#d4af37" }}>
              {previewResult.total_updated}
            </strong>
            <span>Güncellenecek</span>
          </div>

          <div>
            <strong>
              {previewResult.total_unchanged}
            </strong>
            <span>Değişmeyen</span>
          </div>

          <div>
            <strong style={{ color: "#f87171" }}>
              {previewResult.total_failed}
            </strong>
            <span>Hatalı</span>
          </div>
        </div>

        {previewResult.items.map((item) => (
          <div
            key={item.external_id}
            className="integration-test-row"
          >
            <span>{item.title}</span>

            <strong
              style={{
                color:
                  item.action === "create"
                    ? "#4ade80"
                    : item.action === "update"
                    ? "#d4af37"
                    : "#cccccc",
              }}
            >
              {item.action === "create"
                ? "Yeni"
                : item.action === "update"
                ? "Güncelle"
                : "Değişmedi"}
            </strong>
          </div>
        ))}

        <div className="integration-test-footer">
          Veritabanına yazılan kayıt:{" "}
          {previewResult.database_writes}
        </div>
      </div>
    )}
</section>

                <p className="vic-source-note">
                  {source.is_active
                    ? "Aktarım motoru henüz hazır değil."
                    : "Bağlantı bilgileri bekleniyor."}
                </p>
              </article>
            ))}
          </div>
<section className="integration-engine-test">
  <div className="integration-test-header">
    <h3>Aktarım Motoru Testi</h3>
    <p>Velora Import Engine 1.0</p>
  </div>

  <p>
    Aktarım motorunun veri doğrulama ve
    değişiklik algılama sistemlerini test edin.
    Gerçek ilanlar değiştirilmez.
  </p>

  <button
    type="button"
    className="integration-test-button"
    onClick={runEngineTest}
    disabled={testLoading}
  >
    {testLoading
      ? "Testler çalıştırılıyor..."
      : "Aktarım Motorunu Test Et"}
  </button>

  {testError && (
    <div className="integration-test-error">
      {testError}
    </div>
  )}

  {testResult && (
    <div className="integration-test-results">
      <div className="integration-test-summary">
        <div>
          <strong>{testResult.total_tests}</strong>
          <span>Toplam Test</span>
        </div>

        <div>
          <strong>{testResult.passed_tests}</strong>
          <span>Başarılı</span>
        </div>

        <div>
          <strong>{testResult.failed_tests}</strong>
          <span>Başarısız</span>
        </div>
      </div>

      {testResult.tests.map((test) => (
        <div
          key={test.name}
          className="integration-test-row"
        >
          <span>{test.name}</span>

          <strong
            style={{
              color: test.passed
                ? "#4ade80"
                : "#f87171",
            }}
          >
            {test.passed
              ? "✓ Başarılı"
              : "✕ Başarısız"}
          </strong>
        </div>
      ))}

      <div className="integration-test-footer">
        Veritabanına yazılan kayıt:{" "}
        {testResult.database_writes}
      </div>
    </div>
  )}
</section>
          <div className="vic-section-title">
            <History size={20} />
            <h3>Aktarım geçmişi</h3>
          </div>

          {data.logs.length === 0 ? (
            <div className="vic-empty">
              <Inbox size={36} />
              <h4>Henüz aktarım yapılmadı</h4>
              <p>
                Aktarım işlemleri burada
                görüntülenecek.
              </p>
            </div>
          ) : (
            <div className="vic-logs">
              {data.logs.map((log) => (
                <article
                  className="vic-log"
                  key={log.id}
                >
                  <div className="vic-log-header">
                    <strong>
                      {data.sources.find(
                        (source) =>
                          source.id === log.source_id
                      )?.name ||
                        `Kaynak #${log.source_id}`}
                    </strong>

                    <span className="vic-badge">
                      {statusLabel(log.status)}
                    </span>
                  </div>

                  <p>
                    {formatDate(log.started_at)}
                    {" · "}
                    {statusLabel(log.sync_type)}
                  </p>

                  <div className="vic-log-stats">
                    <span>
                      Alınan: {log.total_received}
                    </span>
                    <span>
                      Eklenen: {log.total_created}
                    </span>
                    <span>
                      Güncellenen: {log.total_updated}
                    </span>
                    <span>
                      Değişmeyen: {log.total_unchanged}
                    </span>
                    <span>
                      Kaldırılan: {log.total_unpublished}
                    </span>
                    <span>
                      Hatalı: {log.total_failed}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="vic-footer">
            VELORA PRIME ELITE
            <span>Integration Engine 1.0</span>
          </div>
        </>
      )}
    </section>
  );
}
