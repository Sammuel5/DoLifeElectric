import { NextResponse } from 'next/server'
import { requireSuperAdmin } from '@/lib/auth'
import dbConnect from '@/lib/dbConnect'
import DonationNotificationSettings from '@/models/DonationNotificationSettings'

export const dynamic = 'force-dynamic'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_RECIPIENTS = 10

function splitEmails(value) {
  if (Array.isArray(value)) return value
  return String(value || '').split(/[\s,;]+/)
}

function environmentEmails() {
  return splitEmails(process.env.DONATION_NOTIFICATION_EMAILS || process.env.DONATION_NOTIFICATION_EMAIL || process.env.OWNER_EMAIL)
    .map(email => String(email || '').trim().toLowerCase())
    .filter(Boolean)
}

function normalizeEmails(value) {
  return [...new Set(splitEmails(value).map(email => String(email || '').trim().toLowerCase()).filter(Boolean))]
}

function validateEmails(emails) {
  if (emails.length > MAX_RECIPIENTS) return `You can add up to ${MAX_RECIPIENTS} notification emails.`
  const invalid = emails.find(email => !EMAIL_PATTERN.test(email) || email.length > 254)
  if (invalid) return `"${invalid}" is not a valid email address.`
  return ''
}

function storedEmails(settings) {
  if (Array.isArray(settings?.emails) && settings.emails.length) return normalizeEmails(settings.emails)
  if (settings?.email) return normalizeEmails(settings.email)
  return []
}

// GET /api/donations/notification-settings — owner/super-admin only
export async function GET() {
  try {
    const auth = await requireSuperAdmin()
    if (!auth.allowed) return auth.error
    await dbConnect()

    const settings = await DonationNotificationSettings.findOne({ key: 'gifts' }).lean()
    const emails = settings ? storedEmails(settings) : environmentEmails()
    return NextResponse.json({
      email: emails[0] || '',
      emails,
      configured: emails.length > 0,
    })
  } catch (error) {
    console.error('[donation notification settings GET] error:', error)
    return NextResponse.json({ error: error.message || 'Could not load notification settings' }, { status: 500 })
  }
}

// PATCH /api/donations/notification-settings — owner/super-admin only
export async function PATCH(req) {
  try {
    const auth = await requireSuperAdmin()
    if (!auth.allowed) return auth.error

    const body = await req.json().catch(() => ({}))
    // Accept both the new `emails` array and the legacy single `email` field.
    const emails = normalizeEmails(body.emails !== undefined ? body.emails : body.email)
    const validationError = validateEmails(emails)
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 })
    }

    await dbConnect()
    const settings = await DonationNotificationSettings.findOneAndUpdate(
      { key: 'gifts' },
      {
        $set: {
          emails,
          // Keep the first address in the legacy field for old code/data.
          email: emails[0] || '',
          updatedBy: auth.session.user.email || '',
        },
        $setOnInsert: { key: 'gifts' },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean()

    const savedEmails = storedEmails(settings)
    return NextResponse.json({
      email: savedEmails[0] || '',
      emails: savedEmails,
      configured: savedEmails.length > 0,
    })
  } catch (error) {
    console.error('[donation notification settings PATCH] error:', error)
    return NextResponse.json({ error: error.message || 'Could not save notification settings' }, { status: 500 })
  }
}
