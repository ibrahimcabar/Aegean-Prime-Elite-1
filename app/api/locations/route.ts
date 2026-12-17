
import { NextRequest, NextResponse } from "next/server";
import { Country, State, City } from "country-state-city";

export const runtime = "nodejs";

const cacheHeaders = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control":
    "public, s-maxage=86400, stale-while-revalidate=604800",
};

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;

    const type = searchParams.get("type") || "countries";
    const country = (
      searchParams.get("country") || ""
    ).trim().toUpperCase();

    const state = (
      searchParams.get("state") || ""
    ).trim().toUpperCase();

    const lang = searchParams.get("lang") || "tr";

    const locale = ["tr", "en", "de", "ru", "ar"].includes(lang)
      ? lang
      : "en";

    if (type === "countries") {
      const displayNames = new Intl.DisplayNames(
        [locale],
        { type: "region" }
      );

      const countries = Country.getAllCountries()
        .map((item) => ({
          name: displayNames.of(item.isoCode) || item.name,
          originalName: item.name,
          code: item.isoCode,
          flag: item.flag,
        }))
        .sort((a, b) =>
          a.name.localeCompare(b.name, locale)
        );

      return NextResponse.json(
        { countries },
        { headers: cacheHeaders }
      );
    }

    if (type === "states" || type === "cities") {
      if (!country || !Country.getCountryByCode(country)) {
        return NextResponse.json(
          { error: "Geçerli bir ülke kodu gerekli." },
          { status: 400 }
        );
      }
    }

    if (type === "states") {
      const states = State.getStatesOfCountry(country)
        .map((item) => ({
          name: item.name,
          code: item.isoCode,
          countryCode: item.countryCode,
        }))
        .sort((a, b) =>
          a.name.localeCompare(b.name, locale)
        );

      return NextResponse.json(
        { states },
        { headers: cacheHeaders }
      );
    }

    if (type === "cities") {
      if (state && !State.getStateByCodeAndCountry(state, country)) {
        return NextResponse.json(
          { error: "Geçersiz bölge kodu." },
          { status: 400 }
        );
      }

      const cityList = state
        ? City.getCitiesOfState(country, state)
        : City.getCitiesOfCountry(country) || [];

      const cities = cityList
        .map((item) => ({
          name: item.name,
          countryCode: item.countryCode,
          stateCode: item.stateCode,
        }))
        .sort((a, b) =>
          a.name.localeCompare(b.name, locale)
        );

      return NextResponse.json(
        { cities },
        { headers: cacheHeaders }
      );
    }

    return NextResponse.json(
      { error: "Geçersiz konum sorgusu." },
      { status: 400 }
    );
  } catch (error) {
    console.error("Locations API error:", error);

    return NextResponse.json(
      { error: "Konum bilgileri alınamadı." },
      { status: 500 }
    );
  }
}
