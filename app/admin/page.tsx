
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import "./admin.css";
import IntegrationCenter from "./IntegrationCenter";
import HomepageShowcase from "./HomepageShowcase";
import PropertyInquiries from "./PropertyInquiries";
import {
  LayoutDashboard,
  Building2,
  ClipboardCheck,
  FilePenLine,
  Users,
  Coins,
  History,
  ContactRound,
  BarChart3,
  Menu,
  X,
  ShieldCheck,
  ArrowUpRight,
  Globe2,
  ChevronRight,
  Network,
  Star,
} from "lucide-react";
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);
function formatPropertyLocation(property: {
  country: string | null;
  country_code: string | null;
  state_name: string | null;
  city: string | null;
  district: string | null;
}) {
  const code = property.country_code?.toUpperCase() || "";

  const flag = /^[A-Z]{2}$/.test(code)
    ? String.fromCodePoint(
        ...Array.from(code).map(
          (letter) => 127397 + letter.charCodeAt(0)
        )
      )
    : "🌍";

  const countryName =
    code === "TR" ? "Türkiye" : property.country;

  const parts = [
    countryName,
    property.state_name,
    property.city,
    property.district,
  ].filter(
    (value): value is string =>
      typeof value === "string" && value.trim() !== ""
  );

  const uniqueParts = [...new Set(parts)];

  return `${flag} ${
    uniqueParts.join(" / ") || "Konum belirtilmemiş"
  }`;
}
export default function AdminPage() {
  
  const router = useRouter();
  const [activeSection, setActiveSection] = useState("overview");
const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [leads, setLeads] = useState<any[]>([]);
  const [activeProperties, setActiveProperties] = useState<{
  id: number;
  title: string;
  city: string | null;
 country_code: string | null;
state_code: string | null;
state_name: string | null;
district: string | null;   
  country: string | null;
  price: number | null;
  currency: string | null;
  image: string | null;
  owner_id: string | null;
}[]>([]);

const [activePropertiesLoading, setActivePropertiesLoading] =
  useState(false);

const [activePropertiesError, setActivePropertiesError] =
  useState("");

const [unpublishingId, setUnpublishingId] =
  useState<number | null>(null);

const [unpublishSuccess, setUnpublishSuccess] =
  useState("");
  async function unpublishProperty(id: number) {
  if (unpublishingId !== null) return;

  if (!window.confirm(
    `İlan #${id} yayından kaldırılacak. Emin misiniz?`
  )) return;

  setUnpublishingId(id);
  setActivePropertiesError("");
  setUnpublishSuccess("");

  try {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session?.access_token) {
      throw new Error("Yönetici oturumu bulunamadı.");
    }

    const response = await fetch(
      "/api/admin-property-unpublish",
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ id }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "İlan yayından kaldırılamadı."
      );
    }

    setActiveProperties((previous) =>
      previous.filter((property) => property.id !== id)
    );

    setUnpublishSuccess(
      `İlan #${id} başarıyla yayından kaldırıldı.`
    );
  } catch (error) {
    setActivePropertiesError(
      error instanceof Error
        ? error.message
        : "İlan yayından kaldırılamadı."
    );
  } finally {
    setUnpublishingId(null);
  }
}
const [pendingProperties, setPendingProperties] = useState<{
  id: number;
  title: string;
  city: string | null;
  country: string | null;
  country_code: string | null;
state_code: string | null;
state_name: string | null;
district: string | null;
  price: number | null;
  currency: string | null;
  image: string | null;
  owner_id: string | null;
  created_at: string;
}[]>([]);

const [pendingPropertiesLoading, setPendingPropertiesLoading] =
  useState(false);

const [pendingPropertiesError, setPendingPropertiesError] =
  useState("");

const [propertyUpdatingId, setPropertyUpdatingId] =
  useState<number | null>(null);

const [propertyUpdateError, setPropertyUpdateError] =
  useState("");

const [propertyUpdateSuccess, setPropertyUpdateSuccess] =
  useState("");

async function updatePropertyStatus(
  id: number,
  status: "active" | "rejected"
) {
  if (propertyUpdatingId !== null) return;

  const action =
    status === "active" ? "onaylamak" : "reddetmek";

  const confirmed = window.confirm(
    `İlan #${id} için ${action} istediğine emin misin?`
  );

  if (!confirmed) return;

  setPropertyUpdatingId(id);
  setPropertyUpdateError("");
  setPropertyUpdateSuccess("");

  try {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session?.access_token) {
      throw new Error("Yönetici oturumu bulunamadı.");
    }

    const response = await fetch(
      "/api/admin-property-review",
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ id, status }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "İlan güncellenemedi."
      );
    }

    setPendingProperties((previous) =>
      previous.filter((property) => property.id !== id)
    );

    setPropertyUpdateSuccess(
      `İlan #${id} ${
        status === "active" ? "onaylandı" : "reddedildi"
      }.`
    );
  } catch (error) {
    setPropertyUpdateError(
      error instanceof Error
        ? error.message
        : "İlan güncellenemedi."
    );
  } finally {
    setPropertyUpdatingId(null);
  }
}

const [propertyEditRequests, setPropertyEditRequests] =
  useState<any[]>([]);

const [propertyEditLoading, setPropertyEditLoading] =
  useState(false);

const [propertyEditError, setPropertyEditError] =
  useState("");

const [propertyEditUpdatingId, setPropertyEditUpdatingId] =
  useState<number | null>(null);

const [propertyEditSuccess, setPropertyEditSuccess] =
  useState("");

async function reviewPropertyEdit(
  id: number,
  decision: "approved" | "rejected"
) {
  if (propertyEditUpdatingId !== null) return;

  const action =
    decision === "approved" ? "onaylamak" : "reddetmek";

  if (!window.confirm(
    `Değişiklik talebi #${id} için ${action} istediğine emin misin?`
  )) return;

  setPropertyEditUpdatingId(id);
  setPropertyEditError("");
  setPropertyEditSuccess("");

  try {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session?.access_token) {
      throw new Error("Yönetici oturumu bulunamadı.");
    }

    const response = await fetch(
      "/api/admin-property-edits",
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ id, decision }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "Değişiklik talebi işlenemedi."
      );
    }

    setPropertyEditRequests((previous) =>
      previous.filter((item) => item.id !== id)
    );

    setPropertyEditSuccess(
      `Değişiklik talebi #${id} ${
        decision === "approved" ? "onaylandı" : "reddedildi"
      }.`
    );
  } catch (error) {
    setPropertyEditError(
      error instanceof Error
        ? error.message
        : "Değişiklik talebi işlenemedi."
    );
  } finally {
    setPropertyEditUpdatingId(null);
  }
}

const [partnerApplications, setPartnerApplications] =
  useState<{
    id: number;
    created_at: string;
    full_name: string | null;
    agency_name: string | null;
    email: string | null;
    phone: string | null;
    country: string | null;
    city: string | null;
    package_name: string | null;
    monthly_price_eur: number | null;
    listing_limit: number | null;
    message: string | null;
    status: string | null;
    privacy_consent: boolean | null;
  }[]>([]);
const [memberships, setMemberships] = useState<{
  user_id: string;
  agency_name: string | null;
  package_name: string | null;
  status: string | null;
  listing_limit: number;
  unlimited_listings: boolean;
  lifetime_free: boolean;
  trial_used: boolean;
  trial_started_at: string | null;
  trial_ends_at: string | null;
  subscription_started_at: string | null;
  subscription_ends_at: string | null;
}[]>([]);

const [membershipsLoading, setMembershipsLoading] =
  useState(false);

const [membershipsError, setMembershipsError] =
  useState("");

const [membershipUpdatingId, setMembershipUpdatingId] =
  useState<string | null>(null);

const [membershipSuccess, setMembershipSuccess] =
  useState("");
  const [membershipAction, setMembershipAction] = useState<
  "extend_trial" |
  "extend_subscription" |
  "renew_subscription" |
  "grant_lifetime_free" |
"revoke_lifetime_free"
>("extend_trial");

const [membershipDays, setMembershipDays] =
  useState<number>(30);

const [membershipReason, setMembershipReason] =
  useState("");

const [selectedMembershipId, setSelectedMembershipId] =
  useState<string | null>(null);

const [membershipRequestId, setMembershipRequestId] =
  useState<string | null>(null);
  const [membershipHistory, setMembershipHistory] = useState<
  {
    id: number;
    user_id: string;
    agency_name: string;
    admin_user_id: string;
    action: string;
    days_added: number | null;
    previous_values: {
      trial_ends_at?: string | null;
      subscription_ends_at?: string | null;
      lifetime_free?: boolean;
    };
    new_values: {
      trial_ends_at?: string | null;
      subscription_ends_at?: string | null;
      lifetime_free?: boolean;
    };
    restored_properties: number;
    reason: string;
    request_id: string | null;
    created_at: string;
  }[]
>([]);

const [membershipHistoryLoading, setMembershipHistoryLoading] =
  useState(false);

const [membershipHistoryError, setMembershipHistoryError] =
  useState("");
const [partnerLoading, setPartnerLoading] = useState(false);
const [partnerError, setPartnerError] = useState("");

const [partnerUpdatingId, setPartnerUpdatingId] =
  useState<number | null>(null);

const [partnerUpdateError, setPartnerUpdateError] =
  useState("");

async function approvePartnerApplication(id: number) {
  if (partnerUpdatingId !== null) return;

  const confirmed = window.confirm(
    "Bu emlakçı başvurusunu onaylamak istediğinize emin misiniz?"
  );

  if (!confirmed) return;

  setPartnerUpdatingId(id);
  setPartnerUpdateError("");

  try {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session?.access_token) {
      throw new Error("Yönetici oturumu bulunamadı.");
    }

    const response = await fetch(
      "/api/admin-approve-partner",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ id }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "Başvuru onaylanamadı."
      );
    }

    setPartnerApplications((previous) =>
      previous.map((application) =>
        application.id === id
          ? { ...application, status: "approved" }
          : application
      )
    );

    window.alert("Başvuru başarıyla onaylandı.");
  } catch (error) {
    setPartnerUpdateError(
      error instanceof Error
        ? error.message
        : "Başvuru onaylanamadı."
    );
  } finally {
    setPartnerUpdatingId(null);
  }
}

async function updatePartnerStatus(
  id: number,
  status: string
) {
  if (
    partnerUpdatingId !== null ||
    !["new", "contacted", "rejected"].includes(status)
  ) {
    return;
  }

  setPartnerUpdatingId(id);
  setPartnerUpdateError("");

  try {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session?.access_token) {
      throw new Error("Yönetici oturumu bulunamadı.");
    }

    const response = await fetch(
      "/api/admin-partner-applications",
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ id, status }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "Başvuru güncellenemedi."
      );
    }

    setPartnerApplications((previous) =>
      previous.map((application) =>
        application.id === id
          ? {
              ...application,
              status: result.application.status,
            }
          : application
      )
    );
  } catch (error) {
    setPartnerUpdateError(
      error instanceof Error
        ? error.message
        : "Başvuru güncellenemedi."
    );
  } finally {
    setPartnerUpdatingId(null);
  }
}

const [totalShares, setTotalShares] = useState<number | null>(null);
const [remainingShares, setRemainingShares] = useState<number | null>(null);
const [sharesToSell, setSharesToSell] = useState("");
const [shareSaving, setShareSaving] = useState(false);
const [shareError, setShareError] = useState("");
const [shareSuccess, setShareSuccess] = useState("");
const [authorized, setAuthorized] = useState(false);
useEffect(() => {
  if (!authorized) return;

  let cancelled = false;

  async function loadActiveProperties() {
    setActivePropertiesLoading(true);
    setActivePropertiesError("");

    const { data, error } = await supabase
      .from("properties")
      .select(
        "id, title, city, country, country_code, state_code, state_name, district, price, currency, image, owner_id"
      )
      .eq("status", "active")
      .order("created_at", { ascending: false });

    if (cancelled) return;

    if (error) {
      setActivePropertiesError(
        "Aktif ilanlar yüklenemedi."
      );
    } else {
      setActiveProperties(data ?? []);
    }

    setActivePropertiesLoading(false);
  }

  loadActiveProperties();

  return () => {
    cancelled = true;
  };
}, [authorized]);
  const [shareSales, setShareSales] = useState<{
  id: number;
  shares_sold: number;
  remaining_before: number;
  remaining_after: number;
  admin_user_id: string;
  created_at: string;
  
cancelled_at: string | null;
cancelled_by: string | null;
cancellation_reason: string | null;

}[]>([]);

const [shareSalesLoading, setShareSalesLoading] = useState(false);
const [shareSalesError, setShareSalesError] = useState("");

const [cancellingSaleId, setCancellingSaleId] = useState<number | null>(null);
const [cancelSaleError, setCancelSaleError] = useState("");

useEffect(() => {
  if (!authorized) return;

  const loadShareSales = async () => {
    setShareSalesLoading(true);

    const { data, error } = await supabase
      .from("golden_life_share_sales")
      
.select(
  "id, shares_sold, remaining_before, remaining_after, admin_user_id, created_at, cancelled_at, cancelled_by, cancellation_reason"
)

      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      setShareSalesError("Satış geçmişi alınamadı.");
    } else {
      setShareSales(data ?? []);
      setShareSalesError("");
    }

    setShareSalesLoading(false);
  };

  loadShareSales();

  const interval = setInterval(loadShareSales, 30000);

  return () => clearInterval(interval);
}, [authorized]);

 
useEffect(() => {
  if (!authorized) return;

  let cancelled = false;

  async function loadPendingProperties() {
    setPendingPropertiesLoading(true);
    setPendingPropertiesError("");

    const { data, error } = await supabase
      .from("properties")
      .select(
        "id, title, city, country, country_code, state_code, state_name, district, price, currency, image, owner_id, created_at"
      )
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    if (cancelled) return;

    if (error) {
      console.error("Pending properties error:", error);
      setPendingPropertiesError(
        "Bekleyen ilanlar yüklenemedi."
      );
    } else {
      setPendingProperties(data ?? []);
    }

    setPendingPropertiesLoading(false);
  }

  loadPendingProperties();

  return () => {
    cancelled = true;
  };
}, [authorized]);

useEffect(() => {
  if (!authorized) return;

  const loadShares = async () => {
    const { data, error } = await supabase
      .from("golden_life_shares")
      .select("total_shares, remaining_shares")
      .eq("id", 1)
      .single();

    if (error) {
      setShareError("Hisse bilgileri alınamadı.");
      return;
    }

    setTotalShares(data.total_shares);
    setRemainingShares(data.remaining_shares);
    setShareError("");
  };

  loadShares();

  const interval = setInterval(loadShares, 30000);

  return () => clearInterval(interval);
}, [authorized]);

  const [loading, setLoading] = useState(true);
  const [totalPageViews, setTotalPageViews] = useState<number | null>(null);
const [uniqueVisitors, setUniqueVisitors] = useState(0);
  const [todayPageViews, setTodayPageViews] = useState<number | null>(null);
  const [dailyViews, setDailyViews] = useState<
  { date: string; views: number }[]
>([]);
   const [propertyDetails, setPropertyDetails] = useState<
  {
    id: number;
    title: string;
    city: string;
    country: string;
    image: string | null;
  }[]
>([]); 
  const [propertyViewCounts, setPropertyViewCounts] =
  useState<Record<string, number>>({});
  const [analyticsError, setAnalyticsError] = useState("");
const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
    
async function cancelShareSale(saleId: number) {
  if (cancellingSaleId !== null) return;

  setCancelSaleError("");

  const reason = window.prompt(
    "Satışın iptal nedenini yazın (en az 5 karakter):"
  );

  if (reason === null) return;

  if (reason.trim().length < 5) {
    setCancelSaleError("İptal nedeni en az 5 karakter olmalı.");
    return;
  }

  const confirmed = window.confirm(
    "Bu satış iptal edilecek ve hisseler geri eklenecek. Onaylıyor musunuz?"
  );

  if (!confirmed) return;

  setCancellingSaleId(saleId);

  try {
    const { data, error } = await supabase.rpc(
      "cancel_golden_life_sale",
      {
        p_sale_id: saleId,
        p_reason: reason.trim()
      }
    );

    if (error) throw error;

    setRemainingShares(data);

    
const { data: updatedSale, error: refreshError } = await supabase
  .from("golden_life_share_sales")
  .select("*")
  .eq("id", saleId)
  .single();

if (refreshError) {
  setCancelSaleError(
    "İptal başarılı, ancak satış geçmişi yenilenemedi."
  );
} else {
  setShareSales((previous) =>
    previous.map((sale) =>
      sale.id === saleId ? updatedSale : sale
    )
  );
}


    setShareSuccess("Satış iptal edildi. Hisseler geri eklendi.");
  } catch (error) {
    setCancelSaleError(
      error instanceof Error
        ? error.message
        : "Satış iptal edilemedi."
    );
  } finally {
    setCancellingSaleId(null);
  }
}

async function sellShares() {
  setShareError("");
  setShareSuccess("");

  const amount = Number(sharesToSell);

  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    remainingShares === null ||
    amount > remainingShares
  ) {
    setShareError("Geçerli bir hisse miktarı girin.");
    return;
  }

  const confirmed = window.confirm(
    `${amount} hisse satışı kaydedilecek. Onaylıyor musunuz?`
  );

  if (!confirmed) return;

  setShareSaving(true);

  try {
    const { data, error } = await supabase.rpc(
      "sell_golden_life_shares",
      { p_shares_sold: amount }
    );

    if (error) throw error;

    setRemainingShares(data);
    setSharesToSell("");
    setShareSuccess(
      `${amount} hisse satışı kaydedildi. Kalan: ${data}`
    );
  } catch (error) {
    setShareError(
      error instanceof Error
        ? error.message
        : "Satış kaydedilemedi."
    );
  } finally {
    setShareSaving(false);
  }
}
function exportToExcel() {
  const headers = [
    "Ad Soyad",
    "Telefon",
    "E-posta",
    "Başvuru Tarihi",
    "Durum"
  ];

  const escapeCSV = (value: unknown) => {
    let text = String(value ?? "");

    // Excel'de formül olarak çalışmasını önle
    if (/^[\s]*[=+\-@\t\r\n]/.test(text)) {
      text = "'" + text;
    }

    return '"' + text.replace(/"/g, '""') + '"';
  };

  const rows = leads.map((lead) => [
    lead.full_name,
    lead.phone,
    lead.email,
    lead.created_at
      ? new Date(lead.created_at).toLocaleString("tr-TR")
      : "",
    lead.status || "yeni"
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map(escapeCSV).join(";"))
    .join("\r\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "golden-life-basvurular.csv";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
async function updateLeadStatus(id: number, status: string) {
  const { error } = await supabase
    .from("golden_life_leads")
    .update({ status })
    .eq("id", id);

  if (error) {
    alert("Durum güncellenemedi: " + error.message);
    return;
  }

  setLeads((prev) =>
    prev.map((lead) =>
      lead.id === id ? { ...lead, status } : lead
    )
  );
}
async function saveLeadNote(id: number, notes: string) {
  const { data, error } = await supabase
    .from("golden_life_leads")
    .update({ notes })
    .eq("id", id)
    .select("id");

  if (error) {
    alert("Not kaydedilemedi: " + error.message);
    return;
  }

  if (!data || data.length === 0) {
    alert("Not kaydedilemedi. Veritabanı yetkilerini kontrol et.");
    return;
  }

  setLeads((prev) =>
    prev.map((lead) =>
      lead.id === id ? { ...lead, notes } : lead
    )
  );

  alert("Müşteri notu kaydedildi! ✅");
}
  async function saveFollowUpDate(id: number, follow_up_date: string) {
  const { data, error } = await supabase
    .from("golden_life_leads")
    .update({ follow_up_date: follow_up_date || null })
    .eq("id", id)
    .select("id");

  if (error || !data || data.length === 0) {
    alert("Takip tarihi kaydedilemedi: " + (error?.message || "Yetki hatası"));
    return;
  }

  setLeads((prev) =>
    prev.map((lead) =>
      lead.id === id ? { ...lead, follow_up_date } : lead
    )
  );

  alert("Takip tarihi kaydedildi! ✅");
}
  useEffect(() => {
    async function checkAdmin() {
      const { data: { user }, error } =
        await supabase.auth.getUser();

      if (error || !user) {
        router.replace("/giris");
        return;
      }

      const { data, error: adminError } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (adminError || !data) {
        router.replace("/");
        return;
      }
const { data: leadData, error: leadError } = await supabase
  .from("golden_life_leads")
  .select("*")
  .order("created_at", { ascending: false });

if (leadError) {
  console.error("Başvurular alınamadı:", leadError);
} else {
  setLeads(leadData || []);
}
      
const { data: sessionData } =
  await supabase.auth.getSession();

const accessToken = sessionData.session?.access_token;

if (accessToken) {
  try {
    const response = await fetch("/api/admin-analytics", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Analitik hatası");
    }

    setTotalPageViews(result.totalPageViews ?? 0);
setUniqueVisitors(result.uniqueVisitors ?? 0);
setTodayPageViews(result.todayPageViews ?? 0);
setDailyViews(result.dailyViews ?? []);
  setPropertyViewCounts(result.propertyViewCounts ?? {});  
setPropertyDetails(result.propertyDetails ?? []);
    setAnalyticsError("");
  } catch (error) {
    console.error("Analitik verisi alınamadı:", error);
    setAnalyticsError("Ziyaretçi verileri yüklenemedi.");
  }
}

      setAuthorized(true);
      setLoading(false);
    }

    checkAdmin();
  }, [router]);

useEffect(() => {
  if (!authorized) return;

  let active = true;

  async function loadPartnerApplications() {
    setPartnerLoading(true);
    setPartnerError("");

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        throw new Error("Yönetici oturumu bulunamadı.");
      }

      const response = await fetch(
        "/api/admin-partner-applications",
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Başvurular alınamadı."
        );
      }

      if (active) {
        setPartnerApplications(
          Array.isArray(result.applications)
            ? result.applications
            : []
        );
      }
    } catch (error) {
      if (active) {
        setPartnerError(
          error instanceof Error
            ? error.message
            : "Başvurular yüklenemedi."
        );
      }
    } finally {
      if (active) {
        setPartnerLoading(false);
      }
    }
  }

  loadPartnerApplications();

  return () => {
    active = false;
  };
}, [authorized]);

useEffect(() => {
  if (!authorized) return;

  let active = true;

  async function loadPropertyEditRequests() {
    setPropertyEditLoading(true);
    setPropertyEditError("");

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        throw new Error("Yönetici oturumu bulunamadı.");
      }

      const response = await fetch(
        "/api/admin-property-edits",
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Değişiklik talepleri alınamadı."
        );
      }

      if (active) {
        setPropertyEditRequests(
          Array.isArray(result.requests)
            ? result.requests
            : []
        );
      }
    } catch (error) {
      if (active) {
        setPropertyEditError(
          error instanceof Error
            ? error.message
            : "Değişiklik talepleri yüklenemedi."
        );
      }
    } finally {
      if (active) {
        setPropertyEditLoading(false);
      }
    }
  }

  loadPropertyEditRequests();

  return () => {
    active = false;
  };
}, [authorized]);
async function loadMemberships() {
  setMembershipsLoading(true);
  setMembershipsError("");

  try {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session?.access_token) {
      throw new Error("Yönetici oturumu bulunamadı.");
    }

    const response = await fetch(
      "/api/admin-memberships",
      {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        cache: "no-store",
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "Üyelikler yüklenemedi."
      );
    }

    setMemberships(
      Array.isArray(result.memberships)
        ? result.memberships
        : []
    );
  } catch (error) {
    setMembershipsError(
      error instanceof Error
        ? error.message
        : "Üyelikler yüklenemedi."
    );
  } finally {
    setMembershipsLoading(false);
  }
}

useEffect(() => {
  if (!authorized) return;

  if (activeSection === "memberships") {
    loadMemberships();
    loadMembershipHistory();
  }
}, [authorized, activeSection]);
  async function loadMembershipHistory() {
  setMembershipHistoryLoading(true);
  setMembershipHistoryError("");

  try {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session?.access_token) {
      throw new Error("Yönetici oturumu bulunamadı.");
    }

    const response = await fetch(
      "/api/admin-membership-history",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        cache: "no-store",
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "İşlem geçmişi yüklenemedi."
      );
    }

    setMembershipHistory(
      Array.isArray(result.history)
        ? result.history
        : []
    );

  } catch (error) {
    setMembershipHistoryError(
      error instanceof Error
        ? error.message
        : "Beklenmeyen bir hata oluştu."
    );
  } finally {
    setMembershipHistoryLoading(false);
  }
}
  async function manageMembership() {
  if (!selectedMembershipId || membershipUpdatingId) {
    return;
  }

  const reason = membershipReason.trim();

  if (reason.length < 5 || reason.length > 1000) {
    setMembershipsError(
      "İşlem gerekçesi 5-1000 karakter olmalıdır."
    );
    return;
  }

  const actionLabels = {
  extend_trial: "Deneme süresini uzatma",
  extend_subscription: "Abonelik süresini uzatma",
  renew_subscription: "Abonelik yenileme",
  grant_lifetime_free: "Ömür boyu ücretsiz üyelik",
  revoke_lifetime_free: "Ömür boyu ücretsiz üyeliği kaldırma",
};

  const days =
  membershipAction === "grant_lifetime_free" ||
  membershipAction === "revoke_lifetime_free"
    ? null
    : membershipDays;

  const confirmed = window.confirm(
    `${actionLabels[membershipAction]} işlemini ${
      days !== null ? `(${days} gün) ` : ""
    }onaylıyor musunuz?`
  );

  if (!confirmed) return;

  const requestId =
    membershipRequestId || crypto.randomUUID();

  setMembershipRequestId(requestId);
  setMembershipUpdatingId(selectedMembershipId);
  setMembershipsError("");
  setMembershipSuccess("");

  try {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session?.access_token) {
      throw new Error("Yönetici oturumu bulunamadı.");
    }

    const response = await fetch(
      "/api/admin-memberships",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          user_id: selectedMembershipId,
          action: membershipAction,
          days,
          reason,
          request_id: requestId,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
  if ([400, 401, 403].includes(response.status)) {
    setMembershipRequestId(null);
  }

  throw new Error(
    result.error || "Üyelik işlemi başarısız."
  );
}

    setMembershipSuccess(
      `Üyelik işlemi başarılı. ${
        result.restored_properties || 0
      } ilan geri yüklendi.`
    );

    setSelectedMembershipId(null);
    setMembershipReason("");
    setMembershipRequestId(null);

    await loadMemberships();
await loadMembershipHistory();
  } catch (error) {
    setMembershipsError(
      error instanceof Error
        ? error.message
        : "Beklenmeyen bir hata oluştu."
    );
  } finally {
    setMembershipUpdatingId(null);
  }
}
const adminMenu = [
  {
    id: "overview",
    label: "Genel Bakış",
    icon: LayoutDashboard,
  },
  {
    id: "active-properties",
    label: "Aktif İlanlar",
    icon: Building2,
  },
  {
    id: "pending-properties",
    label: "İlan Onayları",
    icon: ClipboardCheck,
    count: pendingProperties.length,
  },
  {
    id: "property-edits",
    label: "Değişiklik Talepleri",
    icon: FilePenLine,
    count: propertyEditRequests.length,
  },
  {
    id: "partners",
    label: "Emlakçı Başvuruları",
    icon: Users,
    count: partnerApplications.filter(
      (item) => (item.status || "new") === "new"
    ).length,
  },
  {
    id: "memberships",
    label: "Üyelik Yönetimi",
    icon: ShieldCheck,
  },
  {
  id: "property-inquiries",
  label: "Müşteri Talepleri (CRM)",
  icon: ContactRound,
},
  {
    id: "shares",
    label: "Hisse Yönetimi",
    icon: Coins,
  },
  {
    id: "sales",
    label: "Satış Geçmişi",
    icon: History,
  },
  {
    id: "leads",
    label: "Golden Life Müşterileri",
    icon: ContactRound,
    count: leads.filter(
      (lead) => (lead.status || "yeni") === "yeni"
    ).length,
  },
  {
    id: "analytics",
    label: "Ziyaretçi Analitiği",
    icon: BarChart3,
  },
    {
    id: "integrations",
    label: "İlan Entegrasyonları",
    icon: Network,
  },
{
  id: "showcase",
  label: "Vitrin Yönetimi",
  icon: Star,
},  
];

const currentSection = adminMenu.find(
  (item) => item.id === activeSection
);

function navigateAdmin(section: string) {
  setActiveSection(section);
  setMobileMenuOpen(false);
  window.scrollTo({ top: 0, behavior: "auto" });
}
  if (loading || !authorized) {
    return <main style={{ padding: 40 }}>
      Yetki kontrol ediliyor...
    </main>;
  }

  
return (
  <main className="velora-admin">

    <div
      className={`admin-overlay ${mobileMenuOpen ? "visible" : ""}`}
      onClick={() => setMobileMenuOpen(false)}
      aria-hidden="true"
    />

    <aside
      id="admin-sidebar"
      className={`admin-sidebar ${mobileMenuOpen ? "open" : ""}`}
    >
      <div className="admin-brand">
        <Globe2
          size={32}
          color="#c5a46b"
          style={{ marginBottom: 16 }}
        />

        <h1>VELORA PRIME ELITE</h1>
        <p>ADMINISTRATION CENTER</p>
      </div>

      <div className="admin-menu-label">
        Yönetim Merkezi
      </div>

      <nav
        className="admin-navigation"
        aria-label="Yönetim menüsü"
      >
        {adminMenu.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              type="button"
              className={`admin-nav-button ${
                activeSection === item.id ? "active" : ""
              }`}
              aria-current={
                activeSection === item.id ? "page" : undefined
              }
              onClick={() => navigateAdmin(item.id)}
            >
              <Icon size={19} />

              <span>{item.label}</span>

              {(item.count ?? 0) > 0 && (
                <span className="admin-nav-count">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="admin-sidebar-footer">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="admin-nav-button"
        >
          <ArrowUpRight size={19} />
          <span>Web Sitesini Gör</span>
        </a>

        <p>VELORA ADMIN 2.0</p>
        <p>Global Real Estate Management</p>
      </div>
    </aside>

    <div className="admin-main">

      <header className="admin-topbar">

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
          }}
        >
          <button
            type="button"
            className="admin-mobile-toggle"
            aria-label={
              mobileMenuOpen ? "Menüyü kapat" : "Menüyü aç"
            }
            aria-expanded={mobileMenuOpen}
            aria-controls="admin-sidebar"
            onClick={() =>
              setMobileMenuOpen(!mobileMenuOpen)
            }
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>

          <div>
            <h2 className="admin-page-title">
              {currentSection?.label || "Genel Bakış"}
            </h2>

            <p className="admin-page-subtitle">
              Velora Prime Elite Yönetim Merkezi
            </p>
          </div>
        </div>

        <div className="admin-user-badge">
          <ShieldCheck size={19} />
          Yönetici
        </div>

      </header>

<section
  className="admin-section"
  hidden={activeSection !== "overview"}
>
  <div style={{ margin: "24px 0" }}>
    <h2 style={{ color: "#e3c58d", marginBottom: 8 }}>
      Yönetim Merkezine Hoş Geldiniz
    </h2>

    <p style={{ color: "#96969e" }}>
      Velora Prime Elite platformunun güncel durumunu
      tek ekrandan takip edin.
    </p>
  </div>

  <div className="admin-stat-grid">
    {[
      {
        label: "Aktif İlanlar",
        value: activeProperties.length,
        icon: Building2,
        section: "active-properties",
      },
      {
        label: "Onay Bekleyen İlanlar",
        value: pendingProperties.length,
        icon: ClipboardCheck,
        section: "pending-properties",
      },
      {
        label: "Değişiklik Talepleri",
        value: propertyEditRequests.length,
        icon: FilePenLine,
        section: "property-edits",
      },
      {
        label: "Emlakçı Başvuruları",
        value: partnerApplications.length,
        icon: Users,
        section: "partners",
      },
      {
        label: "Golden Life Müşterileri",
        value: leads.length,
        icon: ContactRound,
        section: "leads",
      },
      {
        label: "Kalan Hisse",
        value: remainingShares ?? "—",
        icon: Coins,
        section: "shares",
      },
      {
        label: "Benzersiz Ziyaretçiler",
        value: analyticsError ? "—" : uniqueVisitors,
        icon: Globe2,
        section: "analytics",
      },
      {
        label: "Bugünkü Görüntülenme",
        value: todayPageViews ?? "—",
        icon: BarChart3,
        section: "analytics",
      },
    ].map((item) => {
      const Icon = item.icon;

      return (
        <button
          key={item.label}
          type="button"
          className="admin-stat-card"
          onClick={() => navigateAdmin(item.section)}
          style={{
            textAlign: "left",
            cursor: "pointer",
            width: "100%",
          }}
        >
          <div className="admin-stat-icon">
            <Icon size={23} />
          </div>

          <p className="admin-stat-label">
            {item.label}
          </p>

          <div className="admin-stat-value">
            {item.value.toLocaleString("tr-TR")}
          </div>
        </button>
      );
    })}
  </div>

  <div
    className="admin-dashboard-grid"
    style={{ marginTop: 24 }}
  >
    <div className="admin-panel">
      <h2>Hızlı İşlemler</h2>

      {adminMenu
        .filter((item) => item.id !== "overview")
        .map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              type="button"
              className="admin-quick-action"
              onClick={() => navigateAdmin(item.id)}
            >
              <Icon size={20} color="#c5a46b" />

              <strong>{item.label}</strong>

              <ChevronRight size={18} />
            </button>
          );
        })}
    </div>

    <div className="admin-panel">
      <h2>Platform Özeti</h2>

      <p style={{ color: "#96969e" }}>
        Toplam Sayfa Görüntülenmesi
      </p>

      <h2 style={{ color: "#e3c58d", fontSize: 32 }}>
        {totalPageViews?.toLocaleString("tr-TR") ?? "—"}
      </h2>

      <hr
        style={{
          border: 0,
          borderTop: "1px solid #303034",
          margin: "24px 0",
        }}
      />

      <p style={{ color: "#96969e" }}>
        Golden Life Toplam Hisse
      </p>

      <h2 style={{ color: "#e3c58d", fontSize: 28 }}>
        {totalShares?.toLocaleString("tr-TR") ?? "—"}
      </h2>

      <button
        type="button"
        className="admin-quick-action"
        onClick={() => navigateAdmin("analytics")}
      >
        <BarChart3 size={20} color="#c5a46b" />
        <strong>Detaylı Analitik</strong>
        <ArrowUpRight size={18} />
      </button>
    </div>
  </div>
</section>

   <section
  className="admin-section"
  hidden={activeSection !== "active-properties"}
  style={{
    background: "#18382c",
    color: "#ffffff",
    padding: 24,
    borderRadius: 16,
    margin: "24px 0"
  }}
>
  <h2 style={{ color: "#d6bd88" }}>
    🏠 Aktif İlan Yönetimi
  </h2>

  <p>Yayındaki İlan Sayısı: {activeProperties.length}</p>

  {activePropertiesLoading && (
    <p>Aktif ilanlar yükleniyor...</p>
  )}

  {activePropertiesError && (
    <p role="alert" style={{ color: "#ffb4b4" }}>
      {activePropertiesError}
    </p>
  )}

  {unpublishSuccess && (
    <p role="status" style={{ color: "#b8f0c8" }}>
      {unpublishSuccess}
    </p>
  )}

  {!activePropertiesLoading &&
    !activePropertiesError &&
    activeProperties.length === 0 && (
      <p>Yayında aktif ilan bulunmuyor.</p>
    )}

  <div style={{ display: "grid", gap: 16 }}>
    {activeProperties.map((property) => (
      <div key={property.id} style={{
        background: "#ffffff",
        color: "#222222",
        padding: 20,
        borderRadius: 12,
        overflowWrap: "anywhere"
      }}>
        {property.image && (
          <img
            src={property.image}
            alt={property.title}
            style={{
              width: "100%",
              maxWidth: 300,
              borderRadius: 10
            }}
          />
        )}

        <h3>{property.title}</h3>

        <p>İlan No: {property.id}</p>

        <p style={{
  color: "#18382c",
  fontWeight: 600,
  lineHeight: 1.6
}}>
  📍 {formatPropertyLocation(property)}
</p>

        <p>
          Fiyat: {property.price?.toLocaleString("tr-TR")}{" "}
          {property.currency}
        </p>

        <p style={{ color: "#15803d", fontWeight: 600 }}>
          🟢 Yayında
        </p>

        <button
          type="button"
          disabled={unpublishingId !== null}
          onClick={() => unpublishProperty(property.id)}
          style={{
            background: "#b91c1c",
            color: "#ffffff",
            padding: "12px 20px",
            border: "none",
            borderRadius: 8,
            fontWeight: 700,
            cursor: "pointer"
          }}
        >
          {unpublishingId === property.id
            ? "İşleniyor..."
            : "❌ Yayından Kaldır"}
        </button>
      </div>
    ))}
  </div>
</section>
<section
  className="admin-section"
  hidden={activeSection !== "property-edits"}
  style={{
    background: "#18382c",
    color: "#ffffff",
    padding: 24,
    borderRadius: 16,
    margin: "24px 0"
  }}
>
  <h2 style={{ color: "#d6bd88" }}>
    📝 Emlakçı İlan Değişiklik Talepleri
  </h2>

  <p>
    Onay Bekleyen Değişiklik: {propertyEditRequests.length}
  </p>

  {propertyEditLoading && (
    <p>Talepler yükleniyor...</p>
  )}

  {propertyEditError && (
    <p role="alert" style={{ color: "#ffb4b4" }}>
      {propertyEditError}
    </p>
  )}

  {propertyEditSuccess && (
    <p role="status" style={{ color: "#b8f0c8" }}>
      {propertyEditSuccess}
    </p>
  )}

  {!propertyEditLoading &&
    !propertyEditError &&
    propertyEditRequests.length === 0 && (
      <p>Bekleyen değişiklik talebi bulunmuyor.</p>
    )}

  <div style={{ display: "grid", gap: 16 }}>
    {propertyEditRequests.map((item) => (
      <div
        key={item.id}
        style={{
          background: "#ffffff",
          color: "#222222",
          padding: 20,
          borderRadius: 12,
          overflowWrap: "anywhere"
        }}
      >
        <h3>Değişiklik Talebi #{item.id}</h3>

        <p><strong>İlan No:</strong> {item.property_id}</p>

        <p>
          <strong>Talep Tarihi:</strong>{" "}
          {item.created_at
            ? new Date(item.created_at).toLocaleString("tr-TR")
            : "—"}
        </p>

        
{(() => {
  const changes = item.proposed_changes ?? {};

  const labels: Record<string, string> = {
    title: "İlan Başlığı",
    property_type: "Gayrimenkul Türü",
    country: "Ülke",
country_code: "Ülke Kodu",
state_code: "İl / Bölge Kodu",
state_name: "İl / Bölge",
city: "Şehir",
city_code: "Şehir Kodu",
district: "İlçe",
    street_address: "Adres",
    price: "Fiyat",
    currency: "Para Birimi",
    area_sqm: "Alan (m²)",
    beds: "Yatak Odası Sayısı",
    description: "İlan Açıklaması",
    image: "Kapak Fotoğrafı",
  };

  const safeImageUrl = (value: unknown): value is string => {
    if (typeof value !== "string") return false;

    try {
      const url = new URL(value);

      return (
        url.protocol === "https:" &&
        url.origin ===
          new URL(
            process.env.NEXT_PUBLIC_SUPABASE_URL!
          ).origin &&
        url.pathname.startsWith(
          "/storage/v1/object/public/property-images/"
        )
      );
    } catch {
      return false;
    }
  };

  const rawPhotos: unknown[] = Array.isArray(
    changes.additional_images
  )
    ? changes.additional_images
    : [];

  const newPhotos = rawPhotos.filter(safeImageUrl);

  const fields = Object.entries(changes).filter(
    ([key]) =>
      !["additional_images", "image", "description"].includes(key)
  );

  return (
    <div style={{ marginTop: 20 }}>
      <div
        style={{
          background: "#f8f6f0",
          border: "1px solid #e5dccb",
          borderRadius: 12,
          padding: 16,
          marginBottom: 20,
        }}
      >
        <span
          style={{
            color: "#947748",
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: 1,
          }}
        >
          VELORA PRIME ELITE
        </span>

        <h3
          style={{
            color: "#18382c",
            marginTop: 10,
            marginBottom: 12,
          }}
        >
          {String(
            changes.title ||
              `Gayrimenkul #${item.property_id}`
          )}
        </h3>

        <span
          style={{
            display: "inline-block",
            background: "#fff0cf",
            color: "#946200",
            padding: "7px 12px",
            borderRadius: 20,
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          Onay Bekliyor
        </span>

        <a
          href={`/ilan/${item.property_id}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "block",
            marginTop: 16,
            color: "#18382c",
            fontWeight: 600,
          }}
        >
          Mevcut Yayındaki İlanı Gör ↗
        </a>
      </div>

      {rawPhotos.length > 0 && (
        <section
          style={{
            background: "#faf9f6",
            border: "1px solid #e5dccb",
            padding: 14,
            borderRadius: 12,
            marginBottom: 24,
          }}
        >
          <h3
            style={{
              color: "#947748",
              marginTop: 0,
            }}
          >
            📷 Yeni Eklenen Fotoğraflar
          </h3>

          <p
            style={{
              color: "#15803d",
              fontWeight: 700,
            }}
          >
            {newPhotos.length} yeni fotoğraf
          </p>

          <p
            style={{
              fontSize: 13,
              color: "#666",
              lineHeight: 1.6,
            }}
          >
            Fotoğrafları büyütmek için üzerine
            dokunabilirsiniz. Onaylandığında mevcut
            ilan galerisine eklenecektir.
          </p>

          {newPhotos.length !== rawPhotos.length && (
            <p
              role="alert"
              style={{
                color: "#b91c1c",
                fontWeight: 600,
              }}
            >
              Bazı fotoğraf bağlantıları güvenlik
              kontrolünden geçemedi. Talebi onaylamadan
              önce kontrol edin.
            </p>
          )}

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(2, minmax(0, 1fr))",
              gap: 10,
              marginTop: 16,
            }}
          >
            {newPhotos.map((url, index) => (
              <a
                key={`${url}-${index}`}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "block",
                  position: "relative",
                  overflow: "hidden",
                  borderRadius: 10,
                  border: "1px solid #e5dccb",
                  background: "#ffffff",
                  textDecoration: "none",
                }}
              >
                <img
                  src={url}
                  alt={`Yeni fotoğraf ${index + 1}`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  style={{
                    display: "block",
                    width: "100%",
                    height: "clamp(110px, 25vw, 200px)",
                    objectFit: "cover",
                  }}
                />

                <div
                  style={{
                    padding: 8,
                    fontSize: 12,
                    color: "#18382c",
                    fontWeight: 600,
                    textAlign: "center",
                  }}
                >
                  Fotoğraf {index + 1} ↗
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {safeImageUrl(changes.image) && (
        <section style={{ marginBottom: 24 }}>
          <h4 style={{ color: "#18382c" }}>
            Kapak Fotoğrafı
          </h4>

          <a
            href={changes.image}
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              src={changes.image}
              alt="Önerilen kapak fotoğrafı"
              referrerPolicy="no-referrer"
              style={{
                width: "100%",
                maxWidth: 400,
                height: 200,
                objectFit: "cover",
                borderRadius: 10,
              }}
            />
          </a>
        </section>
      )}

      <h4 style={{ color: "#18382c" }}>
        📋 Gönderilen İlan Bilgileri
      </h4>

      <div
        style={{
          border: "1px solid #e5dccb",
          borderRadius: 10,
          overflow: "hidden",
          marginBottom: 20,
        }}
      >
        {fields.map(([key, value]) => (
          <div
            key={key}
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
              padding: "12px 14px",
              borderBottom: "1px solid #eee",
              background: "#faf9f6",
              fontSize: 14,
            }}
          >
            <strong style={{ color: "#666" }}>
              {labels[key] || key}
            </strong>

            <span
              style={{
                color: "#18382c",
                fontWeight: 600,
                overflowWrap: "anywhere",
              }}
            >
              {key === "price" &&
              typeof value === "number"
                ? `${value.toLocaleString("tr-TR")} ${
                    changes.currency || ""
                  }`
                : key === "area_sqm"
                ? `${String(value ?? "—")} m²`
                : String(value ?? "—")}
            </span>
          </div>
        ))}
      </div>

      {typeof changes.description === "string" && (
        <details
          style={{
            background: "#f8f6f0",
            border: "1px solid #e5dccb",
            borderRadius: 10,
            padding: 14,
            marginBottom: 20,
          }}
        >
          <summary
            style={{
              color: "#18382c",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            📝 İlan Açıklamasını Gör
          </summary>

          <p
            style={{
              whiteSpace: "pre-wrap",
              lineHeight: 1.7,
              fontSize: 14,
              color: "#444",
            }}
          >
            {changes.description}
          </p>
        </details>
      )}

      <details style={{ marginBottom: 20 }}>
        <summary
          style={{
            color: "#888",
            fontSize: 12,
            cursor: "pointer",
          }}
        >
          Teknik Kayıt Detayları
        </summary>

        <pre
          style={{
            background: "#f3f4f6",
            padding: 12,
            borderRadius: 8,
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
            fontSize: 11,
          }}
        >
          {JSON.stringify(changes, null, 2)}
        </pre>
      </details>

      <div
        style={{
          padding: 14,
          background: "#fff8e7",
          border: "1px solid #ead7a5",
          borderRadius: 10,
          color: "#856404",
          fontSize: 13,
          lineHeight: 1.6,
        }}
      >
        ⚠️ Onaylamadan önce fotoğrafları ve gönderilen
        ilan bilgilerini kontrol ediniz. Onay işlemi
        talepteki tüm değişiklikleri kapsar.
      </div>
    </div>
  );
})()}


        <div style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 12,
          marginTop: 18
        }}>
          <button
            type="button"
            disabled={propertyEditUpdatingId !== null}
            onClick={() =>
              reviewPropertyEdit(item.id, "approved")
            }
            style={{
              background: "#18382c",
              color: "#ffffff",
              padding: "12px 18px",
              border: "none",
              borderRadius: 8,
              fontWeight: 700
            }}
          >
            {propertyEditUpdatingId === item.id
              ? "İşleniyor..."
              : "✅ Değişikliği Onayla"}
          </button>

          <button
            type="button"
            disabled={propertyEditUpdatingId !== null}
            onClick={() =>
              reviewPropertyEdit(item.id, "rejected")
            }
            style={{
              background: "#b91c1c",
              color: "#ffffff",
              padding: "12px 18px",
              border: "none",
              borderRadius: 8,
              fontWeight: 700
            }}
          >
            {propertyEditUpdatingId === item.id
              ? "İşleniyor..."
              : "❌ Değişikliği Reddet"}
          </button>
        </div>
      </div>
    ))}
  </div>
</section>
<section
  className="admin-section"
  hidden={activeSection !== "memberships"}
  style={{
    background: "#18382c",
    color: "#ffffff",
    padding: 24,
    borderRadius: 16,
    margin: "24px 0",
  }}
>
  <h2 style={{ color: "#d6bd88", marginTop: 0 }}>
    👑 Üyelik Yönetimi
  </h2>

  <p>
    Toplam Üye: {memberships.length}
  </p>

  <button
    type="button"
    onClick={loadMemberships}
    disabled={membershipsLoading}
    style={{
      background: "#d6bd88",
      color: "#18382c",
      padding: "12px 20px",
      border: "none",
      borderRadius: 8,
      fontWeight: 700,
      marginBottom: 20,
      cursor: "pointer",
    }}
  >
    {membershipsLoading
      ? "Yükleniyor..."
      : "↻ Üyelikleri Yenile"}
  </button>

  {membershipsError && (
    <p role="alert" style={{ color: "#ffb4b4" }}>
      {membershipsError}
    </p>
  )}

  {membershipSuccess && (
    <p role="status" style={{ color: "#b8f0c8" }}>
      {membershipSuccess}
    </p>
  )}

  {!membershipsLoading &&
    !membershipsError &&
    memberships.length === 0 && (
      <p>Henüz üyelik kaydı bulunmuyor.</p>
    )}

  <div style={{ display: "grid", gap: 16 }}>
    {memberships.map((member) => (
      <div
        key={member.user_id}
        style={{
          background: "#ffffff",
          color: "#222222",
          padding: 20,
          borderRadius: 12,
          overflowWrap: "anywhere",
        }}
      >
        <h3 style={{ color: "#18382c" }}>
          {member.agency_name || "Emlak Ofisi"}
        </h3>
{member.status === "active" && (
  <button
    type="button"
    disabled={
      membershipUpdatingId !== null ||
      membershipRequestId !== null
    }
    onClick={() => {
      setSelectedMembershipId(member.user_id);
      setMembershipAction(
       member.lifetime_free
  ? "revoke_lifetime_free" : 
        member.trial_ends_at &&
        new Date(member.trial_ends_at).getTime() > Date.now() &&
        !member.subscription_ends_at
          ? "extend_trial"
          : "renew_subscription"
      );
      setMembershipDays(30);
      setMembershipReason("");
      setMembershipRequestId(null);
      setMembershipsError("");
      setMembershipSuccess("");
    }}
    style={{
      width: "100%",
      padding: "12px 16px",
      background: "#d6bd88",
      color: "#111111",
      border: "none",
      borderRadius: 8,
      fontWeight: 700,
      marginBottom: 12,
      cursor: "pointer",
    }}
  >
    ⚙️ Üyeliği Yönet
  </button>
)}
    {selectedMembershipId === member.user_id && (
  <div
    style={{
      display: "grid",
      gap: 12,
      padding: 16,
      marginBottom: 16,
      background: "#171717",
      color: "#ffffff",
      border: "1px solid #d6bd88",
      borderRadius: 12,
    }}
  >
    <h4 style={{ color: "#d6bd88", margin: 0 }}>
      Üyelik İşlemleri
    </h4>

    <label>İşlem türü</label>

    <select
      value={membershipAction}
      disabled={membershipRequestId !== null}
      onChange={(e) =>
        setMembershipAction(
          e.target.value as typeof membershipAction
        )
      }
      style={{ padding: 12, borderRadius: 8 }}
    >
    {member.lifetime_free ? (
  <option value="revoke_lifetime_free">
    Ömür boyu ücretsiz üyeliği kaldır
  </option>
) : (
  <>  
      {member.trial_ends_at &&
        new Date(member.trial_ends_at).getTime() > Date.now() &&
        !member.subscription_ends_at && (
          <option value="extend_trial">
            Ücretsiz denemeyi uzat
          </option>
        )}

      {member.subscription_ends_at &&
        new Date(member.subscription_ends_at).getTime() > Date.now() && (
          <option value="extend_subscription">
            Aboneliğe ücretsiz süre ekle
          </option>
        )}

      <option value="renew_subscription">
        Aboneliği manuel yenile
      </option>

      <option value="grant_lifetime_free">
  Ömür boyu ücretsiz üyelik
</option>
  </>
)}
</select>

    {membershipAction !== "grant_lifetime_free" &&
 membershipAction !== "revoke_lifetime_free" && (
      <>
        <label>Eklenecek süre</label>

        <select
          value={membershipDays}
          disabled={membershipRequestId !== null}
          onChange={(e) =>
            setMembershipDays(Number(e.target.value))
          }
          style={{ padding: 12, borderRadius: 8 }}
        >
          {[7, 15, 30, 90, 365].map((days) => (
            <option key={days} value={days}>
              {days} gün
            </option>
          ))}
        </select>
      </>
    )}

    <label>İşlem gerekçesi (zorunlu)</label>

    <textarea
      value={membershipReason}
      disabled={membershipRequestId !== null}
      onChange={(e) =>
        setMembershipReason(e.target.value)
      }
      placeholder="İşlem gerekçesini yazınız..."
      maxLength={1000}
      rows={3}
      style={{
        padding: 12,
        borderRadius: 8,
        width: "100%",
        boxSizing: "border-box",
      }}
    />

    <button
      type="button"
      onClick={manageMembership}
      disabled={
        membershipUpdatingId !== null ||
        membershipReason.trim().length < 5
      }
      style={{
        background: "#d6bd88",
        color: "#111111",
        padding: 12,
        border: "none",
        borderRadius: 8,
        fontWeight: 700,
      }}
    >
      {membershipUpdatingId
        ? "İşleniyor..."
        : membershipRequestId
          ? "Aynı İşlemi Tekrar Dene"
          : "İşlemi Onayla"}
    </button>

    <button
      type="button"
      disabled={
        membershipUpdatingId !== null ||
        membershipRequestId !== null
      }
      onClick={() => {
        setSelectedMembershipId(null);
        setMembershipReason("");
        setMembershipRequestId(null);
        setMembershipsError("");
      }}
      style={{
        background: "transparent",
        color: "#d6bd88",
        border: "1px solid #d6bd88",
        padding: 12,
        borderRadius: 8,
      }}
    >
      Vazgeç
    </button>

    {membershipRequestId && !membershipUpdatingId && (
      <p style={{ fontSize: 13, color: "#d6bd88" }}>
        İşlem sonucu doğrulanamadıysa aynı işlemi
        tekrar deneyin.
      </p>
    )}
  </div>
)}    
        <p>
          <strong>Paket:</strong>{" "}
          {member.package_name || "—"}
        </p>

        <p>
          <strong>Hesap Durumu:</strong>{" "}
          {member.status || "—"}
        </p>

        <p>
          <strong>İlan Limiti:</strong>{" "}
          {member.unlimited_listings
            ? "Sınırsız ♾️"
            : member.listing_limit}
        </p>

        <p>
          <strong>Ömür Boyu Ücretsiz:</strong>{" "}
          {member.lifetime_free ? "Evet 👑" : "Hayır"}
        </p>

        <p>
          <strong>Deneme Başlangıcı:</strong>{" "}
          {member.trial_started_at
            ? new Date(member.trial_started_at)
                .toLocaleString("tr-TR")
            : "—"}
        </p>

        <p>
          <strong>Deneme Bitişi:</strong>{" "}
          {member.trial_ends_at
            ? new Date(member.trial_ends_at)
                .toLocaleString("tr-TR")
            : "—"}
        </p>

        <p>
          <strong>Abonelik Bitişi:</strong>{" "}
          {member.subscription_ends_at
            ? new Date(member.subscription_ends_at)
                .toLocaleString("tr-TR")
            : "—"}
        </p>
      </div>
    ))}
  </div>
  <div
  style={{
    marginTop: 32,
    paddingTop: 24,
    borderTop: "1px solid #d6bd88",
  }}
>
  <h2 style={{ color: "#d6bd88" }}>
    📋 Üyelik İşlem Geçmişi
  </h2>

  <p>
    Toplam Gösterilen İşlem: {membershipHistory.length}
  </p>

  <button
    type="button"
    onClick={loadMembershipHistory}
    disabled={membershipHistoryLoading}
    style={{
      background: "#d6bd88",
      color: "#111111",
      padding: "12px 18px",
      border: "none",
      borderRadius: 8,
      fontWeight: 700,
      marginBottom: 16,
    }}
  >
    {membershipHistoryLoading
      ? "Yükleniyor..."
      : "↻ Geçmişi Yenile"}
  </button>

  {membershipHistoryError && (
    <p role="alert" style={{ color: "#ff9999" }}>
      {membershipHistoryError}
    </p>
  )}

  {!membershipHistoryLoading &&
    !membershipHistoryError &&
    membershipHistory.length === 0 && (
      <p>Henüz üyelik işlemi bulunmuyor.</p>
    )}

  <div style={{ display: "grid", gap: 16 }}>
    {membershipHistory.map((item) => {
      const labels: Record<string, string> = {
        extend_trial: "Ücretsiz deneme uzatıldı",
        extend_subscription: "Aboneliğe ek süre verildi",
        renew_subscription: "Abonelik yenilendi",
        grant_lifetime_free: "Ömür boyu ücretsiz üyelik",
        revoke_lifetime_free: "Ücretsiz üyelik kaldırıldı",
      };

      const formatDate = (value?: string | null) =>
        value
          ? new Date(value).toLocaleString("tr-TR")
          : "—";

      const isTrial = item.action === "extend_trial";

      const isLifetime =
        item.action === "grant_lifetime_free" ||
        item.action === "revoke_lifetime_free";

      return (
        <div
          key={item.id}
          style={{
            background: "#222222",
            color: "#ffffff",
            padding: 18,
            border: "1px solid #444444",
            borderRadius: 12,
            overflowWrap: "anywhere",
          }}
        >
          <h3 style={{ color: "#d6bd88", marginTop: 0 }}>
            {item.agency_name}
          </h3>

          <p style={{ color: "#b8f0c8", fontWeight: 700 }}>
            {labels[item.action] || item.action}
            {item.days_added !== null
              ? ` (+${item.days_added} gün)`
              : ""}
          </p>

          {isLifetime ? (
            <>
              <p>
                <strong>Önceki Durum:</strong>{" "}
                {item.previous_values.lifetime_free
                  ? "Ücretsiz"
                  : "Standart"}
              </p>

              <p>
                <strong>Yeni Durum:</strong>{" "}
                {item.new_values.lifetime_free
                  ? "Ömür boyu ücretsiz"
                  : "Standart"}
              </p>
            </>
          ) : (
            <>
              <p>
                <strong>Önceki Bitiş:</strong>{" "}
                {formatDate(
                  isTrial
                    ? item.previous_values.trial_ends_at
                    : item.previous_values.subscription_ends_at
                )}
              </p>

              <p>
                <strong>Yeni Bitiş:</strong>{" "}
                {formatDate(
                  isTrial
                    ? item.new_values.trial_ends_at
                    : item.new_values.subscription_ends_at
                )}
              </p>
            </>
          )}

          <p>
            <strong>Geri Yüklenen İlan:</strong>{" "}
            {item.restored_properties}
          </p>

          <p>
            <strong>İşlem Gerekçesi:</strong>{" "}
            {item.reason}
          </p>

          <p>
            <strong>İşlem Tarihi:</strong>{" "}
            {formatDate(item.created_at)}
          </p>

          <details>
            <summary style={{ color: "#d6bd88" }}>
              Teknik işlem detayları
            </summary>

            <p>Yönetici: {item.admin_user_id}</p>
            <p>İşlem No: {item.id}</p>
            <p>İstek Kimliği: {item.request_id || "—"}</p>
          </details>
        </div>
      );
    })}
  </div>
</div>
</section>
<section
  className="admin-section"
  hidden={activeSection !== "pending-properties"}
  style={{
    background: "#18382c",
    color: "#ffffff",
    padding: 24,
    borderRadius: 16,
    margin: "24px 0"
  }}
>
  <h2 style={{ color: "#d6bd88" }}>
    🏠 Onay Bekleyen Gayrimenkul İlanları
  </h2>

  <p>Bekleyen İlan: {pendingProperties.length}</p>

  {pendingPropertiesLoading && (
    <p>İlanlar yükleniyor...</p>
  )}

  {pendingPropertiesError && (
    <p role="alert" style={{ color: "#ffb4b4" }}>
      {pendingPropertiesError}
    </p>
  )}

  {!pendingPropertiesLoading &&
    !pendingPropertiesError &&
    pendingProperties.length === 0 && (
      <p>Onay bekleyen ilan bulunmuyor.</p>
    )}

  <div style={{ display: "grid", gap: 16 }}>
    {pendingProperties.map((property) => (
      <div key={property.id} style={{
        background: "#ffffff",
        color: "#222222",
        padding: 20,
        borderRadius: 12
      }}>
        {property.image && (
          <img
            src={property.image}
            alt={property.title}
            style={{
              width: "100%",
              maxWidth: 300,
              borderRadius: 10
            }}
          />
        )}

        <h3>{property.title}</h3>

        <p style={{
  color: "#18382c",
  fontWeight: 600,
  lineHeight: 1.6
}}>
  📍 {formatPropertyLocation(property)}
</p>

        <p>
          Fiyat: {property.price?.toLocaleString("tr-TR")}{" "}
          {property.currency}
        </p>

        <p>
          İlan No: {property.id}
        </p>

        <p style={{ color: "#b45309" }}>
          Durum: Onay Bekliyor
        </p>
        
<div
  style={{
    display: "flex",
    gap: 12,
    flexWrap: "wrap",
    marginTop: 18
  }}
>
  <button
    type="button"
    disabled={propertyUpdatingId !== null}
    onClick={() =>
      updatePropertyStatus(property.id, "active")
    }
    style={{
      background: "#18382c",
      color: "#ffffff",
      padding: "12px 20px",
      border: "none",
      borderRadius: 8,
      fontWeight: 700,
      cursor: "pointer"
    }}
  >
    {propertyUpdatingId === property.id
      ? "İşleniyor..."
      : "✅ İlanı Onayla"}
  </button>

  <button
    type="button"
    disabled={propertyUpdatingId !== null}
    onClick={() =>
      updatePropertyStatus(property.id, "rejected")
    }
    style={{
      background: "#b91c1c",
      color: "#ffffff",
      padding: "12px 20px",
      border: "none",
      borderRadius: 8,
      fontWeight: 700,
      cursor: "pointer"
    }}
  >
    {propertyUpdatingId === property.id
      ? "İşleniyor..."
      : "❌ İlanı Reddet"}
  </button>
</div>

      </div>
    ))}
  </div>
  
{propertyUpdateError && (
  <p role="alert" style={{
    color: "#ffb4b4",
    marginTop: 16,
    fontWeight: 600
  }}>
    {propertyUpdateError}
  </p>
)}

{propertyUpdateSuccess && (
  <p role="status" style={{
    color: "#b8f0c8",
    marginTop: 16,
    fontWeight: 600
  }}>
    {propertyUpdateSuccess}
  </p>
)}

</section>

<section
  className="admin-section"
  hidden={activeSection !== "partners"}
  style={{
    background: "#18382c",
    color: "#ffffff",
    padding: 24,
    borderRadius: 16,
    margin: "24px 0"
  }}
>
  <h2 style={{ color: "#d6bd88", marginTop: 0 }}>
    🏢 Emlakçı Üyelik Başvuruları
  </h2>

  <p>
    Toplam Başvuru: {partnerApplications.length}
  </p>

  {partnerLoading && (
    <p>Başvurular yükleniyor...</p>
  )}

  {partnerError && (
    <p role="alert" style={{ color: "#ffb4b4" }}>
      {partnerError}
    </p>
  )}

  {!partnerLoading &&
    !partnerError &&
    partnerApplications.length === 0 && (
      <p>Henüz üyelik başvurusu bulunmuyor.</p>
    )}

  <div style={{ display: "grid", gap: 16 }}>
    {partnerApplications.map((application) => (
      <div
        key={application.id}
        style={{
          background: "#ffffff",
          color: "#222222",
          padding: 20,
          borderRadius: 12,
          overflowWrap: "anywhere"
        }}
      >
        <h3 style={{ color: "#18382c" }}>
          {application.agency_name || "Emlak Ofisi"}
        </h3>

        <p><strong>Yetkili:</strong> {application.full_name || "—"}</p>
        <p><strong>E-posta:</strong> {application.email || "—"}</p>
        <p><strong>Telefon:</strong> {application.phone || "—"}</p>
        <p>
          <strong>Konum:</strong>{" "}
          {[application.city, application.country]
            .filter(Boolean).join(", ") || "—"}
        </p>

        <p>
          <strong>Seçilen Paket:</strong>{" "}
          {application.package_name || "—"}
        </p>

        <p>
          <strong>Aylık Ücret:</strong>{" "}
          {application.monthly_price_eur ?? "—"} €
        </p>

        <p>
          <strong>İlan Limiti:</strong>{" "}
          {application.listing_limit ?? "—"}
        </p>

        <p>
          <strong>Başvuru Tarihi:</strong>{" "}
          {new Date(application.created_at)
            .toLocaleString("tr-TR")}
        </p>

        
<div style={{ marginTop: 18 }}>
  <strong>Başvuru Durumu:</strong>

  <select
    value={application.status || "new"}
    disabled={partnerUpdatingId !== null}
    onChange={(e) =>
      updatePartnerStatus(
        application.id,
        e.target.value
      )
    }
    style={{
      display: "block",
      width: "100%",
      maxWidth: 300,
      marginTop: 10,
      padding: 12,
      borderRadius: 8,
      border: "1px solid #b89b68",
      background: "#ffffff",
      color: "#18382c",
      fontSize: 15,
      fontWeight: 600
    }}
  >
    <option value="new">🟢 Yeni Başvuru</option>
    <option value="contacted">
      🔵 İletişime Geçildi
    </option>
    <option value="rejected">
      🔴 Reddedildi
    </option>
    <option value="approved" disabled>
      🟡 Onaylandı (Şimdilik Kapalı)
    </option>
  </select>

  {partnerUpdatingId === application.id && (
    <p>Güncelleniyor...</p>
  )}

  {partnerUpdateError && (
    <p role="alert" style={{ color: "#b91c1c" }}>
      {partnerUpdateError}
    </p>
  )}
  

{["new", "contacted"].includes(application.status ?? "new") && (

  <button
    type="button"
    
  disabled={partnerUpdatingId !== null}
  onClick={() => approvePartnerApplication(application.id)}

    style={{
      marginTop: 12,
      padding: "12px 20px",
      borderRadius: 8,
      border: "none",
      background: "#b89b68",
      color: "#18382c",
      fontWeight: 700,
      opacity: 0.6,
      cursor: "not-allowed"
    }}
  >
    ✓ Başvuruyu Onayla
  </button>
)}

</div>


        {application.message && (
          <p>
            <strong>Mesaj:</strong> {application.message}
          </p>
        )}
      </div>
    ))}
  </div>
</section>
 
<section
  className="admin-section"
  hidden={activeSection !== "shares"}
  style={{
    background: "#18382c",
    color: "#ffffff",
    padding: 24,
    borderRadius: 16,
    margin: "24px 0"
  }}
>
  <h2 style={{ color: "#d6bd88", marginTop: 0 }}>
    Golden Life — Hisse Yönetimi
  </h2>

  <div style={{
    display: "flex",
    gap: 20,
    flexWrap: "wrap",
    marginBottom: 20
  }}>
    <div>
      <p>Toplam Hisse</p>
      <h2>{totalShares?.toLocaleString("tr-TR") ?? "—"}</h2>
    </div>
    <div>
      <p>Satılan Hisse</p>
      <h2>
        {totalShares !== null && remainingShares !== null
          ? (totalShares - remainingShares).toLocaleString("tr-TR")
          : "—"}
      </h2>
    </div>
    <div>
      <p>Kalan Hisse</p>
      <h2 style={{ color: "#d6bd88" }}>
        {remainingShares?.toLocaleString("tr-TR") ?? "—"}
      </h2>
    </div>
  </div>

  <label htmlFor="shares-to-sell">
    Satılan Hisse Miktarı
  </label>

  <input
    id="shares-to-sell"
    type="number"
    min="1"
    max={remainingShares ?? undefined}
    step="1"
    value={sharesToSell}
    onChange={(e) => setSharesToSell(e.target.value)}
    placeholder="Örneğin: 5"
    style={{
      display: "block",
      width: "100%",
      maxWidth: 300,
      padding: 12,
      margin: "12px 0",
      borderRadius: 8,
      border: "1px solid #d6bd88",
      color: "#222",
      background: "#ffffff"
    }}
  />

  <button
    type="button"
    onClick={sellShares}
    disabled={shareSaving || remainingShares === null}
    style={{
      background: "#d6bd88",
      color: "#18382c",
      padding: "12px 24px",
      border: "none",
      borderRadius: 8,
      fontWeight: 700,
      cursor: "pointer"
    }}
  >
    {shareSaving ? "Kaydediliyor..." : "Satışı Onayla"}
  </button>

  {shareError && (
    <p role="alert" style={{ color: "#ffb4b4" }}>
      {shareError}
    </p>
  )}

  {shareSuccess && (
    <p role="status" style={{ color: "#b8f0c8" }}>
      {shareSuccess}
    </p>
  )}
</section>
  
<section
  className="admin-section"
  hidden={activeSection !== "sales"}
  style={{
    background: "#18382c",
    color: "#ffffff",
    padding: 24,
    borderRadius: 16,
    margin: "24px 0"
  }}
>
  <h2 style={{ color: "#d6bd88", marginTop: 0 }}>
    Golden Life — Satış Geçmişi
  </h2>

  {shareSalesLoading && shareSales.length === 0 ? (
    <p>Satış kayıtları yükleniyor...</p>
  ) : shareSalesError ? (
    <p role="alert" style={{ color: "#ffb4b4" }}>
      {shareSalesError}
    </p>
  ) : shareSales.length === 0 ? (
    <p>Henüz yeni satış kaydı bulunmuyor.</p>
  ) : (
    <div style={{ overflowX: "auto" }}>
      <table style={{
        width: "100%",
        borderCollapse: "collapse",
        minWidth: 520,
        textAlign: "left"
      }}>
        <thead>
          <tr style={{ color: "#d6bd88" }}>
            <th style={{ padding: 12 }}>Tarih</th>
            <th style={{ padding: 12 }}>Satılan</th>
            <th style={{ padding: 12 }}>Önce</th>
            <th style={{ padding: 12 }}>Kalan</th>
         
<th style={{ padding: 12 }}>İptal İşlemi</th>

          </tr>
        </thead>
        <tbody>
          {shareSales.map((sale) => (
            <tr key={sale.id} style={{
              borderTop: "1px solid #ffffff30"
            }}>
              <td style={{ padding: 12 }}>
                {new Date(sale.created_at).toLocaleString("tr-TR")}
              </td>
              <td style={{ padding: 12 }}>
                {sale.shares_sold}
              </td>
              <td style={{ padding: 12 }}>
                {sale.remaining_before}
              </td>
              <td style={{ padding: 12, color: "#d6bd88" }}>
                {sale.remaining_after}
              </td>
              
<td style={{ padding: 12 }}>
  {sale.cancelled_at ? (
    <div>
      <strong style={{ color: "#b8f0c8" }}>
        İptal Edildi
      </strong>
      <p style={{ fontSize: 12 }}>
        {sale.cancellation_reason}
      </p>
    </div>
  ) : (
    <button
      type="button"
      disabled={cancellingSaleId !== null}
      onClick={() => cancelShareSale(sale.id)}
      style={{
        background: "#d6bd88",
        color: "#18382c",
        padding: "10px 14px",
        border: "none",
        borderRadius: 8,
        fontWeight: 600,
        cursor: "pointer"
      }}
    >
      {cancellingSaleId === sale.id
        ? "İptal ediliyor..."
        : "Satışı İptal Et"}
    </button>
  )}
</td>

            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}
  
{cancelSaleError && (
  <p
    role="alert"
    style={{
      color: "#ffb4b4",
      marginTop: 16,
      fontWeight: 600
    }}
  >
    {cancelSaleError}
  </p>
)}

</section>
   <div
  className="admin-section"
  hidden={activeSection !== "property-inquiries"}
>
  {activeSection === "property-inquiries" && (
    <PropertyInquiries />
  )}
</div>   
   <div
  className="admin-section"
  hidden={activeSection !== "integrations"}
>
  {activeSection === "integrations" && (
    <IntegrationCenter />
  )}
</div>   
 <div
  className="admin-section"
  hidden={activeSection !== "showcase"}
>
  {activeSection === "showcase" && (
    <HomepageShowcase />
  )}
</div>     
<div
  className="admin-section"
  hidden={activeSection !== "analytics"}
  style={{ color: "#222" }}
>
<div
  style={{
    background: "#18382c",
    color: "#ffffff",
    padding: 24,
    borderRadius: 16,
    marginTop: 24,
    marginBottom: 24,
  }}
>
  <h2 style={{ color: "#d6bd88", marginTop: 0 }}>
    📊 Ziyaretçi Analitiği
  </h2>

  <p style={{ color: "#e8e5dc" }}>
  VELORA PRIME ELITE ziyaretçi ve ilan performans merkezi
</p>

  <div
    style={{
      background: "rgba(255,255,255,0.08)",
      padding: 18,
      borderRadius: 12,
      marginTop: 18,
    }}
  >
    
<strong>📈 Toplam Sayfa Görüntülenmesi</strong>

<div
  style={{
    fontSize: 36,
    fontWeight: "bold",
    color: "#d6bd88",
    marginTop: 12,
  }}
>
  {analyticsError
    ? "Veri alınamadı"
    : totalPageViews === null
      ? "Yükleniyor..."
      : totalPageViews.toLocaleString("tr-TR")}
</div>
<div
  style={{
    background: "rgba(255,255,255,0.08)",
    padding: 18,
    borderRadius: 12,
    marginTop: 12,
  }}
>
  <strong>📅 Bugünkü Sayfa Görüntülemeleri</strong>

  <div
    style={{
      fontSize: 36,
      fontWeight: "bold",
      color: "#d6bd88",
      marginTop: 12,
    }}
  >
    {analyticsError
      ? "Veri alınamadı"
      : todayPageViews === null
        ? "Yükleniyor..."
        : todayPageViews.toLocaleString("tr-TR")}
  </div>
</div>
{analyticsError && (
  <p style={{ color: "#ffb4a8" }}>
    {analyticsError}
  </p>
)}

 <div
  style={{
    background: "rgba(255, 255, 255, 0.08)",
    padding: 18,
    borderRadius: 12,
    marginTop: 12,
  }}
>
  <strong>👥 Benzersiz Ziyaretçiler</strong>

  <div
    style={{
      fontSize: 36,
      fontWeight: "bold",
      color: "#d6bd88",
      marginTop: 12,
    }}
  >
    {analyticsError
      ? "Veri alınamadı"
            : uniqueVisitors.toLocaleString("tr-TR")}
  </div>
</div>
</div>
</div>
<div style={{
  background: "#ffffff",
  border: "1px solid #e5dccb",
  borderRadius: 16,
  padding: 20,
  marginBottom: 24
}}>
  <h3 style={{ color: "#18382c" }}>
    📊 Son 7 Günlük Sayfa Görüntülenmeleri
  </h3>

  <div style={{
    display: "flex",
    alignItems: "flex-end",
    gap: 10,
    height: 220,
    marginTop: 25
  }}>
    {dailyViews.map((day) => {
      const maxViews = Math.max(
        1,
        ...dailyViews.map((item) => item.views)
      );

      const height = (day.views / maxViews) * 160;

      return (
        <div
          key={day.date}
          style={{
            flex: 1,
            minWidth: 0,
            textAlign: "center"
          }}
        >
          <div style={{
            fontSize: 13,
            marginBottom: 8,
            color: "#18382c"
          }}>
            {day.views}
          </div>

          <div style={{
            height: Math.max(height, 3),
            background: "#b89b68",
            borderRadius: "6px 6px 0 0"
          }} />

          <div style={{
            fontSize: 11,
            marginTop: 10,
            color: "#666"
          }}>
            {day.date.slice(5)}
          </div>
        </div>
      );
    })}
  </div>
</div>
     <div style={{
  marginTop: 35,
  marginBottom: 35,
  padding: 25,
  background: "#ffffff",
  border: "1px solid #e5dac5",
  borderRadius: 16
}}>
  <h3 style={{ color: "#18382c" }}>
    🏠 En Çok Görüntülenen İlanlar
  </h3>

  {Object.entries(propertyViewCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([propertyId, views]) => (
      <div
        key={propertyId}
        style={{
  display: "flex",
  flexWrap: "nowrap",
  alignItems: "center",
  justifyContent: "flex-start",
  gap: 12,
  padding: "16px 0",
  borderBottom: "1px solid #eee"
}}
      >
        {(() => {
  const property = propertyDetails.find(
    (item) => String(item.id) === String(propertyId)
  );

  return property?.image ? (
    <img
      src={property.image}
      alt={property.title}
      style={{
        width: 90,
        height: 70,
        objectFit: "cover",
        borderRadius: 10,
        flexShrink: 0
      }}
    />
  ) : null;
})()}
        <div
  style={{
    flex: 1,
    minWidth: 0
  }}
>
        <a
          href={`/ilan/${propertyId}`}
          style={{
  color: "#18382c",
  fontWeight: 600,
  fontSize: 15,
  lineHeight: 1.5,
  textDecoration: "none",
  overflowWrap: "anywhere"
}}
        >
          {propertyDetails.find(
  (item) => String(item.id) === String(propertyId)
)?.title || `İlan #${propertyId}`}
        </a>
<div
  style={{
    fontSize: 12,
    color: "#777",
    marginTop: 5
  }}
>
  {(() => {
    const property = propertyDetails.find(
      (item) => String(item.id) === String(propertyId)
    );

    return property
      ? [property.city, property.country]
          .filter(Boolean)
          .join(", ")
      : "";
  })()}
  </div>
</div>
        <strong style={{ color: "#b89b68" }}>
          {views} görüntüleme
        </strong>
      </div>
    ))}
</div> 
</div>  
<div
  className="admin-section"
  hidden={activeSection !== "leads"}
  style={{
    background: "#f8f7f4",
    color: "#222",
    padding: 20,
    borderRadius: 16,
    marginTop: 24
  }}
>      
<p>Golden Life Başvuru Yönetimi</p>
      <h3>Toplam Başvuru: {leads.length}</h3>

<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginTop: 20, marginBottom: 24 }}>
  {[
    { title: "Toplam Başvuru", count: leads.length, color: "#b89b68" },
    { title: "Yeni Başvurular", count: leads.filter(l => (l.status || "yeni") === "yeni").length, color: "#22a447" },
    { title: "Aranan Müşteriler", count: leads.filter(l => l.status === "arandi").length, color: "#d5a000" },
    { title: "Tamamlanan Satışlar", count: leads.filter(l => l.status === "satis_tamamlandi").length, color: "#8b5cf6" }
  ].map(item => (
    <div key={item.title} style={{ background: "#fff", border: "1px solid #e5dccb", borderRadius: 12, padding: 18 }}>
      <div style={{ color: "#555", fontSize: 14 }}>{item.title}</div>
      <div style={{ color: item.color, fontSize: 30, fontWeight: "bold", marginTop: 8 }}>{item.count}</div>
    </div>
  ))}
</div>
      <div style={{
  background: "#fff",
  border: "1px solid #b89b68",
  borderRadius: 14,
  padding: 20,
  marginTop: 25,
  marginBottom: 25
}}>
  <h3>📞 Bugün Aranacak Müşteriler</h3>

  {(() => {
    const today = new Date();
    const localToday = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0")
    ].join("-");

    const dueLeads = leads.filter(
      (lead) =>
        lead.follow_up_date &&
        String(lead.follow_up_date).slice(0, 10) <= localToday
    );

    return dueLeads.length === 0 ? (
      <p>Bugün veya geçmişten bekleyen arama yok. ✅</p>
    ) : (
      dueLeads.map((lead) => (
        <div key={lead.id} style={{
          padding: 12,
          borderBottom: "1px solid #eee"
        }}>
          <strong>{lead.full_name}</strong>
          <p>📱 {lead.phone}</p>
          <p>
            {String(lead.follow_up_date).slice(0, 10) < localToday
              ? "🔴 Gecikmiş Arama"
              : "🟢 Bugün Aranacak"}
          </p>
          <p>📅 {String(lead.follow_up_date).slice(0, 10)}</p>
        </div>
      ))
    );
  })()}
</div>
<input
  type="text"
  placeholder="🔍 İsim, telefon veya e-posta ile ara..."
  value={searchTerm}
  onChange={(e) => setSearchTerm(e.target.value)}
  style={{
    width: "100%",
    padding: "14px",
    marginTop: "20px",
    marginBottom: "20px",
    borderRadius: "10px",
    border: "1px solid #ddd",
    fontSize: "16px",
    boxSizing: "border-box"
  }}
/>
<div style={{
  display: "flex",
  gap: 10,
  flexWrap: "wrap",
  marginTop: 20,
  marginBottom: 20
}}>
  {[
    { label: "Tüm Başvurular", value: "all" },
{ label: "Yeni Başvurular", value: "yeni" },
{ label: "Aranan Müşteriler", value: "arandi" },
{ label: "Tamamlanan Satışlar", value: "satis_tamamlandi" }
  ].map((item) => (
    <button
      key={item.value}
      onClick={() => setStatusFilter(item.value)}
      style={{
        padding: "12px 16px",
        borderRadius: 10,
        border: "1px solid #b89b68",
        background: statusFilter === item.value ? "#b89b68" : "#fff",
        color: statusFilter === item.value ? "#fff" : "#222",
        cursor: "pointer",
        fontWeight: "bold"
      }}
    >
      {item.label}
    </button>
  ))}
</div>
     <button
  type="button"
  onClick={exportToExcel}
  style={{
    background: "#b89b68",
    color: "#fff",
    padding: "14px 24px",
    border: "none",
    borderRadius: 10,
    fontSize: 16,
    fontWeight: "bold",
    cursor: "pointer",
    marginBottom: 20
  }}
>
  📥 Excel'e Aktar
</button> 
<div style={{ display: "grid", gap: 16, marginTop: 24 }}>
 {leads.filter((lead) => {
  const matchesSearch = [
    lead.full_name,
    lead.phone,
    lead.email
  ].some((value) =>
    String(value ?? "")
      .toLocaleLowerCase("tr-TR")
      .includes(searchTerm.toLocaleLowerCase("tr-TR").trim())
  );

  const matchesStatus =
    statusFilter === "all" ||
    (lead.status || "new") === statusFilter;

  return matchesSearch && matchesStatus;
}).map((lead) => (
    <div
      key={lead.id}
      style={{
        background: "#fff",
        border: "1px solid #e5dccb",
        borderRadius: 14,
        padding: 20,
        boxShadow: "0 3px 12px rgba(0,0,0,0.04)",
        overflowWrap: "anywhere",
      }}
    >
      <h3 style={{ color: "#b89b68", marginTop: 0 }}>
        {lead.full_name}
      </h3>

      <p><strong>Telefon:</strong> {lead.phone}</p>
      <p><strong>E-posta:</strong> {lead.email}</p>
      <p>
        <strong>Başvuru Tarihi:</strong>{" "}
        {new Date(lead.created_at).toLocaleString("tr-TR")}
      </p>

      {lead.phone && (
        <a
          href={`https://wa.me/${String(lead.phone).replace(/\D/g, "").replace(/^0/, "90")}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-block",
            background: "#25D366",
            color: "#fff",
            padding: "12px 18px",
            borderRadius: 8,
            textDecoration: "none",
            fontWeight: "bold",
          }}
        >
          WhatsApp ile İletişime Geç
        </a>
      )}
      
<div style={{ marginTop: 20 }}>
  <strong>Başvuru Durumu: </strong>
  <select
    value={lead.status || "yeni"}
    onChange={(e) =>
      updateLeadStatus(lead.id, e.target.value)
    }
    style={{
      padding: 12,
      borderRadius: 8,
      border: "1px solid #b89b68",
      background: "#fff",
      fontSize: 16,
      marginTop: 8,
      maxWidth: "100%"
    }}
  >
    <option value="yeni">🟢 Yeni</option>
    <option value="arandi">🟡 Arandı</option>
    <option value="gorusuluyor">🔵 Görüşülüyor</option>
    <option value="satis_tamamlandi">🟣 Satış Tamamlandı</option>
    <option value="iptal">🔴 İptal</option>
  </select>
</div>
<div style={{ marginTop: 20 }}>
  <strong>📝 Müşteri Görüşme Notları</strong>

  <textarea
    key={lead.id}
    defaultValue={lead.notes || ""}
    placeholder="Müşteriyle yapılan görüşmenin detaylarını yazın..."
    id={`note-${lead.id}`}
    rows={4}
    style={{
      width: "100%",
      padding: 12,
      marginTop: 10,
      border: "1px solid #b89b68",
      borderRadius: 10,
      fontSize: 16,
      boxSizing: "border-box"
    }}
  />

  <button
    type="button"
    onClick={() => {
      const textarea = document.getElementById(
        `note-${lead.id}`
      ) as HTMLTextAreaElement | null;

      if (textarea) {
        saveLeadNote(lead.id, textarea.value);
      }
    }}
    style={{
      marginTop: 10,
      padding: "12px 20px",
      background: "#b89b68",
      color: "#fff",
      border: "none",
      borderRadius: 8,
      fontWeight: "bold",
      cursor: "pointer"
    }}
  >
    💾 Notu Kaydet
  </button>
</div>
     <div style={{ marginTop: 20 }}>
  <strong>📅 Tekrar Arama Tarihi</strong>

  <input
    type="date"
    id={`followup-${lead.id}`}
    defaultValue={lead.follow_up_date || ""}
    style={{
      display: "block",
      marginTop: 10,
      padding: 12,
      border: "1px solid #b89b68",
      borderRadius: 10,
      fontSize: 16,
      maxWidth: "100%"
    }}
  />
     <button
  type="button"
  onClick={() => {
    const input = document.getElementById(
      `followup-${lead.id}`
    ) as HTMLInputElement | null;

    if (input) {
      saveFollowUpDate(lead.id, input.value);
    }
  }}
  style={{
    marginTop: 10,
    padding: "12px 20px",
    background: "#b89b68",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    fontWeight: "bold",
    cursor: "pointer"
  }}
>
  📅 Takip Tarihini Kaydet
</button>  
</div> 
    </div>
  ))}
</div>
</div>
        </div>
    </main>
  );
}
