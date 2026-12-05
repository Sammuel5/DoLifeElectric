import { NextResponse } from 'next/server'
import { requireSuperAdmin } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import Donation from '@/models/Donation'
import mongoose from 'mongoose'
import { sendDonationAdminCashAppCompletionNotification, sendDonationReceiptEmail } from '@/lib/email'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * PATCH /api/donations/cashapp/:id/review
 * Super-admin-only Cash App review action. A submitted screenshot can be
 * approved or rejected; an unpaid awaiting-proof order can be marked failed
 * without a screenshot.
 */
export async function PATCH(req, { params }) {
  try {
    const auth = await requireSuperAdmin()
    if (!auth.allowed) return auth.error

    const id = params?.id
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid order.' }, { status: 400 })
    }
    const body = await req.json().catch(() => ({}))
    const decision = String(body.decision || '').toLowerCase()
    const note = String(body.note || '').trim().slice(0, 500)
    if (!['approved', 'rejected', 'failed'].includes(decision)) {
      return NextResponse.json({ error: 'Decision must be approved, rejected, or failed.' }, { status: 400 })
    }

    await dbConnect()
    const donation = await Donation.findById(id)
    if (!donation || donation.provider !== 'cashapp') {
      return NextResponse.json({ error: 'Cash App order not found.' }, { status: 404 })
    }

    const reviewStatus = donation.cashAppReviewStatus || 'awaiting_proof'
    const hasProof = !!(donation.cashAppProofPublicId || donation.cashAppProofUrl)
    if (donation.status === 'completed' || reviewStatus === 'approved') {
      return NextResponse.json({ error: 'This Cash App payment has already been approved.' }, { status: 409 })
    }
    if (donation.status === 'failed' || reviewStatus === 'failed' || reviewStatus === 'rejected') {
      return NextResponse.json({ error: 'This Cash App payment has already been marked failed.' }, { status: 409 })
    }

    if (decision === 'failed') {
      // Manual failure is intentionally narrower than proof review: only an
      // unpaid order that is still awaiting a screenshot may use this action.
      if (reviewStatus !== 'awaiting_proof' || donation.status !== 'pending') {
        return NextResponse.json({ error: 'Only an unpaid Cash App order awaiting proof can be marked failed.' }, { status: 409 })
      }
      if (hasProof) {
        return NextResponse.json({ error: 'This order has a submitted screenshot and must be reviewed as proof.' }, { status: 400 })
      }
    } else if (!hasProof) {
      return NextResponse.json({ error: 'A payment screenshot must be submitted before proof review.' }, { status: 400 })
    }

    const reviewer = auth.session?.user?.email || auth.session?.user?.name || auth.session?.user?.id || ''
    const reviewedAt = new Date()
    donation.cashAppReviewStatus = decision
    donation.cashAppReviewedAt = reviewedAt
    donation.cashAppReviewedBy = String(reviewer)
    donation.cashAppReviewNote = note
    donation.status = decision === 'approved' ? 'completed' : 'failed'
    donation.paidAt = decision === 'approved' ? reviewedAt : null
    donation.metadata = {
      ...(donation.metadata || {}),
      cash_app_review_decision: decision,
      cash_app_reviewed_at: reviewedAt.toISOString(),
      cash_app_reviewed_by: String(reviewer),
      cash_app_review_note: note,
      ...(decision === 'failed' ? { cash_app_manual_failure: true } : {}),
    }
    await donation.save()

    let receiptEmailSent = false
    let adminNotificationSent = false
    if (decision === 'approved') {
      try {
        const emailResult = await sendDonationReceiptEmail(donation)
        receiptEmailSent = !!emailResult?.sent
      } catch (emailError) {
        console.error('[cashapp receipt email] error:', emailError.message)
      }
      try {
        // Approval is only possible here after a screenshot exists, so the
        // completion alert follows the same screenshot/completion rule as the
        // automatic proof route.
        const notificationResult = await sendDonationAdminCashAppCompletionNotification(donation)
        adminNotificationSent = !!notificationResult?.sent
      } catch (emailError) {
        console.error('[cashapp completion notification] error:', emailError.message)
      }
    }

    return NextResponse.json({
      ok: true,
      donationId: donation._id.toString(),
      orderCode: donation.shortCode || '',
      status: donation.cashAppReviewStatus,
      paymentStatus: donation.status,
      receiptEmailSent,
      adminNotificationSent,
      reviewedAt: donation.cashAppReviewedAt,
    })
  } catch (error) {
    console.error('[cashapp review] error:', error)
    return NextResponse.json({ error: error.message || 'Could not review Cash App payment' }, { status: 500 })
  }
}
