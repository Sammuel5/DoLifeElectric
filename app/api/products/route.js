import { NextResponse } from 'next/server'
import { requirePermission } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import { cardUrl } from '@/lib/covers'
import { getUsdToPhpRate, getProductUsdCents, getProductPricePesos, usdCentsToPhpCentavos } from '@/lib/currency'
import Product from '@/models/Product'

export const dynamic = 'force-dynamic'

function serialize(product, rate) {
  const priceUsdCents = getProductUsdCents(product, rate)
  const pricePesos = getProductPricePesos(product, rate)
  return {
    _id: product._id?.toString?.() || String(product._id),
    name: product.name || '',
    description: product.description || '',
    priceUsdCents,
    priceUsd: priceUsdCents / 100,
    priceCentavos: Math.round(pricePesos * 100),
    pricePesos,
    fxRate: rate,
    imageUrl: product.imageUrl ? cardUrl(product.imageUrl) : '',
    videoUrl: product.videoUrl || '',
    active: product.active !== false,
    order: Number(product.order || 0),
    createdAt: product.createdAt || null,
    updatedAt: product.updatedAt || null,
  }
}

// Public storefront list: only active virtual gifts are exposed.
// Admin dashboard list: /api/products?admin=1 includes hidden products too.
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url)
    const adminView = searchParams.get('admin') === '1'

    if (adminView) {
      const auth = await requirePermission('donations')
      if (!auth.allowed) return auth.error
    }

    await dbConnect()
    const fx = await getUsdToPhpRate()
    const query = adminView ? {} : { active: true }
    const products = await Product.find(query).sort({ order: 1, createdAt: -1 }).lean()
    return NextResponse.json(products.map(product => serialize(product, fx.rate)), {
      headers: adminView ? { 'Cache-Control': 'no-store' } : {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    })
  } catch (e) {
    console.error('[products GET] error:', e)
    // Keep the public storefront graceful when the database is temporarily down.
    if (new URL(req.url).searchParams.get('admin') !== '1') return NextResponse.json([])
    return NextResponse.json({ error: e.message || 'Failed to load products' }, { status: 500 })
  }
}

// Admin: create a virtual TikTok Live gift.
export async function POST(req) {
  try {
    const auth = await requirePermission('donations')
    if (!auth.allowed) return auth.error
    await dbConnect()

    const body = await req.json().catch(() => ({}))
    const name = String(body.name || '').replace(/<[^>]*>/g, '').trim().slice(0, 120)
    const description = String(body.description || '').replace(/<[^>]*>/g, '').trim().slice(0, 600)
    const imageUrl = String(body.imageUrl || '').trim().slice(0, 2000)
    const videoUrl = String(body.videoUrl || '').trim().slice(0, 2000)
    const priceUsd = Number(body.priceUsd ?? body.pricePesos)
    const order = Number.isFinite(Number(body.order)) ? Math.round(Number(body.order)) : 0

    if (!name) return NextResponse.json({ error: 'Product name is required.' }, { status: 400 })
    if (!Number.isFinite(priceUsd) || priceUsd < 0.01 || priceUsd > 100000) {
      return NextResponse.json({ error: 'Price must be between $0.01 and $100,000.' }, { status: 400 })
    }
    const fx = await getUsdToPhpRate()
    const priceUsdCents = Math.round(priceUsd * 100)
    if (!imageUrl) return NextResponse.json({ error: 'Product icon/image is required.' }, { status: 400 })

    const product = await Product.create({
      name,
      description,
      priceUsdCents,
      priceCentavos: usdCentsToPhpCentavos(priceUsdCents, fx.rate),
      imageUrl,
      videoUrl,
      active: body.active !== false,
      order,
    })
    return NextResponse.json(serialize(product, fx.rate), { status: 201 })
  } catch (e) {
    console.error('[products POST] error:', e)
    return NextResponse.json({ error: e.message || 'Failed to create product' }, { status: 500 })
  }
}
