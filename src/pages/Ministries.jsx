
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Compass,
  Check,
  X,
  Users,
  HeartHandshake,
  Sparkles,
  MapPin,
  BookOpen,
  CalendarDays,
  UserRound,
} from 'lucide-react'

import {
  ministries,
  ministryCategories,
  ministryInterests,
  getMinistryCategoryLabel,
  getRecommendedMinistries,
} from '../data/ministries'

import MinistryRegistration from '../components/ministries/MinistryRegistration'

import '../styles/ministries.css'

const nextSteps = [
  {
    title: 'Plan a Visit',
    description: 'Experience P.D.T. in person.',
    path: '/visit',
    icon: MapPin,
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

const reveal = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5 },
  },
}

function MinistryCard({
  ministry,
  selected,
  onExplore,
  onSelect,
}) {
  const Icon = ministry.icon

  return (
    <motion.article
      layout
      variants={reveal}
      initial="hidden"
      animate="visible"
      exit={{ opacity: 0, scale: 0.96 }}
      className={`ministry-card ${
        selected ? 'ministry-card-selected' : ''
      }`}
    >
      {ministry.image && (
        <div className="ministry-card-image">
          <img
            src={ministry.image}
            alt={ministry.name}
            loading="lazy"
          />
        </div>
      )}

      <div className="ministry-card-top">
        <div className="ministry-card-icon">
          <Icon size={26} strokeWidth={1.6} />
        </div>

        <button
          type="button"
          className={`ministry-select-button ${
            selected ? 'selected' : ''
          }`}
          onClick={() => onSelect(ministry.id)}
          aria-pressed={selected}
          aria-label={
            selected
              ? `Remove ${ministry.name}`
              : `Select ${ministry.name}`
          }
        >
          {selected ? <Check size={17} /> : <span>+</span>}
        </button>
      </div>

      <span className="ministry-card-category">
        {getMinistryCategoryLabel(ministry.category)}
      </span>

      <h3>{ministry.name}</h3>

      <p className="ministry-card-tagline">
        {ministry.tagline}
      </p>

      <p className="ministry-card-description">
        {ministry.description}
      </p>

      <button
        type="button"
        className="ministry-explore-button"
        onClick={() => onExplore(ministry)}
      >
        Explore Ministry
        <ArrowUpRight size={17} />
      </button>
    </motion.article>
  )
}

function MinistryDetails({
  ministry,
  selected,
  onClose,
  onSelect,
}) {
  const dialogRef = useRef(null)
  const Icon = ministry.icon

  useEffect(() => {
    const dialog = dialogRef.current

    dialog?.showModal()

    return () => {
      dialog?.close()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="ministry-dialog"
      aria-labelledby="ministry-dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <motion.div
        className="ministry-dialog-content"
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25 }}
      >
        <button
          type="button"
          className="ministry-dialog-close"
          onClick={onClose}
          aria-label="Close ministry details"
          autoFocus
        >
          <X size={21} />
        </button>

        {ministry.image && (
          <div className="ministry-dialog-image">
            <img
              src={ministry.image}
              alt={ministry.name}
            />
          </div>
        )}

        <div className="ministry-dialog-icon">
          <Icon size={36} strokeWidth={1.5} />
        </div>

        <span className="ministries-eyebrow">
          {getMinistryCategoryLabel(ministry.category)}
        </span>

        <h2 id="ministry-dialog-title">
          {ministry.name}
        </h2>

        <p className="ministry-dialog-tagline">
          {ministry.tagline}
        </p>

        <p className="ministry-dialog-description">
          {ministry.description}
        </p>

        {ministry.leader && (
          <div className="ministry-dialog-info">
            <UserRound size={20} />
            <div>
              <span>Ministry Leader</span>
              <strong>{ministry.leader}</strong>
            </div>
          </div>
        )}

        {ministry.schedule && (
          <div className="ministry-dialog-info">
            <CalendarDays size={20} />
            <div>
              <span>Meeting Schedule</span>
              <strong>{ministry.schedule}</strong>
            </div>
          </div>
        )}

        <div className="ministry-dialog-note">
          <HeartHandshake size={22} />

          <p>
            Every gift matters. Discover how you can
            connect, grow and serve at P.D.T.
          </p>
        </div>

        <button
          type="button"
          className="ministries-primary-button"
          onClick={() => {
            onSelect(ministry.id)
            onClose()
          }}
        >
          {selected ? (
            <>
              <Check size={19} />
              Remove from My Ministries
            </>
          ) : (
            <>
              I'm Interested
              <ArrowRight size={19} />
            </>
          )}
        </button>
      </motion.div>
    </dialog>
  )
}

export default function Ministries() {
  const [category, setCategory] = useState('all')
  const [activeMinistry, setActiveMinistry] = useState(null)
  const [selectedMinistries, setSelectedMinistries] =
    useState([])
  const [selectedInterests, setSelectedInterests] =
    useState([])

  const visibleMinistries =
    category === 'all'
      ? ministries
      : ministries.filter(
          (ministry) => ministry.category === category
        )

  const recommendations =
    getRecommendedMinistries(selectedInterests)

  const chosenMinistries = ministries.filter((ministry) =>
    selectedMinistries.includes(ministry.id)
  )

  function toggleMinistry(id) {
    setSelectedMinistries((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    )
  }

  function toggleInterest(id) {
    setSelectedInterests((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    )
  }

  function scrollToSection(id) {
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches

    document.getElementById(id)?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  return (
    <main className="ministries-page">
      <Link to="/" className="ministries-back-link">
        <ArrowLeft size={17} />
        Back to Home
      </Link>

      {/* CINEMATIC HERO */}

      <motion.section
        className="ministries-hero"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65 }}
      >
        <div
          className="ministries-hero-image"
          aria-hidden="true"
        />

        <div
          className="ministries-hero-overlay"
          aria-hidden="true"
        />

        <div className="ministries-hero-content">
          <div className="ministries-hero-icon">
            <Users size={28} strokeWidth={1.5} />
          </div>

          <span className="ministries-eyebrow">
            LIFE TOGETHER AT P.D.T.
          </span>

          <h1>
            Find your people.
            <span>Discover your purpose.</span>
          </h1>

          <p>
            There is a place for your gifts, your passion
            and your purpose. Discover opportunities to
            grow, serve and belong.
          </p>

          <div className="ministries-hero-actions">
            <button
              type="button"
              className="ministries-primary-button"
              onClick={() =>
                scrollToSection('ministry-directory')
              }
            >
              Explore Ministries
              <ArrowRight size={18} />
            </button>

            <button
              type="button"
              className="ministries-secondary-button"
              onClick={() =>
                scrollToSection('find-your-place')
              }
            >
              <Compass size={19} />
              Find My Place
            </button>
          </div>

          <div className="ministries-hero-stats">
            <div>
              <strong>{ministries.length}</strong>
              <span>Ministries</span>
            </div>

            <div>
              <strong>One</strong>
              <span>Church Family</span>
            </div>

            <div>
              <strong>Many</strong>
              <span>Ways to Serve</span>
            </div>
          </div>
        </div>
      </motion.section>

      {/* SCRIPTURE */}

      <motion.section
        className="ministries-scripture"
        variants={reveal}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
      >
        <Sparkles size={23} strokeWidth={1.5} />

        <blockquote>
          “For as we have many members in one body,
          and all members have not the same office.”
        </blockquote>

        <span>Romans 12:4 · KJV</span>
      </motion.section>

      {/* MINISTRY DIRECTORY */}

      <section
        id="ministry-directory"
        className="ministries-directory"
      >
        <div className="ministries-section-heading">
          <div>
            <span className="ministries-eyebrow">
              EXPLORE OUR MINISTRIES
            </span>

            <h2>Made for more.</h2>

            <p>
              Find meaningful ways to connect with God,
              with others and with your purpose.
            </p>
          </div>

          <span
            className="ministries-result-count"
            aria-live="polite"
          >
            {visibleMinistries.length}{' '}
            {visibleMinistries.length === 1
              ? 'ministry'
              : 'ministries'}
          </span>
        </div>

        <div
          className="ministries-filters"
          aria-label="Filter ministries"
        >
          {ministryCategories.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`ministries-filter ${
                category === item.id ? 'active' : ''
              }`}
              aria-pressed={category === item.id}
              onClick={() => setCategory(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <motion.div
          layout
          className="ministries-grid"
        >
          <AnimatePresence mode="popLayout">
            {visibleMinistries.map((ministry) => (
              <MinistryCard
                key={ministry.id}
                ministry={ministry}
                selected={selectedMinistries.includes(
                  ministry.id
                )}
                onExplore={setActiveMinistry}
                onSelect={toggleMinistry}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      </section>

      {/* FIND YOUR PLACE */}

      <motion.section
        id="find-your-place"
        className="ministries-discovery"
        variants={reveal}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.1 }}
      >
        <div className="ministries-discovery-header">
          <div className="ministries-discovery-icon">
            <Compass size={32} strokeWidth={1.5} />
          </div>

          <span className="ministries-eyebrow">
            YOUR PERSONAL MINISTRY DISCOVERY
          </span>

          <h2>What speaks to your heart?</h2>

          <p>
            Not sure where to start? Select the things
            you're passionate about and discover ministries
            that may be a good fit for you.
          </p>
        </div>

        <div className="ministries-interest-grid">
          {ministryInterests.map((interest) => {
            const Icon = interest.icon
            const isSelected =
              selectedInterests.includes(interest.id)

            return (
              <motion.button
                key={interest.id}
                type="button"
                whileTap={{ scale: 0.97 }}
                className={`ministries-interest ${
                  isSelected ? 'selected' : ''
                }`}
                aria-pressed={isSelected}
                onClick={() => toggleInterest(interest.id)}
              >
                <Icon size={19} strokeWidth={1.6} />

                <span>{interest.label}</span>

                {isSelected && (
                  <Check
                    size={16}
                    className="ministries-interest-check"
                  />
                )}
              </motion.button>
            )
          })}
        </div>

        <AnimatePresence mode="wait">
          {selectedInterests.length > 0 ? (
            <motion.div
              key="recommendations"
              className="ministries-recommendations"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <div className="ministries-recommendation-header">
                <div>
                  <span className="ministries-eyebrow">
                    DISCOVER YOUR POSSIBILITIES
                  </span>

                  <h3>Your ministry matches</h3>
                </div>

                <button
                  type="button"
                  className="ministries-text-button"
                  onClick={() => setSelectedInterests([])}
                >
                  Start over
                </button>
              </div>

              <div
                className="ministries-recommendation-list"
                aria-live="polite"
              >
                {recommendations
                  .slice(0, 4)
                  .map((ministry) => {
                    const Icon = ministry.icon

                    return (
                      <div
                        key={ministry.id}
                        className="ministries-match"
                      >
                        <div className="ministries-match-icon">
                          <Icon size={24} strokeWidth={1.6} />
                        </div>

                        <div className="ministries-match-content">
                          <h4>{ministry.name}</h4>

                          <p>
                            {ministry.matchScore} matching{' '}
                            {ministry.matchScore === 1
                              ? 'interest'
                              : 'interests'}
                          </p>
                        </div>

                        <button
                          type="button"
                          className="ministries-match-button"
                          onClick={() =>
                            setActiveMinistry(ministry)
                          }
                          aria-label={`Explore ${ministry.name}`}
                        >
                          <ArrowUpRight size={20} />
                        </button>
                      </div>
                    )
                  })}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              className="ministries-discovery-empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Sparkles size={26} strokeWidth={1.4} />

              <p>
                Your journey starts with what you love.
              </p>

              <span>
                Select one or more interests to get started.
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      {/* SELECTED MINISTRIES */}

      <AnimatePresence>
        {chosenMinistries.length > 0 && (
          <motion.section
            id="my-ministries"
            className="ministries-selection-panel"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
          >
            <div className="ministries-section-heading">
              <div>
                <span className="ministries-eyebrow">
                  TAKE THE NEXT STEP
                </span>

                <h2>My Ministries</h2>

                <p>
                  Your personal list of ministries
                  you're interested in exploring.
                </p>
              </div>

              <button
                type="button"
                className="ministries-text-button"
                onClick={() => setSelectedMinistries([])}
              >
                Clear all
              </button>
            </div>

            <div className="ministries-selected-list">
              {chosenMinistries.map((ministry) => {
                const Icon = ministry.icon

                return (
                  <div
                    key={ministry.id}
                    className="ministries-selected-item"
                  >
                    <Icon size={19} />

                    <span>{ministry.name}</span>

                    <button
                      type="button"
                      aria-label={`Remove ${ministry.name}`}
                      onClick={() =>
                        toggleMinistry(ministry.id)
                      }
                    >
                      <X size={16} />
                    </button>
                  </div>
                )
              })}
            </div>

            <MinistryRegistration
  selectedMinistries={chosenMinistries}
/>
          </motion.section>
        )}
      </AnimatePresence>

      {/* CONTEXTUAL NAVIGATION */}

      <section className="ministries-next-section">
        <span className="ministries-eyebrow">
          KEEP EXPLORING
        </span>

        <h2>There's more for you here.</h2>

        <div className="ministries-next-grid">
          {nextSteps.map((item) => {
            const Icon = item.icon

            return (
              <Link
                key={item.path}
                to={item.path}
                className="ministries-next-card"
              >
                <Icon size={24} strokeWidth={1.6} />

                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>

                <ArrowUpRight size={18} />
              </Link>
            )
          })}
        </div>
      </section>

      {/* FLOATING SELECTION BAR */}

      <AnimatePresence>
        {chosenMinistries.length > 0 && (
          <motion.div
            className="ministries-selection-bar"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
          >
            <div className="ministries-selection-bar-icon">
              <HeartHandshake size={23} />
            </div>

            <div className="ministries-selection-bar-text">
              <strong>
                {chosenMinistries.length}{' '}
                {chosenMinistries.length === 1
                  ? 'ministry'
                  : 'ministries'}{' '}
                selected
              </strong>

              <span>Your journey starts here.</span>
            </div>

            <button
              type="button"
              onClick={() =>
                scrollToSection('my-ministries')
              }
            >
              View Selection
              <ArrowRight size={17} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MINISTRY DETAIL DIALOG */}

      {activeMinistry && (
        <MinistryDetails
          key={activeMinistry.id}
          ministry={activeMinistry}
          selected={selectedMinistries.includes(
            activeMinistry.id
          )}
          onClose={() => setActiveMinistry(null)}
          onSelect={toggleMinistry}
        />
      )}
    </main>
  )
}
