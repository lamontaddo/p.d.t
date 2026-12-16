
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'

import {
  ArrowLeft,
  Mail,
  MailOpen,
  MessageSquare,
  CheckCircle2,
  Clock3,
  Search,
  RefreshCw,
  Phone,
  User,
  CalendarDays,
  Trash2,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  AlertCircle,
  StickyNote,
  Save,
  X,
  Inbox,
  ShieldCheck,
  Reply,
} from 'lucide-react'

import {
  contactCategories,
  contactStatuses,
  getContactCategoryLabel,
  getContactStatusLabel,
} from '../../data/contactCategories'

import {
  getContactMessages,
  getContactCounts,
  updateContactStatus,
  updateContactNotes,
  deleteContactMessage,
} from '../../services/contactService'

import '../../styles/admin.css'
import '../../styles/contact-admin.css'

// =========================================
// CONFIGURATION
// =========================================

const PAGE_SIZE = 25

const initialCounts = {
  total: 0,
  new: 0,
  reviewed: 0,
  responded: 0,
}

function formatDate(value) {
  if (!value) return 'Unknown date'

  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(new Date(value))
}

function getReplyUrl(message) {
  const subject = encodeURIComponent(
    `Re: ${message.subject}`
  )

  return `mailto:${encodeURIComponent(
    message.email
  )}?subject=${subject}`
}

// =========================================
// STATISTICS
// =========================================

function ContactStats({
  counts,
  status,
  onSelect,
  loading,
}) {
  const items = [
    {
      value: 'all',
      label: 'Total Messages',
      count: counts.total,
      icon: Inbox,
    },
    {
      value: 'new',
      label: 'New Messages',
      count: counts.new,
      icon: Mail,
    },
    {
      value: 'reviewed',
      label: 'Reviewed',
      count: counts.reviewed,
      icon: MailOpen,
    },
    {
      value: 'responded',
      label: 'Responded',
      count: counts.responded,
      icon: CheckCircle2,
    },
  ]

  return (
    <div className="contact-admin-stats">
      {items.map((item) => {
        const Icon = item.icon

        return (
          <button
            key={item.value}
            type="button"
            className={[
              'contact-admin-stat',
              `contact-admin-stat--${item.value}`,
              status === item.value
                ? 'is-active'
                : '',
            ].join(' ')}
            onClick={() => onSelect(item.value)}
            aria-pressed={status === item.value}
          >
            <div className="contact-admin-stat-icon">
              <Icon size={22} />
            </div>

            <div>
              <span>{item.label}</span>

              <strong>
                {loading ? '—' : item.count}
              </strong>
            </div>
          </button>
        )
      })}
    </div>
  )
}

// =========================================
// CONTACT MESSAGE CARD
// =========================================

function ContactMessageCard({
  message,
  busy,
  onStatusChange,
  onSaveNotes,
  onDelete,
}) {
  const [notes, setNotes] = useState(
    message.admin_notes || ''
  )

  const [notesOpen, setNotesOpen] =
    useState(false)

  const savedNotes = message.admin_notes || ''

  const notesDirty =
    notes.trim() !== savedNotes.trim()

  return (
    <motion.article
      className={[
        'contact-admin-message',
        `contact-admin-message--${message.status}`,
      ].join(' ')}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      {/* MESSAGE HEADER */}

      <div className="contact-admin-message-header">
        <div className="contact-admin-sender">
          <div className="contact-admin-avatar">
            <User size={22} />
          </div>

          <div>
            <h3>{message.full_name}</h3>

            <div className="contact-admin-message-date">
              <CalendarDays size={14} />

              <time dateTime={message.created_at}>
                {formatDate(message.created_at)}
              </time>
            </div>
          </div>
        </div>

        <div className="contact-admin-badges">
          <span
            className={[
              'contact-admin-status',
              `contact-admin-status--${message.status}`,
            ].join(' ')}
          >
            {getContactStatusLabel(message.status)}
          </span>

          <span className="contact-admin-category">
            {getContactCategoryLabel(
              message.category
            )}
          </span>
        </div>
      </div>

      {/* CONTACT DETAILS */}

      <div className="contact-admin-contact-details">
        <a href={`mailto:${encodeURIComponent(message.email)}`}>
          <Mail size={16} />
          <span>{message.email}</span>
        </a>

        {message.phone && (
          <a
            href={`tel:${message.phone.replace(
              /[^\d+]/g,
              ''
            )}`}
          >
            <Phone size={16} />
            <span>{message.phone}</span>
          </a>
        )}
      </div>

      {/* SUBJECT AND MESSAGE */}

      <div className="contact-admin-message-body">
        <span className="contact-admin-label">
          SUBJECT
        </span>

        <h4>{message.subject}</h4>

        <span className="contact-admin-label">
          MESSAGE
        </span>

        <p>{message.message}</p>
      </div>

      {/* CONSENT */}

      {message.contact_consent && (
        <div className="contact-admin-consent">
          <ShieldCheck size={15} />

          <span>
            Sender has consented to being
            contacted regarding this inquiry.
          </span>
        </div>
      )}

      {/* COMMUNICATION ACTIONS */}

      <div className="contact-admin-communication">
        <a
          href={getReplyUrl(message)}
          className="contact-admin-reply-button"
        >
          <Reply size={17} />
          Reply by Email
        </a>

        {message.phone && (
          <a
            href={`tel:${message.phone.replace(
              /[^\d+]/g,
              ''
            )}`}
            className="contact-admin-action"
          >
            <Phone size={16} />
            Call
          </a>
        )}

        <button
          type="button"
          className={[
            'contact-admin-action',
            notesOpen ? 'is-active' : '',
          ].join(' ')}
          aria-expanded={notesOpen}
          aria-controls={`contact-notes-${message.id}`}
          onClick={() =>
            setNotesOpen((previous) => !previous)
          }
        >
          <StickyNote size={16} />

          {notesOpen
            ? 'Hide Notes'
            : savedNotes
              ? 'View Notes'
              : 'Add Notes'}

          {savedNotes && (
            <span className="contact-admin-notes-dot" />
          )}
        </button>
      </div>

      {/* PRIVATE ADMINISTRATIVE NOTES */}

      {notesOpen && (
        <motion.div
          id={`contact-notes-${message.id}`}
          className="contact-admin-notes"
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="contact-admin-notes-heading">
            <StickyNote size={18} />

            <div>
              <strong>Administrative Notes</strong>

              <p>
                Visible only to authorized
                church administrators.
              </p>
            </div>
          </div>

          <label
            className="contact-admin-label"
            htmlFor={`notes-input-${message.id}`}
          >
            PRIVATE NOTES
          </label>

          <textarea
            id={`notes-input-${message.id}`}
            value={notes}
            maxLength={5000}
            rows={4}
            disabled={busy}
            placeholder="Add follow-up details, internal comments or communication history..."
            onChange={(event) =>
              setNotes(event.target.value)
            }
          />

          <div className="contact-admin-notes-footer">
            <span>
              {notes.length.toLocaleString()}
              {' / 5,000 characters'}
            </span>

            <div>
              {notesDirty && (
                <button
                  type="button"
                  className="contact-admin-action"
                  disabled={busy}
                  onClick={() => setNotes(savedNotes)}
                >
                  Cancel Changes
                </button>
              )}

              <button
                type="button"
                className="contact-admin-save-notes"
                disabled={busy || !notesDirty}
                onClick={async () => {
                  const updated = await onSaveNotes(
                    message.id,
                    notes
                  )

                  if (updated) {
                    setNotes(
                      updated.admin_notes || ''
                    )
                  }
                }}
              >
                <Save size={16} />
                Save Notes
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* MESSAGE STATUS WORKFLOW */}

      <div className="contact-admin-message-footer">
        <div className="contact-admin-workflow">
          <span className="contact-admin-label">
            UPDATE STATUS
          </span>

          <div className="contact-admin-status-actions">
            {contactStatuses.map((status) => {
              const isCurrent =
                message.status === status.value

              const Icon =
                status.value === 'new'
                  ? Mail
                  : status.value === 'reviewed'
                    ? MailOpen
                    : CheckCircle2

              return (
                <button
                  key={status.value}
                  type="button"
                  disabled={busy || isCurrent}
                  className={[
                    'contact-admin-status-button',
                    `contact-admin-status-button--${status.value}`,
                    isCurrent ? 'is-current' : '',
                  ].join(' ')}
                  aria-pressed={isCurrent}
                  onClick={() =>
                    onStatusChange(
                      message.id,
                      status.value
                    )
                  }
                >
                  <Icon size={15} />
                  {status.label}
                </button>
              )
            })}
          </div>
        </div>

        <button
          type="button"
          className="contact-admin-delete-button"
          disabled={busy}
          onClick={() => onDelete(message)}
          aria-label={`Delete message from ${message.full_name}`}
        >
          <Trash2 size={17} />
          Delete
        </button>
      </div>

      {message.updated_at !== message.created_at && (
        <div className="contact-admin-updated">
          <Clock3 size={13} />

          Last updated:{' '}
          {formatDate(message.updated_at)}
        </div>
      )}
    </motion.article>
  )
}

// =========================================
// DELETE CONFIRMATION
// =========================================

function DeleteContactDialog({
  message,
  deleting,
  onClose,
  onConfirm,
}) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current

    if (dialog && !dialog.open) {
      dialog.showModal()
    }

    return () => {
      if (dialog?.open) {
        dialog.close()
      }
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="contact-admin-dialog"
      aria-labelledby="contact-delete-title"
      onCancel={(event) => {
        event.preventDefault()

        if (!deleting) {
          onClose()
        }
      }}
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          !deleting
        ) {
          onClose()
        }
      }}
    >
      <div className="contact-admin-dialog-content">
        <button
          type="button"
          className="contact-admin-dialog-close"
          disabled={deleting}
          onClick={onClose}
          aria-label="Close confirmation"
        >
          <X size={20} />
        </button>

        <div className="contact-admin-delete-icon">
          <Trash2 size={28} />
        </div>

        <h2 id="contact-delete-title">
          Delete contact message?
        </h2>

        <p>
          You are about to permanently delete
          the message from{' '}
          <strong>{message.full_name}</strong>.
        </p>

        <div className="contact-admin-delete-preview">
          <span>SUBJECT</span>
          <strong>{message.subject}</strong>
        </div>

        <p>
          The message and its administrative
          notes will be removed. This action
          cannot be undone.
        </p>

        <div className="contact-admin-dialog-actions">
          <button
            type="button"
            className="contact-admin-action"
            disabled={deleting}
            onClick={onClose}
            autoFocus
          >
            Cancel
          </button>

          <button
            type="button"
            className="contact-admin-confirm-delete"
            disabled={deleting}
            onClick={onConfirm}
          >
            {deleting ? (
              <>
                <LoaderCircle
                  size={17}
                  className="contact-admin-spinner"
                />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 size={17} />
                Delete Message
              </>
            )}
          </button>
        </div>
      </div>
    </dialog>
  )
}

// =========================================
// MAIN ADMINISTRATIVE PAGE
// =========================================

export default function ContactMessages() {
  const [messages, setMessages] = useState([])

  const [counts, setCounts] = useState({
    ...initialCounts,
  })

  const [total, setTotal] = useState(0)

  const [status, setStatus] = useState('all')
  const [category, setCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [revision, setRevision] = useState(0)

  const [loading, setLoading] = useState(true)
  const [countsLoading, setCountsLoading] =
    useState(true)

  const [error, setError] = useState('')
  const [countsError, setCountsError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  const [busyId, setBusyId] = useState(null)
  const [deleteTarget, setDeleteTarget] =
    useState(null)

  const actionLock = useRef(false)

  // =======================================
  // LOAD CONTACT MESSAGES
  // =======================================

  useEffect(() => {
    let active = true

    setLoading(true)
    setError('')

    const timeout = setTimeout(async () => {
      try {
        const result = await getContactMessages({
          page,
          pageSize: PAGE_SIZE,
          status,
          category,
          search,
        })

        if (!active) return

        const lastPage = Math.max(
          0,
          Math.ceil(result.count / PAGE_SIZE) - 1
        )

        if (page > lastPage) {
          setPage(lastPage)
          return
        }

        setMessages(result.messages)
        setTotal(result.count)
      } catch (loadError) {
        if (!active) return

        setError(
          loadError.message ||
            'Unable to load contact messages.'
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
    category,
    search,
    revision,
  ])

  // =======================================
  // LOAD STATISTICS
  // =======================================

  useEffect(() => {
    let active = true

    setCountsLoading(true)
    setCountsError('')

    async function loadCounts() {
      try {
        const result = await getContactCounts()

        if (active) {
          setCounts(result)
        }
      } catch (loadError) {
        if (active) {
          setCountsError(
            'Message statistics are unavailable.'
          )
        }
      } finally {
        if (active) {
          setCountsLoading(false)
        }
      }
    }

    loadCounts()

    return () => {
      active = false
    }
  }, [revision])

  // =======================================
  // FILTER HANDLERS
  // =======================================

  function changeStatus(value) {
    setStatus(value)
    setPage(0)
  }

  function changeCategory(value) {
    setCategory(value)
    setPage(0)
  }

  function changeSearch(value) {
    setSearch(value)
    setPage(0)
  }

  function resetFilters() {
    setStatus('all')
    setCategory('all')
    setSearch('')
    setPage(0)
  }

  function refresh() {
    setRevision((previous) => previous + 1)
  }

  // =======================================
  // UPDATE STATUS
  // =======================================

  async function handleStatusChange(id, value) {
    if (actionLock.current) return

    actionLock.current = true
    setBusyId(id)
    setActionError('')
    setNotice('')

    try {
      const updated = await updateContactStatus(
        id,
        value
      )

      setMessages((previous) =>
        previous.map((message) =>
          message.id === id ? updated : message
        )
      )

      setNotice(
        `Message marked as ${getContactStatusLabel(
          value
        ).toLowerCase()}.`
      )

      refresh()
    } catch (updateError) {
      setActionError(
        updateError.message ||
          'Unable to update message status.'
      )
    } finally {
      actionLock.current = false
      setBusyId(null)
    }
  }

  // =======================================
  // SAVE PRIVATE NOTES
  // =======================================

  async function handleSaveNotes(id, notes) {
    if (actionLock.current) return null

    actionLock.current = true
    setBusyId(id)
    setActionError('')
    setNotice('')

    try {
      const updated = await updateContactNotes(
        id,
        notes
      )

      setMessages((previous) =>
        previous.map((message) =>
          message.id === id ? updated : message
        )
      )

      setNotice(
        'Administrative notes saved successfully.'
      )

      return updated
    } catch (saveError) {
      setActionError(
        saveError.message ||
          'Unable to save administrative notes.'
      )

      return null
    } finally {
      actionLock.current = false
      setBusyId(null)
    }
  }

  // =======================================
  // DELETE MESSAGE
  // =======================================

  async function handleDelete() {
    if (!deleteTarget || actionLock.current) {
      return
    }

    const id = deleteTarget.id

    actionLock.current = true
    setBusyId(id)
    setActionError('')
    setNotice('')

    try {
      await deleteContactMessage(id)

      setMessages((previous) =>
        previous.filter(
          (message) => message.id !== id
        )
      )

      setDeleteTarget(null)

      setNotice(
        'Contact message deleted successfully.'
      )

      refresh()
    } catch (deleteError) {
      setDeleteTarget(null)

      setActionError(
        deleteError.message ||
          'Unable to delete contact message.'
      )
    } finally {
      actionLock.current = false
      setBusyId(null)
    }
  }

  // =======================================
  // PAGINATION
  // =======================================

  const totalPages = Math.max(
    1,
    Math.ceil(total / PAGE_SIZE)
  )

  const firstResult =
    total === 0 ? 0 : page * PAGE_SIZE + 1

  const lastResult = Math.min(
    (page + 1) * PAGE_SIZE,
    total
  )

  const hasFilters =
    status !== 'all' ||
    category !== 'all' ||
    Boolean(search.trim())

  const isBusy = Boolean(busyId)

  return (
    <main className="contact-admin-page">

      {/* HEADER */}

      <Link
        to="/admin"
        className="contact-admin-back"
      >
        <ArrowLeft size={17} />
        Back to Dashboard
      </Link>

      <header className="contact-admin-header">
        <div>
          <div className="contact-admin-eyebrow">
            <ShieldCheck size={16} />
            P.D.T. ADMINISTRATION
          </div>

          <h1>Contact Messages</h1>

          <p>
            Manage inquiries, communicate with
            visitors and track follow-up.
          </p>
        </div>

        <button
          type="button"
          className="contact-admin-refresh"
          disabled={loading || isBusy}
          onClick={refresh}
        >
          <RefreshCw
            size={18}
            className={
              loading
                ? 'contact-admin-spinner'
                : ''
            }
          />

          Refresh Inbox
        </button>
      </header>

      {/* STATISTICS */}

      <ContactStats
        counts={counts}
        status={status}
        onSelect={changeStatus}
        loading={countsLoading || Boolean(countsError)}
      />

      {countsError && (
        <div
          className="contact-admin-error"
          role="alert"
        >
          <AlertCircle size={18} />
          {countsError}
        </div>
      )}

      {/* FILTERS */}

      <section
        className="contact-admin-filters"
        aria-label="Filter contact messages"
      >
        <div className="contact-admin-search">
          <Search size={19} />

          <input
            type="search"
            aria-label="Search contact messages"
            placeholder="Search messages, names or emails..."
            value={search}
            maxLength={100}
            onChange={(event) =>
              changeSearch(event.target.value)
            }
          />

          {search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => changeSearch('')}
            >
              <X size={17} />
            </button>
          )}
        </div>

        <div className="contact-admin-filter-select">
          <label htmlFor="contact-status-filter">
            Status
          </label>

          <select
            id="contact-status-filter"
            value={status}
            onChange={(event) =>
              changeStatus(event.target.value)
            }
          >
            <option value="all">
              All Statuses
            </option>

            {contactStatuses.map((item) => (
              <option
                key={item.value}
                value={item.value}
              >
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="contact-admin-filter-select">
          <label htmlFor="contact-category-filter">
            Category
          </label>

          <select
            id="contact-category-filter"
            value={category}
            onChange={(event) =>
              changeCategory(event.target.value)
            }
          >
            <option value="all">
              All Categories
            </option>

            {contactCategories.map((item) => (
              <option
                key={item.value}
                value={item.value}
              >
                {item.label}
              </option>
            ))}
          </select>
        </div>

        {hasFilters && (
          <button
            type="button"
            className="contact-admin-clear-filters"
            onClick={resetFilters}
          >
            Clear Filters
          </button>
        )}
      </section>

      {/* ACTION NOTICES */}

      {notice && (
        <div
          className="contact-admin-notice"
          role="status"
        >
          <CheckCircle2 size={19} />

          <span>{notice}</span>

          <button
            type="button"
            onClick={() => setNotice('')}
            aria-label="Dismiss notification"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {actionError && (
        <div
          className="contact-admin-error"
          role="alert"
        >
          <AlertCircle size={19} />

          <span>{actionError}</span>

          <button
            type="button"
            onClick={() => setActionError('')}
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* INBOX HEADER */}

      <div className="contact-admin-inbox-heading">
        <div>
          <MessageSquare size={20} />
          <h2>Message Inbox</h2>
        </div>

        {!loading && !error && (
          <span>
            {total.toLocaleString()}{' '}
            {total === 1 ? 'message' : 'messages'}
          </span>
        )}
      </div>

      {/* INBOX CONTENT */}

      {loading && messages.length === 0 ? (
        <div
          className="contact-admin-empty"
          role="status"
        >
          <LoaderCircle
            size={34}
            className="contact-admin-spinner"
          />

          <h3>Loading messages...</h3>
        </div>
      ) : error ? (
        <div
          className="contact-admin-empty"
          role="alert"
        >
          <AlertCircle size={36} />

          <h3>Unable to load messages</h3>

          <p>{error}</p>

          <button
            type="button"
            className="contact-admin-refresh"
            onClick={refresh}
          >
            <RefreshCw size={17} />
            Try Again
          </button>
        </div>
      ) : messages.length === 0 ? (
        <div className="contact-admin-empty">
          <div className="contact-admin-empty-icon">
            <Inbox size={38} />
          </div>

          <h3>
            {hasFilters
              ? 'No matching messages'
              : 'Your inbox is empty'}
          </h3>

          <p>
            {hasFilters
              ? 'Try changing your search or filters.'
              : 'New contact submissions will appear here.'}
          </p>

          {hasFilters && (
            <button
              type="button"
              className="contact-admin-action"
              onClick={resetFilters}
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div
          className="contact-admin-message-list"
          aria-busy={loading}
        >
          {loading && (
            <div
              className="contact-admin-loading-inline"
              role="status"
            >
              <LoaderCircle
                size={16}
                className="contact-admin-spinner"
              />

              Updating inbox...
            </div>
          )}

          {messages.map((message) => (
            <ContactMessageCard
              key={message.id}
              message={message}
              busy={isBusy || loading}
              onStatusChange={handleStatusChange}
              onSaveNotes={handleSaveNotes}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      {/* PAGINATION */}

      {!error && total > 0 && (
        <div className="contact-admin-pagination">
          <span>
            Showing {firstResult}–{lastResult} of{' '}
            {total.toLocaleString()} messages
          </span>

          <div className="contact-admin-pagination-actions">
            <button
              type="button"
              disabled={
                page === 0 || loading || isBusy
              }
              onClick={() =>
                setPage((previous) =>
                  Math.max(0, previous - 1)
                )
              }
              aria-label="Previous page"
            >
              <ChevronLeft size={18} />
            </button>

            <span>
              Page {page + 1} of {totalPages}
            </span>

            <button
              type="button"
              disabled={
                page >= totalPages - 1 ||
                loading ||
                isBusy
              }
              onClick={() =>
                setPage((previous) => previous + 1)
              }
              aria-label="Next page"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}

      {/* ADMINISTRATIVE FOOTER */}

      <footer className="contact-admin-footer">
        <ShieldCheck size={15} />

        Contact messages are intended for
        authorized church administrators.
      </footer>

      {/* DELETE CONFIRMATION */}

      {deleteTarget && (
        <DeleteContactDialog
          message={deleteTarget}
          deleting={busyId === deleteTarget.id}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </main>
  )
}
