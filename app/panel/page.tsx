"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  PlusCircle,
  CreditCard,
  LogOut,
  Globe2,
  CheckCircle2,
  Clock3,
  XCircle,
  PauseCircle,
  Layers,
  Crown,
  MapPin,
  Pencil,
  Eye,
  Search,
  ArrowUpRight,
  ShieldCheck,
  Infinity as InfinityIcon,
} from "lucide-react";

import "./panel.css";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Property = {
  id: number;
  title: string;
  city: string | null;
  country: string | null;
    country_code: string | null;
  state_code: string | null;
  state_name: string | null;
  city_code: string | null;
  district: string | null;
  price: number | null;
  currency: string | null;
  status: string | null;
  image: string | null;
  created_at: string;
};

type Partner = {
  agency_name: string | null;
  package_name: string | null;
  listing_limit: number | null;
  unlimited_listings: boolean;
  trial_started_at: string | null;
  trial_ends_at: string | null;
  trial_used: boolean;
  subscription_started_at: string | null;
  subscription_ends_at: string | null;
  lifetime_free: boolean;
};

type Tab = "dashboard" | "properties" | "membership";
function formatPropertyLocation(property: Property) {
  const code = property.country_code?.toUpperCase();

  const flag = code && /^[A-Z]{2}$/.test(code)
    ? String.fromCodePoint(
        ...Array.from(code).map(
          (char) => 127397 + char.charCodeAt(0)
        )
      )
    : "";

  const country = code === "TR"
    ? "Türkiye"
    : property.country;

  const parts = [
    country,
    property.state_name,
    property.city,
    property.district,
  ].filter(Boolean);

  const location = [...new Set(parts)].join(" / ");

  return location
    ? `${flag} ${location}`.trim()
    : "Location not specified";
}
export default function PanelPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [partner, setPartner] = useState<Partner | null>(null);
  const [myProperties, setMyProperties] = useState<Property[]>([]);
  const [propertiesError, setPropertiesError] = useState("");
  const [panelError, setPanelError] = useState("");
  const [membershipNow, setMembershipNow] = useState(Date.now());

  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    let cancelled = false;

    async function loadPanel() {
      try {
        const { data, error } = await supabase.auth.getUser();

        if (cancelled) return;

        if (error || !data.user) {
          router.replace("/giris");
          return;
        }

        setEmail(data.user.email || "");

        const { data: accessPartner, error: accessError } =
          await supabase
            .from("partner_profiles")
            .select("status")
            .eq("user_id", data.user.id)
            .maybeSingle();

        if (cancelled) return;

        if (accessError || accessPartner?.status !== "active") {
          router.replace("/");
          return;
        }

        const { data: profile, error: profileError } =
          await supabase
            .from("partner_profiles")
            .select(
              "agency_name, package_name, listing_limit, unlimited_listings, trial_started_at, trial_ends_at, trial_used, subscription_started_at, subscription_ends_at, lifetime_free"
            )
            .eq("user_id", data.user.id)
            .maybeSingle();

        if (cancelled) return;

        if (profileError || !profile) {
          setPanelError("Membership information could not be loaded.");
          setLoading(false);
          return;
        }

        setPartner(profile);
if (
  new URLSearchParams(window.location.search)
    .get("crm-security-test") === "2" &&
  data.user.id ===
    "25befdaa-579c-48f9-a1f0-36a0f4baffa9"
) {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session?.access_token) {
      const runTest = async (
        body: Record<string, unknown>
      ) => {
        const response = await fetch(
          "/api/partner-property-inquiries",
          {
            method: "PATCH",
            headers: {
              Authorization:
                `Bearer ${session.access_token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
            cache: "no-store",
          }
        );

        const result = await response.json();

        return {
          http_status: response.status,
          success: result.success,
          error: result.error ?? null,
        };
      };

      const ownUpdate = await runTest({
        id: 22,
        status: "contacted",
        follow_up_date: "2027-01-05",
      });

      const otherUpdate = await runTest({
        id: 21,
        status: "contacted",
      });

      const forbiddenField = await runTest({
        id: 22,
        email: "blocked-test@example.com",
      });

      const invalidStatus = await runTest({
        id: 22,
        status: "invalid_test_status",
      });

      const invalidDate = await runTest({
        id: 22,
        follow_up_date: "2027-02-30",
      });

      alert(
        JSON.stringify(
          {
            own_update: ownUpdate,
            other_update: otherUpdate,
            forbidden_field: forbiddenField,
            invalid_status: invalidStatus,
            invalid_date: invalidDate,
          },
          null,
          2
        )
      );
    } else {
      alert("CRM TEST: Session unavailable");
    }
  } catch {
    alert("CRM TEST: Request failed");
  }
}
        const { data: properties, error: propertyError } =
          await supabase
            .from("properties")
            .select(
             "id, title, city, country, country_code, state_code, state_name, city_code, district, price, currency, status, image, created_at"
            )
            .eq("owner_id", data.user.id)
            .order("created_at", { ascending: false });

        if (cancelled) return;

        if (propertyError) {
          console.error("Properties error:", propertyError);
          setPropertiesError("Properties could not be loaded.");
        } else {
          setMyProperties(properties ?? []);
        }

        setLoading(false);
      } catch (error) {
        if (cancelled) return;

        console.error("Panel error:", error);
        setPanelError("Dashboard could not be loaded.");
        setLoading(false);
      }
    }

    loadPanel();

    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setMembershipNow(Date.now());
    }, 60000);

    return () => window.clearInterval(timer);
  }, []);

  async function logout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      window.alert("Sign out failed. Please try again.");
      return;
    }

    router.replace("/giris");
  }

  function changeTab(tab: Tab) {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const activeListings = myProperties.filter(
    (property) => property.status === "active"
  ).length;

  const pendingListings = myProperties.filter(
    (property) => property.status === "pending"
  ).length;

  const rejectedListings = myProperties.filter(
    (property) => property.status === "rejected"
  ).length;

  const suspendedListings = myProperties.filter(
    (property) => property.status === "subscription_expired"
  ).length;

  const lifetimeFree = partner?.lifetime_free === true;
  const unlimitedListings = partner?.unlimited_listings === true;
  const listingLimit = partner?.listing_limit ?? 0;

  const trialStartedAt = partner?.trial_started_at ?? null;
  const trialEndsAt = partner?.trial_ends_at ?? null;

  const subscriptionStartedAt =
    partner?.subscription_started_at ?? null;

  const subscriptionEndsAt =
    partner?.subscription_ends_at ?? null;

  const trialActive =
    !lifetimeFree &&
    trialStartedAt !== null &&
    trialEndsAt !== null &&
    new Date(trialStartedAt).getTime() <= membershipNow &&
    new Date(trialEndsAt).getTime() > membershipNow;

  const subscriptionActive =
    !lifetimeFree &&
    subscriptionStartedAt !== null &&
    subscriptionEndsAt !== null &&
    new Date(subscriptionStartedAt).getTime() <= membershipNow &&
    new Date(subscriptionEndsAt).getTime() > membershipNow;

  const membershipEnd = subscriptionActive
    ? subscriptionEndsAt
    : trialActive
    ? trialEndsAt
    : null;

  const membershipStart = subscriptionActive
    ? subscriptionStartedAt
    : trialActive
    ? trialStartedAt
    : null;

  const remainingDays = membershipEnd
    ? Math.max(
        0,
        Math.ceil(
          (new Date(membershipEnd).getTime() - membershipNow) /
            86400000
        )
      )
    : 0;

  const membershipValid =
    lifetimeFree || trialActive || subscriptionActive;

  const membershipExpired =
    !membershipValid &&
    (partner?.trial_used === true ||
      subscriptionEndsAt !== null);

  const usedSlots = activeListings + pendingListings;

  const remainingSlots = Math.max(
    0,
    listingLimit - usedSlots
  );

  const canAddProperty =
    membershipValid &&
    !propertiesError &&
    (unlimitedListings || remainingSlots > 0);

  const capacityPercent =
    listingLimit > 0
      ? Math.min(100, (usedSlots / listingLimit) * 100)
      : 0;

  const totalMembershipTime =
    membershipStart && membershipEnd
      ? new Date(membershipEnd).getTime() -
        new Date(membershipStart).getTime()
      : 0;

  const membershipPercent =
    membershipEnd && totalMembershipTime > 0
      ? Math.min(
          100,
          Math.max(
            0,
            ((new Date(membershipEnd).getTime() -
              membershipNow) /
              totalMembershipTime) *
              100
          )
        )
      : 0;

  const packageName = unlimitedListings
    ? "Special Partner"
    : partner?.package_name || "No package";

  const membershipTitle = lifetimeFree
    ? "Lifetime Free Membership"
    : subscriptionActive
    ? `${remainingDays} Days Remaining`
    : trialActive
    ? `${remainingDays} Days Free Trial Remaining`
    : membershipExpired
    ? "Membership Expired"
    : "Membership Pending";

  const membershipDescription = lifetimeFree
    ? "Enjoy your lifetime complimentary Velora membership."
    : subscriptionActive
    ? "Your premium membership is active."
    : trialActive
    ? "Enjoy your free trial and discover global opportunities."
    : membershipExpired
    ? "Renew your membership to restore your listing access."
    : "Your membership period has not been activated yet.";

  const filteredProperties = myProperties.filter((property) => {
    const searchText = search.trim().toLowerCase();

    const matchesSearch = [
  property.title,
  property.city,
  property.country,
  property.country_code,
  property.state_name,
  property.district,
  formatPropertyLocation(property),
  property.id,
]
      .join(" ")
      .toLowerCase()
      .includes(searchText);

    const matchesStatus =
      statusFilter === "all" ||
      property.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const stats = [
    {
      label: "Active Listings",
      value: activeListings,
      icon: CheckCircle2,
      color: "#79e4ac",
      status: "active",
    },
    {
      label: "Pending Approval",
      value: pendingListings,
      icon: Clock3,
      color: "#f5cc79",
      status: "pending",
    },
    {
      label: "Rejected Listings",
      value: rejectedListings,
      icon: XCircle,
      color: "#ff9999",
      status: "rejected",
    },
    {
      label: "Suspended Listings",
      value: suspendedListings,
      icon: PauseCircle,
      color: "#d2bdf9",
      status: "subscription_expired",
    },
    {
      label: "Total Listings",
      value: myProperties.length,
      icon: Layers,
      color: "#c5a46d",
      status: "all",
    },
  ];

  function getStatusLabel(status: string | null) {
    switch (status) {
      case "active":
        return "Active";
      case "pending":
        return "Pending Approval";
      case "rejected":
        return "Rejected";
      case "subscription_expired":
        return "Suspended";
      default:
        return "Unknown";
    }
  }

  if (loading) {
    return (
      <main className="vp-loading">
        VELORA PRIME ELITE
      </main>
    );
  }

  if (panelError || !partner) {
    return (
      <main className="velora-panel">
        <div className="vp-main">
          <div className="vp-alert">
            {panelError || "Partner profile not found."}
          </div>

          <button
            className="vp-button"
            onClick={() => window.location.reload()}
          >
            Try Again
          </button>

          <button
            className="vp-button vp-button-outline"
            onClick={logout}
            style={{ marginLeft: 10 }}
          >
            Sign Out
          </button>
        </div>
      </main>
    );
  }

  function renderMembership() {
    return (
      <section className="vp-membership">
        <div className="vp-membership-top">
          <div className="vp-eyebrow">
            VELORA PRIME ELITE · MEMBERSHIP
          </div>

          <span className="vp-badge gold">
            <Crown size={14} />
            {packageName}
          </span>
        </div>

        <h2>{membershipTitle}</h2>

        <p>{membershipDescription}</p>

        {membershipEnd && (
          <>
            <div className="vp-progress-label">
              <span>
                {subscriptionActive
                  ? "Subscription"
                  : "Free Trial"}
              </span>

              <span>{remainingDays} Days Left</span>
            </div>

            <div className="vp-progress">
              <div
                className="vp-progress-fill"
                style={{ width: `${membershipPercent}%` }}
              />
            </div>
          </>
        )}

        <div className="vp-membership-bottom">
          <div className="vp-membership-detail">
            <span>PARTNER</span>
            <strong>
              {partner?.agency_name || email}
            </strong>
          </div>

          <div className="vp-membership-detail">
            <span>VALID UNTIL</span>
            <strong>
              {lifetimeFree
                ? "Lifetime"
                : membershipEnd
                ? new Date(membershipEnd).toLocaleDateString(
                    "en-GB"
                  )
                : "—"}
            </strong>
          </div>

          <div className="vp-membership-detail">
            <span>MEMBERSHIP STATUS</span>
            <strong>
              {membershipValid
                ? "Active"
                : membershipExpired
                ? "Expired"
                : "Pending"}
            </strong>
          </div>

          <ShieldCheck size={36} color="#c5a46d" />
        </div>
      </section>
    );
  }

  function renderPackage() {
    return (
      <section className="vp-card">
        <h2>My Package</h2>

        <div className="vp-package-grid">
          <div className="vp-package-item">
            <span>Current Package</span>
            <strong>{packageName}</strong>
          </div>

          <div className="vp-package-item">
            <span>Listing Limit</span>
            <strong>
              {unlimitedListings ? (
                <InfinityIcon size={24} />
              ) : (
                listingLimit
              )}
            </strong>
          </div>

          <div className="vp-package-item">
            <span>Used Slots</span>
            <strong>
              {propertiesError ? "—" : usedSlots}
            </strong>
          </div>

          <div className="vp-package-item">
            <span>Remaining Slots</span>
            <strong>
              {unlimitedListings
                ? "Unlimited"
                : propertiesError
                ? "—"
                : remainingSlots}
            </strong>
          </div>
        </div>

        {!unlimitedListings && !propertiesError && (
          <>
            <div className="vp-progress-label">
              <span>Listing Capacity</span>
              <span>
                {usedSlots} / {listingLimit}
              </span>
            </div>

            <div className="vp-progress">
              <div
                className="vp-progress-fill"
                style={{ width: `${capacityPercent}%` }}
              />
            </div>
          </>
        )}
      </section>
    );
  }

  function renderProperties() {
    return (
      <section className="vp-card">
        <div className="vp-section-header">
          <h2>My Property Listings</h2>

          {canAddProperty && (
            <a href="/ilan-ekle" className="vp-button">
              <PlusCircle size={17} />
              Add Property
            </a>
          )}
        </div>

        <div className="vp-filters">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              flex: 1,
              minWidth: 0,
            }}
          >
            <Search size={18} color="#c5a46d" />

            <input
              className="vp-search"
              placeholder="Search properties..."
              aria-label="Search properties"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>

          <select
            className="vp-select"
            aria-label="Filter property status"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value)
            }
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending Approval</option>
            <option value="rejected">Rejected</option>
            <option value="subscription_expired">
              Suspended
            </option>
          </select>
        </div>

        {propertiesError ? (
          <div className="vp-alert">{propertiesError}</div>
        ) : filteredProperties.length === 0 ? (
          <div className="vp-empty">
            <Building2 size={44} />

            <h3>No Properties Found</h3>

            <p>
              {myProperties.length === 0
                ? "Start building your global property portfolio."
                : "No properties match your search."}
            </p>

            {myProperties.length === 0 && canAddProperty && (
              <a href="/ilan-ekle" className="vp-button">
                <PlusCircle size={17} />
                Add Your First Property
              </a>
            )}
          </div>
        ) : (
          <div className="vp-properties">
            {filteredProperties.map((property) => (
              <article
                className="vp-property"
                key={property.id}
              >
                <div className="vp-property-image">
                  {property.image ? (
                    <img
                      src={property.image}
                      alt={property.title}
                      loading="lazy"
                    />
                  ) : (
                    <div className="vp-image-placeholder">
                      <Building2 size={45} />
                    </div>
                  )}

                  <span
                    className={`vp-badge ${
                      property.status || ""
                    }`}
                  >
                    {getStatusLabel(property.status)}
                  </span>
                </div>

                <div className="vp-property-body">
                  <div
                    className="vp-eyebrow"
                    style={{ marginBottom: 10 }}
                  >
                    PROPERTY #{property.id}
                  </div>

                  <h3>{property.title}</h3>

                  <div className="vp-location">
  <MapPin size={14} />
  {formatPropertyLocation(property)}
</div>

                  <div className="vp-property-price">
                    {property.price !== null
                      ? `${property.price.toLocaleString(
                          "tr-TR"
                        )} ${property.currency || ""}`
                      : "Price not specified"}
                  </div>

                  <div className="vp-property-actions">
                    {property.status === "active" && (
                      <a
                        href={`/ilan/${property.id}`}
                        className="vp-button vp-button-outline"
                      >
                        <Eye size={15} />
                        View
                      </a>
                    )}

                    {property.status !==
                      "subscription_expired" && (
                      <a
                        href={`/ilan-duzenle/${property.id}`}
                        className="vp-button"
                      >
                        <Pencil size={15} />
                        Edit
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <main className="velora-panel">
      <div className="vp-layout">
        <aside className="vp-sidebar">
          <div className="vp-brand">
            <div className="vp-brand-logo">V</div>

            <h2>VELORA PRIME ELITE</h2>

            <p>GLOBAL REAL ESTATE</p>
          </div>

          <nav className="vp-nav">
            <div className="vp-nav-label">
              PARTNER WORKSPACE
            </div>

            <button
              className={`vp-nav-item ${
                activeTab === "dashboard" ? "active" : ""
              }`}
              onClick={() => changeTab("dashboard")}
            >
              <LayoutDashboard />
              Dashboard
            </button>

            <button
              className={`vp-nav-item ${
                activeTab === "properties" ? "active" : ""
              }`}
              onClick={() => changeTab("properties")}
            >
              <Building2 />
              My Properties
            </button>

            {canAddProperty && (
              <a href="/ilan-ekle" className="vp-nav-item">
                <PlusCircle />
                Add Property
              </a>
            )}

            <button
              className={`vp-nav-item ${
                activeTab === "membership" ? "active" : ""
              }`}
              onClick={() => changeTab("membership")}
            >
              <CreditCard />
              My Membership
            </button>

            <div className="vp-nav-label">
              VELORA NETWORK
            </div>

            <a href="/" className="vp-nav-item">
              <Globe2 />
              Visit Website
              <ArrowUpRight size={14} />
            </a>
          </nav>

          <div className="vp-sidebar-footer">
            <div
              className="vp-eyebrow"
              style={{ marginBottom: 15 }}
            >
              PARTNER ACCOUNT
            </div>

            <div
              style={{
                color: "#a5a5a5",
                fontSize: 12,
                overflowWrap: "anywhere",
                marginBottom: 15,
              }}
            >
              {email}
            </div>

            <button
              className="vp-nav-item"
              onClick={logout}
              style={{ width: "100%" }}
            >
              <LogOut />
              Sign Out
            </button>
          </div>
        </aside>

        <div className="vp-main">
          <header className="vp-header">
            <div>
              <img
  src="/velora-logo.png"
  alt="Velora Prime Elite"
  style={{
    width: "180px",
    maxWidth: "100%",
    height: "auto",
    display: "block",
    marginBottom: "16px",
    objectFit: "contain",
  }}
/>
              <div className="vp-eyebrow">
                VELORA · PARTNER PANEL
              </div>

              <h1>
                {activeTab === "dashboard"
                  ? `Welcome, ${partner.agency_name || "Partner"}`
                  : activeTab === "properties"
                  ? "My Properties"
                  : "My Membership"}
              </h1>

              <p>{email}</p>
            </div>

            <div className="vp-header-actions">
              <a
                href="/"
                className="vp-button vp-button-outline"
              >
                <Globe2 size={16} />
                Website
              </a>

              {canAddProperty && (
                <a href="/ilan-ekle" className="vp-button">
                  <PlusCircle size={17} />
                  Add Property
                </a>
              )}
            </div>
          </header>

          {!membershipValid && (
            <div className="vp-alert">
              {membershipExpired
                ? "Your membership has expired. Please renew your membership to add new properties."
                : "Your membership is not active yet."}
            </div>
          )}

          {membershipValid &&
            !unlimitedListings &&
            !propertiesError &&
            remainingSlots === 0 && (
              <div className="vp-alert">
                Your listing capacity is full.
              </div>
            )}

          {activeTab === "dashboard" && (
            <>
              {renderMembership()}

              {propertiesError && (
                <div className="vp-alert">
                  {propertiesError}
                </div>
              )}

              <section className="vp-stats">
                {stats.map((stat) => {
                  const StatIcon = stat.icon;

                  return (
                    <button
                      key={stat.label}
                      className="vp-stat"
                      style={{
                        textAlign: "left",
                        width: "100%",
                      }}
                      onClick={() => {
                        setSearch("");
                        setStatusFilter(stat.status);
                        changeTab("properties");
                      }}
                    >
                      <div className="vp-stat-icon">
                        <StatIcon
                          size={22}
                          color={stat.color}
                        />
                      </div>

                      <div className="vp-stat-value">
                        {propertiesError ? "—" : stat.value}
                      </div>

                      <div className="vp-stat-label">
                        {stat.label}
                      </div>
                    </button>
                  );
                })}
              </section>

              {renderPackage()}
              {renderProperties()}
            </>
          )}

          {activeTab === "properties" &&
            renderProperties()}

          {activeTab === "membership" && (
            <>
              {renderMembership()}
              {renderPackage()}
            </>
          )}

          <footer
            style={{
              textAlign: "center",
              padding: "20px 0",
              color: "#777",
              fontSize: 11,
              letterSpacing: 1.5,
            }}
          >
            © {new Date().getFullYear()} VELORA PRIME ELITE
            · GLOBAL REAL ESTATE
          </footer>
        </div>
      </div>

      <nav className="vp-mobile-nav">
        <button
          className={
            activeTab === "dashboard" ? "active" : ""
          }
          onClick={() => changeTab("dashboard")}
        >
          <LayoutDashboard />
          Home
        </button>

        <button
          className={
            activeTab === "properties" ? "active" : ""
          }
          onClick={() => changeTab("properties")}
        >
          <Building2 />
          Properties
        </button>

        {canAddProperty && (
          <a href="/ilan-ekle">
            <PlusCircle />
            Add
          </a>
        )}

        <button
          className={
            activeTab === "membership" ? "active" : ""
          }
          onClick={() => changeTab("membership")}
        >
          <CreditCard />
          Membership
        </button>

        <button onClick={logout}>
          <LogOut />
          Sign Out
        </button>
      </nav>
    </main>
  );
}
