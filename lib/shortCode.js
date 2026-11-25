// Human-friendly order code generator for TikTok live chat verification.
// Format: BLS-XXXXXX (6-char uppercase alphanumeric).
// Ambiguous characters (0/O, 1/I/L) are excluded so codes are easy to read aloud.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const CODE_LEN = 6

export function generateShortCode() {
  let out = ''
  for (let i = 0; i < CODE_LEN; i++) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
  }
  return 'BLS-' + out
}

// Try to save a donation with a unique shortCode; retry a few times on collision.
// (MongoDB unique-index collision is extremely unlikely with 6 chars from 32 = ~1B codes,
// but we retry defensively.)
export async function assignUniqueShortCode(donation) {
  for (let attempt = 0; attempt < 5; attempt++) {
    donation.shortCode = generateShortCode()
    try {
      await donation.save()
      return donation.shortCode
    } catch (e) {
      // E11000 = duplicate key — retry with new code
      if (e && e.code === 11000) continue
      throw e
    }
  }
  // Last resort: append timestamp tail so we never fail
  donation.shortCode = 'BLS-' + Date.now().toString(36).toUpperCase().slice(-6)
  await donation.save()
  return donation.shortCode
}
