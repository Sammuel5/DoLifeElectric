import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions, norm } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { getUsdToPhpRate, phpToUsd } from '@/lib/currency'
import Donation from '@/models/Donation'

export const dynamic = 'force-dynamic'

function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function isoDate(value) {
  return value ? new Date(value).toISOString() : null
}

// GET /api/donations/history
// Authenticated users can see only their own gift/support records. Admins keep
// using /api/donations for the dashboard-wide view.
export async function GET(req) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    await dbConnect()
    const { searchParams } = new URL(req.url)
    const requestedPage = Number.parseInt(searchParams.get('page') || '1', 10)
    const requestedLimit = Number.parseInt(searchParams.get('limit') || '20', 10)
    const page = Number.isFinite(requestedPage) ? Math.max(1, requestedPage) : 1
    const limit = Number.isFinite(requestedLimit) ? Math.min(Math.max(1, requestedLimit), 50) : 20
    const status = (searchParams.get('status') || '').trim().toLowerCase()

    const identity = []
    if (session.user.id) identity.push({ userId: String(session.user.id) })
    const email = norm(session.user.email)
    if (email) identity.push({ userEmail: new RegExp(`^${escapeRegex(email)}$`, 'i') })
    if (identity.length === 0) {
      return NextResponse.json({ error: 'Could not identify account' }, { status: 401 })
    }

    const query = { $or: identity }
    if (status && status !== 'all') query.status = status

    const skip = (page - 1) * limit
    const [records, total, fx] = await Promise.all([
      Donation.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Donation.countDocuments(query),
      getUsdToPhpRate(),
    ])

    const donations = records.map(donation => {
      const amountPhp = Number(donation.amount || 0) / 100
      const exchangeRate = Number(donation.exchangeRate || fx.rate)
      const amountUsd = Number(donation.productPriceUsdCents || 0) > 0
        ? Number(donation.productPriceUsdCents) / 100
        : Number(donation.amountUsdCents || 0) > 0
          ? Number(donation.amountUsdCents) / 100
          : phpToUsd(amountPhp, exchangeRate)

      return {
        _id: donation._id.toString(),
        productId: donation.productId ? donation.productId.toString() : null,
        productName: donation.productName || '',
        productImageUrl: donation.productImageUrl || '',
        artistName: donation.artistName || '',
        giftType: donation.giftType || 'gift',
        status: donation.status || 'pending',
        provider: donation.provider || 'paymongo',
        paymentMethod: donation.paymentMethod || donation.provider || 'paymongo',
        amountPhp,
        amountUsd,
        productPriceUsd: donation.productPriceUsdCents ? Number(donation.productPriceUsdCents) / 100 : null,
        exchangeRate,
        quantity: donation.quantity || 1,
        shortCode: donation.shortCode || '',
        referenceNo: donation.paymongoReferenceNo || donation.paypalReferenceNo || `dle_${donation._id}`,
        cashAppReviewStatus: donation.cashAppReviewStatus || null,
        cashAppTransactionId: donation.cashAppTransactionId || '',
        cashAppPayerName: donation.cashAppPayerName || '',
        cashAppSubmittedAt: isoDate(donation.cashAppSubmittedAt),
        cashAppReviewedAt: isoDate(donation.cashAppReviewedAt),
        cashAppReviewNote: donation.cashAppReviewNote || '',
        createdAt: isoDate(donation.createdAt),
        paidAt: isoDate(donation.paidAt),
      }
    })

    const totalPages = Math.max(1, Math.ceil(total / limit))
    return NextResponse.json({
      donations,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore: page < totalPages,
      },
    }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[donations/history] error:', error)
    return NextResponse.json({ error: error.message || 'Could not load gift history' }, { status: 500 })
  }
}
