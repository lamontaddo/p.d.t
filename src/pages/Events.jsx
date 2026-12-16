
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { DateTime } from 'luxon'

import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  Clock3,
  MapPin,
  Star,
  X,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  Download,
  ExternalLink,
  Users,
  Play,
  HeartHandshake,
} from 'lucide-react'

import {
  eventCategories,
  getEventCategoryLabel,
  getUpcomingEvents,
  getFeaturedEvents,
  getEventFlyerUrl,
} from '../services/eventService'

import '../styles/events.css'

// =========================================
// CONFIGURATION
// =========================================

const TIMEZONE = 'America/New_York'

const categories = [
  { value: 'all', label: 'All Events' },
  ...eventCategories,
]

const contextualLinks = [
  {
    title: 'Plan a Visit',
    description: 'Come worship with us.',
    path: '/visit',
    icon: MapPin,
  },
  {
    title: 'Get Connected',
    description: 'Find your place in our community.',
    path: '/ministries',
    icon: Users,
  },
  {
    title: 'Watch Online',
    description: 'Experience faith beyond the walls.',
    path: '/watch',
    icon: Play,
  },
  {
    title: 'Request Prayer',
    description: 'Let us stand with you in prayer.',
    path: '/prayer',
    icon: HeartHandshake,
  },
]

// =========================================
// DATE UTILITIES
// =========================================

function easternDate(value) {
  return DateTime.fromISO(value, {
    zone: TIMEZONE,
  })
}

function formatEventDate(event) {
  const start = easternDate(event.starts_at)

  const end = event.ends_at
    ? easternDate(event.ends_at)
    : null

  if (!end) {
    return start.toFormat('EEEE, MMMM d, yyyy')
  }

  const displayEnd = event.all_day
    ? end.minus({ days: 1 })
    : end

  if (start.hasSame(displayEnd, 'day')) {
    return start.toFormat('EEEE, MMMM d, yyyy')
  }

  return `${start.toFormat(
    'MMM d, yyyy'
  )} – ${displayEnd.toFormat('MMM d, yyyy')}`
}

function formatEventTime(event) {
  if (event.all_day) {
    return 'All-day event'
  }

  const start = easternDate(event.starts_at)

  const end = event.ends_at
    ? easternDate(event.ends_at)
    : null

  if (!end) {
    return start.toFormat('h:mm a ZZZZ')
  }

  if (start.hasSame(end, 'day')) {
    return `${start.toFormat(
      'h:mm a'
    )} – ${end.toFormat('h:mm a ZZZZ')}`
  }

  return `${start.toFormat(
    'MMM d, h:mm a ZZZZ'
  )} – ${end.toFormat('MMM d, h:mm a ZZZZ')}`
}

function getCalendarDates(event) {
  const start = easternDate(event.starts_at)

  const end = event.ends_at
    ? easternDate(event.ends_at)
    : event.all_day
      ? start.plus({ days: 1 })
      : start.plus({ hours: 1 })

  if (event.all_day) {
    return {
      start: start.toFormat('yyyyMMdd'),
      end: end.toFormat('yyyyMMdd'),
      allDay: true,
    }
  }

  return {
    start: start
      .toUTC()
      .toFormat("yyyyMMdd'T'HHmmss'Z'"),
    end: end
      .toUTC()
      .toFormat("yyyyMMdd'T'HHmmss'Z'"),
    allDay: false,
  }
}

// =========================================
// CALENDAR INTEGRATION
// =========================================

function getGoogleCalendarUrl(event) {
  const dates = getCalendarDates(event)

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${dates.start}/${dates.end}`,
    details: event.description || '',
    location: event.location || '',
    ctz: TIMEZONE,
  })

  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

function escapeCalendarText(value = '') {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
}

function foldCalendarLine(line) {
  const encoder = new TextEncoder()

  const parts = []

  let current = ''
  let byteLength = 0

  for (const character of line) {
    const characterLength =
      encoder.encode(character).length

    if (byteLength + characterLength > 75) {
      parts.push(current)
      current = ' '
      byteLength = 1
    }

    current += character
    byteLength += characterLength
  }

  parts.push(current)

  return parts.join('\r\n')
}

function downloadCalendarEvent(event) {
  const dates = getCalendarDates(event)

  const timestamp = DateTime.utc().toFormat(
    "yyyyMMdd'T'HHmmss'Z'"
  )

  const dateProperty = dates.allDay
    ? ';VALUE=DATE'
    : ''

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PDT Church//Church Events//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.id}@pdt-church`,
    `DTSTAMP:${timestamp}`,
    `DTSTART${dateProperty}:${dates.start}`,
    `DTEND${dateProperty}:${dates.end}`,
    `SUMMARY:${escapeCalendarText(event.title)}`,
    `DESCRIPTION:${escapeCalendarText(
      event.description || ''
    )}`,
    `LOCATION:${escapeCalendarText(
      event.location || ''
    )}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ]

  const calendar = lines
    .map(foldCalendarLine)
    .join('\r\n') + '\r\n'

  const blob = new Blob([calendar], {
    type: 'text/calendar;charset=utf-8',
  })

  const url = URL.createObjectURL(blob)

  const anchor = document.createElement('a')

  const filename = event.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)

  anchor.href = url
  anchor.download = `${filename || 'pdt-event'}.ics`

  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()

  window.setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 1000)
}

function getDirectionsUrl(location) {
  const params = new URLSearchParams({
    api: '1',
    destination: location,
  })

  return `https://www.google.com/maps/dir/?${params.toString()}`
}

// =========================================
// EVENT IMAGE
// =========================================

function EventImage({
  event,
  className = '',
  eager = false,
}) {
  const [failed, setFailed] = useState(false)

  const imageUrl = event.image_path
    ? getEventFlyerUrl(event.image_path)
    : null

  useEffect(() => {
    setFailed(false)
  }, [imageUrl])

  return (
    <div className={`public-event-image ${className}`}>

      {imageUrl && !failed ? (

        <img
          src={imageUrl}
          alt={`${event.title} event flyer`}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(true)}
        />

      ) : (

        <div className="public-event-image-fallback">

          <div className="public-event-fallback-glow" />

          <CalendarDays size={44} strokeWidth={1.2} />

          <span>P.D.T.</span>

          <p>Gather. Grow. Connect.</p>

        </div>

      )}

    </div>
  )
}

// =========================================
// DATE BADGE
// =========================================

function EventDateBadge({ event }) {
  const date = easternDate(event.starts_at)

  return (
    <div
      className="public-event-date-badge"
      aria-label={date.toFormat('MMMM d, yyyy')}
    >
      <span>{date.toFormat('MMM')}</span>
      <strong>{date.toFormat('dd')}</strong>
      <small>{date.toFormat('ccc')}</small>
    </div>
  )
}

// =========================================
// EVENT METADATA
// =========================================

function EventMetadata({ event }) {
  return (
    <div className="public-event-meta">

      <div>
        <CalendarDays size={17} />
        <span>{formatEventDate(event)}</span>
      </div>

      <div>
        <Clock3 size={17} />
        <span>{formatEventTime(event)}</span>
      </div>

      {event.location && (
        <div>
          <MapPin size={17} />
          <span>{event.location}</span>
        </div>
      )}

    </div>
  )
}

// =========================================
// FEATURED EVENTS
// =========================================

function FeaturedEvents({
  events,
  onSelect,
}) {
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    setActiveIndex(0)
  }, [events])

  if (!events.length) {
    return null
  }

  const safeIndex = Math.min(
    activeIndex,
    events.length - 1
  )

  const event = events[safeIndex]

  function previousEvent() {
    setActiveIndex((current) =>
      current <= 0
        ? events.length - 1
        : current - 1
    )
  }

  function nextEvent() {
    setActiveIndex((current) =>
      current >= events.length - 1
        ? 0
        : current + 1
    )
  }

  return (
    <section
      className="public-events-featured"
      aria-label="Featured events"
    >

      <div className="public-events-section-heading">

        <div>
          <span className="public-events-eyebrow">
            <Star size={14} />
            IN THE SPOTLIGHT
          </span>

          <h2>Featured Events</h2>

          <p>
            Special moments to experience together.
          </p>
        </div>

        {events.length > 1 && (
          <div className="public-featured-controls">

            <button
              type="button"
              className="public-events-icon-button"
              onClick={previousEvent}
              aria-label="Previous featured event"
            >
              <ChevronLeft size={20} />
            </button>

            <button
              type="button"
              className="public-events-icon-button"
              onClick={nextEvent}
              aria-label="Next featured event"
            >
              <ChevronRight size={20} />
            </button>

          </div>
        )}

      </div>

      <AnimatePresence mode="wait" initial={false}>

        <motion.article
          key={event.id}
          className="public-featured-card"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
        >

          <div className="public-featured-media">

            <EventImage
              event={event}
              className="public-featured-image"
              eager
            />

            <EventDateBadge event={event} />

          </div>

          <div className="public-featured-content">

            <div className="public-featured-label">
              <Star size={14} />
              Featured Event
            </div>

            <span className="public-event-category">
              {getEventCategoryLabel(event.category)}
            </span>

            <h3>{event.title}</h3>

            {event.description && (
              <p className="public-featured-description">
                {event.description}
              </p>
            )}

            <EventMetadata event={event} />

            <div className="public-featured-actions">

              <button
                type="button"
                className="public-events-primary-button"
                onClick={() => onSelect(event)}
              >
                Explore Event
                <ArrowRight size={17} />
              </button>

              <button
                type="button"
                className="public-events-secondary-button"
                onClick={() =>
                  downloadCalendarEvent(event)
                }
              >
                <CalendarPlus size={17} />
                Add to Calendar
              </button>

            </div>

          </div>

        </motion.article>

      </AnimatePresence>

      {events.length > 1 && (
        <div
          className="public-featured-pagination"
          aria-label="Select featured event"
        >

          {events.map((item, index) => (
            <button
              key={item.id}
              type="button"
              className={
                index === safeIndex
                  ? 'is-active'
                  : ''
              }
              aria-label={`Show ${item.title}`}
              aria-pressed={index === safeIndex}
              onClick={() => setActiveIndex(index)}
            />
          ))}

        </div>
      )}

    </section>
  )
}

// =========================================
// UPCOMING EVENT CARD
// =========================================

function PublicEventCard({
  event,
  onSelect,
}) {
  return (
    <motion.article
      className="public-event-card"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >

      <div className="public-event-card-media">

        <EventImage event={event} />

        <EventDateBadge event={event} />

        {event.is_featured && (
          <span className="public-event-featured-badge">
            <Star size={12} />
            Featured
          </span>
        )}

      </div>

      <div className="public-event-card-content">

        <span className="public-event-category">
          {getEventCategoryLabel(event.category)}
        </span>

        <h3>{event.title}</h3>

        <EventMetadata event={event} />

        {event.description && (
          <p className="public-event-description">
            {event.description}
          </p>
        )}

        <div className="public-event-card-actions">

          <button
            type="button"
            className="public-events-secondary-button"
            onClick={() => onSelect(event)}
          >
            View Details
            <ArrowRight size={16} />
          </button>

          <button
            type="button"
            className="public-events-icon-button"
            onClick={() =>
              downloadCalendarEvent(event)
            }
            aria-label={`Add ${event.title} to calendar`}
            title="Add to Calendar"
          >
            <CalendarPlus size={19} />
          </button>

        </div>

      </div>

    </motion.article>
  )
}

// =========================================
// EVENT DETAILS DIALOG
// =========================================

function EventDetails({
  event,
  onClose,
}) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) {
      return
    }

    const previousOverflow =
      document.body.style.overflow

    if (!dialog.open) {
      dialog.showModal()
    }

    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow =
        previousOverflow

      if (dialog.open) {
        dialog.close()
      }
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="public-event-dialog"
      aria-labelledby="public-event-dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(clickEvent) => {
        if (
          clickEvent.target === clickEvent.currentTarget
        ) {
          onClose()
        }
      }}
    >

      <div className="public-event-dialog-inner">

        <div className="public-event-dialog-header">

          <span className="public-events-eyebrow">
            P.D.T. CHURCH EVENTS
          </span>

          <button
            type="button"
            className="public-events-icon-button"
            onClick={onClose}
            aria-label="Close event details"
            autoFocus
          >
            <X size={22} />
          </button>

        </div>

        <EventImage
          event={event}
          className="public-event-dialog-image"
          eager
        />

        <div className="public-event-dialog-content">

          <span className="public-event-category">
            {getEventCategoryLabel(event.category)}
          </span>

          <h2 id="public-event-dialog-title">
            {event.title}
          </h2>

          <EventMetadata event={event} />

          {event.description && (
            <div className="public-event-dialog-description">

              <h3>About this event</h3>

              <p>{event.description}</p>

            </div>
          )}

          <div className="public-event-calendar-section">

            <h3>
              <CalendarPlus size={20} />
              Save the date
            </h3>

            <p>
              Add this event to your personal calendar.
            </p>

            <div className="public-event-calendar-actions">

              <a
                href={getGoogleCalendarUrl(event)}
                target="_blank"
                rel="noopener noreferrer"
                className="public-events-primary-button"
              >
                Google Calendar
                <ExternalLink size={16} />
              </a>

              <button
                type="button"
                className="public-events-secondary-button"
                onClick={() =>
                  downloadCalendarEvent(event)
                }
              >
                <Download size={17} />
                Apple / Outlook Calendar
              </button>

            </div>

            {!event.all_day && !event.ends_at && (
              <small className="public-event-calendar-note">
                An estimated one-hour duration is used
                for calendar entries because no ending
                time has been announced.
              </small>
            )}

          </div>

          {event.location && (
            <div className="public-event-directions">

              <a
                href={getDirectionsUrl(event.location)}
                target="_blank"
                rel="noopener noreferrer"
                className="public-events-secondary-button"
              >
                <MapPin size={17} />
                Get Directions
                <ArrowUpRightIcon />
              </a>

            </div>
          )}

        </div>

        <div className="public-event-dialog-footer">

          <button
            type="button"
            className="public-events-secondary-button"
            onClick={onClose}
          >
            Close
          </button>

        </div>

      </div>

    </dialog>
  )
}

function ArrowUpRightIcon() {
  return <ExternalLink size={15} />
}

// =========================================
// EMPTY STATE
// =========================================

function EventsEmptyState({
  category,
  onReset,
}) {
  const filtered = category !== 'all'

  return (
    <motion.div
      className="public-events-empty"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >

      <div className="public-events-empty-icon">
        <CalendarDays size={40} strokeWidth={1.4} />
      </div>

      <h3>
        {filtered
          ? 'No events in this category'
          : 'More moments are on the way.'}
      </h3>

      <p>
        {filtered
          ? 'Explore our other event categories to discover upcoming gatherings.'
          : 'Check back soon for upcoming church events, special services and opportunities to connect.'}
      </p>

      {filtered ? (

        <button
          type="button"
          className="public-events-secondary-button"
          onClick={onReset}
        >
          View All Events
          <ArrowRight size={17} />
        </button>

      ) : (

        <Link
          to="/visit"
          className="public-events-primary-button"
        >
          Explore Our Weekly Services
          <ArrowRight size={17} />
        </Link>

      )}

    </motion.div>
  )
}

// =========================================
// PUBLIC EVENTS PAGE
// =========================================

export default function Events() {
  const [events, setEvents] = useState([])
  const [featuredEvents, setFeaturedEvents] =
    useState([])

  const [category, setCategory] = useState('all')
  const [selectedEvent, setSelectedEvent] =
    useState(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [featuredError, setFeaturedError] =
    useState(false)

  const [revision, setRevision] = useState(0)

  // =========================================
  // LOAD PUBLISHED EVENTS
  // =========================================

  useEffect(() => {
    let active = true

    async function loadEvents() {
      setLoading(true)
      setError('')
      setFeaturedError(false)

      const results = await Promise.allSettled([
        getUpcomingEvents({
          limit: 100,
          category: 'all',
        }),
        getFeaturedEvents(),
      ])

      if (!active) {
        return
      }

      const upcomingResult = results[0]
      const featuredResult = results[1]

      if (upcomingResult.status === 'fulfilled') {
        setEvents(upcomingResult.value || [])
      } else {
        setEvents([])
        setError(
          'We were unable to load upcoming events. Please try again.'
        )
      }

      if (featuredResult.status === 'fulfilled') {
        setFeaturedEvents(
          featuredResult.value || []
        )
      } else {
        setFeaturedEvents([])
        setFeaturedError(true)
      }

      setLoading(false)
    }

    loadEvents()

    return () => {
      active = false
    }
  }, [revision])

  // =========================================
  // FILTER AND GROUP EVENTS
  // =========================================

  const filteredEvents = useMemo(() => {
    if (category === 'all') {
      return events
    }

    return events.filter(
      (event) => event.category === category
    )
  }, [events, category])

  const groupedEvents = useMemo(() => {
    const groups = new Map()

    filteredEvents.forEach((event) => {
      const date = easternDate(event.starts_at)

      const key = date.toFormat('yyyy-MM')

      if (!groups.has(key)) {
        groups.set(key, {
          key,
          label: date.toFormat('MMMM yyyy'),
          events: [],
        })
      }

      groups.get(key).events.push(event)
    })

    return Array.from(groups.values())
  }, [filteredEvents])

  function refreshEvents() {
    setRevision((current) => current + 1)
  }

  function scrollToEvents() {
    document
      .getElementById('upcoming-events')
      ?.scrollIntoView({
        behavior: window.matchMedia(
          '(prefers-reduced-motion: reduce)'
        ).matches
          ? 'auto'
          : 'smooth',
        block: 'start',
      })
  }

  return (
    <main className="public-events-page">

      {/* BACK NAVIGATION */}

      <Link
        to="/"
        className="public-events-back"
      >
        <ArrowLeft size={17} />
        Back to Home
      </Link>

      {/* CINEMATIC HERO */}

      <motion.section
        className="public-events-hero"
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >

        <div
          className="public-events-hero-background"
          aria-hidden="true"
        />

        <div
          className="public-events-hero-overlay"
          aria-hidden="true"
        />

        <div className="public-events-hero-content">

          <span className="public-events-eyebrow">
            LIFE AT P.D.T.
          </span>

          <h1>
            More than moments.
            <span> Memories together.</span>
          </h1>

          <p>
            Discover opportunities to worship, grow,
            serve and experience community. There is
            always a place for you here.
          </p>

          <div className="public-events-hero-actions">

            <button
              type="button"
              className="public-events-primary-button"
              onClick={scrollToEvents}
            >
              <CalendarDays size={18} />
              Explore Upcoming Events
              <ArrowRight size={17} />
            </button>

            <Link
              to="/visit"
              className="public-events-secondary-button"
            >
              Plan a Visit
            </Link>

          </div>

        </div>

        <div className="public-events-hero-caption">

          <span>FAITH</span>
          <span className="public-events-caption-dot" />

          <span>FELLOWSHIP</span>
          <span className="public-events-caption-dot" />

          <span>COMMUNITY</span>

        </div>

      </motion.section>

      {/* FEATURED EVENTS */}

      {!loading && featuredEvents.length > 0 && (
        <FeaturedEvents
          events={featuredEvents}
          onSelect={setSelectedEvent}
        />
      )}

      {!loading && featuredError && (
        <div
          className="public-events-error"
          role="status"
        >
          <AlertCircle size={18} />

          <span>
            Featured events are temporarily unavailable.
          </span>

          <button
            type="button"
            onClick={refreshEvents}
            className="public-events-icon-button"
            aria-label="Retry loading featured events"
          >
            <RefreshCw size={17} />
          </button>
        </div>
      )}

      {/* UPCOMING EVENTS */}

      <section
        id="upcoming-events"
        className="public-events-upcoming"
        aria-labelledby="upcoming-events-heading"
      >

        <div className="public-events-section-heading">

          <div>

            <span className="public-events-eyebrow">
              <CalendarDays size={15} />
              MARK YOUR CALENDAR
            </span>

            <h2 id="upcoming-events-heading">
              Upcoming Events
            </h2>

            <p>
              Find your next opportunity to connect
              with the P.D.T. family.
            </p>

          </div>

          {!loading && !error && (
            <div className="public-events-count">
              {filteredEvents.length}
              {' '}
              {filteredEvents.length === 1
                ? 'Event'
                : 'Events'}
            </div>
          )}

        </div>

        {/* CATEGORY FILTERS */}

        <div
          className="public-events-filters"
          role="group"
          aria-label="Filter events by category"
        >

          {categories.map((item) => (
            <button
              key={item.value}
              type="button"
              className={`public-events-filter ${
                category === item.value
                  ? 'is-active'
                  : ''
              }`}
              aria-pressed={
                category === item.value
              }
              onClick={() =>
                setCategory(item.value)
              }
            >
              {item.label}
            </button>
          ))}

        </div>

        {/* LOADING */}

        {loading && (
          <div
            className="public-events-loading"
            role="status"
          >

            <LoaderCircle
              size={32}
              className="public-events-spinner"
            />

            <p>Discovering upcoming events...</p>

          </div>
        )}

        {/* ERROR */}

        {!loading && error && (
          <div
            className="public-events-error-state"
            role="alert"
          >

            <AlertCircle size={34} />

            <h3>Something went wrong.</h3>

            <p>{error}</p>

            <button
              type="button"
              className="public-events-secondary-button"
              onClick={refreshEvents}
            >
              <RefreshCw size={17} />
              Try Again
            </button>

          </div>
        )}

        {/* EMPTY STATE */}

        {!loading &&
          !error &&
          filteredEvents.length === 0 && (
            <EventsEmptyState
              category={category}
              onReset={() => setCategory('all')}
            />
          )}

        {/* EVENTS GROUPED BY MONTH */}

        {!loading &&
          !error &&
          groupedEvents.length > 0 && (

            <div className="public-events-months">

              {groupedEvents.map((group) => (

                <section
                  key={group.key}
                  className="public-events-month"
                >

                  <div className="public-events-month-heading">

                    <h3>{group.label}</h3>

                    <span />

                    <small>
                      {group.events.length}
                      {' '}
                      {group.events.length === 1
                        ? 'event'
                        : 'events'}
                    </small>

                  </div>

                  <div className="public-events-grid">

                    <AnimatePresence initial={false}>

                      {group.events.map((event) => (
                        <PublicEventCard
                          key={event.id}
                          event={event}
                          onSelect={setSelectedEvent}
                        />
                      ))}

                    </AnimatePresence>

                  </div>

                </section>

              ))}

            </div>

          )}

      </section>

      {/* WEEKLY WORSHIP INVITATION */}

      <motion.section
        className="public-events-worship"
        initial={{ opacity: 0, y: 15 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
      >

        <div className="public-events-worship-icon">
          <CalendarDays size={32} strokeWidth={1.4} />
        </div>

        <div className="public-events-worship-content">

          <span className="public-events-eyebrow">
            EVERY WEEK, A NEW OPPORTUNITY
          </span>

          <h2>
            Sundays are better together.
          </h2>

          <p>
            Join us for Sunday morning worship
            at 11:15 AM. Explore our weekly service
            schedule and discover what to expect
            when you visit P.D.T.
          </p>

        </div>

        <Link
          to="/visit"
          className="public-events-primary-button"
        >
          View Service Schedule
          <ArrowRight size={17} />
        </Link>

      </motion.section>

      {/* CONTEXTUAL NAVIGATION */}

      <section className="public-events-context">

        <div className="public-events-section-heading">

          <div>

            <span className="public-events-eyebrow">
              YOUR NEXT STEP
            </span>

            <h2>There's more for you here.</h2>

            <p>
              Continue exploring life at P.D.T.
            </p>

          </div>

        </div>

        <div className="public-events-context-grid">

          {contextualLinks.map((item) => {
            const Icon = item.icon

            return (
              <Link
                key={item.path}
                to={item.path}
                className="public-events-context-card"
              >

                <div className="public-events-context-icon">
                  <Icon size={23} />
                </div>

                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>

                <ArrowRight
                  size={18}
                  className="public-events-context-arrow"
                />

              </Link>
            )
          })}

        </div>

      </section>

      {/* FOOTER */}

      <footer className="public-events-footer">

        <span>
          GREATER PRAISE AND DELIVERANCE TABERNACLE
        </span>

        <span>
          A place to belong.
        </span>

      </footer>

      {/* EVENT DETAILS */}

      {selectedEvent && (
        <EventDetails
          key={selectedEvent.id}
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
        />
      )}

    </main>
  )
}
