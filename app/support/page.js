'use client'

import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Heart, ListFilter, Lock, Package, Play, Search, X } from 'lucide-react'
import ProductPurchase from '@/components/ProductPurchase'
import SmartImage from '@/components/SmartImage'

const PRODUCTS_PER_PAGE = 20

export default function SupportPage() {
  const [products, setProducts] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState('name') // name | price-desc | price-asc
  const [page, setPage] = useState(1)
  const [detailProduct, setDetailProduct] = useState(null)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [artistContextId, setArtistContextId] = useState('')

  useEffect(() => {
    // Artist pages open this marketplace with ?artistId=... so the checkout
    // can keep the supporter on the artist/group they started from. A direct
    // visit to /support has no context id and keeps the recipient selector.
    const params = new URLSearchParams(window.location.search)
    setArtistContextId(params.get('artistId') || '')
  }, [])

  useEffect(() => {
    let cancelled = false
    fetch('/api/products', { cache: 'force-cache' })
      .then(res => res.json())
      .then(data => {
        if (!cancelled) setProducts(Array.isArray(data) ? data : [])
      })
      .catch(() => {
        if (!cancelled) setProducts([])
      })
      .finally(() => {
        if (!cancelled) setLoadingProducts(false)
      })
    return () => { cancelled = true }
  }, [])

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase()
    const matches = q
      ? products.filter(product => (
          product.name?.toLowerCase().includes(q) ||
          product.description?.toLowerCase().includes(q)
        ))
      : products

    const priceCents = product => Number(product.priceUsdCents || 0)
    const alphabetical = (a, b) => (
      String(a.name || '').localeCompare(String(b.name || ''), undefined, { sensitivity: 'base', numeric: true })
      || Number(a.order || 0) - Number(b.order || 0)
    )

    return [...matches].sort((a, b) => {
      if (sortBy === 'price-desc') {
        return priceCents(b) - priceCents(a) || alphabetical(a, b)
      }
      if (sortBy === 'price-asc') {
        return priceCents(a) - priceCents(b) || alphabetical(a, b)
      }
      return alphabetical(a, b)
    })
  }, [products, query, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE))
  const currentPage = Math.min(page, totalPages)
  const pagedProducts = useMemo(() => {
    const start = (currentPage - 1) * PRODUCTS_PER_PAGE
    return filteredProducts.slice(start, start + PRODUCTS_PER_PAGE)
  }, [filteredProducts, currentPage])

  useEffect(() => {
    setPage(1)
  }, [query, sortBy])

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  const changePage = nextPage => {
    const safePage = Math.max(1, Math.min(nextPage, totalPages))
    setPage(safePage)
    window.setTimeout(() => {
      document.getElementById('product-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 0)
  }

  const buyProduct = product => {
    setDetailProduct(null)
    setSelectedProduct(product)
    window.setTimeout(() => {
      document.getElementById('product-checkout')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 50)
  }

  const closeDetails = () => setDetailProduct(null)

  return (
    <div
      className="relative overflow-hidden cinematic-dark"
      style={{
        background: 'radial-gradient(ellipse at 50% 0%, rgba(201,168,76,0.16) 0%, rgba(0,0,0,0) 42%), #0A0806',
      }}
    >
      {/* Brand watermark */}
      <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 opacity-[0.045]" aria-hidden="true">
        <img src="/bl/bl-logo.webp" alt="" className="w-[720px] max-w-none select-none" />
      </div>
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay"
        aria-hidden="true"
        style={{
          backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 lg:py-24">
        <header className="max-w-4xl mx-auto text-center mb-10 sm:mb-14">
          <div className="inline-flex items-center gap-2 border border-gold/40 bg-black/30 px-4 py-2 text-gold text-[10px] sm:text-xs uppercase tracking-[0.28em] font-semibold">
            <Package size={14} /> TikTok Live gifts
          </div>
          <h1
            className="font-display font-bold uppercase gold-text leading-[0.9] mt-6"
            style={{ fontSize: 'clamp(46px, 10vw, 112px)', letterSpacing: '0.03em' }}
          >
            Choose Your Gift
          </h1>
          <p className="text-white/80 max-w-2xl mx-auto mt-6 leading-relaxed text-sm sm:text-base lg:text-lg">
            Buy one of our original icon gifts. After payment, our live host can play its matching
            Gift Sneak Peek video on TikTok Live when your order is called.
          </p>
        </header>

        <section aria-labelledby="product-shop-heading" className="mb-12 sm:mb-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5 sm:mb-7">
            <div>
              <p className="text-gold text-xs uppercase tracking-[0.28em] font-semibold mb-2">Original Blacklist Studios collection</p>
              <div className="flex items-baseline gap-3 flex-wrap">
                <h2 id="product-shop-heading" className="font-display text-3xl sm:text-4xl text-white uppercase leading-none">Live gifts</h2>
                <span className="text-white/40 text-xs sm:text-sm uppercase tracking-widest">
                  {loadingProducts ? 'Loading…' : `${products.length} available`}
                </span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
              <div className="relative w-full sm:w-64">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/45 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Search gifts..."
                  aria-label="Search products"
                  className="form-input !bg-black/35 !border-white/15 focus:!border-gold !pl-10 rounded-none"
                />
              </div>
              <div className="relative w-full sm:w-56">
                <ListFilter size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gold/75 pointer-events-none z-10" />
                <label htmlFor="gift-sort" className="sr-only">Sort gifts</label>
                <select
                  id="gift-sort"
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                  aria-label="Sort gifts"
                  className="form-input w-full !bg-black/35 !border-white/15 focus:!border-gold !pl-10 !pr-8 rounded-none uppercase tracking-wider text-[11px]"
                >
                  <option value="name">Alphabetical (A–Z)</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="price-asc">Price: Low to High</option>
                </select>
              </div>
            </div>
          </div>

          {loadingProducts ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
              {Array.from({ length: 12 }).map((_, index) => (
                <div key={index} className="aspect-[4/5] bg-white/[0.07] border border-white/10 animate-pulse" />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="border border-white/10 bg-black/20 p-12 text-center">
              <Package size={30} className="mx-auto text-gold/60 mb-3" />
              <p className="text-white/55 uppercase tracking-widest text-sm">
                {query ? 'No gifts found' : 'Gift collection coming soon'}
              </p>
              {query && <button onClick={() => setQuery('')} className="mt-3 text-gold text-xs uppercase tracking-widest hover:text-white">Clear search</button>}
            </div>
          ) : (
            <div id="product-grid" className="scroll-mt-24">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
                {pagedProducts.map((product, index) => (
                  <ProductCard key={product._id || product.name} product={product} priority={currentPage === 1 && index < 6} onDetails={() => setDetailProduct(product)} />
                ))}
              </div>

              {totalPages > 1 && (
                <nav aria-label="Gift pages" className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 mt-7 sm:mt-9">
                  <button
                    type="button"
                    onClick={() => changePage(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="inline-flex items-center justify-center gap-1.5 min-h-10 px-4 border border-white/15 text-white/70 hover:text-gold hover:border-gold/60 disabled:opacity-35 disabled:cursor-not-allowed text-[10px] sm:text-xs uppercase tracking-widest font-semibold"
                  >
                    <ChevronLeft size={15} /> Previous
                  </button>
                  <span className="text-white/55 text-[10px] sm:text-xs uppercase tracking-[0.16em]" aria-live="polite">
                    Page {currentPage} of {totalPages} · {PRODUCTS_PER_PAGE} per page
                  </span>
                  <button
                    type="button"
                    onClick={() => changePage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="inline-flex items-center justify-center gap-1.5 min-h-10 px-4 border border-white/15 text-white/70 hover:text-gold hover:border-gold/60 disabled:opacity-35 disabled:cursor-not-allowed text-[10px] sm:text-xs uppercase tracking-widest font-semibold"
                  >
                    Next <ChevronRight size={15} />
                  </button>
                </nav>
              )}
            </div>
          )}
        </section>

        <section id="product-checkout" className="scroll-mt-24 max-w-3xl mx-auto">
          {selectedProduct ? (
            <div className="surface-card border border-white/10 shadow-2xl overflow-hidden">
              <div className="px-5 sm:px-7 py-5 border-b border-white/10 bg-black/30 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-gold text-[10px] sm:text-xs uppercase tracking-[0.22em] font-semibold">Ready to purchase</p>
                  <h2 className="font-display text-xl sm:text-2xl text-white uppercase mt-1 truncate">{selectedProduct.name}</h2>
                </div>
                <button type="button" onClick={() => setSelectedProduct(null)} className="w-10 h-10 border border-white/15 text-white/60 hover:text-gold hover:border-gold/60 flex items-center justify-center flex-shrink-0" aria-label="Close checkout">
                  <X size={18} />
                </button>
              </div>
              <ProductPurchase
                key={selectedProduct._id}
                product={selectedProduct}
                initialArtistId={artistContextId}
              />
            </div>
          ) : (
            <div className="border border-white/10 bg-black/25 p-7 sm:p-10 text-center">
              <Heart size={26} className="mx-auto text-gold/70 mb-3" />
              <h2 className="font-display text-xl sm:text-2xl text-white uppercase">Select a gift to continue</h2>
              <p className="text-white/50 text-sm mt-2">Open any product above to watch its Gift Sneak Peek and see the purchase details.</p>
            </div>
          )}
        </section>

        <div className="flex items-center justify-center gap-2 mt-10 text-white/35 text-[10px] sm:text-xs uppercase tracking-[0.14em]">
          <Lock size={13} /> Secure checkout · Official receipt · Live-host verification code
        </div>
      </div>

      {detailProduct && (
        <ProductDetailsModal product={detailProduct} onClose={closeDetails} onBuy={() => buyProduct(detailProduct)} />
      )}
    </div>
  )
}

function ProductCard({ product, priority, onDetails }) {
  return (
    <article className="group bg-black/35 border border-white/10 hover:border-gold/60 transition-all duration-300 overflow-hidden shadow-lg hover:shadow-[0_12px_35px_rgba(0,0,0,0.35)]">
      <button type="button" onClick={onDetails} className="block w-full text-left">
        <div className="relative aspect-[4/5] overflow-hidden bg-black/30">
          <SmartImage
            src={product.imageUrl}
            alt={product.name || 'Blacklist Studios gift'}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            width={400}
            height={500}
            priority={priority}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/5 to-transparent pointer-events-none" />
          <span className="absolute top-2 left-2 bg-black/70 border border-gold/50 text-gold px-2 py-1 text-[9px] uppercase tracking-widest font-semibold">
            Virtual gift
          </span>
        </div>
        <div className="p-3 sm:p-3.5">
          <h3 className="text-white font-display uppercase text-sm sm:text-base leading-tight truncate" title={product.name}>{product.name}</h3>
          <p className="gold-text font-semibold text-sm sm:text-base mt-1">{formatDualPrice(product)}</p>
          <p className="text-white/45 text-[10px] sm:text-xs mt-1 line-clamp-2 min-h-[2rem]">{product.description || 'Original TikTok Live gift'}</p>
          <span className="mt-3 w-full inline-flex items-center justify-center gap-1.5 bg-gold text-dark group-hover:bg-[#E6C76A] transition-all min-h-[38px] px-2 py-2 text-[10px] sm:text-xs uppercase tracking-wider font-bold">
            <Play size={13} fill="currentColor" /> View gift
          </span>
        </div>
      </button>
    </article>
  )
}

function ProductDetailsModal({ product, onClose, onBuy }) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = event => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  const directVideo = /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(product.videoUrl || '')

  return (
    <div className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm overflow-y-auto p-3 sm:p-6" onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      <div className="relative max-w-3xl mx-auto my-4 sm:my-10 bg-dark-card border border-gold/30 shadow-2xl">
        <button type="button" onClick={onClose} className="absolute right-3 top-3 z-10 w-10 h-10 rounded-full bg-black/70 text-white/70 hover:text-gold flex items-center justify-center" aria-label="Close product details">
          <X size={20} />
        </button>
        <div className="grid md:grid-cols-2 gap-0">
          <div className="bg-black p-5 sm:p-8 flex flex-col justify-center">
            <div className="aspect-square max-w-md mx-auto w-full overflow-hidden border border-white/10">
              <SmartImage src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" width={600} height={600} priority />
            </div>
          </div>
          <div className="p-5 sm:p-8 flex flex-col">
            <p className="text-gold text-[10px] uppercase tracking-[0.24em] font-semibold">Virtual TikTok Live Gift</p>
            <h2 className="font-display text-2xl sm:text-4xl text-white uppercase leading-tight mt-2">{product.name}</h2>
            <p className="font-display text-2xl gold-text mt-3">{formatDualPrice(product)}</p>
            {product.fxRate && <p className="text-white/35 text-[10px] mt-1">Live rate: $1 ≈ ₱{Number(product.fxRate).toFixed(2)}</p>}
            <p className="text-white/65 text-sm leading-relaxed mt-4">{product.description || 'An original Blacklist Studios gift made for TikTok Live.'}</p>

            <div className="mt-6">
              <p className="text-white/45 text-[10px] uppercase tracking-[0.2em] mb-2">Gift Sneak Peek</p>
              {product.videoUrl ? (directVideo ? (
                <video src={product.videoUrl} controls playsInline className="w-full max-h-56 bg-black object-contain border border-white/10" />
              ) : (
                <a href={product.videoUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 w-full min-h-14 border border-gold/40 text-gold hover:bg-gold/10 text-xs uppercase tracking-widest font-semibold">
                  <Play size={16} /> Open Gift Sneak Peek
                </a>
              )) : (
                <div className="flex items-center justify-center w-full min-h-14 border border-white/10 bg-black/25 text-white/40 text-xs uppercase tracking-widest text-center px-4">
                  Gift Sneak Peek coming soon
                </div>
              )}
            </div>

            <button type="button" onClick={onBuy} className="btn-gold w-full mt-6 min-h-12 text-sm uppercase tracking-wider font-bold">
              Buy this gift · {formatDualPrice(product)}
            </button>
            <p className="text-white/35 text-[10px] text-center mt-3">After payment, quote your order code in the TikTok Live chat.</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function formatDualPrice(product) {
  const usd = `$${Number(product?.priceUsd || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const php = `₱${Number(product?.pricePesos || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  return `${usd} · ${php}`
}
