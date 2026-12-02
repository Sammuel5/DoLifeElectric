import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { createPayMongoLink, GIFT_TYPES, pesosToCentavos, isPayMongoConfigured } from '@/lib/paymongo'
import Donation from '@/models/Donation'
import Artist from '@/models/Artist'
import Product from '@/models/Product'
import { assignUniqueShortCode } from '@/lib/shortCode'
import { getUsdToPhpRate, getProductPricePesos, getProductUsdCents, usdToPhp } from '@/lib/currency'
import { sendDonationAdminOrderNotification, sendDonationOrderEmail } from '@/lib/email'

export const dynamic = 'force-dynamic'

// POST /api/donations/create-session
// Creates a PayMongo Link (hosted checkout) for the gift donation.
export async function POST(req) {
  try {
    // 1. Authentication required
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Authentication required. Please sign in with Google first.' },
        { status: 401 }
      )
    }

    if (!isPayMongoConfigured()) {
      return NextResponse.json({
        error: 'Payment system not configured yet. Please set PAYMONGO_SECRET_KEY in .env.local. See TUTORIAL.md Step 3.',
      }, { status: 503 })
    }

    if (!process.env.MONGODB_URI) {
      return NextResponse.json({
        error: 'Database not configured. Set MONGODB_URI in .env.local.',
      }, { status: 503 })
    }

    await dbConnect()

    const body = await req.json().catch(() => ({}))
    const {
      artistId, productId, giftType: requestedGiftType, amountPesos, amountUsd, message = '', paymentMethod = 'card',
    } = body

    // 2. A product purchase always uses the server-side catalog price. The
    // browser may never choose or modify a product's amount.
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

    let giftType = product ? 'gift' : requestedGiftType
    const giftInfo = GIFT_TYPES[giftType]
    let amount = product ? getProductPricePesos(product, fx.rate) : null
    let giftAmountUsd = null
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
      // Artist-support USD values are converted server-side using the live
      // rate, then PayMongo receives only the PHP centavo amount.
      fx = await getUsdToPhpRate()
      amount = Math.round(usdToPhp(giftAmountUsd, fx.rate) * 100) / 100
    } else if (!product) {
      // Legacy PHP gift records remain accepted for backward compatibility.
      if (typeof amountPesos !== 'number' || !Number.isFinite(amountPesos)) {
        return NextResponse.json({ error: 'Invalid amount.' }, { status: 400 })
      }
      amount = Math.round(amountPesos * 100) / 100
    }

    if (amount < 1) {
      return NextResponse.json({ error: 'Minimum gift amount is ₱1.00' }, { status: 400 })
    }
    if (amount > 100000) {
      return NextResponse.json({ error: 'Maximum gift amount is ₱100,000' }, { status: 400 })
    }
    // Sanitize message — strip HTML tags and enforce length
    const cleanMessage = String(message || '').replace(/<[^>]*>/g, '').slice(0, 500)

    // 3. Resolve the recipient artist/group for every support gift so
    // Admin → Gifts can show exactly who the support is for.
    let artistName = product ? 'Blacklist Studios' : 'Blacklist Studios (General)'
    let artistObjId = null
    if (artistId) {
      try {
        const mongoose = await import('mongoose')
        if (mongoose.default.Types.ObjectId.isValid(artistId)) {
          const artist = await Artist.findOne({ _id: artistId, active: true })
          if (artist) {
            artistName = artist.name
            artistObjId = artist._id
          }
        }
      } catch (_) {}
    }
    if (!artistObjId) {
      return NextResponse.json({ error: 'Choose an active artist or group this gift is for.' }, { status: 400 })
    }

    // 4. Build description shown on PayMongo checkout page (strip any control chars)
    const shortMsg = cleanMessage.slice(0, 80)
    const description = product
      ? `🎁 ${product.name}${shortMsg ? ` — "${shortMsg}"` : ''}`
      : `${giftInfo.emoji} ${giftInfo.label} for ${artistName}${shortMsg ? ` — "${shortMsg}"` : ''}`

    // 5. Create PENDING donation record first (reference_number for PayMongo link)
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
      // Products and the new USD artist-support routes both keep the FX
      // snapshot used to derive the PHP charge. Legacy PHP gifts stay null.
      exchangeRate: (product || usesUsdGift) ? fx.rate : null,
      quantity: 1,
      giftType,
      amount: 0, // will be set when PayMongo confirms (we store in centavos)
      currency: 'php',
      provider: 'paymongo',
      paymentMethod,
      message: cleanMessage,
      status: 'pending',
    })

    // 6. Build success/cancel URLs
    //
    // PRIORITY for picking the site origin:
    //   1. NEXT_PUBLIC_SITE_URL  (canonical production URL — safest)
    //   2. SITE_URL              (server-only version of the above)
    //   3. VERCEL_PRODUCTION_URL (auto-provided by Vercel for production deployments)
    //   4. VERCEL_URL            (auto-provided by Vercel; only used in production)
    //   5. Request headers       (x-forwarded-proto + host — reliable on Vercel)
    //   6. NEXTAUTH_URL          (fallback — but IGNORED in production if it points
    //                             to localhost, because PayMongo won't redirect to
    //                             localhost from a live checkout page)
    //   7. Hardcoded safety net: https://dle-entertainment.com
    //
    // If we end up with a localhost/127.0.0.1 URL in production, PayMongo silently
    // discards the redirect and shows the static "Payment Received" page with no
    // back button — which is exactly the bug you're seeing.
    const reqProto = req.headers.get('x-forwarded-proto') || 'https'
    const reqHost = req.headers.get('host') || ''
    const isProdEnv = process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production'

    const CANDIDATES = [
      process.env.NEXT_PUBLIC_SITE_URL,
      process.env.SITE_URL,
      process.env.VERCEL_PRODUCTION_URL && `https://${process.env.VERCEL_PRODUCTION_URL}`,
      process.env.VERCEL_URL && process.env.VERCEL_ENV === 'production' && `https://${process.env.VERCEL_URL}`,
      reqHost && !reqHost.includes('localhost') && !reqHost.includes('127.0.0.1')
        ? `${reqProto}://${reqHost}`
        : null,
      !isProdEnv ? process.env.NEXTAUTH_URL : null,
      'https://dle-entertainment.com',
    ].filter(Boolean)

    // Pick the first candidate that looks like a valid HTTPS URL (and isn't localhost in prod)
    let origin = CANDIDATES.find(c => {
      if (!c || typeof c !== 'string') return false
      if (!c.startsWith('http')) return false
      try {
        const u = new URL(c)
        if (isProdEnv && (u.hostname === 'localhost' || u.hostname === '127.0.0.1')) return false
        return true
      } catch { return false }
    }) || 'https://dle-entertainment.com'

    // Ensure origin doesn't have trailing slash
    const cleanOrigin = origin.replace(/\/+$/, '')

    // Success lands on the homepage with a thank-you popup. We include artistId,
    // artistName, giftType and the PHP charge amount so the ThankYouModal can pick
    // the right tier and mode (group video vs solo text-card vs high/mid/low videos)
    // without an extra round-trip.
    const productQuery = product
      ? `&productId=${product._id}&product=${encodeURIComponent(product.name)}`
      : ''
    const successUrl = `${cleanOrigin}/?gift=success&ref=${donation._id}&artist=${encodeURIComponent(artistName)}&artistId=${artistObjId || ''}&giftType=${giftType}&amount=${amount}${productQuery}`
    const cancelUrl = `${cleanOrigin}/?gift=cancelled&ref=${donation._id}`

    console.log('[create-session] PayMongo redirect URLs:', {
      isProdEnv,
      host: reqHost,
      chosenOrigin: cleanOrigin,
      successUrl,
      NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || '(unset)',
      NEXTAUTH_URL: process.env.NEXTAUTH_URL || '(unset)',
      VERCEL_URL: process.env.VERCEL_URL || '(unset)',
      VERCEL_ENV: process.env.VERCEL_ENV || '(unset)',
    })

    const amountCentavos = pesosToCentavos(amount)

    // 7. Create PayMongo Link
    const referenceNumber = `dle_${donation._id}`
    const link = await createPayMongoLink({
      amountCentavos,
      description,
      referenceNumber,
      successUrl,
      cancelUrl,
    })

    // 8. Update donation with PayMongo link info
    donation.paymongoLinkId = link.id
    donation.paymongoReferenceNo = link.reference_number
    donation.checkoutUrl = link.checkout_url
    // Legacy compat fields (any old test data):
    donation.stripeSessionId = link.id
    donation.stripePaymentIntentId = link.reference_number
    donation.metadata = {
      provider: 'paymongo',
      link_id: link.id,
      checkout_url: link.checkout_url,
      reference_number: link.reference_number,
      amount_requested_pesos: amount,
      amount_requested_usd: giftAmountUsd,
      product_id: product?._id?.toString?.() || '',
      product_name: product?.name || '',
      product_price_usd_cents: productUsdCents,
      exchange_rate_usd_php: (product || usesUsdGift) ? fx.rate : null,
    }
    donation.amount = amountCentavos
    await assignUniqueShortCode(donation) // generates + saves with unique shortCode

    try {
      await sendDonationAdminOrderNotification(donation)
    } catch (emailError) {
      // Owner alerts are best-effort and must never prevent checkout creation.
      console.error('[paymongo admin order notification] error:', emailError.message)
    }

    try {
      await sendDonationOrderEmail(donation)
    } catch (emailError) {
      console.error('[paymongo order email] error:', emailError.message)
    }

    return NextResponse.json({
      url: link.checkout_url,
      donationId: donation._id,
      shortCode: donation.shortCode,
      productId: product?._id || null,
      productName: product?.name || '',
      priceUsd: product ? productUsdCents / 100 : giftAmountUsd,
      exchangeRate: (product || usesUsdGift) ? fx.rate : null,
      amountPhp: amount,
      provider: 'paymongo',
    })
  } catch (e) {
    console.error('[create-session] error:', e)
    return NextResponse.json({ error: e.message || 'Failed to create payment link' }, { status: 500 })
  }
}
