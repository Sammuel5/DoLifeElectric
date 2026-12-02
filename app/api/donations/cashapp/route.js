import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import Donation from '@/models/Donation'
import Artist from '@/models/Artist'
import Product from '@/models/Product'
import { GIFT_TYPES } from '@/lib/paymongo-config'
import { getUsdToPhpRate, getProductPricePesos, getProductUsdCents, usdToPhp } from '@/lib/currency'
import { assignUniqueShortCode } from '@/lib/shortCode'
import { sendDonationAdminOrderNotification } from '@/lib/email'
import mongoose from 'mongoose'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const CASH_APP_RECIPIENT = '$goaskalice2000'

function cleanMessage(value) {
  return String(value || '').replace(/<[^>]*>/g, '').slice(0, 500)
}

/**
 * POST /api/donations/cashapp
 *
 * Creates a pending Cash App order before the user leaves the site. This is
 * not a completed payment; it gives the buyer a unique order code to put in
 * the Cash App note and gives the admin dashboard a record to track.
 */
export async function POST(req) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id || !session.user.email) {
      return NextResponse.json({ error: 'Authentication required. Please sign in first.' }, { status: 401 })
    }
    if (!process.env.MONGODB_URI) {
      return NextResponse.json({ error: 'Database not configured.' }, { status: 503 })
    }

    await dbConnect()
    const body = await req.json().catch(() => ({}))
    const {
      artistId = null,
      productId = null,
      giftType: requestedGiftType = null,
      amountUsd,
      message = '',
    } = body

    let product = null
    let fx = null
    let giftType = requestedGiftType
    let amountUsdValue = null
    let amountPhp = 0
    let productUsdCents = 0

    if (productId) {
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        return NextResponse.json({ error: 'Invalid product.' }, { status: 400 })
      }
      product = await Product.findOne({ _id: productId, active: true })
      if (!product) return NextResponse.json({ error: 'This product is no longer available.' }, { status: 404 })
      fx = await getUsdToPhpRate()
      productUsdCents = getProductUsdCents(product, fx.rate)
      amountUsdValue = productUsdCents / 100
      amountPhp = getProductPricePesos(product, fx.rate)
      giftType = 'gift'
    } else {
      const giftInfo = GIFT_TYPES[giftType]
      if (!giftInfo || giftInfo.currency !== 'usd') {
        return NextResponse.json({ error: 'Invalid Cash App support option.' }, { status: 400 })
      }
      if (typeof amountUsd !== 'number' || !Number.isFinite(amountUsd)) {
        return NextResponse.json({ error: 'Invalid USD amount.' }, { status: 400 })
      }
      amountUsdValue = Math.round(amountUsd * 100) / 100
      const minimumUsd = Number(giftInfo.minimumUsd || 1)
      if (amountUsdValue < minimumUsd) {
        return NextResponse.json({
          error: `${giftInfo.label} requires a minimum contribution of $${minimumUsd.toFixed(2)}.`,
        }, { status: 400 })
      }
      fx = await getUsdToPhpRate()
      amountPhp = usdToPhp(amountUsdValue, fx.rate)
    }

    amountPhp = Math.round(Number(amountPhp) * 100) / 100
    if (!Number.isFinite(amountPhp) || amountPhp < 1) {
      return NextResponse.json({ error: 'The payment amount is invalid.' }, { status: 400 })
    }
    if (amountPhp > 100000) {
      return NextResponse.json({ error: 'Maximum payment amount is ₱100,000.' }, { status: 400 })
    }

    // Resolve the recipient artist/group for every support gift so
    // Admin → Gifts can show exactly who the support is for.
    let artistName = product ? 'Blacklist Studios' : 'Blacklist Studios (General)'
    let artistObjectId = null
    if (artistId && mongoose.Types.ObjectId.isValid(artistId)) {
      const artist = await Artist.findOne({ _id: artistId, active: true }).lean()
      if (artist) {
        artistName = artist.name
        artistObjectId = artist._id
      }
    }
    if (!artistObjectId) {
      return NextResponse.json({ error: 'Choose an active artist or group this gift is for.' }, { status: 400 })
    }

    const donation = new Donation({
      userId: session.user.id,
      userEmail: session.user.email,
      userName: session.user.name || '',
      artistId: artistObjectId,
      artistName,
      productId: product?._id || null,
      productName: product?.name || '',
      productImageUrl: product?.imageUrl || '',
      productVideoUrl: product?.videoUrl || '',
      productPriceUsdCents: product ? productUsdCents : 0,
      amountUsdCents: product ? 0 : Math.round(amountUsdValue * 100),
      exchangeRate: fx.rate,
      quantity: 1,
      giftType,
      amount: Math.round(amountPhp * 100),
      currency: 'php',
      provider: 'cashapp',
      paymentMethod: 'cashapp',
      message: cleanMessage(message),
      status: 'pending',
      cashAppReviewStatus: 'awaiting_proof',
      metadata: {
        provider: 'cashapp',
        cash_app_recipient: CASH_APP_RECIPIENT,
        amount_requested_usd: amountUsdValue,
        amount_requested_pesos: amountPhp,
        exchange_rate_usd_php: fx.rate,
        cash_app_order_created_at: Date.now(),
      },
    })

    await assignUniqueShortCode(donation)

    // The buyer receives no order email at Cash App creation. The owner or
    // super-admin may receive the separate dashboard alert configured in
    // Admin → Gifts. The official buyer receipt is still sent only after the
    // required screenshot is submitted.
    try {
      await sendDonationAdminOrderNotification(donation)
    } catch (emailError) {
      // Notification failure must not prevent the Cash App order from being
      // created; the order remains awaiting the required screenshot.
      console.error('[cashapp admin order notification] error:', emailError.message)
    }

    return NextResponse.json({
      donationId: donation._id.toString(),
      orderCode: donation.shortCode,
      amountUsd: amountUsdValue,
      amountPhp,
      exchangeRate: fx.rate,
      recipient: CASH_APP_RECIPIENT,
      status: donation.cashAppReviewStatus,
    }, { status: 201 })
  } catch (error) {
    console.error('[cashapp order] error:', error)
    return NextResponse.json({ error: error.message || 'Could not create Cash App order' }, { status: 500 })
  }
}
