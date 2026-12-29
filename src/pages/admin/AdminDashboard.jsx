import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'

import {
  ShieldCheck,
  HeartHandshake,
  Users,
  Mail,
  CalendarDays,
  Video,
  LogOut,
  ArrowUpRight,
  ArrowRight,
} from 'lucide-react'

import { useAuth } from '../../context/AuthContext'

import { getPrayerCounts } from '../../services/prayerService'
import { getMinistryCounts } from '../../services/ministryService'
import { getEventCounts } from '../../services/eventService'
import { getVideoCounts } from '../../services/videoService'
import { getContactCounts } from '../../services/contactService'

import '../../styles/admin.css'
import '../../styles/prayer-admin.css'

// =========================================
// ADMIN MODULES
// =========================================

const modules = [
  {
    id: 'prayer',
    title: 'Prayer Requests',
    description:
      'Receive and manage prayer requests.',
    icon: HeartHandshake,
    path: '/admin/prayer-requests',
    loadCounts: getPrayerCounts,
    notificationKey: 'new',
    notificationLabel: 'New',
    statistics: [
      { key: 'total', label: 'Total' },
      { key: 'prayed', label: 'Prayed For' },
    ],
  },
  {
    id: 'ministries',
    title: 'Ministry Connections',
    description:
      'Manage ministry registrations, follow-ups, and connections.',
    icon: Users,
    path: '/admin/ministry-connections',
    loadCounts: getMinistryCounts,
    notificationKey: 'new',
    notificationLabel: 'New',
    statistics: [
      { key: 'total', label: 'Total' },
      { key: 'new', label: 'New' },
      { key: 'contacted', label: 'Contacted' },
      { key: 'connected', label: 'Connected' },
    ],
  },
  {
    id: 'events',
    title: 'Events',
    description:
      'Manage church events, announcements, and upcoming gatherings.',
    icon: CalendarDays,
    path: '/admin/events',
    loadCounts: getEventCounts,
    notificationKey: 'upcoming',
    notificationLabel: 'Upcoming',
    statistics: [
      { key: 'total', label: 'Total' },
      { key: 'draft', label: 'Drafts' },
      { key: 'published', label: 'Published' },
      { key: 'upcoming', label: 'Upcoming' },
      { key: 'featured', label: 'Featured' },
    ],
  },
  {
    id: 'videos',
    title: 'Manage Videos',
    description:
      'Upload worship clips, messages, and featured videos for the Watch page.',
    icon: Video,
    path: '/admin/videos',
    loadCounts: getVideoCounts,
    notificationKey: 'draft',
    notificationLabel: 'Drafts',
    statistics: [
      { key: 'total', label: 'Total' },
      { key: 'published', label: 'Published' },
      { key: 'draft', label: 'Drafts' },
      { key: 'featured', label: 'Featured' },
    ],
  },
  {
    id: 'contact',
    title: 'Contact Messages',
    description:
      'Manage visitor inquiries, communications, and follow-ups.',
    icon: Mail,
    path: '/admin/contact-messages',
    loadCounts: getContactCounts,
    notificationKey: 'new',
    notificationLabel: 'New',
    statistics: [
      { key: 'total', label: 'Total' },
      { key: 'new', label: 'New' },
      { key: 'reviewed', label: 'Reviewed' },
      { key: 'responded', label: 'Responded' },
    ],
  },
]

// =========================================
// INITIAL MODULE STATISTICS
// =========================================

const initialModuleStats = Object.fromEntries(
  modules.map((module) => [
    module.id,
    {
      counts: null,
      error: false,
    },
  ])
)

// =========================================
// ADMIN MODULE CARD
// =========================================

function AdminModuleCard({
  module,
  stats,
  index,
}) {
  const Icon = module.icon

  const counts = stats?.counts
  const hasError = stats?.error

  const notificationCount =
    counts?.[module.notificationKey] ?? 0

  return (
    <motion.article
      className="admin-module-wrapper"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: index * 0.07,
      }}
    >

      <Link
        to={module.path}
        className="admin-module-card admin-module-active"
      >

        {/* MODULE ICON AND NOTIFICATIONS */}

        <div className="admin-module-top">

          <div className="admin-module-icon">
            <Icon size={26} />
          </div>

          {notificationCount > 0 && (
            <span className="admin-module-notification">
              {notificationCount}{' '}
              {module.notificationLabel}
            </span>
          )}

        </div>

        {/* MODULE INFORMATION */}

        <h2>{module.title}</h2>

        <p>{module.description}</p>

        {/* MODULE STATISTICS */}

        <div className="admin-module-counts">

          {counts ? (

            module.statistics.map((statistic) => (
              <span key={statistic.key}>
                {counts[statistic.key] ?? 0}{' '}
                {statistic.label}
              </span>
            ))

          ) : (

            <span>
              {hasError
                ? 'Statistics unavailable'
                : 'Loading statistics...'}
            </span>

          )}

        </div>

        {/* MODULE FOOTER */}

        <div className="admin-module-bottom">

          <span className="admin-module-status">
            Active
          </span>

          <span className="admin-module-link">
            Open Module
            <ArrowRight size={16} />
          </span>

        </div>

      </Link>

    </motion.article>
  )
}

// =========================================
// ADMIN DASHBOARD
// =========================================

export default function AdminDashboard() {
  const { profile, user, signOut } = useAuth()

  const [error, setError] = useState('')

  const [signingOut, setSigningOut] =
    useState(false)

  const [moduleStats, setModuleStats] =
    useState(initialModuleStats)

  // =========================================
  // LOAD MODULE STATISTICS
  // =========================================

  useEffect(() => {
    let active = true

    async function loadModuleCounts(module) {
      try {
        const counts = await module.loadCounts()

        if (!active) return

        setModuleStats((previous) => ({
          ...previous,

          [module.id]: {
            counts,
            error: false,
          },
        }))

      } catch {
        if (!active) return

        setModuleStats((previous) => ({
          ...previous,

          [module.id]: {
            counts: null,
            error: true,
          },
        }))
      }
    }

    // Each module loads independently.
    // A failure in one module will not
    // prevent the others from displaying.

    modules.forEach((module) => {
      loadModuleCounts(module)
    })

    return () => {
      active = false
    }
  }, [])

  // =========================================
  // SIGN OUT
  // =========================================

  async function handleSignOut() {
    setSigningOut(true)
    setError('')

    try {
      await signOut()

    } catch {
      setError(
        'Unable to sign out. Please try again.'
      )

    } finally {
      setSigningOut(false)
    }
  }

  return (
    <main className="admin-dashboard">

      {/* ===================================
          DASHBOARD NAVIGATION
      =================================== */}

      <header className="admin-dashboard-nav">

        <div className="admin-dashboard-brand">

          <div className="admin-brand-icon">
            <ShieldCheck size={24} />
          </div>

          <div>
            <h2>P.D.T. Administration</h2>

            <p>Church management portal</p>
          </div>

        </div>

        <div className="admin-nav-actions">

          <Link
            to="/"
            className="admin-secondary-button"
          >
            View Website
            <ArrowUpRight size={16} />
          </Link>

          <button
            type="button"
            className="admin-secondary-button"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            <LogOut size={16} />

            {signingOut
              ? 'Signing out...'
              : 'Sign Out'}
          </button>

        </div>

      </header>

      {/* ===================================
          ERROR MESSAGE
      =================================== */}

      {error && (
        <div
          className="admin-error"
          role="alert"
        >
          {error}
        </div>
      )}

      {/* ===================================
          WELCOME SECTION
      =================================== */}

      <section className="admin-welcome">

        <span className="admin-eyebrow">
          CHURCH MANAGEMENT
        </span>

        <h1>
          Welcome, {profile?.full_name}.
        </h1>

        <p>
          Manage your church's digital experience
          from one secure location.
        </p>

        <div className="admin-account-info">

          <ShieldCheck size={17} />

          <span>
            {profile?.role === 'super_admin'
              ? 'Super Administrator'
              : 'Administrator'}
          </span>

          <span className="admin-account-email">
            {user?.email}
          </span>

        </div>

      </section>

      {/* ===================================
          ADMIN MODULE GRID
      =================================== */}

      <section
        className="admin-module-grid"
        aria-label="Church management modules"
      >

        {modules.map((module, index) => (
          <AdminModuleCard
            key={module.id}
            module={module}
            stats={moduleStats[module.id]}
            index={index}
          />
        ))}

      </section>

      {/* ===================================
          FOOTER
      =================================== */}

      <footer className="admin-dashboard-footer">
        GREATER PRAISE AND DELIVERANCE TABERNACLE
      </footer>

    </main>
  )
}