
import type { Metadata } from "next";
import { Suspense } from "react";
import PropertySearchClient from "./PropertySearchClient";
import "./properties.css";

export const metadata: Metadata = {
  title: "Explore Properties | Velora Prime Elite",
  description:
    "Discover exclusive villas, apartments and international real estate opportunities with Velora Prime Elite.",
  alternates: {
    canonical: "https://veloraprimeelite.com/properties",
  },
};

export default function PropertiesPage() {
  return (
    <Suspense
      fallback={
        <div className="velora-search-loading">
          VELORA PRIME ELITE
        </div>
      }
    >
      <PropertySearchClient />
    </Suspense>
  );
}
