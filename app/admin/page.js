'use client'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useMemo, useRef } from 'react'
import {
  Users, Music, BarChart3, Search, Trash2, Edit, X, Shield, UserPlus, UserMinus,
  Crown, Download, Activity, Play, DownloadCloud, Trash, ArrowLeft, Sparkles,
  TrendingUp, Eye, EyeOff, Home, LayoutDashboard, LineChart, Check, Clock,
  Disc3, Tag, Plus, Terminal, MessageSquare, Send, Mail, Lock, Wifi,
  Megaphone, Calendar, CalendarClock, Video, Image as ImageIcon, Timer,
  Upload as UploadIcon, MousePointerClick, RefreshCw, Package, PlayCircle,
} from 'lucide-react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { DEFAULT_TRACK_COVER } from '@/lib/covers'

/* =========================================================================
   Blacklist Studios Admin Dashboard — Cinematic, professional, theme-aware.
   Tabs: Overview, Artists, Music, Plays & Downloads, Gifts, Announcements, Admins.
   Super admin can grant analytics/announcements permissions so specific admins
   can view those areas. Delete-actions always stay owner-only.
   ========================================================================= */

async function safeFetch(url, fallback) {
  try {
    const res = await fetch(url)
    if (res.status === 503) {
      const data = await res.json().catch(() => null)
      return (data && typeof data === 'object' && Array.isArray(fallback))
        ? fallback
        : (data ?? fallback)
    }
    return res.json()
  } catch (_) {
    return fallback
  }
}

const formatPHP = (n) =>
  '₱' + Number(n || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

export default function AdminPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [tab, setTab] = useState('overview')
  const [artists, setArtists] = useState([])
  const [tracks, setTracks] = useState([])
  const [genres, setGenres] = useState([])
  const [admins, setAdmins] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [products, setProducts] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [dbDown, setDbDown] = useState(false)

  const isSuperAdmin = !!session?.user?.isSuperAdmin
  const isPrimaryOwner = !!session?.user?.isPrimaryOwner
  const perms = session?.user?.permissions || {}
  const canMusic = isSuperAdmin || perms.music === true
  const canArtists = isSuperAdmin || perms.artists !== false
  const canDonations = isSuperAdmin || perms.donations === true
  const canAnalytics = isSuperAdmin || perms.analytics === true
  const canAnnouncements = isSuperAdmin || perms.announcements === true
  const canManageAdmins = isPrimaryOwner // ONLY the primary (founder) owner can add/remove/promote admins
  const isAdmin = !!session?.user?.isAdmin

  const tabs = useMemo(() => {
    const t = [{ id: 'overview', label: 'Overview', icon: LayoutDashboard }]
    if (canArtists) t.push({ id: 'artists', label: 'Artists', icon: Users })
    if (canMusic) t.push({ id: 'music', label: 'Music', icon: Music })
    if (canAnalytics) t.push({ id: 'musicactivity', label: 'Plays & Downloads', icon: Activity })
    if (canDonations) {
      t.push({ id: 'donations', label: 'Gifts', icon: BarChart3 })
      t.push({ id: 'products', label: 'Products', icon: Package })
    }
    if (canAnnouncements) t.push({ id: 'announcements', label: 'Announcements', icon: Megaphone })
    if (canManageAdmins) t.push({ id: 'admins', label: 'Admins', icon: Shield })
    return t
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canArtists, canMusic, canDonations, canAnalytics, canAnnouncements, canManageAdmins])

  useEffect(() => {
    // Auto-redirect removed — unauthenticated visitors see the DevChat screen
    // and can click "Authenticate with Google" there to sign in.
  }, [status, router])

  useEffect(() => {
    if (!isAdmin) return
    loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session])

  useEffect(() => {
    if (!tabs.length) return
    if (!tabs.find(t => t.id === tab)) setTab(tabs[0].id)
  }, [tabs, tab])

  const loadAll = async () => {
    setLoading(true)
    const [st, a, m, g, ad, an, pr] = await Promise.all([
      safeFetch('/api/admin/stats', { ok: false }),
      safeFetch('/api/artists', []),
      canMusic ? safeFetch('/api/music', []) : Promise.resolve([]),
      canMusic ? safeFetch('/api/genres', []) : Promise.resolve([]),
      canManageAdmins ? safeFetch('/api/admins', []) : Promise.resolve([]),
      canAnnouncements ? safeFetch('/api/announcements/admin', { announcements: [] }) : Promise.resolve({ announcements: [] }),
      canDonations ? safeFetch('/api/products?admin=1', []) : Promise.resolve([]),
    ])
    const any503 =
      (st && st.dbDown === true) ||
      (a && typeof a === 'object' && 'dbDown' in a && a.dbDown) ||
      (m && typeof m === 'object' && 'dbDown' in m && m.dbDown) ||
      (g && typeof g === 'object' && 'dbDown' in g && g.dbDown) ||
      (ad && typeof ad === 'object' && 'dbDown' in ad && ad.dbDown) ||
      (pr && typeof pr === 'object' && 'dbDown' in pr && pr.dbDown)
    setDbDown(any503 === true)
    setStats(st && st.ok ? st : null)
    setArtists(Array.isArray(a) ? a : [])
    setTracks(Array.isArray(m) ? m : [])
    setGenres(Array.isArray(g) ? g : [])
    setAdmins(Array.isArray(ad) ? ad : [])
    setAnnouncements(Array.isArray(an?.announcements) ? an.announcements : [])
    setProducts(Array.isArray(pr) ? pr : [])
    setLoading(false)
  }

  if (status === 'loading' || !session) {
    return <DevChat mode="unauthenticated" />
  }
  if (!isAdmin) {
    return <DevChat mode="forbidden" userEmail={session?.user?.email} userName={session?.user?.name} />
  }

  const userName = session.user.name || session.user.email?.split('@')[0] || 'Admin'
  const roleBadge = isPrimaryOwner
    ? { label: 'Owner', cls: 'chip-owner', icon: Crown }
    : isSuperAdmin
      ? { label: 'Co-Owner', cls: 'chip-owner', icon: Crown }
      : canAnalytics && canMusic && canDonations
        ? { label: 'Senior Admin', cls: 'chip-admin', icon: Shield }
        : { label: 'Admin', cls: 'chip-admin', icon: Shield }

  return (
    <>
      <style jsx global>{`
        .admin-mobile { word-break: break-word; }
        .admin-mobile table { border-collapse: separate; border-spacing: 0; }
        .admin-mobile td, .admin-mobile th { word-break: normal; }
        .admin-mobile input[type="file"] { max-width: 100%; }
        .admin-gifts-table {
          font-family: 'Inter', system-ui, sans-serif;
          font-size: 0.78rem;
          table-layout: fixed;
        }
        .admin-gifts-table th {
          background: rgba(255,255,255,0.025);
          font-size: 0.61rem;
          letter-spacing: 0.14em;
          font-weight: 700;
          white-space: nowrap;
        }
        .admin-gifts-table th,
        .admin-gifts-table td {
          padding: 10px 12px !important;
          vertical-align: top;
        }
        .admin-gifts-table tbody tr {
          transition: background-color 0.18s ease;
        }
        .admin-gifts-table tbody tr:hover {
          background: var(--gold-dim) !important;
        }
        .admin-gifts-table .gift-message {
          line-height: 1.45;
          white-space: normal;
          overflow-wrap: anywhere;
        }
        @media (max-width: 639px) {
          .admin-mobile table th,
          .admin-mobile table td { padding: 8px 6px !important; }
          .admin-mobile table th { font-size: 9px !important; letter-spacing: 0.06em !important; }
          .admin-mobile table td { font-size: 11px !important; }
          .admin-mobile table td .text-sm { font-size: 12px !important; }
          .admin-mobile table td .text-xs { font-size: 10px !important; }
          .admin-mobile .form-input { font-size: 16px !important; padding: 10px 12px 10px 40px !important; }
          .admin-mobile h1 { word-break: break-word; font-size: 1.5rem !important; }
          .admin-mobile h3 { font-size: 1rem !important; }
          .admin-mobile .btn-gold,
          .admin-mobile .btn-dark { min-height: 40px; font-size: 11px !important; }
          .admin-mobile img.avatar-sm { width: 36px !important; height: 36px !important; }
          .admin-mobile textarea.form-input { font-size: 14px !important; }
          .admin-mobile select.form-input { font-size: 14px !important; }
          .admin-mobile label { font-size: 12px !important; }
          .admin-mobile .space-y-4 > * + * { margin-top: 0.85rem !important; }
          .admin-mobile audio, .admin-mobile video, .admin-mobile img { max-width: 100% !important; }
          .admin-mobile .max-h-\\[600px\\] { max-height: 360px !important; }
        }
      `}</style>

      <div className="py-4 px-3 sm:py-8 sm:px-6 lg:py-10 lg:px-8 max-w-7xl mx-auto pb-28 admin-mobile w-full min-w-0 overflow-x-hidden">

        {/* ==================== HERO ==================== */}
        <div className="admin-hero rounded-sm p-5 sm:p-7 md:p-8 mb-6 md:mb-8">
          <div className="relative z-[1] flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div className="flex items-start gap-4 min-w-0">
              {session.user.image ? (
                <img
                  src={session.user.image}
                  alt=""
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex-shrink-0"
                  style={{ border: '2px solid var(--gold)' }}
                />
              ) : (
                <div
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center flex-shrink-0 gold-text font-display text-xl"
                  style={{ background: 'var(--gold-dim)', border: '2px solid var(--gold)' }}
                >
                  {userName[0]?.toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <Sparkles size={12} className="text-gold" />
                  <span className={`chip ${roleBadge.cls}`}>
                    <roleBadge.icon size={10} />
                    {roleBadge.label}
                  </span>
                  <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.25em] gold-text font-semibold">
                    Admin Control Panel
                  </span>
                </div>
                <h1
                  className="font-display font-bold text-3xl sm:text-4xl md:text-5xl uppercase leading-none break-words"
                  style={{ color: 'var(--text)' }}
                >
                  Welcome, {userName.split(' ')[0]}
                </h1>
                <p className="text-xs sm:text-sm mt-2 truncate" style={{ color: 'var(--text-muted)' }}>
                  Signed in as <span className="font-medium" style={{ color: 'var(--text)' }}>{session.user.email}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-start md:self-auto flex-wrap">
              <Link href="/" className="btn-dark text-xs inline-flex items-center gap-2">
                <Home size={13} /> View Site
              </Link>
              <button
                onClick={loadAll}
                className="btn-dark text-xs inline-flex items-center gap-2"
                title="Refresh data"
              >
                <Sparkles size={13} /> Refresh
              </button>
            </div>
          </div>

          {/* Quick-stat strip (compact, in hero) */}
          <div className="relative z-[1] grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-4 mt-6">
            <QuickStat
              icon={Users}
              label="Artists"
              value={stats && canArtists ? (stats.artists ?? 0) : '—'}
            />
            <QuickStat
              icon={Music}
              label="Tracks"
              value={stats && canMusic ? (stats.tracks ?? 0) : '—'}
            />
            {canMusic && (
              <QuickStat
                icon={Disc3}
                label="Genres"
                value={stats && canMusic ? (stats.genres ?? 0) : '—'}
              />
            )}
            <QuickStat
              icon={BarChart3}
              label="Total Gifts"
              value={stats && canDonations ? (stats.totalGifts ?? 0) : '—'}
              sub={stats && canDonations && stats.totalRevenue ? formatPHP(stats.totalRevenue / 100) + ' revenue' : null}
            />
            <QuickStat
              icon={Play}
              label="Total Plays"
              value={stats && canAnalytics ? (stats.totalPlays ?? 0).toLocaleString() : '—'}
              sub={stats && canAnalytics && typeof stats.uniqueListeners === 'number'
                ? `${stats.uniqueListeners.toLocaleString()} unique listeners`
                : null}
              gold
            />
          </div>
        </div>

        {dbDown && (
          <Callout tone="red" icon={Shield}>
            <strong className="font-semibold">Database is currently unreachable.</strong>{' '}
            Sign-in still works, but artists / tracks / gifts data cannot be loaded or edited right now.
            Wait a moment and refresh — if this persists, run{' '}
            <code className="px-1 py-0.5 rounded-sm text-[11px]" style={{ background: 'rgba(0,0,0,0.35)' }}>
              node test-db.js
            </code>{' '}
            in PowerShell. The most common Windows cause is antivirus HTTPS/TLS scanning blocking MongoDB Atlas.
          </Callout>
        )}

        {/* ==================== TABS ==================== */}
        <div className="mb-5 sm:mb-7 overflow-x-auto no-scrollbar -mx-3 px-3 sm:mx-0 sm:px-0 w-[calc(100%+1.5rem)] sm:w-full" style={{ WebkitOverflowScrolling: 'touch' }}>
          <div className="admin-tabs-pro">
            {tabs.map(t => {
              const Icon = t.icon
              const active = tab === t.id
              return (
                <button
                  key={t.id}
                  onClick={() => { setTab(t.id); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                  className={active ? 'active' : ''}
                >
                  <Icon size={13} />
                  {t.label}
                </button>
              )
            })}
          </div>
        </div>

        {loading ? (
          <div className="py-20 text-center" style={{ color: 'var(--text-dim)' }}>
            <div className="w-8 h-8 border-2 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs uppercase tracking-widest">Loading dashboard…</p>
          </div>
        ) : (
          <>
            {tab === 'overview' && (
              <OverviewView stats={stats} onTab={setTab} perms={{ canArtists, canMusic, canDonations, canAnalytics, canAnnouncements, isSuperAdmin, isPrimaryOwner, canManageAdmins }} />
            )}
            {tab === 'artists' && (canArtists
              ? <ArtistsManager artists={artists} onRefresh={loadAll} dbDown={dbDown} />
              : <NoAccessMessage feature="Artists" description="You don't have artist management permission." />)}
            {tab === 'music' && (canMusic
              ? <MusicManager tracks={tracks} genres={genres} onRefresh={loadAll} dbDown={dbDown} />
              : <NoAccessMessage feature="Music Management" description="You don't have music upload permission. Ask the owner to grant it." />)}
            {tab === 'musicactivity' && (canAnalytics
              ? <MusicActivityView isSuperAdmin={isSuperAdmin} dbDown={dbDown} />
              : <NoAccessMessage feature="Plays & Downloads" description="You don't have permission to view listener analytics. Ask the owner to grant it." />)}
            {tab === 'donations' && (canDonations
              ? <DonationsView isSuperAdmin={isSuperAdmin} canReviewCashApp={canDonations} onRefresh={loadAll} dbDown={dbDown} />
              : <NoAccessMessage feature="Gifts & Reports" description="You don't have access to gift data. Ask the owner to grant it." />)}
            {tab === 'products' && (canDonations
              ? <ProductsManager products={products} onRefresh={loadAll} />
              : <NoAccessMessage feature="Products" description="You don't have access to product management. Ask the owner to grant it." />)}
            {tab === 'announcements' && (canAnnouncements
              ? <AnnouncementsManager announcements={announcements} onRefresh={loadAll} dbDown={dbDown} />
              : <NoAccessMessage feature="Announcements" description="You don't have permission to manage announcements." />)}
            {tab === 'admins' && (canManageAdmins
              ? <AdminsManager />
              : <NoAccessMessage feature="Admin Management" description="Only the primary owner can add, remove, or promote admins and co-owners." />)}
          </>
        )}
      </div>
    </>
  )
}

/* ---------- Helpers ---------- */

function QuickStat({ icon: Icon, label, value, sub, gold }) {
  return (
    <div className="flex items-center gap-3 py-2.5" style={{ borderLeft: gold ? '2px solid var(--gold)' : '2px solid var(--border)', paddingLeft: '0.9rem' }}>
      <div className="admin-stat-icon flex-shrink-0">
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-[0.2em] font-semibold" style={{ color: 'var(--text-dim)' }}>{label}</p>
        <p className={`font-display text-xl sm:text-2xl leading-tight ${gold ? 'gold-text' : ''}`} style={gold ? {} : { color: 'var(--text)' }}>
          {typeof value === 'number' ? value.toLocaleString() : value}
        </p>
        {sub && <p className="text-[10px] sm:text-[11px]" style={{ color: 'var(--text-muted)' }}>{sub}</p>}
      </div>
    </div>
  )
}

function NoAccessMessage({ feature, description }) {
  return (
    <div className="py-12 sm:py-20 text-center surface-card p-8 sm:p-12 rounded-sm">
      <div className="w-16 h-16 mx-auto mb-5 rounded-full flex items-center justify-center" style={{ background: 'var(--gold-dim)' }}>
        <Shield size={28} className="gold-text" />
      </div>
      <p className="font-display text-xl sm:text-2xl uppercase mb-3" style={{ color: 'var(--text)' }}>{feature}</p>
      <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>{description}</p>
    </div>
  )
}

function SectionTitle({ icon: Icon, title, subtitle, count, right }) {
  return (
    <div className="flex items-end justify-between gap-3 mb-4 sm:mb-5">
      <div>
        <h3 className="font-display text-xl sm:text-2xl uppercase flex items-center gap-2" style={{ color: 'var(--text)' }}>
          {Icon && <Icon size={18} className="gold-text" />}
          {title}
          {typeof count === 'number' && (
            <span className="text-xs sm:text-sm font-normal px-2 py-0.5 ml-1" style={{ color: 'var(--text-muted)', background: 'var(--gold-dim)', borderRadius: 4 }}>
              {count}
            </span>
          )}
        </h3>
        {subtitle && <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{subtitle}</p>}
      </div>
      {right && <div className="flex-shrink-0">{right}</div>}
    </div>
  )
}

function SearchInput({ value, onChange, placeholder }) {
  return (
    <div className="relative mb-3 sm:mb-4">
      <Search size={15} className="absolute pointer-events-none" style={{ left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
      <input type="text" placeholder={placeholder} value={value} onChange={onChange} className="form-input text-sm" style={{ paddingLeft: 40 }} />
    </div>
  )
}

function EmptyState({ message, emoji = '📭' }) {
  return (
    <div className="text-center py-10 surface-card rounded-sm">
      <div className="text-4xl mb-2">{emoji}</div>
      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{message}</p>
    </div>
  )
}

function ListItemAvatar({ letter, src }) {
  return src
    ? <img src={src} className="w-11 h-11 sm:w-12 sm:h-12 object-cover flex-shrink-0 rounded-sm" style={{ border: '1px solid var(--border)' }} />
    : <div className="w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center flex-shrink-0 font-display text-xl rounded-sm" style={{ background: 'var(--bg-elev)', color: 'var(--text-dim)', border: '1px solid var(--border)' }}>{letter}</div>
}

function StatCard({ label, value, sub, icon: Icon, accent = 'default' }) {
  const colorMap = {
    default: { color: 'var(--text)' },
    gold: { color: 'var(--gold)' },
    green: { color: '#34d399' },
    yellow: { color: '#fbbf24' },
    blue: { color: '#60a5fa' },
    red: { color: '#f87171' },
  }
  return (
    <div className="admin-stat-card pro rounded-sm">
      <div className="flex items-start justify-between relative z-[1]">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] font-semibold" style={{ color: 'var(--text-dim)' }}>{label}</p>
          <p className="font-display text-2xl sm:text-3xl mt-1.5 sm:mt-2" style={accent === 'gold' ? { color: 'var(--gold)' } : colorMap[accent]}>
            {value}
          </p>
          {sub && <p className="text-[10px] sm:text-xs mt-1" style={{ color: 'var(--text-dim)' }}>{sub}</p>}
        </div>
        {Icon && (
          <div className="admin-stat-icon flex-shrink-0 ml-3">
            <Icon size={18} />
          </div>
        )}
      </div>
    </div>
  )
}

function Callout({ tone = 'info', icon: Icon, children }) {
  const tones = {
    info:   { bg: 'rgba(96,165,250,0.08)',  border: 'rgba(96,165,250,0.25)', text: '#93c5fd' },
    gold:   { bg: 'var(--gold-dim)',         border: 'var(--gold)',          text: 'var(--gold)' },
    red:    { bg: 'rgba(248,113,113,0.08)', border: 'rgba(248,113,113,0.3)', text: '#fca5a5' },
    green:  { bg: 'rgba(52,211,153,0.10)',  border: 'rgba(52,211,153,0.3)',  text: '#34d399' },
  }
  const t = tones[tone]
  return (
    <div className="text-xs sm:text-sm p-3 sm:p-4 mb-5 sm:mb-6 flex items-start gap-2.5 rounded-sm" style={{ background: t.bg, border: `1px solid ${t.border}`, color: t.text }}>
      {Icon && <Icon size={15} className="flex-shrink-0 mt-0.5" />}
      <div>{children}</div>
    </div>
  )
}

function IoSSwitch({ on, onChange, disabled }) {
  return (
    <button
      type="button"
      onClick={(e) => { e.preventDefault(); if (!disabled) onChange(!on) }}
      className={`ios-switch ${on ? 'on' : ''}`}
      disabled={disabled}
      aria-pressed={on}
    />
  )
}

/* =========================================================================
   DEV CHAT — cinematic "secure line" access screen for unauthenticated
   visitors and non-admin users. Feels like you're messaging the developer.
   ========================================================================= */
const DEV_SCRIPTS = {
  unauthenticated: [
    { who: 'dev', text: "Hey. You found the back door." },
    { who: 'dev', text: "This is Blacklist Studios' admin control panel." },
    { who: 'dev', text: "Before I let you in — I need to know who you are." },
  ],
  forbidden: [
    { who: 'dev', text: "Hmm. I see you, stranger." },
    { who: 'dev', text: "You're signed in… but your name isn't on the guest list." },
    { who: 'dev', text: "This console is locked down. Artists, tracks, gifts, analytics — all of it." },
  ],
}

const QUICK_REPLIES = {
  unauthenticated: [
    { after: 3, text: "Who are you?", reply: "I'm Sam — the developer who built this. Nice to meet you." },
    { after: 4, text: "Let me in.", reply: "Can't do that until you authenticate. Google Sign-In takes two seconds." },
    { after: 5, text: "I'm supposed to be here.", reply: "Then sign in with the Google account Sam added to the admin list. I'll let you straight in." },
  ],
  forbidden: [
    { after: 3, text: "Can you give me access?", reply: "Only Sam (the owner) can grant admin access. Message him directly." },
    { after: 4, text: "I think this is a mistake.", reply: "If you should have access, reach out to Sam and ask him to add your email to the admin list." },
    { after: 5, text: "Take me back home.", reply: "No problem. Hit the button below and we'll get you out of here." },
  ],
}

function DevChat({ mode = 'unauthenticated', userEmail, userName }) {
  const router = useRouter()
  const [messages, setMessages] = useState([])
  const [typing, setTyping] = useState(false)
  const [availableReplies, setAvailableReplies] = useState([])
  const [stage, setStage] = useState(0) // 0: intro typing, 1: awaiting reply, 2+: convo progressing
  const [booted, setBooted] = useState(false)
  const [inputValue, setInputValue] = useState('')

  // Boot sequence
  useEffect(() => {
    let cancelled = false
    const bootLines = [
      { delay: 200, text: '> establishing secure channel…', className: 'text-white/40' },
      { delay: 600, text: '> handshake: TLS_ECDHE_RSA_WITH_AES_256_GCM', className: 'text-white/40' },
      { delay: 1000, text: '> BLACKLIST STUDIOS · INTERNAL CONTROL PANEL', className: 'gold-text font-bold' },
      { delay: 1500, text: '> connection encrypted · logs monitored', className: 'text-white/40' },
    ]
    bootLines.forEach((b, i) => {
      setTimeout(() => {
        if (cancelled) return
        setMessages(m => [...m, { who: 'system', text: b.text, className: b.className, mono: true }])
        if (i === bootLines.length - 1) {
          setTimeout(() => {
            if (cancelled) return
            setBooted(true)
            startConversation()
          }, 400)
        }
      }, b.delay)
    })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const addDevMessage = (text, opts = {}) => {
    setTyping(true)
    const typeTime = Math.min(1800, 400 + text.length * 25)
    return new Promise(resolve => {
      setTimeout(() => {
        setTyping(false)
        setMessages(m => [...m, { who: 'dev', text, ...opts }])
        resolve()
      }, typeTime)
    })
  }

  const startConversation = async () => {
    const script = DEV_SCRIPTS[mode] || DEV_SCRIPTS.unauthenticated
    if (mode === 'forbidden' && userEmail) {
      await addDevMessage(`Signed-in account: ${userEmail}` + (userName ? ` (${userName})` : ''), { mono: true, dim: true })
      await new Promise(r => setTimeout(r, 400))
    }
    for (const line of script) {
      await addDevMessage(line.text)
      await new Promise(r => setTimeout(r, 350))
    }
    setAvailableReplies(QUICK_REPLIES[mode] || [])
    setStage(1)
  }

  const handleQuickReply = async (reply) => {
    // Push the user's message
    setMessages(m => [...m, { who: 'user', text: reply.text }])
    setAvailableReplies([])
    await new Promise(r => setTimeout(r, 300))
    await addDevMessage(reply.reply)
    // Show the CTA after a beat
    await new Promise(r => setTimeout(r, 500))
    setStage(2)
  }

  const handleFreeSend = async (e) => {
    e.preventDefault()
    const text = inputValue.trim()
    if (!text) return
    setMessages(m => [...m, { who: 'user', text }])
    setInputValue('')
    setAvailableReplies([])
    await new Promise(r => setTimeout(r, 300))
    const canned = [
      "Got it. I'm logging this on my end.",
      "Interesting. Sam will take a look.",
      "I'll pass that along. In the meantime, you need proper credentials to go further.",
      "Right. Hit that authenticate button if you want in, otherwise the home page is that way 👇",
    ]
    await addDevMessage(canned[Math.floor(Math.random() * canned.length)])
    await new Promise(r => setTimeout(r, 400))
    setStage(2)
  }

  const goHome = () => router.push('/')
  const goLogin = () => router.push('/login?callbackUrl=/admin')

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 overflow-y-auto" style={{ background: '#050505' }}>
      <div className="w-full max-w-2xl my-auto">
        {/* Status bar */}
        <div className="flex items-center justify-between px-4 py-2 rounded-t-sm font-mono text-[10px] sm:text-xs uppercase tracking-widest"
          style={{ background: '#0c0c0c', borderBottom: '1px solid #1a1a1a', color: '#6B6558' }}>
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-red-500/70" />
            <span className="inline-block w-2 h-2 rounded-full bg-yellow-500/70" />
            <span className="inline-block w-2 h-2 rounded-full bg-green-500/70" />
            <span className="ml-2 hidden sm:inline">dle-secure-chat.sh</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1"><Wifi size={10} /> ENCRYPTED</span>
            <Lock size={10} />
          </div>
        </div>

        {/* Chat body */}
        <div className="px-3 sm:px-5 py-4 sm:py-6 max-h-[75vh] overflow-y-auto"
          style={{ background: 'linear-gradient(180deg, #0a0a0a 0%, #050505 100%)' }}
          id="dev-chat-scroll">
          {/* Messages */}
          <div className="space-y-3">
            {messages.map((m, i) => {
              if (m.who === 'system') {
                return (
                  <div key={i} className={`font-mono text-[11px] sm:text-xs ${m.className || 'text-white/50'}`}>
                    {m.text}
                  </div>
                )
              }
              if (m.who === 'dev') {
                return (
                  <div key={i} className="flex items-start gap-2.5">
                    <div className="w-8 h-8 flex-shrink-0 rounded-full flex items-center justify-center text-xs font-bold gold-text"
                      style={{ background: 'var(--gold-dim)', border: '1px solid var(--gold)' }}>
                      <Terminal size={14} />
                    </div>
                    <div className="max-w-[75%]">
                      <div className="text-[10px] uppercase tracking-widest font-semibold mb-1 gold-text">
                        Sam · Developer
                      </div>
                      <div className="px-3.5 py-2.5 rounded-2xl rounded-tl-sm text-sm"
                        style={{ background: '#141414', color: '#E8E3D5', border: '1px solid #1f1f1f' }}>
                        {m.mono ? (
                          <span className="font-mono text-xs" style={{ color: m.dim ? '#6B6558' : '#C9A84C' }}>{m.text}</span>
                        ) : m.text}
                      </div>
                    </div>
                  </div>
                )
              }
              // user
              return (
                <div key={i} className="flex items-start gap-2.5 justify-end">
                  <div className="max-w-[75%]">
                    <div className="text-[10px] uppercase tracking-widest font-semibold mb-1 text-right"
                      style={{ color: 'var(--text-muted)' }}>
                      You
                    </div>
                    <div className="px-3.5 py-2.5 rounded-2xl rounded-tr-sm text-sm text-dark"
                      style={{ background: 'var(--gold)' }}>
                      {m.text}
                    </div>
                  </div>
                  <div className="w-8 h-8 flex-shrink-0 rounded-full flex items-center justify-center text-xs font-bold"
                    style={{ background: '#1a1a1a', color: 'var(--gold)', border: '1px solid #2a2a2a' }}>
                      <MessageSquare size={13} />
                    </div>
                </div>
              )
            })}

            {typing && (
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 flex-shrink-0 rounded-full flex items-center justify-center gold-text"
                  style={{ background: 'var(--gold-dim)', border: '1px solid var(--gold)' }}>
                  <Terminal size={14} />
                </div>
                <div className="px-3.5 py-3 rounded-2xl rounded-tl-sm"
                  style={{ background: '#141414', border: '1px solid #1f1f1f' }}>
                  <span className="inline-flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-white/40 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-white/40 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-white/40 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Quick replies */}
          {booted && stage === 1 && availableReplies.length > 0 && !typing && (
            <div className="mt-5 flex flex-wrap gap-2 justify-end">
              {availableReplies.map((r, i) => (
                <button key={i}
                  onClick={() => handleQuickReply(r)}
                  className="px-3 py-1.5 text-xs rounded-full transition-all hover:scale-[1.03]"
                  style={{ background: 'transparent', color: 'var(--gold)', border: '1px solid var(--gold-dim)' }}>
                  {r.text}
                </button>
              ))}
            </div>
          )}

          {/* Free input — after quick replies are exhausted */}
          {booted && stage === 2 && !typing && (
            <form onSubmit={handleFreeSend} className="mt-5 flex gap-2">
              <input
                type="text"
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                placeholder="Type a message…"
                className="flex-1 bg-black/60 px-3.5 py-2.5 text-sm rounded-full outline-none font-mono"
                style={{ border: '1px solid #1f1f1f', color: '#E8E3D5' }}
                autoFocus
              />
              <button type="submit"
                className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-transform hover:scale-105 active:scale-95"
                style={{ background: 'var(--gold)', color: '#0A0A0A' }}>
                <Send size={15} className="ml-0.5" />
              </button>
            </form>
          )}
        </div>

        {/* Action bar */}
        <div className="px-4 py-4 rounded-b-sm flex flex-col sm:flex-row gap-2.5"
          style={{ background: '#0c0c0c', borderTop: '1px solid #1a1a1a' }}>
          {mode === 'unauthenticated' ? (
            <>
              <button onClick={goLogin}
                className="flex-1 btn-gold py-2.5 text-xs sm:text-sm inline-flex items-center justify-center gap-2">
                <Shield size={14} /> Authenticate with Google
              </button>
              <button onClick={goHome}
                className="btn-dark px-5 py-2.5 text-xs sm:text-sm inline-flex items-center justify-center gap-2">
                <ArrowLeft size={14} /> Back to Site
              </button>
            </>
          ) : (
            <>
              <a href="mailto:ssammuelbarrientos@gmail.com?subject=Admin%20Access%20Request%20-%20Blacklist%20Studios"
                className="flex-1 btn-gold py-2.5 text-xs sm:text-sm inline-flex items-center justify-center gap-2 text-center">
                <MessageSquare size={14} /> Email Sam for Access
              </a>
              <button onClick={goHome}
                className="btn-dark px-5 py-2.5 text-xs sm:text-sm inline-flex items-center justify-center gap-2">
                <ArrowLeft size={14} /> Back to Site
              </button>
            </>
          )}
        </div>

        {/* Footer line */}
        <p className="text-center text-[10px] font-mono mt-3 tracking-wider" style={{ color: '#3d3830' }}>
          BLACKLIST STUDIOS · UNAUTHORIZED ACCESS IS LOGGED · v1.0
        </p>
      </div>

      <style jsx>{`
        #dev-chat-scroll::-webkit-scrollbar { width: 6px; }
        #dev-chat-scroll::-webkit-scrollbar-track { background: transparent; }
        #dev-chat-scroll::-webkit-scrollbar-thumb { background: #1f1f1f; border-radius: 3px; }
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
          30% { transform: translateY(-4px); opacity: 1; }
        }
        .animate-bounce { animation: bounce 1s infinite; }
      `}</style>
    </div>
  )
}

/* =========================================================================
   OVERVIEW
   ========================================================================= */
function OverviewView({ stats, onTab, perms }) {
  const spark = stats?.sparkline || []
  const maxPlays = Math.max(1, ...spark.map(s => s.plays))
  const maxDowns = Math.max(1, ...spark.map(s => s.downloads))
  const overallMax = Math.max(maxPlays, maxDowns)

  const quickLinks = []
  if (perms.canArtists) quickLinks.push({ id: 'artists', label: 'Artists', icon: Users, desc: 'Manage artists & groups' })
  if (perms.canMusic) quickLinks.push({ id: 'music', label: 'Music', icon: Music, desc: 'Upload tracks & manage genres' })
  if (perms.canAnalytics) quickLinks.push({ id: 'musicactivity', label: 'Analytics', icon: Activity, desc: 'Plays & downloads' })
  if (perms.canDonations) {
    quickLinks.push({ id: 'donations', label: 'Gifts', icon: BarChart3, desc: 'View fan gifts' })
    quickLinks.push({ id: 'products', label: 'Products', icon: Package, desc: 'Manage TikTok Live gifts' })
  }
  if (perms.canAnnouncements) quickLinks.push({ id: 'announcements', label: 'Announcements', icon: Megaphone, desc: 'Pop-up greetings & promos' })
  if (perms.canManageAdmins) quickLinks.push({ id: 'admins', label: 'Admins', icon: Shield, desc: 'Manage admins & co-owners' })

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {perms.canArtists && (
          <StatCard label="Total Artists" value={(stats?.artists ?? 0).toLocaleString()} icon={Users} accent="gold" />
        )}
        {perms.canMusic && (
          <StatCard label="Total Tracks" value={(stats?.tracks ?? 0).toLocaleString()} icon={Music} />
        )}
        {perms.canMusic && (
          <StatCard label="Genres" value={(stats?.genres ?? 0).toLocaleString()} icon={Disc3} />
        )}
        {perms.canAnalytics && (
          <StatCard
            label="Plays (Last 7 days)"
            value={(stats?.playsLast7 ?? 0).toLocaleString()}
            sub={`${(stats?.totalPlays ?? 0).toLocaleString()} all-time`}
            icon={Play}
            accent="green"
          />
        )}
        {perms.canAnalytics && (
          <StatCard
            label="Downloads (7d)"
            value={(stats?.downloadsLast7 ?? 0).toLocaleString()}
            sub={`${(stats?.uniqueListeners ?? 0).toLocaleString()} unique listeners`}
            icon={DownloadCloud}
            accent="blue"
          />
        )}
        {perms.canDonations && (
          <StatCard
            label="Total Revenue"
            value={formatPHP((stats?.totalRevenue ?? 0) / 100)}
            sub={`${formatPHP((stats?.revenueLast30 ?? 0) / 100)} in last 30 days`}
            icon={BarChart3}
            accent="gold"
          />
        )}
        {perms.canDonations && (
          <StatCard
            label="Gifts Received"
            value={(stats?.totalGifts ?? 0).toLocaleString()}
            sub={`${stats?.giftsLast30 ?? 0} completed last 30d`}
            icon={BarChart3}
          />
        )}
        {perms.canAnnouncements && (
          <StatCard
            label="Active Pop-ups"
            value={(stats?.announcements ?? 0).toLocaleString()}
            sub="Site-wide greetings"
            icon={Megaphone}
          />
        )}
        {perms.isSuperAdmin && (
          <StatCard
            label="Team Admins"
            value={(stats?.adminCount ?? 0).toLocaleString()}
            sub="Managed accounts"
            icon={Shield}
          />
        )}
      </div>

      {/* Sparkline */}
      {perms.canAnalytics && spark.length > 0 && (
        <div className="surface-card p-4 sm:p-6 rounded-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-display text-lg sm:text-xl uppercase flex items-center gap-2" style={{ color: 'var(--text)' }}>
                <LineChart size={18} className="gold-text" /> Listener Activity — Last 7 Days
              </h3>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                ▶ Plays &nbsp;·&nbsp; <span style={{ color: '#60a5fa' }}>⬇ Downloads</span>
              </p>
            </div>
            <button
              onClick={() => onTab('musicactivity')}
              className="text-[11px] uppercase tracking-widest font-semibold gold-text hover:opacity-80 flex items-center gap-1"
            >
              View All <ArrowLeft size={12} style={{ transform: 'rotate(180deg)' }} />
            </button>
          </div>
          <div className="flex items-end gap-1 sm:gap-2 h-[90px] sm:h-[110px] px-1">
            {spark.map((d, i) => (
              <div key={i} className="spark-bar" title={`${d.label}: ${d.plays} plays, ${d.downloads} downloads`}>
                <div className="w-full flex items-end justify-center gap-[2px] h-full">
                  <div
                    className="bar"
                    style={{ height: `${(d.plays / overallMax) * 100}%`, minHeight: d.plays > 0 ? '4px' : '0' }}
                  />
                  <div
                    className="bar down"
                    style={{ height: `${(d.downloads / overallMax) * 100}%`, minHeight: d.downloads > 0 ? '4px' : '0' }}
                  />
                </div>
                <div className="lbl">{d.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick links */}
      <div className="surface-card p-4 sm:p-6 rounded-sm">
        <h3 className="font-display text-lg sm:text-xl uppercase flex items-center gap-2 mb-4" style={{ color: 'var(--text)' }}>
          <LayoutDashboard size={18} className="gold-text" /> Quick Actions
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {quickLinks.map(q => {
            const Icon = q.icon
            return (
              <button
                key={q.id}
                onClick={() => onTab(q.id)}
                className="flex items-center gap-3 p-3.5 text-left rounded-sm transition-all hover:translate-y-[-2px]"
                style={{
                  background: 'var(--bg-elev)',
                  border: '1px solid var(--border)',
                }}
              >
                <div className="admin-stat-icon flex-shrink-0">
                  <Icon size={17} />
                </div>
                <div className="min-w-0">
                  <p className="font-display uppercase text-sm tracking-wide" style={{ color: 'var(--text)' }}>{q.label}</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{q.desc}</p>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {perms.isPrimaryOwner && (
        <Callout tone="gold" icon={Crown}>
          <strong className="font-semibold">Primary Owner:</strong> Use the <strong>Admins</strong> tab to invite team members as Admins or promote them to <strong>Co-Owner</strong>.
          Co-Owners have full access to everything <em>except</em> managing other admins. Only you can add/remove/promote people.
        </Callout>
      )}
    </div>
  )
}

/* =========================================================================
   ARTISTS MANAGER
   ========================================================================= */
function ArtistsManager({ artists, onRefresh }) {
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', title: '', bio: '', image: '', videoUrl: '', isGroup: false, groupId: null })
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState('')

  const groups = artists.filter(a => a.isGroup)
  // Build a quick lookup: groupId → group doc, and groupId → array of member docs
  const groupById = useMemo(() => {
    const m = new Map()
    groups.forEach(g => m.set(String(g._id), g))
    return m
  }, [groups])
  const membersByGroupId = useMemo(() => {
    const m = new Map()
    artists.forEach(a => {
      if (!a.isGroup && a.groupId) {
        const key = String(a.groupId)
        if (!m.has(key)) m.set(key, [])
        m.get(key).push(a)
      }
    })
    return m
  }, [artists])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return artists

    // Direct text-match on an artist's own fields
    const matchesSelf = a =>
      a.name?.toLowerCase().includes(q) ||
      a.title?.toLowerCase().includes(q) ||
      a.bio?.toLowerCase().includes(q)

    // A member matches if their parent GROUP matches the query
    const matchesParentGroup = a => {
      if (a.isGroup || !a.groupId) return false
      const g = groupById.get(String(a.groupId))
      return !!(g && matchesSelf(g))
    }

    // A group matches if ANY of its members match the query (so searching
    // a member name also surfaces their group in the results)
    const matchesMember = a => {
      if (!a.isGroup) return false
      const members = membersByGroupId.get(String(a._id)) || []
      return members.some(matchesSelf)
    }

    return artists.filter(a => matchesSelf(a) || matchesParentGroup(a) || matchesMember(a))
  }, [artists, query, groupById, membersByGroupId])

  const reset = () => setEditing(null) || setForm({ name: '', title: '', bio: '', image: '', videoUrl: '', isGroup: false, groupId: null })

  const save = async e => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = { ...form, groupId: (!form.groupId || form.groupId === '' || form.isGroup) ? null : form.groupId }
      const url = editing ? `/api/artists/${editing._id}` : '/api/artists'
      const method = editing ? 'PUT' : 'POST'
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const data = await res.json().catch(() => ({}))
      if (res.status === 409 && data.duplicate) {
        if (window.confirm(`⚠️ ${data.error}\n\nClick OK to add anyway, or Cancel to change.`)) {
          const res2 = await fetch('/api/artists', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, forceCreate: true }) })
          const data2 = await res2.json().catch(() => ({}))
          if (res2.ok) { toast.success('Artist added (duplicate name)'); reset(); onRefresh() }
          else toast.error(data2.error || 'Failed')
        }
      } else if (res.ok) {
        toast.success(editing ? 'Artist updated' : 'Artist added')
        reset(); onRefresh()
      } else toast.error(data.error || 'Error saving artist')
    } catch (err) { toast.error(err.message) }
    setSaving(false)
  }

  const del = async id => {
    if (!confirm('Delete this artist?')) return
    const res = await fetch(`/api/artists/${id}`, { method: 'DELETE' })
    if (res.ok) { toast.success('Deleted'); onRefresh() }
    else toast.error('Failed to delete')
  }

  const startEdit = a => {
    setEditing(a)
    const groupIdStr = a.groupId ? (typeof a.groupId === 'object' ? a.groupId.toString() : String(a.groupId)) : ''
    setForm({ name: a.name, title: a.title || '', bio: a.bio || '', image: a.image || '', videoUrl: a.videoUrl || '', isGroup: a.isGroup || false, groupId: groupIdStr || null })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

const uploadFile = async (e, field) => {
    const file = e.target.files?.[0]
    if (!file) return
    const fd = new FormData()
    fd.append('file', file)
    fd.append('folder', field === 'image' ? 'images' : 'videos')

    // Organize artist media into a folder based on the group/artist:
    //   - A group uses its own name.
    //   - A group member uses the parent group's name.
    //   - A solo artist uses the artist's own name.
    // Artist videos therefore land in:
    //   dle-entertainment/videos/<Group Name>/<original filename>
    if (field === 'image' || field === 'videoUrl') {
      let subfolder = ''
      if (form.isGroup && form.name?.trim()) {
        subfolder = form.name.trim()
      } else if (!form.isGroup && form.groupId) {
        const parent = groups.find(g => String(g._id) === String(form.groupId))
        if (parent?.name) subfolder = parent.name
      } else if (form.name?.trim()) {
        subfolder = form.name.trim()
      }
      if (subfolder) fd.append('subfolder', subfolder)
    }

    const res = await fetch('/api/upload', { method: 'POST', body: fd })
    const d = await res.json()
    if (d.url) { setForm({ ...form, [field]: d.url }); toast.success('Uploaded!') }
    else toast.error(d.error || 'Upload failed')
  }

  const groupList = filtered.filter(a => a.isGroup)
  const soloList = filtered.filter(a => !a.isGroup)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 md:gap-6 min-w-0">
      <form onSubmit={save} className="surface-card p-4 sm:p-6 space-y-3.5 sm:space-y-4 h-fit order-2 lg:order-1 lg:col-span-2 min-w-0 rounded-sm">
        <div className="flex items-center gap-2 mb-2 pb-3" style={{ borderBottom: '1px solid var(--border)' }}>
          <Users size={16} className="gold-text" />
          <h3 className="font-display text-lg sm:text-xl uppercase" style={{ color: 'var(--text)' }}>
            {editing ? 'Edit Artist' : 'Add New Artist'}
          </h3>
        </div>
        <input required placeholder="Artist Name *" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="form-input" />
        <input placeholder="Title (e.g. Vocal Powerhouse)" value={form.title} onChange={e => setForm({...form, title: e.target.value})} className="form-input" />
        <textarea rows={3} placeholder="Bio" value={form.bio} onChange={e => setForm({...form, bio: e.target.value})} className="form-input resize-none" />
        <label className="flex items-center gap-2.5 text-sm cursor-pointer" style={{ color: 'var(--text-muted)' }}>
          <input type="checkbox" checked={form.isGroup} onChange={e => setForm({...form, isGroup: e.target.checked, groupId: null})} className="accent-gold w-4 h-4" />
          <span>This is a group</span>
        </label>
        {!form.isGroup && groups.length > 0 && (
          <div>
            <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-2 font-semibold" style={{ color: 'var(--text-dim)' }}>Member of Group (optional)</label>
            <select value={form.groupId || ''} onChange={e => setForm({...form, groupId: e.target.value || null})} className="form-input">
              <option value="">— Solo Artist (no group) —</option>
              {groups.map(g => <option key={g._id} value={g._id}>{g.name}</option>)}
            </select>
          </div>
        )}
        <div>
          <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-2 font-semibold" style={{ color: 'var(--text-dim)' }}>Image</label>
          <input type="file" accept="image/*" onChange={e => uploadFile(e, 'image')} className="text-[10px] sm:text-xs mb-2 block w-full min-w-0 truncate" style={{ color: 'var(--text-muted)' }} />
          <input placeholder="or paste URL" value={form.image} onChange={e => setForm({...form, image: e.target.value})} className="form-input" />
          {form.image && <img src={form.image} alt="" className="mt-2 max-h-32 object-contain rounded-sm" style={{ border: '1px solid var(--border)', maxWidth: '100%' }} />}
        </div>
        <div>
          <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-2 font-semibold" style={{ color: 'var(--text-dim)' }}>Opening Video</label>
          <input type="file" accept="video/*" onChange={e => uploadFile(e, 'videoUrl')} className="text-[10px] sm:text-xs mb-2 block w-full min-w-0 truncate" style={{ color: 'var(--text-muted)' }} />
          <input placeholder="YouTube, TikTok, MP4 URL" value={form.videoUrl} onChange={e => setForm({...form, videoUrl: e.target.value})} className="form-input" />
        </div>
        <div className="flex gap-2.5 pt-2">
          <button type="submit" disabled={saving} className="btn-gold flex-1 disabled:opacity-60 text-xs sm:text-sm">
            {saving ? 'Saving…' : (editing ? 'Update Artist' : 'Add Artist')}
          </button>
          {editing && <button type="button" onClick={reset} className="btn-dark">Cancel</button>}
        </div>
      </form>

      <div className="order-1 lg:order-2 lg:col-span-3">
        <SectionTitle icon={Users} title="Artists" count={filtered.length} subtitle={`${groups.length} group${groups.length !== 1 ? 's' : ''}`} />
        <SearchInput value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by artist name, group, title, or bio…" />
        <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
          {filtered.length === 0 && <EmptyState message={query ? 'No artists match your search.' : 'No artists yet. Add one to get started.'} emoji="🎤" />}
          {groupList.map(a => {
            const memberCount = artists.filter(m => m.groupId && String(m.groupId) === String(a._id)).length
            return (
              <div key={a._id} className="flex items-center gap-2.5 sm:gap-3 surface-card p-2.5 sm:p-3.5 min-w-0 rounded-sm hover:border-[var(--gold-dim)] transition-colors">
                <ListItemAvatar letter={a.name?.[0]} src={a.image} />
                <div className="flex-1 min-w-0">
                  <p className="font-display uppercase truncate text-sm sm:text-base flex items-center gap-1.5 flex-wrap" style={{ color: 'var(--text)' }}>
                    {a.name}
                    <span className="text-[9px] sm:text-[10px] gold-text px-1.5 py-0.5 font-semibold tracking-wider" style={{ background: 'var(--gold-dim)' }}>GROUP</span>
                  </p>
                  <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{a.title || '—'}</p>
                  <p className="text-[10px] mt-0.5 gold-text/80 font-medium">{memberCount} member{memberCount !== 1 ? 's' : ''}</p>
                </div>
                <button onClick={() => startEdit(a)} className="p-1.5 sm:p-2 flex-shrink-0 rounded-sm transition-colors hover:bg-[var(--gold-dim)]" style={{ color: 'var(--text-muted)' }} title="Edit"><Edit size={15} /></button>
                <button onClick={() => del(a._id)} className="p-1.5 sm:p-2 flex-shrink-0 rounded-sm transition-colors hover:bg-red-500/10 text-red-400/60 hover:text-red-400" title="Delete"><Trash2 size={15} /></button>
              </div>
            )
          })}
          {soloList.map(a => {
            const parentGroup = a.groupId ? groups.find(g => String(g._id) === String(a.groupId)) : null
            return (
              <div key={a._id} className="flex items-center gap-2.5 sm:gap-3 surface-card p-2.5 sm:p-3.5 min-w-0 rounded-sm hover:border-[var(--gold-dim)] transition-colors">
                <ListItemAvatar letter={a.name?.[0]} src={a.image} />
                <div className="flex-1 min-w-0">
                  <p className="font-display uppercase truncate text-sm sm:text-base" style={{ color: 'var(--text)' }}>{a.name}</p>
                  <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                    {a.title || '—'}{parentGroup && <span className="gold-text/80"> · {parentGroup.name}</span>}
                  </p>
                </div>
                <button onClick={() => startEdit(a)} className="p-1.5 sm:p-2 flex-shrink-0 rounded-sm transition-colors hover:bg-[var(--gold-dim)]" style={{ color: 'var(--text-muted)' }} title="Edit"><Edit size={15} /></button>
                <button onClick={() => del(a._id)} className="p-1.5 sm:p-2 flex-shrink-0 rounded-sm transition-colors hover:bg-red-500/10 text-red-400/60 hover:text-red-400" title="Delete"><Trash2 size={15} /></button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/* =========================================================================
   MUSIC MANAGER
   ========================================================================= */
// Clean a name for use as a filesystem/Cloudinary folder (no slashes, no dots, no weird chars).
function toFolderName(name) {
  return String(name || '').trim().replace(/[\\/]/g, '-').replace(/\.+/g, '-').replace(/[^a-zA-Z0-9_\- .]/g, '_').replace(/\s+/g, ' ').slice(0, 60)
}

function MusicManager({ tracks, genres, onRefresh }) {
  const [form, setForm] = useState({ title: '', artistName: '', audioUrl: '', audioPublicId: '', coverImage: '', coverPublicId: '', album: '', genreId: '' })
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState('')
  const [genreFilter, setGenreFilter] = useState('all')
  const [uploadingAudio, setUploadingAudio] = useState(false)
  const [uploadingCover, setUploadingCover] = useState(false)
  const [uploadingGenreCover, setUploadingGenreCover] = useState(null) // genreId being uploaded to

  // Genre manager state
  const [showGenres, setShowGenres] = useState(false)
  const [newGenreName, setNewGenreName] = useState('')
  const [newGenreCover, setNewGenreCover] = useState('')
  const [newGenreCoverPublicId, setNewGenreCoverPublicId] = useState('')
  const [addingGenre, setAddingGenre] = useState(false)
  const [editingGenre, setEditingGenre] = useState(null)
  const [editGenreName, setEditGenreName] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = tracks
    if (genreFilter !== 'all') {
      list = list.filter(t => t.genreId && String(t.genreId) === String(genreFilter))
    }
    if (!q) return list
    return list.filter(t =>
      t.title?.toLowerCase().includes(q) ||
      t.artistName?.toLowerCase().includes(q) ||
      t.album?.toLowerCase().includes(q) ||
      t.genreName?.toLowerCase().includes(q)
    )
  }, [tracks, query, genreFilter])

  // Sort genres: by order then by trackCount desc then name
  const sortedGenres = useMemo(() => {
    return [...(genres || [])].sort((a, b) => {
      if ((a.order || 0) !== (b.order || 0)) return (a.order || 0) - (b.order || 0)
      if ((b.trackCount || 0) !== (a.trackCount || 0)) return (b.trackCount || 0) - (a.trackCount || 0)
      return (a.name || '').localeCompare(b.name || '')
    })
  }, [genres])

  const reset = () => {
    setForm({ title: '', artistName: '', audioUrl: '', audioPublicId: '', coverImage: '', coverPublicId: '', album: '', genreId: '' })
    setEditing(null)
  }
  const startEdit = t => {
    setEditing(t)
    setForm({
      title: t.title || '',
      artistName: t.artistName || '',
      audioUrl: t.audioUrl || '',
      audioPublicId: t.audioPublicId || '',
      coverImage: t.coverImage || '',
      coverPublicId: t.coverPublicId || '',
      album: t.album || '',
      genreId: t.genreId ? String(t.genreId) : '',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const save = async e => {
    e.preventDefault()
    if (!form.audioUrl && !editing) { toast.error('Please upload an audio file first or paste an audio URL'); return }
    if (!form.title.trim()) { toast.error('Track title is required'); return }
    if (!form.artistName.trim()) { toast.error('Artist name is required'); return }
    setSaving(true)
    try {
      const payload = {
        title: form.title.trim(),
        artistName: form.artistName.trim(),
        audioUrl: form.audioUrl,
        audioPublicId: form.audioPublicId || '',
        coverImage: form.coverImage,
        coverPublicId: form.coverPublicId || '',
        album: form.album.trim(),
        genreId: form.genreId || null,
        artistId: null,
      }
      const url = editing ? `/api/music/${editing._id}` : '/api/music'
      const method = editing ? 'PUT' : 'POST'
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const data = await res.json().catch(() => ({}))
      if (res.ok) { toast.success(editing ? 'Track updated!' : 'Track added!'); reset(); onRefresh() }
      else toast.error(data.error || 'Failed to save track.')
    } catch (err) { toast.error(err.message || 'Failed to save') }
    setSaving(false)
  }

  const del = async id => {
    if (!confirm('Delete this track?')) return
    const res = await fetch(`/api/music/${id}`, { method: 'DELETE' })
    if (res.ok) { toast.success('Track deleted'); onRefresh(); if (editing && editing._id === id) reset() }
    else { const d = await res.json().catch(() => ({})); toast.error(d.error || 'Failed to delete') }
  }

  const uploadFile = async (e, field, folder) => {
    const file = e.target.files?.[0]; if (!file) return
    // Set loading state for the specific media type
    if (field === 'audioUrl') setUploadingAudio(true)
    if (field === 'coverImage') setUploadingCover(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('folder', folder)
      // Organize audio & track cover images into a subfolder named after the selected genre
      // (e.g. audio/Hip-Hop/song.mp3  and  images/Hip-Hop/cover.jpg)
      if ((folder === 'audio' || folder === 'images') && form.genreId) {
        const g = sortedGenres.find(x => String(x._id) === String(form.genreId))
        if (g?.name) {
          const sub = toFolderName(g.name)
          if (sub) fd.append('subfolder', sub)
        }
      }
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const d = await res.json()
      if (d.url) {
        setForm(prev => ({
          ...prev,
          [field]: d.url,
          // Save Cloudinary public IDs for cleanup later
          ...(field === 'audioUrl' ? { audioPublicId: d.public_id || '' } : {}),
          ...(field === 'coverImage' ? { coverPublicId: d.public_id || '' } : {}),
        }))
        toast.success('Uploaded!')
      } else {
        toast.error(d.error || 'Upload failed')
      }
    } catch (err) {
      toast.error(err.message || 'Upload failed')
    } finally {
      if (field === 'audioUrl') setUploadingAudio(false)
      if (field === 'coverImage') setUploadingCover(false)
      // Reset the file input so selecting the same file twice still triggers onChange
      e.target.value = ''
    }
  }

  // Upload for GENRE covers (saves directly to the genre record, subfolder = genre name)
  const uploadGenreCover = async (e, genre) => {
    const file = e.target.files?.[0]; if (!file) return
    setUploadingGenreCover(genre._id)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('folder', 'genres')
      const sub = toFolderName(genre.name)
      if (sub) fd.append('subfolder', sub)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const d = await res.json()
      if (d.url) {
        const up = await fetch(`/api/genres/${genre._id}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ coverImage: d.url, coverPublicId: d.public_id || '' }),
        })
        if (up.ok) { toast.success('Genre cover updated!'); onRefresh() }
        else { const dd = await up.json().catch(() => ({})); toast.error(dd.error || 'Failed to save genre cover') }
      } else {
        toast.error(d.error || 'Upload failed')
      }
    } catch (err) { toast.error(err.message) }
    finally {
      setUploadingGenreCover(null)
      e.target.value = ''
    }
  }

  const removeGenreCover = async (g) => {
    if (!g.coverImage) return
    if (!confirm(`Remove cover for genre "${g.name}"?`)) return
    try {
      const res = await fetch(`/api/genres/${g._id}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ coverImage: '', coverPublicId: '' }),
      })
      if (res.ok) { toast.success('Genre cover removed'); onRefresh() }
      else toast.error('Failed to remove cover')
    } catch (err) { toast.error(err.message) }
  }

  // --- Genre CRUD helpers ---
  const addGenre = async (e) => {
    e.preventDefault()
    const name = newGenreName.trim()
    if (!name) { toast.error('Enter a genre name'); return }
    setAddingGenre(true)
    try {
      const res = await fetch('/api/genres', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, coverImage: newGenreCover, coverPublicId: newGenreCoverPublicId }),
      })
      const d = await res.json().catch(() => ({}))
      if (res.ok) {
        toast.success(`Genre "${name}" added`)
        setNewGenreName('')
        setNewGenreCover('')
        setNewGenreCoverPublicId('')
        onRefresh()
      }
      else toast.error(d.error || 'Failed to add genre')
    } catch (err) { toast.error(err.message) }
    setAddingGenre(false)
  }

  // Upload cover for a NEW genre being created (before save)
  const uploadNewGenreCover = async (e) => {
    const file = e.target.files?.[0]; if (!file) return
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('folder', 'genres')
      // New genre doesn't have an ID yet — use the typed name as subfolder
      const sub = toFolderName(newGenreName || 'new-genre')
      if (sub) fd.append('subfolder', sub)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const d = await res.json()
      if (d.url) {
        setNewGenreCover(d.url)
        setNewGenreCoverPublicId(d.public_id || '')
        toast.success('Cover uploaded!')
      } else { toast.error(d.error || 'Upload failed') }
    } catch (err) { toast.error(err.message) }
    e.target.value = ''
  }

  const startEditGenre = (g) => { setEditingGenre(g); setEditGenreName(g.name) }
  const cancelEditGenre = () => { setEditingGenre(null); setEditGenreName('') }
  const saveGenre = async () => {
    if (!editingGenre) return
    const name = editGenreName.trim()
    if (!name) { toast.error('Genre name cannot be empty'); return }
    try {
      const res = await fetch(`/api/genres/${editingGenre._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      const d = await res.json().catch(() => ({}))
      if (res.ok) { toast.success('Genre renamed'); setEditingGenre(null); onRefresh() }
      else toast.error(d.error || 'Failed to update genre')
    } catch (err) { toast.error(err.message) }
  }
  const deleteGenre = async (g) => {
    if (!confirm(`Delete genre "${g.name}"?\n\nTracks in this genre will become uncategorized.`)) return
    try {
      const res = await fetch(`/api/genres/${g._id}`, { method: 'DELETE' })
      if (res.ok) { toast.success('Genre deleted'); if (genreFilter === g._id) setGenreFilter('all'); onRefresh() }
      else { const d = await res.json().catch(() => ({})); toast.error(d.error || 'Failed to delete') }
    } catch (err) { toast.error(err.message) }
  }

  const isEditing = id => editing && editing._id === id

  return (
    <div className="space-y-5">
      {/* ===== GENRES MANAGER (collapsible) ===== */}
      <div className="surface-card rounded-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setShowGenres(!showGenres)}
          className="w-full flex items-center justify-between p-4 sm:p-5 hover:bg-[var(--gold-dim)]/30 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <Disc3 size={18} className="gold-text" />
            <h3 className="font-display text-lg sm:text-xl uppercase" style={{ color: 'var(--text)' }}>
              Genres
            </h3>
            <span
              className="text-xs px-2 py-0.5 rounded-full font-semibold"
              style={{ background: 'var(--gold-dim)', color: 'var(--gold)' }}
            >
              {sortedGenres.length}
            </span>
          </div>
          <span
            className="text-[11px] uppercase tracking-widest font-semibold transition-transform"
            style={{ color: 'var(--text-muted)', transform: showGenres ? 'rotate(180deg)' : 'none' }}
          >
            {showGenres ? '▾ Hide' : '▸ Manage'}
          </span>
        </button>
        {showGenres && (
          <div className="p-4 sm:p-5 pt-0 space-y-4" style={{ borderTop: '1px solid var(--border)' }}>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Create genres here (e.g. <em>Hip-Hop, R&B, OPM, Pop</em>), then assign them to tracks below.
              Genres show up as clickable pills on the public Music page.
            </p>
            <form onSubmit={addGenre} className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  placeholder="New genre name..."
                  value={newGenreName}
                  onChange={e => setNewGenreName(e.target.value)}
                  className="form-input flex-1"
                />
                <button
                  type="submit"
                  disabled={addingGenre}
                  className="btn-gold px-4 inline-flex items-center justify-center gap-1.5 disabled:opacity-60 text-xs sm:text-sm whitespace-nowrap"
                >
                  <Plus size={14} /> {addingGenre ? 'Adding…' : 'Add Genre'}
                </button>
              </div>
              <div className="flex items-center gap-3 p-2.5 rounded-sm" style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)' }}>
                <img
                  src={newGenreCover || DEFAULT_TRACK_COVER}
                  alt=""
                  className="w-12 h-12 rounded-sm object-cover flex-shrink-0"
                  style={{ border: '1px solid var(--border)' }}
                />
                <div className="flex-1 min-w-0">
                  <label className="block text-[10px] uppercase tracking-widest mb-1 font-semibold" style={{ color: 'var(--text-dim)' }}>Genre Cover (optional)</label>
                  <input type="file" accept="image/*" onChange={uploadNewGenreCover} className="text-[10px] sm:text-xs block w-full min-w-0 truncate" style={{ color: 'var(--text-muted)' }} />
                </div>
                {newGenreCover && (
                  <button type="button" onClick={() => { setNewGenreCover(''); setNewGenreCoverPublicId('') }}
                    className="text-[10px] uppercase tracking-widest px-2 py-1 rounded-sm hover:bg-red-500/10 text-red-400/70 hover:text-red-400 flex-shrink-0">
                    Clear
                  </button>
                )}
              </div>
            </form>
            {sortedGenres.length === 0 ? (
              <p className="text-xs italic py-3 text-center" style={{ color: 'var(--text-dim)' }}>
                No genres yet. Add one above to categorize your music.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {sortedGenres.map(g => (
                  <div
                    key={g._id}
                    className="flex items-center gap-2.5 p-2 rounded-sm"
                    style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)' }}
                  >
                    {/* Cover */}
                    <div className="relative flex-shrink-0 group">
                      <img
                        src={g.coverImage || DEFAULT_TRACK_COVER}
                        alt=""
                        className="w-11 h-11 rounded-sm object-cover"
                        style={{ border: '1px solid var(--border)', background: 'var(--bg-card)' }}
                      />
                      <label
                        className="absolute inset-0 rounded-sm cursor-pointer flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{ background: 'rgba(0,0,0,0.7)' }}
                        title={g.coverImage ? 'Change cover' : 'Upload cover'}
                      >
                        <UploadIcon size={13} className="text-white" />
                        <input type="file" accept="image/*" className="hidden" disabled={uploadingGenreCover === g._id}
                          onChange={e => uploadGenreCover(e, g)} />
                      </label>
                    </div>
                    {/* Name + editing */}
                    <div className="flex-1 min-w-0">
                      {editingGenre && editingGenre._id === g._id ? (
                        <div className="flex items-center gap-1">
                          <input
                            autoFocus
                            value={editGenreName}
                            onChange={e => setEditGenreName(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); saveGenre() } if (e.key === 'Escape') cancelEditGenre() }}
                            className="bg-transparent outline-none text-sm flex-1 min-w-0"
                            style={{ color: 'var(--text)', borderBottom: '1px solid var(--gold)' }}
                          />
                          <button type="button" onClick={saveGenre} className="p-1 text-emerald-400 hover:text-emerald-300" title="Save"><Check size={13} /></button>
                          <button type="button" onClick={cancelEditGenre} className="p-1 hover:text-white" style={{ color: 'var(--text-muted)' }} title="Cancel"><X size={13} /></button>
                        </div>
                      ) : (
                        <p className="font-semibold text-sm truncate" style={{ color: 'var(--text)' }}>
                          <Tag size={10} className="gold-text inline mr-1" />{g.name}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-0.5 text-[10px]" style={{ color: 'var(--text-dim)' }}>
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full font-semibold" style={{ background: 'var(--gold-dim)', color: 'var(--gold)' }}>
                          {g.trackCount || 0} track{g.trackCount === 1 ? '' : 's'}
                        </span>
                        <span>
                          {g.coverImage ? '🎨 cover set' : 'no cover (uses BLS logo)'}
                        </span>
                        {uploadingGenreCover === g._id && <span className="text-gold">uploading…</span>}
                      </div>
                    </div>
                    {/* Actions */}
                    <div className="flex items-center gap-0.5 flex-shrink-0">
                      {g.coverImage && (
                        <button type="button" onClick={() => removeGenreCover(g)}
                          className="p-1.5 rounded-sm hover:bg-red-500/10 text-red-400/60 hover:text-red-400" title="Remove cover">
                          <X size={12} />
                        </button>
                      )}
                      {!(editingGenre && editingGenre._id === g._id) && (
                        <button type="button" onClick={() => startEditGenre(g)}
                          className="p-1.5 rounded-sm hover:bg-white/10" style={{ color: 'var(--text-muted)' }} title="Rename">
                          <Edit size={12} />
                        </button>
                      )}
                      <button type="button" onClick={() => deleteGenre(g)}
                        className="p-1.5 rounded-sm hover:bg-red-500/20 text-red-400/60 hover:text-red-400" title="Delete genre">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ===== TRACK UPLOAD / LIST ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 md:gap-6 min-w-0">
        <form onSubmit={save} className="surface-card p-4 sm:p-6 space-y-3.5 sm:space-y-4 h-fit min-w-0 rounded-sm order-2 lg:order-1 lg:col-span-2">
          <div className="flex items-center gap-2 mb-2 pb-3" style={{ borderBottom: '1px solid var(--border)' }}>
            <Music size={16} className="gold-text" />
            <h3 className="font-display text-lg sm:text-xl uppercase" style={{ color: 'var(--text)' }}>{editing ? 'Edit Track' : 'Upload New Track'}</h3>
          </div>
          <input required placeholder="Track Title *" value={form.title} onChange={e => setForm({...form, title: e.target.value})} className="form-input" />
          <div>
            <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-2 font-semibold" style={{ color: 'var(--text-dim)' }}>Artist Name *</label>
            <input required type="text" placeholder="e.g. Juan Dela Cruz, BTS, Sarah G." value={form.artistName} onChange={e => setForm({...form, artistName: e.target.value})} className="form-input" />
          </div>
          <div>
            <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-2 font-semibold" style={{ color: 'var(--text-dim)' }}>Album (optional)</label>
            <input placeholder="Album name" value={form.album} onChange={e => setForm({...form, album: e.target.value})} className="form-input" />
          </div>
          <div>
            <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-2 font-semibold" style={{ color: 'var(--text-dim)' }}>Genre (optional)</label>
            <select
              value={form.genreId}
              onChange={e => setForm({...form, genreId: e.target.value})}
              className="form-input"
            >
              <option value="">— Uncategorized —</option>
              {sortedGenres.map(g => (
                <option key={g._id} value={g._id}>{g.name}{g.trackCount ? ` (${g.trackCount})` : ''}</option>
              ))}
            </select>
            {sortedGenres.length === 0 && (
              <p className="text-[10px] mt-1.5" style={{ color: 'var(--text-dim)' }}>
                Tip: Open the Genres panel above to add genres first.
              </p>
            )}
          </div>
          <div>
            <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-2 font-semibold" style={{ color: 'var(--text-dim)' }}>
              Audio File (MP3/WAV) {editing ? '(leave empty to keep current)' : '*'}
              {form.genreId && sortedGenres.find(g => String(g._id) === String(form.genreId))?.name && (
                <span className="ml-2 normal-case tracking-normal font-normal text-emerald-400">
                  → will save in folder: <strong>{sortedGenres.find(g => String(g._id) === String(form.genreId)).name}</strong>
                </span>
              )}
            </label>
            <input type="file" accept="audio/*" disabled={uploadingAudio} onChange={e => uploadFile(e, 'audioUrl', 'audio')} className="text-[10px] sm:text-xs mb-2 block w-full min-w-0 truncate" style={{ color: 'var(--text-muted)' }} />
            <input placeholder="or paste URL to MP3" value={form.audioUrl} onChange={e => setForm({...form, audioUrl: e.target.value})} className="form-input" />
            {form.audioUrl && (
              <div className="mt-2 p-2.5 rounded-sm" style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)' }}>
                <audio src={form.audioUrl} controls className="w-full max-w-full h-8" style={{maxWidth:"100%"}} />
                <p className="text-emerald-400 text-xs mt-1.5 flex items-center gap-1">✓ Audio ready{uploadingAudio && ' (uploading…)'}</p>
              </div>
            )}
            {uploadingAudio && !form.audioUrl && <p className="text-[11px] gold-text mt-1">Uploading audio…</p>}
          </div>
          <div>
            <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-2 font-semibold" style={{ color: 'var(--text-dim)' }}>
              Cover Image
              <span className="ml-2 normal-case tracking-normal font-normal" style={{ color: 'var(--text-dim)' }}>
                (optional — if left blank, uses the genre cover or BLS logo)
              </span>
            </label>
            <input type="file" accept="image/*" disabled={uploadingCover} onChange={e => uploadFile(e, 'coverImage', 'images')} className="text-[10px] sm:text-xs mb-2 block w-full min-w-0 truncate" style={{ color: 'var(--text-muted)' }} />
            <input placeholder="or paste URL" value={form.coverImage} onChange={e => setForm({...form, coverImage: e.target.value})} className="form-input" />
            <div className="mt-2 flex items-center gap-3">
              <img
                src={form.coverImage || DEFAULT_TRACK_COVER}
                alt="cover preview"
                className="w-16 h-16 rounded-sm object-cover flex-shrink-0"
                style={{ border: '1px solid var(--border)', background: 'var(--bg-elev)' }}
              />
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {form.coverImage
                  ? 'Custom cover for this track.'
                  : (form.genreId && sortedGenres.find(g => String(g._id) === String(form.genreId))?.coverImage
                      ? <>Using <strong style={{ color: 'var(--gold)' }}>{sortedGenres.find(g => String(g._id) === String(form.genreId)).name}</strong> genre cover.</>
                      : 'No cover set — BLS logo will be used.')}
              </p>
              {form.coverImage && (
                <button type="button" onClick={() => setForm({ ...form, coverImage: '', coverPublicId: '' })}
                  className="ml-auto text-[10px] uppercase tracking-widest px-2 py-1 rounded-sm hover:bg-red-500/10 text-red-400/70 hover:text-red-400">
                  Clear
                </button>
              )}
            </div>
          </div>
          <div className="flex gap-2.5 pt-2">
            <button type="submit" disabled={saving || (!editing && !form.audioUrl)} className="btn-gold flex-1 disabled:opacity-60 text-xs sm:text-sm">
              {saving ? 'Saving…' : (editing ? 'Update Track' : 'Add Track')}
            </button>
            {editing && <button type="button" onClick={reset} className="btn-dark">Cancel</button>}
          </div>
        </form>

        <div className="lg:col-span-3 order-1 lg:order-2 min-w-0">
          <SectionTitle icon={Music} title="Tracks" count={filtered.length} subtitle="Click a track to reassign its genre, album, or edit details." />
          <SearchInput value={query} onChange={e => setQuery(e.target.value)} placeholder="Search tracks by title, artist, album, genre…" />

          {/* Genre quick-filter chips on the list */}
          {sortedGenres.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3 -mx-1 px-1">
              <button
                onClick={() => setGenreFilter('all')}
                className={`px-3 py-1 text-[10px] uppercase tracking-wider font-semibold rounded-full transition-colors ${
                  genreFilter === 'all' ? 'gold-text' : ''
                }`}
                style={genreFilter === 'all'
                  ? { background: 'var(--gold-dim)', color: 'var(--gold)' }
                  : { background: 'var(--bg-elev)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}
              >
                All ({tracks.length})
              </button>
              {sortedGenres.map(g => (
                <button
                  key={g._id}
                  onClick={() => setGenreFilter(genreFilter === g._id ? 'all' : g._id)}
                  className={`px-3 py-1 text-[10px] uppercase tracking-wider font-semibold rounded-full transition-colors ${
                    genreFilter === g._id ? 'gold-text' : ''
                  }`}
                  style={genreFilter === g._id
                    ? { background: 'var(--gold-dim)', color: 'var(--gold)' }
                    : { background: 'var(--bg-elev)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}
                >
                  {g.name} ({g.trackCount || 0})
                </button>
              ))}
            </div>
          )}

          <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
            {filtered.length === 0 && <EmptyState message={query || genreFilter !== 'all' ? 'No tracks match your filters.' : 'No tracks yet. Upload one to get started.'} emoji="🎵" />}
            {filtered.map(t => {
              const effectiveCover = t.coverImage || t.genreCover || t.effectiveCover || DEFAULT_TRACK_COVER
              return (
              <div key={t._id} className={`flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3.5 min-w-0 rounded-sm transition-colors surface-card ${isEditing(t._id) ? 'ring-1 ring-gold/40' : ''}`}>
                <img src={effectiveCover} className="w-11 h-11 sm:w-12 sm:h-12 object-cover flex-shrink-0 rounded-sm" style={{ border: '1px solid var(--border)', background: 'var(--bg-elev)' }} onError={(e) => { e.currentTarget.src = DEFAULT_TRACK_COVER }} />
                <div className="flex-1 min-w-0">
                  <p className="font-display uppercase truncate text-sm sm:text-base flex items-center gap-1.5 flex-wrap" style={{ color: 'var(--text)' }}>
                    {t.title}
                    {isEditing(t._id) && <span className="text-[9px] sm:text-[10px] gold-text px-1.5 py-0.5 font-semibold tracking-wider" style={{ background: 'var(--gold-dim)' }}>EDITING</span>}
                  </p>
                  <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                    {t.artistName}
                    {t.album ? <span> • {t.album}</span> : null}
                    {t.genreName ? (
                      <span className="inline-flex items-center gap-1 ml-1.5 px-1.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-semibold" style={{ background: 'var(--gold-dim)', color: 'var(--gold)' }}>
                        <Tag size={9} /> {t.genreName}
                      </span>
                    ) : null}
                  </p>
                </div>
                <button onClick={() => startEdit(t)} className="p-1.5 sm:p-2 flex-shrink-0 rounded-sm transition-colors hover:bg-[var(--gold-dim)]" style={{ color: 'var(--text-muted)' }} title="Edit"><Edit size={15} /></button>
                <button onClick={() => del(t._id)} className="p-1.5 sm:p-2 flex-shrink-0 rounded-sm transition-colors hover:bg-red-500/10 text-red-400/60 hover:text-red-400" title="Delete"><Trash2 size={15} /></button>
              </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

/* =========================================================================
   DONATIONS VIEW (paginated)
   ========================================================================= */
const PER_PAGE = 10

// Tiny checkbox that supports the HTML `indeterminate` state (tri-state for
// "some on this page selected" in the bulk-select header).
function MasterCheckbox({ checked, indeterminate, onChange, title }) {
  const ref = useRef(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = !!indeterminate && !checked
  }, [indeterminate, checked])
  return (
    <input ref={ref} type="checkbox" checked={!!checked} onChange={onChange} title={title}
      className="dle-gold-checkbox" style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#C9A84C' }} />
  )
}

function DonationsView({ isSuperAdmin, canReviewCashApp = false, onRefresh }) {
  const [donations, setDonations] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: PER_PAGE, total: 0, totalPages: 1, hasMore: false })
  const [page, setPage] = useState(1)
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [editingStatus, setEditingStatus] = useState(null)
  const [savingId, setSavingId] = useState(null)
  const [exporting, setExporting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [pageRevenue, setPageRevenue] = useState(0)
  const [reconciling, setReconciling] = useState(false)
  const [syncingId, setSyncingId] = useState(null)
  const [selectedIds, setSelectedIds] = useState(() => new Set()) // SUPER ADMIN bulk-select
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [bulkExporting, setBulkExporting] = useState(false)
  const [cashAppProof, setCashAppProof] = useState(null)
  const [proofLoadingId, setProofLoadingId] = useState(null)
  const [reviewingCashAppId, setReviewingCashAppId] = useState(null)
  const [reviewNote, setReviewNote] = useState('')
  const [fxRate, setFxRate] = useState(58)
  const [notificationEmails, setNotificationEmails] = useState([])
  const [newNotificationEmail, setNewNotificationEmail] = useState('')
  const [notificationSettingsLoading, setNotificationSettingsLoading] = useState(false)
  const [notificationSaving, setNotificationSaving] = useState(false)

  const parseNotificationEmails = value => [...new Set(String(value || '').split(/[\s,;]+/).map(email => email.trim().toLowerCase()).filter(Boolean))]

  useEffect(() => {
    if (!isSuperAdmin) return
    let cancelled = false
    setNotificationSettingsLoading(true)
    fetch('/api/donations/notification-settings', { cache: 'no-store' })
      .then(res => res.json().then(data => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (cancelled) return
        if (ok) setNotificationEmails(Array.isArray(data.emails) ? data.emails : (data.email ? [data.email] : []))
        else toast.error(data.error || 'Could not load notification settings')
      })
      .catch(error => {
        if (!cancelled) toast.error(error.message || 'Could not load notification settings')
      })
      .finally(() => {
        if (!cancelled) setNotificationSettingsLoading(false)
      })
    return () => { cancelled = true }
  }, [isSuperAdmin])

  const addNotificationEmail = () => {
    const additions = parseNotificationEmails(newNotificationEmail)
    if (!additions.length) return
    setNotificationEmails(previous => [...new Set([...previous, ...additions])])
    setNewNotificationEmail('')
  }

  const removeNotificationEmail = email => {
    setNotificationEmails(previous => previous.filter(item => item !== email))
  }

  const saveNotificationEmails = async event => {
    event.preventDefault()
    const pending = parseNotificationEmails(newNotificationEmail)
    const emailsToSave = [...new Set([...notificationEmails, ...pending])]
    setNotificationEmails(emailsToSave)
    setNewNotificationEmail('')
    setNotificationSaving(true)
    try {
      const res = await fetch('/api/donations/notification-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emails: emailsToSave }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || 'Could not save notification emails')
        return
      }
      setNotificationEmails(Array.isArray(data.emails) ? data.emails : [])
      toast.success(data.emails?.length ? `${data.emails.length} gift alert recipient${data.emails.length === 1 ? '' : 's'} saved` : 'Gift order alerts disabled')
    } catch (error) {
      toast.error(error.message || 'Could not save notification emails')
    } finally {
      setNotificationSaving(false)
    }
  }

  useEffect(() => {
    fetch('/api/currency', { cache: 'no-store' })
      .then(res => res.json())
      .then(data => { if (Number.isFinite(Number(data?.rate)) && Number(data.rate) > 0) setFxRate(Number(data.rate)) })
      .catch(() => {})
  }, [])

  useEffect(() => { const t = setTimeout(() => setDebouncedQuery(query.trim()), 350); return () => clearTimeout(t) }, [query])
  // Clear selection when page/filter/search changes — prevents deleting items on other pages the user can't see.
  useEffect(() => { setSelectedIds(new Set()) }, [page, debouncedQuery, statusFilter])

  // Auto-reconcile recent pending donations when the Gifts tab first mounts
  // (webhooks can fail/delay, so this catches up statuses against PayMongo).
  useEffect(() => {
    let cancelled = false
    async function reconcile() {
      try {
        const res = await fetch('/api/donations/reconcile?maxAgeHours=72&limit=50', { method: 'POST' })
        if (cancelled || !res.ok) return
        const d = await res.json().catch(() => ({}))
        if ((d.completed || 0) > 0 || (d.failed || 0) > 0) {
          toast.success(`Synced with PayMongo: ${d.completed || 0} completed, ${d.failed || 0} failed`)
          fetchPage(page)
        }
      } catch (_) { /* ignore — user can click Sync manually */ }
    }
    reconcile()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const fetchPage = async (p = page) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(p), limit: String(PER_PAGE), status: statusFilter })
      if (debouncedQuery) params.set('search', debouncedQuery)
      const res = await fetch(`/api/donations?${params.toString()}`)
      const d = await res.json().catch(() => ({}))
      if (res.ok || res.status === 503) {
        const list = Array.isArray(d.donations) ? d.donations : []
        setDonations(list)
        setPagination(d.pagination || { page: p, limit: PER_PAGE, total: 0, totalPages: 1, hasMore: false })
        setPageRevenue(list.filter(x => x.status === 'completed').reduce((s,x) => s + (x.amount||0), 0) / 100)
      } else toast.error(d.error || 'Failed to load gifts')
    } catch (e) { toast.error(e.message) }
    setLoading(false)
  }

  useEffect(() => { fetchPage(page) /* eslint-disable-next-line */ }, [page, debouncedQuery, statusFilter])
  const refresh = () => { fetchPage(page); onRefresh?.() }

  const exportData = async () => {
    setExporting(true)
    try {
      const params = new URLSearchParams({ status: statusFilter })
      if (debouncedQuery) params.set('search', debouncedQuery)
      const res = await fetch(`/api/donations/export?${params.toString()}`)
      if (!res.ok) { const d = await res.json().catch(() => ({})); toast.error(d.error || 'Export failed'); return }
      const blob = await res.blob()
      const disposition = res.headers.get('content-disposition') || ''
      const match = disposition.match(/filename="?([^"]+)"?/)
      const filename = match ? match[1] : `BLS-Gifts-${new Date().toISOString().slice(0,10)}.xls`
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove()
      window.URL.revokeObjectURL(url)
      toast.success('Exported Excel file')
    } catch (e) { toast.error('Export failed: ' + e.message) }
    setExporting(false)
  }

  const giftEmojis = { food: '🍱', clothes: '👗', gift: '🎁', money: '💝', commissary: '💳', pto: '📅', home3: '🏠', home5: '🏠' }
  const giftLabels = { food: 'Food', clothes: 'Clothes / Outfit', gift: 'Support Gift', money: 'Cash Tip', commissary: 'Artist Commissary', pto: 'Purchase a PTO Day', home3: 'Send Artist Home · 3 Days', home5: 'Send Artist Home · 5 Days' }

  const updateStatus = async (id, newStatus) => {
    setSavingId(id)
    try {
      const res = await fetch(`/api/donations/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: newStatus }) })
      const d = await res.json().catch(() => ({}))
      if (res.ok) { toast.success(`Status changed to ${newStatus}`); setEditingStatus(null); refresh() }
      else { toast.error(d.error || 'Failed'); setEditingStatus(null) }
    } catch (e) { toast.error(e.message); setEditingStatus(null) }
    setSavingId(null)
  }

  const openCashAppProof = async donation => {
    setProofLoadingId(donation._id)
    try {
      const res = await fetch(`/api/donations/cashapp/${donation._id}/proof`, { cache: 'no-store' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || 'Could not load payment screenshot')
        return
      }
      setReviewNote(donation.cashAppReviewNote || '')
      setCashAppProof({ ...data, donation })
    } catch (error) {
      toast.error(error.message || 'Could not load payment screenshot')
    } finally {
      setProofLoadingId(null)
    }
  }

  const reviewCashApp = async decision => {
    const donation = cashAppProof?.donation
    if (!donation || reviewingCashAppId) return
    const action = decision === 'approved' ? 'approve' : decision === 'failed' ? 'mark failed' : 'reject'
    const actionLabel = decision === 'approved' ? 'Approve' : decision === 'failed' ? 'Mark failed' : 'Reject'
    if (!window.confirm(`${actionLabel} Cash App payment ${donation.shortCode || donation._id}?`)) return
    setReviewingCashAppId(donation._id)
    try {
      const res = await fetch(`/api/donations/cashapp/${donation._id}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, note: reviewNote }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || `Could not ${action} Cash App payment`)
        return
      }
      toast.success(decision === 'approved' ? 'Cash App payment approved' : decision === 'failed' ? 'Cash App order marked failed' : 'Cash App proof rejected')
      setCashAppProof(null)
      setReviewNote('')
      refresh()
    } catch (error) {
      toast.error(error.message || `Could not ${action} Cash App payment`)
    } finally {
      setReviewingCashAppId(null)
    }
  }

  const deleteDonation = async (id, info) => {
    if (!confirm(`Delete this gift record?\n\n${info}\n\nThis cannot be undone.`)) return
    try {
      const res = await fetch(`/api/donations/${id}`, { method: 'DELETE' })
      if (res.ok) {
        toast.success('Gift deleted')
        setSelectedIds(prev => { const n = new Set(prev); n.delete(id); return n })
        if (donations.length === 1 && page > 1) setPage(page - 1); else refresh()
      }
      else { const d = await res.json().catch(() => ({})); toast.error(d.error || 'Failed') }
    } catch (e) { toast.error(e.message) }
  }

  // ---- Bulk selection helpers (super admin only) ----
  const toggleSelect = (id) => {
    setSelectedIds(prev => {
      const n = new Set(prev)
      if (n.has(id)) n.delete(id); else n.add(id)
      return n
    })
  }
  const toggleSelectAllOnPage = () => {
    const pageIds = donations.map(d => d._id)
    const allSelected = pageIds.every(id => selectedIds.has(id))
    setSelectedIds(prev => {
      const n = new Set(prev)
      if (allSelected) pageIds.forEach(id => n.delete(id))
      else pageIds.forEach(id => n.add(id))
      return n
    })
  }
  const clearSelection = () => setSelectedIds(new Set())
  const pageIds = donations.map(d => d._id)
  const allOnPageSelected = pageIds.length > 0 && pageIds.every(id => selectedIds.has(id))
  const someOnPageSelected = pageIds.some(id => selectedIds.has(id)) && !allOnPageSelected

  const bulkDelete = async () => {
    const ids = Array.from(selectedIds)
    if (ids.length === 0) return
    if (!confirm(`DELETE ${ids.length} selected gift record(s)?\n\nThis permanently removes them from the database and cannot be undone.`)) return
    setBulkDeleting(true)
    try {
      const res = await fetch('/api/donations/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      })
      const d = await res.json().catch(() => ({}))
      if (res.ok) {
        toast.success(`Deleted ${d.deleted || ids.length} gift record(s)`)
        clearSelection()
        refresh()
      } else {
        toast.error(d.error || 'Bulk delete failed')
      }
    } catch (e) { toast.error(e.message) }
    setBulkDeleting(false)
  }

  const bulkExport = async () => {
    const ids = Array.from(selectedIds)
    if (ids.length === 0) return
    setBulkExporting(true)
    try {
      const params = new URLSearchParams({ ids: ids.join(',') })
      const res = await fetch(`/api/donations/export?${params.toString()}`)
      if (!res.ok) { const d = await res.json().catch(() => ({})); toast.error(d.error || 'Export failed'); return }
      const blob = await res.blob()
      const disposition = res.headers.get('content-disposition') || ''
      const match = disposition.match(/filename="?([^"]+)"?/)
      const filename = match ? match[1] : `BLS-Gifts-Selected-${ids.length}-${new Date().toISOString().slice(0,10)}.xls`
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove()
      window.URL.revokeObjectURL(url)
      toast.success(`Exported ${ids.length} selected record(s)`)
    } catch (e) { toast.error('Export failed: ' + e.message) }
    setBulkExporting(false)
  }

  const syncOne = async (id) => {
    setSyncingId(id)
    try {
      const res = await fetch(`/api/donations/sync/${id}`, { cache: 'no-store' })
      const d = await res.json().catch(() => ({}))
      if (res.ok) {
        if (d.status === 'completed') toast.success('Payment confirmed — marked completed')
        else if (d.status === 'failed') toast('Payment failed (no money received)', { icon: '⚠️' })
        else if (d.remoteStatus === 'pending') toast('Still pending on PayMongo', { icon: '⏳' })
        else toast(`Status: ${d.status}`)
        refresh()
      } else {
        toast.error(d.error || 'Sync failed')
      }
    } catch (e) { toast.error(e.message) }
    setSyncingId(null)
  }

  const reconcileAll = async () => {
    setReconciling(true)
    try {
      const res = await fetch('/api/donations/reconcile?maxAgeHours=720&limit=200', { method: 'POST' })
      const d = await res.json().catch(() => ({}))
      if (res.ok) {
        toast.success(`Checked ${d.checked} — ${d.completed} completed, ${d.failed} failed, ${d.stillPending} still pending`)
        refresh()
      } else {
        toast.error(d.error || 'Reconcile failed')
      }
    } catch (e) { toast.error(e.message) }
    setReconciling(false)
  }

  const statusChipClass = s => ({
    completed: 'chip-completed',
    approved:  'chip-completed',
    failed:    'chip-failed',
    rejected:  'chip-failed',
    refunded:  'chip-refunded',
    pending:   'chip-pending',
    submitted: 'chip-pending',
    awaiting_proof: 'chip-pending',
  }[s] || 'chip-pending')
  const cashAppStatusLabel = s => ({
    awaiting_proof: 'Awaiting proof',
    submitted: 'Submitted',
    approved: 'Approved',
    rejected: 'Rejected',
    failed: 'Failed',
  }[s] || 'Awaiting proof')
  const STATUSES = ['pending', 'completed', 'failed', 'refunded']

  const pageNumbers = useMemo(() => {
    const total = pagination.totalPages || 1, cur = page
    const pages = new Set([1, total, cur, cur-1, cur+1, cur-2, cur+2])
    const arr = [...pages].filter(p => p >= 1 && p <= total).sort((a,b) => a-b)
    const out = []
    for (let i=0; i<arr.length; i++) { if (i>0 && arr[i] - arr[i-1] > 1) out.push(null); out.push(arr[i]) }
    return out
  }, [pagination.totalPages, page])

  const goToPage = p => {
    if (p < 1 || p > pagination.totalPages) return
    setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const pageCompletedCount = donations.filter(d => d.status === 'completed').length
  const pageOtherCount = donations.length - pageCompletedCount
  const showingFrom = pagination.total === 0 ? 0 : (page - 1) * PER_PAGE + 1
  const showingTo = Math.min(pagination.total, page * PER_PAGE)

  const renderMobileStatus = (donation, cashAppStatus) => {
    if (donation.provider === 'cashapp') {
      return canReviewCashApp ? (
        <button type="button" onClick={() => openCashAppProof(donation)} disabled={proofLoadingId === donation._id}
          className={`chip ${statusChipClass(cashAppStatus)} cursor-pointer hover:brightness-125 disabled:opacity-50`}>
          {proofLoadingId === donation._id ? 'Loading…' : cashAppStatusLabel(cashAppStatus)}
        </button>
      ) : (
        <span className={`chip ${statusChipClass(cashAppStatus)}`}>{cashAppStatusLabel(cashAppStatus)}</span>
      )
    }
    if (isSuperAdmin) {
      return editingStatus === donation._id ? (
        <div className="flex items-center gap-1">
          <select defaultValue={donation.status} autoFocus disabled={savingId === donation._id}
            onBlur={event => { if (event.target.value !== donation.status) updateStatus(donation._id, event.target.value); else setEditingStatus(null) }}
            className="max-w-[125px] rounded-sm px-2 py-1 text-[11px] outline-none"
            style={{ background: 'var(--bg-elev)', color: 'var(--text)', border: '1px solid var(--border-strong)' }}>
            {STATUSES.map(statusOption => <option key={statusOption} value={statusOption}>{statusOption}</option>)}
          </select>
          <button type="button" onClick={() => setEditingStatus(null)} className="p-1" style={{ color: 'var(--text-dim)' }} title="Cancel"><X size={12} /></button>
        </div>
      ) : (
        <button type="button" onClick={() => setEditingStatus(donation._id)} className={`chip ${statusChipClass(donation.status)} cursor-pointer hover:brightness-125`}>
          {donation.status} ✎
        </button>
      )
    }
    return <span className={`chip ${statusChipClass(donation.status)}`}>{donation.status}</span>
  }

  const renderMobileActions = donation => (
    <div className="flex flex-wrap gap-2">
      {canReviewCashApp && donation.provider === 'cashapp' && (
        <button type="button" onClick={() => openCashAppProof(donation)} disabled={proofLoadingId === donation._id}
          className="inline-flex min-h-9 items-center justify-center gap-1.5 border border-[#00D64F]/35 bg-[#00D64F]/[0.08] px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#00D64F] disabled:opacity-50">
          <ImageIcon size={13} /> {proofLoadingId === donation._id ? 'Loading…' : (donation.cashAppProofPublicId || donation.cashAppProofUrl ? 'View screenshot' : 'Open order')}
        </button>
      )}
      {isSuperAdmin && donation.provider !== 'cashapp' && (
        <button type="button" onClick={() => syncOne(donation._id)} disabled={syncingId === donation._id}
          className="inline-flex min-h-9 items-center justify-center gap-1.5 border border-blue-400/25 bg-blue-400/[0.08] px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-blue-300 disabled:opacity-50">
          <RefreshCw size={13} className={syncingId === donation._id ? 'animate-spin' : ''} /> {syncingId === donation._id ? 'Syncing…' : 'Sync payment'}
        </button>
      )}
      {isSuperAdmin && (
        <button type="button" onClick={() => deleteDonation(donation._id, `${donation.userName} → ${donation.artistName || 'General'} · ${giftEmojis[donation.giftType]} ${formatPHP(donation.amount / 100)} (${donation.status})`)}
          className="inline-flex min-h-9 items-center justify-center gap-1.5 border border-red-400/25 bg-red-400/[0.08] px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-red-300">
          <X size={13} /> Delete
        </button>
      )}
    </div>
  )

  const cashAppProofStatus = cashAppProof?.reviewStatus || cashAppProof?.donation?.cashAppReviewStatus || (cashAppProof?.donation?.status === 'completed' ? 'approved' : cashAppProof?.donation?.status === 'failed' ? 'failed' : 'awaiting_proof')

  return (
    <div>
      {isSuperAdmin ? (
        <Callout tone="gold" icon={Crown}>
          <strong className="font-semibold">Owner access:</strong> tick the checkbox next to any gift to select it — then
          <strong> Export Selected</strong> or <strong>Delete Selected</strong> from the bar that appears.
          Click a status badge to change a PayMongo record, or use the ✕ to remove one record. Cash App records automatically complete when the buyer submits the required payment screenshot; an unpaid order still awaiting proof can be marked failed. PayMongo statuses auto-update to
          <strong> completed</strong> when PayMongo confirms payment.
        </Callout>
      ) : (
        <Callout tone="info" icon={Eye}>
          You're viewing gifts as an admin. Only the owner can edit or delete gift records; authorized donation admins can view Cash App screenshots. Cash App submissions are automatically approved when the required screenshot is uploaded, while only the owner can mark an unpaid awaiting-proof order failed.
        </Callout>
      )}

      {isSuperAdmin && (
        <section className="surface-card border border-gold/25 bg-gold/[0.04] p-4 sm:p-5 mb-5 sm:mb-6">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-gold">
                <Mail size={16} />
                <p className="text-[10px] uppercase tracking-[0.2em] font-bold">Owner gift-order alerts</p>
              </div>
              <h3 className="font-display text-lg sm:text-xl uppercase mt-1" style={{ color: 'var(--text)' }}>Notify these emails about gift payment activity</h3>
              <p className="text-xs sm:text-sm leading-relaxed mt-1.5 max-w-2xl" style={{ color: 'var(--text-muted)' }}>
                Add up to 10 recipients for PayMongo order alerts and completed Cash App alerts. Cash App buyers still receive no email at order creation; their official receipt and owner alert are sent only after they submit the required screenshot.
              </p>
            </div>
            <form onSubmit={saveNotificationEmails} className="flex w-full lg:w-[360px] flex-col gap-2">
              <div className="flex flex-wrap gap-1.5 min-h-8">
                {notificationEmails.map(email => (
                  <span key={email} className="inline-flex max-w-full items-center gap-1.5 border border-gold/30 bg-gold/10 px-2 py-1 text-[10px] text-gold break-all">
                    <span className="break-all">{email}</span>
                    <button
                      type="button"
                      onClick={() => removeNotificationEmail(email)}
                      disabled={notificationSettingsLoading || notificationSaving}
                      className="flex-shrink-0 text-gold/60 hover:text-white disabled:opacity-40"
                      aria-label={`Remove ${email}`}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
                {!notificationEmails.length && <span className="text-[10px]" style={{ color: 'var(--text-dim)' }}>No recipients configured</span>}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <label htmlFor="gift-notification-email" className="sr-only">Add gift order notification email</label>
                <input
                  id="gift-notification-email"
                  type="text"
                  value={newNotificationEmail}
                  onChange={event => setNewNotificationEmail(event.target.value)}
                  onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addNotificationEmail() } }}
                  placeholder={notificationSettingsLoading ? 'Loading…' : 'Add another email'}
                  disabled={notificationSettingsLoading || notificationSaving}
                  className="form-input min-w-0 flex-1 text-sm"
                />
                <button
                  type="button"
                  onClick={addNotificationEmail}
                  disabled={notificationSettingsLoading || notificationSaving || !newNotificationEmail.trim()}
                  className="btn-dark whitespace-nowrap text-[11px] disabled:opacity-60"
                >
                  Add email
                </button>
              </div>
              <button
                type="submit"
                disabled={notificationSettingsLoading || notificationSaving}
                className="btn-gold w-full whitespace-nowrap text-[11px] disabled:opacity-60"
              >
                {notificationSaving ? 'Saving…' : 'Save alert recipients'}
              </button>
            </form>
          </div>
          <p className="text-[10px] mt-3" style={{ color: 'var(--text-dim)' }}>
            Add addresses one at a time, or paste several separated by commas. Remove all recipients and save to turn alerts off. Only the owner or a super-admin can change this setting.
          </p>
        </section>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 md:gap-4 mb-5 sm:mb-6">
        <StatCard label="Total Gifts" value={pagination.total.toLocaleString()} sub={`${formatDualAdminAmount(pageRevenue, fxRate)} completed this page`} accent="gold" icon={BarChart3} />
        <StatCard label="Showing" value={`${showingFrom}–${showingTo}`} sub={`Page ${page} of ${pagination.totalPages}`} />
        <StatCard label="Completed" value={pageCompletedCount} sub="on this page" accent="green" icon={Check} />
        <StatCard label="Other" value={pageOtherCount} sub="pending · failed · refunded" accent="yellow" icon={Clock} />
      </div>

      <div className="flex flex-col gap-2 sm:gap-2.5 mb-4">
        <div className="relative flex-1">
          <Search size={15} className="absolute pointer-events-none" style={{ left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
          <input type="text" placeholder="Search fan, email, artist, ref, payment ID…" value={query} onChange={e => setQuery(e.target.value)} className="form-input text-sm" style={{ paddingLeft: 40 }} />
        </div>
        <div className="flex gap-2 items-center flex-wrap sm:flex-nowrap overflow-x-auto no-scrollbar" style={{WebkitOverflowScrolling:"touch"}}>
          {['all', 'completed', 'pending', 'failed', 'refunded'].map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className="px-3 py-2 text-[11px] sm:text-xs uppercase tracking-wider font-semibold transition-colors flex-shrink-0 rounded-sm"
              style={statusFilter === s
                ? { background: 'var(--gold)', color: '#0A0A0A' }
                : { background: 'rgba(128,128,128,0.12)', color: 'var(--text-muted)' }}>
              {s}
            </button>
          ))}
          <div className="flex-1" />
          <button onClick={reconcileAll} disabled={reconciling}
            title="Ask PayMongo for current status of all pending gifts (last 30 days)"
            className="flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 text-[11px] sm:text-xs uppercase tracking-wider font-semibold transition-colors disabled:opacity-50 flex-shrink-0 rounded-sm"
            style={{ background: 'rgba(59,130,246,0.12)', color: '#60a5fa', border: '1px solid rgba(59,130,246,0.25)' }}>
            <RefreshCw size={13} className={reconciling ? 'animate-spin' : ''} /> <span className="whitespace-nowrap">{reconciling ? 'Syncing…' : '↻ Sync All'}</span>
          </button>
          <button onClick={exportData} disabled={exporting}
            className="flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 text-[11px] sm:text-xs uppercase tracking-wider font-semibold transition-colors disabled:opacity-50 flex-shrink-0 rounded-sm"
            style={{ background: 'var(--gold-dim)', color: 'var(--gold)', border: '1px solid var(--gold-dim)' }}>
            <Download size={13} /> <span className="whitespace-nowrap">{exporting ? 'Exporting…' : 'Export Excel'}</span>
          </button>
        </div>
      </div>

      {/* Bulk action bar — only visible to super admin when items are selected */}
      {isSuperAdmin && selectedIds.size > 0 && (
        <div className="mb-3 flex flex-col gap-3 px-3 sm:px-4 py-3 rounded-sm animate-slideDown sm:flex-row sm:items-center sm:justify-between"
             style={{ background: 'linear-gradient(90deg, rgba(201,168,76,0.15), rgba(201,168,76,0.05))', border: '1px solid rgba(201,168,76,0.4)', boxShadow: '0 0 20px rgba(201,168,76,0.15)' }}>
          <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start">
            <div className="flex min-w-0 items-center gap-2">
              <Check size={16} className="flex-shrink-0" style={{ color: '#C9A84C' }} />
              <span className="text-sm font-semibold whitespace-nowrap" style={{ color: '#C9A84C' }}>{selectedIds.size} selected</span>
            </div>
            <button onClick={clearSelection} className="flex-shrink-0 px-2 py-1 text-[11px] uppercase tracking-wider font-semibold whitespace-nowrap rounded-sm transition-colors"
                    style={{ color: 'var(--text-dim)' }} onMouseOver={e => e.currentTarget.style.color = '#fff'} onMouseOut={e => e.currentTarget.style.color = 'var(--text-dim)'}>
              Clear
            </button>
          </div>
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
            <button onClick={bulkExport} disabled={bulkExporting || bulkDeleting}
              className="flex min-w-0 items-center justify-center gap-1.5 px-2 sm:px-4 py-2 text-[10px] sm:text-xs uppercase tracking-wider font-semibold transition-colors disabled:opacity-50 rounded-sm whitespace-nowrap"
              style={{ background: 'var(--gold-dim)', color: 'var(--gold)', border: '1px solid var(--gold-dim)' }}>
              <Download size={13} /> {bulkExporting ? 'Exporting…' : 'Export Selected'}
            </button>
            <button onClick={bulkDelete} disabled={bulkDeleting || bulkExporting}
              className="flex min-w-0 items-center justify-center gap-1.5 px-2 sm:px-4 py-2 text-[10px] sm:text-xs uppercase tracking-wider font-semibold transition-colors disabled:opacity-50 rounded-sm whitespace-nowrap"
              style={{ background: 'rgba(239,68,68,0.12)', color: '#f87171', border: '1px solid rgba(239,68,68,0.3)' }}>
              <Trash2 size={13} /> {bulkDeleting ? 'Deleting…' : 'Delete Selected'}
            </button>
          </div>
        </div>
      )}

      {/* Gifts table (IIFE wraps the colCount constant so colSpan stays in sync) */}
      {(() => {
        const showActions = isSuperAdmin || canReviewCashApp
        const colCount = 8 + (isSuperAdmin ? 1 : 0) + (showActions ? 1 : 0) // base cols + full message column + optional selection/actions
        return (
        <>
        <div className="lg:hidden space-y-3">
          {loading ? (
            Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="surface-card h-52 animate-pulse rounded-sm" />
            ))
          ) : donations.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm" style={{ color: 'var(--text-dim)' }}>
              No gifts found{debouncedQuery && ' — try a different search'}
            </div>
          ) : donations.map(donation => {
            const isSelected = selectedIds.has(donation._id)
            const cashAppStatus = donation.cashAppReviewStatus || (donation.status === 'completed' ? 'approved' : donation.status === 'failed' ? 'failed' : 'awaiting_proof')
            const paymentLabel = donation.provider === 'cashapp'
              ? 'Cash App · Manual'
              : donation.provider === 'paypal'
                ? 'PayPal'
                : 'PayMongo'
            return (
              <article
                key={donation._id}
                className="surface-card min-w-0 rounded-sm p-3.5 sm:p-4"
                style={{
                  borderColor: isSelected ? 'rgba(201,168,76,0.65)' : 'var(--border)',
                  background: isSelected ? 'rgba(201,168,76,0.08)' : 'var(--bg-card)',
                }}
              >
                <div className="flex min-w-0 items-start gap-3">
                  {isSuperAdmin && (
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(donation._id)}
                      className="dle-gold-checkbox mt-1 h-5 w-5 flex-shrink-0"
                      style={{ cursor: 'pointer', accentColor: '#C9A84C' }}
                      title={`Select gift from ${donation.userName}`}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="gold-text font-mono text-sm font-bold tracking-wider">{donation.shortCode || 'No order code'}</span>
                      <span className="text-[11px]" style={{ color: 'var(--text-dim)' }}>{new Date(donation.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="mt-1 text-[10px] uppercase tracking-[0.16em]" style={{ color: 'var(--text-dim)' }}>Gift order</p>
                  </div>
                  <div className="flex max-w-[48%] flex-shrink-0 justify-end text-right">
                    {renderMobileStatus(donation, cashAppStatus)}
                  </div>
                </div>

                <div className="mt-4 border-t pt-3" style={{ borderColor: 'var(--border)' }}>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: 'var(--text-dim)' }}>Fan</p>
                  <p className="mt-1 text-sm font-semibold" style={{ color: 'var(--text)' }}>{donation.userName || 'Unknown supporter'}</p>
                  <p className="break-words text-xs" style={{ color: 'var(--text-muted)', overflowWrap: 'anywhere' }}>{donation.userEmail || '—'}</p>
                </div>

                <div className="mt-3 border-l-2 border-gold/55 bg-black/15 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: 'var(--gold)' }}>Full message</p>
                  {donation.message ? (
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed" style={{ color: 'var(--text)' }}>“{donation.message}”</p>
                  ) : (
                    <p className="mt-1 text-xs" style={{ color: 'var(--text-dim)' }}>No message</p>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 border-t pt-3" style={{ borderColor: 'var(--border)' }}>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: 'var(--text-dim)' }}>Recipient / artist</p>
                    <p className="mt-1 break-words text-sm font-medium" style={{ color: 'var(--text)' }}>{donation.artistName || 'General support'}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: 'var(--text-dim)' }}>Gift</p>
                    {donation.productName ? (
                      <p className="mt-1 break-words text-sm font-medium" style={{ color: 'var(--text)' }}>{donation.productName}</p>
                    ) : (
                      <p className="mt-1 break-words text-sm font-medium" style={{ color: 'var(--text)' }}>{giftEmojis[donation.giftType] || '🎁'} {giftLabels[donation.giftType] || donation.giftType}</p>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: 'var(--text-dim)' }}>Amount</p>
                    <p className="gold-text mt-1 text-sm font-bold">{formatDonationDual(donation, fxRate)}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: 'var(--text-dim)' }}>Payment</p>
                    <p className="mt-1 break-words text-xs font-semibold" style={{ color: donation.provider === 'cashapp' ? '#00D64F' : 'var(--gold)' }}>{paymentLabel}</p>
                  </div>
                </div>

                {donation.provider === 'cashapp' && (
                  <p className="mt-3 border-t pt-3 text-xs" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
                    <span className="font-semibold" style={{ color: '#00D64F' }}>Screenshot submitted:</span>{' '}
                    {donation.cashAppSubmittedAt ? new Date(donation.cashAppSubmittedAt).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }) : 'Not submitted'}
                  </p>
                )}

                {showActions && (
                  <div className="mt-3 border-t pt-3" style={{ borderColor: 'var(--border)' }}>
                    {renderMobileActions(donation)}
                  </div>
                )}
              </article>
            )
          })}
        </div>

        <div className="hidden lg:block surface-card overflow-x-auto no-scrollbar -mx-3 sm:mx-0 w-[calc(100%+1.5rem)] sm:w-full rounded-sm" style={{WebkitOverflowScrolling:"touch"}}>
        <table className="w-full text-sm admin-gifts-table" style={{ minWidth: '1180px' }}>
          <colgroup>
            {isSuperAdmin && <col style={{ width: '38px' }} />}
            <col style={{ width: '78px' }} />
            <col style={{ width: '94px' }} />
            <col style={{ width: '185px' }} />
            <col style={{ width: '220px' }} />
            <col style={{ width: '120px' }} />
            <col style={{ width: '110px' }} />
            <col style={{ width: '110px' }} />
            <col style={{ width: '150px' }} />
            {showActions && <col style={{ width: '85px' }} />}
          </colgroup>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {isSuperAdmin && (
                <th className="p-3 sm:p-4 w-10" style={{ color: 'var(--text-dim)' }}>
                  <MasterCheckbox checked={allOnPageSelected} indeterminate={someOnPageSelected} onChange={toggleSelectAllOnPage} title="Select all on this page" />
                </th>
              )}
              <th className="p-3 sm:p-4 text-[10px] uppercase tracking-widest text-left font-semibold" style={{ color: 'var(--text-dim)' }}>Date</th>
              <th className="p-3 sm:p-4 text-[10px] uppercase tracking-widest text-left font-semibold" style={{ color: 'var(--text-dim)' }}>Order Code</th>
              <th className="p-3 sm:p-4 text-[10px] uppercase tracking-widest text-left font-semibold" style={{ color: 'var(--text-dim)' }}>Fan</th>
              <th className="p-3 sm:p-4 text-[10px] uppercase tracking-widest text-left font-semibold" style={{ color: 'var(--text-dim)' }}>Full Message</th>
              <th className="p-3 sm:p-4 text-[10px] uppercase tracking-widest text-left font-semibold" style={{ color: 'var(--text-dim)' }}>Recipient / Artist</th>
              <th className="p-3 sm:p-4 text-[10px] uppercase tracking-widest text-left font-semibold" style={{ color: 'var(--text-dim)' }}>Gift</th>
              <th className="p-3 sm:p-4 text-[10px] uppercase tracking-widest text-left font-semibold" style={{ color: 'var(--text-dim)' }}>Amount</th>
              <th className="p-3 sm:p-4 text-[10px] uppercase tracking-widest text-left font-semibold" style={{ color: 'var(--text-dim)' }}>Status</th>
              {showActions && <th className="p-3 sm:p-4 text-[10px] uppercase tracking-widest text-right font-semibold" style={{ color: 'var(--text-dim)' }}>Action</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={colCount} className="p-10 text-center text-sm" style={{ color: 'var(--text-dim)' }}>Loading…</td></tr>
            ) : donations.length === 0 ? (
              <tr><td colSpan={colCount} className="p-10 text-center text-sm" style={{ color: 'var(--text-dim)' }}>No gifts found{debouncedQuery && ' — try a different search'}</td></tr>
            ) : donations.map(d => {
              const isEditingThis = editingStatus === d._id
              const isSelected = selectedIds.has(d._id)
              const cashAppStatus = d.cashAppReviewStatus || (d.status === 'completed' ? 'approved' : d.status === 'failed' ? 'failed' : 'awaiting_proof')
              return (
                <tr key={d._id} style={{ borderBottom: '1px solid var(--border)', background: isSelected ? 'rgba(201,168,76,0.06)' : undefined }} className="row-hover transition-colors">
                  {isSuperAdmin && (
                    <td className="p-3 sm:p-4">
                      <input type="checkbox" checked={isSelected} onChange={() => toggleSelect(d._id)}
                        className="dle-gold-checkbox" style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#C9A84C' }}
                        title={`Select gift from ${d.userName}`} />
                    </td>
                  )}
                  <td className="p-3 sm:p-4 whitespace-nowrap text-xs" style={{ color: 'var(--text-muted)' }}>{new Date(d.createdAt).toLocaleDateString()}</td>
                  <td className="p-3 sm:p-4 whitespace-nowrap">
                    {d.shortCode ? (
                      <span className="gold-text font-semibold text-xs" style={{ fontFamily: 'monospace', letterSpacing: '0.05em' }} title="TikTok live verification code">{d.shortCode}</span>
                    ) : (
                      <span className="text-[10px]" style={{ color: 'var(--text-dim)' }}>—</span>
                    )}
                  </td>
                  <td className="admin-gift-fan-cell p-3 sm:p-4 align-top" style={{ color: 'var(--text-muted)', whiteSpace: 'normal', wordBreak: 'normal', overflowWrap: 'break-word' }}>
                    <span className="block text-sm font-semibold leading-snug" style={{ color: 'var(--text)', wordBreak: 'normal', overflowWrap: 'break-word' }}>{d.userName || 'Unknown supporter'}</span>
                    <span className="mt-1 block text-[11px] leading-snug" style={{ color: 'var(--text-dim)', wordBreak: 'normal', overflowWrap: 'break-word' }}>{d.userEmail || '—'}</span>
                    {d.provider === 'cashapp' && (
                      <div className="mt-2 space-y-0.5 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        <div><span style={{ color: '#00D64F' }}>Submitted:</span> {d.cashAppSubmittedAt ? new Date(d.cashAppSubmittedAt).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }) : 'Not submitted'}</div>
                      </div>
                    )}
                  </td>
                  <td className="p-3 sm:p-4 align-top" style={{ color: 'var(--text-muted)', whiteSpace: 'normal', wordBreak: 'normal', overflowWrap: 'break-word' }}>
                    {d.message ? (
                      <div className="gift-message border-l-2 border-gold/50 pl-2.5 text-[11px] sm:text-xs" style={{ color: 'var(--text)', wordBreak: 'normal', overflowWrap: 'break-word' }}>
                        “{d.message}”
                      </div>
                    ) : (
                      <span className="text-xs" style={{ color: 'var(--text-dim)' }}>No message</span>
                    )}
                  </td>
                  <td className="p-3 sm:p-4 align-top text-xs sm:text-sm" style={{ color: 'var(--text-muted)', whiteSpace: 'normal', wordBreak: 'normal', overflowWrap: 'break-word' }}>{d.artistName || 'General support'}</td>
                  <td className="p-3 sm:p-4">
                    {d.productName ? (
                      <>
                        <span className="text-[10px] sm:text-xs font-semibold" style={{ color: 'var(--text)' }}>{d.productName}</span>
                        <span className="block text-[9px] uppercase tracking-wider" style={{ color: 'var(--gold)' }}>TikTok Gift</span>
                      </>
                    ) : (
                      <><span>{giftEmojis[d.giftType] || '🎁'}</span> <span className="hidden sm:inline text-[10px] sm:text-xs" style={{ color: 'var(--text-muted)' }}>{giftLabels[d.giftType] || d.giftType}</span></>
                    )}
                  </td>
                  <td className="p-3 sm:p-4">
                    <div className="gold-text font-semibold text-sm">{formatDonationDual(d, fxRate)}</div>
                    <div className="text-[9px] sm:text-[10px] mt-0.5 tracking-wider uppercase"
                         style={{ color: d.provider === 'cashapp' ? '#00D64F' : d.provider === 'paypal' ? '#60a5fa' : '#C9A84C', opacity: 0.8 }}>
                      {d.provider === 'cashapp' ? 'Cash App · Manual' : d.provider === 'paypal' ? 'PayPal' : 'PayMongo'}
                    </div>
                  </td>
                  <td className="p-3 sm:p-4">
                    {d.provider === 'cashapp' ? (
                      <div className="space-y-2 min-w-[150px]">
                        {canReviewCashApp ? (
                          <button type="button" onClick={() => openCashAppProof(d)} disabled={proofLoadingId === d._id}
                            className={`chip ${statusChipClass(cashAppStatus)} cursor-pointer hover:brightness-125 disabled:opacity-50`}>
                            {proofLoadingId === d._id ? 'Loading…' : cashAppStatusLabel(cashAppStatus)}
                          </button>
                        ) : (
                          <span className={`chip ${statusChipClass(cashAppStatus)}`}>{cashAppStatusLabel(cashAppStatus)}</span>
                        )}
                        {cashAppStatus === 'submitted' && <span className="block text-[10px]" style={{ color: '#fbbf24' }}>Screenshot submitted</span>}
                        {canReviewCashApp && cashAppStatus !== 'approved' && (
                          <button type="button" onClick={() => openCashAppProof(d)} disabled={proofLoadingId === d._id}
                            className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold text-[#00D64F] hover:text-white disabled:opacity-50">
                            <ImageIcon size={13} /> {proofLoadingId === d._id ? 'Loading…' : (d.cashAppProofPublicId || d.cashAppProofUrl ? 'Review proof' : 'Open order')}
                          </button>
                        )}
                        {canReviewCashApp && cashAppStatus === 'approved' && (
                          <button type="button" onClick={() => openCashAppProof(d)} disabled={proofLoadingId === d._id}
                            className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold text-white/60 hover:text-[#00D64F] disabled:opacity-50">
                            <ImageIcon size={13} /> {proofLoadingId === d._id ? 'Loading…' : (d.cashAppProofPublicId || d.cashAppProofUrl ? 'View screenshot' : 'View details')}
                          </button>
                        )}
                      </div>
                    ) : isSuperAdmin ? (isEditingThis ? (
                      <div className="flex items-center gap-1">
                        <select defaultValue={d.status} autoFocus disabled={savingId === d._id}
                          onBlur={e => { if (e.target.value !== d.status) updateStatus(d._id, e.target.value); else setEditingStatus(null) }}
                          className="text-[11px] px-2 py-1 outline-none rounded-sm" style={{ background: 'var(--bg-elev)', color: 'var(--text)', border: '1px solid var(--border-strong)' }}>
                          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                        <button onClick={() => setEditingStatus(null)} className="p-1" style={{ color: 'var(--text-dim)' }} title="Cancel"><X size={12} /></button>
                      </div>
                    ) : (
                      <button onClick={() => setEditingStatus(d._id)}
                        className={`chip ${statusChipClass(d.status)} cursor-pointer hover:brightness-125`}>
                        {d.status} ✎
                      </button>
                    )) : (
                      <span className={`chip ${statusChipClass(d.status)}`}>{d.status}</span>
                    )}
                  </td>
                  {showActions && (
                    <td className="p-3 sm:p-4 text-right">
                      <div className="inline-flex items-center gap-1 justify-end">
                        {canReviewCashApp && d.provider === 'cashapp' && (
                          <button onClick={() => openCashAppProof(d)} disabled={proofLoadingId === d._id}
                            className="p-2 inline-flex items-center justify-center rounded-sm transition-colors hover:bg-[#00D64F]/10 text-[#00D64F]/70 hover:text-[#00D64F] disabled:opacity-50"
                            title="Open Cash App proof/details"><ImageIcon size={14} /></button>
                        )}
                        {isSuperAdmin && d.provider !== 'cashapp' && (
                          <button onClick={() => syncOne(d._id)} disabled={syncingId === d._id}
                            className="p-2 inline-flex items-center justify-center rounded-sm transition-colors hover:bg-blue-500/10 text-blue-400/60 hover:text-blue-400 disabled:opacity-50"
                            title="Refresh status from PayMongo"><RefreshCw size={14} className={syncingId === d._id ? 'animate-spin' : ''} /></button>
                        )}
                        {isSuperAdmin && (
                          <button onClick={() => deleteDonation(d._id, `${d.userName} → ${d.artistName || 'General'} · ${giftEmojis[d.giftType]} ${formatPHP(d.amount/100)} (${d.status})`)}
                            className="p-2 inline-flex items-center justify-center rounded-sm transition-colors hover:bg-red-500/10 text-red-400/60 hover:text-red-400" title="Delete"><X size={15} /></button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
        </div>
        </>
        )
      })()}

      {pagination.totalPages > 1 && (
        <Pagination page={page} pageNumbers={pageNumbers} goToPage={goToPage} totalPages={pagination.totalPages} loading={loading} />
      )}

      {cashAppProof && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm p-4 sm:p-8 overflow-y-auto" onClick={() => { if (!reviewingCashAppId) setCashAppProof(null) }}>
          <div className="max-w-3xl mx-auto surface-card rounded-sm p-4 sm:p-6" onClick={event => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-[#00D64F] text-[10px] uppercase tracking-[0.2em] font-semibold">Cash App proof details</p>
                <h3 className="font-display text-xl sm:text-2xl uppercase mt-1" style={{ color: 'var(--text)' }}>{cashAppProof.orderCode || cashAppProof.donation?.shortCode || 'Order'}</h3>
              </div>
              <button type="button" onClick={() => setCashAppProof(null)} disabled={!!reviewingCashAppId} className="p-2 text-white/50 hover:text-white disabled:opacity-40" title="Close"><X size={18} /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2 mb-5 text-xs" style={{ color: 'var(--text-muted)' }}>
              <div><strong style={{ color: 'var(--text)' }}>Buyer:</strong> {cashAppProof.donation?.userName || '—'} · {cashAppProof.donation?.userEmail || '—'}</div>
              <div><strong style={{ color: 'var(--text)' }}>Submitted:</strong> {cashAppProof.submittedAt ? new Date(cashAppProof.submittedAt).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }) : '—'}</div>
              <div><strong style={{ color: 'var(--text)' }}>Amount:</strong> {formatDonationDual(cashAppProof.donation, fxRate)}</div>
              <div><strong style={{ color: 'var(--text)' }}>Review status:</strong> {cashAppStatusLabel(cashAppProofStatus)}</div>
            </div>

            <div className="bg-black/20 border border-white/10 p-2 sm:p-3 flex items-center justify-center min-h-[220px]">
              {cashAppProof.proofUrl ? (
                <img src={cashAppProof.proofUrl} alt={`Cash App payment proof for ${cashAppProof.orderCode || 'order'}`} className="max-h-[60vh] max-w-full object-contain" />
              ) : (
                <div className="text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                  <ImageIcon size={28} className="mx-auto mb-2 opacity-50" />
                  No payment screenshot has been submitted yet.
                </div>
              )}
            </div>

            {isSuperAdmin && cashAppProofStatus !== 'approved' && cashAppProofStatus !== 'failed' && cashAppProof.donation?.status !== 'completed' && cashAppProof.donation?.status !== 'failed' && (
              <div className="mt-5">
                {cashAppProof.proofUrl ? (
                  <>
                    <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2" style={{ color: 'var(--text-dim)' }}>Review note (optional)</label>
                    <textarea value={reviewNote} onChange={event => setReviewNote(event.target.value)} maxLength={500} rows={2} className="form-input resize-none" placeholder="Record why the proof was approved or rejected…" disabled={!!reviewingCashAppId} />
                    <div className="flex flex-col sm:flex-row gap-2 mt-3">
                      <button type="button" onClick={() => reviewCashApp('approved')} disabled={!!reviewingCashAppId} className="flex-1 inline-flex items-center justify-center gap-2 min-h-11 px-4 py-3 bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 font-semibold uppercase tracking-wider text-xs hover:bg-emerald-500/25 disabled:opacity-50">
                        <Check size={15} /> {reviewingCashAppId ? 'Saving…' : 'Approve payment'}
                      </button>
                      <button type="button" onClick={() => reviewCashApp('rejected')} disabled={!!reviewingCashAppId} className="flex-1 inline-flex items-center justify-center gap-2 min-h-11 px-4 py-3 bg-red-500/10 border border-red-400/40 text-red-300 font-semibold uppercase tracking-wider text-xs hover:bg-red-500/20 disabled:opacity-50">
                        <X size={15} /> Reject proof
                      </button>
                    </div>
                  </>
                ) : cashAppProofStatus === 'awaiting_proof' ? (
                  <>
                    <div className="border border-red-400/25 bg-red-400/[0.06] p-3 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      No screenshot has been submitted. Use this only when Cash App payment was not received; it will mark this unpaid order as failed.
                    </div>
                    <label className="block text-[10px] uppercase tracking-widest font-semibold mt-4 mb-2" style={{ color: 'var(--text-dim)' }}>Failure note (optional)</label>
                    <textarea value={reviewNote} onChange={event => setReviewNote(event.target.value)} maxLength={500} rows={2} className="form-input resize-none" placeholder="Why was the unpaid order marked failed?" disabled={!!reviewingCashAppId} />
                    <button type="button" onClick={() => reviewCashApp('failed')} disabled={!!reviewingCashAppId} className="mt-3 w-full inline-flex items-center justify-center gap-2 min-h-11 px-4 py-3 bg-red-500/10 border border-red-400/40 text-red-300 font-semibold uppercase tracking-wider text-xs hover:bg-red-500/20 disabled:opacity-50">
                      <X size={15} /> {reviewingCashAppId ? 'Saving…' : 'Mark payment failed'}
                    </button>
                  </>
                ) : null}
              </div>
            )}
            {cashAppProof.donation?.cashAppReviewNote && <p className="text-xs mt-4 p-3 bg-white/5" style={{ color: 'var(--text-muted)' }}><strong style={{ color: 'var(--text)' }}>Previous note:</strong> {cashAppProof.donation.cashAppReviewNote}</p>}
          </div>
        </div>
      )}

      <p className="text-xs mt-5 text-center" style={{ color: 'var(--text-dim)' }}>
        💡 PayMongo gifts auto-update from PayMongo. Cash App orders automatically become completed when the buyer submits the required screenshot, and the official receipt email is sent after that submission.
      </p>
    </div>
  )
}

/* ---------- Pagination ---------- */
function Pagination({ page, pageNumbers, goToPage, totalPages, loading }) {
  return (
    <div className="flex items-center justify-center gap-1 sm:gap-1.5 mt-6 flex-wrap px-1">
      <button onClick={() => goToPage(page - 1)} disabled={page <= 1 || loading}
        className="px-3 py-2 text-[11px] sm:text-xs uppercase tracking-wider font-semibold rounded-sm transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        style={{ background: 'rgba(128,128,128,0.12)', color: 'var(--text-muted)' }}>
        ← Prev
      </button>
      {pageNumbers.map((p, i) => p === null ? (
        <span key={'e'+i} className="px-1" style={{ color: 'var(--text-dim)' }}>…</span>
      ) : (
        <button key={p} onClick={() => goToPage(p)} disabled={loading}
          className="min-w-[34px] sm:min-w-[36px] h-9 px-2 text-[11px] sm:text-xs font-semibold rounded-sm transition-colors"
          style={p === page
            ? { background: 'var(--gold)', color: '#0A0A0A' }
            : { background: 'rgba(128,128,128,0.12)', color: 'var(--text-muted)' }}>
          {p}
        </button>
      ))}
      <button onClick={() => goToPage(page + 1)} disabled={page >= totalPages || loading}
        className="px-3 py-2 text-[11px] sm:text-xs uppercase tracking-wider font-semibold rounded-sm transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        style={{ background: 'rgba(128,128,128,0.12)', color: 'var(--text-muted)' }}>
        Next →
      </button>
    </div>
  )
}

/* =========================================================================
   MUSIC ACTIVITY VIEW
   ========================================================================= */
const ACTIVITY_PER_PAGE = 10
function MusicActivityView({ isSuperAdmin }) {
  const [activities, setActivities] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: ACTIVITY_PER_PAGE, total: 0, totalPages: 1 })
  const [page, setPage] = useState(1)
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [exporting, setExporting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [quickRange, setQuickRange] = useState('')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [bulkType, setBulkType] = useState('all')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => { const t = setTimeout(() => setDebouncedQuery(query.trim()), 350); return () => clearTimeout(t) }, [query])
  useEffect(() => { setPage(1) }, [debouncedQuery, typeFilter])

  const fetchPage = async (p = page) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(p), limit: String(ACTIVITY_PER_PAGE), type: typeFilter })
      if (debouncedQuery) params.set('search', debouncedQuery)
      const res = await fetch(`/api/music/activity?${params.toString()}`)
      const d = await res.json().catch(() => ({}))
      if (res.ok || res.status === 503) {
        setActivities(Array.isArray(d.activities) ? d.activities : [])
        setPagination(d.pagination || { page: p, limit: ACTIVITY_PER_PAGE, total: 0, totalPages: 1 })
      } else toast.error(d.error || 'Failed to load activity')
    } catch (e) { toast.error(e.message) }
    setLoading(false)
  }
  useEffect(() => { fetchPage(page) /* eslint-disable-next-line */ }, [page, debouncedQuery, typeFilter])
  const refresh = () => fetchPage(page)

  const exportData = async () => {
    setExporting(true)
    try {
      const params = new URLSearchParams({ type: typeFilter })
      if (debouncedQuery) params.set('search', debouncedQuery)
      const res = await fetch(`/api/music/activity/export?${params.toString()}`)
      if (!res.ok) { const d = await res.json().catch(() => ({})); toast.error(d.error || 'Export failed'); return }
      const blob = await res.blob()
      const disposition = res.headers.get('content-disposition') || ''
      const match = disposition.match(/filename="?([^"]+)"?/)
      const filename = match ? match[1] : `BLS-Music-Activity-${new Date().toISOString().slice(0,10)}.xls`
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a'); a.href=url; a.download=filename; document.body.appendChild(a); a.click(); a.remove()
      window.URL.revokeObjectURL(url); toast.success('Exported Excel file')
    } catch (e) { toast.error('Export failed: ' + e.message) }
    setExporting(false)
  }

  const deleteOne = async (id, info) => {
    if (!isSuperAdmin) return
    if (!confirm(`Delete this record?\n\n${info}\n\nCannot be undone.`)) return
    try {
      const res = await fetch('/api/music/activity/bulk-delete', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
      if (res.ok) { toast.success('Record deleted'); if (activities.length === 1 && page > 1) setPage(page-1); else refresh() }
      else { const d=await res.json().catch(()=>({})); toast.error(d.error||'Failed') }
    } catch (e) { toast.error(e.message) }
  }

  const ymd = d => {
    const pad = n => String(n).padStart(2,'0')
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`
  }
  const computeRange = range => {
    const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate()+1)
    switch (range) {
      case 'today': return { after: ymd(today), before: ymd(tomorrow), label: 'Today' }
      case 'week': { const w = new Date(today.getFullYear(),today.getMonth(),today.getDate()-6); return { after: ymd(w), before: ymd(tomorrow), label: 'Last 7 days' } }
      case 'month': { const s = new Date(now.getFullYear(), now.getMonth(), 1); return { after: ymd(s), before: ymd(tomorrow), label: 'This month' } }
      case 'lastmonth': { const t = new Date(now.getFullYear(), now.getMonth(), 1), l = new Date(now.getFullYear(), now.getMonth()-1, 1); return { after: ymd(l), before: ymd(t), label: 'Last month' } }
      case 'year': { const s = new Date(now.getFullYear(),0,1); return { after: ymd(s), before: ymd(tomorrow), label: 'This year' } }
      case 'older': { const s = new Date(now.getFullYear(),0,1); return { before: ymd(s), label: 'Older than this year' } }
      case 'all': return { all: true, label: 'ALL records (entire history)' }
      default: return null
    }
  }

  const executeBulkDelete = async () => {
    if (!isSuperAdmin) return
    let payload = {}, desc = ''
    if (quickRange) {
      const r = computeRange(quickRange); if (!r) { toast.error('Pick a range'); return }
      payload = { before: r.before, after: r.after, all: r.all }; desc = r.label
    } else if (customFrom || customTo) {
      if (customFrom && !/^\d{4}-\d{2}-\d{2}$/.test(customFrom)) { toast.error('Invalid "from" date'); return }
      if (customFrom) payload.after = customFrom
      if (customTo) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(customTo)) { toast.error('Invalid "to" date'); return }
        const [y,m,d] = customTo.split('-').map(Number); payload.before = ymd(new Date(y, m-1, d+1))
      }
      desc = `${customFrom||'beginning'} → ${customTo||'now'}`
    } else { toast.error('Pick a quick range or enter a custom date range'); return }
    if (bulkType !== 'all') { payload.type = bulkType; desc += ` (${bulkType}s only)` }
    const typeLabel = bulkType === 'all' ? 'ALL activity' : bulkType + 's'
    if (!confirm(`⚠️ DELETE PERMANENTLY?\n\nDelete ${typeLabel} matching:\n${desc}\n\nCannot be undone. Type "DELETE" in the next prompt to confirm.`)) return
    const confirmText = prompt('To confirm, type "DELETE" below:')
    if (confirmText !== 'DELETE') { toast('Cancelled'); return }
    setDeleting(true)
    try {
      const res = await fetch('/api/music/activity/bulk-delete', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const d = await res.json().catch(() => ({}))
      if (res.ok) { toast.success(`Deleted ${d.deletedCount} record${d.deletedCount===1?'':'s'}`); setBulkOpen(false); setQuickRange(''); setCustomFrom(''); setCustomTo(''); setBulkType('all'); setPage(1); refresh() }
      else toast.error(d.error || 'Delete failed')
    } catch (e) { toast.error(e.message) }
    setDeleting(false)
  }

  const pagePlayCount = activities.filter(a => a.activityType === 'play').length
  const pageDownloadCount = activities.filter(a => a.activityType === 'download').length
  const pageListeners = new Set(activities.map(a => a.userEmail?.toLowerCase()).filter(Boolean)).size
  const showingFrom = pagination.total === 0 ? 0 : (page - 1) * ACTIVITY_PER_PAGE + 1
  const showingTo = Math.min(pagination.total, page * ACTIVITY_PER_PAGE)

  const pageNumbers = useMemo(() => {
    const total = pagination.totalPages || 1, cur = page
    const pages = new Set([1,total,cur,cur-1,cur+1,cur-2,cur+2])
    const arr = [...pages].filter(p => p >= 1 && p <= total).sort((a,b) => a-b)
    const out = []
    for (let i=0; i<arr.length; i++) { if (i>0 && arr[i]-arr[i-1]>1) out.push(null); out.push(arr[i]) }
    return out
  }, [pagination.totalPages, page])

  const goToPage = p => {
    if (p<1 || p>pagination.totalPages) return
    setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const quickOptions = [
    { id: 'today', label: 'Today' },
    { id: 'week', label: 'Last 7 days' },
    { id: 'month', label: 'This month' },
    { id: 'lastmonth', label: 'Last month' },
    { id: 'year', label: 'This year' },
    { id: 'older', label: 'Older' },
  ]

  return (
    <div>
      {isSuperAdmin ? (
        <Callout tone="gold" icon={Crown}>
          <strong className="font-semibold">Owner analytics:</strong> see exactly who played your tracks and who downloaded them. Only signed-in Google users are tracked — guest streams remain private. You can bulk-clear old data below.
        </Callout>
      ) : (
        <Callout tone="info" icon={Eye}>
          You have view/export access to listener analytics. Deleting records is owner-only.
        </Callout>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 md:gap-4 mb-5 sm:mb-6">
        <StatCard label="Total Activity" value={pagination.total.toLocaleString()} sub="all-time records" icon={Activity} />
        <StatCard label="Showing" value={`${showingFrom}–${showingTo}`} sub={`Page ${page} of ${pagination.totalPages}`} />
        <StatCard label="This Page" value={`${pagePlayCount} ▶ ${pageDownloadCount} ⬇`} sub="plays · downloads" accent="green" icon={Play} />
        <StatCard label="Listeners" value={pageListeners} sub="unique on this page" accent="gold" icon={Users} />
      </div>

      <div className="flex flex-col gap-2 sm:gap-2.5 mb-4">
        <div className="relative flex-1">
          <Search size={15} className="absolute pointer-events-none" style={{ left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
          <input type="text" placeholder="Search name, email, track, artist…" value={query} onChange={e => setQuery(e.target.value)} className="form-input text-sm" style={{ paddingLeft: 40 }} />
        </div>
        <div className="flex gap-2 items-center flex-wrap sm:flex-nowrap overflow-x-auto no-scrollbar" style={{WebkitOverflowScrolling:"touch"}}>
          {[{id:'all',label:'All',icon:Activity},{id:'play',label:'Plays',icon:Play},{id:'download',label:'Downloads',icon:DownloadCloud}].map(f => {
            const Icon = f.icon
            return (
              <button key={f.id} onClick={() => setTypeFilter(f.id)}
                className="flex items-center gap-1.5 px-3 py-2 text-[11px] sm:text-xs uppercase tracking-wider font-semibold transition-colors flex-shrink-0 rounded-sm"
                style={typeFilter === f.id
                  ? { background: 'var(--gold)', color: '#0A0A0A' }
                  : { background: 'rgba(128,128,128,0.12)', color: 'var(--text-muted)' }}>
                <Icon size={12} /> {f.label}
              </button>
            )
          })}
          <div className="flex-1" />
          {isSuperAdmin && (
            <button onClick={() => setBulkOpen(!bulkOpen)}
              className="flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 text-[11px] sm:text-xs uppercase tracking-wider font-semibold transition-colors flex-shrink-0 rounded-sm"
              style={{ background: 'rgba(248,113,113,0.08)', color: '#fca5a5', border: '1px solid rgba(248,113,113,0.25)' }}>
              <Trash2 size={13} /> Manage
            </button>
          )}
          <button onClick={exportData} disabled={exporting}
            className="flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 text-[11px] sm:text-xs uppercase tracking-wider font-semibold transition-colors disabled:opacity-50 flex-shrink-0 rounded-sm"
            style={{ background: 'var(--gold-dim)', color: 'var(--gold)', border: '1px solid var(--gold-dim)' }}>
            <Download size={13} /> {exporting ? 'Exporting…' : 'Export'}
          </button>
        </div>
      </div>

      {bulkOpen && isSuperAdmin && (
        <div className="surface-card p-4 sm:p-6 mb-4 space-y-4 rounded-sm" style={{ border: '1px solid rgba(248,113,113,0.3)' }}>
          <div className="flex items-center justify-between gap-3">
            <h4 className="flex items-center gap-2 font-display text-base sm:text-lg uppercase" style={{ color: '#fca5a5' }}>
              <Trash2 size={17} /> Bulk Delete Activity
            </h4>
            <button onClick={() => setBulkOpen(false)} className="p-1" style={{ color: 'var(--text-dim)' }}><X size={17} /></button>
          </div>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
            Clear analytics data by date range. Music files, artists, and user accounts are NOT affected — only play/download history.
          </p>
          <div>
            <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-2 font-semibold" style={{ color: 'var(--text-dim)' }}>Quick select</label>
            <div className="flex flex-wrap gap-2">
              {quickOptions.map(o => (
                <button key={o.id} onClick={() => { setQuickRange(quickRange===o.id?'':o.id); setCustomFrom(''); setCustomTo('') }}
                  className="px-3 py-1.5 text-[11px] uppercase tracking-wider transition-colors rounded-sm"
                  style={quickRange===o.id
                    ? { background: 'rgba(248,113,113,0.25)', color: '#fecaca', border: '1px solid rgba(248,113,113,0.5)' }
                    : { background: 'rgba(128,128,128,0.12)', color: 'var(--text-muted)', border: '1px solid transparent' }}>
                  {o.label}
                </button>
              ))}
              <button onClick={() => { setQuickRange(quickRange==='all'?'':'all'); setCustomFrom(''); setCustomTo('') }}
                className={`px-3 py-1.5 text-[11px] uppercase tracking-wider font-bold transition-colors rounded-sm`}
                style={quickRange==='all'
                  ? { background: 'rgba(220,38,38,0.4)', color: '#fecaca', border: '1px solid #ef4444' }
                  : { background: 'rgba(220,38,38,0.12)', color: '#fca5a5', border: '1px solid transparent' }}>
                ⚠ EVERYTHING
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-2 font-semibold" style={{ color: 'var(--text-dim)' }}>From (inclusive)</label>
              <input type="date" value={customFrom} onChange={e => { setCustomFrom(e.target.value); setQuickRange('') }} className="form-input" />
            </div>
            <div>
              <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-2 font-semibold" style={{ color: 'var(--text-dim)' }}>To (inclusive)</label>
              <input type="date" value={customTo} onChange={e => { setCustomTo(e.target.value); setQuickRange('') }} className="form-input" />
            </div>
          </div>
          <div>
            <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-2 font-semibold" style={{ color: 'var(--text-dim)' }}>Type</label>
            <div className="flex gap-2 flex-wrap">
              {[{id:'all',label:'All'},{id:'play',label:'Plays'},{id:'download',label:'Downloads'}].map(o=>(
                <button key={o.id} onClick={()=>setBulkType(o.id)}
                  className="px-3 py-1.5 text-[11px] uppercase tracking-wider transition-colors rounded-sm"
                  style={bulkType===o.id
                    ? { background: 'rgba(248,113,113,0.25)', color: '#fecaca', border: '1px solid rgba(248,113,113,0.5)' }
                    : { background: 'rgba(128,128,128,0.12)', color: 'var(--text-muted)', border: '1px solid transparent' }}>
                  {o.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2.5 pt-1 flex-col sm:flex-row">
            <button onClick={executeBulkDelete} disabled={deleting}
              className="px-5 py-2.5 text-xs sm:text-sm uppercase tracking-wider font-semibold transition-colors disabled:opacity-60 rounded-sm flex items-center justify-center gap-2 flex-1"
              style={{ background: '#dc2626', color: '#fff' }}>
              <Trash2 size={13} /> {deleting ? 'Deleting…' : 'Delete Permanently'}
            </button>
            <button onClick={() => setBulkOpen(false)} className="btn-dark px-5">Cancel</button>
          </div>
        </div>
      )}

      <div className="surface-card overflow-x-auto no-scrollbar -mx-3 sm:mx-0 w-[calc(100%+1.5rem)] sm:w-full rounded-sm" style={{WebkitOverflowScrolling:"touch"}}>
        <table className="w-full text-sm" style={{minWidth:"720px"}}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              <th className="p-3 sm:p-4 text-[10px] uppercase tracking-widest text-left font-semibold" style={{ color: 'var(--text-dim)' }}>Date & Time</th>
              <th className="p-3 sm:p-4 text-[10px] uppercase tracking-widest text-left font-semibold" style={{ color: 'var(--text-dim)' }}>Action</th>
              <th className="p-3 sm:p-4 text-[10px] uppercase tracking-widest text-left font-semibold" style={{ color: 'var(--text-dim)' }}>User</th>
              <th className="p-3 sm:p-4 text-[10px] uppercase tracking-widest text-left font-semibold" style={{ color: 'var(--text-dim)' }}>Track</th>
              <th className="p-3 sm:p-4 text-[10px] uppercase tracking-widest text-left font-semibold" style={{ color: 'var(--text-dim)' }}>Artist</th>
              {isSuperAdmin && <th className="p-3 sm:p-4 text-[10px] uppercase tracking-widest text-right font-semibold" style={{ color: 'var(--text-dim)' }}>Action</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={isSuperAdmin ? 6 : 5} className="p-10 text-center text-sm" style={{ color: 'var(--text-dim)' }}>Loading…</td></tr>
            ) : activities.length === 0 ? (
              <tr><td colSpan={isSuperAdmin ? 6 : 5} className="p-10 text-center text-sm" style={{ color: 'var(--text-dim)' }}>No activity yet{debouncedQuery && ' — try a different search'}.</td></tr>
            ) : activities.map(a => {
              const dt = new Date(a.createdAt)
              const dateStr = `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`
              const timeStr = `${String(dt.getHours()).padStart(2,'0')}:${String(dt.getMinutes()).padStart(2,'0')}`
              const isPlay = a.activityType === 'play'
              return (
                <tr key={a._id} style={{ borderBottom: '1px solid var(--border)' }} className="row-hover transition-colors">
                  <td className="p-3 sm:p-4 whitespace-nowrap text-xs" style={{ color: 'var(--text-muted)' }}>
                    <div>{dateStr}</div>
                    <div className="text-[10px]" style={{ color: 'var(--text-dim)' }}>{timeStr}</div>
                  </td>
                  <td className="p-3 sm:p-4">
                    <span className={`chip ${isPlay ? 'chip-play' : 'chip-download'}`}>
                      {isPlay ? <Play size={10} /> : <DownloadCloud size={10} />}
                      {isPlay ? 'Play' : 'Download'}
                    </span>
                  </td>
                  <td className="p-3 sm:p-4 truncate" style={{ maxWidth: 200 }}>
                    <span className="text-sm font-medium" style={{ color: 'var(--text)' }}>{a.userName}</span>
                    <br /><span className="text-[10px] sm:text-xs" style={{ color: 'var(--text-dim)' }}>{a.userEmail}</span>
                  </td>
                  <td className="p-3 sm:p-4 text-xs sm:text-sm truncate" style={{ maxWidth: 200, color: 'var(--text-muted)' }}>{a.trackTitle}</td>
                  <td className="p-3 sm:p-4 text-xs sm:text-sm truncate gold-text/90 font-medium" style={{ maxWidth: 160 }}>{a.artistName || 'Blacklist Studios'}</td>
                  {isSuperAdmin && (
                    <td className="p-3 sm:p-4 text-right">
                      <button onClick={() => deleteOne(a._id, `${isPlay?'Play':'Download'} • ${a.trackTitle} by ${a.artistName||'Blacklist Studios'} • ${a.userName} (${a.userEmail}) • ${dateStr} ${timeStr}`)}
                        className="p-2 inline-flex items-center justify-center rounded-sm transition-colors hover:bg-red-500/10 text-red-400/60 hover:text-red-400" title="Delete">
                        <X size={13} />
                      </button>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {pagination.totalPages > 1 && <Pagination page={page} pageNumbers={pageNumbers} goToPage={goToPage} totalPages={pagination.totalPages} loading={loading} />}

      <p className="text-xs mt-5 text-center" style={{ color: 'var(--text-dim)' }}>
        💡 Only signed-in Google users are tracked. Guest streams remain private. Duplicate plays within 5 minutes are deduplicated.
      </p>
    </div>
  )
}

/* =========================================================================
   ADMINS MANAGER (super admin only) — click-to-edit, paginated (5 per page)
   ========================================================================= */
const ADMIN_PAGE_SIZE = 5

const ADMIN_PERM_ROWS = [
  { key: 'artists',       label: '🎨 Artists',        desc: 'Add, edit & delete artists/groups' },
  { key: 'music',         label: '🎵 Music',          desc: 'Upload, edit & delete tracks' },
  { key: 'donations',     label: '📊 Gifts',          desc: 'View and export fan gift reports' },
  { key: 'analytics',     label: '📈 Analytics',      desc: 'View Plays & Downloads (listener data)' },
  { key: 'announcements', label: '📢 Announcements',  desc: 'Create & schedule pop-up greetings' },
]

function AdminsManager() {
  // Add form
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [newRole, setNewRole] = useState('admin') // 'admin' | 'super' (co-owner)
  const [newPerms, setNewPerms] = useState({ music: false, artists: true, donations: false, analytics: false, announcements: false })
  const [adding, setAdding] = useState(false)

  // List state
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [page, setPage] = useState(1)
  const [admins, setAdmins] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: ADMIN_PAGE_SIZE, total: 0, totalPages: 1, hasMore: false })
  const [listLoading, setListLoading] = useState(true)

  // Edit modal
  const [editing, setEditing] = useState(null) // admin object being edited
  const [editPerms, setEditPerms] = useState({ music: false, artists: true, donations: false, analytics: false })
  const [editName, setEditName] = useState('')
  const [editRole, setEditRole] = useState('admin')
  const [savingEdit, setSavingEdit] = useState(false)

  // Delete confirm
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [confirmText, setConfirmText] = useState('')
  const [deleting, setDeleting] = useState(false)

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300)
    return () => clearTimeout(t)
  }, [query])
  useEffect(() => { setPage(1) }, [debouncedQuery])

  const loadAdmins = async (p = page) => {
    setListLoading(true)
    try {
      const params = new URLSearchParams({ page: String(p), limit: String(ADMIN_PAGE_SIZE) })
      if (debouncedQuery) params.set('search', debouncedQuery)
      const res = await fetch(`/api/admins?${params.toString()}`)
      const d = await res.json().catch(() => null)
      if (res.ok && d && Array.isArray(d.admins)) {
        setAdmins(d.admins)
        setPagination(d.pagination || { page: p, limit: ADMIN_PAGE_SIZE, total: 0, totalPages: 1, hasMore: false })
      } else if (res.status === 503) {
        setAdmins([])
        setPagination({ page: p, limit: ADMIN_PAGE_SIZE, total: 0, totalPages: 1, hasMore: false })
        toast.error('Database unavailable')
      } else {
        toast.error((d && d.error) || 'Failed to load admins')
      }
    } catch (e) { toast.error(e.message) }
    setListLoading(false)
  }
  useEffect(() => { loadAdmins(page) /* eslint-disable-next-line */ }, [page, debouncedQuery])

  // Add new admin
  const addAdmin = async e => {
    e.preventDefault()
    if (!email.trim() || !email.includes('@')) { toast.error('Enter a valid email'); return }
    setAdding(true)
    try {
      const res = await fetch('/api/admins', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          name: name.trim(),
          role: newRole,
          permissions: newRole === 'super' ? { music: true, artists: true, donations: true, analytics: true } : newPerms,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        toast.success(`${email} added as ${newRole === 'super' ? 'Co-Owner' : 'Admin'}`)
        setEmail(''); setName('')
        setNewRole('admin')
        setNewPerms({ music: false, artists: true, donations: false, analytics: false })
        setPage(1)
        loadAdmins(1)
      } else toast.error(data.error || 'Failed to add admin')
    } catch (e) { toast.error(e.message) }
    setAdding(false)
  }

  // Open edit modal
  const openEdit = a => {
    setEditing(a)
    setEditName(a.name || '')
    setEditRole(a.role === 'super' && !a.isPrimaryOwner ? 'super' : 'admin')
    setEditPerms({
      music:         !!a.permissions?.music,
      artists:       a.permissions?.artists !== false,
      donations:     !!a.permissions?.donations,
      analytics:     !!a.permissions?.analytics,
      announcements: !!a.permissions?.announcements,
    })
  }
  const closeEdit = () => {
    if (savingEdit) return
    setEditing(null); setEditName('')
  }
  const saveEdit = async () => {
    if (!editing) return
    setSavingEdit(true)
    try {
      const res = await fetch(`/api/admins/${editing._id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName.trim(),
          role: editRole,
          // Permissions are forced on by server for role:'super', but we send
          // the toggled state for admins.
          permissions: editPerms,
        }),
      })
      const d = await res.json().catch(() => ({}))
      if (res.ok) {
        toast.success(
          editRole === 'super'
            ? `Promoted ${editing.email} to Co-Owner`
            : (editing.role === 'super'
                ? `Demoted ${editing.email} to Admin`
                : `Updated ${editing.email}`)
        )
        setEditing(null); setEditName('')
        // If editing self (shouldn't happen here since primary owner is blocked),
        // the session will refresh on next reload.
        loadAdmins(page)
      } else toast.error(d.error || 'Failed to update')
    } catch (e) { toast.error(e.message) }
    setSavingEdit(false)
  }

  // Delete
  const openDelete = a => { setConfirmDelete(a); setConfirmText('') }
  const cancelDelete = () => { if (!deleting) { setConfirmDelete(null); setConfirmText('') } }
  const confirmDeleteAdmin = async a => {
    setDeleting(true)
    try {
      const res = await fetch(`/api/admins/${a._id}`, { method: 'DELETE' })
      const d = await res.json().catch(() => ({}))
      if (res.ok) {
        toast.success(`${a.email} removed from admins`)
        setConfirmDelete(null); setConfirmText('')
        // If removing the last item on a page beyond page 1, back up a page
        if (admins.length === 1 && page > 1) setPage(page - 1)
        else loadAdmins(page)
      } else toast.error(d.error || 'Failed to remove admin')
    } catch (e) { toast.error(e.message || 'Failed') }
    setDeleting(false)
  }

  // Pagination page number builder (same as Donations/Activity)
  const pageNumbers = useMemo(() => {
    const total = pagination.totalPages || 1, cur = page
    const pages = new Set([1, total, cur, cur-1, cur+1, cur-2, cur+2])
    const arr = [...pages].filter(p => p >= 1 && p <= total).sort((a,b) => a-b)
    const out = []
    for (let i=0; i<arr.length; i++) { if (i>0 && arr[i] - arr[i-1] > 1) out.push(null); out.push(arr[i]) }
    return out
  }, [pagination.totalPages, page])
  const goToPage = p => {
    if (p < 1 || p > pagination.totalPages) return
    setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="space-y-5">
      <Callout tone="gold" icon={Crown}>
        <p className="font-semibold mb-1">Owner Controls</p>
        <p style={{ opacity: 0.85 }}>
          Click any admin card to edit their display name and permissions. Use <strong>Remove Admin</strong> to revoke access.
          The <strong>Analytics</strong> permission controls who can see Plays & Downloads.
          Deleting records and managing admins always stay owner-only.
        </p>
      </Callout>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 md:gap-6 min-w-0">
        {/* ===== Add Admin Form ===== */}
        <form onSubmit={addAdmin} className="surface-card p-4 sm:p-6 space-y-4 h-fit rounded-sm order-2 lg:order-1 lg:col-span-2 min-w-0">
          <div className="flex items-center gap-2 mb-1 pb-3" style={{ borderBottom: '1px solid var(--border)' }}>
            <UserPlus size={17} className="gold-text" />
            <h3 className="font-display text-lg sm:text-xl uppercase" style={{ color: 'var(--text)' }}>Add New Admin</h3>
          </div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Enter the Google email of the person you want to grant access to. They must sign in with that Google account.
          </p>
          <div>
            <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-1.5 font-semibold" style={{ color: 'var(--text-dim)' }}>Google Email *</label>
            <input type="email" required placeholder="admin-email@gmail.com" value={email} onChange={e => setEmail(e.target.value)} className="form-input" />
          </div>
          <div>
            <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-1.5 font-semibold" style={{ color: 'var(--text-dim)' }}>Name (optional)</label>
            <input type="text" placeholder="Display name" value={name} onChange={e => setName(e.target.value)} className="form-input" />
          </div>

          {/* Role selector */}
          <div className="p-3.5 rounded-sm" style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)' }}>
            <p className="text-[10px] sm:text-xs uppercase tracking-widest mb-3 font-semibold" style={{ color: 'var(--text-dim)' }}>Role</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setNewRole('admin')}
                className="p-2.5 text-[11px] uppercase tracking-wider font-semibold rounded-sm transition-colors"
                style={newRole === 'admin'
                  ? { background: 'var(--gold)', color: '#0A0A0A' }
                  : { background: 'rgba(128,128,128,0.12)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
                <Shield size={13} className="inline mr-1.5" />Admin
              </button>
              <button type="button" onClick={() => setNewRole('super')}
                className="p-2.5 text-[11px] uppercase tracking-wider font-semibold rounded-sm transition-colors flex items-center justify-center gap-1.5"
                style={newRole === 'super'
                  ? { background: 'var(--gold)', color: '#0A0A0A' }
                  : { background: 'rgba(128,128,128,0.12)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
                <Crown size={13} />Co-Owner
              </button>
            </div>
            <p className="text-[11px] mt-2.5 leading-relaxed" style={{ color: 'var(--text-dim)' }}>
              {newRole === 'super'
                ? <>Co-Owners have <strong>full access</strong> to Artists, Music, Gifts & Analytics (including deleting records). They <em>cannot</em> manage other admins.</>
                : <>Admins only see what you grant them below. Start with Artists access enabled by default.</>}
            </p>
          </div>

          <div className="p-3.5 space-y-3 rounded-sm" style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)', opacity: newRole === 'super' ? 0.5 : 1, pointerEvents: newRole === 'super' ? 'none' : 'auto' }}>
            <p className="text-[10px] sm:text-xs uppercase tracking-widest font-semibold" style={{ color: 'var(--text-dim)' }}>
              Permissions {newRole === 'super' && <span className="normal-case tracking-normal">— all enabled for Co-Owners</span>}
            </p>
            {ADMIN_PERM_ROWS.map(opt => (
              <label key={opt.key} className="flex items-start justify-between gap-3 cursor-pointer">
                <span className="flex items-start gap-2.5 min-w-0" style={{ color: 'var(--text-muted)' }}>
                  <input
                    type="checkbox"
                    checked={newRole === 'super' ? true : !!newPerms[opt.key]}
                    onChange={e => setNewPerms({ ...newPerms, [opt.key]: e.target.checked })}
                    disabled={newRole === 'super'}
                    className="accent-gold w-4 h-4 mt-0.5 flex-shrink-0"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium" style={{ color: 'var(--text)' }}>{opt.label}</span>
                    <span className="block text-[11px]" style={{ color: 'var(--text-dim)' }}>{opt.desc}</span>
                  </span>
                </span>
              </label>
            ))}
          </div>

          <button
            type="submit"
            disabled={adding || (newRole === 'admin' && !newPerms.music && !newPerms.artists && !newPerms.donations && !newPerms.analytics && !newPerms.announcements)}
            className="btn-gold w-full disabled:opacity-60"
          >
            {adding
              ? 'Adding…'
              : newRole === 'super'
                ? 'Grant Co-Owner Access'
                : 'Grant Admin Access'}
          </button>
        </form>

        {/* ===== Admin List ===== */}
        <div className="lg:col-span-3 order-1 lg:order-2 min-w-0">
          <SectionTitle
            icon={Shield}
            title="Admin Users"
            count={pagination.total}
            subtitle="Click a card to edit · 5 admins per page"
          />
          <SearchInput value={query} onChange={e => setQuery(e.target.value)} placeholder="Search admins by email or name…" />

          {listLoading ? (
            <div className="py-12 text-center" style={{ color: 'var(--text-dim)' }}>
              <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-xs uppercase tracking-widest">Loading admins…</p>
            </div>
          ) : admins.length === 0 ? (
            <EmptyState message={debouncedQuery ? 'No admins match your search.' : 'No other admins yet.'} emoji="👑" />
          ) : (
            <div className="space-y-3">
              {admins.map(a => {
                const isPrimary = !!a.isPrimaryOwner
                const isCoOwner = !isPrimary && a.role === 'super'
                const p = a.permissions || {}
                const activePerms = isCoOwner
                  ? ADMIN_PERM_ROWS.map(r => ({ key: r.key, label: r.label }))
                  : [
                      ...(p.artists !== false ? [{ key: 'artists', label: '🎨 Artists' }] : []),
                      ...(p.music ? [{ key: 'music', label: '🎵 Music' }] : []),
                      ...(p.donations ? [{ key: 'donations', label: '📊 Gifts' }] : []),
                      ...(p.analytics ? [{ key: 'analytics', label: '📈 Analytics' }] : []),
                      ...(p.announcements ? [{ key: 'announcements', label: '📢 Announcements' }] : []),
                    ]
                const locked = isPrimary

                return (
                  <button
                    key={a._id}
                    type="button"
                    onClick={() => !locked && openEdit(a)}
                    disabled={locked}
                    className={`surface-card p-3.5 sm:p-4 rounded-sm w-full text-left transition-all ${locked ? 'ring-1 ring-gold/40 cursor-default' : 'hover:border-[var(--gold-dim)] hover:translate-y-[-1px] cursor-pointer'}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center flex-shrink-0 rounded-sm ${isPrimary || isCoOwner ? 'gold-text' : ''}`}
                        style={{
                          background: (isPrimary || isCoOwner) ? 'var(--gold-dim)' : 'rgba(128,128,128,0.12)',
                          color: (isPrimary || isCoOwner) ? 'var(--gold)' : 'var(--text-muted)',
                        }}>
                        {(isPrimary || isCoOwner) ? <Crown size={18} /> : <Shield size={18} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-display text-sm sm:text-base truncate flex items-center gap-2 flex-wrap" style={{ color: 'var(--text)' }}>
                          {a.name || a.email.split('@')[0]}
                          {isPrimary ? (
                            <span className="chip chip-owner"><Crown size={9} /> Owner</span>
                          ) : isCoOwner ? (
                            <span className="chip chip-owner"><Crown size={9} /> Co-Owner</span>
                          ) : (
                            <span className="chip chip-admin">Admin</span>
                          )}
                        </p>
                        <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{a.email}</p>
                      </div>
                      {!locked && (
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <span className="hidden sm:inline-flex p-2 rounded-sm transition-colors hover:bg-[var(--gold-dim)]" style={{ color: 'var(--text-muted)' }} title="Edit">
                            <Edit size={15} />
                          </span>
                        </div>
                      )}
                    </div>

                    {!locked ? (
                      <div className="mt-3 pt-3 flex flex-wrap gap-1.5" style={{ borderTop: '1px solid var(--border)' }}>
                        {activePerms.length === 0 ? (
                          <span className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-dim)' }}>No permissions granted</span>
                        ) : (
                          activePerms.map(ap => (
                            <span key={ap.key} className="inline-flex items-center gap-1 px-2 py-1 text-[10px] sm:text-[11px] font-semibold rounded-sm uppercase tracking-wider"
                              style={{ background: 'var(--gold-dim)', color: 'var(--gold)' }}>
                              {ap.label}
                            </span>
                          ))
                        )}
                      </div>
                    ) : (
                      <p className="mt-3 pt-3 text-[11px] font-medium" style={{ borderTop: '1px solid var(--border)', color: 'var(--gold)', opacity: 0.7 }}>
                        Full access — primary owner (cannot be modified or removed).
                      </p>
                    )}
                  </button>
                )
              })}
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <Pagination page={page} pageNumbers={pageNumbers} goToPage={goToPage} totalPages={pagination.totalPages} loading={listLoading} />
          )}
        </div>
      </div>

      {/* ===== Edit Admin Modal ===== */}
      {editing && (
        <div className="modal-backdrop" onClick={closeEdit}>
          <div
            className="surface-card rounded-sm w-full max-w-md mx-auto my-auto p-5 sm:p-6 relative"
            onClick={e => e.stopPropagation()}
            style={{ maxHeight: 'calc(100dvh - 2rem)', overflowY: 'auto' }}
          >
            <button
              onClick={closeEdit}
              disabled={savingEdit}
              className="absolute top-3 right-3 p-2 rounded-sm transition-colors hover:bg-[var(--gold-dim)]"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2 mb-1">
              <Edit size={16} className="gold-text" />
              <h3 className="font-display text-lg sm:text-xl uppercase" style={{ color: 'var(--text)' }}>Edit Admin</h3>
            </div>
            <p className="text-xs mb-4 truncate" style={{ color: 'var(--text-muted)' }}>{editing.email}</p>

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-1.5 font-semibold" style={{ color: 'var(--text-dim)' }}>Display Name</label>
                <input
                  type="text"
                  placeholder={editing.email.split('@')[0]}
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  disabled={savingEdit}
                  className="form-input"
                />
              </div>

              {/* Role toggle */}
              <div className="p-3.5 rounded-sm" style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)' }}>
                <p className="text-[10px] sm:text-xs uppercase tracking-widest mb-3 font-semibold" style={{ color: 'var(--text-dim)' }}>Role</p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setEditRole('admin')} disabled={savingEdit}
                    className="p-2.5 text-[11px] uppercase tracking-wider font-semibold rounded-sm transition-colors"
                    style={editRole === 'admin'
                      ? { background: 'var(--gold)', color: '#0A0A0A' }
                      : { background: 'rgba(128,128,128,0.12)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
                    <Shield size={13} className="inline mr-1.5" />Admin
                  </button>
                  <button type="button" onClick={() => setEditRole('super')} disabled={savingEdit}
                    className="p-2.5 text-[11px] uppercase tracking-wider font-semibold rounded-sm transition-colors flex items-center justify-center gap-1.5"
                    style={editRole === 'super'
                      ? { background: 'var(--gold)', color: '#0A0A0A' }
                      : { background: 'rgba(128,128,128,0.12)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
                    <Crown size={13} />Co-Owner
                  </button>
                </div>
                <p className="text-[11px] mt-2.5 leading-relaxed" style={{ color: 'var(--text-dim)' }}>
                  {editRole === 'super'
                    ? <>Co-Owners have <strong>full access</strong> to Artists, Music, Gifts & Analytics. Only you (the Owner) can add/remove/promote admins.</>
                    : <>Admins only see the sections you enable below.</>}
                </p>
              </div>

              <div className="p-3.5 space-y-3 rounded-sm" style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)', opacity: editRole === 'super' ? 0.5 : 1, pointerEvents: editRole === 'super' ? 'none' : 'auto' }}>
                <p className="text-[10px] sm:text-xs uppercase tracking-widest font-semibold" style={{ color: 'var(--text-dim)' }}>
                  Permissions {editRole === 'super' && <span className="normal-case tracking-normal">— all enabled for Co-Owners</span>}
                </p>
                {ADMIN_PERM_ROWS.map(opt => (
                  <label key={opt.key} className="flex items-start justify-between gap-3 cursor-pointer">
                    <span className="flex items-start gap-2.5 min-w-0" style={{ color: 'var(--text-muted)' }}>
                      <input
                        type="checkbox"
                        checked={editRole === 'super' ? true : !!editPerms[opt.key]}
                        onChange={e => setEditPerms({ ...editPerms, [opt.key]: e.target.checked })}
                        disabled={savingEdit || editRole === 'super'}
                        className="accent-gold w-4 h-4 mt-0.5 flex-shrink-0"
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium" style={{ color: 'var(--text)' }}>{opt.label}</span>
                        <span className="block text-[11px]" style={{ color: 'var(--text-dim)' }}>{opt.desc}</span>
                      </span>
                    </span>
                  </label>
                ))}
              </div>

              <div className="flex gap-2.5 pt-1 flex-col-reverse sm:flex-row">
                <button onClick={closeEdit} disabled={savingEdit} className="btn-dark flex-1">Cancel</button>
                <button onClick={saveEdit} disabled={savingEdit} className="btn-gold flex-1">
                  {savingEdit ? 'Saving…' : 'Save Changes'}
                </button>
              </div>

              {/* Remove admin inside modal */}
              <div className="pt-3" style={{ borderTop: '1px solid var(--border)' }}>
                <button
                  onClick={() => { openDelete(editing) }}
                  disabled={savingEdit}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-[11px] uppercase tracking-widest font-semibold rounded-sm transition-colors"
                  style={{ background: 'rgba(248,113,113,0.10)', color: '#fca5a5', border: '1px solid rgba(248,113,113,0.25)' }}
                >
                  <UserMinus size={13} /> Remove Admin
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== Delete Confirm Modal ===== */}
      {confirmDelete && (
        <div className="modal-backdrop" onClick={cancelDelete}>
          <div
            className="surface-card rounded-sm w-full max-w-md mx-auto my-auto p-5 sm:p-6 relative"
            onClick={e => e.stopPropagation()}
            style={{ maxHeight: 'calc(100dvh - 2rem)', overflowY: 'auto', border: '1px solid rgba(248,113,113,0.4)' }}
          >
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-sm flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(248,113,113,0.12)', color: '#f87171' }}>
                <Shield size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-display text-lg sm:text-xl uppercase" style={{ color: '#fca5a5' }}>Remove Admin?</h3>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  This will permanently revoke <strong style={{ color: 'var(--text)' }}>{confirmDelete.email}</strong>&apos;s admin access.
                  They will be signed out of the dashboard immediately. Their Google account and site activity are not affected.
                </p>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-1.5 font-semibold" style={{ color: '#fca5a5' }}>
                Type their email to confirm: <span className="font-mono normal-case tracking-normal">{confirmDelete.email}</span>
              </label>
              <input
                type="email"
                autoFocus
                value={confirmText}
                onChange={e => setConfirmText(e.target.value)}
                disabled={deleting}
                placeholder={confirmDelete.email}
                className="form-input text-sm"
                style={{ borderColor: 'rgba(248,113,113,0.4)' }}
              />
            </div>

            <div className="flex gap-2.5 flex-col-reverse sm:flex-row">
              <button onClick={cancelDelete} disabled={deleting} className="btn-dark flex-1">Cancel</button>
              <button
                onClick={() => confirmDeleteAdmin(confirmDelete)}
                disabled={deleting || confirmText.trim().toLowerCase() !== confirmDelete.email.toLowerCase()}
                className="px-5 py-2.5 text-xs sm:text-sm uppercase tracking-wider font-semibold transition-colors disabled:opacity-50 rounded-sm flex-1 inline-flex items-center justify-center gap-2"
                style={{ background: '#dc2626', color: '#fff' }}
              >
                <Trash2 size={13} /> {deleting ? 'Removing…' : 'Yes, Remove Admin'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* =========================================================================
   ANNOUNCEMENTS MANAGER
   Full CRUD for pop-up announcements (video / image + fireworks / balloons),
   scheduling, duration, show-once, active toggle.
   ========================================================================= */
function AnnouncementsManager({ announcements, onRefresh }) {
  const [form, setForm] = useState({
    title: '',
    message: '',
    type: 'image',
    effect: 'none',
    mediaUrl: '',
    publicId: '',
    durationSec: 8,
    startsAt: '',
    endsAt: '',
    active: true,
    showOncePerUser: true,
  })
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [editing, setEditing] = useState(null)

  const reset = () => {
    setForm({
      title: '', message: '', type: 'image', effect: 'none',
      mediaUrl: '', publicId: '', durationSec: 8,
      startsAt: '', endsAt: '', active: true, showOncePerUser: true,
    })
    setEditing(null)
  }

  const startEdit = (a) => {
    setEditing(a)
    setForm({
      title: a.title || '',
      message: a.message || '',
      type: a.type || 'image',
      effect: a.effect || 'none',
      mediaUrl: a.mediaUrl || '',
      publicId: a.publicId || '',
      durationSec: a.durationSec || 8,
      startsAt: a.startsAt ? toLocalInput(a.startsAt) : '',
      endsAt: a.endsAt ? toLocalInput(a.endsAt) : '',
      active: a.active !== false,
      showOncePerUser: a.showOncePerUser !== false,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Convert ISO/Date to datetime-local value "YYYY-MM-DDTHH:MM"
  const toLocalInput = (d) => {
    const dt = new Date(d)
    if (isNaN(dt.getTime())) return ''
    const pad = n => String(n).padStart(2, '0')
    return `${dt.getFullYear()}-${pad(dt.getMonth()+1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`
  }

  const uploadMedia = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('folder', 'announcements')
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const d = await res.json().catch(() => ({}))
      if (d.url) {
        setForm(f => ({
          ...f,
          mediaUrl: d.url,
          publicId: d.public_id || d.publicId || '',
          type: d.mediaType === 'video' ? 'video' : 'image',
        }))
        toast.success('Uploaded!')
      } else {
        toast.error(d.error || 'Upload failed')
      }
    } catch (err) {
      toast.error(err.message || 'Upload failed')
    }
    setUploading(false)
  }

  const save = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) { toast.error('Title is required'); return }
    if (!form.mediaUrl) { toast.error('Upload an image or video first, or paste a URL'); return }
    const dur = Number(form.durationSec)
    if (isNaN(dur) || dur < 3 || dur > 120) { toast.error('Duration must be 3–120 seconds'); return }
    setSaving(true)
    try {
      const payload = {
        title: form.title.trim(),
        message: form.message.trim(),
        type: form.type,
        effect: form.effect,
        mediaUrl: form.mediaUrl,
        publicId: form.publicId,
        durationSec: dur,
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
        endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
        active: !!form.active,
        showOncePerUser: !!form.showOncePerUser,
      }
      const url = editing ? `/api/announcements/${editing.id}` : '/api/announcements'
      const method = editing ? 'PATCH' : 'POST'
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const d = await res.json().catch(() => ({}))
      if (res.ok) {
        toast.success(editing ? 'Announcement updated!' : 'Announcement published!')
        reset()
        onRefresh()
      } else {
        toast.error(d.error || 'Failed to save')
      }
    } catch (err) {
      toast.error(err.message)
    }
    setSaving(false)
  }

  const toggleActive = async (a) => {
    try {
      const res = await fetch(`/api/announcements/${a.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !a.active }),
      })
      if (res.ok) { toast.success(a.active ? 'Hidden' : 'Activated'); onRefresh() }
      else toast.error('Failed to update')
    } catch (e) { toast.error(e.message) }
  }

  const del = async (a) => {
    if (!confirm(`Delete announcement "${a.title}"?`)) return
    try {
      const res = await fetch(`/api/announcements/${a.id}`, { method: 'DELETE' })
      if (res.ok) { toast.success('Deleted'); if (editing && editing.id === a.id) reset(); onRefresh() }
      else toast.error('Failed')
    } catch (e) { toast.error(e.message) }
  }

  const now = new Date()
  const getStatus = (a) => {
    if (!a.active) return { label: 'Inactive', color: 'var(--text-dim)', bg: 'rgba(128,128,128,0.12)' }
    if (a.startsAt && new Date(a.startsAt) > now) return { label: 'Scheduled', color: '#60a5fa', bg: 'rgba(96,165,250,0.12)' }
    if (a.endsAt && new Date(a.endsAt) < now) return { label: 'Expired', color: '#f87171', bg: 'rgba(248,113,113,0.12)' }
    return { label: 'Live Now', color: '#34d399', bg: 'rgba(52,211,153,0.12)' }
  }

  const formatDate = (d) => {
    if (!d) return '—'
    const dt = new Date(d)
    if (isNaN(dt.getTime())) return '—'
    return dt.toLocaleString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 md:gap-6 min-w-0">
      {/* === FORM === */}
      <form onSubmit={save} className="surface-card p-4 sm:p-6 space-y-4 h-fit rounded-sm lg:col-span-2 min-w-0">
        <div className="flex items-center gap-2 pb-3 mb-2" style={{ borderBottom: '1px solid var(--border)' }}>
          <Megaphone size={17} className="gold-text" />
          <h3 className="font-display text-lg sm:text-xl uppercase" style={{ color: 'var(--text)' }}>
            {editing ? 'Edit Pop-up' : 'New Pop-up Announcement'}
          </h3>
        </div>

        <Callout tone="gold" icon={Sparkles}>
          Pop-ups show full-screen to every visitor on their next page load. Video plays
          until ended; images auto-dismiss after the timer (default 8s). Visitors can skip any time.
        </Callout>

        <div>
          <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-1.5 font-semibold" style={{ color: 'var(--text-dim)' }}>Title *</label>
          <input
            type="text"
            required
            maxLength={120}
            placeholder="e.g. Winner of the Month — Pablo!"
            value={form.title}
            onChange={e => setForm({ ...form, title: e.target.value })}
            className="form-input"
          />
        </div>

        <div>
          <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-1.5 font-semibold" style={{ color: 'var(--text-dim)' }}>Message (optional)</label>
          <textarea
            rows={2}
            maxLength={400}
            placeholder="Short subtext shown under the title"
            value={form.message}
            onChange={e => setForm({ ...form, message: e.target.value })}
            className="form-input resize-none"
          />
        </div>

        {/* Media type */}
        <div>
          <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-2 font-semibold" style={{ color: 'var(--text-dim)' }}>Media Type</label>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setForm({ ...form, type: 'image' })}
              className="p-2.5 text-xs uppercase tracking-wider font-semibold rounded-sm flex items-center justify-center gap-1.5 transition-colors"
              style={form.type === 'image'
                ? { background: 'var(--gold)', color: '#0A0A0A' }
                : { background: 'rgba(128,128,128,0.12)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
              <ImageIcon size={14} /> Image
            </button>
            <button type="button" onClick={() => setForm({ ...form, type: 'video' })}
              className="p-2.5 text-xs uppercase tracking-wider font-semibold rounded-sm flex items-center justify-center gap-1.5 transition-colors"
              style={form.type === 'video'
                ? { background: 'var(--gold)', color: '#0A0A0A' }
                : { background: 'rgba(128,128,128,0.12)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
              <Video size={14} /> Video
            </button>
          </div>
        </div>

        {/* Effect (images only) */}
        {form.type === 'image' && (
          <div>
            <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-2 font-semibold" style={{ color: 'var(--text-dim)' }}>Effect</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'none', label: 'None', icon: ImageIcon },
                { id: 'fireworks', label: '🎆 Winner', icon: Sparkles },
                { id: 'balloons', label: '🎈 Birthday', icon: Calendar },
              ].map(opt => {
                const Icon = opt.icon
                return (
                  <button key={opt.id} type="button" onClick={() => setForm({ ...form, effect: opt.id })}
                    className="p-2.5 text-[11px] uppercase tracking-wider font-semibold rounded-sm flex flex-col items-center gap-1 transition-colors"
                    style={form.effect === opt.id
                      ? { background: 'var(--gold)', color: '#0A0A0A' }
                      : { background: 'rgba(128,128,128,0.12)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
                    <Icon size={15} />
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Upload */}
        <div>
          <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-2 font-semibold" style={{ color: 'var(--text-dim)' }}>
            {form.type === 'video' ? 'Video File' : 'Image'}
          </label>
          <input
            type="file"
            accept={form.type === 'video' ? 'video/*' : 'image/*'}
            onChange={uploadMedia}
            disabled={uploading}
            className="text-[10px] sm:text-xs mb-2 block w-full min-w-0 truncate"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            placeholder="or paste URL"
            value={form.mediaUrl}
            onChange={e => setForm({ ...form, mediaUrl: e.target.value })}
            className="form-input"
          />
          {form.mediaUrl && (
            <div className="mt-2 rounded-sm overflow-hidden" style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)' }}>
              {form.type === 'video' ? (
                <video src={form.mediaUrl} controls className="w-full max-h-48 object-contain bg-black" />
              ) : (
                <img src={form.mediaUrl} alt="preview" className="w-full max-h-48 object-contain" />
              )}
            </div>
          )}
          {uploading && <p className="text-[11px] gold-text mt-1">Uploading…</p>}
        </div>

        {/* Duration (images only) */}
        {form.type === 'image' && (
          <div>
            <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-1.5 font-semibold" style={{ color: 'var(--text-dim)' }}>
              <Timer size={11} className="inline mr-1" /> Auto-dismiss after ({form.durationSec} seconds)
            </label>
            <input
              type="range"
              min={3}
              max={30}
              step={1}
              value={form.durationSec}
              onChange={e => setForm({ ...form, durationSec: Number(e.target.value) })}
              className="w-full accent-gold"
            />
            <div className="flex justify-between text-[10px]" style={{ color: 'var(--text-dim)' }}>
              <span>3s</span><span>8s (default)</span><span>30s</span>
            </div>
          </div>
        )}

        {/* Schedule */}
        <div className="p-3.5 rounded-sm space-y-3" style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)' }}>
          <p className="text-[10px] sm:text-xs uppercase tracking-widest font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-dim)' }}>
            <CalendarClock size={12} /> Schedule
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] mb-1" style={{ color: 'var(--text-dim)' }}>Starts at</label>
              <input type="datetime-local" value={form.startsAt} onChange={e => setForm({ ...form, startsAt: e.target.value })} className="form-input text-sm" />
              <p className="text-[10px] mt-1" style={{ color: 'var(--text-dim)' }}>Leave blank = show immediately</p>
            </div>
            <div>
              <label className="block text-[10px] mb-1" style={{ color: 'var(--text-dim)' }}>Ends at</label>
              <input type="datetime-local" value={form.endsAt} onChange={e => setForm({ ...form, endsAt: e.target.value })} className="form-input text-sm" />
              <p className="text-[10px] mt-1" style={{ color: 'var(--text-dim)' }}>Leave blank = until disabled</p>
            </div>
          </div>
          <label className="flex items-center gap-2.5 text-sm cursor-pointer" style={{ color: 'var(--text-muted)' }}>
            <input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} className="accent-gold w-4 h-4" />
            <span>Active (visible to visitors)</span>
          </label>
          <label className="flex items-center gap-2.5 text-sm cursor-pointer" style={{ color: 'var(--text-muted)' }}>
            <input type="checkbox" checked={form.showOncePerUser} onChange={e => setForm({ ...form, showOncePerUser: e.target.checked })} className="accent-gold w-4 h-4" />
            <span>Show only once per visitor</span>
          </label>
        </div>

        <div className="flex gap-2.5 pt-1">
          <button type="submit" disabled={saving || uploading} className="btn-gold flex-1 disabled:opacity-60 text-xs sm:text-sm">
            {saving ? 'Saving…' : (editing ? 'Update Pop-up' : 'Publish Pop-up')}
          </button>
          {editing && <button type="button" onClick={reset} className="btn-dark">Cancel</button>}
        </div>
      </form>

      {/* === LIST === */}
      <div className="lg:col-span-3 min-w-0">
        <SectionTitle
          icon={Megaphone}
          title="Announcements"
          count={announcements.length}
          subtitle="Only one pop-up shows at a time — the most recently updated active one in its window."
        />
        {announcements.length === 0 ? (
          <EmptyState message="No announcements yet. Create your first pop-up!" emoji="📢" />
        ) : (
          <div className="space-y-3">
            {announcements.map(a => {
              const status = getStatus(a)
              return (
                <div key={a.id} className="surface-card p-3.5 sm:p-4 rounded-sm flex flex-col sm:flex-row gap-3 sm:gap-4">
                  {/* Thumbnail */}
                  <div className="flex-shrink-0 w-full sm:w-32 h-24 sm:h-24 rounded-sm overflow-hidden flex items-center justify-center"
                    style={{ background: '#000', border: '1px solid var(--border)' }}>
                    {a.type === 'video' ? (
                      <video src={a.mediaUrl} className="w-full h-full object-cover" muted />
                    ) : (
                      <img src={a.mediaUrl} alt="" className="w-full h-full object-cover" />
                    )}
                  </div>
                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div className="min-w-0">
                        <p className="font-display uppercase text-sm sm:text-base truncate flex items-center gap-2 flex-wrap" style={{ color: 'var(--text)' }}>
                          {a.title}
                          <span className="text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded-sm font-semibold uppercase tracking-wider"
                            style={{ background: status.bg, color: status.color }}>
                            {status.label}
                          </span>
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] sm:text-[11px] mt-1" style={{ color: 'var(--text-dim)' }}>
                          <span className="inline-flex items-center gap-1">
                            {a.type === 'video' ? <Video size={10} /> : <ImageIcon size={10} />}
                            {a.type === 'video' ? 'Video' : 'Image'}
                          </span>
                          {a.effect !== 'none' && a.type === 'image' && (
                            <span>
                              · {a.effect === 'fireworks' ? '🎆 Fireworks' : '🎈 Balloons'}
                            </span>
                          )}
                          {a.type === 'image' && <span>· {a.durationSec}s auto-dismiss</span>}
                          {a.showOncePerUser && <span>· once per user</span>}
                        </div>
                      </div>
                      {/* Active toggle */}
                      <IoSSwitch on={!!a.active} onChange={() => toggleActive(a)} />
                    </div>
                    {a.message && (
                      <p className="text-xs mt-1.5 line-clamp-2" style={{ color: 'var(--text-muted)' }}>{a.message}</p>
                    )}
                    <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 mt-2 text-[10px] sm:text-[11px]" style={{ color: 'var(--text-dim)' }}>
                      <div className="flex items-center gap-1"><CalendarClock size={10} /> Starts: {formatDate(a.startsAt)}</div>
                      <div className="flex items-center gap-1"><Clock size={10} /> Ends: {formatDate(a.endsAt)}</div>
                      <div className="flex items-center gap-1"><Eye size={10} /> {a.views?.toLocaleString?.() || 0} views</div>
                      <div className="flex items-center gap-1"><MousePointerClick size={10} /> {a.skips?.toLocaleString?.() || 0} skips</div>
                    </div>
                    <div className="flex items-center gap-2 mt-3 flex-wrap">
                      <button onClick={() => startEdit(a)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] uppercase tracking-wider font-semibold rounded-sm transition-colors"
                        style={{ background: 'var(--gold-dim)', color: 'var(--gold)' }}>
                        <Edit size={12} /> Edit
                      </button>
                      <button onClick={() => del(a)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] uppercase tracking-wider font-semibold rounded-sm transition-colors hover:bg-red-500/10 text-red-400/70 hover:text-red-400">
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

/* =========================================================================
   VIRTUAL TIKTOK LIVE PRODUCT MANAGER
   ========================================================================= */
function ProductsManager({ products, onRefresh }) {
  const blank = {
    name: '',
    description: '',
    priceUsd: '',
    imageUrl: '',
    videoUrl: '',
    order: 0,
    active: true,
  }
  const [form, setForm] = useState(blank)
  const [editing, setEditing] = useState(null)
  const [query, setQuery] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState('')
  const [fxRate, setFxRate] = useState(58)

  useEffect(() => {
    fetch('/api/currency', { cache: 'no-store' })
      .then(res => res.json())
      .then(data => { if (Number.isFinite(Number(data?.rate)) && Number(data.rate) > 0) setFxRate(Number(data.rate)) })
      .catch(() => {})
  }, [])

  const filtered = products.filter(product => {
    const q = query.trim().toLowerCase()
    return !q || product.name?.toLowerCase().includes(q) || product.description?.toLowerCase().includes(q)
  })

  const reset = () => {
    setForm(blank)
    setEditing(null)
  }

  const startEdit = product => {
    setEditing(product)
    setForm({
      name: product.name || '',
      description: product.description || '',
      priceUsd: product.priceUsd ?? (Number(product.pricePesos || 0) / Number(product.fxRate || 58)), 
      imageUrl: product.imageUrl || '',
      videoUrl: product.videoUrl || '',
      order: product.order || 0,
      active: product.active !== false,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const uploadAsset = async (event, field, folder) => {
    const file = event.target.files?.[0]
    if (!file) return
    setUploading(field)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('folder', folder)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok || !data.url) throw new Error(data.error || 'Upload failed')
      setForm(prev => ({ ...prev, [field]: data.url }))
      toast.success(field === 'imageUrl' ? 'Product icon uploaded' : 'Gift Sneak Peek uploaded')
    } catch (e) {
      toast.error(e.message || 'Upload failed')
    } finally {
      setUploading('')
      event.target.value = ''
    }
  }

  const save = async event => {
    event.preventDefault()
    if (!form.name.trim()) return toast.error('Product name is required')
    if (!form.imageUrl.trim()) return toast.error('Upload or paste the product icon URL')
    const price = Number(form.priceUsd)
    if (!Number.isFinite(price) || price < 0.01) return toast.error('Enter a valid price of at least $0.01')

    setSaving(true)
    try {
      const endpoint = editing ? `/api/products/${editing._id}` : '/api/products'
      const res = await fetch(endpoint, {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, priceUsd: price, order: Number(form.order) || 0 }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not save product')
      toast.success(editing ? 'Product updated' : 'Product added')
      reset()
      onRefresh()
    } catch (e) {
      toast.error(e.message || 'Could not save product')
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async product => {
    try {
      const res = await fetch(`/api/products/${product._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !product.active }),
      })
      if (!res.ok) throw new Error('Could not update visibility')
      toast.success(product.active ? 'Product hidden from storefront' : 'Product published')
      onRefresh()
    } catch (e) {
      toast.error(e.message)
    }
  }

  const remove = async product => {
    if (!confirm(`Delete “${product.name}”? Existing paid orders will keep their saved product details.`)) return
    try {
      const res = await fetch(`/api/products/${product._id}`, { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Could not delete product')
      toast.success('Product deleted')
      if (editing?._id === product._id) reset()
      onRefresh()
    } catch (e) {
      toast.error(e.message)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 md:gap-6 min-w-0">
      <form onSubmit={save} className="surface-card p-4 sm:p-6 space-y-4 h-fit rounded-sm lg:col-span-2 min-w-0">
        <div className="flex items-center gap-2 pb-3 mb-2" style={{ borderBottom: '1px solid var(--border)' }}>
          <Package size={17} className="gold-text" />
          <h3 className="font-display text-lg sm:text-xl uppercase" style={{ color: 'var(--text)' }}>
            {editing ? 'Edit Virtual Gift' : 'Add Virtual Gift'}
          </h3>
        </div>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Add the icon fans will buy and, if available, the Gift Sneak Peek video your operator will play on TikTok Live.
          You can add or replace the video later. Only admins can manage it; hidden products stay in this dashboard but disappear from the public Support page.
        </p>
        <input required maxLength={120} placeholder="Product name * (e.g. Galaxy Burst)" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="form-input" />
        <textarea maxLength={600} rows={3} placeholder="Description shown before checkout" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="form-input resize-none" />
        <div>
          <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-1.5 font-semibold" style={{ color: 'var(--text-dim)' }}>Price in USD *</label>
          <input required type="number" min="0.01" max="100000" step="0.01" placeholder="e.g. 2.00" value={form.priceUsd} onChange={e => setForm({ ...form, priceUsd: e.target.value })} className="form-input" />
          <p className="text-[10px] mt-1" style={{ color: 'var(--text-dim)' }}>PHP equivalent is calculated automatically using the live exchange rate.</p>
          {Number(form.priceUsd) > 0 && <p className="text-xs mt-1.5 gold-text font-semibold">Display: ${Number(form.priceUsd).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} · ₱{(Number(form.priceUsd) * fxRate).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>}
        </div>
        <input type="number" min="0" step="1" placeholder="Display order (0 = first)" value={form.order} onChange={e => setForm({ ...form, order: e.target.value })} className="form-input" />

        <div>
          <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-2 font-semibold" style={{ color: 'var(--text-dim)' }}>Product Icon / Image *</label>
          <input type="file" accept="image/*" disabled={uploading === 'imageUrl'} onChange={e => uploadAsset(e, 'imageUrl', 'product-images')} className="text-[10px] sm:text-xs mb-2 block w-full min-w-0 truncate" style={{ color: 'var(--text-muted)' }} />
          <input required placeholder="or paste image URL" value={form.imageUrl} onChange={e => setForm({ ...form, imageUrl: e.target.value })} className="form-input" />
          {uploading === 'imageUrl' && <p className="text-[11px] gold-text mt-1">Uploading icon…</p>}
          {form.imageUrl && <img src={form.imageUrl} alt="Product preview" className="mt-2 w-28 h-28 object-cover rounded-sm" style={{ border: '1px solid var(--border)' }} />}
        </div>

        <div>
          <label className="block text-[10px] sm:text-xs uppercase tracking-widest mb-2 font-semibold" style={{ color: 'var(--text-dim)' }}>Gift Sneak Peek Video <span className="normal-case tracking-normal font-normal">(optional)</span></label>
          <input type="file" accept="video/*" disabled={uploading === 'videoUrl'} onChange={e => uploadAsset(e, 'videoUrl', 'product-videos')} className="text-[10px] sm:text-xs mb-2 block w-full min-w-0 truncate" style={{ color: 'var(--text-muted)' }} />
          <input placeholder="or paste MP4/video URL (optional)" value={form.videoUrl} onChange={e => setForm({ ...form, videoUrl: e.target.value })} className="form-input" />
          {uploading === 'videoUrl' && <p className="text-[11px] gold-text mt-1">Uploading Gift Sneak Peek…</p>}
          {form.videoUrl && <video src={form.videoUrl} controls muted className="mt-2 w-full max-h-44 bg-black object-contain rounded-sm" />}
        </div>

        <label className="flex items-center gap-2.5 text-sm cursor-pointer" style={{ color: 'var(--text-muted)' }}>
          <input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} className="accent-gold w-4 h-4" />
          <span>Published on Support page</span>
        </label>

        <div className="flex gap-2.5 pt-1">
          <button type="submit" disabled={saving || !!uploading} className="btn-gold flex-1 disabled:opacity-60 text-xs sm:text-sm">
            {saving ? 'Saving…' : (editing ? 'Update Product' : 'Add Product')}
          </button>
          {editing && <button type="button" onClick={reset} className="btn-dark">Cancel</button>}
        </div>
      </form>

      <div className="lg:col-span-3 min-w-0">
        <SectionTitle icon={Package} title="TikTok Live Gifts" count={filtered.length} subtitle="Each product has its own icon, price, and optional Gift Sneak Peek." />
        <SearchInput value={query} onChange={e => setQuery(e.target.value)} placeholder="Search products…" />
        {filtered.length === 0 ? (
          <EmptyState message={query ? 'No products match your search.' : 'No products yet. Add your first virtual gift.'} emoji="🎁" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[760px] overflow-y-auto pr-1">
            {filtered.map(product => (
              <div key={product._id} className="surface-card rounded-sm overflow-hidden min-w-0">
                <div className="flex gap-3 p-3.5">
                  <div className="w-20 h-20 flex-shrink-0 bg-black/30 rounded-sm overflow-hidden" style={{ border: '1px solid var(--border)' }}>
                    <img src={product.imageUrl} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-display uppercase text-sm truncate" style={{ color: 'var(--text)' }}>{product.name}</h4>
                      <span className={`chip ${product.active ? 'chip-completed' : 'chip-failed'} flex-shrink-0`}>{product.active ? 'Live' : 'Hidden'}</span>
                    </div>
                    <p className="gold-text font-semibold mt-1">{formatDualProductPrice(product)}</p>
                    <p className="text-[10px] mt-1 line-clamp-2" style={{ color: 'var(--text-muted)' }}>{product.description || 'No description'}</p>
                    <div className="flex items-center gap-1.5 mt-2 text-[10px]" style={{ color: product.videoUrl ? 'var(--text-dim)' : 'var(--gold)' }}>
                      <PlayCircle size={11} /> {product.videoUrl ? 'Gift Sneak Peek ready' : 'Gift Sneak Peek optional'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 px-3.5 py-2.5" style={{ borderTop: '1px solid var(--border)' }}>
                  <button type="button" onClick={() => startEdit(product)} className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] uppercase tracking-wider font-semibold rounded-sm" style={{ background: 'var(--gold-dim)', color: 'var(--gold)' }}><Edit size={11} /> Edit</button>
                  <button type="button" onClick={() => toggleActive(product)} className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] uppercase tracking-wider font-semibold rounded-sm" style={{ color: 'var(--text-muted)', border: '1px solid var(--border)' }}>{product.active ? 'Hide' : 'Publish'}</button>
                  <button type="button" onClick={() => remove(product)} className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] uppercase tracking-wider font-semibold rounded-sm ml-auto text-red-400/70 hover:text-red-400"><Trash2 size={11} /> Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function formatDualProductPrice(product) {
  const usd = '$' + Number(product?.priceUsd || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const php = '₱' + Number(product?.pricePesos || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return `${usd} · ${php}`
}

function formatDualAdminAmount(php, rate) {
  const pesos = Number(php || 0)
  const usd = pesos / Number(rate || 58)
  return `$${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} · ₱${pesos.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function formatDonationDual(donation, rate) {
  const pesos = Number(donation?.amount || 0) / 100
  const usd = Number(donation?.productPriceUsdCents || 0) > 0
    ? Number(donation.productPriceUsdCents) / 100
    : Number(donation?.amountUsdCents || 0) > 0
      ? Number(donation.amountUsdCents) / 100
      : pesos / Number(rate || 58)
  return `$${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} · ₱${pesos.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
