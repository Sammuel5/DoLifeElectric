import mongoose from 'mongoose'

const ProductSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, default: '', maxlength: 600 },
  // Source-of-truth price entered by the admin in USD cents.
  priceUsdCents: { type: Number, default: 0, min: 0 },
  // Legacy PHP snapshot retained for products created before dual currency.
  // New purchases recalculate PHP from priceUsdCents and the live FX rate.
  priceCentavos: { type: Number, default: 0, min: 0 },
  // The icon/artwork shown in the storefront.
  imageUrl: { type: String, required: true, trim: true },
  // Optional template video the operator can play on TikTok Live after the gift is paid.
  videoUrl: { type: String, default: '', trim: true },
  active: { type: Boolean, default: true, index: true },
  order: { type: Number, default: 0, index: true },
}, { timestamps: true })

// Next.js can keep a previously compiled Mongoose model in memory during
// development/HMR or a long-running server. If that older model still has the
// former required validator, relax it so video-less products work immediately.
const ExistingProduct = mongoose.models.Product
if (ExistingProduct?.schema?.path('videoUrl')) {
  ExistingProduct.schema.path('videoUrl').required(false)
}
if (ExistingProduct?.schema?.path('priceCentavos')) {
  ExistingProduct.schema.path('priceCentavos').required(false)
}
if (ExistingProduct && !ExistingProduct.schema.path('priceUsdCents')) {
  ExistingProduct.schema.add({ priceUsdCents: { type: Number, default: 0, min: 0 } })
}

export default ExistingProduct || mongoose.model('Product', ProductSchema)
