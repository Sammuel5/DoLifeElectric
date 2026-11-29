import { NextResponse } from 'next/server'
import { requirePermission } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import Donation from '@/models/Donation'
import mongoose from 'mongoose'
import { readFile } from 'fs/promises'
import path from 'path'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * Streams local-development proof files only to an authorized donations admin.
 * Production proof files use authenticated Cloudinary delivery instead.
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
    const donation = await Donation.findById(id).select('provider cashAppProofUrl').lean()
    if (!donation || donation.provider !== 'cashapp' || !donation.cashAppProofUrl) {
      return NextResponse.json({ error: 'Payment screenshot not found.' }, { status: 404 })
    }

    const prefix = '/uploads/cashapp-proofs/'
    if (!donation.cashAppProofUrl.startsWith(prefix)) {
      return NextResponse.json({ error: 'Payment screenshot is not stored locally.' }, { status: 404 })
    }
    const filename = donation.cashAppProofUrl.slice(prefix.length)
    if (!filename || filename !== path.basename(filename)) {
      return NextResponse.json({ error: 'Invalid payment screenshot path.' }, { status: 400 })
    }

    const root = path.resolve(process.cwd(), 'public', 'uploads', 'cashapp-proofs')
    const filePath = path.resolve(root, filename)
    if (!filePath.startsWith(root + path.sep)) {
      return NextResponse.json({ error: 'Invalid payment screenshot path.' }, { status: 400 })
    }
    const buffer = await readFile(filePath)
    const ext = path.extname(filename).toLowerCase()
    const contentType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg'
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (error) {
    if (error?.code === 'ENOENT') return NextResponse.json({ error: 'Payment screenshot not found.' }, { status: 404 })
    console.error('[cashapp proof image] error:', error)
    return NextResponse.json({ error: error.message || 'Could not load payment screenshot' }, { status: 500 })
  }
}
