
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'

import {
  ArrowLeft,
  RefreshCw,
  HeartHandshake,
  Users,
  Inbox,
  PhoneCall,
  CheckCircle2,
  Search,
  Mail,
  Phone,
  UserRound,
  CalendarDays,
  StickyNote,
  Save,
  Trash2,
  LoaderCircle,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  LockKeyhole,
  X,
} from 'lucide-react'

import {
  getMinistryConnections,
  getMinistryCounts,
  updateMinistryStatus,
  updateMinistryNotes,
  deleteMinistryConnection,
} from '../../services/ministryService'

import { ministries } from '../../data/ministries'

import '../../styles/admin.css'
import '../../styles/ministry-admin.css'

const PAGE_SIZE = 25

const statusOptions = [
  { value: 'all', label: 'All Registrations' },
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'connected', label: 'Connected' },
]

const connectionOptions = [
  { value: 'all', label: 'All Connections' },
  { value: 'new', label: 'New to P.D.T.' },
  { value: 'visitor', label: 'Previous Visitor' },
  { value: 'member', label: 'Church Member' },
]

const statCards = [
  {
    key: 'total',
    filter: 'all',
    label: 'Total Registrations',
    icon: Users,
  },
  {
    key: 'new',
    filter: 'new',
    label: 'Awaiting Follow-up',
    icon: Inbox,
  },
  {
    key: 'contacted',
    filter: 'contacted',
    label: 'Contacted',
    icon: PhoneCall,
  },
  {
    key: 'connected',
    filter: 'connected',
    label: 'Connected',
    icon: CheckCircle2,
  },
]

function getMinistryName(id) {
  return ministries.find(
    (ministry) => ministry.id === id
  )?.name || id
}

function getConnectionLabel(value) {
  return connectionOptions.find(
    (option) => option.value === value
  )?.label || value
}

function getStatusLabel(value) {
  return statusOptions.find(
    (option) => option.value === value
  )?.label || value
}

function formatDate(value) {
  if (!value) return 'Unavailable'

  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/New_York',
  }).format(new Date(value))
}

// =========================================
// REGISTRATION CARD
// =========================================

function ConnectionCard({
  connection,
  busy,
  onStatusChange,
  onSaveNotes,
  onDelete,
}) {
  const [notesOpen, setNotesOpen] = useState(false)

  const [notes, setNotes] = useState(
    connection.admin_notes || ''
  )

  const [notesError, setNotesError] = useState('')

  const [notesSaved, setNotesSaved] = useState(false)

  const notesChanged =
    notes.trim() !== (connection.admin_notes || '')

  async function handleSaveNotes() {
    setNotesError('')
    setNotesSaved(false)

    try {
      await onSaveNotes(connection.id, notes)
      setNotesSaved(true)
    } catch (error) {
      setNotesError(
        error.message || 'Unable to save notes.'
      )
    }
  }

  return (
    <motion.article
      layout
      className={`ministry-admin-card ministry-admin-card-${connection.status}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
    >

      {/* REGISTRATION HEADER */}

      <div className="ministry-admin-card-header">

        <div className="ministry-admin-person">

          <div className="ministry-admin-avatar">
            <UserRound size={23} />
          </div>

          <div>
            <h3>{connection.full_name}</h3>

            <span className="ministry-admin-connection-type">
              {getConnectionLabel(
                connection.church_connection
              )}
            </span>
          </div>

        </div>

        <span
          className={`ministry-admin-status ${connection.status}`}
        >
          {getStatusLabel(connection.status)}
        </span>

      </div>

      {/* CONTACT INFORMATION */}

      <div className="ministry-admin-contact">

        <a href={`mailto:${connection.email}`}>
          <Mail size={16} />
          <span>{connection.email}</span>
        </a>

        {connection.phone && (
          <a
            href={`tel:${connection.phone.replace(
              /[^\d+]/g,
              ''
            )}`}
          >
            <Phone size={16} />
            <span>{connection.phone}</span>
          </a>
        )}

        <div>
          <CalendarDays size={16} />
          <span>
            {formatDate(connection.created_at)} ET
          </span>
        </div>

      </div>

      {/* SELECTED MINISTRIES */}

      <div className="ministry-admin-interests">

        <span className="ministry-admin-section-label">
          MINISTRY INTERESTS
        </span>

        <div className="ministry-admin-chips">

          {connection.ministry_ids.map((id) => (
            <span key={id}>
              <HeartHandshake size={14} />
              {getMinistryName(id)}
            </span>
          ))}

        </div>

      </div>

      {/* VISITOR MESSAGE */}

      {connection.message && (
        <div className="ministry-admin-message">

          <span className="ministry-admin-section-label">
            ADDITIONAL INFORMATION
          </span>

          <p>{connection.message}</p>

        </div>
      )}

      {/* CONTACT CONSENT */}

      {connection.contact_consent && (
        <div className="ministry-admin-consent">
          <CheckCircle2 size={15} />
          Contact permission granted
        </div>
      )}

      {/* ADMIN NOTES */}

      <div className="ministry-admin-notes">

        <button
          type="button"
          className="ministry-admin-notes-toggle"
          aria-expanded={notesOpen}
          aria-controls={`notes-${connection.id}`}
          onClick={() =>
            setNotesOpen((previous) => !previous)
          }
        >
          <StickyNote size={17} />

          {notesOpen
            ? 'Hide Private Notes'
            : 'Private Admin Notes'}

          {connection.admin_notes && (
            <span className="ministry-admin-notes-indicator">
              Saved
            </span>
          )}
        </button>

        <AnimatePresence initial={false}>

          {notesOpen && (
            <motion.div
              id={`notes-${connection.id}`}
              className="ministry-admin-notes-editor"
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >

              <label htmlFor={`notes-input-${connection.id}`}>
                Follow-up notes
              </label>

              <textarea
                id={`notes-input-${connection.id}`}
                rows={5}
                maxLength={5000}
                disabled={busy}
                placeholder="Record follow-up conversations, ministry referrals, or next steps..."
                value={notes}
                onChange={(event) => {
                  setNotes(event.target.value)
                  setNotesSaved(false)
                  setNotesError('')
                }}
              />

              <div className="ministry-admin-notes-footer">

                <span>
                  {notes.length} / 5000
                </span>

                <button
                  type="button"
                  className="ministry-admin-save-notes"
                  disabled={busy || !notesChanged}
                  onClick={handleSaveNotes}
                >
                  <Save size={16} />
                  Save Notes
                </button>

              </div>

              {notesSaved && !notesChanged && (
                <div
                  className="ministry-admin-notes-success"
                  role="status"
                >
                  <CheckCircle2 size={15} />
                  Notes saved successfully.
                </div>
              )}

              {notesError && (
                <div
                  className="ministry-admin-error"
                  role="alert"
                >
                  <AlertCircle size={17} />
                  {notesError}
                </div>
              )}

            </motion.div>
          )}

        </AnimatePresence>

      </div>

      {/* ADMIN ACTIONS */}

      <div className="ministry-admin-card-actions">

        <div className="ministry-admin-status-actions">

          {statusOptions
            .filter(
              (option) =>
                option.value !== 'all' &&
                option.value !== connection.status
            )
            .map((option) => (

              <button
                key={option.value}
                type="button"
                className={`ministry-admin-mark-button ${option.value}`}
                disabled={busy}
                onClick={() =>
                  onStatusChange(
                    connection.id,
                    option.value
                  )
                }
              >
                {option.value === 'new' && (
                  <Inbox size={16} />
                )}

                {option.value === 'contacted' && (
                  <PhoneCall size={16} />
                )}

                {option.value === 'connected' && (
                  <CheckCircle2 size={16} />
                )}

                Mark {option.label}

              </button>

            ))}

        </div>

        <button
          type="button"
          className="ministry-admin-delete-button"
          disabled={busy}
          aria-label={`Delete registration for ${connection.full_name}`}
          onClick={() => onDelete(connection)}
        >
          <Trash2 size={17} />
        </button>

      </div>

      {busy && (
        <div
          className="ministry-admin-card-busy"
          role="status"
        >
          <LoaderCircle
            size={16}
            className="ministry-admin-spinner"
          />
          Updating registration...
        </div>
      )}

    </motion.article>
  )
}

// =========================================
// MAIN DASHBOARD
// =========================================

export default function MinistryConnections() {
  const [connections, setConnections] = useState([])

  const [counts, setCounts] = useState({
    total: 0,
    new: 0,
    contacted: 0,
    connected: 0,
  })

  const [total, setTotal] = useState(0)
  const [status, setStatus] = useState('all')
  const [ministry, setMinistry] = useState('all')
  const [connectionType, setConnectionType] =
    useState('all')

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [revision, setRevision] = useState(0)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const totalPages = Math.max(
    1,
    Math.ceil(total / PAGE_SIZE)
  )

  // =========================================
  // LOAD REGISTRATIONS
  // =========================================

  useEffect(() => {
    let active = true

    setLoading(true)
    setError('')

    const timeout = setTimeout(async () => {
      try {
        const [result, countResult] =
          await Promise.all([
            getMinistryConnections({
              page,
              pageSize: PAGE_SIZE,
              status,
              ministry,
              connection: connectionType,
              search,
            }),
            getMinistryCounts(),
          ])

        if (!active) return

        const lastPage = Math.max(
          0,
          Math.ceil(result.count / PAGE_SIZE) - 1
        )

        if (page > lastPage) {
          setPage(lastPage)
          return
        }

        setConnections(result.connections)
        setTotal(result.count)
        setCounts(countResult)

      } catch (loadError) {
        if (!active) return

        setError(
          loadError.message ||
            'Unable to load ministry registrations.'
        )

      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }, 300)

    return () => {
      active = false
      clearTimeout(timeout)
    }
  }, [
    page,
    status,
    ministry,
    connectionType,
    search,
    revision,
  ])

  // =========================================
  // FILTERS
  // =========================================

  function changeStatus(value) {
    setStatus(value)
    setPage(0)
  }

  function clearFilters() {
    setStatus('all')
    setMinistry('all')
    setConnectionType('all')
    setSearch('')
    setPage(0)
  }

  function refresh() {
    setRevision((previous) => previous + 1)
  }

  // =========================================
  // STATUS UPDATE
  // =========================================

  async function handleStatusChange(id, nextStatus) {
    if (busyId) return

    setBusyId(id)
    setActionError('')

    try {
      const updated = await updateMinistryStatus(
        id,
        nextStatus
      )

      setConnections((previous) =>
        previous.map((item) =>
          item.id === id ? updated : item
        )
      )

      refresh()

    } catch (updateError) {
      setActionError(
        updateError.message ||
          'Unable to update registration status.'
      )

    } finally {
      setBusyId(null)
    }
  }

  // =========================================
  // SAVE NOTES
  // =========================================

  async function handleSaveNotes(id, notes) {
    if (busyId) {
      throw new Error(
        'Another update is in progress. Please try again.'
      )
    }

    setBusyId(id)
    setActionError('')

    try {
      const updated = await updateMinistryNotes(
        id,
        notes
      )

      setConnections((previous) =>
        previous.map((item) =>
          item.id === id ? updated : item
        )
      )

      return updated

    } finally {
      setBusyId(null)
    }
  }

  // =========================================
  // DELETE REGISTRATION
  // =========================================

  async function handleDelete() {
    if (!deleteTarget || busyId) return

    setBusyId(deleteTarget.id)
    setActionError('')

    try {
      await deleteMinistryConnection(
        deleteTarget.id
      )

      setConnections((previous) =>
        previous.filter(
          (item) => item.id !== deleteTarget.id
        )
      )

      setDeleteTarget(null)
      refresh()

    } catch (deleteError) {
      setActionError(
        deleteError.message ||
          'Unable to delete registration.'
      )

      setDeleteTarget(null)

    } finally {
      setBusyId(null)
    }
  }

  const filtersActive =
    status !== 'all' ||
    ministry !== 'all' ||
    connectionType !== 'all' ||
    search.trim() !== ''

  return (
    <main className="ministry-admin">

      {/* PAGE HEADER */}

      <header className="ministry-admin-header">

        <Link
          to="/admin"
          className="ministry-admin-back"
        >
          <ArrowLeft size={18} />
          Dashboard
        </Link>

        <button
          type="button"
          className="ministry-admin-refresh"
          disabled={loading || Boolean(busyId)}
          onClick={refresh}
        >
          <RefreshCw
            size={17}
            className={
              loading ? 'ministry-admin-spinner' : ''
            }
          />
          Refresh
        </button>

      </header>

      {/* INTRODUCTION */}

      <motion.section
        className="ministry-admin-intro"
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
      >

        <div>

          <span className="ministry-admin-eyebrow">
            P.D.T. ADMINISTRATION
          </span>

          <h1>Ministry Connections</h1>

          <p>
            Help people discover their purpose,
            build relationships, and find their
            place in ministry.
          </p>

        </div>

        <div className="ministry-admin-private">
          <LockKeyhole size={16} />
          Authorized Access Only
        </div>

      </motion.section>

      {/* STATISTICS */}

      <section className="ministry-admin-stats">

        {statCards.map((stat) => {
          const Icon = stat.icon

          return (
            <button
              key={stat.key}
              type="button"
              aria-pressed={status === stat.filter}
              className={`ministry-admin-stat ${stat.key} ${
                status === stat.filter ? 'active' : ''
              }`}
              onClick={() =>
                changeStatus(stat.filter)
              }
            >

              <div className="ministry-admin-stat-top">
                <Icon size={21} />
                <span>{stat.label}</span>
              </div>

              <strong>{counts[stat.key]}</strong>

            </button>
          )
        })}

      </section>

      {/* SEARCH AND FILTERS */}

      <section className="ministry-admin-toolbar">

        <div className="ministry-admin-search">

          <Search size={19} />

          <input
            type="search"
            aria-label="Search ministry registrations"
            placeholder="Search names, emails, phone numbers..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(0)
            }}
          />

        </div>

        <div className="ministry-admin-selects">

          <select
            aria-label="Filter by ministry"
            value={ministry}
            onChange={(event) => {
              setMinistry(event.target.value)
              setPage(0)
            }}
          >

            <option value="all">
              All Ministries
            </option>

            {ministries.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >
                {item.name}
              </option>
            ))}

          </select>

          <select
            aria-label="Filter by church connection"
            value={connectionType}
            onChange={(event) => {
              setConnectionType(event.target.value)
              setPage(0)
            }}
          >

            {connectionOptions.map((option) => (
              <option
                key={option.value}
                value={option.value}
              >
                {option.label}
              </option>
            ))}

          </select>

        </div>

        <div className="ministry-admin-status-filters">

          {statusOptions.map((option) => (

            <button
              key={option.value}
              type="button"
              aria-pressed={status === option.value}
              className={
                status === option.value ? 'active' : ''
              }
              onClick={() =>
                changeStatus(option.value)
              }
            >
              {option.label}
            </button>

          ))}

        </div>

      </section>

      {/* RESULT COUNT */}

      <div className="ministry-admin-result-count">

        <span aria-live="polite">
          {loading
            ? 'Loading registrations...'
            : `${total} ${
                total === 1
                  ? 'registration'
                  : 'registrations'
              } found`}
        </span>

        {filtersActive && (
          <button
            type="button"
            onClick={clearFilters}
          >
            <X size={15} />
            Clear Filters
          </button>
        )}

      </div>

      {/* ERRORS */}

      {error && (
        <div
          className="ministry-admin-error"
          role="alert"
        >
          <AlertCircle size={19} />
          <span>{error}</span>

          <button
            type="button"
            onClick={refresh}
          >
            Retry
          </button>
        </div>
      )}

      {actionError && (
        <div
          className="ministry-admin-error"
          role="alert"
        >
          <AlertCircle size={19} />
          <span>{actionError}</span>

          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setActionError('')}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* REGISTRATION LIST */}

      <section
        className="ministry-admin-list"
        aria-busy={loading}
      >

        {loading && (
          <div
            className="ministry-admin-loading"
            role="status"
          >
            <LoaderCircle
              size={28}
              className="ministry-admin-spinner"
            />
            <p>Loading ministry connections...</p>
          </div>
        )}

        {!loading &&
          !error &&
          connections.length === 0 && (

            <div className="ministry-admin-empty">

              <HeartHandshake size={44} />

              <h2>
                {filtersActive
                  ? 'No matching registrations'
                  : 'No ministry connections yet'}
              </h2>

              <p>
                {filtersActive
                  ? 'Try adjusting your search or filters.'
                  : 'New ministry registrations will appear here.'}
              </p>

              {filtersActive && (
                <button
                  type="button"
                  onClick={clearFilters}
                >
                  Clear Filters
                </button>
              )}

            </div>

          )}

        {!error && (

          <AnimatePresence initial={false}>

            {connections.map((item) => (
              <ConnectionCard
                key={item.id}
                connection={item}
                busy={Boolean(busyId) || loading}
                onStatusChange={handleStatusChange}
                onSaveNotes={handleSaveNotes}
                onDelete={setDeleteTarget}
              />
            ))}

          </AnimatePresence>

        )}

      </section>

      {/* PAGINATION */}

      {!error && total > PAGE_SIZE && (
        <div className="ministry-admin-pagination">

          <button
            type="button"
            disabled={
              page === 0 ||
              loading ||
              Boolean(busyId)
            }
            onClick={() =>
              setPage((previous) => previous - 1)
            }
          >
            <ChevronLeft size={18} />
            Previous
          </button>

          <span>
            Page {page + 1} of {totalPages}
          </span>

          <button
            type="button"
            disabled={
              page + 1 >= totalPages ||
              loading ||
              Boolean(busyId)
            }
            onClick={() =>
              setPage((previous) => previous + 1)
            }
          >
            Next
            <ChevronRight size={18} />
          </button>

        </div>
      )}

      {/* DELETE CONFIRMATION */}

      {deleteTarget && (
        <DeleteConfirmation
          connection={deleteTarget}
          busy={Boolean(busyId)}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}

    </main>
  )
}

// =========================================
// DELETE CONFIRMATION DIALOG
// =========================================

function DeleteConfirmation({
  connection,
  busy,
  onCancel,
  onConfirm,
}) {
  useEffect(() => {
    const dialog = document.getElementById(
      'ministry-delete-dialog'
    )

    dialog?.showModal()

    return () => {
      dialog?.close()
    }
  }, [])

  return (
    <dialog
      id="ministry-delete-dialog"
      className="ministry-admin-delete-dialog"
      aria-labelledby="ministry-delete-title"
      aria-describedby="ministry-delete-description"
      onCancel={(event) => {
        event.preventDefault()

        if (!busy) {
          onCancel()
        }
      }}
    >

      <div className="ministry-admin-confirm-content">

        <div className="ministry-admin-danger-icon">
          <Trash2 size={28} />
        </div>

        <h2 id="ministry-delete-title">
          Delete registration?
        </h2>

        <p id="ministry-delete-description">
          You are about to permanently delete the
          ministry registration for{' '}
          <strong>{connection.full_name}</strong>.
          This will also remove its private admin
          notes and cannot be undone.
        </p>

        <div className="ministry-admin-confirm-actions">

          <button
            type="button"
            autoFocus
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </button>

          <button
            type="button"
            className="ministry-admin-confirm-delete"
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? (
              <>
                <LoaderCircle
                  size={17}
                  className="ministry-admin-spinner"
                />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 size={17} />
                Delete Registration
              </>
            )}
          </button>

        </div>

      </div>

    </dialog>
  )
}
