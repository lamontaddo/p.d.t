
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { DateTime } from 'luxon'

import {
  ArrowLeft,
  Plus,
  CalendarDays,
  CalendarCheck,
  Clock3,
  FileText,
  Star,
  Search,
  RefreshCw,
  MapPin,
  ImagePlus,
  Image as ImageIcon,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  X,
  Check,
  AlertCircle,
  LoaderCircle,
  ChevronLeft,
  ChevronRight,
  UploadCloud,
  Save,
  CheckCircle2,
} from 'lucide-react'

import {
  eventCategories,
  getEventCategoryLabel,
  getAdminEvents,
  getEventCounts,
  createEvent,
  updateEvent,
  updateEventStatus,
  updateEventFeatured,
  uploadEventFlyer,
  getEventFlyerUrl,
  deleteEventFlyer,
  deleteEvent,
} from '../../services/eventService'

import '../../styles/admin.css'
import '../../styles/events-admin.css'

const TIMEZONE = 'America/New_York'
const PAGE_SIZE = 25

// =========================================
// DATE UTILITIES
// =========================================

function getEasternDate(value) {
  return DateTime.fromISO(value, {
    zone: TIMEZONE,
  })
}

function formatEventDate(value) {
  if (!value) return ''

  return getEasternDate(value).toFormat(
    'ccc, MMM d, yyyy'
  )
}

function formatEventTime(value) {
  if (!value) return ''

  return getEasternDate(value).toFormat(
    'h:mm a ZZZZ'
  )
}

function formatEventSchedule(event) {
  const start = getEasternDate(event.starts_at)

  const end = event.ends_at
    ? getEasternDate(event.ends_at)
    : null

  if (event.all_day) {
    const lastDay = end
      ? end.minus({ days: 1 })
      : start

    if (start.hasSame(lastDay, 'day')) {
      return `${start.toFormat('MMM d, yyyy')} · All day`
    }

    return `${start.toFormat('MMM d')} – ${lastDay.toFormat('MMM d, yyyy')} · All day`
  }

  if (!end) {
    return `${formatEventDate(event.starts_at)} · ${formatEventTime(event.starts_at)}`
  }

  if (start.hasSame(end, 'day')) {
    return `${start.toFormat('MMM d, yyyy')} · ${start.toFormat('h:mm a')} – ${end.toFormat('h:mm a ZZZZ')}`
  }

  return `${start.toFormat('MMM d, h:mm a ZZZZ')} – ${end.toFormat('MMM d, h:mm a ZZZZ')}`
}

function isPastEvent(event) {
  const end = event.ends_at || event.starts_at

  return new Date(end).getTime() < Date.now()
}

function createEmptyForm() {
  const today = DateTime.now()
    .setZone(TIMEZONE)
    .toISODate()

  return {
    title: '',
    description: '',
    category: 'general',
    location: '',
    start_date: today,
    start_time: '11:15',
    end_date: '',
    end_time: '',
    all_day: false,
    image_path: null,
    is_featured: false,
    status: 'draft',
  }
}

function eventToForm(event) {
  const start = getEasternDate(event.starts_at)

  const end = event.ends_at
    ? getEasternDate(event.ends_at)
    : null

  return {
    title: event.title || '',
    description: event.description || '',
    category: event.category || 'general',
    location: event.location || '',
    start_date: start.toISODate(),
    start_time: start.toFormat('HH:mm'),

    end_date: end
      ? (
          event.all_day
            ? end.minus({ days: 1 })
            : end
        ).toISODate()
      : '',

    end_time: end
      ? end.toFormat('HH:mm')
      : '',

    all_day: Boolean(event.all_day),
    image_path: event.image_path || null,
    is_featured: Boolean(event.is_featured),
    status: event.status || 'draft',
  }
}

function parseEasternDate(date, time) {
  const input = `${date}T${time}`

  const result = DateTime.fromISO(input, {
    zone: TIMEZONE,
  })

  if (!result.isValid) {
    throw new Error(
      'Please enter a valid event date and time.'
    )
  }

  // Reject nonexistent local times during
  // the spring daylight-saving transition.

  if (
    result.toFormat("yyyy-MM-dd'T'HH:mm") !== input
  ) {
    throw new Error(
      'The selected time does not exist in Eastern Time because of daylight saving time.'
    )
  }

  // Reject ambiguous local times during
  // the fall daylight-saving transition.

  if (result.getPossibleOffsets().length > 1) {
    throw new Error(
      'The selected time occurs twice because of daylight saving time. Please choose another time.'
    )
  }

  return result
}

function buildEventPayload(
  form,
  imagePath,
  status
) {
  if (!form.title.trim()) {
    throw new Error('Please enter an event title.')
  }

  if (!form.start_date) {
    throw new Error('Please select a start date.')
  }

  let start
  let end = null

  if (form.all_day) {
    start = parseEasternDate(
      form.start_date,
      '00:00'
    )

    const lastDay = parseEasternDate(
      form.end_date || form.start_date,
      '00:00'
    )

    if (lastDay.toMillis() < start.toMillis()) {
      throw new Error(
        'The end date cannot be before the start date.'
      )
    }

    // All-day events use an exclusive end date.
    end = lastDay.plus({ days: 1 })
  } else {
    if (!form.start_time) {
      throw new Error(
        'Please select a start time.'
      )
    }

    start = parseEasternDate(
      form.start_date,
      form.start_time
    )

    if (form.end_date || form.end_time) {
      if (!form.end_time) {
        throw new Error(
          'Please select an end time.'
        )
      }

      end = parseEasternDate(
        form.end_date || form.start_date,
        form.end_time
      )
    }
  }

  if (
    end &&
    end.toMillis() <= start.toMillis()
  ) {
    throw new Error(
      'The event must end after it starts.'
    )
  }

  return {
    title: form.title.trim(),
    description: form.description.trim(),
    category: form.category,
    location: form.location.trim(),
    starts_at: start.toUTC().toISO(),
    ends_at: end
      ? end.toUTC().toISO()
      : null,
    all_day: form.all_day,
    image_path: imagePath,
    is_featured: form.is_featured,
    status,
  }
}

// =========================================
// STATISTICS CARD
// =========================================

function EventStatCard({
  icon: Icon,
  label,
  value,
  active,
  onClick,
}) {
  return (
    <button
      type="button"
      className={`events-stat-card ${
        active ? 'is-active' : ''
      }`}
      onClick={onClick}
      aria-pressed={active}
    >
      <div className="events-stat-heading">
        <Icon size={19} />
        <span>{label}</span>
      </div>

      <strong>{value ?? '—'}</strong>
    </button>
  )
}

// =========================================
// EVENT EDITOR
// =========================================

function EventEditor({
  event,
  onClose,
  onSaved,
}) {
  const dialogRef = useRef(null)
  const fileInputRef = useRef(null)
  const saveLock = useRef(false)

  const [form, setForm] = useState(() =>
    event
      ? eventToForm(event)
      : createEmptyForm()
  )

  const [selectedFile, setSelectedFile] =
    useState(null)

  const [previewUrl, setPreviewUrl] =
    useState(null)

  const [saving, setSaving] = useState(false)
  const [savingStatus, setSavingStatus] =
    useState(null)

  const [error, setError] = useState('')

  const existingImagePath =
    event?.image_path || null

  const flyerPreview =
    previewUrl ||
    getEventFlyerUrl(form.image_path)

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

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null)
      return
    }

    const url =
      URL.createObjectURL(selectedFile)

    setPreviewUrl(url)

    return () => {
      URL.revokeObjectURL(url)
    }
  }, [selectedFile])

  function updateField(field, value) {
    if (saveLock.current) return

    setForm((previous) => ({
      ...previous,
      [field]: value,
    }))

    setError('')
  }

  function handleAllDayChange(checked) {
    if (saveLock.current) return

    setForm((previous) => ({
      ...previous,
      all_day: checked,
      end_date: checked
        ? previous.end_date ||
          previous.start_date
        : previous.end_date,
      end_time: checked
        ? ''
        : previous.end_time,
    }))

    setError('')
  }

  function handleFileSelection(event) {
    if (saveLock.current) return

    const file = event.target.files?.[0]

    if (!file) return

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ]

    if (!allowedTypes.includes(file.type)) {
      setError(
        'Please select a JPEG, PNG, or WebP image.'
      )

      event.target.value = ''
      return
    }

    if (
      file.size === 0 ||
      file.size > 5 * 1024 * 1024
    ) {
      setError(
        'The image must be nonempty and no larger than 5 MB.'
      )

      event.target.value = ''
      return
    }

    setSelectedFile(file)
    setError('')
  }

  function removeFlyer() {
    if (saveLock.current) return

    setSelectedFile(null)
    setPreviewUrl(null)

    setForm((previous) => ({
      ...previous,
      image_path: null,
    }))

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  function requestClose() {
    if (!saveLock.current) {
      onClose()
    }
  }

  async function handleSave(status) {
    if (saveLock.current) return

    saveLock.current = true
    setSaving(true)
    setSavingStatus(status)
    setError('')

    let uploadedPath = null
    let savedEvent = null

    try {
      // Validate before uploading a file.

      const payload = buildEventPayload(
        form,
        form.image_path,
        status
      )

      if (selectedFile) {
        uploadedPath =
          await uploadEventFlyer(selectedFile)

        payload.image_path = uploadedPath
      }

      savedEvent = event
        ? await updateEvent(event.id, payload)
        : await createEvent(payload)
    } catch (err) {
      // Remove an unused upload if saving fails.
      // The service checks for existing references.

      if (uploadedPath) {
        try {
          await deleteEventFlyer(uploadedPath)
        } catch (cleanupError) {
          console.warn(
            'Unused flyer cleanup failed:',
            cleanupError
          )
        }
      }

      setError(
        err.message ||
          'Unable to save this event.'
      )

      saveLock.current = false
      setSaving(false)
      setSavingStatus(null)
      return
    }

    let warning = null

    // Remove the previous flyer only after
    // the database update succeeds.

    if (
      existingImagePath &&
      existingImagePath !== savedEvent.image_path
    ) {
      try {
        await deleteEventFlyer(
          existingImagePath
        )
      } catch {
        warning =
          'The event was saved, but the previous flyer could not be removed automatically.'
      }
    }

    saveLock.current = false
    setSaving(false)
    setSavingStatus(null)

    onSaved(savedEvent, warning)
  }

  return (
    <dialog
      ref={dialogRef}
      className="events-editor-dialog"
      onCancel={(event) => {
        event.preventDefault()
        requestClose()
      }}
      aria-labelledby="event-editor-title"
    >
      <div className="events-editor">

        <header className="events-editor-header">
          <div>
            <span className="events-admin-eyebrow">
              EVENT MANAGEMENT
            </span>

            <h2 id="event-editor-title">
              {event
                ? 'Edit Event'
                : 'Create New Event'}
            </h2>

            <p>
              Create something for our church
              family to look forward to.
            </p>
          </div>

          <button
            type="button"
            className="events-icon-button"
            onClick={requestClose}
            disabled={saving}
            aria-label="Close event editor"
          >
            <X size={22} />
          </button>
        </header>

        <form
          className="events-editor-form"
          onSubmit={(event) => {
            event.preventDefault()
            handleSave(form.status)
          }}
        >
          <fieldset disabled={saving}>

            {/* EVENT INFORMATION */}

            <section className="events-editor-section">
              <div className="events-section-heading">
                <FileText size={20} />

                <div>
                  <h3>Event Information</h3>
                  <p>
                    Tell visitors about this event.
                  </p>
                </div>
              </div>

              <div className="events-form-field">
                <label htmlFor="event-title">
                  Event title *
                </label>

                <input
                  id="event-title"
                  type="text"
                  value={form.title}
                  maxLength={150}
                  required
                  placeholder="Enter event title"
                  onChange={(event) =>
                    updateField(
                      'title',
                      event.target.value
                    )
                  }
                />
              </div>

              <div className="events-form-grid">
                <div className="events-form-field">
                  <label htmlFor="event-category">
                    Category
                  </label>

                  <select
                    id="event-category"
                    value={form.category}
                    onChange={(event) =>
                      updateField(
                        'category',
                        event.target.value
                      )
                    }
                  >
                    {eventCategories.map(
                      (category) => (
                        <option
                          key={category.value}
                          value={category.value}
                        >
                          {category.label}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div className="events-form-field">
                  <label htmlFor="event-location">
                    Location
                  </label>

                  <input
                    id="event-location"
                    type="text"
                    maxLength={300}
                    value={form.location}
                    placeholder="Church or event address"
                    onChange={(event) =>
                      updateField(
                        'location',
                        event.target.value
                      )
                    }
                  />
                </div>
              </div>

              <div className="events-form-field">
                <label htmlFor="event-description">
                  Event description
                </label>

                <textarea
                  id="event-description"
                  rows={6}
                  maxLength={10000}
                  value={form.description}
                  placeholder="Share the details, guest speakers, activities, or other important information..."
                  onChange={(event) =>
                    updateField(
                      'description',
                      event.target.value
                    )
                  }
                />

                <span className="events-character-count">
                  {form.description.length.toLocaleString()}
                  {' / 10,000'}
                </span>
              </div>
            </section>

            {/* EVENT SCHEDULE */}

            <section className="events-editor-section">
              <div className="events-section-heading">
                <CalendarDays size={20} />

                <div>
                  <h3>Date & Time</h3>
                  <p>
                    All events are scheduled in
                    Eastern Time.
                  </p>
                </div>
              </div>

              <label className="events-toggle-field">
                <input
                  type="checkbox"
                  checked={form.all_day}
                  onChange={(event) =>
                    handleAllDayChange(
                      event.target.checked
                    )
                  }
                />

                <span className="events-toggle-track" />

                <span>
                  <strong>All-day event</strong>
                  <small>
                    No specific start or end time.
                  </small>
                </span>
              </label>

              <div className="events-form-grid">
                <div className="events-form-field">
                  <label htmlFor="event-start-date">
                    Start date *
                  </label>

                  <input
                    id="event-start-date"
                    type="date"
                    required
                    value={form.start_date}
                    onChange={(event) =>
                      updateField(
                        'start_date',
                        event.target.value
                      )
                    }
                  />
                </div>

                {!form.all_day && (
                  <div className="events-form-field">
                    <label htmlFor="event-start-time">
                      Start time *
                    </label>

                    <input
                      id="event-start-time"
                      type="time"
                      required
                      value={form.start_time}
                      onChange={(event) =>
                        updateField(
                          'start_time',
                          event.target.value
                        )
                      }
                    />
                  </div>
                )}

                <div className="events-form-field">
                  <label htmlFor="event-end-date">
                    {form.all_day
                      ? 'Last day'
                      : 'End date (optional)'}
                  </label>

                  <input
                    id="event-end-date"
                    type="date"
                    min={form.start_date}
                    value={form.end_date}
                    onChange={(event) =>
                      updateField(
                        'end_date',
                        event.target.value
                      )
                    }
                  />
                </div>

                {!form.all_day && (
                  <div className="events-form-field">
                    <label htmlFor="event-end-time">
                      End time (optional)
                    </label>

                    <input
                      id="event-end-time"
                      type="time"
                      value={form.end_time}
                      onChange={(event) =>
                        updateField(
                          'end_time',
                          event.target.value
                        )
                      }
                    />
                  </div>
                )}
              </div>

              <div className="events-timezone-notice">
                <Clock3 size={16} />

                <span>
                  America/New_York · Eastern Time
                </span>
              </div>
            </section>

            {/* EVENT FLYER */}

            <section className="events-editor-section">
              <div className="events-section-heading">
                <ImagePlus size={20} />

                <div>
                  <h3>Event Flyer</h3>
                  <p>
                    Add an image to promote your event.
                  </p>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileSelection}
                hidden
              />

              {flyerPreview ? (
                <div className="events-flyer-preview">
                  <img
                    src={flyerPreview}
                    alt="Event flyer preview"
                  />

                  <div className="events-flyer-actions">
                    <button
                      type="button"
                      className="events-secondary-button"
                      onClick={() =>
                        fileInputRef.current?.click()
                      }
                    >
                      <UploadCloud size={17} />
                      Replace
                    </button>

                    <button
                      type="button"
                      className="events-danger-button"
                      onClick={removeFlyer}
                    >
                      <Trash2 size={17} />
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="events-upload-area"
                  onClick={() =>
                    fileInputRef.current?.click()
                  }
                >
                  <div className="events-upload-icon">
                    <UploadCloud size={30} />
                  </div>

                  <strong>
                    Upload an event flyer
                  </strong>

                  <span>
                    Click to browse your files
                  </span>

                  <small>
                    JPEG, PNG or WebP · Max 5 MB
                  </small>
                </button>
              )}

              {selectedFile && (
                <div className="events-selected-file">
                  <CheckCircle2 size={16} />

                  <span>
                    {selectedFile.name}
                  </span>
                </div>
              )}

              <p className="events-field-hint">
                Flyers are publicly accessible by
                their image URL, including flyers
                attached to draft events.
              </p>
            </section>

            {/* PUBLISHING OPTIONS */}

            <section className="events-editor-section">
              <div className="events-section-heading">
                <Star size={20} />

                <div>
                  <h3>Publishing Options</h3>

                  <p>
                    Control how this event appears
                    on the website.
                  </p>
                </div>
              </div>

              <label className="events-toggle-field">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(event) =>
                    updateField(
                      'is_featured',
                      event.target.checked
                    )
                  }
                />

                <span className="events-toggle-track" />

                <span>
                  <strong>Feature this event</strong>

                  <small>
                    Highlight this event on the
                    public Events page when published.
                  </small>
                </span>
              </label>

              <div className="events-publish-notice">
                <Eye size={18} />

                <p>
                  Published events are visible
                  to website visitors. Draft
                  event details remain private
                  until published.
                </p>
              </div>
            </section>

          </fieldset>

          {error && (
            <div
              className="events-admin-error"
              role="alert"
            >
              <AlertCircle size={19} />
              <span>{error}</span>
            </div>
          )}

          <footer className="events-editor-footer">
            <button
              type="button"
              className="events-secondary-button"
              onClick={requestClose}
              disabled={saving}
            >
              Cancel
            </button>

            <div className="events-editor-save-actions">
              <button
                type="button"
                className="events-secondary-button"
                disabled={saving}
                onClick={() =>
                  handleSave('draft')
                }
              >
                {saving &&
                savingStatus === 'draft' ? (
                  <LoaderCircle
                    size={18}
                    className="events-spinner"
                  />
                ) : (
                  <Save size={18} />
                )}

                {saving &&
                savingStatus === 'draft'
                  ? 'Saving...'
                  : 'Save Draft'}
              </button>

              <button
                type="button"
                className="events-primary-button"
                disabled={saving}
                onClick={() =>
                  handleSave('published')
                }
              >
                {saving &&
                savingStatus === 'published' ? (
                  <LoaderCircle
                    size={18}
                    className="events-spinner"
                  />
                ) : (
                  <Check size={18} />
                )}

                {saving &&
                savingStatus === 'published'
                  ? 'Publishing...'
                  : event?.status === 'published'
                    ? 'Save & Publish'
                    : 'Publish Event'}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </dialog>
  )
}

// =========================================
// EVENT CARD
// =========================================

function EventCard({
  event,
  busy,
  disabled,
  onEdit,
  onToggleStatus,
  onToggleFeatured,
  onDelete,
}) {
  const flyerUrl =
    getEventFlyerUrl(event.image_path)

  const past = isPastEvent(event)

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className="events-admin-card"
    >
      <div className="events-card-image">
        {flyerUrl ? (
          <img
            src={flyerUrl}
            alt={`${event.title} flyer`}
            loading="lazy"
          />
        ) : (
          <div className="events-card-placeholder">
            <CalendarDays size={42} />

            <span>No event flyer</span>
          </div>
        )}

        <div className="events-card-badges">
          <span
            className={`events-status-badge ${
              event.status === 'published'
                ? 'is-published'
                : 'is-draft'
            }`}
          >
            {event.status === 'published'
              ? 'Published'
              : 'Draft'}
          </span>

          {event.is_featured && (
            <span className="events-featured-badge">
              <Star size={12} fill="currentColor" />
              Featured
            </span>
          )}

          {past && (
            <span className="events-past-badge">
              Past event
            </span>
          )}
        </div>
      </div>

      <div className="events-card-content">
        <span className="events-card-category">
          {getEventCategoryLabel(
            event.category
          )}
        </span>

        <h3>{event.title}</h3>

        <div className="events-card-meta">
          <div>
            <CalendarDays size={17} />

            <span>
              {formatEventSchedule(event)}
            </span>
          </div>

          {event.location && (
            <div>
              <MapPin size={17} />

              <span>{event.location}</span>
            </div>
          )}
        </div>

        {event.description && (
          <p className="events-card-description">
            {event.description}
          </p>
        )}

        <div className="events-card-actions">
          <button
            type="button"
            className="events-secondary-button"
            disabled={disabled}
            onClick={() => onEdit(event)}
          >
            <Pencil size={16} />
            Edit
          </button>

          <button
            type="button"
            className="events-secondary-button"
            disabled={disabled}
            onClick={() =>
              onToggleStatus(event)
            }
          >
            {event.status === 'published' ? (
              <EyeOff size={16} />
            ) : (
              <Eye size={16} />
            )}

            {event.status === 'published'
              ? 'Unpublish'
              : 'Publish'}
          </button>

          <button
            type="button"
            className={`events-icon-button ${
              event.is_featured
                ? 'is-featured'
                : ''
            }`}
            disabled={disabled}
            onClick={() =>
              onToggleFeatured(event)
            }
            title={
              event.is_featured
                ? 'Remove featured status'
                : 'Feature event'
            }
            aria-label={
              event.is_featured
                ? 'Remove featured status'
                : 'Feature event'
            }
            aria-pressed={event.is_featured}
          >
            <Star
              size={19}
              fill={
                event.is_featured
                  ? 'currentColor'
                  : 'none'
              }
            />
          </button>

          <button
            type="button"
            className="events-icon-button is-danger"
            disabled={disabled}
            onClick={() => onDelete(event)}
            aria-label={`Delete ${event.title}`}
            title="Delete event"
          >
            <Trash2 size={18} />
          </button>

          {busy && (
            <LoaderCircle
              size={18}
              className="events-spinner"
            />
          )}
        </div>
      </div>
    </motion.article>
  )
}

// =========================================
// DELETE CONFIRMATION
// =========================================

function DeleteEventDialog({
  event,
  busy,
  error,
  onCancel,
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
      className="events-delete-dialog"
      aria-labelledby="delete-event-title"
      onCancel={(event) => {
        event.preventDefault()

        if (!busy) {
          onCancel()
        }
      }}
    >
      <div className="events-delete-content">
        <div className="events-delete-icon">
          <Trash2 size={27} />
        </div>

        <h2 id="delete-event-title">
          Delete Event?
        </h2>

        <p>
          You are about to permanently delete
          {' '}
          <strong>{event.title}</strong>.
        </p>

        <p>
          This will remove the event from the
          website. Its flyer will also be removed
          if no other event uses it.
          This action cannot be undone.
        </p>

        {error && (
          <div
            className="events-admin-error"
            role="alert"
          >
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <div className="events-delete-actions">
          <button
            type="button"
            className="events-secondary-button"
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </button>

          <button
            type="button"
            className="events-danger-button"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? (
              <LoaderCircle
                size={18}
                className="events-spinner"
              />
            ) : (
              <Trash2 size={18} />
            )}

            {busy
              ? 'Deleting...'
              : 'Delete Event'}
          </button>
        </div>
      </div>
    </dialog>
  )
}

// =========================================
// MAIN EVENTS ADMIN PAGE
// =========================================

export default function ManageEvents() {
  const actionLock = useRef(false)

  const [events, setEvents] = useState([])
  const [counts, setCounts] = useState(null)
  const [total, setTotal] = useState(0)

  const [status, setStatus] = useState('all')
  const [category, setCategory] = useState('all')
  const [timeframe, setTimeframe] = useState('all')
  const [search, setSearch] = useState('')

  const [page, setPage] = useState(0)
  const [revision, setRevision] = useState(0)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  const [busyId, setBusyId] = useState(null)

  const [editorOpen, setEditorOpen] =
    useState(false)

  const [editingEvent, setEditingEvent] =
    useState(null)

  const [deleteTarget, setDeleteTarget] =
    useState(null)

  const [deleteError, setDeleteError] =
    useState('')

  const totalPages = Math.max(
    1,
    Math.ceil(total / PAGE_SIZE)
  )

  // =========================================
  // LOAD EVENTS AND STATISTICS
  // =========================================

  useEffect(() => {
    let active = true

    setLoading(true)
    setError('')

    const timeout = window.setTimeout(
      async () => {
        try {
          const [result, statistics] =
            await Promise.all([
              getAdminEvents({
                page,
                pageSize: PAGE_SIZE,
                status,
                category,
                search,
                timeframe,
              }),

              getEventCounts(),
            ])

          if (!active) return

          const lastPage = Math.max(
            0,
            Math.ceil(
              result.count / PAGE_SIZE
            ) - 1
          )

          if (page > lastPage) {
            setPage(lastPage)
            return
          }

          setEvents(result.events)
          setTotal(result.count)
          setCounts(statistics)
        } catch (err) {
          if (!active) return

          setError(
            err.message ||
              'Unable to load events.'
          )
        } finally {
          if (active) {
            setLoading(false)
          }
        }
      },
      300
    )

    return () => {
      active = false
      window.clearTimeout(timeout)
    }
  }, [
    page,
    status,
    category,
    search,
    timeframe,
    revision,
  ])

  function refreshEvents() {
    setRevision((previous) => previous + 1)
  }

  function changeStatus(value) {
    setStatus(value)
    setPage(0)
  }

  function changeCategory(value) {
    setCategory(value)
    setPage(0)
  }

  function changeTimeframe(value) {
    setTimeframe(value)
    setPage(0)
  }

  function changeSearch(value) {
    setSearch(value)
    setPage(0)
  }

  function clearFilters() {
    setStatus('all')
    setCategory('all')
    setTimeframe('all')
    setSearch('')
    setPage(0)
  }

  function selectStat(
    nextStatus = 'all',
    nextTimeframe = 'all'
  ) {
    setStatus(nextStatus)
    setTimeframe(nextTimeframe)
    setCategory('all')
    setSearch('')
    setPage(0)
  }

  // =========================================
  // OPEN AND CLOSE EDITOR
  // =========================================

  function openCreateEditor() {
    if (actionLock.current) return

    setEditingEvent(null)
    setEditorOpen(true)
    setActionError('')
    setNotice('')
  }

  function openEditEditor(event) {
    if (actionLock.current) return

    setEditingEvent(event)
    setEditorOpen(true)
    setActionError('')
    setNotice('')
  }

  function closeEditor() {
    setEditorOpen(false)
    setEditingEvent(null)
  }

  function handleEventSaved(event, warning) {
    closeEditor()

    setNotice(
      event.status === 'published'
        ? `"${event.title}" has been published.`
        : `"${event.title}" has been saved as a draft.`
    )

    setActionError(warning || '')
    setPage(0)
    refreshEvents()
  }

  // =========================================
  // PUBLISH AND UNPUBLISH
  // =========================================

  async function handleToggleStatus(event) {
    if (actionLock.current) return

    actionLock.current = true
    setBusyId(event.id)
    setActionError('')
    setNotice('')

    const nextStatus =
      event.status === 'published'
        ? 'draft'
        : 'published'

    try {
      await updateEventStatus(
        event.id,
        nextStatus
      )

      setNotice(
        nextStatus === 'published'
          ? `"${event.title}" is now published.`
          : `"${event.title}" has been unpublished.`
      )

      refreshEvents()
    } catch (err) {
      setActionError(
        err.message ||
          'Unable to update event status.'
      )
    } finally {
      actionLock.current = false
      setBusyId(null)
    }
  }

  // =========================================
  // FEATURE AND UNFEATURE
  // =========================================

  async function handleToggleFeatured(event) {
    if (actionLock.current) return

    actionLock.current = true
    setBusyId(event.id)
    setActionError('')
    setNotice('')

    try {
      await updateEventFeatured(
        event.id,
        !event.is_featured
      )

      setNotice(
        event.is_featured
          ? 'Featured status removed.'
          : 'Event marked as featured.'
      )

      refreshEvents()
    } catch (err) {
      setActionError(
        err.message ||
          'Unable to update featured status.'
      )
    } finally {
      actionLock.current = false
      setBusyId(null)
    }
  }

  // =========================================
  // DELETE EVENT
  // =========================================

  function openDeleteDialog(event) {
    if (actionLock.current) return

    setDeleteTarget(event)
    setDeleteError('')
    setActionError('')
    setNotice('')
  }

  function closeDeleteDialog() {
    if (actionLock.current) return

    setDeleteTarget(null)
    setDeleteError('')
  }

  async function handleDeleteEvent() {
    if (
      !deleteTarget ||
      actionLock.current
    ) {
      return
    }

    actionLock.current = true
    setBusyId(deleteTarget.id)
    setDeleteError('')
    setActionError('')
    setNotice('')

    try {
      const result = await deleteEvent(
        deleteTarget.id
      )

      setNotice(
        `"${deleteTarget.title}" has been deleted.`
      )

      if (result.flyerCleanupWarning) {
        setActionError(
          result.flyerCleanupWarning
        )
      }

      setDeleteTarget(null)
      refreshEvents()
    } catch (err) {
      setDeleteError(
        err.message ||
          'Unable to delete this event.'
      )
    } finally {
      actionLock.current = false
      setBusyId(null)
    }
  }

  const hasFilters =
    status !== 'all' ||
    category !== 'all' ||
    timeframe !== 'all' ||
    search.trim() !== ''

  return (
    <main className="events-admin">

      {/* PAGE HEADER */}

      <motion.header
        className="events-admin-header"
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Link
          to="/admin"
          className="events-admin-back"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <div className="events-admin-heading-row">
          <div className="events-admin-intro">
            <span className="events-admin-eyebrow">
              P.D.T. ADMINISTRATION
            </span>

            <h1>Manage Events</h1>

            <p>
              Bring our church community together.
              Create, organize and publish upcoming
              events.
            </p>
          </div>

          <button
            type="button"
            className="events-primary-button events-create-button"
            onClick={openCreateEditor}
            disabled={Boolean(busyId)}
          >
            <Plus size={21} />
            Create Event
          </button>
        </div>
      </motion.header>

      {/* STATISTICS */}

      <motion.section
        className="events-stat-grid"
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        aria-label="Event statistics"
      >
        <EventStatCard
          icon={CalendarDays}
          label="Total Events"
          value={counts?.total}
          active={
            status === 'all' &&
            timeframe === 'all'
          }
          onClick={() => selectStat()}
        />

        <EventStatCard
          icon={FileText}
          label="Drafts"
          value={counts?.draft}
          active={
            status === 'draft' &&
            timeframe === 'all'
          }
          onClick={() =>
            selectStat('draft')
          }
        />

        <EventStatCard
          icon={CalendarCheck}
          label="Published"
          value={counts?.published}
          active={
            status === 'published' &&
            timeframe === 'all'
          }
          onClick={() =>
            selectStat('published')
          }
        />

        <EventStatCard
          icon={Clock3}
          label="Upcoming"
          value={counts?.upcoming}
          active={
            status === 'published' &&
            timeframe === 'upcoming'
          }
          onClick={() =>
            selectStat(
              'published',
              'upcoming'
            )
          }
        />

        <div className="events-stat-card events-featured-stat">
          <div className="events-stat-heading">
            <Star size={19} />
            <span>Featured</span>
          </div>

          <strong>
            {counts?.featured ?? '—'}
          </strong>
        </div>
      </motion.section>

      {/* SUCCESS AND ERROR MESSAGES */}

      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="events-admin-success"
            role="status"
          >
            <CheckCircle2 size={20} />

            <span>{notice}</span>

            <button
              type="button"
              onClick={() => setNotice('')}
              aria-label="Dismiss notification"
            >
              <X size={18} />
            </button>
          </motion.div>
        )}

        {actionError && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="events-admin-error"
            role="alert"
          >
            <AlertCircle size={20} />

            <span>{actionError}</span>

            <button
              type="button"
              onClick={() =>
                setActionError('')
              }
              aria-label="Dismiss error"
            >
              <X size={18} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SEARCH AND FILTERS */}

      <section className="events-admin-toolbar">
        <div className="events-admin-search">
          <Search size={19} />

          <input
            type="search"
            value={search}
            maxLength={100}
            placeholder="Search events..."
            aria-label="Search events"
            onChange={(event) =>
              changeSearch(event.target.value)
            }
          />

          {search && (
            <button
              type="button"
              onClick={() => changeSearch('')}
              aria-label="Clear search"
            >
              <X size={17} />
            </button>
          )}
        </div>

        <div className="events-admin-filters">
          <select
            value={status}
            aria-label="Filter by status"
            onChange={(event) =>
              changeStatus(event.target.value)
            }
          >
            <option value="all">
              All Statuses
            </option>

            <option value="draft">
              Drafts
            </option>

            <option value="published">
              Published
            </option>
          </select>

          <select
            value={category}
            aria-label="Filter by category"
            onChange={(event) =>
              changeCategory(event.target.value)
            }
          >
            <option value="all">
              All Categories
            </option>

            {eventCategories.map(
              (item) => (
                <option
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </option>
              )
            )}
          </select>

          <select
            value={timeframe}
            aria-label="Filter by timeframe"
            onChange={(event) =>
              changeTimeframe(
                event.target.value
              )
            }
          >
            <option value="all">
              All Dates
            </option>

            <option value="upcoming">
              Upcoming
            </option>

            <option value="past">
              Past Events
            </option>
          </select>

          <button
            type="button"
            className="events-icon-button"
            onClick={refreshEvents}
            disabled={loading}
            title="Refresh events"
            aria-label="Refresh events"
          >
            <RefreshCw
              size={19}
              className={
                loading
                  ? 'events-spinner'
                  : ''
              }
            />
          </button>
        </div>
      </section>

      {/* RESULTS HEADER */}

      <div className="events-results-header">
        <span>
          {loading
            ? 'Loading events...'
            : `${total} ${
                total === 1
                  ? 'event'
                  : 'events'
              } found`}
        </span>

        {hasFilters && (
          <button
            type="button"
            className="events-clear-filters"
            onClick={clearFilters}
          >
            <X size={15} />
            Clear filters
          </button>
        )}
      </div>

      {/* EVENT RESULTS */}

      {loading ? (
        <div className="events-admin-empty">
          <LoaderCircle
            size={36}
            className="events-spinner"
          />

          <h3>Loading events</h3>

          <p>
            Retrieving your church calendar.
          </p>
        </div>
      ) : error ? (
        <div className="events-admin-empty">
          <AlertCircle size={36} />

          <h3>Unable to load events</h3>

          <p>{error}</p>

          <button
            type="button"
            className="events-secondary-button"
            onClick={refreshEvents}
          >
            <RefreshCw size={17} />
            Try Again
          </button>
        </div>
      ) : events.length === 0 ? (
        <div className="events-admin-empty">
          <div className="events-empty-icon">
            <CalendarDays size={42} />
          </div>

          <h3>
            {hasFilters
              ? 'No matching events'
              : 'No events yet'}
          </h3>

          <p>
            {hasFilters
              ? 'Try changing your search or filters.'
              : 'Create your first event and give your church family something to look forward to.'}
          </p>

          <button
            type="button"
            className="events-primary-button"
            onClick={
              hasFilters
                ? clearFilters
                : openCreateEditor
            }
          >
            {hasFilters ? (
              <X size={18} />
            ) : (
              <Plus size={18} />
            )}

            {hasFilters
              ? 'Clear Filters'
              : 'Create First Event'}
          </button>
        </div>
      ) : (
        <motion.section
          layout
          className="events-admin-grid"
          aria-label="Church events"
        >
          <AnimatePresence mode="popLayout">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                busy={busyId === event.id}
                disabled={Boolean(busyId)}
                onEdit={openEditEditor}
                onToggleStatus={
                  handleToggleStatus
                }
                onToggleFeatured={
                  handleToggleFeatured
                }
                onDelete={openDeleteDialog}
              />
            ))}
          </AnimatePresence>
        </motion.section>
      )}

      {/* PAGINATION */}

      {!loading &&
        !error &&
        totalPages > 1 && (
          <nav
            className="events-admin-pagination"
            aria-label="Event pages"
          >
            <button
              type="button"
              className="events-secondary-button"
              disabled={page === 0}
              onClick={() =>
                setPage((previous) =>
                  Math.max(0, previous - 1)
                )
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
              className="events-secondary-button"
              disabled={
                page >= totalPages - 1
              }
              onClick={() =>
                setPage((previous) =>
                  Math.min(
                    totalPages - 1,
                    previous + 1
                  )
                )
              }
            >
              Next
              <ChevronRight size={18} />
            </button>
          </nav>
        )}

      {/* FOOTER */}

      <footer className="events-admin-footer">
        <span>
          GREATER PRAISE AND DELIVERANCE TABERNACLE
        </span>

        <span>
          Event Management
        </span>
      </footer>

      {/* CREATE / EDIT MODAL */}

      {editorOpen && (
        <EventEditor
          key={editingEvent?.id || 'new-event'}
          event={editingEvent}
          onClose={closeEditor}
          onSaved={handleEventSaved}
        />
      )}

      {/* DELETE CONFIRMATION */}

      {deleteTarget && (
        <DeleteEventDialog
          event={deleteTarget}
          busy={busyId === deleteTarget.id}
          error={deleteError}
          onCancel={closeDeleteDialog}
          onConfirm={handleDeleteEvent}
        />
      )}

    </main>
  )
}
