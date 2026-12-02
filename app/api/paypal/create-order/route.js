import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { createPayPalOrder, isPayPalConfigured } from '@/lib/paypal'
import { GIFT_TYPES, pesosToCentavos } from '@/lib/paymongo-config'
import Donation from '@/models/Donation'
import Artist from '@/models/Artist'
import Product from '@/models/Product'
import { assignUniqueShortCode } from '@/lib/shortCode'
import { getUsdToPhpRate, getProductPricePesos, getProductUsdCents, usdToPhp } from '@/lib/currency'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * POST /api/paypal/create-order
 *
 * Creates a PayPal Order for the gift donation. Returns { orderId } which
 * the client-side PayPal JS SDK uses to open the Smart Payment Buttons popup.
 * This is analogous to /api/donations/create-session for PayMongo.
 */
export async function POST(req) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Authentication required. Please sign in with Google first.' },
        { status: 401 }
      )
    }

    if (!isPayPalConfigured()) {
      return NextResponse.json({
        error: 'PayPal not configured. Set PAYPAL_CLIENT_ID + PAYPAL_CLIENT_SECRET in env vars.',
      }, { status: 503 })
    }

    if (!process.env.MONGODB_URI) {
      return NextResponse.json({
        error: 'Database not configured.',
      }, { status: 503 })
    }

    await dbConnect()

    const body = await req.json().catch(() => ({}))
    const { artistId, productId, giftType: requestedGiftType, amountPesos, amountUsd, message = '' } = body

    let product = null
    let fx = null
    let productUsdCents = 0
    if (productId) {
      const mongoose = await import('mongoose')
      if (!mongoose.default.Types.ObjectId.isValid(productId)) {
        return NextResponse.json({ error: 'Invalid product.' }, { status: 400 })
      }
      product = await Product.findOne({ _id: productId, active: true })
      if (!product) return NextResponse.json({ error: 'This product is no longer available.' }, { status: 404 })
      fx = await getUsdToPhpRate()
      productUsdCents = getProductUsdCents(product, fx.rate)
    }

    const giftType = product ? 'gift' : requestedGiftType
    const giftInfo = GIFT_TYPES[giftType]
    let giftAmountUsd = null
    let amount = product ? getProductPricePesos(product, fx.rate) : null
    const usesUsdGift = !product && giftInfo?.currency === 'usd'

    if (!product && !giftInfo) {
      return NextResponse.json({ error: 'Invalid gift type.' }, { status: 400 })
    }

    if (!product && usesUsdGift) {
      if (typeof amountUsd !== 'number' || !Number.isFinite(amountUsd)) {
        return NextResponse.json({ error: 'Invalid USD amount.' }, { status: 400 })
      }
      giftAmountUsd = Math.round(amountUsd * 100) / 100
      const minimumUsd = Number(giftInfo.minimumUsd || 1)
      if (giftAmountUsd < minimumUsd) {
        return NextResponse.json({
          error: `${giftInfo.label} requires a minimum contribution of $${minimumUsd.toFixed(2)}.`,
        }, { status: 400 })
      }
      fx = await getUsdToPhpRate()
      amount = Math.round(usdToPhp(giftAmountUsd, fx.rate) * 100) / 100
    } else if (!product) {
      // Legacy PHP gift records remain accepted for backward compatibility.
      if (typeof amountPesos !== 'number' || !Number.isFinite(amountPesos)) {
        return NextResponse.json({ error: 'Invalid amount.' }, { status: 400 })
      }
      amount = Math.round(amountPesos * 100) / 100
    }

    if (amount < 1) return NextResponse.json({ error: 'Minimum gift amount is ₱1.00' }, { status: 400 })
    if (amount > 100000) return NextResponse.json({ error: 'Maximum gift amount is ₱100,000' }, { status: 400 })

    const cleanMessage = String(message || '').replace(/<[^>]*>/g, '').slice(0, 500)

    let artistName = product ? 'Blacklist Studios' : 'Blacklist Studios (General)'
    let artistObjId = null
    if (!product && artistId) {
      try {
        const mongoose = await import('mongoose')
        if (mongoose.default.Types.ObjectId.isValid(artistId)) {
          const artist = await Artist.findById(artistId)
          if (artist) {
            artistName = artist.name
            artistObjId = artist._id
          }
        }
      } catch (_) {}
    }

    const shortMsg = cleanMessage.slice(0, 80)
    const description = product
      ? `🎁 ${product.name}${shortMsg ? ` — "${shortMsg}"` : ''}`
      : `${giftInfo.emoji} ${giftInfo.label} for ${artistName}${shortMsg ? ` — "${shortMsg}"` : ''}`

    // Create PENDING donation record first
    const donation = await Donation.create({
      userId: session.user.id,
      userEmail: session.user.email,
      userName: session.user.name || '',
      artistId: artistObjId,
      artistName,
      productId: product?._id || null,
      productName: product?.name || '',
      productImageUrl: product?.imageUrl || '',
      productVideoUrl: product?.videoUrl || '',
      productPriceUsdCents: product ? productUsdCents : 0,
      amountUsdCents: giftAmountUsd != null ? Math.round(giftAmountUsd * 100) : 0,
      exchangeRate: (product || usesUsdGift) ? fx.rate : null,
      quantity: 1,
      giftType,
      amount: 0,
      currency: 'php',
      provider: 'paypal',
      paymentMethod: 'paypal',
      message: cleanMessage,
      status: 'pending',
    })

    const referenceNumber = `dle_${donation._id}`
    const amountCentavos = pesosToCentavos(amount)

    const order = await createPayPalOrder({
      amountCentavos,
      description,
      referenceNumber,
      currency: 'PHP',
    })

    donation.paypalOrderId = order.id
    donation.paypalReferenceNo = referenceNumber
    donation.metadata = {
      provider: 'paypal',
      order_id: order.id,
      reference_number: referenceNumber,
      amount_requested_pesos: amount,
      amount_requested_usd: giftAmountUsd,
      product_id: product?._id?.toString?.() || '',
      product_name: product?.name || '',
      product_price_usd_cents: productUsdCents,
      exchange_rate_usd_php: (product || usesUsdGift) ? fx.rate : null,
    }
    donation.amount = amountCentavos
    await assignUniqueShortCode(donation)

    console.log('[paypal] created order', order.id, 'for donation', donation._id.toString(), 'amount', amountCentavos, 'code', donation.shortCode)

    return NextResponse.json({
      orderId: order.id,
      donationId: donation._id.toString(),
      shortCode: donation.shortCode,
      productId: product?._id?.toString?.() || null,
      productName: product?.name || '',
      priceUsd: product ? productUsdCents / 100 : giftAmountUsd,
      exchangeRate: (product || usesUsdGift) ? fx.rate : null,
      amountPhp: amount,
      provider: 'paypal',
    })
  } catch (e) {
    console.error('[paypal create-order] error:', e)
    return NextResponse.json({ error: e.message || 'Failed to create PayPal order' }, { status: 500 })
  }
}
