import mongoose from 'mongoose'

const DonationSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  userEmail: { type: String, required: true },
  userName: { type: String, default: '' },
  artistId: { type: mongoose.Schema.Types.ObjectId, ref: 'Artist', default: null },
  artistName: { type: String, default: '' },
  // Product purchases are virtual TikTok Live gifts. `artistName` and
  // `artistId` identify the recipient artist/group selected at checkout.
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
  productName: { type: String, default: '' },
  productImageUrl: { type: String, default: '' },
  productVideoUrl: { type: String, default: '' },
  productPriceUsdCents: { type: Number, default: 0, min: 0 },
  // USD source amount for artist-support routes; PayMongo/PayPal still charge
  // the converted PHP amount stored in `amount`.
  amountUsdCents: { type: Number, default: 0, min: 0 },
  exchangeRate: { type: Number, default: null, min: 0 },
  quantity: { type: Number, default: 1, min: 1 },
  giftType: { type: String, required: true, enum: ['food', 'clothes', 'gift', 'money', 'commissary', 'pto', 'home3', 'home5'] },
  amount: { type: Number, required: true }, // in centavos (PHP) — ₱100 = 10000
  currency: { type: String, default: 'php' },
  paymentMethod: { type: String, default: 'card' },
  message: { type: String, default: '' },
  // Cash App is an external/manual payment flow. These fields hold the
  // submitted screenshot and automatic completion audit trail.
  cashAppReviewStatus: { type: String, enum: ['awaiting_proof', 'submitted', 'approved', 'rejected', 'failed'], default: null },
  cashAppProofUrl: { type: String, default: '' },
  cashAppProofPublicId: { type: String, default: '' },
  cashAppSubmittedAt: { type: Date, default: null },
  cashAppReviewedAt: { type: Date, default: null },
  cashAppReviewedBy: { type: String, default: '' },
  cashAppReviewNote: { type: String, default: '' },
  provider: { type: String, default: 'paymongo' }, // payment provider name
  paymongoLinkId: { type: String, default: '' },       // PayMongo link/checkout-session id (link_xxx / cs_xxx)
  paymongoPaymentId: { type: String, default: '' },    // PayMongo Payment ID (pay_xxx)
  paymongoReferenceNo: { type: String, default: '' },  // dle_<donationId> reference
  checkoutUrl: { type: String, default: '' },          // PayMongo hosted checkout URL
  // Human-friendly order code quoted by buyers in TikTok live chat (e.g. BLS-7K29FX).
  // Generated at donation creation; unique index prevents collisions.
  // Omit until assigned: an empty-string default would still be indexed by MongoDB
  // and would make the second pending donation collide on the unique sparse index.
  shortCode: { type: String, default: undefined, index: { unique: true, sparse: true } },
  // PayPal fields
  paypalOrderId: { type: String, default: '' },        // PayPal Order ID (O-... or 8X...)
  paypalPaymentId: { type: String, default: '' },      // PayPal Capture ID (e.g. 1AB23C4D...)
  paypalReferenceNo: { type: String, default: '' },    // dle_<donationId>
  // Legacy fields (kept for backward compat with any old test data):
  stripeSessionId: { type: String, default: '' },
  stripePaymentIntentId: { type: String, default: '' },
  status: { type: String, default: 'pending', enum: ['pending', 'completed', 'failed', 'refunded'] },
  metadata: { type: Object, default: {} },
  paidAt: { type: Date, default: null },
  // Transactional email audit fields. Order confirmation is sent after an
  // order code exists; the official receipt is sent only after completion.
  orderEmailSentAt: { type: Date, default: null },
  receiptEmailSentAt: { type: Date, default: null },
  orderEmailSending: { type: Boolean, default: false },
  receiptEmailSending: { type: Boolean, default: false },
  emailLastError: { type: String, default: '' },
  // Owner/super-admin notification audit fields. These are separate from the
  // buyer's order/receipt email fields. PayMongo uses the order fields at
  // creation; Cash App uses the completion fields below after proof submission.
  adminOrderNotificationSentAt: { type: Date, default: null },
  adminOrderNotificationSending: { type: Boolean, default: false },
  adminOrderNotificationLastError: { type: String, default: '' },
  // Cash App owner alert is sent only after the buyer submits a screenshot
  // and the order is automatically completed (or explicitly approved).
  adminCompletionNotificationSentAt: { type: Date, default: null },
  adminCompletionNotificationSending: { type: Boolean, default: false },
  adminCompletionNotificationLastError: { type: String, default: '' },
}, { timestamps: true })

// All money goes to DLE Entertainment's single company account via PayMongo.
// Separation to artists is handled manually by management.

const ExistingDonation = mongoose.models.Donation
if (ExistingDonation) {
  // Hot-reload / long-running Node processes may retain the original Donation
  // schema after new product/currency fields are added. Add missing paths so
  // product orders keep their USD amount and live FX rate immediately.
  ExistingDonation.schema.add({
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    productName: { type: String, default: '' },
    productImageUrl: { type: String, default: '' },
    productVideoUrl: { type: String, default: '' },
    productPriceUsdCents: { type: Number, default: 0, min: 0 },
    amountUsdCents: { type: Number, default: 0, min: 0 },
    exchangeRate: { type: Number, default: null, min: 0 },
    quantity: { type: Number, default: 1, min: 1 },
    cashAppReviewStatus: { type: String, enum: ['awaiting_proof', 'submitted', 'approved', 'rejected', 'failed'], default: null },
    cashAppProofUrl: { type: String, default: '' },
    cashAppProofPublicId: { type: String, default: '' },
    cashAppSubmittedAt: { type: Date, default: null },
    cashAppReviewedAt: { type: Date, default: null },
    cashAppReviewedBy: { type: String, default: '' },
    cashAppReviewNote: { type: String, default: '' },
    orderEmailSentAt: { type: Date, default: null },
    receiptEmailSentAt: { type: Date, default: null },
    orderEmailSending: { type: Boolean, default: false },
    receiptEmailSending: { type: Boolean, default: false },
    emailLastError: { type: String, default: '' },
    adminOrderNotificationSentAt: { type: Date, default: null },
    adminOrderNotificationSending: { type: Boolean, default: false },
    adminOrderNotificationLastError: { type: String, default: '' },
    adminCompletionNotificationSentAt: { type: Date, default: null },
    adminCompletionNotificationSending: { type: Boolean, default: false },
    adminCompletionNotificationLastError: { type: String, default: '' },
  })
  // In a hot-reloaded server the existing model can retain the old enum. Add
  // the new artist-support routes without discarding legacy values.
  const giftTypePath = ExistingDonation.schema.path('giftType')
  for (const value of ['commissary', 'pto', 'home3', 'home5']) {
    if (giftTypePath?.enumValues && !giftTypePath.enumValues.includes(value)) giftTypePath.enumValues.push(value)
  }
}

export default ExistingDonation || mongoose.model('Donation', DonationSchema)
