"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";
import "./property-inquiries.css";
import {
  Users,
  MessageSquare,
  CalendarDays,
  CheckCircle2,
  Search,
  RefreshCw,
  Mail,
  Phone,
  Building2,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Save,
  Clock3,
  AlertCircle,
  Handshake,
  XCircle,
} from "lucide-react";

import "./property-inquiries.css";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

const API = "/api/admin-property-inquiries";

const STATUS_LABELS = {
  new: "Yeni Talep",
  contacted: "İletişim Kuruldu",
  viewing_scheduled: "Randevu Planlandı",
  negotiation: "Pazarlık Aşamasında",
  completed: "Tamamlandı",
  closed: "Kapatıldı",
} as const;

type InquiryStatus = keyof typeof STATUS_LABELS;

const STATUSES = Object.keys(
  STATUS_LABELS
) as InquiryStatus[];

const TYPE_LABELS: Record<string, string> = {
  information: "Bilgi Talebi",
  viewing: "Gayrimenkul Görme Talebi",
  purchase: "Satın Alma Talebi",
};

const LANGUAGE_LABELS: Record<string, string> = {
  en: "İngilizce",
  tr: "Türkçe",
  de: "Almanca",
  ru: "Rusça",
  ar: "Arapça",
};

type Inquiry = {
  id: number | string;
  created_at: string;
  updated_at: string | null;
  property_id: number | string;
  property_title: string;
  property_price: number | null;
  property_currency: string | null;
  partner_id: string | null;
  full_name: string;
  email: string | null;
  phone: string | null;
  message: string;
  language: string;
  inquiry_type: string;
  status: InquiryStatus;
  privacy_acknowledged: boolean;
  follow_up_date: string | null;
};

type Statistics = Record<InquiryStatus, number> & {
  total: number;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
};

type Draft = {
  status: InquiryStatus;
  follow_up_date: string;
};

const EMPTY_STATS: Statistics = {
  total: 0,
  new: 0,
  contacted: 0,
  viewing_scheduled: 0,
  negotiation: 0,
  completed: 0,
  closed: 0,
};

function formatDate(value: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("tr-TR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatPrice(
  price: number | null,
  currency: string | null
) {
  if (price === null) return "Fiyat belirtilmemiş";

  return `${Number(price).toLocaleString("tr-TR")} ${
    currency || ""
  }`.trim();
}

function createDraft(inquiry: Inquiry): Draft {
  return {
    status: inquiry.status,
    follow_up_date:
      inquiry.follow_up_date?.slice(0, 10) || "",
  };
}

async function getToken() {
  const { data, error } =
    await supabase.auth.getSession();

  if (error || !data.session?.access_token) {
    throw new Error(
      "Oturumunuz sona erdi. Lütfen tekrar giriş yapın."
    );
  }

  return data.session.access_token;
}

function getErrorMessage(
  status: number,
  code?: string
) {
  if (status === 401) {
    return "Oturumunuz sona erdi. Lütfen tekrar giriş yapın.";
  }

  if (status === 403) {
    return "Bu bölüme erişim yetkiniz bulunmuyor.";
  }

  if (status === 404) {
    return "Müşteri talebi bulunamadı.";
  }

  if (code === "INVALID_FOLLOW_UP_DATE") {
    return "Lütfen geçerli bir takip tarihi seçin.";
  }

  if (code === "INVALID_STATUS") {
    return "Lütfen geçerli bir talep durumu seçin.";
  }

  return "İşlem tamamlanamadı. Lütfen tekrar deneyin.";
}

export default function PropertyInquiries() {
  const [inquiries, setInquiries] = useState<
    Inquiry[]
  >([]);

  const [statistics, setStatistics] =
    useState<Statistics>(EMPTY_STATS);

  const [pagination, setPagination] =
    useState<Pagination>({
      page: 1,
      limit: 50,
      total: 0,
      total_pages: 0,
    });

  const [drafts, setDrafts] = useState<
    Record<string, Draft>
  >({});

  const [page, setPage] = useState(1);

  const [statusFilter, setStatusFilter] =
    useState("all");

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);

  const [savingId, setSavingId] = useState<
    string | null
  >(null);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadInquiries() {
      setLoading(true);
      setError("");

      try {
        const token = await getToken();

        const params = new URLSearchParams({
          page: String(page),
          limit: "50",
          status: statusFilter,
        });

        const response = await fetch(
          `${API}?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            getErrorMessage(
              response.status,
              result.error
            )
          );
        }

        if (controller.signal.aborted) return;

        const rows: Inquiry[] =
          result.inquiries || [];

        const nextDrafts: Record<
          string,
          Draft
        > = {};

        rows.forEach((inquiry) => {
          nextDrafts[String(inquiry.id)] =
            createDraft(inquiry);
        });

        setInquiries(rows);
        setStatistics(result.statistics);
        setPagination(result.pagination);
        setDrafts(nextDrafts);
      } catch (err) {
        if (controller.signal.aborted) return;

        setInquiries([]);
        setDrafts({});
        setStatistics(EMPTY_STATS);

        setError(
          err instanceof Error
            ? err.message
            : "Müşteri talepleri yüklenemedi."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadInquiries();

    return () => controller.abort();
  }, [page, statusFilter, refreshKey]);

  const refresh = useCallback(() => {
    setRefreshKey((previous) => previous + 1);
  }, []);

  function changeFilter(value: string) {
    if (savingId !== null || loading) return;

    setSuccess("");
    setPage(1);
    setStatusFilter(value);
  }

  function updateDraft(
    inquiry: Inquiry,
    changes: Partial<Draft>
  ) {
    const id = String(inquiry.id);

    setDrafts((previous) => ({
      ...previous,
      [id]: {
        ...(previous[id] || createDraft(inquiry)),
        ...changes,
      },
    }));
  }

  async function saveInquiry(inquiry: Inquiry) {
    if (savingId !== null || loading) return;

    const id = String(inquiry.id);
    const draft = drafts[id];

    if (!draft) return;

    setSavingId(id);
    setError("");
    setSuccess("");

    try {
      const token = await getToken();

      const response = await fetch(API, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id,
          status: draft.status,
          follow_up_date:
            draft.follow_up_date || null,
        }),
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          getErrorMessage(
            response.status,
            result.error
          )
        );
      }

      setSuccess(
        `#${id} numaralı talep başarıyla güncellendi.`
      );

      setPage(1);
      refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Müşteri talebi güncellenemedi."
      );
    } finally {
      setSavingId(null);
    }
  }

  const filteredInquiries = inquiries.filter(
    (inquiry) => {
      const query = search
        .trim()
        .toLocaleLowerCase("tr-TR");

      if (!query) return true;

      return [
        inquiry.id,
        inquiry.full_name,
        inquiry.email,
        inquiry.phone,
        inquiry.property_id,
        inquiry.property_title,
        inquiry.message,
        inquiry.language,
        LANGUAGE_LABELS[inquiry.language],
        inquiry.inquiry_type,
        TYPE_LABELS[inquiry.inquiry_type],
        STATUS_LABELS[inquiry.status],
      ]
        .join(" ")
        .toLocaleLowerCase("tr-TR")
        .includes(query);
    }
  );

  const statCards = [
    {
      label: "Toplam Talep",
      value: statistics.total,
      icon: Users,
      color: "#c5a46d",
      filter: "all",
    },
    {
      label: "Yeni Talepler",
      value: statistics.new,
      icon: MessageSquare,
      color: "#f5cc79",
      filter: "new",
    },
    {
      label: "İletişim Kurulan",
      value: statistics.contacted,
      icon: Phone,
      color: "#9ac5ff",
      filter: "contacted",
    },
    {
      label: "Planlanan Randevular",
      value: statistics.viewing_scheduled,
      icon: CalendarDays,
      color: "#bca6f5",
      filter: "viewing_scheduled",
    },
    {
      label: "Pazarlık Aşamasında",
      value: statistics.negotiation,
      icon: Handshake,
      color: "#f0b58b",
      filter: "negotiation",
    },
    {
      label: "Tamamlanan",
      value: statistics.completed,
      icon: CheckCircle2,
      color: "#79e4ac",
      filter: "completed",
    },
    {
      label: "Kapatılan",
      value: statistics.closed,
      icon: XCircle,
      color: "#a5a5a5",
      filter: "closed",
    },
  ];

  return (
    <section className="vpi-crm" lang="tr">
      <div className="vpi-header">
        <div>
          <div className="vpi-eyebrow">
            VELORA PRIME ELITE · CRM
          </div>

          <h2>Müşteri Talepleri</h2>

          <p>
            Uluslararası müşteri ilişkilerinizi
            tek merkezden yönetin.
          </p>
        </div>

        <button
          type="button"
          className="vpi-button vpi-outline"
          disabled={loading || savingId !== null}
          onClick={() => {
            setSuccess("");
            refresh();
          }}
        >
          <RefreshCw size={17} />
          Yenile
        </button>
      </div>

      <div className="vpi-stats">
        {statCards.map((stat) => {
          const Icon = stat.icon;

          return (
            <button
              type="button"
              key={stat.filter}
              disabled={
                loading || savingId !== null
              }
              className={`vpi-stat ${
                statusFilter === stat.filter
                  ? "selected"
                  : ""
              }`}
              onClick={() =>
                changeFilter(stat.filter)
              }
            >
              <Icon
                size={22}
                color={stat.color}
              />

              <strong>
                {loading || error
                  ? "—"
                  : stat.value}
              </strong>

              <span>{stat.label}</span>
            </button>
          );
        })}
      </div>

      <div className="vpi-toolbar">
        <div className="vpi-search">
          <Search size={18} />

          <input
            type="search"
            placeholder="Bu sayfada müşteri ara..."
            aria-label="Bu sayfadaki talepleri ara"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>

        <select
          aria-label="Talep durumuna göre filtrele"
          className="vpi-select"
          value={statusFilter}
          disabled={loading || savingId !== null}
          onChange={(event) =>
            changeFilter(event.target.value)
          }
        >
          <option value="all">
            Tüm Durumlar
          </option>

          {STATUSES.map((status) => (
            <option
              key={status}
              value={status}
            >
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div
          className="vpi-alert vpi-error"
          role="alert"
        >
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div
          className="vpi-alert vpi-success"
          role="status"
        >
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}

      {loading ? (
        <div className="vpi-empty">
          <RefreshCw
            size={30}
            className="vpi-spin"
          />
          <h3>Müşteri talepleri yükleniyor...</h3>
        </div>
      ) : filteredInquiries.length === 0 ? (
        <div className="vpi-empty">
          <MessageSquare size={40} />

          <h3>
            {error
              ? "Talepler yüklenemedi"
              : "Müşteri Talebi Bulunamadı"}
          </h3>

          <p>
            {search
              ? "Bu sayfada aramanıza uygun talep bulunamadı."
              : "Müşteri talepleri burada görüntülenecektir."}
          </p>
        </div>
      ) : (
        <div className="vpi-list">
          {filteredInquiries.map((inquiry) => {
            const id = String(inquiry.id);

            const draft =
              drafts[id] || createDraft(inquiry);

            const changed =
              draft.status !== inquiry.status ||
              draft.follow_up_date !==
                (inquiry.follow_up_date?.slice(
                  0,
                  10
                ) || "");

            const busy = savingId !== null;

            return (
              <article
                className="vpi-inquiry"
                key={id}
              >
                <div className="vpi-inquiry-header">
                  <div>
                    <div className="vpi-eyebrow">
                      TALEP #{id}
                    </div>

                    <h3>{inquiry.full_name}</h3>

                    <p>
                      {TYPE_LABELS[
                        inquiry.inquiry_type
                      ] || inquiry.inquiry_type}
                    </p>
                  </div>

                  <span
                    className={`vpi-status ${inquiry.status}`}
                  >
                    {STATUS_LABELS[inquiry.status]}
                  </span>
                </div>

                <div className="vpi-property">
                  <Building2 size={22} />

                  <div>
                    <span>
                      GAYRİMENKUL #{inquiry.property_id}
                    </span>

                    <strong>
                      {inquiry.property_title}
                    </strong>

                    <p>
                      {formatPrice(
                        inquiry.property_price,
                        inquiry.property_currency
                      )}
                    </p>
                  </div>

                  <a
                    href={`/ilan/${encodeURIComponent(
                      String(inquiry.property_id)
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Gayrimenkulü görüntüle"
                  >
                    <ArrowUpRight size={20} />
                  </a>
                </div>

                <div className="vpi-contact">
                  <div>
                    <Mail size={17} />

                    <span>
                      {inquiry.email ||
                        "E-posta belirtilmemiş"}
                    </span>
                  </div>

                  <div>
                    <Phone size={17} />

                    <span>
                      {inquiry.phone ||
                        "Telefon belirtilmemiş"}
                    </span>
                  </div>

                  <div>
                    <Clock3 size={17} />

                    <span>
                      {formatDate(
                        inquiry.created_at
                      )}
                    </span>
                  </div>
                </div>

                <div className="vpi-message">
                  <span>MÜŞTERİ MESAJI</span>

                  <p dir="auto">
                    {inquiry.message}
                  </p>
                </div>

                <div className="vpi-meta">
                  <span>
                    Dil:{" "}
                    {LANGUAGE_LABELS[
                      inquiry.language
                    ] || inquiry.language}
                  </span>

                  <span>
                    Aydınlatma metni:{" "}
                    {inquiry.privacy_acknowledged
                      ? "Onaylandı"
                      : "Onaylanmadı"}
                  </span>
                </div>

                <div className="vpi-edit-grid">
                  <label>
                    Talep Durumu

                    <select
                      className="vpi-select"
                      value={draft.status}
                      disabled={busy}
                      onChange={(event) =>
                        updateDraft(inquiry, {
                          status: event.target
                            .value as InquiryStatus,
                        })
                      }
                    >
                      {STATUSES.map((status) => (
                        <option
                          key={status}
                          value={status}
                        >
                          {STATUS_LABELS[status]}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Takip Tarihi

                    <input
                      className="vpi-date"
                      type="date"
                      disabled={busy}
                      value={draft.follow_up_date}
                      onChange={(event) =>
                        updateDraft(inquiry, {
                          follow_up_date:
                            event.target.value,
                        })
                      }
                    />

                    {draft.follow_up_date && (
                      <button
                        type="button"
                        className="vpi-clear-date"
                        disabled={busy}
                        onClick={() =>
                          updateDraft(inquiry, {
                            follow_up_date: "",
                          })
                        }
                      >
                        Tarihi kaldır
                      </button>
                    )}
                  </label>
                </div>

                <button
                  type="button"
                  className="vpi-button vpi-save"
                  disabled={!changed || busy}
                  onClick={() =>
                    saveInquiry(inquiry)
                  }
                >
                  <Save size={17} />

                  {savingId === id
                    ? "Kaydediliyor..."
                    : "Değişiklikleri Kaydet"}
                </button>
              </article>
            );
          })}
        </div>
      )}

      {!loading && pagination.total > 0 && (
        <div className="vpi-pagination">
          <span>
            Sayfa {pagination.page} /{" "}
            {Math.max(
              1,
              pagination.total_pages
            )}
            {" · "}
            {pagination.total} talep
          </span>

          <div>
            <button
              type="button"
              className="vpi-button vpi-outline"
              aria-label="Önceki sayfa"
              disabled={
                page <= 1 ||
                savingId !== null
              }
              onClick={() => {
                setSuccess("");
                setPage((previous) =>
                  Math.max(1, previous - 1)
                );
              }}
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              className="vpi-button vpi-outline"
              aria-label="Sonraki sayfa"
              disabled={
                page >= pagination.total_pages ||
                savingId !== null
              }
              onClick={() => {
                setSuccess("");
                setPage(
                  (previous) => previous + 1
                );
              }}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}

      <div className="vpi-footer">
        VELORA PRIME ELITE · GİZLİ MÜŞTERİ YÖNETİMİ
      </div>
    </section>
  );
}
