"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";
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
  new: "New",
  contacted: "Contacted",
  viewing_scheduled: "Viewing Scheduled",
  negotiation: "Negotiation",
  completed: "Completed",
  closed: "Closed",
} as const;

type InquiryStatus = keyof typeof STATUS_LABELS;

const STATUSES = Object.keys(
  STATUS_LABELS
) as InquiryStatus[];

const TYPE_LABELS: Record<string, string> = {
  information: "Information Request",
  viewing: "Viewing Request",
  purchase: "Purchase Inquiry",
};

const LANGUAGE_LABELS: Record<string, string> = {
  en: "English",
  tr: "Turkish",
  de: "German",
  ru: "Russian",
  ar: "Arabic",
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

  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatPrice(
  price: number | null,
  currency: string | null
) {
  if (price === null) return "Price not specified";

  return `${Number(price).toLocaleString("en-GB")} ${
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
      "Your session has expired. Please sign in again."
    );
  }

  return data.session.access_token;
}

function getErrorMessage(
  status: number,
  code?: string
) {
  if (status === 401) {
    return "Your session has expired. Please sign in again.";
  }

  if (status === 403) {
    return "You do not have permission to access this section.";
  }

  if (status === 404) {
    return "This inquiry could not be found.";
  }

  if (code === "INVALID_FOLLOW_UP_DATE") {
    return "Please select a valid follow-up date.";
  }

  if (code === "INVALID_STATUS") {
    return "Please select a valid inquiry status.";
  }

  return "The request could not be completed. Please try again.";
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
            : "Customer inquiries could not be loaded."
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
        `Inquiry #${id} updated successfully.`
      );

      setPage(1);
      refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Inquiry could not be updated."
      );
    } finally {
      setSavingId(null);
    }
  }

  const filteredInquiries = inquiries.filter(
    (inquiry) => {
      const query = search.trim().toLowerCase();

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
        inquiry.inquiry_type,
        STATUS_LABELS[inquiry.status],
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);
    }
  );

  const statCards = [
    {
      label: "Total Inquiries",
      value: statistics.total,
      icon: Users,
      color: "#c5a46d",
      filter: "all",
    },
    {
      label: "New Inquiries",
      value: statistics.new,
      icon: MessageSquare,
      color: "#f5cc79",
      filter: "new",
    },
    {
      label: "Contacted",
      value: statistics.contacted,
      icon: Phone,
      color: "#9ac5ff",
      filter: "contacted",
    },
    {
      label: "Viewings Scheduled",
      value: statistics.viewing_scheduled,
      icon: CalendarDays,
      color: "#bca6f5",
      filter: "viewing_scheduled",
    },
    {
      label: "Negotiation",
      value: statistics.negotiation,
      icon: Handshake,
      color: "#f0b58b",
      filter: "negotiation",
    },
    {
      label: "Completed",
      value: statistics.completed,
      icon: CheckCircle2,
      color: "#79e4ac",
      filter: "completed",
    },
    {
      label: "Closed",
      value: statistics.closed,
      icon: XCircle,
      color: "#a5a5a5",
      filter: "closed",
    },
  ];

  return (
    <section className="vpi-crm">
      <div className="vpi-header">
        <div>
          <div className="vpi-eyebrow">
            VELORA PRIME ELITE · CRM
          </div>

          <h2>Customer Inquiries</h2>

          <p>
            Manage your global customer relationships.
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
          Refresh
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
            placeholder="Search this page..."
            aria-label="Search inquiries on this page"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>

        <select
          aria-label="Filter inquiry status"
          className="vpi-select"
          value={statusFilter}
          disabled={loading || savingId !== null}
          onChange={(event) =>
            changeFilter(event.target.value)
          }
        >
          <option value="all">
            All Statuses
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
          <h3>Loading customer inquiries...</h3>
        </div>
      ) : filteredInquiries.length === 0 ? (
        <div className="vpi-empty">
          <MessageSquare size={40} />

          <h3>
            {error
              ? "Unable to load inquiries"
              : "No Customer Inquiries Found"}
          </h3>

          <p>
            {search
              ? "No matching inquiries on this page."
              : "Customer inquiries will appear here."}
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
                      INQUIRY #{id}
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
                      PROPERTY #{inquiry.property_id}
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
                    aria-label="View property"
                  >
                    <ArrowUpRight size={20} />
                  </a>
                </div>

                <div className="vpi-contact">
                  <div>
                    <Mail size={17} />

                    <span>
                      {inquiry.email || "No email"}
                    </span>
                  </div>

                  <div>
                    <Phone size={17} />

                    <span>
                      {inquiry.phone || "No phone"}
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
                  <span>CUSTOMER MESSAGE</span>

                  <p dir="auto">
                    {inquiry.message}
                  </p>
                </div>

                <div className="vpi-meta">
                  <span>
                    Language:{" "}
                    {LANGUAGE_LABELS[
                      inquiry.language
                    ] || inquiry.language}
                  </span>

                  <span>
                    Privacy:{" "}
                    {inquiry.privacy_acknowledged
                      ? "Acknowledged"
                      : "Not acknowledged"}
                  </span>
                </div>

                <div className="vpi-edit-grid">
                  <label>
                    Inquiry Status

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
                    Follow-up Date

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
                        Clear date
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
                    ? "Saving..."
                    : "Save Changes"}
                </button>
              </article>
            );
          })}
        </div>
      )}

      {!loading && pagination.total > 0 && (
        <div className="vpi-pagination">
          <span>
            Page {pagination.page} of{" "}
            {Math.max(
              1,
              pagination.total_pages
            )}
            {" · "}
            {pagination.total} inquiries
          </span>

          <div>
            <button
              type="button"
              className="vpi-button vpi-outline"
              aria-label="Previous page"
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
              aria-label="Next page"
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
        VELORA PRIME ELITE · CONFIDENTIAL CRM
      </div>
    </section>
  );
}
