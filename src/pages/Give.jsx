import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  motion,
  useReducedMotion,
} from 'motion/react'

import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ArrowDown,
  Heart,
  HeartHandshake,
  Church,
  Sprout,
  Copy,
  Check,
  ShieldCheck,
  Sparkles,
  HandHeart,
} from 'lucide-react'

import { givingOptions } from '../data/givingOptions'

import '../styles/give.css'

// =========================================
// ANIMATION CONFIGURATION
// =========================================

const ease = [0.22, 1, 0.36, 1]

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.18,
      delayChildren: 0.15,
    },
  },
}

const revealVariants = {
  hidden: {
    opacity: 0,
    y: 28,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.9,
      ease,
    },
  },
}

const reducedVariants = {
  hidden: { opacity: 1 },
  visible: { opacity: 1 },
}

// =========================================
// GOLDEN PARTICLES
// =========================================

const particles = Array.from(
  { length: 36 },
  (_, index) => ({
    id: index,
    left: `${(index * 37 + 11) % 100}%`,
    size: `${2 + (index % 4)}px`,
    duration: `${8 + (index % 9)}s`,
    delay: `${-(index * 0.83)}s`,
    drift: `${((index % 7) - 3) * 24}px`,
    opacity: 0.2 + (index % 5) * 0.12,
  })
)

// =========================================
// GENEROSITY PILLARS
// =========================================

const generosityPillars = [
  {
    id: 'ministry',
    icon: Church,
    title: 'Strengthen Ministry',
    description:
      'Support worship, spiritual growth and the work of the church.',
    number: '01',
  },
  {
    id: 'community',
    icon: HeartHandshake,
    title: 'Serve Our Community',
    description:
      'Help create opportunities to serve, encourage and care for others.',
    number: '02',
  },
  {
    id: 'growth',
    icon: Sprout,
    title: 'Invest in the Future',
    description:
      'Help build a foundation of faith for generations to come.',
    number: '03',
  },
]

// =========================================
// CONTEXTUAL NAVIGATION
// =========================================

const contextualLinks = [
  {
    path: '/visit',
    title: 'Worship With Us',
    description:
      'Experience the P.D.T. community.',
    icon: Church,
  },
  {
    path: '/ministries',
    title: 'Give Your Time',
    description:
      'Discover opportunities to serve.',
    icon: HandHeart,
  },
  {
    path: '/contact',
    title: 'Have a Question?',
    description:
      'Connect with our church.',
    icon: HeartHandshake,
  },
]

// =========================================
// AMBIENT HERO EFFECTS
// =========================================

function GivingAtmosphere({ reducedMotion }) {
  return (
    <div
      className="give-atmosphere"
      aria-hidden="true"
    >
      <div className="give-atmosphere-image" />

      <div className="give-atmosphere-overlay" />

      <div className="give-light give-light--left" />
      <div className="give-light give-light--right" />
      <div className="give-light give-light--center" />

      <div className="give-rings">
        <div className="give-ring give-ring--one" />
        <div className="give-ring give-ring--two" />
        <div className="give-ring give-ring--three" />
      </div>

      {!reducedMotion && (
        <div className="give-particles">
          {particles.map((particle) => (
            <span
              key={particle.id}
              className="give-particle"
              style={{
                left: particle.left,
                width: particle.size,
                height: particle.size,
                '--particle-duration':
                  particle.duration,
                '--particle-delay':
                  particle.delay,
                '--particle-drift':
                  particle.drift,
                '--particle-opacity':
                  particle.opacity,
              }}
            />
          ))}
        </div>
      )}

      <div className="give-atmosphere-vignette" />
    </div>
  )
}

// =========================================
// CASH APP GIVING CARD
// =========================================

function GivingCard({ option, reducedMotion }) {
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState(false)

  const copyTimeout = useRef(null)
  const handleRef = useRef(null)

  useEffect(() => {
    return () => {
      clearTimeout(copyTimeout.current)
    }
  }, [])

  async function handleCopy() {
    clearTimeout(copyTimeout.current)

    setCopyError(false)
    setCopied(false)

    try {
      await navigator.clipboard.writeText(
        option.handle
      )

      setCopied(true)

      copyTimeout.current = setTimeout(() => {
        setCopied(false)
      }, 2500)
    } catch {
      setCopyError(true)

      handleRef.current?.focus()
      handleRef.current?.select()
    }
  }

  return (
    <motion.article
      className="give-payment-card"
      initial={
        reducedMotion
          ? false
          : { opacity: 0, y: 35, scale: 0.97 }
      }
      whileInView={{
        opacity: 1,
        y: 0,
        scale: 1,
      }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.85, ease }}
    >
      <div
        className="give-payment-glow"
        aria-hidden="true"
      />

      <div
        className="give-payment-shimmer"
        aria-hidden="true"
      />

      <div className="give-payment-content">

        <div className="give-payment-eyebrow">
          <span className="give-live-dot" />
          ONLINE GIVING
        </div>

        <motion.div
          className="give-cashapp-icon"
          whileHover={
            reducedMotion
              ? undefined
              : { scale: 1.08, rotate: -5 }
          }
          aria-hidden="true"
        >
          $
        </motion.div>

        <h3>Give through {option.name}</h3>

        <p>{option.description}</p>

        <div className="give-handle-container">

          <label htmlFor={`give-handle-${option.id}`}>
            CHURCH CASHTAG
          </label>

          <input
            ref={handleRef}
            id={`give-handle-${option.id}`}
            className="give-handle"
            value={option.handle}
            readOnly
            spellCheck={false}
            autoComplete="off"
            onFocus={(event) =>
              event.target.select()
            }
          />

          <button
            type="button"
            className={[
              'give-copy-button',
              copied ? 'is-copied' : '',
            ].join(' ')}
            onClick={handleCopy}
          >
            {copied ? (
              <>
                <Check size={17} />
                Copied!
              </>
            ) : (
              <>
                <Copy size={17} />
                Copy Cashtag
              </>
            )}
          </button>

          <div
            className="give-copy-feedback"
            role="status"
            aria-live="polite"
          >
            {copied &&
              'Cashtag copied to your clipboard.'}

            {copyError &&
              'Please copy the selected cashtag manually.'}
          </div>

        </div>

        <motion.a
          href={option.url}
          target="_blank"
          rel="noopener noreferrer"
          className="give-payment-button"
          whileHover={
            reducedMotion
              ? undefined
              : { y: -3 }
          }
          whileTap={
            reducedMotion
              ? undefined
              : { scale: 0.98 }
          }
        >
          <Heart size={20} />

          <span>Give Now</span>

          <ArrowUpRight size={21} />
        </motion.a>

        <div className="give-payment-security">
          <ShieldCheck size={17} />

          <span>
            You will continue to Cash App to
            complete your gift.
          </span>
        </div>

        <p className="give-recipient-reminder">
          Please confirm the church's recipient
          information before sending your gift.
        </p>

      </div>
    </motion.article>
  )
}

// =========================================
// GENEROSITY PILLAR CARD
// =========================================

function GenerosityCard({
  pillar,
  index,
  reducedMotion,
}) {
  const Icon = pillar.icon

  return (
    <motion.article
      className="give-pillar-card"
      initial={
        reducedMotion
          ? false
          : { opacity: 0, y: 30 }
      }
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: 0.7,
        delay: reducedMotion ? 0 : index * 0.15,
        ease,
      }}
      whileHover={
        reducedMotion
          ? undefined
          : { y: -6 }
      }
    >
      <span
        className="give-pillar-number"
        aria-hidden="true"
      >
        {pillar.number}
      </span>

      <div className="give-pillar-icon">
        <Icon size={30} strokeWidth={1.5} />
      </div>

      <h3>{pillar.title}</h3>

      <p>{pillar.description}</p>

      <div
        className="give-pillar-line"
        aria-hidden="true"
      />
    </motion.article>
  )
}

// =========================================
// MAIN GIVE PAGE
// =========================================

export default function Give() {
  const reducedMotion = useReducedMotion()

  const givingRef = useRef(null)

  const activeOptions = givingOptions.filter(
    (option) => option.enabled
  )

  const variants = reducedMotion
    ? reducedVariants
    : revealVariants

  function scrollToGiving() {
    givingRef.current?.scrollIntoView({
      behavior: reducedMotion
        ? 'auto'
        : 'smooth',
      block: 'start',
    })
  }

  return (
    <main className="give-page">

      {/* BACK NAVIGATION */}

      <Link to="/" className="give-back">
        <ArrowLeft size={17} />
        Back to Home
      </Link>

      {/* ===================================
          CINEMATIC HERO
      =================================== */}

      <section className="give-hero">

        <GivingAtmosphere
          reducedMotion={reducedMotion}
        />

        <motion.div
          className="give-hero-content"
          variants={containerVariants}
          initial={
            reducedMotion ? false : 'hidden'
          }
          animate="visible"
        >

          <motion.div
            className="give-hero-emblem"
            variants={variants}
          >
            <HeartHandshake
              size={36}
              strokeWidth={1.3}
            />
          </motion.div>

          <motion.div
            className="give-eyebrow"
            variants={variants}
          >
            <span />
            GENEROSITY IS WORSHIP
            <span />
          </motion.div>

          <motion.h1 variants={variants}>
            Give with
            <span>purpose.</span>
          </motion.h1>

          <motion.p
            className="give-hero-description"
            variants={variants}
          >
            Every seed makes a difference.
            <br />
            Every act of generosity carries purpose.
          </motion.p>

          <motion.div
            className="give-hero-divider"
            variants={variants}
            aria-hidden="true"
          >
            <span />
            <Sparkles size={17} />
            <span />
          </motion.div>

          <motion.blockquote
            className="give-hero-scripture"
            variants={variants}
          >
            “God loveth a cheerful giver.”

            <cite>2 Corinthians 9:7</cite>
          </motion.blockquote>

          <motion.div
            className="give-hero-actions"
            variants={variants}
          >
            <motion.button
              type="button"
              className="give-primary-button"
              onClick={scrollToGiving}
              whileHover={
                reducedMotion
                  ? undefined
                  : { y: -3 }
              }
              whileTap={
                reducedMotion
                  ? undefined
                  : { scale: 0.98 }
              }
            >
              <Heart size={19} />
              Give Today
              <ArrowDown size={17} />
            </motion.button>
          </motion.div>

        </motion.div>

        <div
          className="give-scroll-indicator"
          aria-hidden="true"
        >
          <span />
        </div>

        <span className="give-hero-brand">
          P.D.T. — FAITH IN ACTION
        </span>

      </section>

      {/* ===================================
          GIVING INTRODUCTION
      =================================== */}

      <motion.section
        className="give-introduction"
        initial={
          reducedMotion
            ? false
            : { opacity: 0, y: 25 }
        }
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.8, ease }}
      >
        <span className="give-section-eyebrow">
          THE HEART OF GENEROSITY
        </span>

        <h2>
          More than a gift.
          <br />
          <span>An expression of faith.</span>
        </h2>

        <p>
          Giving is an opportunity to express
          gratitude, demonstrate love and
          participate in the work of ministry.
          Through generosity, we can serve others,
          strengthen our church and share the
          love of Christ.
        </p>

      </motion.section>

      {/* ===================================
          GIVING OPTIONS
      =================================== */}

      <section
        ref={givingRef}
        id="give-online"
        className="give-online-section"
        aria-labelledby="give-online-title"
      >

        <div
          className="give-online-ambient"
          aria-hidden="true"
        />

        <motion.div
          className="give-online-heading"
          initial={
            reducedMotion
              ? false
              : { opacity: 0, y: 20 }
          }
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease }}
        >
          <span className="give-section-eyebrow">
            SOW INTO THE VISION
          </span>

          <h2 id="give-online-title">
            Make an impact.
          </h2>

          <p>
            Choose to give with a grateful heart.
          </p>
        </motion.div>

        <div className="give-payment-grid">

          {activeOptions.map((option) => (
            <GivingCard
              key={option.id}
              option={option}
              reducedMotion={reducedMotion}
            />
          ))}

          {activeOptions.length === 0 && (
            <div className="give-unavailable">
              <HeartHandshake size={32} />

              <h3>
                Online giving is currently unavailable.
              </h3>

              <p>
                Please contact the church for
                giving information.
              </p>

              <Link to="/contact">
                Contact P.D.T.
                <ArrowRight size={17} />
              </Link>
            </div>
          )}

        </div>

        <p className="give-online-disclaimer">
          Our website does not collect or store
          your payment information. All payments
          are completed through the payment provider.
        </p>

      </section>

      {/* ===================================
          PURPOSE OF GENEROSITY
      =================================== */}

      <section className="give-purpose-section">

        <motion.div
          className="give-section-heading"
          initial={
            reducedMotion
              ? false
              : { opacity: 0, y: 20 }
          }
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease }}
        >
          <span className="give-section-eyebrow">
            GENEROSITY IN ACTION
          </span>

          <h2>
            Together, we can
            <span> make a difference.</span>
          </h2>

          <p>
            Every act of generosity is an
            opportunity to serve something
            greater than ourselves.
          </p>
        </motion.div>

        <div className="give-pillars-grid">

          {generosityPillars.map(
            (pillar, index) => (
              <GenerosityCard
                key={pillar.id}
                pillar={pillar}
                index={index}
                reducedMotion={reducedMotion}
              />
            )
          )}

        </div>

      </section>

      {/* ===================================
          SCRIPTURE EXPERIENCE
      =================================== */}

      <motion.section
        className="give-scripture-section"
        initial={
          reducedMotion
            ? false
            : { opacity: 0, y: 25 }
        }
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.85, ease }}
      >

        <div
          className="give-scripture-background"
          aria-hidden="true"
        />

        <div className="give-scripture-content">

          <Sparkles
            size={27}
            strokeWidth={1.4}
          />

          <span className="give-section-eyebrow">
            A HEART TO GIVE
          </span>

          <blockquote>
            Every man according as he purposeth
            in his heart, so let him give; not
            grudgingly, or of necessity: for God
            loveth a cheerful giver.
          </blockquote>

          <cite>2 Corinthians 9:7 — KJV</cite>

        </div>

      </motion.section>

      {/* ===================================
          GRATITUDE
      =================================== */}

      <motion.section
        className="give-gratitude"
        initial={
          reducedMotion
            ? false
            : { opacity: 0, y: 25 }
        }
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease }}
      >

        <div className="give-gratitude-icon">
          <Heart size={32} strokeWidth={1.4} />
        </div>

        <span className="give-section-eyebrow">
          FROM OUR HEARTS TO YOURS
        </span>

        <h2>Thank you.</h2>

        <p>
          Thank you for your generosity, your
          prayers and your willingness to support
          the work of ministry at P.D.T.
        </p>

        <button
          type="button"
          className="give-secondary-button"
          onClick={scrollToGiving}
        >
          <Heart size={17} />
          Give With Purpose
          <ArrowRight size={17} />
        </button>

      </motion.section>

      {/* ===================================
          CONTEXTUAL NAVIGATION
      =================================== */}

      <section className="give-context-section">

        <div className="give-context-heading">
          <span className="give-section-eyebrow">
            THERE'S MORE FOR YOU HERE
          </span>

          <h2>Continue your journey.</h2>
        </div>

        <div className="give-context-grid">

          {contextualLinks.map((item) => {
            const Icon = item.icon

            return (
              <Link
                key={item.path}
                to={item.path}
                className="give-context-card"
              >

                <div className="give-context-icon">
                  <Icon size={24} />
                </div>

                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>

                <ArrowRight
                  size={19}
                  className="give-context-arrow"
                />

              </Link>
            )
          })}

        </div>

      </section>

      {/* FOOTER */}

      <footer className="give-footer">

        <div className="give-footer-line" />

        <HeartHandshake
          size={25}
          strokeWidth={1.4}
        />

        <span>
          GREATER PRAISE AND DELIVERANCE TABERNACLE
        </span>

        <p>Faith. Love. Generosity.</p>

      </footer>

    </main>
  )
}