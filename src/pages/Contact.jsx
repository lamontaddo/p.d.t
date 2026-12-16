
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { Turnstile } from '@marsidev/react-turnstile'

import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Mail,
  MapPin,
  MessageCircle,
  Send,
  ShieldCheck,
  HeartHandshake,
  Users,
  CalendarDays,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Navigation,
  Clock3,
} from 'lucide-react'

import {
  contactCategories,
} from '../data/contactCategories'

import {
  submitContactMessage,
} from '../services/contactService'

import '../styles/contact.css'

// =========================================
// CONFIGURATION
// =========================================

const TURNSTILE_SITE_KEY =
  import.meta.env.VITE_TURNSTILE_SITE_KEY

const SUBMISSIONS_ENABLED =
  Boolean(TURNSTILE_SITE_KEY)

const CHURCH_ADDRESS =
  '4105 Alton Street, Capitol Heights, MD 20743'

const DIRECTIONS_URL =
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    CHURCH_ADDRESS
  )}`

const initialForm = {
  full_name: '',
  email: '',
  phone: '',
  category: 'general',
  subject: '',
  message: '',
  contact_consent: false,
}

const contextualLinks = [
  {
    title: 'Plan a Visit',
    description: 'Come worship with us.',
    path: '/visit',
    icon: MapPin,
  },
  {
    title: 'Request Prayer',
    description: 'Let us stand with you in prayer.',
    path: '/prayer',
    icon: HeartHandshake,
  },
  {
    title: 'Get Connected',
    description: 'Find your place in our church family.',
    path: '/ministries',
    icon: Users,
  },
  {
    title: 'Upcoming Events',
    description: 'Discover what is happening at P.D.T.',
    path: '/events',
    icon: CalendarDays,
  },
]

// =========================================
// CONTACT PAGE
// =========================================

export default function Contact() {
  const [form, setForm] = useState({
    ...initialForm,
  })

  const [submitting, setSubmitting] =
    useState(false)

  const [submitted, setSubmitted] =
    useState(false)

  const [submittedName, setSubmittedName] =
    useState('')

  const [error, setError] = useState('')

  const [turnstileToken, setTurnstileToken] =
    useState('')

  const [
    verificationError,
    setVerificationError,
  ] = useState('')

  const turnstileRef = useRef(null)

  const submissionLock = useRef(false)

  // =======================================
  // FORM HANDLERS
  // =======================================

  function updateField(field, value) {
    if (submissionLock.current) return

    setForm((previous) => ({
      ...previous,
      [field]: value,
    }))

    setError('')
  }

  function resetVerification() {
    setTurnstileToken('')
    setVerificationError('')

    turnstileRef.current?.reset()
  }

  function resetForm() {
    setForm({ ...initialForm })
    setSubmitted(false)
    setSubmittedName('')
    setError('')
    setTurnstileToken('')
    setVerificationError('')
  }

  function scrollToForm() {
    document
      .getElementById('contact-form')
      ?.scrollIntoView({
        behavior: window.matchMedia(
          '(prefers-reduced-motion: reduce)'
        ).matches
          ? 'auto'
          : 'smooth',
        block: 'start',
      })
  }

  // =======================================
  // SUBMISSION
  // =======================================

  async function handleSubmit(event) {
    event.preventDefault()

    if (submissionLock.current) return

    setError('')

    if (!SUBMISSIONS_ENABLED) {
      setError(
        'Contact submissions are temporarily unavailable.'
      )

      return
    }

    if (
      !form.full_name.trim() ||
      !form.email.trim() ||
      !form.subject.trim() ||
      !form.message.trim()
    ) {
      setError(
        'Please complete all required fields.'
      )

      return
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        form.email.trim()
      )
    ) {
      setError(
        'Please enter a valid email address.'
      )

      return
    }

    if (form.phone.trim()) {
      const phone = form.phone.trim()
      const digits = phone.replace(/\D/g, '')

      if (
        !/^[+\d\s().-]+$/.test(phone) ||
        digits.length < 7 ||
        digits.length > 15
      ) {
        setError(
          'Please enter a valid phone number.'
        )

        return
      }
    }

    if (
      form.full_name.trim().length > 100 ||
      form.email.trim().length > 254 ||
      form.subject.trim().length > 150 ||
      form.message.trim().length > 5000
    ) {
      setError(
        'One or more fields exceed the allowed length.'
      )

      return
    }

    if (!form.contact_consent) {
      setError(
        'Please confirm that we may contact you.'
      )

      return
    }

    if (!turnstileToken) {
      setError(
        'Please complete the security verification.'
      )

      return
    }

    submissionLock.current = true
    setSubmitting(true)

    try {
      await submitContactMessage(
        form,
        turnstileToken
      )

      setSubmittedName(
        form.full_name.trim().split(/\s+/)[0]
      )

      setForm({ ...initialForm })
      setTurnstileToken('')
      setVerificationError('')
      setSubmitted(true)
    } catch (submissionError) {
      setError(
        submissionError.message ||
          'Unable to send your message. Please try again.'
      )

      resetVerification()
    } finally {
      submissionLock.current = false
      setSubmitting(false)
    }
  }

  const canSubmit =
    SUBMISSIONS_ENABLED &&
    Boolean(turnstileToken) &&
    Boolean(form.full_name.trim()) &&
    Boolean(form.email.trim()) &&
    Boolean(form.subject.trim()) &&
    Boolean(form.message.trim()) &&
    form.contact_consent &&
    !submitting

  return (
    <main className="contact-page">

      {/* BACK NAVIGATION */}

      <Link to="/" className="contact-back-link">
        <ArrowLeft size={17} />
        Back to Home
      </Link>

      {/* HERO */}

      <motion.section
        className="contact-hero"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div
          className="contact-hero-image"
          aria-hidden="true"
        />

        <div
          className="contact-hero-overlay"
          aria-hidden="true"
        />

        <div className="contact-hero-content">
          <div className="contact-eyebrow">
            <MessageCircle size={17} />
            WE ARE HERE FOR YOU
          </div>

          <h1>
            Let's start a
            <span> conversation.</span>
          </h1>

          <p>
            Whether you have a question, need
            guidance, or simply want to learn
            more about P.D.T., we would love
            to hear from you.
          </p>

          <div className="contact-hero-actions">
            <button
              type="button"
              className="contact-primary-button"
              onClick={scrollToForm}
            >
              Send a Message
              <ArrowRight size={18} />
            </button>

            <a
              href={DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="contact-secondary-button"
            >
              <Navigation size={17} />
              Get Directions
            </a>
          </div>
        </div>
      </motion.section>

      {/* WELCOME */}

      <motion.section
        className="contact-introduction"
        initial={{ opacity: 0, y: 15 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <span className="contact-section-label">
          OUR DOORS ARE OPEN
        </span>

        <h2>
          Every connection starts somewhere.
        </h2>

        <p>
          You don't have to have all the answers.
          You don't have to know exactly where
          to begin. Reach out, and let us help
          you take your next step.
        </p>
      </motion.section>

      {/* MAIN CONTENT */}

      <section className="contact-main-grid">

        {/* CHURCH INFORMATION */}

        <aside className="contact-information">

          <div className="contact-info-card glass-panel">
            <div className="contact-info-icon">
              <MapPin size={23} />
            </div>

            <span className="contact-section-label">
              FIND US
            </span>

            <h3>Come experience P.D.T.</h3>

            <p className="contact-church-name">
              Greater Praise and Deliverance
              Tabernacle Church of God in Christ
            </p>

            <address>
              4105 Alton Street
              <br />
              Capitol Heights, MD 20743
            </address>

            <a
              href={DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="contact-text-link"
            >
              Get Directions
              <ArrowUpRight size={16} />
            </a>
          </div>

          <div className="contact-info-card glass-panel">
            <div className="contact-info-icon">
              <Clock3 size={23} />
            </div>

            <span className="contact-section-label">
              WORSHIP WITH US
            </span>

            <h3>Sunday Worship</h3>

            <div className="contact-service-time">
              11:15
              <span> AM</span>
            </div>

            <p>
              Join us for a time of worship,
              fellowship and the Word of God.
            </p>

            <Link
              to="/visit"
              className="contact-text-link"
            >
              View Full Service Schedule
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="contact-info-card glass-panel">
            <div className="contact-info-icon">
              <HeartHandshake size={23} />
            </div>

            <span className="contact-section-label">
              YOU ARE NOT ALONE
            </span>

            <h3>Need prayer?</h3>

            <p>
              Whatever season of life you are
              walking through, we invite you
              to share your prayer request.
            </p>

            <Link
              to="/prayer"
              className="contact-text-link"
            >
              Request Prayer
              <ArrowRight size={16} />
            </Link>
          </div>
        </aside>

        {/* CONTACT FORM */}

        <motion.section
          id="contact-form"
          className="contact-form-panel glass-panel"
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          aria-labelledby="contact-form-heading"
        >
          <AnimatePresence mode="wait">

            {submitted ? (

              /* SUCCESS STATE */

              <motion.div
                key="success"
                className="contact-success"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                role="status"
              >
                <div className="contact-success-icon">
                  <CheckCircle2 size={44} />
                </div>

                <span className="contact-section-label">
                  MESSAGE RECEIVED
                </span>

                <h2 id="contact-form-heading">
                  Thank you, {submittedName}.
                </h2>

                <p>
                  Your message has been successfully
                  submitted to P.D.T. We appreciate
                  you taking the time to reach out.
                </p>

                <p>
                  A member of our church team
                  can review your inquiry.
                </p>

                <div className="contact-success-actions">
                  <button
                    type="button"
                    className="contact-primary-button"
                    onClick={resetForm}
                  >
                    Send Another Message
                    <Mail size={17} />
                  </button>

                  <Link
                    to="/"
                    className="contact-secondary-button"
                  >
                    Return Home
                    <ArrowRight size={17} />
                  </Link>
                </div>
              </motion.div>

            ) : (

              /* FORM STATE */

              <motion.div
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <div className="contact-form-heading">
                  <div className="contact-info-icon">
                    <Mail size={24} />
                  </div>

                  <span className="contact-section-label">
                    GET IN TOUCH
                  </span>

                  <h2 id="contact-form-heading">
                    Send us a message.
                  </h2>

                  <p>
                    Complete the form below to
                    connect with our church team.
                  </p>

                  <span className="contact-required-note">
                    * Indicates a required field
                  </span>
                </div>

                {!SUBMISSIONS_ENABLED && (
                  <div
                    className="contact-error"
                    role="alert"
                  >
                    <AlertCircle size={19} />

                    <span>
                      Online contact submissions
                      are temporarily unavailable.
                    </span>
                  </div>
                )}

                <form
                  className="contact-form"
                  onSubmit={handleSubmit}
                  aria-busy={submitting}
                >
                  <fieldset
                    className="contact-fields"
                    disabled={submitting}
                  >
                    <div className="contact-field-row">

                      {/* FULL NAME */}

                      <div className="contact-field">
                        <label htmlFor="contact-name">
                          Full Name *
                        </label>

                        <input
                          id="contact-name"
                          name="full_name"
                          type="text"
                          autoComplete="name"
                          placeholder="Your full name"
                          maxLength={100}
                          required
                          value={form.full_name}
                          onChange={(event) =>
                            updateField(
                              'full_name',
                              event.target.value
                            )
                          }
                        />
                      </div>

                      {/* EMAIL */}

                      <div className="contact-field">
                        <label htmlFor="contact-email">
                          Email Address *
                        </label>

                        <input
                          id="contact-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          placeholder="you@example.com"
                          maxLength={254}
                          required
                          value={form.email}
                          onChange={(event) =>
                            updateField(
                              'email',
                              event.target.value
                            )
                          }
                        />
                      </div>
                    </div>

                    <div className="contact-field-row">

                      {/* PHONE */}

                      <div className="contact-field">
                        <label htmlFor="contact-phone">
                          Phone Number
                          <span> (Optional)</span>
                        </label>

                        <input
                          id="contact-phone"
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          placeholder="(555) 000-0000"
                          maxLength={30}
                          value={form.phone}
                          onChange={(event) =>
                            updateField(
                              'phone',
                              event.target.value
                            )
                          }
                        />
                      </div>

                      {/* CATEGORY */}

                      <div className="contact-field">
                        <label htmlFor="contact-category">
                          Inquiry Category *
                        </label>

                        <select
                          id="contact-category"
                          name="category"
                          required
                          value={form.category}
                          onChange={(event) =>
                            updateField(
                              'category',
                              event.target.value
                            )
                          }
                        >
                          {contactCategories.map(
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
                    </div>

                    {/* SUBJECT */}

                    <div className="contact-field">
                      <label htmlFor="contact-subject">
                        Subject *
                      </label>

                      <input
                        id="contact-subject"
                        name="subject"
                        type="text"
                        placeholder="How can we help?"
                        maxLength={150}
                        required
                        value={form.subject}
                        onChange={(event) =>
                          updateField(
                            'subject',
                            event.target.value
                          )
                        }
                      />
                    </div>

                    {/* MESSAGE */}

                    <div className="contact-field">
                      <label htmlFor="contact-message">
                        Your Message *
                      </label>

                      <textarea
                        id="contact-message"
                        name="message"
                        placeholder="Tell us how we can help you..."
                        rows={7}
                        maxLength={5000}
                        required
                        value={form.message}
                        onChange={(event) =>
                          updateField(
                            'message',
                            event.target.value
                          )
                        }
                        aria-describedby="contact-message-count"
                      />

                      <div
                        id="contact-message-count"
                        className="contact-character-count"
                      >
                        {form.message.length.toLocaleString()}
                        {' / 5,000 characters'}
                      </div>
                    </div>

                    {/* CONTACT CONSENT */}

                    <label className="contact-consent">
                      <input
                        name="contact_consent"
                        type="checkbox"
                        required
                        checked={form.contact_consent}
                        onChange={(event) =>
                          updateField(
                            'contact_consent',
                            event.target.checked
                          )
                        }
                      />

                      <span>
                        I agree that P.D.T. may
                        contact me using the information
                        provided regarding this inquiry. *
                      </span>
                    </label>
                  </fieldset>

                  {/* PRIVACY INFORMATION */}

                  <div className="contact-privacy-notice">
                    <ShieldCheck size={21} />

                    <div>
                      <strong>
                        Your information matters.
                      </strong>

                      <p>
                        Messages are intended for
                        authorized church administrators.
                        Please do not include passwords,
                        financial account information,
                        or sensitive medical details.
                        This form is not an emergency
                        response service.
                      </p>
                    </div>
                  </div>

                  {/* TURNSTILE */}

                  {SUBMISSIONS_ENABLED && (
                    <div className="contact-verification">
                      <Turnstile
                        ref={turnstileRef}
                        siteKey={TURNSTILE_SITE_KEY}
                        options={{
                          theme: 'dark',
                          size: 'flexible',
                          action: 'contact_message',
                          retry: 'auto',
                          refreshExpired: 'auto',
                        }}
                        onSuccess={(token) => {
                          setTurnstileToken(token)
                          setVerificationError('')
                        }}
                        onExpire={() => {
                          setTurnstileToken('')
                        }}
                        onError={() => {
                          setTurnstileToken('')

                          setVerificationError(
                            'Security verification could not be completed.'
                          )
                        }}
                        onTimeout={() => {
                          setTurnstileToken('')

                          setVerificationError(
                            'Security verification timed out.'
                          )
                        }}
                      />

                      {verificationError && (
                        <div
                          className="contact-error"
                          role="alert"
                        >
                          <AlertCircle size={18} />

                          <span>
                            {verificationError}
                          </span>

                          <button
                            type="button"
                            className="contact-retry-button"
                            disabled={submitting}
                            onClick={resetVerification}
                          >
                            Retry
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* SUBMISSION ERROR */}

                  <AnimatePresence>
                    {error && (
                      <motion.div
                        className="contact-error"
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        role="alert"
                      >
                        <AlertCircle size={19} />
                        <span>{error}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* SUBMIT BUTTON */}

                  <button
                    type="submit"
                    className="contact-submit-button"
                    disabled={!canSubmit}
                  >
                    {submitting ? (
                      <>
                        <LoaderCircle
                          size={20}
                          className="contact-spinner"
                        />

                        Sending Message...
                      </>
                    ) : (
                      <>
                        Send Message
                        <Send size={19} />
                      </>
                    )}
                  </button>

                  <div className="contact-secure-caption">
                    <ShieldCheck size={15} />
                    Protected by security verification
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>
      </section>

      {/* CONTEXTUAL NAVIGATION */}

      <motion.section
        className="contact-next-section"
        initial={{ opacity: 0, y: 15 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <span className="contact-section-label">
          KEEP EXPLORING
        </span>

        <h2>There's a place for you here.</h2>

        <p>
          Discover more ways to connect,
          grow and experience P.D.T.
        </p>

        <div className="contact-next-grid">
          {contextualLinks.map((item) => {
            const Icon = item.icon

            return (
              <Link
                key={item.path}
                to={item.path}
                className="contact-next-card glass-panel"
              >
                <div className="contact-next-icon">
                  <Icon size={23} />
                </div>

                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>

                <ArrowUpRight
                  size={17}
                  className="contact-next-arrow"
                />
              </Link>
            )
          })}
        </div>
      </motion.section>

      {/* FOOTER */}

      <footer className="contact-footer">
        <span>P.D.T.</span>
        <p>Faith. Family. Connection.</p>
        <small>Welcome Home.</small>
      </footer>
    </main>
  )
}
