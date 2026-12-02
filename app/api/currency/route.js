import { NextResponse } from 'next/server'
import { getUsdToPhpRate } from '@/lib/currency'

export const dynamic = 'force-dynamic'

export async function GET() {
  const fx = await getUsdToPhpRate()
  return NextResponse.json({
    base: 'USD',
    quote: 'PHP',
    rate: fx.rate,
    source: fx.source,
    fetchedAt: fx.fetchedAt,
  }, {
    headers: { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600' },
  })
}
