
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'

import {
  ArrowLeft,
  RefreshCw,
  HeartHandshake,
  Inbox,
  Eye,
  CheckCheck,
  Search,
  UserRound,
  Mail,
  Trash2,
  LoaderCircle,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  X,
  LockKeyhole,
} from 'lucide-react'

import {
  getPrayerRequests,
  getPrayerCounts,
  updatePrayerStatus,
  deletePrayerRequest,
} from '../../services/prayerService'

import {
  prayerCategories,
  getPrayerCategoryLabel,
} from '../../data/prayerCategories'

import '../../styles/admin.css'
import '../../styles/prayer-admin.css'

const PAGE_SIZE = 25

const statusOptions = [
  { value: 'all', label: 'All Requests' },
  { value: 'new', label: 'New' },
  { value: 'reviewed', label: 'Reviewed' },
  { value: 'prayed', label: 'Prayed For' },
]

const initialCounts = {
  total: 0,
  new: 0,
  reviewed: 0,
  prayed: 0,
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/New_York',
  }).format(new Date(value))
}

export default function PrayerRequests() {
  const [requests, setRequests] = useState([])
  const [counts, setCounts] = useState(initialCounts)
  const [total, setTotal] = useState(0)

  const [status, setStatus] = useState('all')
  const [category, setCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [revision, setRevision] = useState(0)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  useEffect(() => {
    let active = true

    setLoading(true)
    setError('')

    const timer = setTimeout(async () => {
      try {
        const [result, nextCounts] = await Promise.all([
          getPrayerRequests({
            page,
            pageSize: PAGE_SIZE,
            status,
            category,
            search,
          }),
          getPrayerCounts(),
        ])

        if (!active) return

        setRequests(result.requests)
        setTotal(result.count)
        setCounts(nextCounts)

        const lastPage = Math.max(
          0,
          Math.ceil(result.count / PAGE_SIZE) - 1
        )

        if (page > lastPage) {
          setPage(lastPage)
        }
      } catch {
        if (active) {
          setError('Unable to load prayer requests.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }, 300)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [page, status, category, search, revision])

  function refresh() {
    setRevision((previous) => previous + 1)
  }

  function changeStatusFilter(value) {
    setStatus(value)
    setPage(0)
  }

  async function handleStatusChange(id, nextStatus) {
    setBusyId(id)
    setActionError('')

    try {
      await updatePrayerStatus(id, nextStatus)
      refresh()
    } catch {
      setActionError(
        'Unable to update this prayer request.'
      )
    } finally {
      setBusyId(null)
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return

    setBusyId(deleteTarget.id)
    setActionError('')

    try {
      await deletePrayerRequest(deleteTarget.id)
      setDeleteTarget(null)
      refresh()
    } catch {
      setActionError(
        'Unable to delete this prayer request.'
      )
    } finally {
      setBusyId(null)
    }
  }

  const totalPages = Math.max(
    1,
    Math.ceil(total / PAGE_SIZE)
  )

  const statistics = [
    {
      label: 'Total Requests',
      value: counts.total,
      icon: Inbox,
      filter: 'all',
      color: 'neutral',
    },
    {
      label: 'New Requests',
      value: counts.new,
      icon: HeartHandshake,
      filter: 'new',
      color: 'gold',
    },
    {
      label: 'Reviewed',
      value: counts.reviewed,
      icon: Eye,
      filter: 'reviewed',
      color: 'purple',
    },
    {
      label: 'Prayed For',
      value: counts.prayed,
      icon: CheckCheck,
      filter: 'prayed',
      color: 'green',
    },
  ]

  return (
    <main className="admin-dashboard prayer-admin">

      <header className="prayer-admin-header">
        <Link
          to="/admin"
          className="admin-back-link"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        <button
          className="admin-secondary-button"
          onClick={refresh}
          disabled={loading || Boolean(busyId)}
        >
          <RefreshCw
            size={16}
            className={loading ? 'admin-spinner' : ''}
          />
          Refresh
        </button>
      </header>

      <section className="prayer-admin-intro">
        <span className="admin-eyebrow">
          PASTORAL CARE
        </span>

        <h1>Prayer Requests.</h1>

        <p>
          Care for those who have entrusted you
          with their prayers.
        </p>

        <div className="prayer-private-label">
          <LockKeyhole size={13} />
          Authorized church personnel only
        </div>
      </section>

      <section className="prayer-stat-grid">
        {statistics.map((stat) => {
          const Icon = stat.icon

          return (
            <button
              key={stat.label}
              className={`prayer-stat-card ${stat.color} ${
                status === stat.filter ? 'selected' : ''
              }`}
              onClick={() =>
                changeStatusFilter(stat.filter)
              }
              aria-pressed={status === stat.filter}
            >
              <div className="prayer-stat-heading">
                <span>{stat.label}</span>
                <Icon size={19} />
              </div>

              <strong>{stat.value}</strong>
            </button>
          )
        })}
      </section>

      <section className="prayer-toolbar">

        <div className="prayer-search">
          <Search size={19} />

          <input
            type="search"
            aria-label="Search prayer requests"
            placeholder="Search prayer requests..."
            value={search}
            maxLength={100}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(0)
            }}
          />

          {search && (
            <button
              aria-label="Clear search"
              onClick={() => {
                setSearch('')
                setPage(0)
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <select
          className="prayer-category-filter"
          aria-label="Filter by category"
          value={category}
          onChange={(event) => {
            setCategory(event.target.value)
            setPage(0)
          }}
        >
          <option value="all">All Categories</option>

          {prayerCategories.map((item) => (
            <option
              key={item.value}
              value={item.value}
            >
              {item.label}
            </option>
          ))}
        </select>

      </section>

      <div className="prayer-status-filters">
        {statusOptions.map((option) => (
          <button
            key={option.value}
            className={
              status === option.value ? 'active' : ''
            }
            aria-pressed={status === option.value}
            onClick={() =>
              changeStatusFilter(option.value)
            }
          >
            {option.label}
          </button>
        ))}
      </div>

      {(error || actionError) && (
        <div className="admin-error" role="alert">
          <AlertCircle size={18} />
          {error || actionError}
        </div>
      )}

      {loading ? (
        <div className="prayer-inbox-empty">
          <LoaderCircle
            size={30}
            className="admin-spinner"
          />
          <p>Loading prayer requests...</p>
        </div>
      ) : error ? (
        <div className="prayer-inbox-empty">
          <AlertCircle size={32} />
          <h2>Something went wrong.</h2>
          <button
            className="admin-secondary-button"
            onClick={refresh}
          >
            Try Again
          </button>
        </div>
      ) : requests.length === 0 ? (
        <div className="prayer-inbox-empty">
          <HeartHandshake size={42} />
          <h2>No prayer requests found.</h2>
          <p>
            New prayer requests will appear here.
          </p>
        </div>
      ) : (
        <>
          <p className="prayer-result-count">
            {total} matching prayer requests
          </p>

          <section className="prayer-request-list">
            <AnimatePresence initial={false}>
              {requests.map((request) => (
                <motion.article
                  key={request.id}
                  className={`prayer-request-card ${
                    request.status === 'new'
                      ? 'unread'
                      : ''
                  }`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  layout
                >
                  <header className="prayer-request-header">

                    <div className="prayer-request-person">
                      <div className="prayer-avatar">
                        <UserRound size={22} />
                      </div>

                      <div>
                        <h2>
                          {request.is_anonymous
                            ? 'Anonymous'
                            : request.name || 'Unnamed Visitor'}
                        </h2>

                        <span>
                          {getPrayerCategoryLabel(
                            request.category
                          )}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`prayer-status-badge ${request.status}`}
                    >
                      {statusOptions.find(
                        (item) =>
                          item.value === request.status
                      )?.label}
                    </span>

                  </header>

                  <div className="prayer-request-meta">
                    <span>
                      {formatDate(request.created_at)} ET
                    </span>

                    {!request.is_anonymous &&
                      request.email && (
                        <span>
                          <Mail size={13} />
                          {request.email}
                        </span>
                      )}
                  </div>

                  <p className="prayer-request-message">
                    {request.message}
                  </p>

                  <footer className="prayer-request-actions">

                    {request.status !== 'reviewed' && (
                      <button
                        className="admin-secondary-button"
                        disabled={Boolean(busyId)}
                        onClick={() =>
                          handleStatusChange(
                            request.id,
                            'reviewed'
                          )
                        }
                      >
                        <Eye size={16} />
                        Mark Reviewed
                      </button>
                    )}

                    {request.status !== 'prayed' && (
                      <button
                        className="prayer-mark-button"
                        disabled={Boolean(busyId)}
                        onClick={() =>
                          handleStatusChange(
                            request.id,
                            'prayed'
                          )
                        }
                      >
                        <CheckCheck size={17} />
                        Mark as Prayed
                      </button>
                    )}

                    {request.status !== 'new' && (
                      <button
                        className="admin-secondary-button"
                        disabled={Boolean(busyId)}
                        onClick={() =>
                          handleStatusChange(
                            request.id,
                            'new'
                          )
                        }
                      >
                        Mark New
                      </button>
                    )}

                    <button
                      className="prayer-delete-button"
                      aria-label="Delete prayer request"
                      disabled={Boolean(busyId)}
                      onClick={() => {
                        setActionError('')
                        setDeleteTarget(request)
                      }}
                    >
                      <Trash2 size={17} />
                    </button>

                  </footer>
                </motion.article>
              ))}
            </AnimatePresence>
          </section>

          <div className="prayer-pagination">
            <button
              className="admin-secondary-button"
              disabled={page === 0}
              onClick={() =>
                setPage((previous) => previous - 1)
              }
            >
              <ChevronLeft size={17} />
              Previous
            </button>

            <span>
              Page {page + 1} of {totalPages}
            </span>

            <button
              className="admin-secondary-button"
              disabled={page + 1 >= totalPages}
              onClick={() =>
                setPage((previous) => previous + 1)
              }
            >
              Next
              <ChevronRight size={17} />
            </button>
          </div>
        </>
      )}

      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            className="prayer-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.section
              className="prayer-confirm-modal"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="delete-prayer-title"
              aria-describedby="delete-prayer-description"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && !busyId) {
                  setDeleteTarget(null)
                }
              }}
            >
              <div className="prayer-danger-icon">
                <Trash2 size={26} />
              </div>

              <h2 id="delete-prayer-title">
                Delete prayer request?
              </h2>

              <p id="delete-prayer-description">
                This request will be permanently removed.
                This action cannot be undone.
              </p>

              {actionError && (
                <div className="admin-error" role="alert">
                  {actionError}
                </div>
              )}

              <div className="prayer-modal-actions">
                <button
                  autoFocus
                  className="admin-secondary-button"
                  disabled={Boolean(busyId)}
                  onClick={() => setDeleteTarget(null)}
                >
                  Cancel
                </button>

                <button
                  className="prayer-confirm-delete"
                  disabled={Boolean(busyId)}
                  onClick={handleDelete}
                >
                  {busyId
                    ? 'Deleting...'
                    : 'Delete Request'}
                </button>
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="admin-dashboard-footer">
        GREATER PRAISE AND DELIVERANCE TABERNACLE
      </footer>

    </main>
  )
}
