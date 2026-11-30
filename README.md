<div align="center">

![Blacklist Studio](./public/bl/blacklist-studio-logo.png)

# Blacklist Studios

**Elite infrastructure for artists who choose to leave their mark.**

*Live · Create · Perform · Inspire*

[![Next.js](https://img.shields.io/badge/Next.js-14.2.5-black?logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)](https://react.dev/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb)](https://www.mongodb.com/atlas)
[![PayMongo](https://img.shields.io/badge/PayMongo-Payments-3B82F6)](https://paymongo.com)
[![PayPal](https://img.shields.io/badge/PayPal-Payments-0070BA?logo=paypal)](https://www.paypal.com)
[![Cloudinary](https://img.shields.io/badge/Cloudinary-Media-3448C5?logo=cloudinary)](https://cloudinary.com)

</div>

---

## ✨ About

**Blacklist Studios** is a cinematic, full-stack entertainment platform built to support artists, showcase music, and connect fans with the roster. Fans can stream music, watch artist videos, send digital gifts, purchase virtual products, and contact the team in a fast, mobile-optimized experience.

The platform is operated by **DLE Entertainment** and created by **Samuel Barrientos**.

---

## 🎬 Features

- 🎵 **Music Player** — Spotify-style persistent player with genres, album grouping, shuffle/repeat, gapless playback, and downloads for signed-in users
- 🎤 **Artist Roster** — Cinematic talent carousel with artist videos, bios, group/solo filters, and search
- 🎁 **Fan Gifts and Products** — Support artists and purchase virtual TikTok Live gifts through PayMongo, PayPal, or Cash App
- 💳 **PayMongo Checkout** — Supports GCash, Maya, GrabPay, cards, online banking, QR Ph, and other PayMongo payment methods
- 🅿️ **PayPal Checkout** — PayPal order creation, capture, webhook confirmation, and reconciliation
- 📱 **Cash App Screenshot Flow** — Authenticated buyers receive an order code, pay externally, and submit only a payment screenshot
- ✅ **Automatic Cash App Completion** — Cash App orders are automatically approved and completed when the screenshot is submitted; opening Cash App or creating the order does not complete payment
- 🧾 **Official Receipts** — Receipts are sent after PayMongo/PayPal confirmation or after Cash App screenshot submission
- ✉️ **Transactional Email** — Resend-first delivery with SMTP fallback and duplicate-send protection for webhook retries
- 🎞️ **Announcement Popups** — Admin-scheduled announcements with fireworks/balloon effects and mobile optimization
- 🎨 **Cinematic Design System** — Gold/black palette, responsive layouts, smooth animations, and the supplied Blacklist Studio logo
- 🌓 **Dark / Light Theme** — Cinematic pages stay dark while utility pages respect the selected theme
- 🔐 **Google Sign-In** — Secure OAuth authentication, JWT sessions, and granular admin permissions
- ☁️ **Cloudinary Media** — Auto-optimized images, audio, video, and authenticated Cash App proof screenshots
- 📱 **Mobile First** — Fully responsive, touch-friendly carousels and controls
- ⚡ **Cached Public Data** — Music, artists, genres, and other public content use cache-friendly API responses

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | [Next.js 14](https://nextjs.org/) App Router |
| **Frontend** | React 18, Tailwind CSS, Framer Motion |
| **Database** | [MongoDB Atlas](https://www.mongodb.com/atlas) with Mongoose ODM |
| **Authentication** | [NextAuth.js](https://next-auth.js.org/) with Google OAuth and JWT sessions |
| **Payments** | [PayMongo](https://paymongo.com/), [PayPal](https://www.paypal.com/), Cash App manual screenshot flow |
| **Media** | [Cloudinary](https://cloudinary.com) for images, audio, and video |
| **Email** | [Resend](https://resend.com/) first, Nodemailer SMTP fallback |
| **Deployment** | [Vercel](https://vercel.com) |

---

## 📸 Pages and Routes

| Route | Purpose |
|---|---|
| `/` | Homepage — hero, roster, music CTA, and contact panel |
| `/about` | Blacklist Studios story and team |
| `/artists` | Full artist roster with videos and gifts |
| `/music` | Music library — browse by genre/album, stream, and download |
| `/support` | Gifts and virtual product purchases |
| `/support/history` | Private buyer order history and official receipts |
| `/contact` | Contact form; Google sign-in required to send |
| `/faq` | Frequently asked questions |
| `/login` | Google sign-in page |
| `/admin` | Admin dashboard for music, artists, genres, gifts, announcements, and analytics |
| `/terms` · `/privacy` | Legal pages |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js 18.17+**
- **npm**, **pnpm**, or **yarn**
- A **MongoDB Atlas** cluster
- A **Google OAuth** client ID and secret
- A **Cloudinary** account for production uploads
- A **PayMongo** account for PayMongo payments
- A **PayPal developer/business** account if PayPal is enabled
- A **Resend** account with a verified sending domain, or Gmail SMTP with an App Password

### Installation

```bash
# 1. Clone the repository
git clone <repo-url>
cd dle-entertainment

# 2. Install dependencies
npm ci --legacy-peer-deps

# 3. Set up environment variables
cp .env.example .env.local
# Fill in .env.local with your keys.

# 4. Run the development server
npm run dev
```

The site runs at [http://localhost:3000](http://localhost:3000).

### Production Build

```bash
npm run build
npm start
```

---

## ⚙️ Environment Variables

Copy `.env.example` to `.env.local` and configure the variables required for the services you use.

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB Atlas connection string |
| `NEXTAUTH_URL` | Site URL used by NextAuth |
| `NEXT_PUBLIC_SITE_URL` | Public URL used in email and receipt links |
| `NEXTAUTH_SECRET` | Random secret for JWT signing |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `OWNER_EMAIL` | Primary owner's Google email |
| `PAYMONGO_SECRET_KEY` | PayMongo server secret key |
| `PAYMONGO_PUBLIC_KEY` | PayMongo public key |
| `PAYMONGO_WEBHOOK_SECRET` | PayMongo webhook signing secret |
| `NEXT_PUBLIC_PAYPAL_CLIENT_ID` | PayPal browser client ID |
| `PAYPAL_CLIENT_SECRET` | PayPal server secret |
| `PAYPAL_WEBHOOK_ID` | PayPal webhook ID |
| `PAYPAL_ENVIRONMENT` | `sandbox` or `live` |
| `CLOUDINARY_URL` | Cloudinary connection string for uploads |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name exposed to the browser |
| `RESEND_API_KEY` | Resend API key; Resend takes priority when set |
| `EMAIL_FROM` | Verified sender address for Resend or SMTP |
| `CONTACT_EMAIL` | Contact-form destination |
| `EMAIL_SERVER_HOST` | SMTP host when Resend is not used |
| `EMAIL_SERVER_PORT` | SMTP port, normally `587` |
| `EMAIL_SERVER_USER` | SMTP username |
| `EMAIL_SERVER_PASSWORD` | SMTP password or Gmail App Password |
| `EMAIL_SERVER_SECURE` | Set to `true` for SMTPS; normally `false` with port 587 |

> ⚠️ **Never commit `.env.local` or any secrets to version control.**

---

## ✉️ Email Configuration

The site sends order confirmations and official receipts from server-only code in `lib/email.js`.

### Resend

Resend is used first when `RESEND_API_KEY` is present.

- Verify `dle-entertainment.com` in the Resend dashboard.
- Add the DNS records Resend provides.
- Set `EMAIL_FROM` to an address on the verified domain, for example:

```env
RESEND_API_KEY=re_your_key_here
EMAIL_FROM=receipts@dle-entertainment.com
```

`onboarding@resend.dev` is a Resend test sender. In test mode, Resend may only deliver to the email address associated with the Resend account. Use a verified domain sender to deliver receipts to other buyers.

### Gmail SMTP fallback

If using Gmail SMTP instead of Resend:

1. Enable 2-Step Verification on the Gmail account.
2. Create a Google App Password.
3. Set the SMTP variables in `.env.local`.
4. Remove or unset `RESEND_API_KEY`, because Resend takes priority when both providers are configured.

---

## 💳 Payment and Receipt Flows

### PayMongo and PayPal

1. Buyer signs in and creates a purchase.
2. The site sends the buyer an order-code confirmation.
3. The buyer completes checkout with PayMongo or PayPal.
4. A provider webhook or reconciliation confirms the payment.
5. The donation is marked completed and the official receipt email is sent.

Pending, failed, rejected, refunded, or merely attempted payments are not treated as received money.

### Cash App

1. Buyer signs in and creates a Cash App order.
2. The site displays a unique order code and Cash App payment instructions.
3. Creating the order or opening Cash App does **not** send an email and does **not** complete the payment.
4. Buyer submits only a JPG, PNG, or WebP payment screenshot.
5. Screenshot submission automatically approves and completes the order.
6. The official receipt email is sent after the screenshot submission.

Cash App proof files are stored through Cloudinary with authenticated delivery in production. Local development uses the local upload fallback.

---

## 📁 Project Structure

```
dle-entertainment/
├── app/                      # Next.js App Router pages and API routes
│   ├── admin/                # Admin dashboard
│   ├── api/
│   │   ├── auth/             # NextAuth handlers
│   │   ├── contact/
│   │   ├── donations/        # PayMongo, PayPal, Cash App, receipts, history
│   │   ├── paypal/
│   │   ├── upload/
│   │   └── webhooks/         # Payment provider webhooks
│   ├── artists/
│   ├── contact/
│   ├── faq/
│   ├── login/
│   ├── music/
│   ├── privacy/
│   ├── support/
│   ├── terms/
│   └── page.js               # Homepage
├── components/               # React UI components
├── lib/                      # Server/client utilities
│   ├── auth.js
│   ├── cloudinary.js
│   ├── currency.js
│   ├── email.js               # Transactional email helpers
│   ├── paypal.js
│   └── shortCode.js
├── models/                   # Mongoose schemas
│   ├── Donation.js
│   ├── Artist.js
│   ├── Music.js
│   ├── Genre.js
│   ├── Announcement.js
│   └── Admin.js
├── public/
│   ├── bl/                    # Blacklist Studio logo variants and icons
│   └── ...                    # Images, video, audio, and textures
├── next.config.js
├── tailwind.config.js
├── package.json
└── README.md
```

---

## 🎨 Design System

| Token | Value | Use |
|---|---|---|
| Gold | `#C9A84C` | Accent, buttons, highlights |
| Gold Dark | `#A8893A` | Hover states and gradients |
| Gold Light | `#E6C76A` | Bright accents |
| Dark | `#0A0A0A` | Cinematic page backgrounds |
| Dark Light | `#141414` | Cards and panels |
| Dark Card | `#1A1A1A` | Elevated surfaces |
| Ivory (light mode) | `#F7F3EB` | Light-mode background |

**Typography**

- **Display** — Oswald, uppercase headings
- **Body** — Inter
- **Script** — Pinyon Script for cursive accents
- **About page** — Montserrat

---

## 👤 Roles and Permissions

| Role | Permissions |
|---|---|
| **Primary Owner** | Full access, identified by `OWNER_EMAIL` |
| **Co-Owner / Super Admin** | Music, artists, gifts, analytics, announcements, and admin management |
| **Admin** | Granular per-module access such as music, artists, gifts, analytics, or announcements |

---

## 🔒 Security

- Google OAuth 2.0 authentication
- JWT sessions with signed secrets
- Payment-provider webhook verification
- Authenticated ownership checks for private orders and receipts
- Authenticated delivery for production Cash App proof screenshots
- TLS/SSL through Vercel
- Input sanitization and ObjectId validation on API routes
- Server-only email provider credentials
- Database connection circuit breaker and safe error handling
- No hardcoded secrets in source

---

## 📱 Performance

- Cache-friendly public API responses
- Cloudinary `f_auto,q_auto` image delivery
- Lazy-loaded below-the-fold images with explicit dimensions
- Responsive desktop/mobile hero video variants
- Audio preloading for gapless playback
- DNS preconnect to external services
- Responsive mobile-first controls

---

## 📄 License

All rights reserved © **DLE Entertainment**.

This project and its contents are proprietary. Unauthorized copying, distribution, or commercial use is prohibited.

---

<div align="center">

**Redefining The Vision**

*Live · Create · Perform · Inspire*

Created by **Samuel Barrientos** · DLE Entertainment

</div>
