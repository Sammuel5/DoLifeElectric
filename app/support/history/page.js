'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, FileText, History, Lock, RefreshCw } from 'lucide-react'
import { useSession, signIn } from 'next-auth/react'
import toast from 'react-hot-toast'
import { ReceiptOverlay } from '@/components/ThankYouModal'
import { GIFT_TYPES } from '@/lib/paymongo-config'

const PAGE_SIZE = 20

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

function formatDate(value) {
  if (!value) return 'Date unavailable'
  try {
    return new Date(value).toLocaleString('en-PH', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: 'numeric', minute: '2-digit',
    })
  } catch (_) {
    return 'Date unavailable'
  }
}

function statusClass(status) {
  return {
    completed: 'border-green-400/40 bg-green-400/10 text-green-300',
    pending: 'border-amber-400/40 bg-amber-400/10 text-amber-200',
    failed: 'border-red-400/40 bg-red-400/10 text-red-300',
    refunded: 'border-blue-400/40 bg-blue-400/10 text-blue-300',
  }[status] || 'border-white/20 bg-white/5 text-white/60'
}

function recordTitle(record) {
  if (record.productName) return record.productName
  if (record.artistName && !/general/i.test(record.artistName)) return `Support for ${record.artistName}`
  return 'Blacklist Studios Support Gift'
}

function paymentLabel(record) {
  if (record.provider === 'cashapp') return 'Cash App · manual verification'
  if (record.provider === 'paypal') return 'PayPal'
  return record.paymentMethod && record.paymentMethod !== 'paymongo'
    ? `PayMongo · ${record.paymentMethod}`
    : 'PayMongo'
}

function giftLabel(record) {
  return GIFT_TYPES[record.giftType]?.label || 'Support Gift'
}

export default function GiftHistoryPage() {
  const { data: session, status: sessionStatus } = useSession()
  const [records, setRecords] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1, hasMore: false })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [receipt, setReceipt] = useState(null)
  const [receiptOpen, setReceiptOpen] = useState(false)
  const [receiptLoading, setReceiptLoading] = useState(false)
  const [receiptError, setReceiptError] = useState('')

  const fetchHistory = async (requestedPage = page) => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/donations/history?page=${requestedPage}&limit=${PAGE_SIZE}`, { cache: 'no-store' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Could not load gift history')
      setRecords(Array.isArray(data.donations) ? data.donations : [])
      setPagination(data.pagination || { page: requestedPage, limit: PAGE_SIZE, total: 0, totalPages: 1, hasMore: false })
    } catch (err) {
      setError(err.message || 'Could not load gift history')
      setRecords([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (sessionStatus === 'authenticated') fetchHistory(page)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionStatus, page])

  useEffect(() => {
    if (!receiptOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previousOverflow }
  }, [receiptOpen])

  const loadReceipt = async donationId => {
    if (!donationId) return
    setReceiptLoading(true)
    setReceiptError('')
    try {
      const res = await fetch(`/api/donations/receipt/${donationId}`, { cache: 'no-store' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Could not load receipt')
      setReceipt(data)
    } catch (err) {
      setReceiptError(err.message || 'Could not load receipt')
    } finally {
      setReceiptLoading(false)
    }
  }

  const openReceipt = record => {
    setSelectedRecord(record)
    setReceipt(null)
    setReceiptError('')
    setReceiptOpen(true)
    loadReceipt(record._id)
  }

  const closeReceipt = () => {
    setReceiptOpen(false)
    setSelectedRecord(null)
    setReceipt(null)
    setReceiptError('')
  }

  const changePage = nextPage => {
    const safePage = Math.max(1, Math.min(nextPage, pagination.totalPages || 1))
    setPage(safePage)
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 0)
  }

  const renderPage = () => {
    if (sessionStatus === 'loading') {
      return <div className="text-center py-20 text-white/50 text-sm uppercase tracking-widest">Checking your account…</div>
    }

    if (!session) {
      return (
        <div className="max-w-lg mx-auto border border-gold/30 bg-black/30 p-7 sm:p-10 text-center">
          <Lock size={28} className="mx-auto text-gold mb-4" />
          <h2 className="font-display text-2xl sm:text-3xl text-white uppercase">Sign in to view history</h2>
          <p className="text-white/55 text-sm leading-relaxed mt-3 mb-6">
            Your paid gifts and official receipts are private and available only to your signed-in account.
          </p>
          <button type="button" onClick={() => signIn('google', { callbackUrl: '/support/history' })} className="btn-gold px-6 py-3 text-sm uppercase tracking-wider font-semibold">
            Sign in with Google
          </button>
        </div>
      )
    }

    if (loading && records.length === 0) {
      return <div className="text-center py-20 text-white/50 text-sm uppercase tracking-widest">Loading your gift history…</div>
    }

    if (error && records.length === 0) {
      return (
        <div className="max-w-lg mx-auto border border-red-400/30 bg-red-400/5 p-7 text-center">
          <p className="text-red-200 text-sm">{error}</p>
          <button type="button" onClick={() => fetchHistory(page)} className="mt-5 inline-flex items-center gap-2 border border-white/20 text-white/75 px-4 py-2 text-xs uppercase tracking-widest hover:border-gold hover:text-gold">
            <RefreshCw size={14} /> Try again
          </button>
        </div>
      )
    }

    if (records.length === 0) {
      return (
        <div className="max-w-lg mx-auto border border-white/10 bg-black/25 p-8 sm:p-12 text-center">
          <History size={32} className="mx-auto text-gold/70 mb-4" />
          <h2 className="font-display text-2xl text-white uppercase">No gifts yet</h2>
          <p className="text-white/50 text-sm mt-3 mb-6">Your completed and pending gifts will appear here after checkout.</p>
          <Link href="/support" className="btn-gold inline-flex items-center gap-2 px-5 py-3 text-xs uppercase tracking-wider font-semibold">Browse gifts</Link>
        </div>
      )
    }

    return (
      <>
        <div className="flex items-center justify-between gap-3 mb-4 text-white/45 text-[10px] sm:text-xs uppercase tracking-widest">
          <span>{pagination.total.toLocaleString()} record{pagination.total === 1 ? '' : 's'}</span>
          <span>Newest first</span>
        </div>
        <div className="space-y-3">
          {records.map(record => (
            <article key={record._id} className="border border-white/10 bg-black/30 p-4 sm:p-5">
              <div className="flex items-start gap-3 sm:gap-4">
                {record.productImageUrl ? (
                  <img src={record.productImageUrl} alt="" className="w-16 h-16 sm:w-20 sm:h-20 object-cover border border-gold/30 bg-black/30 flex-shrink-0" />
                ) : (
                  <div className="w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center border border-gold/30 bg-gold/5 text-2xl flex-shrink-0">🎁</div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-gold text-[10px] uppercase tracking-[0.18em]">{record.productName ? 'Virtual TikTok Live Gift' : giftLabel(record)}</p>
                      <h2 className="font-display text-lg sm:text-xl text-white uppercase leading-tight mt-1 break-words">{recordTitle(record)}</h2>
                    </div>
                    <span className={`border px-2 py-1 text-[9px] uppercase tracking-widest font-semibold ${statusClass(record.status)}`}>{record.status}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-white/45 text-[10px] sm:text-xs">
                    <span className="inline-flex items-center gap-1"><CalendarDays size={12} /> {formatDate(record.createdAt)}</span>
                    <span>{paymentLabel(record)}</span>
                    {record.shortCode && <span className="font-mono text-gold/80">{record.shortCode}</span>}
                    {record.provider === 'cashapp' && record.cashAppReviewStatus && (
                      <span className={record.cashAppReviewStatus === 'approved' ? 'text-emerald-300' : ['rejected', 'failed'].includes(record.cashAppReviewStatus) ? 'text-red-300' : 'text-amber-200'}>
                        Proof: {record.cashAppReviewStatus.replace('_', ' ')}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-end justify-between gap-3 mt-4">
                    <div>
                      <p className="font-display text-xl sm:text-2xl gold-text">{formatUSD(record.amountUsd)} · {formatPHP(record.amountPhp)}</p>
                      <p className="text-white/35 text-[10px] mt-1">FX rate: $1 ≈ ₱{Number(record.exchangeRate || 0).toFixed(4)}</p>
                    </div>
                    <button type="button" onClick={() => openReceipt(record)} className="inline-flex items-center justify-center gap-2 border border-gold/50 text-gold hover:bg-gold/10 px-3.5 py-2.5 text-[10px] uppercase tracking-widest font-semibold">
                      <FileText size={14} /> View receipt
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        {pagination.totalPages > 1 && (
          <nav aria-label="Gift history pages" className="flex items-center justify-center gap-3 mt-7">
            <button type="button" onClick={() => changePage(page - 1)} disabled={page <= 1 || loading} className="inline-flex items-center gap-1 border border-white/15 text-white/70 px-3 py-2 text-[10px] uppercase tracking-widest disabled:opacity-30">
              <ChevronLeft size={14} /> Previous
            </button>
            <span className="text-white/50 text-[10px] uppercase tracking-widest">Page {page} of {pagination.totalPages}</span>
            <button type="button" onClick={() => changePage(page + 1)} disabled={page >= pagination.totalPages || loading} className="inline-flex items-center gap-1 border border-white/15 text-white/70 px-3 py-2 text-[10px] uppercase tracking-widest disabled:opacity-30">
              Next <ChevronRight size={14} />
            </button>
          </nav>
        )}
      </>
    )
  }

  return (
    <div className="relative overflow-hidden cinematic-dark min-h-[70vh]" style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(201,168,76,0.16) 0%, rgba(0,0,0,0) 42%), #0A0806' }}>
      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-18 lg:py-24">
        <div className="flex items-center justify-between gap-4 mb-8">
          <Link href="/support" className="inline-flex items-center gap-2 text-white/60 hover:text-gold text-xs uppercase tracking-widest">
            <ArrowLeft size={15} /> Back to Support
          </Link>
          {session && <span className="text-white/40 text-[10px] uppercase tracking-widest truncate">{session.user?.email}</span>}
        </div>

        <header className="text-center mb-9 sm:mb-12">
          <div className="inline-flex items-center gap-2 border border-gold/40 bg-black/30 px-4 py-2 text-gold text-[10px] sm:text-xs uppercase tracking-[0.28em] font-semibold">
            <History size={14} /> Your account
          </div>
          <h1 className="font-display font-bold uppercase gold-text leading-[0.9] mt-6" style={{ fontSize: 'clamp(42px, 9vw, 86px)', letterSpacing: '0.03em' }}>
            Gift History
          </h1>
          <p className="text-white/65 max-w-xl mx-auto mt-5 leading-relaxed text-sm sm:text-base">
            Find your previous gift payments and reopen the official receipt anytime.
          </p>
        </header>

        {renderPage()}
      </div>

      {receiptOpen && (
        <ReceiptOverlay
          receipt={receipt}
          loading={receiptLoading}
          error={receiptError}
          fallback={{
            artistName: selectedRecord?.artistName || 'Blacklist Studios',
            giftType: selectedRecord?.giftType || 'gift',
            amountPesos: selectedRecord?.amountPhp || 0,
          }}
          onClose={closeReceipt}
          onRetry={() => selectedRecord && loadReceipt(selectedRecord._id)}
          closeLabel="Close Receipt"
        />
      )}
    </div>
  )
}
