import { NextResponse } from 'next/server'
import { requirePermission } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import Donation from '@/models/Donation'
import mongoose from 'mongoose'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * PATCH /api/donations/cashapp/:id/review
 * Legacy admin-only Cash App review action for older pending submissions.
 * New submissions complete automatically after both proof fields are stored.
 */
export async function PATCH(req, { params }) {
  try {
    const auth = await requirePermission('donations')
    if (!auth.allowed) return auth.error

    const id = params?.id
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid order.' }, { status: 400 })
    }
    const body = await req.json().catch(() => ({}))
    const decision = String(body.decision || '').toLowerCase()
    const note = String(body.note || '').trim().slice(0, 500)
    if (!['approved', 'rejected'].includes(decision)) {
      return NextResponse.json({ error: 'Decision must be approved or rejected.' }, { status: 400 })
    }

    await dbConnect()
    const donation = await Donation.findById(id)
    if (!donation || donation.provider !== 'cashapp') {
      return NextResponse.json({ error: 'Cash App order not found.' }, { status: 404 })
    }
    if (donation.cashAppReviewStatus === 'approved' || donation.status === 'completed') {
      return NextResponse.json({ error: 'This Cash App payment has already been approved.' }, { status: 409 })
    }
    if (!donation.cashAppTransactionId || (!donation.cashAppProofPublicId && !donation.cashAppProofUrl)) {
      return NextResponse.json({ error: 'A transaction ID and screenshot must be submitted before review.' }, { status: 400 })
    }

    const reviewer = auth.session?.user?.email || auth.session?.user?.name || auth.session?.user?.id || ''
    donation.cashAppReviewStatus = decision
    donation.cashAppReviewedAt = new Date()
    donation.cashAppReviewedBy = String(reviewer)
    donation.cashAppReviewNote = note
    // Explicit approval is the only path that completes a Cash App donation.
    donation.status = decision === 'approved' ? 'completed' : 'failed'
    donation.paidAt = decision === 'approved' ? new Date() : null
    donation.metadata = {
      ...(donation.metadata || {}),
      cash_app_review_decision: decision,
      cash_app_reviewed_at: donation.cashAppReviewedAt.toISOString(),
      cash_app_reviewed_by: String(reviewer),
      cash_app_review_note: note,
    }
    await donation.save()

    return NextResponse.json({
      ok: true,
      donationId: donation._id.toString(),
      orderCode: donation.shortCode || '',
      status: donation.cashAppReviewStatus,
      paymentStatus: donation.status,
      reviewedAt: donation.cashAppReviewedAt,
    })
  } catch (error) {
    console.error('[cashapp review] error:', error)
    return NextResponse.json({ error: error.message || 'Could not review Cash App payment' }, { status: 500 })
  }
}
