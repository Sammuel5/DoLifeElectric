'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import {
  BadgeCheck,
  ChevronDown,
  CreditCard,
  Download,
  HelpCircle,
  Mail,
  MessageCircle,
  ReceiptText,
  ShieldCheck,
  Smartphone,
} from 'lucide-react'

const faqs = [
  {
    category: 'Getting started',
    icon: HelpCircle,
    q: 'How do I support an artist or buy a gift?',
    a: 'Open the Support page, choose a gift or virtual product, sign in with Google, and select your payment method. PayMongo and PayPal take you through secure checkout. Cash App shows an order code and payment instructions before you submit your screenshot.',
  },
  {
    category: 'Account',
    icon: ShieldCheck,
    q: 'Do I need to sign in before purchasing?',
    a: 'Yes. Google sign-in connects the order to your private account, protects your receipt history, and helps prevent unauthorized or fraudulent purchases. Your payment credentials are handled by the payment provider, not stored on this site.',
  },
  {
    category: 'Payments',
    icon: CreditCard,
    q: 'What payment methods are available?',
    a: 'PayMongo supports available Philippine payment methods such as GCash, Maya, GrabPay, cards, QR Ph, online banking, and other methods shown at checkout. PayPal is also available when enabled. Cash App is handled as a manual screenshot-based payment option.',
  },
  {
    category: 'Payments',
    icon: BadgeCheck,
    q: 'When is my payment considered received?',
    a: 'PayMongo and PayPal payments are considered received only after the provider confirms the payment. A pending, failed, rejected, refunded, or merely attempted payment is not treated as received money.',
  },
  {
    category: 'Cash App',
    icon: Smartphone,
    q: 'How does Cash App payment work?',
    a: 'Create a Cash App order to receive your unique order code, then pay the displayed amount to the Cash App recipient. Creating the order or opening Cash App does not send an email and does not complete the payment. When you are finished, submit the required payment screenshot.',
  },
  {
    category: 'Cash App',
    icon: ReceiptText,
    q: 'What do I need to submit for Cash App proof?',
    a: 'Only the payment screenshot is required. No transaction ID or payer-name form is needed. Upload a clear JPG, PNG, or WebP screenshot no larger than 8 MB.',
  },
  {
    category: 'Cash App',
    icon: BadgeCheck,
    q: 'What happens after I submit my Cash App screenshot?',
    a: 'The order is automatically approved and marked completed immediately after the screenshot is stored. The official receipt email is sent after submission. If email delivery is temporarily unavailable, you can still open the receipt from your private order history.',
  },
  {
    category: 'Orders & receipts',
    icon: ReceiptText,
    q: 'Where can I find my order code and official receipt?',
    a: 'Your order code is shown during checkout and is used to identify your purchase. After a confirmed or automatically completed payment, sign in and open Gift History to view your private order records and reopen the official receipt.',
  },
  {
    category: 'Orders & receipts',
    icon: Mail,
    q: 'Why did I not receive my receipt email?',
    a: 'Check your spam, promotions, and updates folders first. Receipts are sent to the email address connected to the Google account that created the order. If the order is completed but the email is missing, open Gift History to view the receipt and contact support with your order code.',
  },
  {
    category: 'Music',
    icon: Download,
    q: 'How do I download music?',
    a: 'Streaming and previews are free. To download a track, open the Music page, sign in with Google, and use the Download control. Downloads are for personal, non-commercial use only.',
  },
  {
    category: 'Getting started',
    icon: MessageCircle,
    q: 'Can I audition or join Blacklist Studios?',
    a: 'We review submissions periodically. Send your portfolio, experience, and contact details through the Contact page so the team can review your submission when opportunities are available.',
  },
  {
    category: 'Payments',
    icon: ShieldCheck,
    q: 'Can I request a refund?',
    a: 'Gifts are generally non-refundable because they represent voluntary fan support. If you believe a payment was made in error or there is a confirmed technical issue, contact us at info@dle-entertainment.com with your order code and receipt so the team can review it.',
  },
]

const categories = ['All', ...new Set(faqs.map(faq => faq.category))]

export default function FAQClient() {
  const [activeCategory, setActiveCategory] = useState('All')
  const [openId, setOpenId] = useState(0)

  const visibleFaqs = useMemo(() => (
    activeCategory === 'All'
      ? faqs
      : faqs.filter(faq => faq.category === activeCategory)
  ), [activeCategory])

  const selectCategory = category => {
    setActiveCategory(category)
    setOpenId(0)
  }

  return (
    <main
      className="relative flex-1 min-w-0 overflow-x-hidden overflow-y-visible cinematic-dark"
      style={{
        minHeight: 'calc(100dvh - var(--nav-h))',
        overflowWrap: 'anywhere',
        background: 'radial-gradient(ellipse at 50% 0%, rgba(201,168,76,0.15) 0%, rgba(0,0,0,0) 42%), #080706',
      }}
    >
      <div aria-hidden="true" className="absolute inset-0 bg-[url('/dark-texture.webp')] bg-cover bg-center opacity-25" />
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_15%_30%,rgba(201,168,76,0.12),transparent_32%),radial-gradient(circle_at_85%_70%,rgba(201,168,76,0.1),transparent_28%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-28 -translate-x-1/2 opacity-[0.035]">
        <img src="/bl/bl-logo.webp" alt="" className="w-[900px] max-w-none" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-24">
        <header className="max-w-4xl mx-auto text-center">
          <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-2 sm:gap-3 border border-gold/35 bg-black/35 px-3 sm:px-4 py-2 rounded-full text-center text-gold text-[9px] sm:text-xs uppercase tracking-[0.22em] sm:tracking-[0.28em] font-semibold">
            <img src="/bl/bl-logo-sm.webp" alt="" className="h-5 w-auto" />
            <span className="min-w-0 break-words">Blacklist Studio · Support desk</span>
          </div>
          <h1 className="font-display font-bold uppercase text-white leading-[0.88] mt-7" style={{ fontSize: 'clamp(50px, 10vw, 112px)', letterSpacing: '0.02em' }}>
            Questions<span className="gold-text">.</span><br />
            <span className="gold-text">Answered.</span>
          </h1>
          <p className="text-white/70 max-w-2xl mx-auto mt-6 text-sm sm:text-base lg:text-lg leading-relaxed">
            Clear answers for gifts, payments, Cash App screenshots, receipts, music, and everything in between.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 mt-7">
            {[
              ['Secure checkout', CreditCard],
              ['Private receipts', ReceiptText],
              ['Screenshot-only Cash App proof', Smartphone],
            ].map(([label, Icon]) => (
              <span key={label} className="inline-flex max-w-full items-center justify-center gap-2 border border-white/10 bg-white/[0.045] px-3 py-2 text-center text-[10px] sm:text-xs uppercase tracking-wider text-white/65 break-words">
                <Icon size={14} className="text-gold" /> {label}
              </span>
            ))}
          </div>
        </header>

        <div className="grid lg:grid-cols-[230px_minmax(0,1fr)] gap-6 lg:gap-10 mt-12 sm:mt-16">
          <aside className="lg:sticky lg:top-[calc(var(--nav-h)+24px)] lg:self-start">
            <div className="border border-white/10 bg-black/35 p-4 sm:p-5">
              <p className="text-gold text-[10px] uppercase tracking-[0.25em] font-semibold mb-3">Browse by topic</p>
              <nav aria-label="FAQ categories" className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible no-scrollbar pb-1 lg:pb-0">
                {categories.map(category => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => selectCategory(category)}
                    className={`flex-shrink-0 text-left px-3 py-2.5 text-[10px] sm:text-xs uppercase tracking-wider font-semibold transition-all ${activeCategory === category ? 'bg-gold text-black shadow-[0_0_18px_rgba(201,168,76,0.22)]' : 'bg-white/[0.04] text-white/60 hover:text-gold hover:bg-white/[0.08]'}`}
                    aria-pressed={activeCategory === category}
                  >
                    {category}
                  </button>
                ))}
              </nav>
            </div>

            <div className="hidden lg:block border border-gold/25 bg-gold/[0.07] p-5 mt-4">
              <MessageCircle size={22} className="text-gold mb-4" />
              <h2 className="font-display text-xl uppercase text-white leading-tight">Need a direct answer?</h2>
              <p className="text-white/55 text-sm leading-relaxed mt-2">Send us your order code or question and the team will help.</p>
              <Link href="/contact" className="inline-flex items-center gap-2 mt-5 text-gold hover:text-white text-xs uppercase tracking-widest font-semibold">
                Contact support <span aria-hidden="true">→</span>
              </Link>
            </div>
          </aside>

          <section aria-labelledby="faq-list-heading" className="min-w-0">
            <div className="flex min-w-0 items-end justify-between gap-4 mb-4">
              <div>
                <p className="text-white/40 text-[10px] uppercase tracking-[0.25em]">Support knowledge base</p>
                <h2 id="faq-list-heading" className="break-words font-display text-2xl sm:text-3xl uppercase text-white mt-1">{activeCategory === 'All' ? 'Everything you need to know' : activeCategory}</h2>
              </div>
              <span className="text-white/35 text-[10px] uppercase tracking-widest whitespace-nowrap">{visibleFaqs.length} answers</span>
            </div>

            <div className="space-y-3">
              {visibleFaqs.map((faq, index) => {
                const Icon = faq.icon
                const isOpen = openId === index
                return (
                  <article key={faq.q} className={`min-w-0 border transition-all duration-300 ${isOpen ? 'border-gold/55 bg-gold/[0.07] shadow-[0_12px_35px_rgba(0,0,0,0.22)]' : 'border-white/10 bg-black/35 hover:border-white/25'}`}>
                    <button
                      type="button"
                      onClick={() => setOpenId(isOpen ? -1 : index)}
                      className="w-full min-w-0 flex items-center gap-3 sm:gap-4 text-left px-3 sm:px-5 py-4 sm:py-5"
                      aria-expanded={isOpen}
                    >
                      <span className={`flex h-9 w-9 sm:h-10 sm:w-10 flex-shrink-0 items-center justify-center border ${isOpen ? 'border-gold/60 bg-gold text-black' : 'border-white/15 bg-white/[0.04] text-gold'}`}>
                        <Icon size={17} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-gold/75 text-[9px] uppercase tracking-[0.2em] font-semibold mb-1">{faq.category}</span>
                        <span className="block break-words font-display uppercase text-white text-sm sm:text-lg leading-snug tracking-wide">{faq.q}</span>
                      </span>
                      <ChevronDown size={20} className={`flex-shrink-0 text-gold transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                      <div className="overflow-hidden">
                        <p className="break-words border-t border-white/10 px-4 sm:px-5 pb-5 pt-4 sm:pl-[76px] text-white/70 text-sm sm:text-base leading-relaxed max-w-4xl">
                          {faq.a}
                        </p>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        </div>

        <section className="relative overflow-hidden border border-gold/30 bg-gradient-to-br from-gold/[0.15] via-black/40 to-black/60 mt-12 sm:mt-16 p-6 sm:p-8 md:p-10">
          <div aria-hidden="true" className="absolute -right-16 -top-20 opacity-[0.08]"><img src="/bl/bl-logo-sm.webp" alt="" className="w-64" /></div>
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-gold text-[10px] uppercase tracking-[0.25em] font-semibold">Still need a hand?</p>
              <h2 className="font-display text-3xl sm:text-4xl uppercase text-white mt-2">We are here to help.</h2>
              <p className="text-white/60 text-sm sm:text-base leading-relaxed mt-3">For a payment question, include your order code. For artist or business inquiries, tell us what you are building.</p>
            </div>
            <div className="flex w-full flex-col sm:w-auto sm:flex-row gap-3 flex-shrink-0">
              <Link href="/contact" className="inline-flex w-full sm:w-auto items-center justify-center gap-2 min-h-11 px-5 py-3 bg-gold text-black font-bold uppercase tracking-wider text-xs hover:bg-[#e6c76a] transition-colors">
                <Mail size={15} /> Contact support
              </Link>
              <Link href="/support/history" className="inline-flex w-full sm:w-auto items-center justify-center gap-2 min-h-11 px-5 py-3 border border-white/20 text-white/75 font-semibold uppercase tracking-wider text-xs hover:border-gold hover:text-gold transition-colors">
                <ReceiptText size={15} /> View my receipts
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
