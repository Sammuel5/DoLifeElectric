import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions, norm, requirePermission } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import Donation from '@/models/Donation'
import { sendDonationAdminCashAppCompletionNotification, sendDonationReceiptEmail } from '@/lib/email'
import mongoose from 'mongoose'
import { existsSync } from 'fs'
import { mkdir, writeFile } from 'fs/promises'
import path from 'path'
import { authenticatedCloudinaryUrl, isCloudinaryEnabled, uploadToCloudinary } from '@/lib/cloudinary'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

const MAX_PROOF_SIZE = 8 * 1024 * 1024
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp']
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp']

function isOwner(donation, session) {
  return (
    String(donation.userId || '') === String(session.user.id || '') ||
    norm(donation.userEmail) === norm(session.user.email)
  )
}

function safeExtension(filename, mime) {
  const ext = path.extname(filename || '').toLowerCase()
  if (ALLOWED_EXTENSIONS.includes(ext)) return ext
  if (mime === 'image/png') return '.png'
  if (mime === 'image/webp') return '.webp'
  return '.jpg'
}

/**
 * POST /api/donations/cashapp/:id/proof
 * Authenticated buyer submits a Cash App payment screenshot.
 */
export async function GET(req, { params }) {
  try {
    const auth = await requirePermission('donations')
    if (!auth.allowed) return auth.error
    const id = params?.id
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid order.' }, { status: 400 })
    }
    await dbConnect()
    const donation = await Donation.findById(id).lean()
    if (!donation || donation.provider !== 'cashapp') {
      return NextResponse.json({ error: 'Cash App order not found.' }, { status: 404 })
    }
    const proofUrl = donation.cashAppProofPublicId
      ? authenticatedCloudinaryUrl(donation.cashAppProofPublicId, { resourceType: 'image' })
      : donation.cashAppProofUrl
        ? `/api/donations/cashapp/${id}/proof/image`
        : null
    return NextResponse.json({
      proofUrl,
      hasProof: !!proofUrl,
      orderCode: donation.shortCode || '',
      submittedAt: donation.cashAppSubmittedAt || null,
      reviewStatus: donation.cashAppReviewStatus || 'awaiting_proof',
    })
  } catch (error) {
    console.error('[cashapp proof GET] error:', error)
    return NextResponse.json({ error: error.message || 'Could not load Cash App proof' }, { status: 500 })
  }
}

export async function POST(req, { params }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id || !session.user.email) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
    }
    const id = params?.id
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid order.' }, { status: 400 })
    }

    await dbConnect()
    const donation = await Donation.findById(id)
    if (!donation) return NextResponse.json({ error: 'Cash App order not found.' }, { status: 404 })
    if (donation.provider !== 'cashapp') {
      return NextResponse.json({ error: 'This order is not a Cash App order.' }, { status: 400 })
    }
    if (!isOwner(donation, session)) {
      return NextResponse.json({ error: 'You do not own this order.' }, { status: 403 })
    }
    if (donation.status === 'completed' || donation.cashAppReviewStatus === 'approved') {
      return NextResponse.json({ error: 'This payment has already been approved.' }, { status: 409 })
    }
    if (donation.status === 'failed' || ['failed', 'rejected'].includes(donation.cashAppReviewStatus)) {
      return NextResponse.json({ error: 'This Cash App order is closed and cannot accept another screenshot.' }, { status: 409 })
    }

    let formData
    try {
      formData = await req.formData()
    } catch (_) {
      return NextResponse.json({ error: 'Could not read proof submission.' }, { status: 400 })
    }

    const file = formData.get('proof')
    if (!file || typeof file.arrayBuffer !== 'function') {
      return NextResponse.json({ error: 'Payment screenshot is required.' }, { status: 400 })
    }
    if (!file.size || file.size > MAX_PROOF_SIZE) {
      return NextResponse.json({ error: 'Screenshot must be smaller than 8 MB.' }, { status: 400 })
    }

    const mime = String(file.type || '').toLowerCase()
    const ext = safeExtension(file.name, mime)
    if ((mime && !ALLOWED_MIME_TYPES.includes(mime)) || !ALLOWED_EXTENSIONS.includes(ext)) {
      return NextResponse.json({ error: 'Upload a JPG, PNG, or WebP screenshot.' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    let proofUrl = ''
    let proofPublicId = ''

    if (isCloudinaryEnabled()) {
      const uploaded = await uploadToCloudinary(buffer, {
        folder: 'images',
        cloudPath: 'dle-entertainment/cashapp/proofs',
        filename: `${id}-${file.name || 'proof'}`,
        accessType: 'authenticated',
      })
      if (!uploaded?.public_id) {
        return NextResponse.json({ error: 'Could not securely store the screenshot. Please try again.' }, { status: 500 })
      }
      proofPublicId = uploaded.public_id
    } else {
      // Local development fallback. Production should configure Cloudinary;
      // Vercel's filesystem is read-only and will return a clear error here.
      const root = path.join(process.cwd(), 'public', 'uploads', 'cashapp-proofs')
      const filename = `${id}-${Date.now()}${ext}`
      const target = path.join(root, filename)
      const resolvedRoot = path.resolve(root)
      const resolvedTarget = path.resolve(target)
      if (!resolvedTarget.startsWith(resolvedRoot + path.sep)) {
        return NextResponse.json({ error: 'Invalid proof file path.' }, { status: 400 })
      }
      if (!existsSync(root)) await mkdir(root, { recursive: true })
      await writeFile(target, buffer)
      proofUrl = `/uploads/cashapp-proofs/${filename}`
    }

    donation.cashAppProofUrl = proofUrl
    donation.cashAppProofPublicId = proofPublicId
    const submittedAt = new Date()
    donation.cashAppSubmittedAt = submittedAt
    // Cash App screenshot submission is the completion event for this manual
    // flow. The buyer should not have to wait for a separate admin action.
    donation.cashAppReviewStatus = 'approved'
    donation.cashAppReviewedAt = submittedAt
    donation.cashAppReviewedBy = 'automatic-screenshot-approval'
    donation.status = 'completed'
    donation.paidAt = submittedAt
    donation.cashAppReviewNote = 'Automatically approved when the required payment screenshot was submitted.'
    donation.metadata = {
      ...(donation.metadata || {}),
      cash_app_proof_submitted_at: submittedAt.toISOString(),
      cash_app_review_decision: 'approved',
      cash_app_reviewed_at: submittedAt.toISOString(),
      cash_app_reviewed_by: 'automatic-screenshot-approval',
      cash_app_auto_completed: true,
    }
    await donation.save()

    let receiptEmailSent = false
    try {
      const emailResult = await sendDonationReceiptEmail(donation)
      receiptEmailSent = !!emailResult?.sent
    } catch (emailError) {
      // The payment remains completed even if the email provider is
      // temporarily unavailable; the receipt can still be opened in history.
      console.error('[cashapp receipt email] error:', emailError.message)
    }

    let adminNotificationSent = false
    try {
      // This is deliberately after the completed save above. Cash App order
      // creation never sends this owner/super-admin notification.
      const notificationResult = await sendDonationAdminCashAppCompletionNotification(donation)
      adminNotificationSent = !!notificationResult?.sent
    } catch (emailError) {
      // Notification failure must not undo a completed payment. The audit
      // fields retain the error so it can be diagnosed without changing the
      // buyer-facing completion result.
      console.error('[cashapp completion notification] error:', emailError.message)
    }

    return NextResponse.json({
      ok: true,
      orderCode: donation.shortCode || '',
      status: donation.cashAppReviewStatus,
      paymentStatus: donation.status,
      autoCompleted: true,
      receiptEmailSent,
      adminNotificationSent,
      message: receiptEmailSent
        ? 'Payment screenshot submitted. The order was automatically approved and your official receipt email was sent.'
        : 'Payment screenshot submitted. The order was automatically approved. Your official receipt is available in your private order history.',
    })
  } catch (error) {
    console.error('[cashapp proof] error:', error)
    return NextResponse.json({ error: error.message || 'Could not submit Cash App proof' }, { status: 500 })
  }
}
