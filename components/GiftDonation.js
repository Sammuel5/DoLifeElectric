'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Banknote, CalendarDays, Gift as GiftIcon, Heart, House, Lock, Shield, ShieldCheck, Wallet } from 'lucide-react'
import { GIFT_TYPES } from '@/lib/paymongo-config'
import { slugify, thankYouVideoCandidates } from '@/lib/covers'
import { useSession, signIn } from 'next-auth/react'
import toast from 'react-hot-toast'
import PayPalButton from './PayPalButton'
import CashAppPayment from './CashAppPayment'
import { isPayPalConfigured } from '@/lib/paypal-client'

/**
 * Inject a <link rel="preload"> into <head> for one asset, deduplicating by href.
 * Browsers will begin fetching the resource immediately (during the PayMongo
 * redirect) so when the user lands back on the homepage the video/image is
 * already cached and the thank-you modal appears instantly.
 */
function preloadAsset(href, { as = 'video', type } = {}) {
  if (typeof document === 'undefined') return
  // Don't duplicate if already preloaded
  if (document.querySelector(`link[rel="preload"][href="${href}"]`)) return
  const link = document.createElement('link')
  link.rel = 'preload'
  link.href = href
  link.as = as
  if (type) link.type = type
  // Low priority so it doesn't block PayMongo page itself
  link.setAttribute('importance', 'low')
  link.setAttribute('fetchpriority', 'low')
  document.head.appendChild(link)
}

// Keep Food/Clothes and the old Cash Tip type available in the backend for
// older records, but do not present them as public choices. The current artist
// support routes use USD source amounts and are converted to PHP at checkout.
const COMMISSARY = {
  id: 'commissary',
  name: GIFT_TYPES.commissary.label,
  description: GIFT_TYPES.commissary.description,
  defaultAmounts: GIFT_TYPES.commissary.presetAmounts,
  minimumUsd: GIFT_TYPES.commissary.minimumUsd,
}
const PTO_DAY = {
  id: 'pto',
  name: GIFT_TYPES.pto.label,
  description: GIFT_TYPES.pto.description,
  defaultAmounts: GIFT_TYPES.pto.presetAmounts,
  minimumUsd: GIFT_TYPES.pto.minimumUsd,
}
const HOME_3_DAYS = {
  id: 'home3',
  name: GIFT_TYPES.home3.label,
  description: GIFT_TYPES.home3.description,
  defaultAmounts: GIFT_TYPES.home3.presetAmounts,
  minimumUsd: GIFT_TYPES.home3.minimumUsd,
}
const HOME_5_DAYS = {
  id: 'home5',
  name: GIFT_TYPES.home5.label,
  description: GIFT_TYPES.home5.description,
  defaultAmounts: GIFT_TYPES.home5.presetAmounts,
  minimumUsd: GIFT_TYPES.home5.minimumUsd,
}

function GiftTypeIcon({ id, size = 24, strokeWidth = 1.8, className = '' }) {
  const Icon = id === 'commissary'
    ? Wallet
    : id === 'pto'
      ? CalendarDays
      : id === 'home3' || id === 'home5'
        ? House
        : id === 'money'
          ? Banknote
          : GiftIcon
  return <Icon size={size} strokeWidth={strokeWidth} className={className} />
}

export default function GiftDonation({ artist = null, onBack, onClose }) {
  const router = useRouter()
  const { data: session } = useSession()
  const [step, setStep] = useState('type') // type | amount | confirm | processing
  const [giftType, setGiftType] = useState(null)
  const [amount, setAmount] = useState(null)
  const [customAmount, setCustomAmount] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [provider, setProvider] = useState('paymongo') // 'paymongo' | 'paypal' | 'cashapp'
  const [payPalBusy, setPayPalBusy] = useState(false)
  const [fxRate, setFxRate] = useState(58)
  const payPalAvailable = isPayPalConfigured()

  useEffect(() => {
    let cancelled = false
    fetch('/api/currency', { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        if (!cancelled && Number.isFinite(Number(data?.rate)) && Number(data.rate) > 0) setFxRate(Number(data.rate))
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  const requireLogin = () => {
    if (!session) {
      toast.error('Please sign in with Google first to send a gift securely')
      signIn('google', { callbackUrl: window.location.href })
      return false
    }
    return true
  }

  const openSupportMarketplace = () => {
    // The Support marketplace is public to browse; authentication is still
    // required later when a user starts checkout for a product.
    onClose?.()
    router.push('/support')
  }

  const pickGift = type => {
    if (!requireLogin()) return
    setGiftType(type)
    setAmount(null)
    setCustomAmount('')
    setStep('amount')
  }

  const openHomeChoices = () => {
    if (!requireLogin()) return
    setGiftType(null)
    setAmount(null)
    setCustomAmount('')
    setStep('home')
  }

  const pickAmount = a => {
    const minimum = Number(giftType?.minimumUsd || 1)
    if (!Number.isFinite(Number(a)) || Number(a) < minimum) {
      toast.error(`The minimum for this option is ${formatUSD(minimum)}.`)
      return
    }
    setAmount(Number(a))
    setCustomAmount('')
    setStep('confirm')
  }

  const getAmountUsd = () => {
    const a = customAmount ? parseFloat(customAmount) : amount
    return Number(a) || 0
  }

  // Thank-you video tiers still use PHP thresholds, so use the current display
  // rate for the client-side preview. The payment APIs independently use their
  // own live server-side rate when creating the charge.
  const getAmountPesos = () => Math.round(getAmountUsd() * Number(fxRate || 58) * 100) / 100

  const handleCheckout = async () => {
    if (!requireLogin()) return
    setLoading(true)
    try {
      const res = await fetch('/api/donations/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          // Optional on the standalone Support page; when omitted, funds are
          // recorded as general Blacklist Studios support.
          artistId: artist?._id || null,
          giftType: giftType.id,
          // New artist-support routes use USD as the source amount. The server
          // converts it to PHP with a live FX snapshot before charging.
          amountUsd: getAmountUsd(),
          message,
        }),
      })
      const data = await res.json()
      if (data.error) { toast.error(data.error); setLoading(false); return }

      // PRELOAD thank-you assets while the user goes through PayMongo checkout
      // (by the time they land back from PayMongo, ~20–60s later, video bytes
      // are cached and the popup plays instantly).
      try { preloadThankYouAssets() } catch (_) {}

      // Redirect to PayMongo hosted checkout page
      window.location.href = data.url
    } catch (e) {
      toast.error('Payment failed: ' + e.message)
      setLoading(false)
    }
  }

  // Preload helper — preloads the right video(s) based on artist type + amount,
  // so thank-you clips play instantly after the payment redirect.
  const preloadThankYouAssets = () => {
    const artistForPreload = artist ? { name: artist.name, isGroup: !!artist.isGroup } : null
    const { candidates } = thankYouVideoCandidates(artistForPreload, getAmountPesos())
    // Preload only the FIRST candidate (most likely to play); others are lazy-loaded
    // only if the first fails (404), which shouldn't happen once videos are uploaded.
    if (candidates && candidates.length > 0) {
      preloadAsset(candidates[0], { as: 'video', type: 'video/mp4' })
    }
  }

  // PayPal flow runs inside a popup (no page navigation until success). After
  // capture we navigate the main window to the same ?gift=success URL the
  // PayMongo redirect uses, so the ThankYouModal fires identically.
  const handlePayPalStart = () => {
    if (!requireLogin()) return
    setPayPalBusy(true)
    try { preloadThankYouAssets() } catch (_) {}
  }
  const handlePayPalSuccess = ({ donationId }) => {
    const params = new URLSearchParams({
      gift: 'success',
      ref: donationId,
      artist: artist?.name || 'Blacklist Studios',
      artistId: artist?._id || '',
      giftType: giftType.id,
      amount: String(getAmountPesos()),
    })
    // Hard navigate so the success URL fires the ThankYouModal + URL cleanup
    window.location.href = `${window.location.pathname}?${params.toString()}`
  }
  const handlePayPalError = (msg) => {
    toast.error(msg || 'PayPal payment failed')
    setPayPalBusy(false)
  }
  const handlePayPalCancel = () => {
    toast('PayPal cancelled.', { icon: 'ℹ️' })
    setPayPalBusy(false)
  }

  const formattedAmount = () => formatDualAmount(getAmountUsd(), fxRate)
  const minimumUsd = Number(giftType?.minimumUsd || 1)
  const customAmountValue = Number.parseFloat(customAmount)
  const customAmountValid = Number.isFinite(customAmountValue) && customAmountValue >= minimumUsd

  const goBack = () => {
    if (step === 'confirm') return setStep('amount')
    if (step === 'amount' && (giftType?.id === 'home3' || giftType?.id === 'home5')) return setStep('home')
    setStep('type')
  }

  return (
    <div className="p-4 sm:p-5 md:p-8 bg-dark-card">
      {step !== 'type' && (
        <button onClick={goBack} className="flex items-center gap-2 text-white/60 hover:text-gold text-sm mb-4 active:scale-95">
          <ArrowLeft size={16} /> Back
        </button>
      )}

      {/* SECURITY BADGE */}
      <div className="inline-flex items-center gap-2 mb-4 px-2.5 py-1.5 border border-gold/25 bg-gold/[0.06] text-gold/85 text-[10px] sm:text-[11px] uppercase tracking-[0.14em]">
        <ShieldCheck size={14} strokeWidth={1.8} />
        <span>Secure checkout</span>
        <span className="text-white/30">•</span>
        <span className="text-white/55 tracking-[0.08em]">PayMongo · BSP licensed</span>
      </div>

      <div className="flex items-center gap-3 mb-2">
        <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-full overflow-hidden border border-gold/45 bg-gold/10 flex items-center justify-center flex-shrink-0">
          {artist?.image ? (
            <img src={artist.image} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="font-display text-lg sm:text-xl text-gold">{artist?.name?.[0] || 'B'}</span>
          )}
        </div>
        <div className="min-w-0">
          <p className="text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-white/40 mb-0.5">Supporting</p>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl text-white uppercase leading-tight truncate">
            {artist?.name || 'Blacklist Studios'}
          </h2>
        </div>
      </div>
      <p className="text-white/50 text-xs sm:text-sm mb-5 sm:mb-6 max-w-xl leading-relaxed">
        Choose how you would like to support. Your payment is handled securely and recorded to your account.
      </p>

      {!session && (
        <div className="bg-gold/[0.07] border border-gold/25 p-3.5 sm:p-4 mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Shield size={15} className="text-gold flex-shrink-0 mt-0.5" />
            <p className="text-white/65 text-xs sm:text-sm leading-relaxed">
              Sign in is required before sending artist support. You can browse Support Gifts first.
            </p>
          </div>
          <button onClick={() => signIn('google')} className="btn-gold text-[10px] sm:text-xs px-3 py-2 self-start sm:self-auto">Sign in with Google</button>
        </div>
      )}

      {/* STEP 1: Choose a support route */}
      {step === 'type' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={openSupportMarketplace}
            className="group relative overflow-hidden border border-white/12 bg-gradient-to-br from-[#211d14] via-[#171717] to-[#111111] p-4 sm:p-5 text-left transition-all duration-300 hover:border-gold/75 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(0,0,0,0.28)] active:scale-[0.99]"
          >
            <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full border border-gold/10 group-hover:border-gold/25 transition-colors" />
            <div className="relative flex items-start justify-between gap-3">
              <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-lg border border-gold/35 bg-gold/10 text-gold flex items-center justify-center group-hover:bg-gold/15 transition-colors">
                <GiftTypeIcon id="gift" size={24} />
              </div>
              <ArrowRight size={18} className="text-white/35 group-hover:text-gold group-hover:translate-x-1 transition-all mt-1" />
            </div>
            <div className="relative mt-5">
              <p className="text-[10px] uppercase tracking-[0.18em] text-gold/80 mb-1">Marketplace</p>
              <h3 className="font-display text-lg sm:text-xl uppercase tracking-wide text-white">Support Gifts</h3>
              <p className="text-xs leading-relaxed text-white/50 mt-1.5">Browse virtual gifts and choose one for your next live presentation.</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => pickGift(COMMISSARY)}
            className="group relative overflow-hidden border border-white/12 bg-gradient-to-br from-[#151d19] via-[#151717] to-[#111111] p-4 sm:p-5 text-left transition-all duration-300 hover:border-emerald-400/70 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(0,0,0,0.28)] active:scale-[0.99]"
          >
            <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full border border-emerald-400/10 group-hover:border-emerald-400/25 transition-colors" />
            <div className="relative flex items-start justify-between gap-3">
              <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-lg border border-emerald-400/35 bg-emerald-400/10 text-emerald-300 flex items-center justify-center group-hover:bg-emerald-400/15 transition-colors">
                <GiftTypeIcon id="commissary" size={24} />
              </div>
              <ArrowRight size={18} className="text-white/35 group-hover:text-emerald-300 group-hover:translate-x-1 transition-all mt-1" />
            </div>
            <div className="relative mt-5">
              <p className="text-[10px] uppercase tracking-[0.18em] text-emerald-300/80 mb-1">Artist support</p>
              <h3 className="font-display text-lg sm:text-xl uppercase tracking-wide text-white">Artist Commissary</h3>
              <p className="text-xs leading-relaxed text-white/50 mt-1.5">A spending account the artist can use directly for food, clothing, and other personal needs.</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => pickGift(PTO_DAY)}
            className="group relative overflow-hidden border border-white/12 bg-gradient-to-br from-[#181722] via-[#171717] to-[#111111] p-4 sm:p-5 text-left transition-all duration-300 hover:border-sky-300/70 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(0,0,0,0.28)] active:scale-[0.99]"
          >
            <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full border border-sky-300/10 group-hover:border-sky-300/25 transition-colors" />
            <div className="relative flex items-start justify-between gap-3">
              <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-lg border border-sky-300/35 bg-sky-300/10 text-sky-200 flex items-center justify-center group-hover:bg-sky-300/15 transition-colors">
                <GiftTypeIcon id="pto" size={24} />
              </div>
              <ArrowRight size={18} className="text-white/35 group-hover:text-sky-200 group-hover:translate-x-1 transition-all mt-1" />
            </div>
            <div className="relative mt-5">
              <p className="text-[10px] uppercase tracking-[0.18em] text-sky-200/80 mb-1">Time off</p>
              <h3 className="font-display text-lg sm:text-xl uppercase tracking-wide text-white">Purchase a PTO Day</h3>
              <p className="text-xs leading-relaxed text-white/50 mt-1.5">Give the artist one paid day off. Minimum contribution: $250.</p>
            </div>
          </button>

          <button
            type="button"
            onClick={openHomeChoices}
            className="group relative overflow-hidden border border-white/12 bg-gradient-to-br from-[#211817] via-[#171717] to-[#111111] p-4 sm:p-5 text-left transition-all duration-300 hover:border-rose-300/70 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(0,0,0,0.28)] active:scale-[0.99]"
          >
            <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full border border-rose-300/10 group-hover:border-rose-300/25 transition-colors" />
            <div className="relative flex items-start justify-between gap-3">
              <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-lg border border-rose-300/35 bg-rose-300/10 text-rose-200 flex items-center justify-center group-hover:bg-rose-300/15 transition-colors">
                <GiftTypeIcon id="home3" size={24} />
              </div>
              <ArrowRight size={18} className="text-white/35 group-hover:text-rose-200 group-hover:translate-x-1 transition-all mt-1" />
            </div>
            <div className="relative mt-5">
              <p className="text-[10px] uppercase tracking-[0.18em] text-rose-200/80 mb-1">A bigger gesture</p>
              <h3 className="font-display text-lg sm:text-xl uppercase tracking-wide text-white">Send Artist Home</h3>
              <p className="text-xs leading-relaxed text-white/50 mt-1.5">Give the artist the opportunity to go home for three or five days.</p>
            </div>
          </button>
        </div>
      )}

      {/* STEP 1B: Choose the length of a home visit */}
      {step === 'home' && (
        <div>
          <div className="flex items-start gap-3 mb-5">
            <div className="h-10 w-10 rounded-lg border border-rose-300/35 bg-rose-300/10 text-rose-200 flex items-center justify-center flex-shrink-0">
              <GiftTypeIcon id="home3" size={21} />
            </div>
            <div>
              <h3 className="font-display text-lg sm:text-xl text-white uppercase">Send Artist Home</h3>
              <p className="text-white/50 text-xs sm:text-sm mt-1 leading-relaxed">Choose how long the artist can be home. Each amount is a minimum; a larger contribution is welcome.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[HOME_3_DAYS, HOME_5_DAYS].map(option => (
              <button
                key={option.id}
                type="button"
                onClick={() => pickGift(option)}
                className="group border border-white/12 bg-white/[0.03] hover:border-rose-300/70 hover:bg-rose-300/[0.06] p-4 text-left transition-all active:scale-[0.99]"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-display text-base sm:text-lg uppercase text-white">{option.id === 'home3' ? '3 Days Home' : '5 Days Home'}</span>
                  <ArrowRight size={17} className="text-white/35 group-hover:text-rose-200 group-hover:translate-x-1 transition-all" />
                </div>
                <p className="font-display text-xl sm:text-2xl text-rose-200 mt-3">{formatUSD(option.minimumUsd)} minimum</p>
                <p className="text-white/45 text-xs mt-1">{option.description}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* STEP 2: Choose amount */}
      {step === 'amount' && giftType && (
        <div>
          <div className="flex items-center gap-3 mb-4 text-gold">
            <div className="h-10 w-10 rounded-lg border border-gold/30 bg-gold/10 flex items-center justify-center">
              <GiftTypeIcon id={giftType.id} size={21} />
            </div>
            <span className="font-display text-base sm:text-lg uppercase">{giftType.name}</span>
          </div>
          <p className="text-white/60 text-sm mb-2">Choose an amount in US dollars. You can send more than the required minimum.</p>
          <p className="text-[11px] text-gold/80 mb-4">Minimum contribution: {formatUSD(minimumUsd)}</p>
          <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-4">
            {giftType.defaultAmounts.map(a => (
              <button key={a} onClick={() => pickAmount(a)}
                className={`border-2 p-3 sm:p-4 font-display text-base sm:text-lg uppercase transition-all active:scale-95 ${amount === a ? 'border-gold bg-gold/20 text-gold' : 'border-white/10 hover:border-gold text-white'}`}>
                <span className="block">{formatUSD(a)}</span>
                <span className="block text-[10px] sm:text-xs text-white/45 normal-case tracking-normal mt-1">≈ {formatPHP(a * fxRate)}</span>
              </button>
            ))}
          </div>
          <div className="flex gap-2 items-center">
            <span className="text-white/50 text-lg">$</span>
            <input
              type="number"
              min={minimumUsd}
              step="0.01"
              inputMode="decimal"
              placeholder={`Custom amount (min ${formatUSD(minimumUsd)})`}
              value={customAmount}
              onChange={e => { setCustomAmount(e.target.value); setAmount(null) }}
              className="form-input flex-1"
            />
            <button
              onClick={() => customAmountValid && pickAmount(customAmountValue)}
              disabled={!customAmountValid}
              className="btn-gold disabled:opacity-40 px-4"
            >
              Next
            </button>
          </div>
          <p className="text-[10px] text-white/35 mt-2">Live rate: $1 ≈ ₱{fxRate.toFixed(2)} · Your payment is processed in PHP.</p>
        </div>
      )}

      {/* STEP 3: Confirm + payment methods + message + pay */}
      {step === 'confirm' && (
        <div className="space-y-4 sm:space-y-5">
          <div className="bg-dark-light p-3 sm:p-4 border border-white/5">
            <div className="flex justify-between items-center gap-3">
              <span className="flex items-center gap-2 text-white/60 text-xs sm:text-sm">
                <GiftTypeIcon id={giftType.id} size={15} /> {giftType.name}
              </span>
              <span className="font-display text-xl sm:text-2xl gold-text whitespace-nowrap">{formattedAmount()}</span>
            </div>
            {artist && <div className="text-xs text-white/40 mt-1 truncate">For: {artist.name}</div>}
          </div>

          <div>
            <label className="text-xs uppercase tracking-widest text-white/60 mb-2 block">Payment Method</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setProvider('paymongo')}
                disabled={loading || payPalBusy}
                className={`p-2.5 sm:p-3 text-center transition-all border-2 disabled:opacity-50 ${
                  provider === 'paymongo' ? 'border-gold bg-gold/10 text-gold' : 'border-white/10 hover:border-gold/50 text-white/70'
                }`}
              >
                <div className="text-lg mb-0.5">🇵🇭</div>
                <div className="text-[10px] sm:text-xs font-semibold tracking-wide">PH Wallets / Banks</div>
                <div className="text-[9px] sm:text-[10px] mt-0.5 opacity-70">GCash · Maya · QR Ph · BPI · UBP</div>
              </button>
              <button
                type="button"
                onClick={() => setProvider('paypal')}
                disabled={loading || payPalBusy || !payPalAvailable}
                className={`p-2.5 sm:p-3 text-center transition-all border-2 disabled:opacity-50 ${
                  provider === 'paypal' ? 'border-gold bg-gold/10 text-gold' : 'border-white/10 hover:border-gold/50 text-white/70'
                }`}
                title={!payPalAvailable ? 'PayPal coming soon' : ''}
              >
                <div className="text-lg mb-0.5">🌍</div>
                <div className="text-[10px] sm:text-xs font-semibold tracking-wide">PayPal / Card</div>
                <div className="text-[9px] sm:text-[10px] mt-0.5 opacity-70">
                  {payPalAvailable ? 'International · Any Card · PayPal' : 'Setup in progress'}
                </div>
              </button>
              <button
                type="button"
                onClick={() => { if (requireLogin()) setProvider('cashapp') }}
                disabled={loading || payPalBusy}
                className={`p-2.5 sm:p-3 text-center transition-all border-2 disabled:opacity-50 ${
                  provider === 'cashapp' ? 'border-[#00D64F] bg-[#00D64F]/10 text-[#00D64F]' : 'border-white/10 hover:border-[#00D64F]/60 text-white/70'
                }`}
              >
                <div className="text-lg mb-0.5">💵</div>
                <div className="text-[10px] sm:text-xs font-semibold tracking-wide">Cash App</div>
                <div className="text-[9px] sm:text-[10px] mt-0.5 opacity-70">Scan QR · Open link</div>
              </button>
            </div>
            {provider === 'paymongo' && (
              <p className="text-[11px] sm:text-xs text-white/40 mt-2 leading-relaxed">
                You'll be redirected to PayMongo's secure checkout: GCash, Maya, QR Ph, GrabPay, Cards, BPI, UnionBank, 7-Eleven.
              </p>
            )}
            {provider === 'paypal' && payPalAvailable && (
              <p className="text-[11px] sm:text-xs text-white/40 mt-2 leading-relaxed">
                International cards, PayPal wallet, and guest checkout accepted. PayPal auto-converts your currency to PHP.
              </p>
            )}
          </div>

          <div>
            <label className="text-xs uppercase tracking-widest text-white/60 mb-2 block">Message (optional)</label>
            <textarea value={message} onChange={e => setMessage(e.target.value)} maxLength={200} rows={3}
              placeholder="Add a personal message..." className="form-input resize-none" />
          </div>

          {provider === 'paymongo' ? (
            <button onClick={handleCheckout} disabled={loading || payPalBusy}
              className="btn-gold w-full flex items-center justify-center gap-2 py-3.5 sm:py-4 disabled:opacity-60 text-base sm:text-lg">
              {loading ? 'Redirecting...' : (<><Lock size={18} /> Pay {formattedAmount()} Securely</>)}
            </button>
          ) : provider === 'paypal' && payPalAvailable ? (
            <div className="w-full py-2">
              {payPalBusy && (
                <div className="text-center text-white/60 text-xs mb-2">
                  <Lock size={12} className="inline -mt-0.5 mr-1" /> Connecting to PayPal…
                </div>
              )}
              <PayPalButton
                artist={artist}
                giftType={giftType.id}
                amountUsd={getAmountUsd()}
                message={message}
                disabled={loading}
                onStart={handlePayPalStart}
                onSuccess={handlePayPalSuccess}
                onError={handlePayPalError}
                onCancel={handlePayPalCancel}
              />
            </div>
          ) : provider === 'cashapp' ? (
            <CashAppPayment
              amountUsd={getAmountUsd()}
              amountLabel={formattedAmount()}
              context="gift"
            />
          ) : (
            <div className="w-full text-center text-white/40 text-xs py-3 border border-white/10">
              PayPal will be available shortly.
            </div>
          )}

          <div className="flex items-center justify-center gap-3 sm:gap-4 text-white/30 text-[10px] sm:text-xs flex-wrap pt-1">
            <span className="flex items-center gap-1"><Lock size={11} /> 256-bit SSL</span>
            <span className="flex items-center gap-1"><Shield size={11} /> BSP Regulated</span>
            <span className="flex items-center gap-1"><Heart size={11} /> Direct to Artists</span>
          </div>
        </div>
      )}
    </div>
  )
}

function formatUSD(value) {
  return '$' + Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatPHP(value) {
  return '₱' + Number(value || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatDualAmount(usd, rate) {
  const amountUsd = Number(usd || 0)
  if (!amountUsd) return ''
  const php = amountUsd * Number(rate || 58)
  return `${formatUSD(amountUsd)} · ${formatPHP(php)}`
}
