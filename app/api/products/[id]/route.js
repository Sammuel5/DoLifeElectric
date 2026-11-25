import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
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

function validId(id) {
  return !!id && mongoose.Types.ObjectId.isValid(id)
}

export async function GET(_, { params }) {
  try {
    if (!validId(params?.id)) return NextResponse.json({ error: 'Invalid product id' }, { status: 400 })
    await dbConnect()
    const product = await Product.findOne({ _id: params.id, active: true }).lean()
    if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    const fx = await getUsdToPhpRate()
    return NextResponse.json(serialize(product, fx.rate))
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Failed to load product' }, { status: 500 })
  }
}

export async function PUT(req, { params }) {
  try {
    const auth = await requirePermission('donations')
    if (!auth.allowed) return auth.error
    if (!validId(params?.id)) return NextResponse.json({ error: 'Invalid product id' }, { status: 400 })
    await dbConnect()

    const body = await req.json().catch(() => ({}))
    const updates = {}
    if ('name' in body) updates.name = String(body.name || '').replace(/<[^>]*>/g, '').trim().slice(0, 120)
    if ('description' in body) updates.description = String(body.description || '').replace(/<[^>]*>/g, '').trim().slice(0, 600)
    if ('imageUrl' in body) updates.imageUrl = String(body.imageUrl || '').trim().slice(0, 2000)
    if ('videoUrl' in body) updates.videoUrl = String(body.videoUrl || '').trim().slice(0, 2000)
    const hasPriceUpdate = 'priceUsd' in body || 'pricePesos' in body
    const fx = await getUsdToPhpRate()
    if (hasPriceUpdate) {
      const priceUsd = Number(body.priceUsd ?? body.pricePesos)
      if (!Number.isFinite(priceUsd) || priceUsd < 0.01 || priceUsd > 100000) {
        return NextResponse.json({ error: 'Price must be between $0.01 and $100,000.' }, { status: 400 })
      }
      const priceUsdCents = Math.round(priceUsd * 100)
      updates.priceUsdCents = priceUsdCents
      updates.priceCentavos = usdCentsToPhpCentavos(priceUsdCents, fx.rate)
    }
    if ('order' in body) updates.order = Number.isFinite(Number(body.order)) ? Math.round(Number(body.order)) : 0
    if ('active' in body) updates.active = body.active === true

    if (!updates.name && 'name' in updates) return NextResponse.json({ error: 'Product name is required.' }, { status: 400 })
    if (!updates.imageUrl && 'imageUrl' in updates) return NextResponse.json({ error: 'Product icon/image is required.' }, { status: 400 })

    const product = await Product.findByIdAndUpdate(params.id, { $set: updates }, { new: true, runValidators: true }).lean()
    if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    return NextResponse.json(serialize(product, fx.rate))
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Failed to update product' }, { status: 500 })
  }
}

export async function DELETE(_, { params }) {
  try {
    const auth = await requirePermission('donations')
    if (!auth.allowed) return auth.error
    if (!validId(params?.id)) return NextResponse.json({ error: 'Invalid product id' }, { status: 400 })
    await dbConnect()
    const product = await Product.findByIdAndDelete(params.id)
    if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    return NextResponse.json({ success: true })
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Failed to delete product' }, { status: 500 })
  }
}
