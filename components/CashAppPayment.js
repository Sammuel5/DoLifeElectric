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
 *   2. Pay externally, then submit the Cash App transaction ID and screenshot.
 *
 * The server completes the order only after it has stored both proof fields;
 * opening Cash App or displaying the QR code never completes anything.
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
  const [transactionId, setTransactionId] = useState('')
  const [payerName, setPayerName] = useState(session?.user?.name || '')
  const [proofFile, setProofFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submittedMessage, setSubmittedMessage] = useState('')
  const [copied, setCopied] = useState(false)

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
    if (creating || order) return
    setCreating(true)
    setOrderError('')
    try {
      const payload = context === 'product'
        ? { productId, message }
        : { artistId, giftType, amountUsd: Number(amountUsd), message }
      const res = await fetch('/api/donations/cashapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data.error) throw new Error(data.error || 'Could not create Cash App order')
      setOrder(data)
      setPayerName(previous => previous || session.user.name || '')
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
    if (!transactionId.trim() || !proofFile) {
      toast.error('Enter your Cash App transaction ID and attach the screenshot.')
      return
    }

    setSubmitting(true)
    setSubmittedMessage('')
    try {
      const formData = new FormData()
      formData.append('transactionId', transactionId.trim())
      formData.append('payerName', payerName.trim())
      formData.append('proof', proofFile)
      const res = await fetch(`/api/donations/cashapp/${order.donationId}/proof`, {
        method: 'POST',
        body: formData,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data.error) throw new Error(data.error || 'Could not submit payment proof')
      setOrder(previous => ({ ...previous, status: data.status || 'approved', paymentStatus: data.paymentStatus || 'completed' }))
      setSubmittedMessage(data.message || 'Transaction ID and screenshot received. Your order is complete.')
      toast.success('Cash App order completed')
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
            Create your secure order code first. Then the QR/link panel will show the exact amount and instructions for Cash App.
          </p>
          {orderError && <p className="text-red-200 text-xs mt-3" role="alert">{orderError}</p>}
          <button type="button" onClick={createOrder} disabled={creating} className="mt-4 inline-flex items-center justify-center gap-2 min-h-11 px-5 py-3 bg-[#00D64F] text-black font-bold uppercase tracking-wider text-xs hover:bg-[#19e866] transition-colors disabled:opacity-60">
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
                <p className="text-emerald-300 text-sm font-semibold">Payment completed</p>
                <p className="text-white/55 text-xs mt-1">Your transaction ID and screenshot were received and the order was completed automatically.</p>
              </div>
            ) : (
              <form onSubmit={submitProof} className="space-y-3">
                <div>
                  <p className="text-[#00D64F] text-xs font-semibold uppercase tracking-widest">Submit payment proof</p>
                  <p className="text-white/50 text-[11px] mt-1 leading-relaxed">After paying, send both the transaction ID and a screenshot. Once the server stores both required fields, your order completes automatically.</p>
                </div>
                {isSubmitted && <p className="text-amber-200 text-xs border border-amber-400/30 bg-amber-400/10 p-2">Proof submitted — the server is finishing the order.</p>}
                {isRejected && <p className="text-red-200 text-xs border border-red-400/30 bg-red-400/10 p-2">This proof was rejected. Check the details and submit a new screenshot.</p>}
                {submittedMessage && <p className="text-emerald-200 text-xs">{submittedMessage}</p>}

                <label className="block">
                  <span className="text-[10px] uppercase tracking-widest text-white/60">Cash App display name (optional)</span>
                  <input value={payerName} onChange={e => setPayerName(e.target.value)} maxLength={120} className="form-input mt-1" placeholder="Defaults to your signed-in name" disabled={submitting} />
                </label>
                <label className="block">
                  <span className="text-[10px] uppercase tracking-widest text-white/60">Cash App transaction ID</span>
                  <input value={transactionId} onChange={e => setTransactionId(e.target.value)} maxLength={160} required className="form-input mt-1" placeholder="Enter the transaction / payment ID" disabled={submitting} />
                </label>
                <label className="block">
                  <span className="text-[10px] uppercase tracking-widest text-white/60">Payment screenshot</span>
                  <span className="mt-1 flex items-center gap-2 border border-white/15 bg-black/20 px-3 py-2.5 text-xs text-white/60 cursor-pointer hover:border-[#00D64F]/50">
                    <FileImage size={15} className="text-[#00D64F] flex-shrink-0" />
                    <span className="truncate">{proofFile?.name || 'Choose JPG, PNG, or WebP screenshot'}</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setProofFile(e.target.files?.[0] || null)} className="sr-only" disabled={submitting} required={!isSubmitted && !isRejected} />
                  </span>
                </label>
                <button type="submit" disabled={submitting} className="w-full inline-flex items-center justify-center gap-2 min-h-11 px-4 py-3 bg-white text-black font-bold uppercase tracking-wider text-xs hover:bg-white/85 transition-colors disabled:opacity-60">
                  <Upload size={15} /> {submitting ? 'Submitting proof…' : (isSubmitted || isRejected ? 'Resubmit proof' : 'Submit proof for review')}
                </button>
              </form>
            )}
          </div>

          <p className="text-white/40 text-[10px] leading-relaxed mt-4 max-w-md mx-auto">
            Cash App is an external payment option. Opening Cash App or scanning the QR code does not complete the order. The order completes only after the server successfully stores both the transaction ID and screenshot.
          </p>
        </>
      )}
    </div>
  )
}
