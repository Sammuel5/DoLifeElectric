'use client'
import { useEffect, useState } from 'react'
import { ArrowLeft, Lock, Shield, Heart } from 'lucide-react'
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

// Convert GIFT_TYPES object to array for mapping
const GIFT_TYPES_LIST = Object.entries(GIFT_TYPES).map(([id, g]) => ({
  id,
  emoji: g.emoji,
  name: g.label,
  defaultAmounts: g.presetAmounts,
}))

export default function GiftDonation({ artist = null, onBack, onClose }) {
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

  const pickGift = type => { if (!requireLogin()) return; setGiftType(type); setStep('amount') }
  const pickAmount = a => { setAmount(a); setStep('confirm') }

  const getAmountPesos = () => {
    const a = customAmount ? parseFloat(customAmount) : amount
    return Number(a) // in PHP pesos
  }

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
          amountPesos: getAmountPesos(),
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

  const formattedAmount = () => {
    const a = customAmount ? parseFloat(customAmount) : amount
    return formatDualAmount(a, fxRate)
  }

  return (
    <div className="p-4 sm:p-5 md:p-8 bg-dark-card">
      {step !== 'type' && (
        <button onClick={() => setStep(step === 'confirm' ? 'amount' : 'type')} className="flex items-center gap-2 text-white/60 hover:text-gold text-sm mb-4 active:scale-95">
          <ArrowLeft size={16} /> Back
        </button>
      )}

      {/* SECURITY BADGE */}
      <div className="flex items-start sm:items-center gap-2 mb-4 text-gold/80 text-[11px] sm:text-xs">
        <Shield size={14} className="flex-shrink-0 mt-0.5 sm:mt-0" />
        <span>Secured by PayMongo • BSP Licensed</span>
      </div>

      <h2 className="font-display text-xl sm:text-2xl md:text-3xl text-white uppercase mb-1 leading-tight">
        Send a Gift {artist && <span className="gold-text">to {artist.name}</span>}
      </h2>
      <p className="text-white/50 text-xs sm:text-sm mb-5 sm:mb-6">All gifts go to Blacklist Studios' secure PayMongo account and are distributed to artists.</p>

      {!session && (
        <div className="bg-gold/10 border border-gold/30 p-4 mb-5">
          <p className="text-gold text-sm mb-3">🔒 You need to sign in to send a gift. This prevents fraud.</p>
          <button onClick={() => signIn('google')} className="btn-gold text-xs">Sign in with Google</button>
        </div>
      )}

      {/* STEP 1: Choose gift type */}
      {step === 'type' && (
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          {GIFT_TYPES_LIST.map(g => (
            <button key={g.id} onClick={() => pickGift(g)} disabled={!session}
              className="border border-white/10 hover:border-gold bg-dark-light p-4 sm:p-5 text-center transition-all hover:bg-gold/10 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95">
              <div className="text-3xl sm:text-4xl mb-1.5 sm:mb-2">{g.emoji}</div>
              <div className="font-display text-xs sm:text-sm uppercase tracking-wider text-white">{g.name}</div>
            </button>
          ))}
        </div>
      )}

      {/* STEP 2: Choose amount */}
      {step === 'amount' && giftType && (
        <div>
          <div className="flex items-center gap-3 mb-4 text-gold">
            <span className="text-2xl sm:text-3xl">{giftType.emoji}</span>
            <span className="font-display text-base sm:text-lg uppercase">{giftType.name}</span>
          </div>
          <p className="text-white/60 text-sm mb-4">Choose an amount — shown in Philippine pesos and US dollars:</p>
          <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-4">
            {giftType.defaultAmounts.map(a => (
              <button key={a} onClick={() => pickAmount(a)}
                className={`border-2 p-3 sm:p-4 font-display text-base sm:text-lg uppercase transition-all active:scale-95 ${amount === a ? 'border-gold bg-gold/20 text-gold' : 'border-white/10 hover:border-gold text-white'}`}>
                <span className="block">₱{a.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                <span className="block text-[10px] sm:text-xs text-white/45 normal-case tracking-normal mt-1">≈ ${(a / fxRate).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </button>
            ))}
          </div>
          <div className="flex gap-2 items-center">
            <span className="text-white/50 text-lg">₱</span>
            <input
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              placeholder="Custom amount"
              value={customAmount}
              onChange={e => { setCustomAmount(e.target.value); setAmount(null) }}
              className="form-input flex-1"
            />
            <button
              onClick={() => customAmount && parseFloat(customAmount) >= 1 && pickAmount(null)}
              disabled={!customAmount || parseFloat(customAmount) < 1}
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
              <span className="text-white/60 text-xs sm:text-sm">{giftType.emoji} {giftType.name}</span>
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
                amountPesos={getAmountPesos()}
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
              amountUsd={getAmountPesos() / fxRate}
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

function formatDualAmount(pesos, rate) {
  const php = Number(pesos || 0)
  if (!php) return ''
  const usd = php / Number(rate || 58)
  return `₱${php.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} · $${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
