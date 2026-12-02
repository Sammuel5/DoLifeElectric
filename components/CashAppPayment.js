'use client'

import { useMemo, useState } from 'react'
import { Check, Copy, ExternalLink, FileImage, Smartphone, Upload } from 'lucide-react'
import { useSession, signIn } from 'next-auth/react'
import toast from 'react-hot-toast'

export const CASH_APP_URL = 'https://cash.app/$goaskalice2000?qr=1'

function formatUSD(value) {
  return '$' + Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatPHP(value) {
  return '₱' + Number(value || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

/**
 * Cash App is deliberately a two-stage manual payment flow:
 *   1. Create a pending, authenticated order and receive a unique order code.
 *   2. Pay externally, then submit a screenshot of the Cash App payment.
 *
 * Submitting the screenshot automatically completes the Cash App order and
 * triggers the official receipt email.
 */
export default function CashAppPayment({
  amountUsd = 0,
  amountLabel = '',
  context = 'gift',
  giftType = null,
  artistId = null,
  productId = null,
  message = '',
}) {
  const { data: session } = useSession()
  const [order, setOrder] = useState(null)
  const [creating, setCreating] = useState(false)
  const [orderError, setOrderError] = useState('')
  const [proofFile, setProofFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submittedMessage, setSubmittedMessage] = useState('')
  const [copied, setCopied] = useState(false)
  const [showProofNotice, setShowProofNotice] = useState(false)

  const isSubmitted = order?.status === 'submitted'
  const isApproved = order?.status === 'approved'
  const isRejected = order?.status === 'rejected'
  const serverAmountLabel = useMemo(() => {
    if (!order) return amountLabel
    return `${formatUSD(order.amountUsd)} · ${formatPHP(order.amountPhp)}`
  }, [amountLabel, order])

  const createOrder = async () => {
    if (!session?.user) {
      toast.error('Please sign in before creating a Cash App order.')
      signIn('google', { callbackUrl: window.location.href })
      return
    }
    if (context === 'product' && !artistId) {
      toast.error('Choose the artist or group this gift is for first.')
      return
    }
    if (creating || order) return
    setCreating(true)
    setOrderError('')
    try {
      const payload = context === 'product'
        ? { productId, artistId, message }
        : { artistId, giftType, amountUsd: Number(amountUsd), message }
      const res = await fetch('/api/donations/cashapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data.error) throw new Error(data.error || 'Could not create Cash App order')
      setOrder(data)
    } catch (error) {
      setOrderError(error.message || 'Could not create Cash App order')
      toast.error(error.message || 'Could not create Cash App order')
    } finally {
      setCreating(false)
    }
  }

  const copyOrderCode = async () => {
    if (!order?.orderCode) return
    try {
      await navigator.clipboard.writeText(order.orderCode)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch (_) {
      toast('Your order code is ' + order.orderCode, { icon: '📋' })
    }
  }

  const submitProof = async event => {
    event.preventDefault()
    if (!order?.donationId || submitting || isApproved) return
    if (!proofFile) {
      toast.error('Attach the Cash App payment screenshot before submitting proof.')
      return
    }

    setSubmitting(true)
    setSubmittedMessage('')
    try {
      const formData = new FormData()
      formData.append('proof', proofFile)
      const res = await fetch(`/api/donations/cashapp/${order.donationId}/proof`, {
        method: 'POST',
        body: formData,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data.error) throw new Error(data.error || 'Could not submit payment proof')
      setOrder(previous => ({ ...previous, status: data.status || 'approved', paymentStatus: data.paymentStatus || 'completed', receiptEmailSent: !!data.receiptEmailSent }))
      setSubmittedMessage(data.message || 'Payment screenshot submitted. Your order was automatically approved.')
      toast.success('Cash App payment approved')
    } catch (error) {
      toast.error(error.message || 'Could not submit payment proof')
    } finally {
      setSubmitting(false)
    }
  }

  if (!session?.user) {
    return (
      <div className="border border-[#00D64F]/30 bg-[#00D64F]/[0.05] p-4 sm:p-5 text-center">
        <div className="flex items-center justify-center gap-2 text-[#00D64F] font-semibold uppercase tracking-widest text-xs">
          <Smartphone size={15} /> Cash App payment
        </div>
        <p className="text-white/60 text-xs sm:text-sm mt-2 leading-relaxed">Sign in first so this payment can be tied to your private order and history.</p>
        <button type="button" onClick={() => signIn('google', { callbackUrl: window.location.href })} className="mt-4 btn-gold text-xs uppercase tracking-wider">
          Sign in with Google
        </button>
      </div>
    )
  }

  return (
    <div className="border border-[#00D64F]/40 bg-[#00D64F]/[0.07] p-4 sm:p-5 text-center">
      <div className="flex items-center justify-center gap-2 text-[#00D64F] font-semibold uppercase tracking-widest text-xs">
        <Smartphone size={15} /> Cash App payment
      </div>

      {!order ? (
        <>
          <p className="text-white/65 text-xs sm:text-sm mt-2 leading-relaxed max-w-md mx-auto">
            Create your secure order code first. Then the QR/link panel will show the exact amount and instructions for Cash App. After you pay, you must submit a screenshot of the completed payment to finish the order and receive your official receipt.
          </p>
          {context === 'product' && !artistId && (
            <p className="text-amber-200 text-xs mt-3 border border-amber-300/30 bg-amber-300/[0.08] p-2" role="status">
              Choose the artist or group this gift is for before creating the Cash App order.
            </p>
          )}
          {orderError && <p className="text-red-200 text-xs mt-3" role="alert">{orderError}</p>}
          <button type="button" onClick={() => setShowProofNotice(true)} disabled={creating || (context === 'product' && !artistId)} className="mt-4 inline-flex items-center justify-center gap-2 min-h-11 px-5 py-3 bg-[#00D64F] text-black font-bold uppercase tracking-wider text-xs hover:bg-[#19e866] transition-colors disabled:opacity-60">
            {creating ? 'Creating order…' : 'Create Cash App order'}
          </button>
        </>
      ) : (
        <>
          <div className="mt-4 bg-black/35 border border-[#00D64F]/45 p-3 sm:p-4">
            <p className="text-[#00D64F]/80 text-[10px] uppercase tracking-[0.2em] font-semibold">Your unique order code</p>
            <div className="flex items-center justify-center gap-2 mt-1">
              <span className="font-mono text-2xl sm:text-3xl font-bold tracking-[0.14em] text-white">{order.orderCode}</span>
              <button type="button" onClick={copyOrderCode} className="p-2 text-white/50 hover:text-[#00D64F]" title="Copy order code" aria-label="Copy order code">
                {copied ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
            <p className="text-white/50 text-[10px] mt-1 leading-relaxed">Include this code in the Cash App payment note and keep it for verification.</p>
          </div>

          <p className="text-white/80 text-sm sm:text-base font-semibold mt-4">Send {serverAmountLabel} in Cash App</p>
          <p className="text-white/50 text-[11px] mt-1">Recipient: <strong className="text-white/80">{order.recipient || '$goaskalice2000'}</strong></p>

          <p className="text-white/60 text-xs sm:text-sm mt-4 leading-relaxed">Scan the QR code with another device, or open Cash App directly below.</p>
          <a href={CASH_APP_URL} target="_blank" rel="noopener noreferrer" className="inline-block mt-3 bg-white p-2 rounded-md shadow-lg" aria-label="Open Cash App payment QR code">
            <img src="/CashApp.png" alt="Scan to pay with Cash App" className="w-52 h-auto sm:w-60 object-contain" />
          </a>
          <br />
          <a href={CASH_APP_URL} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center justify-center gap-2 min-h-11 px-5 py-3 bg-[#00D64F] text-black font-bold uppercase tracking-wider text-xs hover:bg-[#19e866] transition-colors">
            Open Cash App <ExternalLink size={15} />
          </a>

          <div className="mt-5 pt-5 border-t border-white/10 text-left">
            {isApproved ? (
              <div className="border border-emerald-400/40 bg-emerald-400/10 p-3 text-center">
                <p className="text-emerald-300 text-sm font-semibold">Payment approved automatically</p>
                <p className="text-white/55 text-xs mt-1">Your screenshot was submitted and the order is complete.</p>
                <p className="text-white/55 text-xs mt-1">{order.receiptEmailSent ? 'Your official receipt was emailed to you.' : 'Your official receipt is available in your private order history.'}</p>
              </div>
            ) : (
              <form onSubmit={submitProof} className="space-y-3">
                <div>
                  <p className="text-[#00D64F] text-xs font-semibold uppercase tracking-widest">Submit payment screenshot</p>
                  <p className="text-white/50 text-[11px] mt-1 leading-relaxed">After paying, submit a screenshot of the Cash App payment. Your order is automatically approved and the official receipt email is sent after submission.</p>
                </div>
                {isSubmitted && <p className="text-amber-200 text-xs border border-amber-400/30 bg-amber-400/10 p-2">Screenshot submitted — completing your order.</p>}
                {isRejected && <p className="text-red-200 text-xs border border-red-400/30 bg-red-400/10 p-2">This proof was rejected. Check the details and submit a new screenshot.</p>}
                {submittedMessage && <p className="text-emerald-200 text-xs">{submittedMessage}</p>}

                <label className="block">
                  <span className="text-[10px] uppercase tracking-widest text-white/60">Payment screenshot (required)</span>
                  <span className="mt-1 flex items-center gap-2 border border-white/15 bg-black/20 px-3 py-2.5 text-xs text-white/60 cursor-pointer hover:border-[#00D64F]/50">
                    <FileImage size={15} className="text-[#00D64F] flex-shrink-0" />
                    <span className="truncate">{proofFile?.name || 'Choose JPG, PNG, or WebP screenshot'}</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setProofFile(e.target.files?.[0] || null)} className="sr-only" disabled={submitting} required={!isSubmitted && !isRejected} />
                  </span>
                </label>
                <button type="submit" disabled={submitting} className="w-full inline-flex items-center justify-center gap-2 min-h-11 px-4 py-3 bg-white text-black font-bold uppercase tracking-wider text-xs hover:bg-white/85 transition-colors disabled:opacity-60">
                  <Upload size={15} /> {submitting ? 'Submitting screenshot…' : (isSubmitted || isRejected ? 'Resubmit screenshot' : 'Submit screenshot')}
                </button>
              </form>
            )}
          </div>

          <p className="text-white/40 text-[10px] leading-relaxed mt-4 max-w-md mx-auto">
            Cash App is an external payment option. Opening Cash App or creating the order does not send an email or complete the payment. Submit the screenshot when finished; that submission automatically completes the order and sends the official receipt email.
          </p>
        </>
      )}

      {showProofNotice && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto p-4" role="presentation">
          <button
            type="button"
            aria-label="Close Cash App screenshot notice"
            onClick={() => setShowProofNotice(false)}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cash-app-proof-notice-title"
            className="relative z-10 w-full max-w-md border border-[#00D64F]/50 bg-[#111] p-5 sm:p-6 text-left shadow-[0_20px_70px_rgba(0,0,0,0.7)]"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center border border-[#00D64F]/45 bg-[#00D64F]/10 text-[#00D64F]">
                <FileImage size={20} />
              </span>
              <div>
                <p className="text-[#00D64F] text-[10px] uppercase tracking-[0.22em] font-semibold">Before you continue</p>
                <h2 id="cash-app-proof-notice-title" className="mt-1 font-display text-xl sm:text-2xl uppercase leading-tight text-white">A screenshot is required</h2>
              </div>
            </div>

            <p className="mt-5 text-white/75 text-sm leading-relaxed">
              After you pay through Cash App, you must return here and upload a clear screenshot of the completed payment.
            </p>
            <div className="mt-4 border border-amber-300/30 bg-amber-300/[0.08] p-3">
              <p className="text-amber-100 text-xs leading-relaxed">
                Creating the order or opening Cash App does not complete your payment and does not send a receipt. Your order is completed and your official receipt is sent only after you submit the screenshot.
              </p>
            </div>

            <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
              <button
                type="button"
                onClick={() => setShowProofNotice(false)}
                className="inline-flex min-h-11 items-center justify-center border border-white/20 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-white/75 transition-colors hover:border-white/40 hover:text-white"
              >
                Go back
              </button>
              <button
                type="button"
                onClick={() => { setShowProofNotice(false); createOrder() }}
                disabled={creating}
                className="inline-flex min-h-11 items-center justify-center gap-2 bg-[#00D64F] px-4 py-3 text-xs font-bold uppercase tracking-wider text-black transition-colors hover:bg-[#19e866] disabled:opacity-60"
              >
                <Upload size={15} />
                {creating ? 'Creating order…' : 'I understand — continue'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
