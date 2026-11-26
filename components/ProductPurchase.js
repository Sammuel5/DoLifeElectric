'use client'

import { useMemo, useState } from 'react'
import { ArrowLeft, Heart, Lock, Shield } from 'lucide-react'
import { useSession, signIn } from 'next-auth/react'
import toast from 'react-hot-toast'
import PayPalButton from './PayPalButton'
import CashAppPayment from './CashAppPayment'
import { isPayPalConfigured } from '@/lib/paypal-client'

export default function ProductPurchase({ product, onBack }) {
  const { data: session } = useSession()
  const [message, setMessage] = useState('')
  const [provider, setProvider] = useState('paymongo') // paymongo | paypal | cashapp
  const [loading, setLoading] = useState(false)
  const [payPalBusy, setPayPalBusy] = useState(false)
  const payPalAvailable = isPayPalConfigured()
  const amountPesos = useMemo(() => Number(product?.pricePesos || (Number(product?.priceCentavos || 0) / 100)), [product])
  const amountUsd = useMemo(() => Number(product?.priceUsd || 0), [product])
  const formattedUSD = `$${amountUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const formattedPHP = `₱${amountPesos.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const formattedAmount = `${formattedUSD} · ${formattedPHP}`

  if (!product) return null

  const requireLogin = () => {
    if (!session) {
      toast.error('Please sign in with Google first to purchase a gift securely')
      signIn('google', { callbackUrl: window.location.href })
      return false
    }
    return true
  }

  const handleCheckout = async () => {
    if (!requireLogin()) return
    setLoading(true)
    try {
      const res = await fetch('/api/donations/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product._id, message, paymentMethod: 'card' }),
      })
      const data = await res.json()
      if (!res.ok || data.error) {
        toast.error(data.error || 'Could not start checkout')
        setLoading(false)
        return
      }
      window.location.href = data.url
    } catch (e) {
      toast.error('Payment failed: ' + e.message)
      setLoading(false)
    }
  }

  const handlePayPalSuccess = ({ donationId }) => {
    const params = new URLSearchParams({
      gift: 'success',
      ref: donationId,
      artist: 'Blacklist Studios',
      giftType: 'gift',
      amount: String(amountPesos),
      productId: String(product._id),
      product: product.name,
    })
    window.location.href = `/?${params.toString()}`
  }

  return (
    <div className="bg-dark-card p-4 sm:p-6">
      {onBack && (
        <button type="button" onClick={onBack} className="flex items-center gap-2 text-white/60 hover:text-gold text-xs uppercase tracking-wider mb-5">
          <ArrowLeft size={15} /> Back to product details
        </button>
      )}

      <div className="flex items-start gap-3 mb-5">
        <div className="w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 border border-gold/30 bg-black/30 overflow-hidden">
          <img src={product.imageUrl} alt="" className="w-full h-full object-cover" />
        </div>
        <div className="min-w-0">
          <p className="text-gold text-[10px] uppercase tracking-[0.2em] font-semibold">Virtual TikTok Live Gift</p>
          <h3 className="font-display text-xl sm:text-2xl text-white uppercase leading-tight mt-1">{product.name}</h3>
          <p className="font-display text-lg gold-text mt-1">{formattedAmount}</p>
          {product.fxRate && <p className="text-white/35 text-[10px] mt-0.5">Live rate: $1 ≈ ₱{Number(product.fxRate).toFixed(2)}</p>}
        </div>
      </div>

      {!session && (
        <div className="bg-gold/10 border border-gold/30 p-4 mb-5">
          <p className="text-gold text-sm mb-3">🔒 Sign in is required so your order and live-gift receipt can be verified.</p>
          <button type="button" onClick={() => signIn('google', { callbackUrl: window.location.href })} className="btn-gold text-xs">Sign in with Google</button>
        </div>
      )}

      <div className="mb-5">
        <label className="text-xs uppercase tracking-widest text-white/60 mb-2 block">Message for the live host (optional)</label>
        <textarea
          value={message}
          onChange={e => setMessage(e.target.value)}
          maxLength={200}
          rows={3}
          placeholder="Example: Please show my gift during tonight's live."
          className="form-input resize-none"
        />
      </div>

      <div className="mb-5">
        <label className="text-xs uppercase tracking-widest text-white/60 mb-2 block">Payment Method</label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setProvider('paymongo')}
            disabled={loading || payPalBusy}
            className={`p-3 text-center transition-all border-2 disabled:opacity-50 ${provider === 'paymongo' ? 'border-gold bg-gold/10 text-gold' : 'border-white/10 hover:border-gold/50 text-white/70'}`}
          >
            <div className="text-lg mb-0.5">🇵🇭</div>
            <div className="text-[10px] sm:text-xs font-semibold tracking-wide">PH Wallets / Banks</div>
            <div className="text-[9px] mt-0.5 opacity-70">GCash · Maya · Cards</div>
          </button>
          <button
            type="button"
            onClick={() => setProvider('paypal')}
            disabled={loading || payPalBusy || !payPalAvailable}
            className={`p-3 text-center transition-all border-2 disabled:opacity-50 ${provider === 'paypal' ? 'border-gold bg-gold/10 text-gold' : 'border-white/10 hover:border-gold/50 text-white/70'}`}
            title={!payPalAvailable ? 'PayPal coming soon' : ''}
          >
            <div className="text-lg mb-0.5">🌍</div>
            <div className="text-[10px] sm:text-xs font-semibold tracking-wide">PayPal / Card</div>
            <div className="text-[9px] mt-0.5 opacity-70">{payPalAvailable ? 'International checkout' : 'Setup in progress'}</div>
          </button>
          <button
            type="button"
            onClick={() => { if (requireLogin()) setProvider('cashapp') }}
            disabled={loading || payPalBusy}
            className={`p-3 text-center transition-all border-2 disabled:opacity-50 ${provider === 'cashapp' ? 'border-[#00D64F] bg-[#00D64F]/10 text-[#00D64F]' : 'border-white/10 hover:border-[#00D64F]/60 text-white/70'}`}
          >
            <div className="text-lg mb-0.5">💵</div>
            <div className="text-[10px] sm:text-xs font-semibold tracking-wide">Cash App</div>
            <div className="text-[9px] mt-0.5 opacity-70">Scan QR · Open link</div>
          </button>
        </div>
      </div>

      {provider === 'paymongo' ? (
        <button type="button" onClick={handleCheckout} disabled={loading || !session} className="btn-gold w-full flex items-center justify-center gap-2 py-3.5 disabled:opacity-60 text-base">
          {loading ? 'Redirecting…' : <><Lock size={17} /> Buy {formattedAmount} Securely</>}
        </button>
      ) : provider === 'paypal' && payPalAvailable ? (
        <div className="w-full py-1">
          {payPalBusy && <div className="text-center text-white/60 text-xs mb-2"><Lock size={12} className="inline -mt-0.5 mr-1" /> Connecting to PayPal…</div>}
          <PayPalButton
            artist={null}
            productId={product._id}
            productName={product.name}
            giftType="gift"
            amountPesos={amountPesos}
            message={message}
            disabled={loading || !session}
            onStart={() => { if (requireLogin()) setPayPalBusy(true) }}
            onSuccess={handlePayPalSuccess}
            onError={msg => { toast.error(msg || 'PayPal payment failed'); setPayPalBusy(false) }}
            onCancel={() => { toast('PayPal cancelled.', { icon: 'ℹ️' }); setPayPalBusy(false) }}
          />
        </div>
      ) : provider === 'cashapp' ? (
        <CashAppPayment amountUsd={amountUsd} amountLabel={formattedAmount} context="product" />
      ) : (
        <div className="w-full text-center text-white/40 text-xs py-3 border border-white/10">PayPal will be available shortly.</div>
      )}

      <div className="flex items-center justify-center gap-3 text-white/30 text-[10px] sm:text-xs flex-wrap pt-4">
        <span className="flex items-center gap-1"><Lock size={11} /> 256-bit SSL</span>
        <span className="flex items-center gap-1"><Shield size={11} /> Secure checkout</span>
        <span className="flex items-center gap-1"><Heart size={11} /> Receipt included</span>
      </div>
    </div>
  )
}
