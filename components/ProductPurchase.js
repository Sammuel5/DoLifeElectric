'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Heart, Lock, Shield } from 'lucide-react'
import { useSession, signIn } from 'next-auth/react'
import toast from 'react-hot-toast'
import CashAppPayment from './CashAppPayment'

export default function ProductPurchase({ product, onBack, initialArtistId = '' }) {
  const { data: session } = useSession()
  const [message, setMessage] = useState('')
  const [provider, setProvider] = useState('paymongo') // paymongo | cashapp
  const [loading, setLoading] = useState(false)
  const [artists, setArtists] = useState([])
  const [artistsLoading, setArtistsLoading] = useState(true)
  const [artistId, setArtistId] = useState(initialArtistId || '')
  const [recipientChangeEnabled, setRecipientChangeEnabled] = useState(false)
  const amountPesos = useMemo(() => Number(product?.pricePesos || (Number(product?.priceCentavos || 0) / 100)), [product])
  const amountUsd = useMemo(() => Number(product?.priceUsd || 0), [product])
  const formattedUSD = `$${amountUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const formattedPHP = `₱${amountPesos.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const formattedAmount = `${formattedUSD} · ${formattedPHP}`

  useEffect(() => {
    let cancelled = false
    fetch('/api/artists', { cache: 'force-cache' })
      .then(res => res.json())
      .then(data => {
        if (!cancelled) setArtists(Array.isArray(data) ? data : [])
      })
      .catch(() => {
        if (!cancelled) setArtists([])
      })
      .finally(() => {
        if (!cancelled) setArtistsLoading(false)
      })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    // The artist page supplies this id when it opens Support Gifts. Use that
    // recipient by default, but let the supporter change it for another gift.
    setArtistId(initialArtistId || '')
    setRecipientChangeEnabled(false)
  }, [initialArtistId])

  if (!product) return null

  const contextArtist = initialArtistId
    ? artists.find(artist => String(artist._id) === String(initialArtistId))
    : null
  const hasLockedArtist = !!(initialArtistId && contextArtist)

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
    if (!artistId) {
      toast.error('Choose the artist or group this gift is for first.')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/donations/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product._id, artistId, message, paymentMethod: 'card' }),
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

      <div className="mb-5">
        {hasLockedArtist && !recipientChangeEnabled ? (
          <div className="border border-gold/45 bg-gold/[0.08] p-3.5 sm:p-4">
            <p className="text-gold text-[10px] uppercase tracking-[0.2em] font-semibold">Recipient selected from artist page</p>
            <div className="mt-1 flex items-center gap-2 text-white">
              <span className="font-display text-lg sm:text-xl uppercase leading-tight">{contextArtist.name}</span>
              {contextArtist.isGroup && <span className="text-[10px] uppercase tracking-widest text-gold/80">Group</span>}
            </div>
            <p className="text-white/45 text-[11px] leading-relaxed mt-1.5">This gift will be recorded for {contextArtist.name}.</p>
            <button
              type="button"
              onClick={() => setRecipientChangeEnabled(true)}
              disabled={loading}
              className="mt-3 inline-flex items-center justify-center border border-gold/50 px-3 py-2 text-[10px] uppercase tracking-widest font-semibold text-gold hover:bg-gold hover:text-dark disabled:opacity-50"
            >
              Change artist or group
            </button>
          </div>
        ) : (
          <>
            <label
              htmlFor="support-recipient"
              className="mb-2 block text-xs font-extrabold uppercase tracking-widest"
              style={{ color: '#FFFF00', textShadow: '0 0 10px rgba(255,255,0,0.28)' }}
            >
              Who is this gift for? <span style={{ color: '#FFD700' }}>*</span>
            </label>
            <p className="text-white/45 text-[11px] leading-relaxed mb-2">Choose the artist or group who will receive this support. This name will be recorded in Admin → Gifts.</p>
            {initialArtistId && !artistsLoading && (
              <p className="text-amber-200 text-[11px] leading-relaxed mb-2">That artist or group is no longer available. Please choose another recipient.</p>
            )}
            <select
              id="support-recipient"
              value={artistId}
              onChange={event => setArtistId(event.target.value)}
              disabled={artistsLoading || loading}
              required
              className="form-input w-full uppercase tracking-wider text-xs transition-shadow focus:shadow-[0_0_0_3px_rgba(255,215,0,0.22),0_0_20px_rgba(255,255,0,0.18)]"
              style={{
                backgroundColor: '#FFFF00',
                color: '#000000',
                border: '2px solid #FFD700',
                fontWeight: 'bold',
                boxShadow: '0 0 0 3px rgba(255,215,0,0.18), 0 0 20px rgba(255,255,0,0.16)',
              }}
            >
              <option value="" style={{ backgroundColor: '#161616', color: '#FFFFFF', fontWeight: '600' }}>
                {artistsLoading ? 'Loading artists…' : 'Select an artist or group'}
              </option>
              {artists.map(artist => (
                <option
                  key={artist._id}
                  value={artist._id}
                  style={{ backgroundColor: '#161616', color: '#FFFFFF', fontWeight: '600' }}
                >
                  {artist.name}{artist.isGroup ? ' · Group' : ''}
                </option>
              ))}
            </select>
            {!artistsLoading && artists.length === 0 && (
              <p className="text-red-200 text-[11px] mt-2">No active artists are available right now. Please try again later.</p>
            )}
          </>
        )}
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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setProvider('paymongo')}
            disabled={loading}
            className={`p-3 text-center transition-all border-2 disabled:opacity-50 ${provider === 'paymongo' ? 'border-gold bg-gold/10 text-gold' : 'border-white/10 hover:border-gold/50 text-white/70'}`}
          >
            <div className="text-lg mb-0.5">🇵🇭</div>
            <div className="text-[10px] sm:text-xs font-semibold tracking-wide">PH Wallets / Banks</div>
            <div className="text-[9px] mt-0.5 opacity-70">GCash · Maya · Cards</div>
          </button>
          <button
            type="button"
            onClick={() => { if (requireLogin()) setProvider('cashapp') }}
            disabled={loading}
            className={`p-3 text-center transition-all border-2 disabled:opacity-50 ${provider === 'cashapp' ? 'border-[#00D64F] bg-[#00D64F]/10 text-[#00D64F]' : 'border-white/10 hover:border-[#00D64F]/60 text-white/70'}`}
          >
            <div className="text-lg mb-0.5">💵</div>
            <div className="text-[10px] sm:text-xs font-semibold tracking-wide">Cash App</div>
            <div className="text-[9px] mt-0.5 opacity-70">Scan QR · Open link</div>
          </button>
        </div>
      </div>

      {provider === 'paymongo' ? (
        <button type="button" onClick={handleCheckout} disabled={loading || !session || !artistId || artistsLoading} className="btn-gold w-full flex items-center justify-center gap-2 py-3.5 disabled:opacity-60 text-base">
          {loading ? 'Redirecting…' : <><Lock size={17} /> Buy {formattedAmount} Securely</>}
        </button>
      ) : (
        <CashAppPayment
          amountUsd={amountUsd}
          amountLabel={formattedAmount}
          context="product"
          productId={product._id}
          artistId={artistId || null}
          message={message}
        />
      )}

      <div className="flex items-center justify-center gap-3 text-white/30 text-[10px] sm:text-xs flex-wrap pt-4">
        <span className="flex items-center gap-1"><Lock size={11} /> 256-bit SSL</span>
        <span className="flex items-center gap-1"><Shield size={11} /> Secure checkout</span>
        <span className="flex items-center gap-1"><Heart size={11} /> Receipt included</span>
      </div>
    </div>
  )
}
