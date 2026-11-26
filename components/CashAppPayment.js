'use client'

import { ExternalLink, Smartphone } from 'lucide-react'

export const CASH_APP_URL = 'https://cash.app/$goaskalice2000?qr=1'

function formatUSD(value) {
  return '$' + Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export default function CashAppPayment({ amountUsd = 0, amountLabel = '', context = 'gift' }) {
  return (
    <div className="border border-[#00D64F]/40 bg-[#00D64F]/[0.07] p-4 sm:p-5 text-center">
      <div className="flex items-center justify-center gap-2 text-[#00D64F] font-semibold uppercase tracking-widest text-xs">
        <Smartphone size={15} /> Cash App payment
      </div>
      <p className="text-white/65 text-xs sm:text-sm mt-2 leading-relaxed">
        Scan the QR code with another device, or open Cash App directly below.
      </p>

      <a href={CASH_APP_URL} target="_blank" rel="noopener noreferrer" className="inline-block mt-4 bg-white p-2 rounded-md shadow-lg" aria-label="Open Cash App payment QR code">
        <img src="/CashApp.png" alt="Scan to pay with Cash App" className="w-52 h-auto sm:w-60 object-contain" />
      </a>

      <p className="text-white/80 text-sm sm:text-base font-semibold mt-4">
        Enter {formatUSD(amountUsd)} in Cash App
      </p>
      {amountLabel && <p className="text-white/45 text-[10px] mt-1">This order is displayed as {amountLabel}.</p>}

      <a
        href={CASH_APP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex items-center justify-center gap-2 min-h-11 px-5 py-3 bg-[#00D64F] text-black font-bold uppercase tracking-wider text-xs hover:bg-[#19e866] transition-colors"
      >
        Open Cash App <ExternalLink size={15} />
      </a>

      <p className="text-white/40 text-[10px] leading-relaxed mt-4 max-w-md mx-auto">
        Cash App is an external payment option. It does not automatically create a payment record or official receipt in this site.
        Keep your Cash App confirmation and contact us for manual verification. PayMongo or PayPal creates the automatic site receipt and history record.
      </p>
    </div>
  )
}
