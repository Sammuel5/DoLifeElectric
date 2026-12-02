export const GIFT_TYPES = {
  // Legacy values remain valid so older receipts and historical records keep
  // rendering correctly. New public artist-support routes use USD as their
  // source amount and are converted to PHP server-side at checkout.
  food:        { emoji: '🍱', label: 'Food',             presetAmounts: [100, 250, 500, 1000], currency: 'php' },
  clothes:     { emoji: '👗', label: 'Clothes / Outfit', presetAmounts: [200, 500, 1000, 2000], currency: 'php' },
  gift:        { emoji: '🎁', label: 'Support Gift',     presetAmounts: [100, 300, 700, 1500], currency: 'php' },
  money:       { emoji: '💝', label: 'Cash Tip',         presetAmounts: [50, 200, 500, 1000, 5000], currency: 'php' },

  // Current public routes. `presetAmounts` and `minimumUsd` are USD values.
  commissary:  { emoji: '💳', label: 'Artist Commissary',     description: 'A spending account for the artist to use for food, clothing, and other personal needs.', presetAmounts: [25, 50, 100, 250, 500], minimumUsd: 1, currency: 'usd' },
  pto:         { emoji: '📅', label: 'Purchase a PTO Day',     description: 'Give the artist one paid day off.', presetAmounts: [250], minimumUsd: 250, currency: 'usd' },
  home3:       { emoji: '🏠', label: 'Send Artist Home · 3 Days', description: 'Send the artist home for three days.', presetAmounts: [600], minimumUsd: 600, currency: 'usd' },
  home5:       { emoji: '🏠', label: 'Send Artist Home · 5 Days', description: 'Send the artist home for five days.', presetAmounts: [1000], minimumUsd: 1000, currency: 'usd' },
}

// PayMongo v2 Checkout Session payment_method_types. IDs must match what
// /v2/checkout_sessions accepts — sending an unknown id (e.g. the v1-era
// "maya", "bpi", "ubp", "grabpay") causes session creation to fail.
export const PAYMENT_METHODS = [
  { id: 'card',         label: 'Credit/Debit Card',      emoji: '💳' },
  { id: 'gcash',        label: 'GCash',                  emoji: '📱' },
  { id: 'paymaya',      label: 'Maya',                   emoji: '🏦' },
  { id: 'grab_pay',     label: 'GrabPay',                emoji: '💚' },
  { id: 'shopee_pay',   label: 'ShopeePay',              emoji: '🛒' },
  { id: 'qrph',         label: 'QR Ph',                  emoji: '🔳' },
  { id: 'billease',     label: 'Billease (Buy Now Pay Later)', emoji: '⏳' },
  { id: 'dob',          label: 'Online Banking (BPI / RCBC / etc.)', emoji: '🏧' },
  { id: 'dob_ubp',      label: 'UnionBank Online',       emoji: '🏧' },
  { id: 'brankas_bdo',  label: 'BDO Online',             emoji: '🏦' },
  { id: 'brankas_landbank', label: 'Landbank Online',    emoji: '🏦' },
  { id: 'brankas_metrobank', label: 'Metrobank Online',  emoji: '🏦' },
]

export function pesosToCentavos(pesos) {
  return Math.round(Number(pesos) * 100)
}

export function centavosToPesos(centavos) {
  return Number(centavos) / 100
}

export function formatPHP(centavos) {
  const pesos = centavosToPesos(centavos)
  return '₱' + pesos.toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}
