
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from 'motion/react'

import {
  ArrowLeft,
  ArrowUpRight,
  MapPin,
  CalendarDays,
  CalendarPlus,
  Navigation,
  Clock,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  X,
  Maximize2,
  Sparkles,
  Users,
  BookOpen,
  HeartHandshake,
  Pause,
  Play,
} from 'lucide-react'

import {
  churchInfo,
  churchAddress,
  churchMaps,
} from '../data/churchInfo'

import {
  visitImages,
  visitHeroImages,
} from '../data/visitImages'

import '../styles/visit.css'

const days = [
  { id: 0, label: 'Sunday', short: 'Sun' },
  { id: 2, label: 'Tuesday', short: 'Tue' },
  { id: 3, label: 'Wednesday', short: 'Wed' },
  { id: 4, label: 'Thursday', short: 'Thu' },
]

const timezone = churchInfo.timezone

const easternFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: timezone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

function getEasternParts(date) {
  return Object.fromEntries(
    easternFormatter
      .formatToParts(date)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, Number(part.value)])
  )
}

function easternToDate(year, month, day, hour, minute) {
  const target = Date.UTC(
    year, month - 1, day, hour, minute
  )

  let timestamp = target

  for (let i = 0; i < 3; i++) {
    const parts = getEasternParts(new Date(timestamp))

    const represented = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second
    )

    timestamp += target - represented
  }

  return new Date(timestamp)
}

function getNextOccurrence(service, now = new Date()) {
  const eastern = getEasternParts(now)
  const [hour, minute] = service.time.split(':').map(Number)

  for (let offset = 0; offset < 40; offset++) {
    const candidate = new Date(
      Date.UTC(
        eastern.year,
        eastern.month - 1,
        eastern.day + offset
      )
    )

    if (candidate.getUTCDay() !== service.day) continue

    const day = candidate.getUTCDate()
    const occurrence = Math.ceil(day / 7)

    if (
      service.occurrence &&
      occurrence !== service.occurrence
    ) continue

    const result = easternToDate(
      candidate.getUTCFullYear(),
      candidate.getUTCMonth() + 1,
      day,
      hour,
      minute
    )

    if (result > now) return result
  }

  return null
}

function formatTime(time) {
  const [hour, minute] = time.split(':').map(Number)

  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`
}

function formatDate(date) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(date)
}

function getCountdown(target, now) {
  const seconds = Math.max(
    0,
    Math.floor((target - now) / 1000)
  )

  return [
    { label: 'Days', value: Math.floor(seconds / 86400) },
    { label: 'Hours', value: Math.floor(seconds / 3600) % 24 },
    { label: 'Minutes', value: Math.floor(seconds / 60) % 60 },
    { label: 'Seconds', value: seconds % 60 },
  ]
}

function escapeCalendar(value) {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

function calendarDate(date) {
  return date.toISOString().replace(/[-:]|\.\d{3}/g, '')
}

function downloadCalendar(service) {
  const start = getNextOccurrence(service)

  if (!start) return

  const content = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PDT//Church Visit//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${service.id}-${start.getTime()}@pdt`,
    `DTSTAMP:${calendarDate(new Date())}`,
    `DTSTART:${calendarDate(start)}`,
    `SUMMARY:${escapeCalendar(service.title + ' at P.D.T.')}`,
    `LOCATION:${escapeCalendar(churchAddress)}`,
    `DESCRIPTION:${escapeCalendar(service.description || churchInfo.fullName)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n') + '\r\n'

  const blob = new Blob([content], {
    type: 'text/calendar;charset=utf-8',
  })

  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')

  anchor.href = url
  anchor.download = `${service.id}.ics`

  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()

  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const morningWorship = churchInfo.schedule.find(
  (service) => service.id === 'morning-worship'
)

const exploreOptions = [
  {
    title: 'Meet Our Leaders',
    description: 'Meet the heart behind P.D.T.',
    path: '/leaders',
    icon: Users,
  },
  {
    title: 'What We Believe',
    description: 'Discover the foundation of our faith.',
    path: '/what-we-believe',
    icon: BookOpen,
  },
  {
    title: 'Request Prayer',
    description: 'Let us stand in faith with you.',
    path: '/prayer',
    icon: HeartHandshake,
  },
]

export default function PlanVisit() {
  const reduceMotion = useReducedMotion()

  const [heroIndex, setHeroIndex] = useState(0)
  const [slideshowPaused, setSlideshowPaused] = useState(false)
  const [selectedDay, setSelectedDay] = useState(0)
  const [now, setNow] = useState(() => new Date())
  const [galleryIndex, setGalleryIndex] = useState(null)
  const [copied, setCopied] = useState(false)
  const [mapLoaded, setMapLoaded] = useState(false)

  const galleryRef = useRef(null)
  const touchStart = useRef(null)
  const copyTimer = useRef(null)

  const nextWorship = getNextOccurrence(morningWorship, now)
  const countdown = getCountdown(nextWorship, now)

  const selectedServices = churchInfo.schedule.filter(
    (service) => service.day === selectedDay
  )

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date())
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (reduceMotion || slideshowPaused) return

    const interval = setInterval(() => {
      setHeroIndex(
        (previous) => (previous + 1) % visitHeroImages.length
      )
    }, 6500)

    return () => clearInterval(interval)
  }, [reduceMotion, slideshowPaused])

  useEffect(() => {
    return () => clearTimeout(copyTimer.current)
  }, [])

  useEffect(() => {
    const dialog = galleryRef.current

    if (galleryIndex !== null && !dialog.open) {
      dialog.showModal()
    }

    if (galleryIndex === null && dialog.open) {
      dialog.close()
    }
  }, [galleryIndex])

  function changeGallery(direction) {
    setGalleryIndex((previous) => {
      if (previous === null) return null

      return (
        previous + direction + visitImages.length
      ) % visitImages.length
    })
  }

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(churchAddress)

      setCopied(true)
      clearTimeout(copyTimer.current)

      copyTimer.current = setTimeout(() => {
        setCopied(false)
      }, 2500)
    } catch {
      setCopied(false)
    }
  }

  function scrollToSchedule() {
    document.getElementById('visit-schedule')?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  return (
    <main className="visit-page">

      <Link to="/" className="visit-back">
        <ArrowLeft size={16} />
        Back to Home
      </Link>

      {/* CINEMATIC HERO */}

      <section className="visit-hero">
        <AnimatePresence initial={false}>
          <motion.img
            key={visitHeroImages[heroIndex].id}
            src={visitHeroImages[heroIndex].src}
            alt=""
            className="visit-hero-image"
            initial={{ opacity: 0, scale: 1 }}
            animate={{
              opacity: 1,
              scale: reduceMotion ? 1 : 1.07,
            }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: reduceMotion ? 0 : 1.2 },
              scale: { duration: 7, ease: 'linear' },
            }}
          />
        </AnimatePresence>

        <div className="visit-hero-overlay" />

        <motion.div
          className="visit-hero-content"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <span className="visit-eyebrow">
            YOUR JOURNEY STARTS HERE
          </span>

          <h1>
            Your first Sunday.
            <span>Your new beginning.</span>
          </h1>

          <p>
            Discover a place to worship, connect,
            grow and experience the presence of God.
            We would love to welcome you to P.D.T.
          </p>

          <div className="visit-actions">
            <button
              type="button"
              className="visit-button visit-button-primary"
              onClick={scrollToSchedule}
            >
              <CalendarDays size={18} />
              Explore Service Times
            </button>

            <a
              href={churchMaps.google}
              target="_blank"
              rel="noopener noreferrer"
              className="visit-button visit-button-secondary"
            >
              <Navigation size={18} />
              Get Directions
            </a>
          </div>
        </motion.div>

        <div className="visit-hero-controls">
          {visitHeroImages.map((image, index) => (
            <button
              key={image.id}
              type="button"
              className={`visit-hero-dot ${
                index === heroIndex ? 'active' : ''
              }`}
              aria-label={`Show worship photo ${index + 1}`}
              aria-pressed={index === heroIndex}
              onClick={() => setHeroIndex(index)}
            />
          ))}

          {!reduceMotion && (
            <button
              type="button"
              className="visit-slideshow-toggle"
              aria-label={
                slideshowPaused
                  ? 'Play slideshow'
                  : 'Pause slideshow'
              }
              onClick={() => setSlideshowPaused(!slideshowPaused)}
            >
              {slideshowPaused
                ? <Play size={15} />
                : <Pause size={15} />}
            </button>
          )}
        </div>
      </section>

      {/* LIVE COUNTDOWN */}

      <section className="visit-countdown glass-panel">
        <div className="visit-countdown-info">
          <span className="visit-eyebrow">
            <span className="visit-live-dot" />
            YOUR NEXT SUNDAY
          </span>

          <h2>See you at worship.</h2>

          <p>
            {formatDate(nextWorship)} · 11:15 AM ET
          </p>

          <button
            type="button"
            className="visit-text-button"
            onClick={() => downloadCalendar(morningWorship)}
          >
            <CalendarPlus size={17} />
            Add to my calendar
          </button>
        </div>

        <div
          className="visit-countdown-grid"
          aria-label="Countdown to Sunday worship"
        >
          {countdown.map((unit) => (
            <div className="visit-countdown-unit" key={unit.label}>
              <strong>
                {String(unit.value).padStart(2, '0')}
              </strong>
              <span>{unit.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* SERVICE SCHEDULE */}

      <section
        id="visit-schedule"
        className="visit-section glass-panel"
      >
        <div className="visit-section-heading">
          <span className="visit-eyebrow">
            <Clock size={15} />
            OUR WEEK TOGETHER
          </span>

          <h2>Find your moment.</h2>

          <p>
            Explore our weekly worship, prayer and fellowship
            experiences.
          </p>
        </div>

        <div className="visit-day-selector">
          {days.map((day) => (
            <button
              key={day.id}
              type="button"
              className={`visit-day-button ${
                selectedDay === day.id ? 'active' : ''
              }`}
              aria-pressed={selectedDay === day.id}
              onClick={() => setSelectedDay(day.id)}
            >
              <span className="visit-day-full">{day.label}</span>
              <span className="visit-day-short">{day.short}</span>
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={selectedDay}
            className="visit-service-list"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {selectedServices.map((service) => (
              <article
                key={service.id}
                className={`visit-service ${
                  service.featured ? 'featured' : ''
                }`}
              >
                <div className="visit-service-time">
                  <Clock size={17} />
                  <strong>{formatTime(service.time)}</strong>
                </div>

                <div className="visit-service-info">
                  {service.featured && (
                    <span className="visit-service-label">
                      SUNDAY WORSHIP
                    </span>
                  )}

                  <h3>{service.title}</h3>

                  {service.description && (
                    <p>{service.description}</p>
                  )}

                  {service.occurrence === 3 && (
                    <p>Every third Sunday of the month</p>
                  )}
                </div>

                <button
                  type="button"
                  className="visit-icon-button"
                  aria-label={`Add ${service.title} to calendar`}
                  title="Add to calendar"
                  onClick={() => downloadCalendar(service)}
                >
                  <CalendarPlus size={21} />
                </button>
              </article>
            ))}
          </motion.div>
        </AnimatePresence>

        <p className="visit-schedule-note">
          All service times are Eastern Time.
        </p>
      </section>

      {/* WORSHIP GALLERY */}

      <section className="visit-gallery-section">
        <div className="visit-section-heading">
          <span className="visit-eyebrow">
            THE EXPERIENCE
          </span>

          <h2>A glimpse of life at P.D.T.</h2>

          <p>
            A place to worship. A place to grow.
            A place to belong.
          </p>
        </div>

        <div className="visit-gallery-grid">
          {visitImages.map((image, index) => (
            <motion.button
              key={image.id}
              type="button"
              className={`visit-gallery-item gallery-item-${index + 1}`}
              onClick={() => setGalleryIndex(index)}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              aria-label={`Enlarge ${image.alt}`}
            >
              <img
                src={image.src}
                alt={image.alt}
                loading="lazy"
              />

              <span className="visit-gallery-expand">
                <Maximize2 size={18} />
              </span>
            </motion.button>
          ))}
        </div>
      </section>

      {/* LOCATION AND DIRECTIONS */}

      <section className="visit-section glass-panel">
        <div className="visit-section-heading">
          <span className="visit-eyebrow">
            <MapPin size={16} />
            FIND YOUR WAY HOME
          </span>

          <h2>We'll meet you here.</h2>
        </div>

        <div className="visit-location-grid">
          <div className="visit-location-info">
            <div className="visit-location-icon">
              <MapPin size={30} />
            </div>

            <h3>{churchInfo.fullName}</h3>

            <address>
              {churchInfo.address.street}
              <br />
              {churchInfo.address.city}, {churchInfo.address.state}{' '}
              {churchInfo.address.zip}
            </address>

            <button
              type="button"
              className="visit-text-button"
              onClick={copyAddress}
            >
              {copied ? <Check size={17} /> : <Copy size={17} />}
              {copied ? 'Address copied' : 'Copy address'}
            </button>

            <div className="visit-map-actions">
              <a
                href={churchMaps.google}
                target="_blank"
                rel="noopener noreferrer"
                className="visit-button visit-button-primary"
              >
                <Navigation size={17} />
                Google Maps
                <ArrowUpRight size={15} />
              </a>

              <a
                href={churchMaps.apple}
                target="_blank"
                rel="noopener noreferrer"
                className="visit-button visit-button-secondary"
              >
                <Navigation size={17} />
                Apple Maps
                <ArrowUpRight size={15} />
              </a>
            </div>
          </div>

          <div className="visit-map">
            {mapLoaded ? (
              <iframe
                src={churchMaps.embed}
                title="Map of Greater P.D.T."
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="visit-map-placeholder">
                <MapPin size={38} />
                <h3>Explore our location</h3>
                <p>Capitol Heights, Maryland</p>

                <button
                  type="button"
                  className="visit-button visit-button-primary"
                  onClick={() => setMapLoaded(true)}
                >
                  Load Interactive Map
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CONTEXTUAL NAVIGATION */}

      <section className="visit-section glass-panel">
        <div className="visit-section-heading">
          <span className="visit-eyebrow">
            <Sparkles size={17} />
            MAKE YOURSELF AT HOME
          </span>

          <h2>Let's get to know each other.</h2>

          <p>
            Discover more about our church before your visit.
          </p>
        </div>

        <div className="visit-explore-grid">
          {exploreOptions.map((option) => {
            const Icon = option.icon

            return (
              <Link
                key={option.path}
                to={option.path}
                className="visit-explore-card"
              >
                <Icon size={25} />

                <h3>{option.title}</h3>
                <p>{option.description}</p>

                <ArrowUpRight
                  size={17}
                  className="visit-explore-arrow"
                />
              </Link>
            )
          })}
        </div>
      </section>

      <footer className="visit-footer">
        FAITH · COMMUNITY · PURPOSE
      </footer>

      {/* FULLSCREEN IMAGE GALLERY */}

      <dialog
        ref={galleryRef}
        className="visit-lightbox"
        onClose={() => setGalleryIndex(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setGalleryIndex(null)
          }
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft') changeGallery(-1)
          if (event.key === 'ArrowRight') changeGallery(1)
        }}
      >
        {galleryIndex !== null && (
          <div
            className="visit-lightbox-content"
            onTouchStart={(event) => {
              touchStart.current = event.touches[0].clientX
            }}
            onTouchEnd={(event) => {
              if (touchStart.current === null) return

              const distance =
                touchStart.current -
                event.changedTouches[0].clientX

              if (distance > 50) changeGallery(1)
              if (distance < -50) changeGallery(-1)

              touchStart.current = null
            }}
          >
            <button
              type="button"
              className="visit-lightbox-close"
              aria-label="Close gallery"
              onClick={() => setGalleryIndex(null)}
            >
              <X size={25} />
            </button>

            <img
              src={visitImages[galleryIndex].src}
              alt={visitImages[galleryIndex].alt}
            />

            <div className="visit-lightbox-navigation">
              <button
                type="button"
                aria-label="Previous image"
                onClick={() => changeGallery(-1)}
              >
                <ChevronLeft size={25} />
              </button>

              <span>
                {galleryIndex + 1} / {visitImages.length}
              </span>

              <button
                type="button"
                aria-label="Next image"
                onClick={() => changeGallery(1)}
              >
                <ChevronRight size={25} />
              </button>
            </div>
          </div>
        )}
      </dialog>
    </main>
  )
}
