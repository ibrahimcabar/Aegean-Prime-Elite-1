
import { NextResponse } from "next/server";

export const revalidate = 60;

export async function GET() {
  try {
    const response = await fetch(
      "https://open.er-api.com/v6/latest/EUR",
      { next: { revalidate: 3600 } }
    );

    if (!response.ok) {
      throw new Error("Exchange rate service unavailable");
    }

    const data = await response.json();

    if (
      data.result !== "success" ||
      !data.rates?.EUR ||
      !data.rates?.USD ||
      !data.rates?.TRY
    ) {
      throw new Error("Invalid exchange rates");
    }

    const rates: Record<string, number> = {
      EUR: data.rates.EUR,
      USD: data.rates.USD,
      TRY: data.rates.TRY,
    };

    let cryptoUpdatedAt: string | null = null;

    try {
      const cryptoResponse = await fetch(
        "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether&vs_currencies=eur&include_last_updated_at=true",
        {
          next: { revalidate: 60 },
          signal: AbortSignal.timeout(5000),
        }
      );

      if (!cryptoResponse.ok) {
        throw new Error("Crypto service unavailable");
      }

      const crypto = await cryptoResponse.json();

      const cryptoCurrencies = {
        BTC: "bitcoin",
        ETH: "ethereum",
        USDT: "tether",
      };

      const timestamps: number[] = [];

      for (const [symbol, id] of Object.entries(cryptoCurrencies)) {
        const price = crypto[id]?.eur;

        if (
          typeof price === "number" &&
          Number.isFinite(price) &&
          price > 0
        ) {
          rates[symbol] = 1 / price;

          const timestamp = crypto[id]?.last_updated_at;

          if (
            typeof timestamp === "number" &&
            Number.isFinite(timestamp) &&
            timestamp > 0
          ) {
            timestamps.push(timestamp);
          }
        }
      }

      if (timestamps.length > 0) {
        cryptoUpdatedAt = new Date(
          Math.min(...timestamps) * 1000
        ).toISOString();
      }
    } catch (cryptoError) {
      console.error("Crypto rate error:", cryptoError);
    }

    return NextResponse.json({
      base: "EUR",
      rates,
      updatedAt: data.time_last_update_utc,
      cryptoUpdatedAt,
    });
  } catch (error) {
    console.error("Exchange rate error:", error);

    return NextResponse.json(
      { error: "Exchange rates unavailable" },
      { status: 503 }
    );
  }
}
