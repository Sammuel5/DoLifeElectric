import mongoose from 'mongoose'

const DonationNotificationSettingsSchema = new mongoose.Schema({
  key: { type: String, default: 'gifts', unique: true, index: true },
  // `email` is retained for backward compatibility with the first single-
  // recipient version. New settings use `emails` for multiple recipients.
  email: { type: String, default: '', trim: true, lowercase: true },
  emails: { type: [String], default: [] },
  updatedBy: { type: String, default: '' },
}, { timestamps: true })

const ExistingSettings = mongoose.models.DonationNotificationSettings

// Next.js development/HMR can keep the original model in memory after the
// schema gains the multi-recipient field. Add it to the existing model so a
// newly added email is not silently discarded until the server restarts.
if (ExistingSettings && !ExistingSettings.schema.path('emails')) {
  ExistingSettings.schema.add({ emails: { type: [String], default: [] } })
}

export default ExistingSettings || mongoose.model('DonationNotificationSettings', DonationNotificationSettingsSchema)
