import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions, norm } from '@/lib/auth'
import mongoose from 'mongoose'
import dbConnect from '@/lib/dbConnect'
import { getUsdToPhpRate, phpToUsd } from '@/lib/currency'
import Donation from '@/models/Donation'

export const dynamic = 'force-dynamic'

// GET /api/donations/receipt/[id]
// Returns donation receipt data for the Thank-You / Receipt screen.
// Authorized if: (a) logged-in user owns the donation, OR (b) user is super-admin.
// We intentionally do NOT expose userId/raw metadata to the client; just the
// fields needed to render a printable official receipt.
export async function GET(req, { params }) {
  try {
    await dbConnect()
    const session = await getServerSession(authOptions)
    const { id } = params || {}

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid donation id' }, { status: 400 })
    }

    const donation = await Donation.findById(id).lean()
    if (!donation) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const isOwnerById = session?.user?.id && String(donation.userId) === String(session.user.id)
    // Email fallback supports older records or sessions whose provider subject
    // changed while still keeping the receipt scoped to the signed-in buyer.
    const isOwnerByEmail = session?.user?.email
      && norm(donation.userEmail) === norm(session.user.email)
    const isAdmin = !!session?.user?.isAdmin
    if (!isOwnerById && !isOwnerByEmail && !isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    const pesoAmt = (donation.amount || 0) / 100
    const receiptFx = donation.exchangeRate || (await getUsdToPhpRate()).rate
    const amountUsd = donation.productPriceUsdCents
      ? donation.productPriceUsdCents / 100
      : donation.amountUsdCents
        ? donation.amountUsdCents / 100
        : phpToUsd(pesoAmt, receiptFx)
    const paidAt = donation.paidAt || donation.updatedAt || donation.createdAt

    return NextResponse.json({
      id: donation._id.toString(),
      shortCode: donation.shortCode || '',
      referenceNo: donation.paymongoReferenceNo || donation.paypalReferenceNo || `dle_${donation._id}`,
      artistName: donation.artistName || 'Blacklist Studios',
      productId: donation.productId ? donation.productId.toString() : null,
      productName: donation.productName || '',
      productImageUrl: donation.productImageUrl || '',
      productVideoUrl: donation.productVideoUrl || '',
      productPriceUsd: donation.productPriceUsdCents ? donation.productPriceUsdCents / 100 : null,
      exchangeRate: receiptFx,
      quantity: donation.quantity || 1,
      giftType: donation.giftType || 'gift',
      amount: pesoAmt,
      amountPhp: pesoAmt,
      amountUsd,
      currency: (donation.currency || 'php').toUpperCase(),
      paymentMethod: donation.paymentMethod || donation.provider || 'paymongo',
      provider: donation.provider || 'paymongo',
      cashAppReviewStatus: donation.cashAppReviewStatus || null,
      cashAppTransactionId: donation.cashAppTransactionId || '',
      cashAppPayerName: donation.cashAppPayerName || '',
      cashAppSubmittedAt: donation.cashAppSubmittedAt ? new Date(donation.cashAppSubmittedAt).toISOString() : null,
      cashAppReviewedAt: donation.cashAppReviewedAt ? new Date(donation.cashAppReviewedAt).toISOString() : null,
      cashAppReviewNote: donation.cashAppReviewNote || '',
      message: donation.message || '',
      buyerName: donation.userName || '',
      buyerEmail: donation.userEmail || '',
      status: donation.status,
      paidAt: paidAt ? new Date(paidAt).toISOString() : null,
      createdAt: donation.createdAt ? new Date(donation.createdAt).toISOString() : null,
    })
  } catch (e) {
    console.error('[donations/receipt/:id] error:', e)
    return NextResponse.json({ error: e.message || 'Server error' }, { status: 500 })
  }
}
