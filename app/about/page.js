'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'

const ASSET = {
  hero: '/uploads/images/home/AboutPage/DLE_Web Asset_Hero Image_No text.webp',
  bare: '/uploads/images/home/AboutPage/DLE_Web Asset_Bare BG.webp',
  kd: '/uploads/images/home/AboutPage/DLE_Web Asset_KD.webp',
  storm: '/uploads/images/home/AboutPage/DLE_Web Asset_Storm.webp',
  xbound: '/uploads/images/home/AboutPage/DLE_Web Asset_X-Bound.webp',
  anghel: '/uploads/images/home/AboutPage/DLE_Web Asset_Anghel.webp',
  section2Bg: '/uploads/images/home/AboutPage/DLE_Web_Section2_BG.webp',
  logoSm: '/bl/bl-logo-hero.webp',
}

function scrollToId(id) {
  const el = document.getElementById(id)
  if (!el) return
  const navH =
    parseInt(
      getComputedStyle(document.documentElement).getPropertyValue('--nav-h')
    ) || 88
  const y = el.getBoundingClientRect().top + window.scrollY - navH + 8
  window.scrollTo({ top: y, behavior: 'smooth' })
}

export default function AboutPage() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  return (
    <div
      className="relative w-full bg-black text-white overflow-x-hidden cinematic-dark"
      style={{ fontFamily: '"Montserrat","Inter",sans-serif' }}
    >
      <style jsx global>{`
        @media (min-width: 640px) {
          .s2-honeycomb {
            background-size: 130% auto !important;
            background-position: center 25% !important;
          }
          .s4-stats { grid-template-columns: 1fr 1fr 1fr !important; }
        }
        /* Pull X-Bound group up OVER Section 3 on ALL sizes so the characters overlap.
           Scaled: milder on phones, stronger on tablets, strongest on desktop. */
        @media (min-width: 480px) {
          .s4-xbound-wrap { margin-top: -320px !important; }
          .s4-headline { margin-top: -220px !important; }
        }
        @media (min-width: 768px) {
          .s4-xbound-wrap { margin-top: -480px !important; }
          .s4-headline { margin-top: -320px !important; }
        }
        @media (min-width: 1024px) {
          .s4-xbound-wrap { margin-top: -640px !important; }
          .s4-headline { margin-top: -420px !important; }
        }
        @media (min-width: 1440px) {
          .s4-xbound-wrap { margin-top: -720px !important; }
          .s4-headline { margin-top: -480px !important; }
        }
        /* Mobile hero: natural height so there's no empty black gap below tagline.
           Desktop (md+): keep the full-viewport cinematic hero. */
        .hero-sec { min-height: auto !important; }
        .hero-inner {
          min-height: auto !important;
          padding-top: clamp(60px, 16vh, 110px) !important;
          padding-bottom: clamp(50px, 12vh, 100px) !important;
        }
        @media (min-width: 768px) {
          .hero-sec { min-height: calc(100dvh - var(--nav-h)) !important; }
          .hero-inner {
            min-height: calc(100dvh - var(--nav-h)) !important;
            padding-top: 0 !important;
            padding-bottom: 0 !important;
          }
        }
      `}</style>
      {/* ============================================================
          SECTION 1 — HERO
          Mobile: buttons stack full-width, tighter spacing, smaller type.
          Desktop: everything centered & larger.
          ============================================================ */}
      <section
        className="relative w-full overflow-hidden hero-sec"
        style={{ zIndex: 1 }}
      >
        <img
          src={ASSET.hero}
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-center"
          style={{
            // On mobile, shift focus to center of the cave scene so faces aren't cropped
            objectPosition: 'center 45%',
            filter: 'contrast(1.05) brightness(0.85)',
          }}
         loading="lazy" decoding="async" />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(60,45,10,0.55) 0%, rgba(90,65,15,0.70) 40%, rgba(20,15,5,0.92) 85%, #000 100%)',
            mixBlendMode: 'multiply',
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at 50% 55%, rgba(201,168,76,0.22) 0%, rgba(0,0,0,0) 60%)',
          }}
        />

        <div className="relative z-10 flex flex-col items-center justify-center text-center px-5 sm:px-4 w-full h-full hero-inner">
          {/* About + Blacklist Studios wordmark */}
          <div
            className="relative flex flex-col items-center justify-center select-none"
            style={{ marginBottom: 'clamp(8px, 2vw, 22px)' }}
          >
            <h1
              className="relative leading-none"
              style={{
                fontFamily: '"Pinyon Script","Great Vibes",cursive',
                fontSize: 'clamp(72px, 20vw, 260px)',
                color: '#D9B85C',
                textShadow: '0 4px 30px rgba(0,0,0,0.6)',
                zIndex: 2,
                margin: 0,
              }}
            >
              About
            </h1>
            <p
              className="text-white/85 uppercase font-light"
              style={{
                fontFamily: '"Montserrat","Inter",sans-serif',
                fontSize: 'clamp(9px, 2.2vw, 20px)',
                letterSpacing: '0.38em',
                textShadow: '0 2px 12px rgba(0,0,0,0.8)',
                marginTop: 'clamp(2px, 0.6vw, 10px)',
                paddingLeft: '0.38em',
              }}
            >
              BLACKLIST STUDIOS
            </p>
          </div>

          {/* Buttons: stacked full-width on mobile, inline on sm+ */}
          <div
            className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 sm:gap-3 w-full max-w-[360px] sm:max-w-none sm:w-auto"
            style={{ marginTop: 'clamp(22px, 4.5vw, 52px)' }}
          >
            <button
              onClick={() => scrollToId('story')}
              className="font-display uppercase tracking-[0.2em] bg-gold text-black px-5 sm:px-7 py-2 sm:py-2 text-xs sm:text-sm font-bold hover:bg-[#E6C76A] transition-colors duration-300 w-full sm:w-auto"
              style={{ borderRadius: 6, minHeight: 40, fontSize: 'clamp(10px, 1.6vw, 13px)' }}
            >
              OUR STORY
            </button>
            <Link
              href="/artists"
              className="font-display uppercase tracking-[0.2em] border border-gold/80 text-gold px-5 sm:px-7 py-2 sm:py-2 text-xs sm:text-sm font-medium hover:bg-gold/10 transition-colors duration-300 w-full sm:w-auto text-center"
              style={{ borderRadius: 6, minHeight: 40, fontSize: 'clamp(10px, 1.6vw, 13px)', background: 'transparent' }}
            >
              MEET THE ARTISTS
            </Link>
          </div>

          <p
            className="text-white/75 uppercase tracking-[0.3em] sm:tracking-[0.42em] font-medium text-center"
            style={{
              fontFamily: '"Montserrat","Inter",sans-serif',
              fontSize: 'clamp(8px, 1.5vw, 13px)',
              marginTop: 'clamp(14px, 2.5vw, 24px)',
              textShadow: '0 2px 10px rgba(0,0,0,0.8)',
              paddingLeft: '0.3em',
              paddingRight: '0.3em',
              lineHeight: 1.5,
            }}
          >
            FOR ARTISTS WHO REFUSE TO DIM THEIR LIGHT.
          </p>
        </div>

        {/* Bottom fade into section 2 (seam must be pure black for shield) */}
        <div
          className="absolute bottom-0 left-0 right-0 pointer-events-none"
          style={{
            height: 'clamp(90px, 18%, 220px)',
            background: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.5) 35%, rgba(0,0,0,0.92) 70%, #000 100%)',
          }}
        />
      </section>

      {/* ============================================================
          SECTION 2 — KD MISSION
          Mobile: shield smaller, wordmark smaller, KD larger/full-width,
          headline/body stack tighter.
          ============================================================ */}
      <section
        id="story"
        className="relative w-full"
        style={{ backgroundColor: '#000', zIndex: 2 }}
      >
        {/* Honeycomb wave — larger on mobile so peaks frame KD tighter */}
        <div
          className="absolute inset-0 pointer-events-none s2-honeycomb"
          style={{
            zIndex: 1,
            backgroundImage: `url(${ASSET.section2Bg})`,
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'center 22%',
            backgroundSize: '180% auto',
            filter: 'contrast(1.08) saturate(1.15)',
            maskImage:
              'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 12%, rgba(0,0,0,1) 40%, rgba(0,0,0,1) 100%)',
            WebkitMaskImage:
              'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 12%, rgba(0,0,0,1) 40%, rgba(0,0,0,1) 100%)',
          }}
        />

        {/* Shield logo — straddles the seam */}
        <div
          className="absolute left-1/2 pointer-events-none"
          style={{
            top: -35,
            transform: 'translate(-50%, -50%)',
            zIndex: 30,
          }}
        >
          <img
            src={ASSET.logoSm}
            alt="Blacklist Studios"
            className="w-auto block"
            style={{
              height: 'clamp(54px, 16vw, 170px)',
              filter:
                'drop-shadow(0 8px 24px rgba(0,0,0,0.85)) contrast(1.15) brightness(1.05) sepia(0.25) saturate(1.2) hue-rotate(-5deg)',
            }}
           loading="lazy" decoding="async" />
        </div>

        <div className="relative z-10 flex flex-col items-center px-5 sm:px-4">
          {/* Wordmark below shield */}
          <div
            className="flex flex-col items-center text-center"
            style={{
              // Smaller shield on mobile = less top padding needed
              paddingTop: 'clamp(24px, 4vw, 60px)',
            }}
          >
            <div
              style={{
                fontFamily: '"Montserrat","Inter",sans-serif',
                color: 'rgba(201,168,76,0.55)',
              }}
            >
              <div
                className="uppercase font-semibold"
                style={{
                  fontSize: 'clamp(8px, 1.4vw, 13px)',
                  letterSpacing: '0.3em',
                  paddingLeft: '0.3em',
                }}
              >
                BLACKLIST STUDIOS
              </div>
              <div
                className="uppercase font-medium"
                style={{
                  fontSize: 'clamp(5.5px, 0.9vw, 9px)',
                  color: 'rgba(201,168,76,0.4)',
                  letterSpacing: '0.25em',
                  marginTop: 'clamp(-10px, 0.6vw, 8px)',
                  paddingLeft: '0.25em',
                }}
              >
                LIVE · CREATE · PERFORM · INSPIRE
              </div>
            </div>
          </div>

          {/* KD portrait — bigger on mobile (closer to edges) */}
          <div
            className="relative w-full flex justify-center"
            style={{ marginTop: 'clamp(4px, 1vw, 16px)' }}
          >
            <img
              src={ASSET.kd}
              alt="KD"
              className="relative z-10"
              style={{
                width: 'clamp(280px, 75vw, 680px)',
                maxWidth: '95%',
                height: 'auto',
                objectFit: 'contain',
                filter: 'drop-shadow(0 20px 50px rgba(0,0,0,0.7)) saturate(0.95)',
              }}
             loading="lazy" decoding="async" />
          </div>

          {/* Text panel — ends on the company line; continuation bridges into S3 */}
          <div
            className="relative z-20 text-center w-full px-4"
            style={{
              marginTop: 'clamp(-50px, -8vw, -24px)',
              paddingTop: 'clamp(14px, 2vw, 26px)',
              paddingBottom: '0px',
              marginLeft: 'calc(50% - 50vw)',
              marginRight: 'calc(50% - 50vw)',
              paddingLeft: '1rem',
              paddingRight: '1rem',
              // Solid black base so it meets S3's black without any color break.
              background:
                'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.85) 35%, #000 70%)',
            }}
          >
            <h2
              className="font-display font-bold uppercase leading-[1.05] tracking-wide mx-auto"
              style={{
                fontSize: 'clamp(22px, 6.5vw, 64px)',
                textShadow: '0 4px 24px rgba(0,0,0,0.85)',
                maxWidth: '900px',
              }}
            >
              <span className="text-white/85">BLS — </span>
              <span className="gold-text">BLACKLIST STUDIOS</span>
            </h2>
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 3 — ANGHEL + STORM composite
          SEAMLESS from Section 2:
            - Same #000 black base (no color shift at the seam)
            - Bridge headline uses IDENTICAL size/weight/font/leading as S2's
              "IS AN ELITE ENTERTAINMENT COMPANY" line so the sentence
              reads as one continuous thought with no visual break.
            - Artists pulled up so they appear directly beneath the text,
              fully visible (heads + hands + bodies all in frame).
          ============================================================ */}
      <section
        className="relative w-full overflow-visible"
        style={{
          paddingTop: '0px',
          paddingBottom: '0px',
          // Same pure black as Section 2 — only a very subtle warm glow in center
          background:
            'radial-gradient(ellipse at 50% 55%, rgba(140,100,28,0.22) 0%, rgba(60,45,15,0.10) 30%, rgba(0,0,0,0) 65%),' +
            '#000',
          zIndex: 4,
        }}
      >
        {/* MOBILE LAYOUT (<md):
            - Top row: Anghel (left) with fan-support text to his right
            - Bottom row: Storm (right) with platforms text to his left
            - Both rows use a flex side-by-side layout with artist image
              anchored to the outer edge and text on the inner side. */}
        <div className="relative z-10 w-full md:hidden" style={{ paddingTop: 'clamp(6px,1.5vw,12px)' }}>
          {/* Bridge headline — full width */}
          <p
            className="font-display font-bold uppercase text-white/90 leading-[1.15] text-center mx-auto px-4"
            style={{
              fontSize: 'clamp(14px, 4.2vw, 26px)',
              letterSpacing: '0.01em',
              textShadow: '0 3px 18px rgba(0,0,0,0.85)',
              maxWidth: '600px',
              marginBottom: 'clamp(14px,3vw,22px)',
            }}
          >
            An elite entertainment and artist development
            <br />
            company providing a global platform for
            <br />
            exceptional talent to create, perform, and inspire.
          </p>

          {/* === TOP ROW: Anghel (left) + gifting text (right) === */}
          <div className="relative w-full flex items-end" style={{ minHeight: 'clamp(280px, 68vw, 440px)', height: 'auto' }}>
            <img
              src={ASSET.anghel}
              alt="Anghel"
              className="absolute pointer-events-none"
              style={{
                left: '6%',
                bottom: 0,
                height: '100%',
                width: 'auto',
                maxWidth: 'none',
                objectFit: 'contain',
                objectPosition: 'left bottom',
                filter: 'drop-shadow(0 18px 35px rgba(0,0,0,0.7)) saturate(0.95)',
                zIndex: 2,
              }}
             loading="lazy" decoding="async" />
            <p
              className="text-white/80 leading-[1.65] text-left"
              style={{
                position: 'absolute',
                right: '10px',
                top: '5%',
                width: '56%',
                fontFamily: '"Montserrat","Inter",sans-serif',
                fontSize: 'clamp(10px, 2.7vw, 13px)',
                letterSpacing: '0.04em',
                textShadow: '0 2px 10px rgba(0,0,0,0.95)',
                zIndex: 10,
              }}
            >
              Our interactive gifting platform allows supporters worldwide
              to express their appreciation through exclusive giftable
              animations, personalized digital experiences, and virtual gifts
              celebrating their favorite artists. Every contribution supports
              the continued development of our talent, production capabilities,
              and entertainment platforms. Purchase a preset or order a
              personalized animation and send your order number in the chat on
              your viewing platform of choice and watch your beautiful gift
              come to life right on the screen.
            </p>
          </div>

          {/* === BOTTOM ROW: Storm (right) + platforms text (left) === */}
          <div className="relative w-full flex items-end" style={{ minHeight: 'clamp(260px, 62vw, 420px)', height: 'auto', marginTop: 'clamp(6px,2vw,14px)' }}>
            <img
              src={ASSET.storm}
              alt="Storm"
              className="absolute pointer-events-none"
              style={{
                right: '6%',
                bottom: 0,
                height: '100%',
                width: 'auto',
                maxWidth: 'none',
                objectFit: 'contain',
                objectPosition: 'right bottom',
                filter: 'drop-shadow(0 18px 35px rgba(0,0,0,0.7)) saturate(0.95)',
                zIndex: 3,
              }}
             loading="lazy" decoding="async" />
            <p
              className="text-white/80 leading-[1.65] text-right"
              style={{
                position: 'absolute',
                left: '10px',
                top: '5%',
                width: '56%',
                fontFamily: '"Montserrat","Inter",sans-serif',
                fontSize: 'clamp(10px, 2.7vw, 13px)',
                letterSpacing: '0.04em',
                textShadow: '0 2px 10px rgba(0,0,0,0.95)',
                zIndex: 10,
              }}
            >
              We build platforms, create opportunities, and develop the
              careers of tomorrow&rsquo;s most compelling talent. From
              vocalists and dancers to musicians, performers, and music
              producers, Blacklist Studios provides the professional training,
              creative resources, and industry opportunities necessary to
              transform exceptional talent into sustainable careers. We are
              the home of artists who refuse to dim their light.
            </p>
          </div>
        </div>
        {/* DESKTOP LAYOUT (md+):
            Two side-by-side columns so paragraphs CANNOT overlap:
              - LEFT column: Anghel anchored to bottom-left, his paragraph sits
                to his right (inner side of column) at torso height
              - RIGHT column: Storm anchored to bottom-right, his paragraph sits
                to his left (inner side of column) at chest/book height
            - Bridge headline stays centered top. */}
        <div className="relative z-10 w-full hidden md:block">
          {/* Subtle warm glow at center seam */}
          <div
            className="absolute pointer-events-none"
            style={{
              top: '10%',
              left: '50%',
              transform: 'translateX(-50%)',
              width: '40%',
              height: '60%',
              background:
                'radial-gradient(ellipse at 50% 60%, rgba(201,168,76,0.18) 0%, rgba(100,75,22,0.08) 40%, rgba(0,0,0,0) 75%)',
              zIndex: 1,
            }}
          />

          <div className="relative mx-auto" style={{ maxWidth: '1600px', padding: '0 clamp(20px,2vw,40px)' }}>
            {/* Bridge headline — centered above */}
            <p
              className="font-display font-bold uppercase text-white/90 leading-[1.2] text-center mx-auto"
              style={{
                fontSize: 'clamp(13px, 3.6vw, 32px)',
                letterSpacing: '0.01em',
                textShadow: '0 3px 18px rgba(0,0,0,0.85)',
                maxWidth: '1100px',
                position: 'relative',
                zIndex: 10,
              }}
            >
               An elite entertainment and artist development company
              <br className="hidden sm:block" />
              providing a global platform for exceptional talent
              <br className="hidden lg:block" />
              to create, perform, and inspire.
            </p>

            {/* Two-column stage: left half = Anghel + his text, right half = Storm + his text */}
            <div
              className="relative w-full grid"
              style={{
                gridTemplateColumns: '1fr 1fr',
                height: 'clamp(480px, 52vw, 720px)',
                marginTop: 'clamp(-50px,-4vw,-30px)',
              }}
            >
              {/* ===== LEFT COLUMN (Anghel + fan-support text) ===== */}
              <div className="relative" style={{ zIndex: 2 }}>
                {/* Anghel anchored bottom-left of his column */}
                <img
                  src={ASSET.anghel}
                  alt="Anghel"
                  className="absolute pointer-events-none"
                  style={{
                    left: '-4%',
                    bottom: 0,
                    height: '100%',
                    width: 'auto',
                    maxWidth: 'none',
                    objectFit: 'contain',
                    objectPosition: 'left bottom',
                    filter: 'drop-shadow(0 30px 70px rgba(0,0,0,0.8)) saturate(0.95)',
                  }}
                 loading="lazy" decoding="async" />
                {/* Fan-support paragraph — in left column, anchored to the RIGHT edge
                    of the column (so it sits beside Anghel's right shoulder), left-aligned */}
                <p
                  className="absolute text-white/80 leading-[1.85] text-left"
                  style={{
                    right: '4%',
                    top: '45%',
                    transform: 'translateY(-50%)',
                    maxWidth: '340px',
                    width: 'calc(100% - 80px)',
                    fontFamily: '"Montserrat","Inter",sans-serif',
                    fontSize: 'clamp(11px, 0.95vw, 13px)',
                    letterSpacing: '0.06em',
                    textShadow: '0 2px 14px rgba(0,0,0,0.95)',
                    zIndex: 10,
                  }}
                >
                  Our interactive gifting platform allows supporters worldwide
                  <br />to express their appreciation through exclusive giftable
                  <br />animations, personalized digital experiences, and virtual
                  <br />gifts celebrating their favorite artists. Every contribution
                  <br />supports the continued development of our talent, production
                  <br />capabilities, and entertainment platforms. Purchase a preset
                  <br />or order a personalized animation and send your order number
                  <br />in the chat on your viewing platform of choice and watch your
                  <br />beautiful gift come to life right on the screen.
                </p>
              </div>

              {/* ===== RIGHT COLUMN (Storm + platforms text) ===== */}
              <div className="relative" style={{ zIndex: 3 }}>
                {/* Storm anchored bottom-right of his column */}
                <img
                  src={ASSET.storm}
                  alt="Storm"
                  className="absolute pointer-events-none"
                  style={{
                    right: '-4%',
                    bottom: 0,
                    height: '92%',
                    width: 'auto',
                    maxWidth: 'none',
                    objectFit: 'contain',
                    objectPosition: 'right bottom',
                    filter: 'drop-shadow(0 30px 70px rgba(0,0,0,0.8)) saturate(0.95)',
                  }}
                 loading="lazy" decoding="async" />
                {/* Platforms paragraph — in right column, anchored to the LEFT edge
                    of the column (so it sits beside Storm's left shoulder), right-aligned */}
                <p
                  className="absolute text-white/80 leading-[1.85] text-right"
                  style={{
                    left: '4%',
                    top: '45%',
                    transform: 'translateY(-50%)',
                    maxWidth: '340px',
                    width: 'calc(100% - 80px)',
                    fontFamily: '"Montserrat","Inter",sans-serif',
                    fontSize: 'clamp(11px, 0.95vw, 13px)',
                    letterSpacing: '0.06em',
                    textShadow: '0 2px 14px rgba(0,0,0,0.95)',
                    zIndex: 10,
                  }}
                >
                  We build platforms, create opportunities, and develop the
                  <br />careers of tomorrow&rsquo;s most compelling talent. From
                  <br />vocalists and dancers to musicians, performers, and music
                  <br />producers, Blacklist Studios provides the professional
                  <br />training, creative resources, and industry opportunities
                  <br />necessary to transform exceptional talent into sustainable
                  <br />careers. We are the home of artists who refuse to dim their light.
                </p>
              </div>
            </div>
          </div>
        </div>

      </section>

      {/* ============================================================
          SECTION 4 — X-BOUND / STATS / CTA
          Seamless from Section 3 (both start on #000, shared warm glow).
          - X-Bound group photo centered, warm gold radial behind
          - Headline: EVERY PLAY. EVERY DOWNLOAD. / EVERY GIFT. EVERY SHOW.
          - Subhead: WE TURN VOLTAGE INTO VELOCITY FOR THE ARTISTS WHO CARRY THE CURRENT.
          - 3 stat cards (100% / 24/7 / Global)
          - EXPLORE THE ROSTER gold CTA
          - Mobile: stacked, stats 1-col, CTA full-width
          ============================================================ */}
      <section
        className="relative w-full overflow-visible"
        style={{
          paddingTop: '0px',
          paddingBottom: 'clamp(60px, 10vw, 120px)',
          marginTop: '-2px',
          // Top 40% transparent (so S3 shows through during overlap), then solid black below
          background:
            'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 25%, rgba(0,0,0,0.85) 50%, #000 70%)',
          zIndex: 10,
        }}
      >
        {/* X-Bound group portrait — FULL VIEWPORT WIDTH (no side cuts),
            pulled UP into Section 3 to eliminate the black gap.
            Top of the PNG is faded to transparent over a shorter band so the
            brown studio bg blends into S4's pure black (#000) for seamless S3→S4.
            Bottom faded for headline ledge. */}
        <div
          className="relative w-full flex justify-center s4-xbound-wrap"
          style={{
            // Mobile: mild pull-up so heads don't get cut.
            // Desktop: .s4-xbound-wrap media query pulls much higher.
            marginTop: 'clamp(-160px,-22vw,-420px)',
            // Bleed outside viewport on mobile too
            marginLeft: 'calc(50% - 50vw)',
            marginRight: 'calc(50% - 50vw)',
            width: '100vw',
            maxWidth: 'none',
            overflow: 'hidden',
            zIndex: 6,
          }}
        >
          <img
            src={ASSET.xbound}
            alt="Blacklist Studios X-Bound"
            className="relative w-full"
            style={{
              // Full viewport width up to ultra-wide sizes
              width: '100%',
              maxWidth: '100%',
              height: 'auto',
              objectFit: 'cover',
              objectPosition: 'center top',
              // Shorter top fade: only the brown "ceiling" area of the PNG fades out,
              // so the members' heads are fully visible closer to the top edge
              // Top 0-4%: transparent (blends into S3 black).
              // 4-10%: fast fade-in so faces are VISIBLE as they overlap S3.
              // 10-70%: full opacity so bodies/clothes are sharp.
              // Bottom: soft fade for headline ledge.
              maskImage:
                'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.55) 4%, rgba(0,0,0,0.95) 9%, rgba(0,0,0,1) 14%, rgba(0,0,0,1) 68%, rgba(0,0,0,0.85) 82%, rgba(0,0,0,0) 100%)',
              WebkitMaskImage:
                'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.55) 4%, rgba(0,0,0,0.95) 9%, rgba(0,0,0,1) 14%, rgba(0,0,0,1) 68%, rgba(0,0,0,0.85) 82%, rgba(0,0,0,0) 100%)',
              filter: 'drop-shadow(0 30px 70px rgba(0,0,0,0.6)) saturate(0.98) contrast(1.02)',
            }}
           loading="lazy" decoding="async" />
        </div>

        {/* Headline block */}
        <div className="relative z-10 text-center px-5 sm:px-8 s4-headline" style={{ marginTop: 'clamp(-160px,-18vw,-320px)' }}>
          <h2
            className="font-display font-bold uppercase leading-[1.05] mx-auto"
            style={{
              fontSize: 'clamp(26px, 7.5vw, 82px)',
              letterSpacing: '0.005em',
              textShadow: '0 4px 24px rgba(0,0,0,0.85)',
              maxWidth: '1100px',
            }}
          >
            <span className="text-white">EVERY PLAY.</span>{' '}
            <span className="text-[#FFD93D]">EVERY DOWNLOAD.</span>
            <br />
            <span className="text-[#FFD93D]">EVERY GIFT.</span>{' '}
            <span className="text-white">EVERY SHOW.</span>
          </h2>

          <p
            className="font-display font-bold uppercase text-white/90 leading-[1.15] mx-auto mt-4 sm:mt-5"
            style={{
              fontSize: 'clamp(13px, 3.2vw, 32px)',
              letterSpacing: '0.01em',
              maxWidth: '900px',
              textShadow: '0 3px 18px rgba(0,0,0,0.85)',
            }}
          >
            WE TURN VOLTAGE INTO VELOCITY FOR THE
            <br />
            ARTISTS WHO CARRY THE CURRENT.
          </p>

          {/* Gold divider */}
          <div
            className="mx-auto mt-6 sm:mt-8"
            style={{
              width: 'clamp(260px, 60vw, 760px)',
              height: '2px',
              background: 'linear-gradient(90deg, rgba(201,168,76,0) 0%, rgba(201,168,76,0.85) 50%, rgba(201,168,76,0) 100%)',
              opacity: 0.7,
            }}
          />

          {/* Stat cards — 1 col mobile, 3 cols sm+ */}
          <div
            className="s4-stats mx-auto mt-6 sm:mt-8 grid gap-3 sm:gap-4"
            style={{
              gridTemplateColumns: '1fr',
              maxWidth: '820px',
            }}
          >
            {[
              { n: '100%', t: 'Secure payments via PayMongo, BSP-licensed' },
              { n: '24/7', t: 'Artist support & fan engagement' },
              { n: 'Global', t: 'Fan community from anywhere in the world' },
            ].map((s) => (
              <div
                key={s.n}
                className="text-left sm:text-center px-5 py-4 sm:py-5"
                style={{
                  background: 'linear-gradient(180deg, rgba(26,26,26,0.9) 0%, rgba(16,16,16,0.9) 100%)',
                  border: '1px solid rgba(201,168,76,0.18)',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.5), inset 0 1px 0 rgba(201,168,76,0.08)',
                }}
              >
                <div
                  className="font-display font-bold gold-text leading-none"
                  style={{ fontSize: 'clamp(28px, 5.5vw, 52px)' }}
                >
                  {s.n}
                </div>
                <div
                  className="text-white/70 mt-2"
                  style={{
                    fontFamily: '"Montserrat","Inter",sans-serif',
                    fontSize: 'clamp(10px, 1.8vw, 13px)',
                    letterSpacing: '0.06em',
                    lineHeight: 1.5,
                  }}
                >
                  {s.t}
                </div>
              </div>
            ))}
          </div>

          {/* EXPLORE THE ROSTER CTA */}
          <div className="mt-7 sm:mt-9 flex justify-center">
            <Link
              href="/artists"
              className="font-display uppercase tracking-[0.2em] bg-gold text-black px-7 sm:px-9 py-3 text-xs sm:text-sm font-bold hover:bg-[#E6C76A] transition-colors duration-300 inline-flex items-center gap-2"
              style={{
                borderRadius: 2,
                minHeight: 44,
                fontSize: 'clamp(10px, 1.8vw, 13px)',
                boxShadow: '0 8px 24px rgba(201,168,76,0.18)',
              }}
            >
              EXPLORE THE ROSTER
              <span style={{ fontSize: '1.1em', marginLeft: '2px' }}>→</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
