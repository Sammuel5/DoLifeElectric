import 'server-only'

import Donation from '@/models/Donation'
import DonationNotificationSettings from '@/models/DonationNotificationSettings'
import { GIFT_TYPES } from '@/lib/paymongo-config'
import { phpToUsd } from '@/lib/currency'

const CASH_APP_URL = 'https://cash.app/$goaskalice2000?qr=1'

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function cleanText(value, max = 500) {
  return String(value || '').replace(/<[^>]*>/g, '').trim().slice(0, max)
}

function siteOrigin() {
  const candidate =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    (process.env.VERCEL_PRODUCTION_URL ? `https://${process.env.VERCEL_PRODUCTION_URL}` : '') ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
    process.env.NEXTAUTH_URL ||
    'https://dle-entertainment.com'
  return String(candidate).replace(/\/+$/, '')
}

function formatUSD(value) {
  return '$' + Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatPHP(value) {
  return '₱' + Number(value || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatDate(value) {
  if (!value) return '—'
  try {
    return new Date(value).toLocaleString('en-PH', {
      year: 'numeric', month: 'long', day: 'numeric',
      hour: 'numeric', minute: '2-digit',
      timeZone: 'Asia/Manila',
    })
  } catch (_) {
    return '—'
  }
}

function donationValues(donation) {
  const amountPhp = Number(donation?.amount || 0) / 100
  const rate = Number(donation?.exchangeRate || 0)
  const amountUsd = Number(donation?.productPriceUsdCents || 0) > 0
    ? Number(donation.productPriceUsdCents) / 100
    : Number(donation?.amountUsdCents || 0) > 0
      ? Number(donation.amountUsdCents) / 100
      : phpToUsd(amountPhp, rate)
  return { amountPhp, amountUsd, rate }
}

function donationLabel(donation) {
  if (donation?.productName) return donation.productName
  return GIFT_TYPES[donation?.giftType]?.label || 'Support Gift'
}

function paymentLabel(donation) {
  if (donation?.provider === 'cashapp') return 'Cash App · Manual Verification'
  if (donation?.provider === 'paypal') return 'PayPal'
  const method = String(donation?.paymentMethod || '').toLowerCase()
  const labels = {
    gcash: 'PayMongo · GCash',
    paymaya: 'PayMongo · Maya',
    card: 'PayMongo · Credit/Debit Card',
    grab_pay: 'PayMongo · GrabPay',
    shopee_pay: 'PayMongo · ShopeePay',
    qrph: 'PayMongo · QR Ph',
    dob: 'PayMongo · Online Banking',
  }
  return labels[method] || 'PayMongo'
}

function referenceNo(donation) {
  return donation?.paymongoReferenceNo
    || donation?.paypalReferenceNo
    || `dle_${donation?._id || ''}`
}

function details(donation) {
  const { amountPhp, amountUsd, rate } = donationValues(donation)
  return {
    orderCode: donation?.shortCode || '—',
    label: donationLabel(donation),
    amountPhp,
    amountUsd,
    rate,
    paymentMethod: paymentLabel(donation),
    reference: referenceNo(donation),
    buyerName: cleanText(donation?.userName || donation?.userEmail || 'Supporter', 120),
    buyerEmail: cleanText(donation?.userEmail, 180),
    artistName: cleanText(donation?.artistName || 'Blacklist Studios', 160),
    message: cleanText(donation?.message, 500),
    createdAt: donation?.createdAt,
    submittedAt: donation?.cashAppSubmittedAt,
    paidAt: donation?.paidAt,
  }
}

function receiptRows(info) {
  const rows = [
    ['Order Code', info.orderCode],
    ['Date', formatDate(info.paidAt || info.createdAt)],
    ['Buyer', info.buyerName],
    ['Buyer Email', info.buyerEmail],
    ['Gift / Product', info.label],
    ['Recipient', info.artistName],
    ['Payment Method', info.paymentMethod],
    ['Reference', info.reference],
  ]
  return rows
}

function rowsHtml(rows) {
  return rows.map(([label, value]) => `
    <tr>
      <td style="padding:9px 0;border-bottom:1px dashed #e5e0d0;color:#8a8474;font-size:11px;letter-spacing:.08em;text-transform:uppercase;font-weight:700;vertical-align:top">${escapeHtml(label)}</td>
      <td style="padding:9px 0;border-bottom:1px dashed #e5e0d0;color:#1a1a1a;font-size:13px;text-align:right;vertical-align:top;word-break:break-word">${escapeHtml(value || '—')}</td>
    </tr>
  `).join('')
}

function baseEmail({ eyebrow, title, intro, body, footer }) {
  return `<!doctype html>
<html>
  <body style="margin:0;background:#f1eee7;color:#1a1a1a;font-family:Arial,Helvetica,sans-serif">
    <div style="max-width:640px;margin:0 auto;padding:24px 12px">
      <div style="background:#0a0a0a;color:#fff;padding:28px 24px;text-align:center">
        <div style="color:#c9a84c;font-size:21px;font-weight:800;letter-spacing:.18em;text-transform:uppercase">Blacklist Studios</div>
        <div style="color:#fff;margin-top:8px;font-size:11px;letter-spacing:.22em;text-transform:uppercase">${escapeHtml(eyebrow)}</div>
      </div>
      <div style="background:#fff;padding:28px 24px;box-shadow:0 4px 18px rgba(0,0,0,.08)">
        <h1 style="margin:0;color:#0a0a0a;font-size:24px;line-height:1.25">${escapeHtml(title)}</h1>
        <p style="color:#4c4942;font-size:14px;line-height:1.6;margin:16px 0">${escapeHtml(intro)}</p>
        ${body}
        <p style="color:#8a8474;font-size:11px;line-height:1.6;margin:24px 0 0">${footer}</p>
      </div>
      <div style="text-align:center;color:#8a8474;font-size:10px;line-height:1.5;padding:16px 12px">
        This is an automated message from Blacklist Studios. Please keep it for your records.
      </div>
    </div>
  </body>
</html>`
}

async function sendEmail({ to, subject, text, html }) {
  const recipients = (Array.isArray(to) ? to : [to])
    .flatMap(value => String(value || '').split(/[\s,;]+/))
    .map(value => value.trim().toLowerCase())
    .filter(Boolean)
  if (!recipients.length) throw new Error('No recipient email address is available.')

  if (process.env.RESEND_API_KEY) {
    const { Resend } = await import('resend')
    const resend = new Resend(process.env.RESEND_API_KEY)
    const fromAddress = process.env.EMAIL_FROM || 'onboarding@resend.dev'
    const { data, error } = await resend.emails.send({
      from: `Blacklist Studios <${fromAddress}>`,
      to: recipients,
      subject,
      text,
      html,
    })
    if (error) throw new Error(error.message || JSON.stringify(error))
    return { provider: 'resend', id: data?.id || null }
  }

  if (process.env.EMAIL_SERVER_HOST && process.env.EMAIL_SERVER_USER && process.env.EMAIL_SERVER_PASSWORD) {
    const nodemailer = (await import('nodemailer')).default
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_SERVER_HOST,
      port: parseInt(process.env.EMAIL_SERVER_PORT || '587', 10),
      secure: String(process.env.EMAIL_SERVER_SECURE || 'false') === 'true',
      auth: {
        user: process.env.EMAIL_SERVER_USER,
        pass: process.env.EMAIL_SERVER_PASSWORD,
      },
    })
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_SERVER_USER,
      to: recipients,
      subject,
      text,
      html,
    })
    return { provider: 'smtp' }
  }

  throw new Error('Email is not configured. Set RESEND_API_KEY or SMTP variables.')
}

async function claimEmail(donationId, type) {
  const isReceipt = type === 'receipt'
  const sentField = isReceipt ? 'receiptEmailSentAt' : 'orderEmailSentAt'
  const sendingField = isReceipt ? 'receiptEmailSending' : 'orderEmailSending'
  const query = {
    _id: donationId,
    [sentField]: null,
    [sendingField]: { $ne: true },
  }
  if (isReceipt) query.status = 'completed'
  return Donation.findOneAndUpdate(
    query,
    { $set: { [sendingField]: true } },
    { new: true }
  )
}

async function finishEmail(donationId, type, error = null) {
  const isReceipt = type === 'receipt'
  const sentField = isReceipt ? 'receiptEmailSentAt' : 'orderEmailSentAt'
  const sendingField = isReceipt ? 'receiptEmailSending' : 'orderEmailSending'
  if (error) {
    await Donation.findByIdAndUpdate(donationId, {
      $set: { emailLastError: String(error.message || error).slice(0, 500), [sendingField]: false },
    })
    return
  }
  await Donation.findByIdAndUpdate(donationId, {
    $set: { [sentField]: new Date(), [sendingField]: false, emailLastError: '' },
  })
}

async function getAdminOrderNotificationRecipients() {
  const settings = await DonationNotificationSettings.findOne({ key: 'gifts' }).lean()
  // If the owner has not saved a dashboard setting yet, use the server-side
  // owner/notification email(s) as a safe initial default. An explicitly
  // saved blank list disables alerts and therefore takes precedence over env.
  const configured = settings
    ? (Array.isArray(settings.emails) && settings.emails.length ? settings.emails : [settings.email])
    : String(process.env.DONATION_NOTIFICATION_EMAILS || process.env.DONATION_NOTIFICATION_EMAIL || process.env.OWNER_EMAIL || '').split(/[\s,;]+/)
  return [...new Set(configured.map(email => String(email || '').trim().toLowerCase()).filter(Boolean))]
}

export async function sendDonationAdminOrderNotification(donationOrId) {
  const donationId = donationOrId?._id || donationOrId
  if (!donationId) return { skipped: true, reason: 'missing-donation-id' }

  const recipients = await getAdminOrderNotificationRecipients()
  if (!recipients.length) return { skipped: true, reason: 'notification-email-not-configured' }

  const donation = await Donation.findOneAndUpdate(
    {
      _id: donationId,
      adminOrderNotificationSentAt: null,
      adminOrderNotificationSending: { $ne: true },
    },
    { $set: { adminOrderNotificationSending: true } },
    { new: true }
  )
  if (!donation) return { skipped: true, reason: 'already-sent-or-claimed' }

  try {
    const info = details(donation)
    const isCashApp = donation.provider === 'cashapp'
    const paymentState = isCashApp
      ? 'Cash App order created — payment is still awaiting the required screenshot.'
      : 'PayMongo checkout created — payment is still pending provider confirmation.'
    const subject = `New gift order ${info.orderCode} — ${info.artistName}`
    const adminLink = `${siteOrigin()}/admin`
    const text = [
      'A new Blacklist Studios gift order was created.',
      '',
      `Order code: ${info.orderCode}`,
      `Buyer: ${info.buyerName} (${info.buyerEmail})`,
      `Recipient / artist: ${info.artistName}`,
      `Gift / product: ${info.label}`,
      `Amount: ${formatUSD(info.amountUsd)} · ${formatPHP(info.amountPhp)}`,
      `Payment method: ${info.paymentMethod}`,
      `Created: ${formatDate(info.createdAt)}`,
      '',
      paymentState,
      info.message ? `Message: ${info.message}` : 'Message: none',
      '',
      `Open Admin → Gifts: ${adminLink}`,
      '',
      'This alert is for the owner/super-admin. It is not a receipt and does not mean payment has been received.',
    ].join('\n')
    const body = `
      <div style="border:2px solid #c9a84c;background:#fff8e1;color:#5c4812;padding:14px 15px;font-weight:700;margin:20px 0;line-height:1.5">
        ${escapeHtml(paymentState)}
      </div>
      <table role="presentation" style="width:100%;border-collapse:collapse">${rowsHtml(receiptRows(info))}</table>
      ${info.message ? `<div style="border-left:4px solid #c9a84c;background:#f7f4ed;padding:13px 15px;margin-top:18px;color:#4c4942;font-size:13px;line-height:1.6"><strong>Buyer message:</strong><br>${escapeHtml(info.message)}</div>` : ''}
      <p style="text-align:center;margin:25px 0 8px"><a href="${escapeHtml(adminLink)}" style="display:inline-block;background:#0a0a0a;color:#c9a84c;text-decoration:none;padding:13px 20px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;font-size:12px">Open Admin Gifts</a></p>
    `
    const html = baseEmail({
      eyebrow: 'Owner notification',
      title: `New gift order ${info.orderCode}`,
      intro: `A supporter has started a gift order for ${info.artistName}. Review the order in the Admin Gifts dashboard.`,
      body,
      footer: 'This owner alert confirms that an order record was created. It is not an official receipt and does not confirm that money was received.',
    })
    const result = await sendEmail({ to: recipients, subject, text, html })
    await Donation.findByIdAndUpdate(donation._id, {
      $set: {
        adminOrderNotificationSentAt: new Date(),
        adminOrderNotificationSending: false,
        adminOrderNotificationLastError: '',
      },
    })
    return { sent: true, ...result }
  } catch (error) {
    await Donation.findByIdAndUpdate(donation._id, {
      $set: {
        adminOrderNotificationSending: false,
        adminOrderNotificationLastError: String(error.message || error).slice(0, 500),
      },
    })
    throw error
  }
}

export async function sendDonationAdminCashAppCompletionNotification(donationOrId) {
  const donationId = donationOrId?._id || donationOrId
  if (!donationId) return { skipped: true, reason: 'missing-donation-id' }

  const recipients = await getAdminOrderNotificationRecipients()
  if (!recipients.length) return { skipped: true, reason: 'notification-email-not-configured' }

  const donation = await Donation.findOneAndUpdate(
    {
      _id: donationId,
      provider: 'cashapp',
      status: 'completed',
      cashAppReviewStatus: 'approved',
      cashAppSubmittedAt: { $ne: null },
      $or: [
        { cashAppProofPublicId: { $nin: ['', null] } },
        { cashAppProofUrl: { $nin: ['', null] } },
      ],
      adminCompletionNotificationSentAt: null,
      adminCompletionNotificationSending: { $ne: true },
    },
    { $set: { adminCompletionNotificationSending: true } },
    { new: true }
  )
  if (!donation) return { skipped: true, reason: 'not-completed-or-already-sent' }

  try {
    const info = details(donation)
    const adminLink = `${siteOrigin()}/admin`
    const submittedAt = formatDate(donation.cashAppSubmittedAt || donation.paidAt || new Date())
    const subject = `Cash App payment completed ${info.orderCode} — ${info.artistName}`
    const text = [
      'A Cash App gift order has been completed.',
      '',
      `Order code: ${info.orderCode}`,
      `Buyer: ${info.buyerName} (${info.buyerEmail})`,
      `Recipient / artist: ${info.artistName}`,
      `Gift / product: ${info.label}`,
      `Amount: ${formatUSD(info.amountUsd)} · ${formatPHP(info.amountPhp)}`,
      `Screenshot submitted: ${submittedAt}`,
      info.message ? `Message: ${info.message}` : 'Message: none',
      '',
      `Open Admin → Gifts: ${adminLink}`,
      '',
      'The buyer screenshot submission automatically completed this Cash App order. The official buyer receipt was sent separately when available.',
    ].join('\n')
    const body = `
      <div style="border:2px solid #1f9d55;background:#f0fff5;color:#176b38;padding:14px 15px;font-weight:700;margin:20px 0;line-height:1.5">
        Cash App screenshot submitted — order automatically completed.
      </div>
      <table role="presentation" style="width:100%;border-collapse:collapse">${rowsHtml(receiptRows(info))}</table>
      <div style="background:#f7f4ed;border-left:4px solid #00d64f;padding:13px 15px;margin-top:18px;color:#4c4942;font-size:13px;line-height:1.6">
        <strong>Screenshot submitted:</strong> ${escapeHtml(submittedAt)}
      </div>
      ${info.message ? `<div style="border-left:4px solid #c9a84c;background:#f7f4ed;padding:13px 15px;margin-top:12px;color:#4c4942;font-size:13px;line-height:1.6"><strong>Buyer message:</strong><br>${escapeHtml(info.message)}</div>` : ''}
      <p style="text-align:center;margin:25px 0 8px"><a href="${escapeHtml(adminLink)}" style="display:inline-block;background:#0a0a0a;color:#c9a84c;text-decoration:none;padding:13px 20px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;font-size:12px">Open Admin Gifts</a></p>
    `
    const html = baseEmail({
      eyebrow: 'Cash App completed',
      title: `Payment completed ${info.orderCode}`,
      intro: `The buyer submitted the required Cash App screenshot for support to ${info.artistName}.`,
      body,
      footer: 'This owner notification confirms that the Cash App order is marked completed after screenshot submission. It is separate from the buyer receipt email.',
    })
    const result = await sendEmail({ to: recipients, subject, text, html })
    await Donation.findByIdAndUpdate(donation._id, {
      $set: {
        adminCompletionNotificationSentAt: new Date(),
        adminCompletionNotificationSending: false,
        adminCompletionNotificationLastError: '',
      },
    })
    return { sent: true, ...result }
  } catch (error) {
    await Donation.findByIdAndUpdate(donation._id, {
      $set: {
        adminCompletionNotificationSending: false,
        adminCompletionNotificationLastError: String(error.message || error).slice(0, 500),
      },
    })
    throw error
  }
}

export async function sendDonationOrderEmail(donationOrId) {
  const donationId = donationOrId?._id || donationOrId
  if (!donationId) return { skipped: true, reason: 'missing-donation-id' }
  const donation = await claimEmail(donationId, 'order')
  if (!donation) return { skipped: true, reason: 'already-sent-or-claimed' }

  try {
    const info = details(donation)
    const isCashApp = donation.provider === 'cashapp'
    const checkoutLink = donation.checkoutUrl || ''
    const historyLink = `${siteOrigin()}/support/history`
    const paymentInstructions = isCashApp
      ? `Pay ${formatUSD(info.amountUsd)} (${formatPHP(info.amountPhp)}) to Cash App recipient $goaskalice2000. Include ${info.orderCode} in the Cash App note, then return to the order and submit your screenshot.`
      : 'Continue to the secure PayMongo checkout using the payment link below. Your official receipt will be emailed after PayMongo confirms the payment.'
    const subject = `Your Blacklist Studios order ${info.orderCode}`
    const text = [
      `Hello ${info.buyerName},`,
      '',
      `Your order ${info.orderCode} has been created.`,
      `Gift / product: ${info.label}`,
      `Amount: ${formatUSD(info.amountUsd)} · ${formatPHP(info.amountPhp)}`,
      `Payment method: ${info.paymentMethod}`,
      '',
      paymentInstructions,
      checkoutLink ? `Secure checkout: ${checkoutLink}` : `Cash App: ${CASH_APP_URL}`,
      '',
      `View private order history: ${historyLink}`,
      '',
      'This email confirms the order code, not receipt of payment. A separate official receipt is sent after payment is confirmed.',
    ].join('\n')
    const body = `
      <p style="background:#0a0a0a;color:#fff;border:1px solid #c9a84c;text-align:center;padding:16px;margin:22px 0">
        <span style="display:block;color:#c9a84c;font-size:10px;letter-spacing:.2em;text-transform:uppercase">Order Code</span>
        <strong style="display:block;font-family:monospace;font-size:30px;letter-spacing:.12em;margin-top:5px">${escapeHtml(info.orderCode)}</strong>
      </p>
      <table role="presentation" style="width:100%;border-collapse:collapse">${rowsHtml(receiptRows(info))}</table>
      <div style="background:#f7f4ed;border-left:4px solid #c9a84c;padding:14px;margin-top:20px;color:#4c4942;font-size:13px;line-height:1.6">
        <strong>Next step:</strong> ${escapeHtml(paymentInstructions)}
      </div>
      ${checkoutLink ? `<p style="text-align:center;margin:24px 0"><a href="${escapeHtml(checkoutLink)}" style="display:inline-block;background:#c9a84c;color:#0a0a0a;text-decoration:none;padding:13px 20px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;font-size:12px">Continue to secure checkout</a></p>` : `<p style="text-align:center;margin:24px 0"><a href="${CASH_APP_URL}" style="display:inline-block;background:#00d64f;color:#000;text-decoration:none;padding:13px 20px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;font-size:12px">Open Cash App</a></p>`}
      <p style="font-size:12px"><a href="${escapeHtml(historyLink)}" style="color:#80651d">View private order history</a></p>
    `
    const html = baseEmail({
      eyebrow: 'Order confirmation',
      title: `Your order code is ${info.orderCode}`,
      intro: `Hello ${info.buyerName}. Keep this email while you complete your ${info.paymentMethod} payment.`,
      body,
      footer: 'This message confirms that your order was created. It is not confirmation that money was received. The official receipt is sent after the payment is confirmed or approved.',
    })
    const result = await sendEmail({ to: info.buyerEmail, subject, text, html })
    await finishEmail(donation._id, 'order')
    return { sent: true, ...result }
  } catch (error) {
    await finishEmail(donation._id, 'order', error)
    throw error
  }
}

export async function sendDonationReceiptEmail(donationOrId) {
  const donationId = donationOrId?._id || donationOrId
  if (!donationId) return { skipped: true, reason: 'missing-donation-id' }
  const donation = await claimEmail(donationId, 'receipt')
  if (!donation) return { skipped: true, reason: 'not-completed-or-already-sent' }

  try {
    const info = details(donation)
    const historyLink = `${siteOrigin()}/support/history`
    const receiptLink = `${siteOrigin()}/support/history`
    const subject = `Official receipt ${info.orderCode} — Blacklist Studios`
    const proofRows = receiptRows(info)
    const text = [
      `Hello ${info.buyerName},`,
      '',
      'Payment received — official receipt',
      `Order code: ${info.orderCode}`,
      `Gift / product: ${info.label}`,
      `Amount: ${formatUSD(info.amountUsd)} · ${formatPHP(info.amountPhp)}`,
      `Payment method: ${info.paymentMethod}`,
      `Reference: ${info.reference}`,
      `Paid at: ${formatDate(info.paidAt || new Date())}`,
      '',
      `Open your private receipt/history: ${receiptLink}`,
      '',
      'Thank you for supporting Blacklist Studios.',
    ].filter(Boolean).join('\n')
    const body = `
      <div style="border:2px solid #1f9d55;background:#f0fff5;color:#176b38;padding:13px 15px;font-weight:700;margin:20px 0">Payment received — this order is marked completed.</div>
      <table role="presentation" style="width:100%;border-collapse:collapse">${rowsHtml(proofRows)}</table>
      <div style="display:flex;justify-content:space-between;align-items:baseline;border-top:2px solid #0a0a0a;margin-top:20px;padding-top:16px">
        <span style="color:#8a8474;font-size:11px;letter-spacing:.12em;text-transform:uppercase;font-weight:700">Total paid</span>
        <strong style="font-size:24px;color:#0a0a0a">${escapeHtml(formatUSD(info.amountUsd))} · ${escapeHtml(formatPHP(info.amountPhp))}</strong>
      </div>
      ${info.message ? `<p style="margin-top:18px;color:#4c4942;font-size:13px"><strong>Message:</strong> ${escapeHtml(info.message)}</p>` : ''}
      <p style="text-align:center;margin:26px 0 8px"><a href="${escapeHtml(historyLink)}" style="display:inline-block;background:#0a0a0a;color:#c9a84c;text-decoration:none;padding:13px 20px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;font-size:12px">View private receipt history</a></p>
    `
    const html = baseEmail({
      eyebrow: 'Official receipt',
      title: 'Payment received',
      intro: `Hello ${info.buyerName}. Blacklist Studios has received and recorded your payment for order ${info.orderCode}.`,
      body,
      footer: 'This is a computer-generated official receipt. Keep this email for your records and quote the Order Code for TikTok Live verification.',
    })
    const result = await sendEmail({ to: info.buyerEmail, subject, text, html })
    await finishEmail(donation._id, 'receipt')
    return { sent: true, ...result }
  } catch (error) {
    await finishEmail(donation._id, 'receipt', error)
    throw error
  }
}
