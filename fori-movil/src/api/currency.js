// ============================================================
//  Third-Party API #3: Open ExchangeRate-API (Currency)
//  - Free tier, no API key needed for base USD endpoint
//  - Used to: show flower prices in USD alongside MXN
//  - Docs: https://www.exchangerate-api.com/docs/free
// ============================================================

let cachedRate = null;
let cacheTimestamp = 0;
const CACHE_DURATION_MS = 60 * 60 * 1000; // 1 hour

/**
 * Returns the current MXN → USD exchange rate.
 * Result is cached for 1 hour to avoid unnecessary API calls.
 */
export const fetchMxnToUsdRate = async () => {
  const now = Date.now();
  if (cachedRate && now - cacheTimestamp < CACHE_DURATION_MS) {
    return cachedRate;
  }

  try {
    // Free open endpoint — no API key required
    const response = await fetch(
      'https://open.er-api.com/v6/latest/MXN',
      { signal: AbortSignal.timeout(8000) }
    );
    if (!response.ok) throw new Error(`ExchangeRate error: ${response.status}`);

    const data = await response.json();

    if (data.result !== 'success') throw new Error('ExchangeRate response not success');

    cachedRate = data.rates?.USD ?? null;
    cacheTimestamp = now;
    return cachedRate;
  } catch (error) {
    console.warn('ExchangeRate API unavailable:', error.message);
    return cachedRate ?? 0.049; // fallback: ~1 MXN = $0.049 USD
  }
};

/**
 * Converts a MXN price to USD string.
 * @param {number} priceMxn
 * @param {number|null} rate - pass the cached rate from fetchMxnToUsdRate()
 * @returns {string} e.g. "$4.90"
 */
export const mxnToUsd = (priceMxn, rate) => {
  if (!rate || !priceMxn) return null;
  const usd = priceMxn * rate;
  return `$${usd.toFixed(2)}`;
};

