"use client";

import { useEffect, useState } from "react";
import {
  Globe2,
  MapPin,
  Map,
  LoaderCircle,
} from "lucide-react";

import "./location-selector.css";

type Language = "tr" | "en" | "de" | "ru" | "ar";

type Country = {
  name: string;
  originalName: string;
  code: string;
  flag: string;
};

type State = {
  name: string;
  code: string;
  countryCode: string;
};

type City = {
  name: string;
  countryCode: string;
  stateCode: string;
};

export type LocationValue = {
  countryCode: string;
  countryName: string;
  stateCode: string;
  stateName: string;
  city: string;
  district: string;
};

export const emptyLocation: LocationValue = {
  countryCode: "",
  countryName: "",
  stateCode: "",
  stateName: "",
  city: "",
  district: "",
};

type Props = {
  language?: Language;
  value: LocationValue;
  onChange: (value: LocationValue) => void;
};

const translations = {
  tr: {
    country: "Ülke",
    state: "İl / Eyalet",
    city: "Şehir",
    district: "İlçe / Bölge",
    allCountries: "Tüm ülkeler",
    allStates: "Tüm iller / eyaletler",
    allCities: "Tüm şehirler",
    allDistricts: "Tüm ilçeler",
    loading: "Yükleniyor...",
    error: "Konumlar yüklenemedi.",
    retry: "Tekrar dene",
  },
  en: {
    country: "Country",
    state: "State / Region",
    city: "City",
    district: "District / Area",
    allCountries: "All countries",
    allStates: "All states / regions",
    allCities: "All cities",
    allDistricts: "All districts",
    loading: "Loading...",
    error: "Unable to load locations.",
    retry: "Try again",
  },
  de: {
    country: "Land",
    state: "Bundesland / Region",
    city: "Stadt",
    district: "Stadtteil / Bezirk",
    allCountries: "Alle Länder",
    allStates: "Alle Regionen",
    allCities: "Alle Städte",
    allDistricts: "Alle Bezirke",
    loading: "Wird geladen...",
    error: "Standorte konnten nicht geladen werden.",
    retry: "Erneut versuchen",
  },
  ru: {
    country: "Страна",
    state: "Регион",
    city: "Город",
    district: "Район",
    allCountries: "Все страны",
    allStates: "Все регионы",
    allCities: "Все города",
    allDistricts: "Все районы",
    loading: "Загрузка...",
    error: "Не удалось загрузить местоположения.",
    retry: "Повторить",
  },
  ar: {
    country: "الدولة",
    state: "الولاية / المنطقة",
    city: "المدينة",
    district: "الحي",
    allCountries: "جميع الدول",
    allStates: "جميع المناطق",
    allCities: "جميع المدن",
    allDistricts: "جميع الأحياء",
    loading: "جار التحميل...",
    error: "تعذر تحميل المواقع.",
    retry: "حاول مجدداً",
  },
};

async function loadLocations(
  params: Record<string, string>,
  signal: AbortSignal
) {
  const query = new URLSearchParams(params);

  const response = await fetch(
    `/api/locations?${query.toString()}`,
    { signal }
  );

  if (!response.ok) {
    throw new Error("Location request failed");
  }

  return response.json();
}

export default function LocationSelector({
  language = "en",
  value,
  onChange,
}: Props) {
  const t = translations[language] || translations.en;

  const [countries, setCountries] =
    useState<Country[]>([]);

  const [states, setStates] =
    useState<State[]>([]);

  const [cities, setCities] =
    useState<City[]>([]);

  const [loadingCountries, setLoadingCountries] =
    useState(true);

  const [loadingStates, setLoadingStates] =
    useState(false);

  const [loadingCities, setLoadingCities] =
    useState(false);

  const [countryError, setCountryError] =
    useState(false);

  const [stateError, setStateError] =
    useState(false);

  const [cityError, setCityError] =
    useState(false);

  const [retry, setRetry] = useState(0);

  const isTurkey = value.countryCode === "TR";

  useEffect(() => {
    const controller = new AbortController();

    setLoadingCountries(true);
    setCountryError(false);

    loadLocations(
      {
        type: "countries",
        lang: language,
      },
      controller.signal
    )
      .then((data) => {
        if (controller.signal.aborted) return;

        setCountries(
          Array.isArray(data.countries)
            ? data.countries
            : []
        );
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setCountryError(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingCountries(false);
        }
      });

    return () => controller.abort();
  }, [language, retry]);

  useEffect(() => {
    const controller = new AbortController();

    setStates([]);
    setStateError(false);

    if (!value.countryCode) {
      setLoadingStates(false);
      return;
    }

    setLoadingStates(true);

    loadLocations(
      {
        type: "states",
        country: value.countryCode,
        lang: language,
      },
      controller.signal
    )
      .then((data) => {
        if (controller.signal.aborted) return;

        setStates(
          Array.isArray(data.states)
            ? data.states
            : []
        );
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setStateError(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingStates(false);
        }
      });

    return () => controller.abort();
  }, [value.countryCode, language, retry]);

  useEffect(() => {
    const controller = new AbortController();

    setCities([]);
    setCityError(false);

    if (
      !value.countryCode ||
      (isTurkey && !value.stateCode)
    ) {
      setLoadingCities(false);
      return;
    }

    setLoadingCities(true);

    const params: Record<string, string> = {
      type: "cities",
      country: value.countryCode,
      lang: language,
    };

    if (value.stateCode) {
      params.state = value.stateCode;
    }

    loadLocations(params, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;

        setCities(
          Array.isArray(data.cities)
            ? data.cities
            : []
        );
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setCityError(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingCities(false);
        }
      });

    return () => controller.abort();
  }, [
    value.countryCode,
    value.stateCode,
    language,
    isTurkey,
    retry,
  ]);

  function selectCountry(code: string) {
    const country = countries.find(
      (item) => item.code === code
    );

    setStates([]);
    setCities([]);

    onChange({
      ...emptyLocation,
      countryCode: code,
      countryName: country?.originalName || "",
    });
  }

  function selectState(code: string) {
    const state = states.find(
      (item) => item.code === code
    );

    setCities([]);

    onChange({
      ...value,
      stateCode: code,
      stateName: state?.name || "",
      city: isTurkey ? state?.name || "" : "",
      district: "",
    });
  }

  function selectCity(name: string) {
    onChange({
      ...value,
      city: name,
      district: "",
    });
  }

  function selectDistrict(name: string) {
    onChange({
      ...value,
      district: name,
    });
  }

  const cityNames = Array.from(
    new Set(cities.map((item) => item.name))
  );

  const hasError =
    countryError || stateError || cityError;

  return (
    <div
      className="velora-location-selector"
      dir={language === "ar" ? "rtl" : "ltr"}
    >
      <div className="vls-field">
        <label>
          <Globe2 size={15} />
          {t.country}
        </label>

        <div className="vls-control">
          <select
            value={value.countryCode}
            aria-label={t.country}
            disabled={loadingCountries}
            onChange={(event) =>
              selectCountry(event.target.value)
            }
          >
            <option value="">
              {loadingCountries
                ? t.loading
                : `🌍 ${t.allCountries}`}
            </option>

            {countries.map((country) => (
              <option
                key={country.code}
                value={country.code}
              >
                {country.flag} {country.name}
              </option>
            ))}
          </select>

          {loadingCountries && (
            <LoaderCircle
              size={16}
              className="vls-spinner"
            />
          )}
        </div>
      </div>

      <div className="vls-field">
        <label>
          <MapPin size={15} />
          {isTurkey ? t.city : t.state}
        </label>

        <div className="vls-control">
          <select
            value={value.stateCode}
            aria-label={isTurkey ? t.city : t.state}
            disabled={
              !value.countryCode ||
              loadingStates ||
              states.length === 0
            }
            onChange={(event) =>
              selectState(event.target.value)
            }
          >
            <option value="">
              {loadingStates
                ? t.loading
                : isTurkey
                  ? t.allCities
                  : t.allStates}
            </option>

            {states.map((state) => (
              <option
                key={state.code}
                value={state.code}
              >
                {state.name}
              </option>
            ))}
          </select>

          {loadingStates && (
            <LoaderCircle
              size={16}
              className="vls-spinner"
            />
          )}
        </div>
      </div>

      <div className="vls-field">
        <label>
          <Map size={15} />
          {isTurkey ? t.district : t.city}
        </label>

        <div className="vls-control">
          <select
            value={
              isTurkey
                ? value.district
                : value.city
            }
            aria-label={
              isTurkey ? t.district : t.city
            }
            disabled={
              !value.countryCode ||
              loadingCities ||
              cityNames.length === 0 ||
              (isTurkey && !value.stateCode)
            }
            onChange={(event) =>
              isTurkey
                ? selectDistrict(event.target.value)
                : selectCity(event.target.value)
            }
          >
            <option value="">
              {loadingCities
                ? t.loading
                : isTurkey
                  ? t.allDistricts
                  : t.allCities}
            </option>

            {cityNames.map((name) => (
              <option
                key={name}
                value={name}
              >
                {name}
              </option>
            ))}
          </select>

          {loadingCities && (
            <LoaderCircle
              size={16}
              className="vls-spinner"
            />
          )}
        </div>
      </div>

      {hasError && (
        <div className="vls-error" role="alert">
          <span>{t.error}</span>

          <button
            type="button"
            onClick={() =>
              setRetry((current) => current + 1)
            }
          >
            {t.retry}
          </button>
        </div>
      )}
    </div>
  );
}
