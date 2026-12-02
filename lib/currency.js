// Shared server-side currency utilities.
// Product prices are stored in USD cents. Payments remain PHP because the
// existing PayMongo/PayPal integrations charge in PHP.

const configuredFallback = Number(process.env.USD_TO_PHP_FALLBACK)
const FALLBACK_RATE = Number.isFinite(configuredFallback) && configuredFallback > 0 ? configuredFallback : 58
const RATE_URL = 'https://api.frankfurter.dev/v2/rate/usd/php'
const CACHE_MS = 15 * 60 * 1000

let cached = {
  rate: null,
  fetchedAt: 0,
  source: 'fallback',
}

export async function getUsdToPhpRate({ force = false } = {}) {
  const now = Date.now()
  if (!force && cached.rate && now - cached.fetchedAt < CACHE_MS) {
    return { ...cached }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5000)
  try {
    const response = await fetch(RATE_URL, {
      signal: controller.signal,
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) throw new Error(`FX service returned ${response.status}`)
    const data = await response.json()
    const rate = Number(data?.rate)
    if (!Number.isFinite(rate) || rate <= 0 || rate > 1000) throw new Error('Invalid USD/PHP rate')

    cached = { rate, fetchedAt: now, source: 'frankfurter' }
    return { ...cached }
  } catch (error) {
    console.warn('[currency] live USD/PHP rate unavailable:', error.message)
    // Keep a previously successful rate longer than the normal cache window;
    // only use the configured fallback if this process has never fetched one.
    if (cached.rate) return { ...cached, source: `${cached.source}-stale` }
    cached = { rate: FALLBACK_RATE, fetchedAt: now, source: 'fallback' }
    return { ...cached }
  } finally {
    clearTimeout(timer)
  }
}

export function usdToPhp(usd, rate) {
  return Number(usd || 0) * Number(rate || FALLBACK_RATE)
}

export function phpToUsd(php, rate) {
  const r = Number(rate || FALLBACK_RATE)
  return r > 0 ? Number(php || 0) / r : 0
}

export function usdCentsToPhpCentavos(usdCents, rate) {
  return Math.round(usdToPhp(Number(usdCents || 0) / 100, rate) * 100)
}

export function formatUSD(usd) {
  return '$' + Number(usd || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function formatPHP(pesos) {
  return '₱' + Number(pesos || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

// New products use priceUsdCents. Older products created before the currency
// update only have priceCentavos; keep those products purchasable and migrate
// them naturally the next time an admin edits them.
export function getProductUsdCents(product, rate) {
  if (Number(product?.priceUsdCents) > 0) return Math.round(Number(product.priceUsdCents))
  const legacyPhp = Number(product?.priceCentavos || 0) / 100
  return Math.round(phpToUsd(legacyPhp, rate) * 100)
}

export function getProductPricePesos(product, rate) {
  if (Number(product?.priceUsdCents) > 0) {
    return usdToPhp(Number(product.priceUsdCents) / 100, rate)
  }
  return Number(product?.priceCentavos || 0) / 100
}
