
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

export default function PanelPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
const [packageName, setPackageName] = useState("");
const [listingLimit, setListingLimit] = useState(0);
const [activeListings, setActiveListings] = useState(0);
  const [unlimitedListings, setUnlimitedListings] = useState(false);
const [trialStartedAt, setTrialStartedAt] = useState<string | null>(null);
const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);
const [trialUsed, setTrialUsed] = useState(false);

const [subscriptionStartedAt, setSubscriptionStartedAt] = useState<string | null>(null);
const [subscriptionEndsAt, setSubscriptionEndsAt] = useState<string | null>(null);

const [lifetimeFree, setLifetimeFree] = useState(false);

const [membershipNow, setMembershipNow] = useState(Date.now());
const [myProperties, setMyProperties] = useState<{
  id: number;
  title: string;
  city: string | null;
  country: string | null;
  price: number | null;
  currency: string | null;
  status: string | null;
  image: string | null;
  created_at: string;
}[]>([]);

const [propertiesLoading, setPropertiesLoading] = useState(true);
const [propertiesError, setPropertiesError] = useState("");
const pendingListings = myProperties.filter(
  (property) => property.status === "pending"
).length;

const rejectedListings = myProperties.filter(
  (property) => property.status === "rejected"
).length;
  const suspendedListings = myProperties.filter(
  (property) => property.status === "subscription_expired"
).length;
  useEffect(() => {
  let cancelled = false;

  async function loadPanel() {
    const { data, error } = await supabase.auth.getUser();

    if (cancelled) return;

    if (error || !data.user) {
      router.replace("/giris");
      return;
    }

    setEmail(data.user.email || "");


const { data: accessPartner, error: accessPartnerError } = await supabase

  .from("partner_profiles")
  .select("status")
  .eq("user_id", data.user.id)
  .maybeSingle();

if (cancelled) return;


if (accessPartnerError || accessPartner?.status !== "active") {

  router.replace("/");
  return;
}

    setPropertiesLoading(true);
    setPropertiesError("");

    const { data: properties, error: propertiesError } =
      await supabase
        .from("properties")
        .select(
          "id, title, city, country, price, currency, status, image, created_at"
        )
        .eq("owner_id", data.user.id)
        .order("created_at", { ascending: false });

    if (cancelled) return;

    if (propertiesError) {
      console.error("My properties error:", propertiesError);
      setPropertiesError("İlanlar yüklenemedi.");
    } else {
      setMyProperties(properties ?? []);
    }

    setPropertiesLoading(false);

    const { data: partner, error: partnerError } = await supabase
      .from("partner_profiles")
      .select(
  "package_name, listing_limit, unlimited_listings, trial_started_at, trial_ends_at, trial_used, subscription_started_at, subscription_ends_at, lifetime_free"
)
      .eq("user_id", data.user.id)
      .maybeSingle();

    if (cancelled) return;

    if (partnerError) {
      console.error("Partner profile error:", partnerError);
    }

    if (partner) {
  setPackageName(partner.package_name || "");
  setListingLimit(partner.listing_limit || 0);
  setUnlimitedListings(partner.unlimited_listings === true);

  setTrialStartedAt(partner.trial_started_at ?? null);
  setTrialEndsAt(partner.trial_ends_at ?? null);
  setTrialUsed(partner.trial_used === true);

  setSubscriptionStartedAt(partner.subscription_started_at ?? null);
  setSubscriptionEndsAt(partner.subscription_ends_at ?? null);

  setLifetimeFree(partner.lifetime_free === true);
}

const { count, error: countError } = await supabase
  .from("properties")
  .select("id", { count: "exact", head: true })
  .eq("owner_id", data.user.id)
  .eq("status", "active");

if (cancelled) return;

if (countError) {
  console.error("Listing count error:", countError);
} else {
  setActiveListings(count ?? 0);
}

    setLoading(false);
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
    await supabase.auth.signOut();
    router.replace("/giris");
  }

  if (loading) {
    return <main style={{ padding: 40 }}>Loading...</main>;
  }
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

const remainingDays = membershipEnd
  ? Math.max(
      0,
      Math.ceil(
        (new Date(membershipEnd).getTime() - membershipNow) /
        86400000
      )
    )
  : 0;

const membershipExpired =
  !lifetimeFree &&
  !trialActive &&
  !subscriptionActive &&
  (trialUsed || subscriptionEndsAt !== null);
  const card = {
    background: "#fff",
    border: "1px solid #e8e1d5",
    borderRadius: 12,
    padding: 24,
  };

  return (
    <main style={{
      minHeight: "100vh",
      background: "#f8f7f4",
      color: "#222",
      padding: "24px 5%",
    }}>
      <header style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 16,
        flexWrap: "wrap",
        borderBottom: "1px solid #ddd",
        paddingBottom: 20,
      }}>
        <h1 style={{ color: "#b89b68", fontSize: 24 }}>
          VELORA PRIME ELITE
        </h1>
        <button onClick={logout} style={{
          background: "#222",
          color: "#fff",
          border: "none",
          padding: "12px 20px",
          cursor: "pointer",
        }}>
          Sign Out
        </button>
      </header>

      <section style={{ marginTop: 40 }}>
        <h2>Welcome to your dashboard</h2>
        <p style={{ color: "#777", overflowWrap: "anywhere" }}>
          {email}
        </p>
      </section>
<section style={{
  marginTop: 25,
  padding: 25,
  borderRadius: 16,
  background: "linear-gradient(135deg, #102a22, #18382c)",
  border: "1px solid #b99a60",
  color: "#ffffff",
  boxShadow: "0 10px 30px rgba(0,0,0,0.12)"
}}>
  <div style={{
    color: "#d6bd88",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 2
  }}>
    VELORA PRIME ELITE · MEMBERSHIP
  </div>

  <h2 style={{
    color: "#d6bd88",
    fontSize: 28,
    marginTop: 18,
    marginBottom: 10
  }}>
    {lifetimeFree
      ? "Lifetime Free Membership"
      : subscriptionActive
      ? `${remainingDays} Days Remaining`
      : trialActive
      ? `${remainingDays} Days Free Trial Remaining`
      : membershipExpired
      ? "Membership Expired"
      : "Membership Pending"}
  </h2>

  <p style={{
    color: "#dddddd",
    fontSize: 15,
    lineHeight: 1.7
  }}>
    {lifetimeFree
      ? "Enjoy your lifetime complimentary membership."
      : subscriptionActive
      ? "Your paid membership is active."
      : trialActive
      ? "Enjoy your 30-day free trial. No credit card required."
      : membershipExpired
      ? "Renew your membership to restore access to suspended listings."
      : "Your membership period has not been activated yet."}
  </p>
{trialActive && (
  <div style={{ marginTop: 20, marginBottom: 20 }}>
    <div style={{
      display: "flex",
      justifyContent: "space-between",
      color: "#d6bd88",
      fontSize: 13,
      marginBottom: 10
    }}>
      <span>Free Trial</span>
      <span>{remainingDays} / 30 Days</span>
    </div>

    <div style={{
      height: 10,
      background: "rgba(255,255,255,0.15)",
      borderRadius: 20,
      overflow: "hidden"
    }}>
      <div style={{
        height: "100%",
        width: `${Math.min(100, Math.max(0, remainingDays / 30 * 100))}%`,
        background: "linear-gradient(90deg, #b99a60, #e8d4a4)",
        borderRadius: 20,
        transition: "width 0.5s ease"
      }} />
    </div>
  </div>
)}
  {membershipEnd && (
    <p style={{ color: "#d6bd88", fontWeight: 600 }}>
      Valid until:{" "}
      {new Date(membershipEnd).toLocaleDateString("en-GB")}
    </p>
  )}
</section>
      <section style={{
        display: "grid",
        gridTemplateColumns:
          "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
        gap: 20,
        marginTop: 35,
      }}>
        <div style={card}>
  <h3>🏠 My Properties</h3>

  <p>
    🟢 Active Listings:{" "}
    <strong>{activeListings}</strong>
  </p>

  <p>
    🟠 Pending Approval:{" "}
    <strong>{pendingListings}</strong>
  </p>

  <p>
    🔴 Rejected Listings:{" "}
    <strong>{rejectedListings}</strong>
  </p>
<p>
  ⏸️ Suspended Listings:{" "}
  <strong>{suspendedListings}</strong>
</p>
  <p>
    📋 Total Listings:{" "}
    <strong>{myProperties.length}</strong>
  </p>
</div>

        
<div style={card}>
  <h3>My Package</h3>

  {packageName ? (
    <>
      <p>
  <strong>Package:</strong>{" "}
  {unlimitedListings ? "Special Partner" : packageName}
</p>

<p>
  <strong>Listing Limit:</strong>{" "}
  {unlimitedListings ? "Unlimited ♾️" : listingLimit}
</p>

<p>
  <strong>Active Listings:</strong> {activeListings}
</p>

<p>
  <strong>Remaining Slots:</strong>{" "}
  {unlimitedListings
    ? "Unlimited ♾️"
    Math.max(0, listingLimit - activeListings - pendingListings)
</p>
    </>
  ) : (
    <p>No active package</p>
  )}
</div>


        <div style={card}>
          <h3>Customer Inquiries</h3>
          <p>0 inquiries</p>
        </div>
      </section>

<section style={{ ...card, marginTop: 30 }}>
  <h2 style={{ color: "#b89b68" }}>
    My Property Listings
  </h2>

  {propertiesLoading && <p>Loading properties...</p>}

  {propertiesError && (
    <p style={{ color: "#b91c1c" }}>
      {propertiesError}
    </p>
  )}

  {!propertiesLoading &&
    !propertiesError &&
    myProperties.length === 0 && (
      <p>You have not added any properties yet.</p>
    )}

  <div style={{ display: "grid", gap: 16 }}>
    {myProperties.map((property) => (
      <div
        key={property.id}
        style={{
          border: "1px solid #e8e1d5",
          borderRadius: 12,
          padding: 16,
          overflowWrap: "anywhere",
        }}
      >
        {property.image && (
          <img
            src={property.image}
            alt={property.title}
            style={{
              width: "100%",
              maxWidth: 300,
              borderRadius: 10,
            }}
          />
        )}

        <h3>{property.title}</h3>

        <p>
          {property.city}, {property.country}
        </p>

        <p>
          {property.price?.toLocaleString("tr-TR")}{" "}
          {property.currency}
        </p>

        <p>
          <strong>Status: </strong>
          <span style={{
            color:
              property.status === "active"
                ? "#15803d"
                : property.status === "pending"
                ? "#b45309"
                : "#b91c1c",
          }}>
            {property.status === "active"
  ? "Active"
  : property.status === "pending"
  ? "Pending Approval"
  : property.status === "rejected"
  ? "Rejected"
  : property.status === "subscription_expired"
  ? "Suspended - Membership Expired"
  : "Unknown"}
          </span>
        </p>

        {property.status === "active" && (
          <a
            href={`/ilan/${property.id}`}
            style={{ color: "#b89b68", fontWeight: 600 }}
          >
            View Property
          </a>
        )}
        
{property.status !== "subscription_expired" && (
<a
  href={`/ilan-duzenle/${property.id}`}
  style={{
    display: "inline-block",
    marginTop: 12,
    marginRight: 12,
    padding: "10px 18px",
    background: "#b89b68",
    color: "#fff",
    borderRadius: 8,
    textDecoration: "none",
    fontWeight: 600,
  }}
>
  ✏️ Edit Property
</a>
)}

      </div>
    ))}
  </div>
</section>

      <section style={{ ...card, marginTop: 30 }}>
        <h2 style={{ color: "#b89b68" }}>
          Property Management
        </h2>
        <p>
          Manage your international real estate
          listings from one place.
        </p>
        {membershipExpired && (
  <p style={{
    padding: 15,
    background: "#fff1f1",
    border: "1px solid #e5b4b4",
    borderRadius: 8,
    color: "#b91c1c",
    fontWeight: 600
  }}>
    Your membership has expired.
    Please renew your membership to add new properties.
  </p>
)}
        {!membershipExpired && (
<a
  href="/ilan-ekle"
  style={{
    display: "inline-block",
    marginTop: 16,
    padding: "14px 24px",
    background: "#b89b68",
    color: "#fff",
    borderRadius: 8,
    textDecoration: "none",
    fontWeight: 600,
    fontSize: 16,
  }}
>
  + Add New Property
</a>
)}
      </section>
    </main>
  );
}
