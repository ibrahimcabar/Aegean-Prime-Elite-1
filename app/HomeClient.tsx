'use client';
import {useEffect,useMemo,useState} from 'react';
import LocationSelector, {
  emptyLocation,
  type LocationValue,
} from "./components/LocationSelector";
import {Search,MapPin,ArrowUpRight,Menu,X,MessageCircle,Send,Building2,Globe2,BedDouble,Ruler,Check,ShieldCheck} from 'lucide-react';

import {packages} from '../lib/data';
import PlatformIntro from "./PlatformIntro";
import GrowthPotential from "./components/GrowthPotential";
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

export default function Home({
  initialProperties = [],
  initialLanguage = "en",
}: {
  initialProperties?: any[];
  initialLanguage?: string;
}) {

  
const [goldenLifeShares, setGoldenLifeShares] = useState<number | null>(null);

useEffect(() => {
  const loadGoldenLifeShares = async () => {
    const { data, error } = await supabase
      .from("golden_life_shares")
      .select("remaining_shares")
      .eq("id", 1)
      .single();

    if (error) {
      console.error("Golden Life hisse hatası:", error.message);
      return;
    }

    setGoldenLifeShares(data.remaining_shares);
  };

  loadGoldenLifeShares();

  const interval = setInterval(loadGoldenLifeShares, 30000);

  return () => clearInterval(interval);
}, []);

  const [cookieConsent, setCookieConsent] = useState<string | null>(null);
  useEffect(() => {
  const savedConsent = localStorage.getItem("analytics_consent");
console.log("Kaydedilen çerez izni:", savedConsent);
  if (savedConsent === "accepted" || savedConsent === "rejected") {
    setCookieConsent(savedConsent);
  }
}, []);
  useEffect(() => {
  // Ziyaretçi takibi için izin verilmişse çalışır.
  if (localStorage.getItem("analytics_consent") !== "accepted") {
    return;
  }
let visitorId = localStorage.getItem("aegean-visitor-id");

if (!visitorId) {
  visitorId = crypto.randomUUID();
  localStorage.setItem("aegean-visitor-id", visitorId);
}
  fetch("/api/visitor-track", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      event_type: "page_view",
      page_path: window.location.pathname,
      language: localStorage.getItem("aegean-language") || "en",
    visitor_id: visitorId,
    }),
  })
  .then(async (response) => {
    const result = await response.json();

    console.log("Ziyaretçi takip sonucu:", {
      status: response.status,
      result,
    });
  })
  .catch((error) => {
    console.error("Ziyaretçi takip hatası:", error);
  });
}, [cookieConsent]);
const [query,setQuery]=useState('');const [kind,setKind]=useState('All types');const [chat,setChat]=useState(false);const [message,setMessage]=useState('');const [messages,setMessages]=useState<{who:'user'|'bot';text:string}[]>([{who:'bot',text:'Welcome to Velora Prime Elite. Where would you like to find your next property?'}]);const [mobile,setMobile]=useState(false);
  const [location, setLocation] =
  useState<LocationValue>({ ...emptyLocation });
const [minPrice, setMinPrice] = useState('');
  const [minBedrooms, setMinBedrooms] = useState('');
const [minArea, setMinArea] = useState('');
const [maxArea, setMaxArea] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [maxPrice, setMaxPrice] = useState('');

const [selectedCurrency, setSelectedCurrency] = useState('EUR');
useEffect(() => {
  const savedCurrency = localStorage.getItem("velora-currency");

  if (
    savedCurrency &&
    ["EUR", "USD", "TRY", "BTC", "ETH", "USDT"].includes(savedCurrency)
  ) {
    setSelectedCurrency(savedCurrency);
  }
}, []);
const [exchangeRates, setExchangeRates] = useState<Record<string, number> | null>(null);

useEffect(() => {
  const loadExchangeRates = async () => {
    try {
      const response = await fetch('/api/exchange-rates');

      if (!response.ok) {
        throw new Error('Exchange rates unavailable');
      }

      const data = await response.json();

      if (
        data.base !== 'EUR' ||
        !['EUR', 'USD', 'TRY'].every(
          currency =>
            typeof data.rates?.[currency] === 'number' &&
            Number.isFinite(data.rates[currency]) &&
            data.rates[currency] > 0
        )
      ) {
        throw new Error('Invalid exchange rates');
      }

      setExchangeRates(data.rates);
    } catch (error) {
      console.error('Exchange rate error:', error);
      setExchangeRates(null);
    }
  };

    loadExchangeRates();

  const interval = setInterval(
    loadExchangeRates,
    60000
  );

  return () => clearInterval(interval);
}, []);


const dbProperties = initialProperties;

  const [propertyImages, setPropertyImages] = useState<
  Record<number, string[]>
>({});
  useEffect(() => {
  
const loadPropertyImages = async () => {
    const propertyIds = dbProperties.map(p => p.id);

    if (propertyIds.length === 0) {
      setPropertyImages({});
      return;
    }

    const { data, error } = await supabase
      .from("property_images")
      .select("property_id, image_url, sort_order")
      .in("property_id", propertyIds)
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });


    if (error) {
      console.error("Property images error:", error);
      return;
    }

    const grouped: Record<number, string[]> = {};

    for (const image of data ?? []) {
      if (!grouped[image.property_id]) {
        grouped[image.property_id] = [];
      }

      if (!grouped[image.property_id].includes(image.image_url)) {
        grouped[image.property_id].push(image.image_url);
      }
    }

    setPropertyImages(grouped);
  };

  loadPropertyImages();
}, []);
  const [activePhotoIndexes, setActivePhotoIndexes] = useState<
  Record<number, number>
>({});
 function changePropertyPhoto(
  propertyId: number,
  direction: number,
  totalPhotos: number
) {
  if (totalPhotos <= 1) return;

  setActivePhotoIndexes(previous => ({
    ...previous,
    [propertyId]:
      ((previous[propertyId] ?? 0) +
        direction +
        totalPhotos) % totalPhotos
  }));
}
  function getPropertyPhotos(propertyId: number, coverImage: string) {
  return Array.from(
    new Set(
      [
        coverImage,
        ...(propertyImages[propertyId] ?? [])
      ].filter(Boolean)
    )
  );
}
const [language, setLanguage] = useState(initialLanguage);


  
useEffect(() => {
  const supportedLanguages = ["en", "tr", "de", "ru", "ar"];

  const pathLanguage = window.location.pathname.split("/")[1];

  if (supportedLanguages.includes(pathLanguage)) {
    setLanguage(pathLanguage);
    return;
  }

  const savedLanguage = localStorage.getItem("aegean-language");

  if (savedLanguage && supportedLanguages.includes(savedLanguage)) {
    setLanguage(savedLanguage);
  }
}, []);



 const translations = {
  en: ["Properties", "For Partners", "Pricing", "About"],
  tr: ["Gayrimenkuller", "İş Ortaklarımız", "Fiyatlandırma", "Hakkımızda"],
  de: ["Immobilien", "Für Partner", "Preise", "Über uns"],
  ru: ["Недвижимость", "Партнёрам", "Цены", "О нас"],
  ar: ["العقارات", "للشركاء", "الأسعار", "من نحن"]
};

const t = translations[language as keyof typeof translations]; 

const convertPrice = (
  price: number,
  fromCurrency: string,
  toCurrency: string
): number | null => {
  if (!Number.isFinite(price) || price < 0) return null;

  if (fromCurrency === toCurrency) return price;

  if (!exchangeRates) return null;

  const fromRate = exchangeRates[fromCurrency];
  const toRate = exchangeRates[toCurrency];

  if (!fromRate || !toRate) return null;

  return (price / fromRate) * toRate;
};

const formatPropertyPrice = (
  price: number,
  originalCurrency: string
): string => {
  const converted = convertPrice(
    price,
    originalCurrency,
    selectedCurrency
  );

  const amount = converted ?? price;
  const currency =
    converted !== null
      ? selectedCurrency
      : originalCurrency;

  const isCrypto = ["BTC", "ETH", "USDT"].includes(currency);

  if (isCrypto) {
    const symbols: Record<string, string> = {
      BTC: "₿",
      ETH: "Ξ",
      USDT: "₮",
    };

    return `≈ ${symbols[currency]} ${amount.toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: currency === "BTC" ? 4 : currency === "ETH" ? 3 : 2,
    })} ${currency}`;
  }

  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
};
function formatPropertyLocation(property: any) {
  const originalCountry = String(
    property.country || ""
  ).trim();

  const isTurkey = [
    "turkey",
    "türkiye",
    "turkiye",
  ].includes(originalCountry.toLowerCase());

  const code = String(
    property.country_code || (isTurkey ? "TR" : "")
  ).toUpperCase();

  const validCode = /^[A-Z]{2}$/.test(code);

  const flag = validCode
    ? String.fromCodePoint(
        ...Array.from(code).map(
          char => 127397 + char.charCodeAt(0)
        )
      )
    : "";

  let country = originalCountry;

  if (validCode) {
    try {
      country =
        new Intl.DisplayNames([language], {
          type: "region",
        }).of(code) || originalCountry;
    } catch {
      country = originalCountry;
    }
  }

  if (code === "TR" && ["tr", "en"].includes(language)) {
    country = "Türkiye";
  }

  const parts = [
    country,
    property.state_name,
    property.city,
    property.district,
  ].filter(Boolean);

  return `${flag} ${[...new Set(parts)].join(" / ")}`.trim();
}
const filtered = useMemo(() => {
  return dbProperties.slice(0, 6).map(p => ({
    ...p,
    type: p.property_type === 'villa'
      ? 'Villa'
      : p.property_type === 'apartment'
      ? 'Apartment'
      : p.property_type,
    area: Number(p.area_sqm) || 0,
    beds: p.beds ?? 0,
    isLive: true,
    image: p.image || '',
    price: Number(p.price) || 0,
    currency: p.currency || 'TRY',
    address: p.street_address || ''
  }));
}, [dbProperties]);




function submit() {
  const params = new URLSearchParams({
    lang: language,
    currency: selectedCurrency,
    page: "1",
    sort: sortBy === "default" ? "newest" : sortBy,
  });

  if (query.trim()) {
    params.set("search", query.trim());
  }
if (location.countryCode) {
  params.set("countryCode", location.countryCode);
}

if (location.stateCode) {
  params.set("stateCode", location.stateCode);
}

if (location.city && location.countryCode !== "TR") {
  params.set("city", location.city);
}

if (location.district) {
  params.set("district", location.district);
}
  if (kind !== "All types") {
    params.set("type", kind);
  }

  if (minBedrooms !== "") {
    params.set("minBeds", minBedrooms);
  }

  if (minArea !== "") {
    params.set("minArea", minArea);
  }

  if (maxArea !== "") {
    params.set("maxArea", maxArea);
  }

  if (minPrice !== "") {
    params.set("minPrice", minPrice);
  }

  if (maxPrice !== "") {
    params.set("maxPrice", maxPrice);
  }

  localStorage.setItem("aegean-language", language);
  localStorage.setItem("velora-currency", selectedCurrency);

  window.location.assign(
    `/properties?${params.toString()}`
  );
}



async function send() {
  if (!message.trim()) return;

  const m = message.trim();
  const history = [...messages, { who: "user" as const, text: m }];

  setMessages(history);
  setMessage("");

  try {
    const response = await fetch("/api/ai-chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        messages: history.map((item) => ({
          role: item.who === "user" ? "user" : "assistant",
          content: item.text
        }))
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "AI bağlantı hatası");
    }

    setMessages((old) => [
      ...old,
      {
        who: "bot",
        text: data.reply || "Şu anda cevap oluşturulamıyor."
      }
    ]);
  } catch (error) {
    console.error("Velora AI:", error);

    setMessages((old) => [
      ...old,
      {
        who: "bot",
        text: "Şu anda bağlantı sorunu yaşıyoruz. Lütfen tekrar deneyin."
      }
    ]);
  }
}

return <><header className="header"><a href="#top" className="brand">
  <img
  src="/velora-logo.png"
  alt="Velora Prime Elite"
  style={{
    height: "clamp(64px, 6vw, 90px)",
    width: "auto",
    maxWidth: "240px",
    objectFit: "contain",
    display: "block",
    flexShrink: 0
  }}
/>
</a><nav className={mobile?'nav show':'nav'}><a href={`/properties?lang=${encodeURIComponent(language)}&currency=${encodeURIComponent(selectedCurrency)}`}>{t[0]}</a><a href="#how">{t[1]}</a><a href="#packages">{t[2]}</a><a href="#about">{t[3]}</a></nav><div className="header-actions"><select
  aria-label="Select language"
  value={language}
  
onChange={(e) => {
  const selectedLanguage = e.target.value;

  localStorage.setItem("aegean-language", selectedLanguage);

  window.location.assign(`/${selectedLanguage}`);
}}

  style={{
    padding: "9px",
    borderRadius: "8px",
    border: "1px solid #b99a60",
    background: "#18382c",
    color: "white",
    cursor: "pointer"
  }}
>
  <option value="en">🇬🇧 English</option>
  <option value="tr">🇹🇷 Türkçe</option>
  <option value="de">🇩🇪 Deutsch</option>
  <option value="ru">🇷🇺 Русский</option>
  <option value="ar">🇸🇦 العربية</option>
</select><a
  href="/giris"
  className="outline-btn"
  style={{
    border: "1px solid #b99a60",
    color: "#e1c58b",
background: "#18382c",
    borderRadius: "8px",
    whiteSpace: "nowrap",
    padding: "10px 16px"
  }}
>
  {language === "tr" ? "Partner Girişi" :
   language === "de" ? "Partner-Login" :
   language === "ru" ? "Вход для партнёров" :
   language === "ar" ? "دخول الشركاء" :
   "Partner Login"}
</a><a className="outline-btn" href="/ilan-ekle">
  {language === "tr" ? "İlan Ver" :
   language === "de" ? "Immobilie inserieren" :
   language === "ru" ? "Разместить объявление" :
   language === "ar" ? "أضف عقارك" :
   "List a Property"}
  <ArrowUpRight size={15}/>
</a><button className="menu" aria-label="Toggle menu" onClick={()=>setMobile(!mobile)}>{mobile?<X/>:<Menu/>}</button></div></header>
<main id="top"><section className="hero"><div className="hero-image"/><div className="hero-overlay"/><div className="hero-content"><div className="eyebrow">
  {language === "tr" ? "DÜNYA SİZİN ADRESİNİZ" :
   language === "de" ? "DIE WELT IST IHRE ADRESSE" :
   language === "ru" ? "ВЕСЬ МИР — ВАШ АДРЕС" :
   language === "ar" ? "العالم هو عنوانك" :
   "THE WORLD IS YOUR ADDRESS"}
  <span/>
</div><h1>
  {language === "tr" ? <>Olağanüstü gayrimenkuller.<br/><em>Sınırların ötesinde.</em></> :
   language === "de" ? <>Außergewöhnliche Immobilien.<br/><em>Grenzenlos.</em></> :
   language === "ru" ? <>Исключительная недвижимость.<br/><em>Без границ.</em></> :
   language === "ar" ? <>عقارات استثنائية.<br/><em>بلا حدود.</em></> :
   <>Extraordinary properties.<br/><em>Without borders.</em></>}
</h1><p>
  {language === "tr"
    ? "Dünyanın dört bir yanındaki seçkin konutları ve yatırım fırsatlarını tek bir platformda keşfedin."
    : language === "de"
    ? "Entdecken Sie exklusive Immobilien und Investitionsmöglichkeiten aus aller Welt auf einer einzigen Plattform."
    : language === "ru"
    ? "Откройте для себя эксклюзивную недвижимость и инвестиционные возможности по всему миру на одной платформе."
    : language === "ar"
    ? "اكتشف العقارات الفاخرة والفرص الاستثمارية حول العالم في منصة واحدة."
    : "Discover exceptional homes and investment opportunities across the globe, curated in one seamless destination."}
</p><div className="search-panel">
  <div style={{
  width: "100%",
  gridColumn: "1 / -1",
  flexBasis: "100%",
  minWidth: 0
}}>
  <LocationSelector
    language={language as "tr" | "en" | "de" | "ru" | "ar"}
    value={location}
    onChange={setLocation}
  />
</div>
  <div className="search-input"><MapPin size={20}/><input aria-label="Search location" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>e.key==='Enter'&&submit()} placeholder={
  language === "tr" ? "Şehir, ülke veya sokak ara (örn. Berlin Hauptstraße)" :
  language === "de" ? "Stadt, Land oder Straße suchen (z. B. Berlin Hauptstraße)" :
  language === "ru" ? "Поиск по городу, стране или улице" :
  language === "ar" ? "ابحث عن مدينة أو دولة أو شارع" :
  "Search city, country or street (e.g. Berlin Hauptstraße)"
}/></div><select aria-label="Property type" value={kind} onChange={e=>setKind(e.target.value)}><option value="All types">
  {language === "tr" ? "Tüm Türler" :
   language === "de" ? "Alle Typen" :
   language === "ru" ? "Все типы" :
   language === "ar" ? "جميع الأنواع" :
   "All types"}
</option>
<option value="Apartment">
  {language === "tr" ? "Daire" :
   language === "de" ? "Wohnung" :
   language === "ru" ? "Квартира" :
   language === "ar" ? "شقة" :
   "Apartment"}
</option>
<option value="Villa">
  {language === "tr" ? "Villa" :
   language === "de" ? "Villa" :
   language === "ru" ? "Вилла" :
   language === "ar" ? "فيلا" :
   "Villa"}

</option></select>
 <select
  aria-label="Minimum bedrooms"
  value={minBedrooms}
  onChange={(e) => setMinBedrooms(e.target.value)}
>
  <option value="">
    {language === "tr" ? "Oda Sayısı" :
     language === "de" ? "Schlafzimmer" :
     language === "ru" ? "Количество спален" :
     language === "ar" ? "عدد غرف النوم" :
     "Bedrooms"}
  </option>
  <option value="1">1+</option>
  <option value="2">2+</option>
  <option value="3">3+</option>
  <option value="4">4+</option>
  <option value="5">5+</option>
</select> 
  <input
  type="number"
  min="0"
  placeholder={
    language === "tr" ? "Min. m²" :
    language === "de" ? "Min. m²" :
    language === "ru" ? "Мин. м²" :
    language === "ar" ? "الحد الأدنى م²" :
    "Min. m²"
  }
  value={minArea}
  onChange={(e) => setMinArea(e.target.value)}
  aria-label="Minimum area"
/>

<input
  type="number"
  min="0"
  placeholder={
    language === "tr" ? "Maks. m²" :
    language === "de" ? "Max. m²" :
    language === "ru" ? "Макс. м²" :
    language === "ar" ? "الحد الأقصى م²" :
    "Max. m²"
  }
  value={maxArea}
  onChange={(e) => setMaxArea(e.target.value)}
  aria-label="Maximum area"
/>
 <select
  aria-label="Sort properties"
  value={sortBy}
  onChange={(e) => setSortBy(e.target.value)}
>
  <option value="default">
    {language === "tr" ? "Sıralama" :
     language === "de" ? "Sortieren" :
     language === "ru" ? "Сортировка" :
     language === "ar" ? "الترتيب" :
     "Sort by"}
  </option>

  <option value="price_asc">
    {language === "tr" ? "Fiyat: Artan" :
     language === "de" ? "Preis: Aufsteigend" :
     language === "ru" ? "Цена: По возрастанию" :
     language === "ar" ? "السعر: من الأقل للأعلى" :
     "Price: Low to High"}
  </option>

  <option value="price_desc">
    {language === "tr" ? "Fiyat: Azalan" :
     language === "de" ? "Preis: Absteigend" :
     language === "ru" ? "Цена: По убыванию" :
     language === "ar" ? "السعر: من الأعلى للأقل" :
     "Price: High to Low"}
  </option>

  <option value="area_asc">
    {language === "tr" ? "m²: Küçükten Büyüğe" :
     language === "de" ? "Fläche: Aufsteigend" :
     language === "ru" ? "Площадь: По возрастанию" :
     language === "ar" ? "المساحة: من الأصغر للأكبر" :
     "Area: Small to Large"}
  </option>

  <option value="area_desc">
    {language === "tr" ? "m²: Büyükten Küçüğe" :
     language === "de" ? "Fläche: Absteigend" :
     language === "ru" ? "Площадь: По убыванию" :
     language === "ar" ? "المساحة: من الأكبر للأصغر" :
     "Area: Large to Small"}
  </option>
</select> 
<input
  type="number"
  min="0"
    step="any"
  placeholder={language === "tr" ? "Min. fiyat" : language === "de" ? "Min. Preis" : language === "ru" ? "Мин. цена" : language === "ar" ? "أقل سعر" : "Min. price"}
  value={minPrice}
  onChange={e => setMinPrice(e.target.value)}
  aria-label="Minimum price"
/>
<input
  type="number"
  min="0"
  step="any"
  placeholder={language === "tr" ? "Maks. fiyat" : language === "de" ? "Max. Preis" : language === "ru" ? "Макс. цена" : language === "ar" ? "أعلى سعر" : "Max. price"}
  value={maxPrice}
  onChange={e => setMaxPrice(e.target.value)}
  aria-label="Maximum price"
/>
  
<select
  aria-label="Currency"
  value={selectedCurrency}
  onChange={e => {
  setSelectedCurrency(e.target.value);
  localStorage.setItem("velora-currency", e.target.value);
}}
>
  <option value="TRY">₺ TRY</option>
<option value="EUR">€ EUR</option>
<option value="USD">$ USD</option>
<option value="BTC" disabled={!exchangeRates?.BTC}>₿ BTC</option>
<option value="ETH" disabled={!exchangeRates?.ETH}>Ξ ETH</option>
<option value="USDT" disabled={!exchangeRates?.USDT}>₮ USDT</option>
</select>

<button onClick={submit}>

  <Search size={18}/>
  {language === "tr" ? "Keşfet" :
   language === "de" ? "Entdecken" :
   language === "ru" ? "Исследовать" :
   language === "ar" ? "استكشف" :
   "Explore"}
</button></div><div className="hero-bottom"><span><Globe2 size={17}/>
{language === "tr" ? "FIRSATLARLA DOLU BİR DÜNYA" :
 language === "de" ? "EINE WELT VOLLER MÖGLICHKEITEN" :
 language === "ru" ? "МИР ВОЗМОЖНОСТЕЙ" :
 language === "ar" ? "عالم من الفرص" :
 "A WORLD OF OPPORTUNITY"}</span></div></div></section>
<GrowthPotential language={language} />
<PlatformIntro language={language} />
{(
  <section
    aria-label="Velora Prime Elite 30-day free trial"
    style={{
      padding: "55px 20px",
      background: "#f8f7f4"
    }}
  >
    <div
      style={{
        maxWidth: 1150,
        margin: "0 auto",
        padding: "45px 25px",
        background: "linear-gradient(135deg, #102a22, #18382c, #294c3e)",
        border: "1px solid #b99a60",
        borderRadius: 22,
        textAlign: "center",
        boxShadow: "0 18px 50px rgba(24,56,44,0.2)"
      }}
    >
      <div style={{
        color: "#d9bd82",
        fontSize: 13,
        fontWeight: 700,
        letterSpacing: 2,
        marginBottom: 18
      }}>
        VELORA PRIME ELITE • GLOBAL PARTNERSHIP
      </div>

      <h2 style={{
        color: "#ffffff",
        fontSize: "clamp(29px, 5vw, 52px)",
        lineHeight: 1.2,
        margin: "0 0 20px"
      }}>
        {({
  tr: "İlk 30 Gün Ücretsiz. Sınırların Ötesine Geçin.",
  en: "30 Days Free. Go Beyond Borders.",
  de: "30 Tage kostenlos. Über Grenzen hinaus.",
  ru: "30 дней бесплатно. Выходите за границы.",
  ar: "30 يومًا مجانًا. انطلق بلا حدود."
} as Record<string, string>)[language] ??
  "30 Days Free. Go Beyond Borders."}
      </h2>

      <p style={{
        color: "#e8e8e2",
        fontSize: "clamp(16px, 2vw, 20px)",
        lineHeight: 1.8,
        maxWidth: 750,
        margin: "0 auto 25px"
      }}>
        {({
  tr: "Starter paketini ilk 30 gün ücretsiz deneyin. 5 ilan hakkıyla uluslararası gayrimenkul pazarına adım atın. Kredi kartı gerekmez. Deneme süresinden sonra devam etmek isterseniz aylık yalnızca 29 €.",
  en: "Try the Starter plan free for your first 30 days. Enter the international real estate market with 5 property listings. No credit card required. Continue for just €29 per month after your trial.",
  de: "Testen Sie das Starter-Paket 30 Tage kostenlos. Starten Sie mit 5 Immobilienanzeigen auf dem internationalen Immobilienmarkt. Keine Kreditkarte erforderlich. Danach auf Wunsch für nur 29 € pro Monat.",
  ru: "Попробуйте тариф Starter бесплатно в течение 30 дней. Разместите до 5 объявлений на международном рынке недвижимости. Банковская карта не требуется. После пробного периода — всего 29 € в месяц при желании продолжить.",
  ar: "جرّب باقة Starter مجانًا لمدة 30 يومًا. انطلق في سوق العقارات الدولي مع 5 إعلانات عقارية. لا حاجة إلى بطاقة ائتمان. يمكنك الاستمرار بعد الفترة التجريبية مقابل 29 يورو شهريًا."
} as Record<string, string>)[language]}
      </p>

      <div style={{
        display: "flex",
        justifyContent: "center",
        flexWrap: "wrap",
        gap: 12,
        marginBottom: 30
      }}>
        {["Starter"].map(plan => (
          <span
            key={plan}
            style={{
              border: "1px solid #b99a60",
              borderRadius: 9,
              padding: "11px 17px",
              color: "#ffffff",
              fontWeight: 600,
              fontSize: 14
            }}
          >
            {plan}
          </span>
        ))}
      </div>

      <a
        href="#packages"
        style={{
          display: "inline-block",
          padding: "16px 30px",
          background: "#d9bd82",
          color: "#18382c",
          borderRadius: 10,
          fontWeight: 800,
          textDecoration: "none",
          fontSize: 16
        }}
      >
        {({
  tr: "30 Gün Ücretsiz Deneyin",
  en: "Start Your 30-Day Free Trial",
  de: "30 Tage kostenlos testen",
  ru: "Начать бесплатный 30-дневный период",
  ar: "ابدأ تجربتك المجانية لمدة 30 يومًا"
} as Record<string, string>)[language]}
      </a>

      <p style={{
        color: "#d9bd82",
        fontSize: 13,
        marginTop: 22,
        marginBottom: 0
      }}>
        {({
  tr: "Ücretsiz deneme hakkı yalnızca bir kez kullanılabilir. Süre, üyelik aktivasyonuyla başlar.",
  en: "The free trial is available only once and starts upon membership activation.",
  de: "Die kostenlose Testphase ist nur einmal verfügbar und beginnt mit der Aktivierung der Mitgliedschaft.",
  ru: "Бесплатный пробный период предоставляется только один раз и начинается с активации членства.",
  ar: "الفترة التجريبية المجانية متاحة مرة واحدة فقط وتبدأ عند تفعيل العضوية."
} as Record<string, string>)[language]}
      </p>
    </div>
  </section>
)}

<section className="golden-life-showcase" style={{
  padding: "65px 20px",
  background: "#f8f7f4",
  textAlign: "center"
}}>

  <div style={{
    maxWidth: 1100,
    margin: "auto",
    padding: "55px 25px",
    background: "linear-gradient(135deg, #18382c, #294c3e)",
    border: "1px solid #b99a60",
    borderRadius: 22,
    boxShadow: "0 20px 55px rgba(24,56,44,0.18)"
  }}>
    <p style={{
      color: "#d9bd82",
      fontWeight: 700,
      letterSpacing: 4,
      fontSize: 13
    }}>
      {language === "tr" ? "VELORA PRIME ELITE • ÖZEL PROJE" :
 language === "de" ? "VELORA PRIME ELITE • EXKLUSIVES PROJEKT" :
 language === "ru" ? "VELORA PRIME ELITE • ОСОБЫЙ ПРОЕКТ" :
 language === "ar" ? "VELORA PRIME ELITE • مشروع خاص" :
 "VELORA PRIME ELITE • SPECIAL PROJECT"}
    </p>

    <h2 style={{
      fontSize: "clamp(38px, 6vw, 68px)",
      color: "#ffffff",
      margin: "25px 0 12px",
      letterSpacing: 2
    }}>
      GOLDEN LIFE
    </h2>
<img
  src="/golden-life/50991BE5-186E-470A-9857-4E8F5C432CAF.png"
  alt="Golden Life Lüks Konut Projesi"
  style={{
    width: "100%",
    maxWidth: 950,
    height: "auto",
    borderRadius: 16,
    margin: "25px auto",
    display: "block",
    border: "1px solid #b99a60"
  }}
/>
    <p style={{
      color: "#d9bd82",
      fontSize: 17,
      letterSpacing: 2
    }}>
      ANTALYA • KAYADİBİ / KARAÖZ
    </p>

    <p style={{
      color: "#e8e8e2",
      fontSize: 19,
      margin: "25px auto",
      maxWidth: 650,
      lineHeight: 1.8
    }}>
     {language === "tr"
  ? "Doğanın kalbinde ayrıcalıklı bir yaşam. Modern mimari, konforlu konutlar ve gayrimenkul yatırım fırsatları."
  : language === "de"
  ? "Exklusives Wohnen im Herzen der Natur. Moderne Architektur, komfortable Immobilien und attraktive Investitionsmöglichkeiten."
  : language === "ru"
  ? "Привилегированная жизнь в окружении природы. Современная архитектура, комфортное жильё и возможности инвестиций в недвижимость."
  : language === "ar"
  ? "حياة مميزة في قلب الطبيعة. هندسة معمارية حديثة ومنازل مريحة وفرص استثمار عقاري."
  : "Exclusive living in the heart of nature. Modern architecture, comfortable homes and real estate investment opportunities."} 
    </p>

    <div style={{
      display: "flex",
      justifyContent: "center",
      flexWrap: "wrap",
      gap: 15,
      margin: "30px 0"
    }}>
      {(language === "tr"
  ? ["1+0 Stüdyo", "1+1 Daire", "2+1 Daire", "Villa"]
  : language === "de"
  ? ["1+0 Studio", "1+1 Wohnung", "2+1 Wohnung", "Villa"]
  : language === "ru"
  ? ["1+0 Студия", "1+1 Квартира", "2+1 Квартира", "Вилла"]
  : language === "ar"
  ? ["استوديو 1+0", "شقة 1+1", "شقة 2+1", "فيلا"]
  : ["1+0 Studio", "1+1 Apartment", "2+1 Apartment", "Villa"]
).map((item) => (
        <span key={item} style={{
          padding: "10px 17px",
          border: "1px solid #b99a60",
          borderRadius: 8,
          color: "#ffffff",
          fontSize: 14
        }}>
          {item}
        </span>
      ))}
    </div>

    <div style={{
      background: "rgba(255,255,255,0.08)",
      border: "1px solid #b99a60",
      borderRadius: 14,
      padding: "25px 15px",
      maxWidth: 550,
      margin: "30px auto"
    }}>
      <p style={{ color: "#e8e8e2", fontSize: 16 }}>
       {language === "tr" ? "Kooperatif Katılım Ücreti" :
 language === "de" ? "Genossenschaftsbeitrittsgebühr" :
 language === "ru" ? "Вступительный взнос в кооператив" :
 language === "ar" ? "رسوم الانضمام إلى التعاونية" :
 "Cooperative Membership Fee"} 
      </p>

      <h3 style={{
        color: "#d9bd82",
        fontSize: "clamp(30px, 5vw, 44px)",
        margin: "10px 0"
      }}>
        600.000 TL
      </h3>

      <p style={{ color: "#e8e8e2", fontSize: 15 }}>
       {language === "tr" ? "Konut fiyatları 50.000 €'dan başlıyor" :
 language === "de" ? "Immobilienpreise ab 50.000 €" :
 language === "ru" ? "Цены на жильё от 50 000 €" :
 language === "ar" ? "تبدأ أسعار العقارات من 50,000 يورو" :
 "Property prices start from €50,000"} 
      </p>
     
{goldenLifeShares !== null && (
  <div style={{
    margin: "28px auto 0",
    padding: "24px 20px",
    maxWidth: 450,
    border: "1px solid #b99a60",
    borderRadius: 16,
    background: "rgba(24,56,44,0.65)",
    textAlign: "center"
  }}>
    <div style={{
      color: "#d6bd88",
      fontSize: "clamp(42px, 7vw, 64px)",
      fontWeight: 700
    }}>
      {goldenLifeShares.toLocaleString("tr-TR")}
    </div>

    <div style={{
      color: "#ffffff",
      fontSize: 18,
      fontWeight: 600,
      letterSpacing: 2
    }}>
      {({
        tr: "KALAN HİSSE",
        en: "REMAINING SHARES",
        de: "VERFÜGBARE ANTEILE",
        ru: "ОСТАЛОСЬ ДОЛЕЙ",
        ar: "الحصص المتبقية"
      } as Record<string, string>)[language] ?? "REMAINING SHARES"}
    </div>

    <p style={{
      color: "#e8e5dc",
      fontSize: 13,
      marginTop: 12
    }}>
      {({
        tr: "Toplam 1.400 hisse",
        en: "1,400 shares in total",
        de: "Insgesamt 1.400 Anteile",
        ru: "Всего 1 400 долей",
        ar: "إجمالي ١٤٠٠ حصة"
      } as Record<string, string>)[language] ?? "1,400 shares in total"}
    </p>

    <div style={{
      height: 9,
      background: "rgba(255,255,255,0.2)",
      borderRadius: 20,
      overflow: "hidden",
      marginTop: 16
    }}>
      <div style={{
        width: `${Math.max(0, Math.min(100, ((1400 - goldenLifeShares) / 1400) * 100))}%`,
        height: "100%",
        background: "#d6bd88",
        borderRadius: 20
      }} />
    </div>
  </div>
)}
 
    </div>

    <p style={{ color: "#d9bd82", fontSize: 16 }}>
     {language === "tr" ? "36 Aylık Ödeme Planı" :
 language === "de" ? "36-Monats-Zahlungsplan" :
 language === "ru" ? "План оплаты на 36 месяцев" :
 language === "ar" ? "خطة سداد لمدة 36 شهرًا" :
 "36-Month Payment Plan"} 
    </p>

    <a
      href="/projects/golden-life"
      style={{
        display: "inline-block",
        marginTop: 20,
        padding: "17px 38px",
        background: "#b99a60",
        color: "#18382c",
        borderRadius: 10,
        textDecoration: "none",
        fontWeight: 800,
        fontSize: 17
      }}
    >
     {language === "tr" ? "GOLDEN LIFE'I KEŞFET →" :
 language === "de" ? "GOLDEN LIFE ENTDECKEN →" :
 language === "ru" ? "ОТКРОЙТЕ GOLDEN LIFE →" :
 language === "ar" ? "اكتشف جولدن لايف ←" :
 "EXPLORE GOLDEN LIFE →"} 
    </a>
  </div>
</section>
<section className="section listings" id="properties"><div className="section-heading"><div><div className="kicker">
  {language === "tr" ? "GAYRİMENKUL KOLEKSİYONU" :
   language === "de" ? "IMMOBILIENKOLLEKTION" :
   language === "ru" ? "КОЛЛЕКЦИЯ НЕДВИЖИМОСТИ" :
   language === "ar" ? "مجموعة العقارات" :
   "THE COLLECTION"}
</div><h2>
  {language === "tr" ? <>Olağanüstü <em>gayrimenkulleri keşfedin.</em></> :
   language === "de" ? <>Entdecken Sie außergewöhnliche <em>Immobilien.</em></> :
   language === "ru" ? <>Откройте для себя уникальную <em>недвижимость.</em></> :
   language === "ar" ? <>اكتشف <em>عقارات استثنائية.</em></> :
   <>Explore remarkable <em>places.</em></>}
</h2><p>
  
{language === "tr"
  ? "Güncel gayrimenkul ilanlarımızı keşfedin."
  : language === "de"
  ? "Entdecken Sie unsere aktuellen Immobilienangebote."
  : language === "ru"
  ? "Ознакомьтесь с нашими актуальными объявлениями о недвижимости."
  : language === "ar"
  ? "اكتشف عروضنا العقارية الحالية."
  : "Explore our current property listings."}

</p></div><span className="count">
  {filtered.length}{" "}
  
{language === "tr" ? "gayrimenkul" :
 language === "de" ? "Immobilien" :
 language === "ru" ? "объектов недвижимости" :
 language === "ar" ? "عقار" :
 "properties"}

</span></div>
<div className="property-grid">{filtered.map(p=><article
  className="property"
  key={`${p.isLive ? "live" : "preview"}-${p.id}`}
  style={{ cursor: "default" }}
>

{(() => {
  const photos = getPropertyPhotos(p.id, p.image);
  const total = photos.length;

  const currentIndex = total > 0
    ? (activePhotoIndexes[p.id] ?? 0) % total
    : 0;

  const currentPhoto = photos[currentIndex];

  const arrowStyle = {
    position: "absolute" as const,
    top: "50%",
    transform: "translateY(-50%)",
    width: 36,
    height: 36,
    borderRadius: "50%",
    border: "1px solid rgba(255,255,255,0.5)",
    background: "rgba(0,0,0,0.55)",
    color: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 25,
    cursor: "pointer",
    zIndex: 5,
    padding: 0,
  };

  return (
    <div
      className="property-photo"
      style={{
        position: "relative",
        overflow: "hidden",
        touchAction: "pan-y",
        background: "#e8e5df",
      }}
      onTouchStart={(e) => {
        e.currentTarget.dataset.touchX =
          String(e.touches[0].clientX);

        e.currentTarget.dataset.touchY =
          String(e.touches[0].clientY);
      }}
      onTouchEnd={(e) => {
        const startX = Number(
          e.currentTarget.dataset.touchX
        );

        const startY = Number(
          e.currentTarget.dataset.touchY
        );

        const endX = e.changedTouches[0].clientX;
        const endY = e.changedTouches[0].clientY;

        const difference = startX - endX;
        const verticalDifference = startY - endY;

        if (
          Math.abs(difference) > 45 &&
          Math.abs(difference) >
            Math.abs(verticalDifference)
        ) {
          changePropertyPhoto(
            p.id,
            difference > 0 ? 1 : -1,
            total
          );
        }
      }}
    >
      {currentPhoto && (
        <img
          src={currentPhoto}
          alt={`${p.title} - ${currentIndex + 1}`}
          loading="lazy"
          decoding="async"
          draggable={false}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            userSelect: "none",
          }}
        />
      )}

      <span
        className="pill"
        style={{ zIndex: 6 }}
      >
        {p.type === "Villa"
  ? ({
      tr: "Villa",
      en: "Villa",
      de: "Villa",
      ru: "Вилла",
      ar: "فيلا"
    } as Record<string, string>)[language]
  : p.type === "Apartment"
  ? ({
      tr: "Daire",
      en: "Apartment",
      de: "Wohnung",
      ru: "Квартира",
      ar: "شقة"
    } as Record<string, string>)[language]
  : p.type}
      </span>

      {total > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();

              changePropertyPhoto(
                p.id,
                -1,
                total
              );
            }}
            style={{
              ...arrowStyle,
              left: 10,
            }}
          >
            ‹
          </button>

          <button
            type="button"
            aria-label="Next photo"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();

              changePropertyPhoto(
                p.id,
                1,
                total
              );
            }}
            style={{
              ...arrowStyle,
              right: 10,
            }}
          >
            ›
          </button>

          <div
            style={{
              position: "absolute",
              top: 12,
              right: 12,
              background: "rgba(0,0,0,0.65)",
              color: "#ffffff",
              padding: "6px 10px",
              borderRadius: 20,
              fontSize: 12,
              fontWeight: 600,
              zIndex: 5,
            }}
          >
            {currentIndex + 1}/{total}
          </div>

          
        </>
      )}
    </div>
  );
})()}
<div className="property-details">
  <div className="location">
    <MapPin size={13}/>{p.city}, {["turkey", "türkiye", "turkiye"].includes(
  String(p.country || "").trim().toLowerCase()
)
  ? ({
      tr: "Türkiye",
      en: "Türkiye",
      de: "Türkei",
      ru: "Турция",
      ar: "تركيا"
    } as Record<string, string>)[language]
  : p.country}
  </div>
<h3>
  {p.isLive ? (
    <a
      href={`/ilan/${p.id}`}
      style={{ color: "inherit", textDecoration: "none" }}
    >
      {p.title}
    </a>
  ) : (
    p.title
  )}
</h3>
<div className="property-meta"><span><BedDouble size={16}/>{p.beds} {({
  tr: "yatak odası",
  en: p.beds === 1 ? "bed" : "beds",
  de: "Schlafzimmer",
  ru: "спальн.",
  ar: "غرف نوم"
} as Record<string, string>)[language]}</span><span><Ruler size={16}/>{p.area} m²</span></div><div className="property-footer"><strong>
  {formatPropertyPrice(p.price, p.currency || "TRY")}
</strong></div></div></article>)}</div>
{filtered.length === 0 && (
  <div className="empty">
    {language === "tr"
      ? "Şu anda kriterlerinize uygun gayrimenkul bulunamadı."
      : language === "de"
      ? "Derzeit wurden keine passenden Immobilien gefunden."
      : language === "ru"
      ? "В настоящее время подходящие объекты не найдены."
      : language === "ar"
      ? "لا توجد عقارات مطابقة لمعايير البحث حالياً."
      : "No properties match your search criteria at the moment."}
  </div>
)}
  
<div style={{
  textAlign: "center",
  margin: "40px auto 10px",
  padding: "30px 15px",
  borderTop: "1px solid #d6bd88"
}}>
  <h3 style={{
    color: "#18382c",
    fontSize: "clamp(23px, 4vw, 34px)",
    marginBottom: 12
  }}>
    {({
      tr: "Bir sonraki adresinizi keşfedin.",
      en: "Discover your next address.",
      de: "Entdecken Sie Ihre nächste Adresse.",
      ru: "Откройте свой новый адрес.",
      ar: "اكتشف عنوانك القادم."
    } as Record<string, string>)[language]}
  </h3>

  <p style={{
    color: "#65766c",
    fontSize: 15,
    lineHeight: 1.7,
    maxWidth: 600,
    margin: "0 auto 24px"
  }}>
    {({
      tr: "Tüm gayrimenkul portföyümüzü keşfedin ve hayalinizdeki mülkü bulun.",
      en: "Explore our entire property portfolio and find your dream home.",
      de: "Entdecken Sie unser gesamtes Immobilienportfolio und finden Sie Ihre Traumimmobilie.",
      ru: "Изучите весь наш каталог и найдите недвижимость своей мечты.",
      ar: "استكشف جميع عقاراتنا واعثر على عقار أحلامك."
    } as Record<string, string>)[language]}
  </p>

  <a
    href={`/properties?lang=${encodeURIComponent(language)}&currency=${encodeURIComponent(selectedCurrency)}`}
    style={{
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      flexWrap: "wrap",
      gap: 12,
      padding: "17px 28px",
      background: "#18382c",
      color: "#d6bd88",
      border: "1px solid #b99a60",
      borderRadius: 12,
      fontSize: 16,
      fontWeight: 700,
      textDecoration: "none",
      boxShadow: "0 8px 24px rgba(24,56,44,0.15)"
    }}
  >
    <Search size={19}/>
    {({
      tr: "Tüm İlanları Keşfet",
      en: "Explore All Properties",
      de: "Alle Immobilien entdecken",
      ru: "Все объекты недвижимости",
      ar: "استكشف جميع العقارات"
    } as Record<string, string>)[language]}
    <ArrowUpRight size={19}/>
  </a>
</div>

</section>
<section className="partner" id="how"><div><div className="kicker light">
  {language === "tr" ? "BİZİMLE BÜYÜYÜN" :
   language === "de" ? "WACHSEN SIE MIT UNS" :
   language === "ru" ? "РАСТИТЕ ВМЕСТЕ С НАМИ" :
   language === "ar" ? "انمُ معنا" :
   "GROW WITH US"}
</div><h2>
  {language === "tr" ? <>Portföyünüz.<br/><em>Küresel bir müşteri kitlesi.</em></> :
   language === "de" ? <>Ihr Portfolio.<br/><em>Ein globales Publikum.</em></> :
   language === "ru" ? <>Ваше портфолио.<br/><em>Клиенты со всего мира.</em></> :
   language === "ar" ? <>محفظتك العقارية.<br/><em>عملاء من جميع أنحاء العالم.</em></> :
   <>Your portfolio.<br/><em>A global audience.</em></>}
</h2><p>
  {language === "tr"
    ? "Emlak danışmanları, inşaat firmaları ve gayrimenkul ofisleri için: Profesyonel profilinizi oluşturun, ilan paketinizi seçin ve uluslararası alıcılara ulaşın."
    : language === "de"
    ? "Für Immobilienmakler, Bauträger und Agenturen: Erstellen Sie Ihr professionelles Profil, wählen Sie ein Anzeigenpaket und erreichen Sie internationale Käufer."
    : language === "ru"
    ? "Для риелторов, застройщиков и агентств: создайте профессиональный профиль, выберите пакет объявлений и привлекайте международных покупателей."
    : language === "ar"
    ? "للوكلاء العقاريين والمطورين والشركات: أنشئ ملفك المهني، واختر باقة الإعلانات المناسبة، وتواصل مع المشترين الدوليين."
    : "For real estate agents, developers and agencies: create your professional profile, choose a listing plan, and reach international buyers."}
</p><a className="gold-btn" href="#packages">{language === "tr" ? "İş Ortaklığı Paketlerini İncele" :
 language === "de" ? "Partnerpakete entdecken" :
 language === "ru" ? "Посмотреть партнёрские пакеты" :
 language === "ar" ? "استكشف باقات الشراكة" :
 "Explore partner plans"}
<ArrowUpRight size={17}/></a></div><div className="partner-steps">{[
  ['01', language === 'tr' ? 'Hesabınızı oluşturun' : language === 'de' ? 'Erstellen Sie Ihr Konto' : language === 'ru' ? 'Создайте аккаунт' : language === 'ar' ? 'أنشئ حسابك' : 'Create your account'],
  ['02', language === 'tr' ? 'İlan paketinizi seçin' : language === 'de' ? 'Wählen Sie ein Anzeigenpaket' : language === 'ru' ? 'Выберите пакет объявлений' : language === 'ar' ? 'اختر باقة الإعلانات' : 'Choose a listing package'],
  ['03', language === 'tr' ? 'Gayrimenkullerinizi ekleyin' : language === 'de' ? 'Fügen Sie Ihre Immobilien hinzu' : language === 'ru' ? 'Добавьте свои объекты' : language === 'ar' ? 'أضف عقاراتك' : 'Submit your properties'],
  ['04', language === 'tr' ? 'Uluslararası alıcılara ulaşın' : language === 'de' ? 'Erreichen Sie internationale Käufer' : language === 'ru' ? 'Привлекайте международных покупателей' : language === 'ar' ? 'تواصل مع المشترين الدوليين' : 'Connect with global buyers']
].map(([n,t])=><div key={n}><span>{n}</span><strong>{t}</strong><Check size={18}/></div>)}</div></section>
  <section className="section pricing" id="packages"><div className="center"><div className="kicker">
  {language === "tr" ? "GAYRİMENKUL PROFESYONELLERİ İÇİN" :
   language === "de" ? "FÜR IMMOBILIENPROFIS" :
   language === "ru" ? "ДЛЯ ПРОФЕССИОНАЛОВ НЕДВИЖИМОСТИ" :
   language === "ar" ? "لمحترفي العقارات" :
   "FOR REAL ESTATE PROFESSIONALS"}
</div><h2>
  {language === "tr" ? <>Basit paketler. <em>Küresel erişim.</em></> :
   language === "de" ? <>Einfache Pakete. <em>Globale Reichweite.</em></> :
   language === "ru" ? <>Простые тарифы. <em>Глобальный охват.</em></> :
   language === "ar" ? <>باقات بسيطة. <em>انتشار عالمي.</em></> :
   <>Simple plans. <em>Global reach.</em></>}
</h2><p>
  {language === "tr"
    ? "Gösterilen aylık fiyatlar örnek amaçlıdır. Ödeme ve abonelik sistemi henüz aktif değildir."
    : language === "de"
    ? "Die angezeigten monatlichen Preise dienen nur zur Veranschaulichung. Zahlungen und Abonnements sind noch nicht aktiv."
    : language === "ru"
    ? "Указанные ежемесячные цены приведены для примера. Оплата и подписки пока недоступны."
    : language === "ar"
    ? "الأسعار الشهرية المعروضة توضيحية فقط. نظام الدفع والاشتراكات غير مفعل حالياً."
    : "Illustrative monthly pricing. Payment and subscriptions are not yet active."}
</p></div><div className="pricing-grid">{packages.map((p,i)=><div className={'plan '+(i===1?'featured':'')} key={p.name}><div className="plan-top"><span>{p.name}</span>{i===1&&<span className="popular">
  {language === "tr" ? "POPÜLER" :
   language === "de" ? "BELIEBT" :
   language === "ru" ? "ПОПУЛЯРНЫЙ" :
   language === "ar" ? "الأكثر شعبية" :
   "POPULAR"}
</span>}</div>
<div className="price">
  {p.trialDays > 0 ? (
    <>
      <div style={{
        fontSize: 18,
        opacity: 0.55
      }}>
        €{p.price}
        <small>
          {language === "tr" ? " / ay" :
           language === "de" ? " / Monat" :
           language === "ru" ? " / месяц" :
           language === "ar" ? " / شهر" :
           " / month"}
        </small>
      </div>

      <div style={{
        color: "#b99a60",
        fontWeight: 800,
        marginTop: 8
      }}>
        {({
  tr: "İLK 30 GÜN ÜCRETSİZ",
  en: "FIRST 30 DAYS FREE",
  de: "30 TAGE KOSTENLOS",
  ru: "ПЕРВЫЕ 30 ДНЕЙ БЕСПЛАТНО",
  ar: "أول 30 يومًا مجانًا"
} as Record<string, string>)[language] ?? "FIRST 30 DAYS FREE"}
      </div>
    </>
  ) : (
    <>
      €{p.price}
      <small>
  {language === "tr" ? " / ay (deneme sonrası)" :
   language === "de" ? " / Monat (nach Testphase)" :
   language === "ru" ? " / месяц после пробного периода" :
   language === "ar" ? " / شهر بعد الفترة التجريبية" :
   " / month after trial"}
</small>
    </>
  )}
</div><p>

  {language === "tr" ? `En fazla ${p.count} aktif gayrimenkul ilanı` :
   language === "de" ? `Bis zu ${p.count} aktive Immobilienanzeigen` :
   language === "ru" ? `До ${p.count} активных объявлений о недвижимости` :
   language === "ar" ? `حتى ${p.count} إعلان عقاري نشط` :
   `Up to ${p.count} active property listings`}
</p>

{p.trialDays > 0 && (
  <p style={{
    color: "#98783d",
    fontSize: 13,
    fontWeight: 600,
    lineHeight: 1.6
  }}>
    {language === "tr"
      ? "Kredi kartı gerekmez. Tek seferlik ücretsiz deneme."
      : language === "de"
      ? "Keine Kreditkarte erforderlich. Einmalige kostenlose Testphase."
      : language === "ru"
      ? "Банковская карта не требуется. Однократный бесплатный период."
      : language === "ar"
      ? "لا حاجة إلى بطاقة ائتمان. تجربة مجانية لمرة واحدة."
      : "No credit card required. One-time free trial."}
  </p>
)}

<div className="plan-rule"/>{(language === "tr" ? [
  "Profesyonel emlak ofisi profili",
  "Gayrimenkul ilan yönetimi",
  "Uluslararası görünürlük",
  "Alıcı taleplerine erişim"
] : language === "de" ? [
  "Professionelles Maklerprofil",
  "Verwaltung von Immobilienanzeigen",
  "Internationale Sichtbarkeit",
  "Zugang zu Käuferanfragen"
] : language === "ru" ? [
  "Профессиональный профиль агентства",
  "Управление объявлениями",
  "Международная видимость",
  "Доступ к запросам покупателей"
] : language === "ar" ? [
  "ملف احترافي للوكالة العقارية",
  "إدارة الإعلانات العقارية",
  "ظهور دولي",
  "الوصول إلى استفسارات المشترين"
] : [
  "Professional agency profile",
  "Property listing management",
  "International visibility",
  "Buyer enquiry access"

]).map(x => (
  <div className="plan-benefit" key={x}>
    <Check size={16}/>
    {x}
  </div>
))}

<button onClick={() => window.location.assign(
  `/partner-apply?plan=${encodeURIComponent(p.name)}&lang=${encodeURIComponent(language)}`
)}>
{p.trialDays > 0 ? (
  language === "tr" ? "30 Gün Ücretsiz Deneyin" :
  language === "de" ? "30 Tage kostenlos testen" :
  language === "ru" ? "Попробовать бесплатно 30 дней" :
  language === "ar" ? "جرّب مجانًا لمدة 30 يومًا" :
  "Start 30-Day Free Trial"
) : (
  language === "tr" ? "Hemen Başvur" :
  language === "de" ? "Jetzt bewerben" :
  language === "ru" ? "Подать заявку" :
  language === "ar" ? "قدم طلبك الآن" :
  "Apply Now"
)}
<ArrowUpRight size={16}/></button></div>)}</div></section>
<section className="trust" id="about"><ShieldCheck size={28}/><div><h2>
  {language === "tr" ? "Güven üzerine kuruldu. Dünya için tasarlandı." :
   language === "de" ? "Auf Vertrauen aufgebaut. Für die Welt entwickelt." :
   language === "ru" ? "Основано на доверии. Создано для всего мира." :
   language === "ar" ? "مبني على الثقة. مصمم للعالم." :
   "Built on trust. Designed for the world."}
</h2><p>
  {language === "tr"
    ? "İş ortağı doğrulaması, şeffaf gayrimenkul ilanları ve akıllı gayrimenkul arama özellikleriyle çok dilli, uluslararası bir emlak platformu oluşturuyoruz."
    : language === "de"
    ? "Wir entwickeln eine mehrsprachige Immobilienplattform mit verifizierten Partnern, transparenten Angeboten und intelligenter Immobiliensuche."
    : language === "ru"
    ? "Мы создаём многоязычную платформу недвижимости с проверкой партнёров, прозрачными объявлениями и интеллектуальным поиском объектов."
    : language === "ar"
    ? "نحن نطور منصة عقارية متعددة اللغات مع التحقق من الشركاء وإعلانات شفافة وبحث ذكي عن العقارات."
    : "We are building a multilingual marketplace with partner verification, transparent listings and intelligent property discovery."}

</p></div></section>

{language === "de" && (
  <section
    aria-labelledby="german-seo-title"
    style={{
      background: "#f8f7f4",
      padding: "65px 22px",
      color: "#18382c"
    }}
  >
    <div style={{ maxWidth: 1050, margin: "0 auto" }}>
      <p style={{
        color: "#9b7942",
        fontWeight: 700,
        letterSpacing: 2
      }}>
        IMMOBILIEN IN DER TÜRKEI
      </p>

      <h2 id="german-seo-title" style={{
        fontSize: "clamp(28px, 4vw, 42px)",
        lineHeight: 1.3
      }}>
        Immobilien in der Türkei kaufen
      </h2>

      <p style={{ lineHeight: 1.9, fontSize: 17 }}>
        Ob luxuriöse Villa an der Mittelmeerküste,
        moderne Wohnung oder Immobilie als
        Kapitalanlage: Die Türkei bietet
        unterschiedliche Wohnlagen und
        Immobilienarten. Velora Prime Elite
        unterstützt die internationale
        Immobiliensuche mit einer mehrsprachigen
        Plattform.
      </p>

      <h3>Beliebte Regionen für Immobilienkäufer</h3>

      <p style={{ lineHeight: 1.9 }}>
        Antalya ist besonders für seine Küstenlage
        bekannt. Istanbul bietet das Leben in einer
        internationalen Metropole. Izmir verbindet
        städtische Infrastruktur mit der Nähe zur
        Ägäis. Welche Region passt, hängt von Ihren
        persönlichen Zielen und Ihrem Budget ab.
      </p>

      <h3>Worauf sollten Käufer achten?</h3>

      <p style={{ lineHeight: 1.9 }}>
        Vor dem Immobilienkauf sollten Eigentumsnachweise
        (Tapu), baurechtliche Unterlagen,
        mögliche Belastungen sowie Kaufnebenkosten
        sorgfältig geprüft werden. Eine unabhängige
        rechtliche Beratung ist insbesondere bei
        internationalen Immobiliengeschäften sinnvoll.
      </p>

      <a
        href="#properties"
        style={{
          display: "inline-block",
          marginTop: 20,
          padding: "15px 25px",
          background: "#18382c",
          color: "#d6bd88",
          borderRadius: 8,
          textDecoration: "none",
          fontWeight: 700
        }}
      >
        Immobilienangebote entdecken
      </a>
      
<p style={{ marginTop: 20 }}>
  <a
    href="/de/antalya"
    style={{
      color: "#18382c",
      fontWeight: 700,
      fontSize: 17,
      textDecoration: "underline"
    }}
  >
    Immobilien in Antalya kaufen →
  </a>
</p>

    </div>
  </section>
)}

</main><footer>
<div className="footer-brand">VELORA <strong>PRIME ELITE</strong><small>GLOBAL REAL ESTATE</small></div><span>
  © {new Date().getFullYear()} Velora Prime Elite.
</span><span>
  {language === "tr" ? "Küresel gayrimenkule yeni bir bakış." :
   language === "de" ? "Globale Immobilien neu gedacht." :
   language === "ru" ? "Новый взгляд на мировую недвижимость." :
   language === "ar" ? "رؤية جديدة للعقارات العالمية." :
   "Global real estate, reimagined."}
</span></footer>
<button className="chat-launch" aria-label="Open AI assistant" onClick={()=>setChat(!chat)}>{chat?<X size={24}/>:<MessageCircle size={24}/>}</button>{chat&&<div className="chat"><div className="chat-head"><div className="chat-avatar">✦</div><div><strong>Velora AI</strong>
<small>Your Global Real Estate Assistant</small>
</div><button aria-label="Close chat" onClick={()=>setChat(false)}><X size={18}/></button></div><div className="chat-messages">{messages.map((m,i)=><div className={'bubble '+m.who} key={i}>{m.text}</div>)}</div><div className="chat-form"><input aria-label="Chat message" 
placeholder={
  language === "tr" ? "Gayrimenkuller hakkında sorun..." :
  language === "de" ? "Fragen Sie nach Immobilien..." :
  language === "ru" ? "Спросите о недвижимости..." :
  language === "ar" ? "اسأل عن العقارات..." :
  "Ask about properties..."
}
 value={message} onChange={e=>setMessage(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()}/><button aria-label="Send message" onClick={send}><Send size={18}/></button></div></div>}{cookieConsent === null && (
  <div
    role="dialog"
    aria-label="Cookie preferences"
    style={{
      position: "fixed",
      bottom: 20,
      left: 20,
      right: 20,
      maxWidth: 520,
      margin: "0 auto",
      padding: 24,
      background: "#18382c",
      color: "#ffffff",
      border: "1px solid #b99a60",
      borderRadius: 16,
      boxShadow: "0 12px 40px rgba(0,0,0,0.25)",
      zIndex: 9999,
      direction: language === "ar" ? "rtl" : "ltr"
    }}
  >
    <h3 style={{ marginTop: 0, color: "#d6bd88" }}>
      {language === "tr" ? "Çerez Tercihleri" :
       language === "de" ? "Cookie-Einstellungen" :
       language === "ru" ? "Настройки файлов cookie" :
       language === "ar" ? "إعدادات ملفات تعريف الارتباط" :
       "Cookie Preferences"}
    </h3>

    <p style={{ lineHeight: 1.7, fontSize: 14 }}>
      {language === "tr"
        ? "Deneyiminizi geliştirmek ve anonim ziyaret istatistiklerini ölçmek için izninizle analiz teknolojileri kullanıyoruz."
        : language === "de"
        ? "Mit Ihrer Einwilligung verwenden wir Analysetechnologien, um unsere Website zu verbessern."
        : language === "ru"
        ? "С вашего согласия мы используем аналитику для улучшения сайта."
        : language === "ar"
        ? "نستخدم تقنيات التحليل بموافقتك لتحسين تجربة الموقع."
        : "With your consent, we use analytics technologies to improve your website experience."}
    </p>

    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
      {[
        { value: "rejected", tr: "Reddet", de: "Ablehnen", ru: "Отклонить", ar: "رفض", en: "Reject" },
        { value: "accepted", tr: "Kabul Et", de: "Akzeptieren", ru: "Принять", ar: "قبول", en: "Accept" }
      ].map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => {
            localStorage.setItem("analytics_consent", option.value);
            setCookieConsent(option.value);
          }}
          style={{
            flex: 1,
            minWidth: 120,
            padding: "12px 18px",
            borderRadius: 8,
            border: "1px solid #d6bd88",
            background: option.value === "accepted" ? "#d6bd88" : "transparent",
            color: option.value === "accepted" ? "#18382c" : "#ffffff",
            fontWeight: 600,
            cursor: "pointer"
          }}
        >
          {option[language as "tr" | "de" | "ru" | "ar" | "en"]}
        </button>
      ))}
    </div>
  </div>
)}</>}
