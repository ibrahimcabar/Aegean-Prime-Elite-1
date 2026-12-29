"use client";

import {
  useEffect,
  useState,
  useCallback,
} from "react";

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
  Globe2,
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Language = "en" | "tr" | "de" | "ru" | "ar";

type Status =
  | "new"
  | "contacted"
  | "viewing_scheduled"
  | "negotiation"
  | "completed"
  | "closed";

type InquiryType =
  | "information"
  | "viewing"
  | "purchase";

type Inquiry = {
  id: number | string;
  created_at: string;
  updated_at: string;
  property_id: number | string | null;
  property_title: string;
  property_price: number | null;
  property_currency: string | null;
  full_name: string;
  email: string | null;
  phone: string | null;
  message: string;
  language: Language;
  inquiry_type: InquiryType;
  status: Status;
  privacy_acknowledged: boolean;
  follow_up_date: string | null;
};

type Statistics = Record<
  Status | "total",
  number
>;

type Draft = {
  status: Status;
  follow_up_date: string;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
};

const STATUSES: Status[] = [
  "new",
  "contacted",
  "viewing_scheduled",
  "negotiation",
  "completed",
  "closed",
];

const LANGUAGES: Language[] = [
  "en",
  "tr",
  "de",
  "ru",
  "ar",
];

const LANGUAGE_NAMES: Record<Language, string> = {
  en: "English",
  tr: "Türkçe",
  de: "Deutsch",
  ru: "Русский",
  ar: "العربية",
};

const LOCALES: Record<Language, string> = {
  en: "en-GB",
  tr: "tr-TR",
  de: "de-DE",
  ru: "ru-RU",
  ar: "ar",
};

const EMPTY_STATISTICS: Statistics = {
  total: 0,
  new: 0,
  contacted: 0,
  viewing_scheduled: 0,
  negotiation: 0,
  completed: 0,
  closed: 0,
};

const TRANSLATIONS = {
  en: {
    title: "Customer Inquiries",
    subtitle:
      "Manage your customers and property sales process.",
    total: "Total inquiries",
    new: "New inquiries",
    contacted: "Contacted",
    viewing_scheduled: "Viewing scheduled",
    negotiation: "Negotiation",
    completed: "Completed",
    closed: "Closed",
    information: "Information request",
    viewing: "Viewing request",
    purchase: "Purchase request",
    all: "All statuses",
    search: "Search customers or properties...",
    searchHint: "Search applies to the current page.",
    refresh: "Refresh",
    loading: "Loading customer inquiries...",
    empty: "No customer inquiries found.",
    emptyText:
      "Customer inquiries for your properties will appear here.",
    noResults: "No matching inquiries found.",
    property: "Property",
    viewProperty: "View property",
    message: "Customer message",
    received: "Received",
    updated: "Last updated",
    language: "Language",
    privacy: "Privacy notice acknowledged",
    status: "Inquiry status",
    followUp: "Follow-up date",
    clearDate: "Clear date",
    save: "Save changes",
    saving: "Saving...",
    saved: "Changes saved successfully.",
    loadError: "Unable to load customer inquiries.",
    saveError: "Unable to save changes.",
    sessionError: "Please sign in again.",
    forbidden: "You do not have access to this section.",
    notFound: "This inquiry is no longer available.",
    invalidDate: "Please select a valid date.",
    previous: "Previous",
    next: "Next",
    page: "Page",
    of: "of",
    records: "inquiries",
    noContact: "No contact details available.",
  },

  tr: {
    title: "Müşteri Talepleri",
    subtitle:
      "Müşterilerinizi ve gayrimenkul satış süreçlerinizi yönetin.",
    total: "Toplam talep",
    new: "Yeni talepler",
    contacted: "İletişime geçildi",
    viewing_scheduled: "Görüşme planlandı",
    negotiation: "Müzakere",
    completed: "Tamamlandı",
    closed: "Kapatıldı",
    information: "Bilgi talebi",
    viewing: "Görüşme talebi",
    purchase: "Satın alma talebi",
    all: "Tüm durumlar",
    search: "Müşteri veya ilan ara...",
    searchHint: "Arama mevcut sayfadaki kayıtları kapsar.",
    refresh: "Yenile",
    loading: "Müşteri talepleri yükleniyor...",
    empty: "Henüz müşteri talebi bulunmuyor.",
    emptyText:
      "İlanlarınıza gelen müşteri talepleri burada görünecek.",
    noResults: "Aramanıza uygun talep bulunamadı.",
    property: "Gayrimenkul",
    viewProperty: "İlanı görüntüle",
    message: "Müşteri mesajı",
    received: "Talep tarihi",
    updated: "Son güncelleme",
    language: "Dil",
    privacy: "Aydınlatma metni onaylandı",
    status: "Talep durumu",
    followUp: "Takip tarihi",
    clearDate: "Tarihi temizle",
    save: "Değişiklikleri kaydet",
    saving: "Kaydediliyor...",
    saved: "Değişiklikler başarıyla kaydedildi.",
    loadError: "Müşteri talepleri yüklenemedi.",
    saveError: "Değişiklikler kaydedilemedi.",
    sessionError: "Lütfen yeniden giriş yapın.",
    forbidden: "Bu bölüme erişim yetkiniz bulunmuyor.",
    notFound: "Bu müşteri talebi artık mevcut değil.",
    invalidDate: "Lütfen geçerli bir tarih seçin.",
    previous: "Önceki",
    next: "Sonraki",
    page: "Sayfa",
    of: "/",
    records: "talep",
    noContact: "İletişim bilgisi bulunmuyor.",
  },

  de: {
    title: "Kundenanfragen",
    subtitle:
      "Verwalten Sie Ihre Kunden und Immobilienverkäufe.",
    total: "Alle Anfragen",
    new: "Neue Anfragen",
    contacted: "Kontaktiert",
    viewing_scheduled: "Besichtigung geplant",
    negotiation: "Verhandlung",
    completed: "Abgeschlossen",
    closed: "Geschlossen",
    information: "Informationsanfrage",
    viewing: "Besichtigungsanfrage",
    purchase: "Kaufanfrage",
    all: "Alle Status",
    search: "Kunden oder Immobilien suchen...",
    searchHint:
      "Die Suche gilt für die aktuelle Seite.",
    refresh: "Aktualisieren",
    loading: "Kundenanfragen werden geladen...",
    empty: "Keine Kundenanfragen vorhanden.",
    emptyText:
      "Anfragen zu Ihren Immobilien erscheinen hier.",
    noResults: "Keine passenden Anfragen gefunden.",
    property: "Immobilie",
    viewProperty: "Immobilie ansehen",
    message: "Kundennachricht",
    received: "Eingegangen",
    updated: "Zuletzt aktualisiert",
    language: "Sprache",
    privacy: "Datenschutzhinweis zur Kenntnis genommen",
    status: "Anfragestatus",
    followUp: "Wiedervorlagedatum",
    clearDate: "Datum löschen",
    save: "Änderungen speichern",
    saving: "Wird gespeichert...",
    saved: "Änderungen erfolgreich gespeichert.",
    loadError: "Kundenanfragen konnten nicht geladen werden.",
    saveError: "Änderungen konnten nicht gespeichert werden.",
    sessionError: "Bitte melden Sie sich erneut an.",
    forbidden: "Sie haben keinen Zugriff auf diesen Bereich.",
    notFound: "Diese Anfrage ist nicht mehr verfügbar.",
    invalidDate: "Bitte wählen Sie ein gültiges Datum.",
    previous: "Zurück",
    next: "Weiter",
    page: "Seite",
    of: "von",
    records: "Anfragen",
    noContact: "Keine Kontaktdaten verfügbar.",
  },

  ru: {
    title: "Запросы клиентов",
    subtitle:
      "Управляйте клиентами и продажами недвижимости.",
    total: "Всего запросов",
    new: "Новые запросы",
    contacted: "Связались",
    viewing_scheduled: "Просмотр назначен",
    negotiation: "Переговоры",
    completed: "Завершено",
    closed: "Закрыто",
    information: "Запрос информации",
    viewing: "Запрос на просмотр",
    purchase: "Запрос на покупку",
    all: "Все статусы",
    search: "Поиск клиентов или объектов...",
    searchHint: "Поиск выполняется на текущей странице.",
    refresh: "Обновить",
    loading: "Загрузка запросов клиентов...",
    empty: "Запросов клиентов пока нет.",
    emptyText:
      "Запросы по вашим объектам появятся здесь.",
    noResults: "Подходящие запросы не найдены.",
    property: "Недвижимость",
    viewProperty: "Посмотреть объект",
    message: "Сообщение клиента",
    received: "Получено",
    updated: "Последнее обновление",
    language: "Язык",
    privacy: "Уведомление о конфиденциальности принято",
    status: "Статус запроса",
    followUp: "Дата следующего контакта",
    clearDate: "Очистить дату",
    save: "Сохранить изменения",
    saving: "Сохранение...",
    saved: "Изменения успешно сохранены.",
    loadError: "Не удалось загрузить запросы.",
    saveError: "Не удалось сохранить изменения.",
    sessionError: "Пожалуйста, войдите снова.",
    forbidden: "У вас нет доступа к этому разделу.",
    notFound: "Этот запрос больше недоступен.",
    invalidDate: "Выберите корректную дату.",
    previous: "Назад",
    next: "Далее",
    page: "Страница",
    of: "из",
    records: "запросов",
    noContact: "Контактные данные отсутствуют.",
  },

  ar: {
    title: "طلبات العملاء",
    subtitle:
      "إدارة العملاء وعمليات بيع العقارات الخاصة بك.",
    total: "إجمالي الطلبات",
    new: "طلبات جديدة",
    contacted: "تم التواصل",
    viewing_scheduled: "تم تحديد موعد المعاينة",
    negotiation: "التفاوض",
    completed: "مكتمل",
    closed: "مغلق",
    information: "طلب معلومات",
    viewing: "طلب معاينة",
    purchase: "طلب شراء",
    all: "جميع الحالات",
    search: "البحث عن العملاء أو العقارات...",
    searchHint: "يقتصر البحث على الصفحة الحالية.",
    refresh: "تحديث",
    loading: "جارٍ تحميل طلبات العملاء...",
    empty: "لا توجد طلبات عملاء حتى الآن.",
    emptyText:
      "ستظهر هنا طلبات العملاء المتعلقة بعقاراتك.",
    noResults: "لم يتم العثور على طلبات مطابقة.",
    property: "العقار",
    viewProperty: "عرض العقار",
    message: "رسالة العميل",
    received: "تاريخ الاستلام",
    updated: "آخر تحديث",
    language: "اللغة",
    privacy: "تم الإقرار بإشعار الخصوصية",
    status: "حالة الطلب",
    followUp: "تاريخ المتابعة",
    clearDate: "مسح التاريخ",
    save: "حفظ التغييرات",
    saving: "جارٍ الحفظ...",
    saved: "تم حفظ التغييرات بنجاح.",
    loadError: "تعذر تحميل طلبات العملاء.",
    saveError: "تعذر حفظ التغييرات.",
    sessionError: "يرجى تسجيل الدخول مرة أخرى.",
    forbidden: "ليس لديك صلاحية الوصول إلى هذا القسم.",
    notFound: "هذا الطلب لم يعد متاحًا.",
    invalidDate: "يرجى اختيار تاريخ صالح.",
    previous: "السابق",
    next: "التالي",
    page: "صفحة",
    of: "من",
    records: "طلبات",
    noContact: "لا توجد معلومات اتصال.",
  },
};

function formatDate(
  value: string,
  language: Language
) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(
    LOCALES[language],
    {
      dateStyle: "medium",
      timeStyle: "short",
    }
  ).format(date);
}

function formatPrice(
  price: number | null,
  currency: string | null,
  language: Language
) {
  if (price === null || !currency) {
    return "";
  }

  try {
    return new Intl.NumberFormat(
      LOCALES[language],
      {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }
    ).format(price);
  } catch {
    return `${price} ${currency}`;
  }
}

function createDraft(
  inquiry: Inquiry
): Draft {
  return {
    status: inquiry.status,
    follow_up_date:
      inquiry.follow_up_date?.slice(0, 10) || "",
  };
}

async function getToken() {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error || !session?.access_token) {
    throw new Error("UNAUTHORIZED");
  }

  return session.access_token;
}

export default function PropertyInquiries() {
  const [language, setLanguage] =
    useState<Language>("en");

  const [inquiries, setInquiries] =
    useState<Inquiry[]>([]);

  const [statistics, setStatistics] =
    useState<Statistics>(EMPTY_STATISTICS);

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
    useState<Status | "all">("all");

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [savingId, setSavingId] =
    useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const t = TRANSLATIONS[language];

  useEffect(() => {
    try {
      const saved =
        localStorage.getItem("velora-crm-language") ||
        localStorage.getItem("aegean-language");

      if (
        saved &&
        LANGUAGES.includes(saved as Language)
      ) {
        setLanguage(saved as Language);
      }
    } catch {
      // Default to English.
    }
  }, []);

  function changeLanguage(value: Language) {
    setLanguage(value);

    try {
      localStorage.setItem(
        "velora-crm-language",
        value
      );
    } catch {
      // Language remains available for this session.
    }
  }

  const getErrorMessage = useCallback(
    (code: string) => {
      switch (code) {
        case "UNAUTHORIZED":
          return t.sessionError;

        case "FORBIDDEN":
          return t.forbidden;

        case "INQUIRY_NOT_FOUND":
          return t.notFound;

        case "INVALID_FOLLOW_UP_DATE":
          return t.invalidDate;

        case "SAVE_ERROR":
          return t.saveError;

        default:
          return t.loadError;
      }
    },
    [t]
  );

  useEffect(() => {
    const controller = new AbortController();

    async function loadInquiries() {
      setLoading(true);
      setError("");

      try {
        const token = await getToken();

        if (controller.signal.aborted) return;

        const params = new URLSearchParams({
          page: String(page),
          limit: "50",
          status: statusFilter,
        });

        const response = await fetch(
          `/api/partner-property-inquiries?${params}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (controller.signal.aborted) return;

        if (!response.ok || !result.success) {
          throw new Error(
            result.error || "LOAD_ERROR"
          );
        }

        const rows: Inquiry[] =
          Array.isArray(result.inquiries)
            ? result.inquiries
            : [];

        const nextDrafts: Record<string, Draft> =
          {};

        rows.forEach((inquiry) => {
          nextDrafts[String(inquiry.id)] =
            createDraft(inquiry);
        });

        setInquiries(rows);
        setStatistics(
          result.statistics || EMPTY_STATISTICS
        );
        setPagination(result.pagination);
        setDrafts(nextDrafts);
      } catch (err) {
        if (controller.signal.aborted) return;

        setInquiries([]);
        setDrafts({});
        setStatistics(EMPTY_STATISTICS);

        setPagination({
          page: 1,
          limit: 50,
          total: 0,
          total_pages: 0,
        });

        setError(
          err instanceof Error
            ? err.message
            : "LOAD_ERROR"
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

  function updateDraft(
    id: string,
    values: Partial<Draft>
  ) {
    setDrafts((previous) => {
      if (!previous[id]) return previous;

      return {
        ...previous,
        [id]: {
          ...previous[id],
          ...values,
        },
      };
    });

    setSuccess("");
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

      const response = await fetch(
        "/api/partner-property-inquiries",
        {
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
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        const code = result.error;

        throw new Error(
          [
            "UNAUTHORIZED",
            "FORBIDDEN",
            "INQUIRY_NOT_FOUND",
            "INVALID_FOLLOW_UP_DATE",
          ].includes(code)
            ? code
            : "SAVE_ERROR"
        );
      }

      setSuccess("SAVED");
      setPage(1);
      setRefreshKey((previous) => previous + 1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "SAVE_ERROR"
      );
    } finally {
      setSavingId(null);
    }
  }

  function changeFilter(
    value: Status | "all"
  ) {
    setStatusFilter(value);
    setPage(1);
    setSuccess("");
  }

  const normalizedSearch = search
    .trim()
    .toLocaleLowerCase(LOCALES[language]);

  const filteredInquiries = inquiries.filter(
    (inquiry) => {
      if (!normalizedSearch) return true;

      const searchable = [
        inquiry.full_name,
        inquiry.email,
        inquiry.phone,
        inquiry.property_title,
        inquiry.message,
        String(inquiry.id),
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase(LOCALES[language]);

      return searchable.includes(normalizedSearch);
    }
  );

  const stats = [
    {
      key: "total",
      label: t.total,
      icon: Users,
    },
    {
      key: "new",
      label: t.new,
      icon: MessageSquare,
    },
    {
      key: "contacted",
      label: t.contacted,
      icon: Phone,
    },
    {
      key: "viewing_scheduled",
      label: t.viewing_scheduled,
      icon: CalendarDays,
    },
    {
      key: "negotiation",
      label: t.negotiation,
      icon: Handshake,
    },
    {
      key: "completed",
      label: t.completed,
      icon: CheckCircle2,
    },
    {
      key: "closed",
      label: t.closed,
      icon: XCircle,
    },
  ] as const;

  const busy = loading || savingId !== null;

  return (
    <section
      className="vpc-crm"
      lang={language}
      dir={language === "ar" ? "rtl" : "ltr"}
    >
      <div className="vpc-header">
        <div>
          <div className="vpc-eyebrow">
            VELORA PRIME ELITE · PARTNER CRM
          </div>

          <h2>{t.title}</h2>
          <p>{t.subtitle}</p>
        </div>

        <div className="vpc-language">
          <Globe2 size={17} />

          <select
            aria-label={t.language}
            value={language}
            onChange={(event) =>
              changeLanguage(
                event.target.value as Language
              )
            }
          >
            {LANGUAGES.map((item) => (
              <option key={item} value={item}>
                {LANGUAGE_NAMES[item]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="vpc-stats">
        {stats.map((item) => {
          const Icon = item.icon;

          const filter =
            item.key === "total"
              ? "all"
              : item.key;

          return (
            <button
              type="button"
              key={item.key}
              disabled={busy}
              aria-pressed={statusFilter === filter}
              className={[
                "vpc-stat",
                `vpc-stat-${item.key}`,
                statusFilter === filter
                  ? "vpc-selected"
                  : "",
              ].join(" ")}
              onClick={() => changeFilter(filter)}
            >
              <div className="vpc-stat-icon">
                <Icon size={21} />
              </div>

              <strong>
                {loading
                  ? "—"
                  : statistics[item.key]}
              </strong>

              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="vpc-toolbar">
        <div className="vpc-search">
          <Search size={19} />

          <input
            type="search"
            aria-label={t.search}
            placeholder={t.search}
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>

        <select
          className="vpc-filter"
          aria-label={t.status}
          value={statusFilter}
          disabled={busy}
          onChange={(event) =>
            changeFilter(
              event.target.value as Status | "all"
            )
          }
        >
          <option value="all">{t.all}</option>

          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {t[status]}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="vpc-refresh"
          disabled={busy}
          onClick={() => {
            setSuccess("");
            setRefreshKey(
              (previous) => previous + 1
            );
          }}
        >
          <RefreshCw
            size={17}
            className={
              loading ? "vpc-spinning" : ""
            }
          />
          {t.refresh}
        </button>
      </div>

      <p className="vpc-search-hint">
        {t.searchHint}
      </p>

      {error && (
        <div
          className="vpc-alert vpc-error"
          role="alert"
        >
          <AlertCircle size={20} />
          <span>{getErrorMessage(error)}</span>
        </div>
      )}

      {success && (
        <div
          className="vpc-alert vpc-success"
          role="status"
        >
          <CheckCircle2 size={20} />
          <span>{t.saved}</span>
        </div>
      )}

      {loading ? (
        <div className="vpc-empty" role="status">
          <RefreshCw
            size={32}
            className="vpc-spinning"
          />
          <p>{t.loading}</p>
        </div>
      ) : filteredInquiries.length === 0 ? (
        !error && (
          <div className="vpc-empty">
            <MessageSquare size={38} />

            <h3>
              {search.trim() ||
              statusFilter !== "all"
                ? t.noResults
                : t.empty}
            </h3>

            {!search.trim() &&
              statusFilter === "all" && (
                <p>{t.emptyText}</p>
              )}
          </div>
        )
      ) : (
        <div className="vpc-list">
          {filteredInquiries.map((inquiry) => {
            const id = String(inquiry.id);

            const draft =
              drafts[id] || createDraft(inquiry);

            const changed =
              draft.status !== inquiry.status ||
              draft.follow_up_date !==
                (
                  inquiry.follow_up_date || ""
                ).slice(0, 10);

            return (
              <article
                className="vpc-inquiry"
                key={id}
              >
                <div className="vpc-inquiry-header">
                  <div>
                    <span className="vpc-reference">
                      #{id}
                    </span>

                    <h3>{inquiry.full_name}</h3>

                    <span className="vpc-type">
                      {t[inquiry.inquiry_type]}
                    </span>
                  </div>

                  <span
                    className={[
                      "vpc-status",
                      `vpc-status-${inquiry.status}`,
                    ].join(" ")}
                  >
                    {t[inquiry.status]}
                  </span>
                </div>

                <div className="vpc-property">
                  <Building2 size={23} />

                  <div className="vpc-property-info">
                    <span>{t.property}</span>

                    <strong>
                      {inquiry.property_title}
                    </strong>

                    <p>
                      {formatPrice(
                        inquiry.property_price,
                        inquiry.property_currency,
                        language
                      )}
                    </p>
                  </div>

                  {inquiry.property_id !== null && (
                    <a
                      href={`/ilan/${inquiry.property_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t.viewProperty}
                      title={t.viewProperty}
                    >
                      <ArrowUpRight size={21} />
                    </a>
                  )}
                </div>

                <div className="vpc-contact">
                  {inquiry.email && (
                    <a
                      href={`mailto:${inquiry.email}`}
                    >
                      <Mail size={18} />
                      <span dir="ltr">
                        {inquiry.email}
                      </span>
                    </a>
                  )}

                  {inquiry.phone && (
                    <a
                      href={`tel:${inquiry.phone}`}
                    >
                      <Phone size={18} />
                      <span dir="ltr">
                        {inquiry.phone}
                      </span>
                    </a>
                  )}

                  {!inquiry.email &&
                    !inquiry.phone && (
                      <span>{t.noContact}</span>
                    )}
                </div>

                <div className="vpc-message">
                  <div>
                    <MessageSquare size={17} />
                    <strong>{t.message}</strong>
                  </div>

                  <p dir="auto">
                    {inquiry.message}
                  </p>
                </div>

                <div className="vpc-meta">
                  <span>
                    <Clock3 size={15} />
                    {t.received}:{" "}
                    {formatDate(
                      inquiry.created_at,
                      language
                    )}
                  </span>

                  <span>
                    <RefreshCw size={15} />
                    {t.updated}:{" "}
                    {formatDate(
                      inquiry.updated_at,
                      language
                    )}
                  </span>

                  <span>
                    <Globe2 size={15} />
                    {t.language}:{" "}
                    {LANGUAGE_NAMES[inquiry.language]}
                  </span>

                  {inquiry.privacy_acknowledged && (
                    <span className="vpc-privacy">
                      <CheckCircle2 size={15} />
                      {t.privacy}
                    </span>
                  )}
                </div>

                <div className="vpc-edit-grid">
                  <label>
                    <span>{t.status}</span>

                    <select
                      value={draft.status}
                      disabled={busy}
                      onChange={(event) =>
                        updateDraft(id, {
                          status:
                            event.target.value as Status,
                        })
                      }
                    >
                      {STATUSES.map((status) => (
                        <option
                          key={status}
                          value={status}
                        >
                          {t[status]}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    <span>{t.followUp}</span>

                    <input
                      className="vpc-date"
                      type="date"
                      min="0001-01-01"
                      max="9999-12-31"
                      disabled={busy}
                      value={draft.follow_up_date}
                      onChange={(event) =>
                        updateDraft(id, {
                          follow_up_date:
                            event.target.value,
                        })
                      }
                    />

                    {draft.follow_up_date && (
                      <button
                        type="button"
                        className="vpc-clear-date"
                        disabled={busy}
                        onClick={() =>
                          updateDraft(id, {
                            follow_up_date: "",
                          })
                        }
                      >
                        {t.clearDate}
                      </button>
                    )}
                  </label>
                </div>

                <button
                  type="button"
                  className="vpc-save"
                  disabled={busy || !changed}
                  onClick={() =>
                    saveInquiry(inquiry)
                  }
                >
                  {savingId === id ? (
                    <RefreshCw
                      size={18}
                      className="vpc-spinning"
                    />
                  ) : (
                    <Save size={18} />
                  )}

                  {savingId === id
                    ? t.saving
                    : t.save}
                </button>
              </article>
            );
          })}
        </div>
      )}

      {!loading &&
        pagination.total_pages > 1 && (
          <div className="vpc-pagination">
            <button
              type="button"
              disabled={page <= 1 || busy}
              onClick={() =>
                setPage((previous) =>
                  Math.max(1, previous - 1)
                )
              }
            >
              {language === "ar" ? (
                <ChevronRight size={17} />
              ) : (
                <ChevronLeft size={17} />
              )}
              {t.previous}
            </button>

            <span>
              {t.page} {page} {t.of}{" "}
              {pagination.total_pages}
            </span>

            <button
              type="button"
              disabled={
                page >= pagination.total_pages ||
                busy
              }
              onClick={() =>
                setPage((previous) => previous + 1)
              }
            >
              {t.next}
              {language === "ar" ? (
                <ChevronLeft size={17} />
              ) : (
                <ChevronRight size={17} />
              )}
            </button>
          </div>
        )}

      <div className="vpc-footer">
        <span>
          {pagination.total} {t.records}
        </span>

        <span>VELORA PRIME ELITE</span>
      </div>
    </section>
  );
}
