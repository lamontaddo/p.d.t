
import { useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { Turnstile } from '@marsidev/react-turnstile'

import {
  ArrowLeft,
  ArrowRight,
  HeartHandshake,
  LockKeyhole,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  MapPin,
  Video,
  LoaderCircle,
} from 'lucide-react'

import { prayerCategories } from '../data/prayerCategories'
import { submitPrayerRequest } from '../services/prayerService'

import '../styles/prayer.css'

const TURNSTILE_SITE_KEY =
  import.meta.env.VITE_TURNSTILE_SITE_KEY

const SUBMISSIONS_ENABLED =
  Boolean(TURNSTILE_SITE_KEY)

const initialForm = {
  name: '',
  email: '',
  category: 'general',
  message: '',
  is_anonymous: false,
}

export default function Prayer() {
  const [form, setForm] = useState(initialForm)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState('')
  const [verificationError, setVerificationError] = useState('')

  const turnstileRef = useRef(null)
  const submissionLock = useRef(false)

  function updateField(field, value) {
    if (submissionLock.current) return

    setForm((previous) => ({
      ...previous,
      [field]: value,
    }))

    setError('')
  }

  function toggleAnonymous(checked) {
    if (submissionLock.current) return

    setForm((previous) => ({
      ...previous,
      is_anonymous: checked,
      name: checked ? '' : previous.name,
      email: checked ? '' : previous.email,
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
    setError('')
    setTurnstileToken('')
    setVerificationError('')
    setSubmitted(false)
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (submissionLock.current) return

    setError('')

    if (!SUBMISSIONS_ENABLED) {
      setError('Prayer submissions are temporarily unavailable.')
      return
    }

    if (!form.message.trim()) {
      setError('Please enter your prayer request.')
      return
    }

    if (form.message.trim().length > 3000) {
      setError('Your prayer request must be 3000 characters or less.')
      return
    }

    if (
      !form.is_anonymous &&
      form.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      setError('Please enter a valid email address.')
      return
    }

    if (!turnstileToken) {
      setError('Please complete the security verification.')
      return
    }

    submissionLock.current = true
    setSubmitting(true)

    try {
      await submitPrayerRequest(form, turnstileToken)

      setTurnstileToken('')
      setForm({ ...initialForm })
      setSubmitted(true)

    } catch (submissionError) {
      setError(
        submissionError.message ||
          'Unable to submit your prayer request. Please try again.'
      )

      resetVerification()

    } finally {
      submissionLock.current = false
      setSubmitting(false)
    }
  }

  return (
    <main className="prayer-page">

      <Link to="/" className="prayer-back-link">
        <ArrowLeft size={16} />
        Back to Home
      </Link>

      {/* CINEMATIC HERO */}

      <motion.section
        className="prayer-hero"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
      >
        <div className="prayer-hero-image" />
        <div className="prayer-hero-overlay" />

        <div className="prayer-hero-content">

          <motion.div
            className="prayer-hero-icon"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <HeartHandshake size={34} />
          </motion.div>

          <span className="prayer-eyebrow">
            THERE IS POWER IN PRAYER
          </span>

          <h1>
            You don't have to
            <span> carry it alone.</span>
          </h1>

          <p>
            Whatever season you're walking through,
            we would love to stand with you in faith.
          </p>

          <a
            href="#prayer-form"
            className="prayer-hero-button"
          >
            Let Us Pray With You
            <ArrowRight size={17} />
          </a>

        </div>
      </motion.section>

      {/* SCRIPTURE */}

      <motion.section
        className="prayer-scripture"
        initial={{ opacity: 0, y: 15 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7 }}
      >
        <BookOpen size={23} />

        <blockquote>
          “The effectual fervent prayer of a
          righteous man availeth much.”
        </blockquote>

        <span>JAMES 5:16</span>
      </motion.section>

      {/* PRAYER FORM */}

      <section
        id="prayer-form"
        className="prayer-content-grid"
      >

        <motion.aside
          className="prayer-information"
          initial={{ opacity: 0, x: -15 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
        >
          <span className="prayer-eyebrow">
            WE ARE HERE FOR YOU
          </span>

          <h2>Faith is a journey we share.</h2>

          <p>
            Whether you're believing God for healing,
            seeking direction, facing uncertainty,
            or simply giving thanks, we invite you
            to share your prayer request.
          </p>

          <div className="prayer-info-card">
            <HeartHandshake size={23} />

            <div>
              <h3>United in prayer</h3>

              <p>
                Let us stand together in faith,
                hope and love.
              </p>
            </div>
          </div>

          <div className="prayer-info-card">
            <LockKeyhole size={22} />

            <div>
              <h3>Respect for your privacy</h3>

              <p>
                Requests are available to authorized
                church administrators. You may choose
                to submit without your name or email.
              </p>
            </div>
          </div>

          <div className="prayer-info-card">
            <BookOpen size={22} />

            <div>
              <h3>Join us in prayer</h3>

              <p>
                Sundays at 11:00 AM.
                Tuesdays and Thursdays at noon.
              </p>
            </div>
          </div>

        </motion.aside>

        <motion.section
          className="prayer-form-panel"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <AnimatePresence mode="wait">

            {submitted ? (
              <motion.div
                key="success"
                className="prayer-success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                role="status"
              >
                <div className="prayer-success-icon">
                  <CheckCircle2 size={48} />
                </div>

                <span className="prayer-eyebrow">
                  RECEIVED WITH LOVE
                </span>

                <h2>We stand with you.</h2>

                <p>
                  Your prayer request has been received.
                  Thank you for sharing your heart with us.
                </p>

                <button
                  type="button"
                  className="prayer-submit-button"
                  onClick={resetForm}
                >
                  Submit Another Request
                </button>

                <Link
                  to="/"
                  className="prayer-back-link"
                >
                  Return Home
                </Link>
              </motion.div>

            ) : (

              <motion.form
                key="form"
                className="prayer-form"
                onSubmit={handleSubmit}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                aria-busy={submitting}
              >
                <header className="prayer-form-header">

                  <span className="prayer-eyebrow">
                    SHARE YOUR HEART
                  </span>

                  <h2>How can we pray for you?</h2>

                  <p>
                    Share as much or as little as
                    you feel comfortable sharing.
                  </p>

                </header>

                {!SUBMISSIONS_ENABLED && (
                  <div
                    className="prayer-preview-notice"
                    role="status"
                  >
                    <AlertCircle size={17} />

                    <span>
                      Online prayer submissions are
                      temporarily unavailable.
                    </span>
                  </div>
                )}

                {/* PRAYER CATEGORIES */}

                <fieldset
                  className="prayer-category-fieldset"
                  disabled={submitting}
                >
                  <legend>Prayer category</legend>

                  <div className="prayer-category-options">

                    {prayerCategories.map((category) => (
                      <button
                        key={category.value}
                        type="button"
                        disabled={submitting}
                        aria-pressed={
                          form.category === category.value
                        }
                        className={`prayer-category-option ${
                          form.category === category.value
                            ? 'selected'
                            : ''
                        }`}
                        onClick={() =>
                          updateField(
                            'category',
                            category.value
                          )
                        }
                      >
                        {category.label}
                      </button>
                    ))}

                  </div>
                </fieldset>

                {/* ANONYMOUS OPTION */}

                <label className="prayer-anonymous-option">

                  <input
                    type="checkbox"
                    checked={form.is_anonymous}
                    disabled={submitting}
                    onChange={(event) =>
                      toggleAnonymous(event.target.checked)
                    }
                  />

                  <div>
                    <strong>Submit anonymously</strong>

                    <span>
                      Your name and email will not
                      be included.
                    </span>
                  </div>

                </label>

                {/* OPTIONAL IDENTITY FIELDS */}

                <AnimatePresence initial={false}>

                  {!form.is_anonymous && (
                    <motion.div
                      className="prayer-identity-grid"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      style={{ overflow: 'hidden' }}
                    >
                      <div className="prayer-field">

                        <label htmlFor="prayer-name">
                          Name <span>(optional)</span>
                        </label>

                        <input
                          id="prayer-name"
                          type="text"
                          autoComplete="name"
                          maxLength={100}
                          placeholder="Your name"
                          value={form.name}
                          disabled={submitting}
                          onChange={(event) =>
                            updateField(
                              'name',
                              event.target.value
                            )
                          }
                        />

                      </div>

                      <div className="prayer-field">

                        <label htmlFor="prayer-email">
                          Email <span>(optional)</span>
                        </label>

                        <input
                          id="prayer-email"
                          type="email"
                          autoComplete="email"
                          maxLength={254}
                          placeholder="Your email"
                          value={form.email}
                          disabled={submitting}
                          onChange={(event) =>
                            updateField(
                              'email',
                              event.target.value
                            )
                          }
                        />

                      </div>
                    </motion.div>
                  )}

                </AnimatePresence>

                {/* PRAYER MESSAGE */}

                <div className="prayer-field">

                  <label htmlFor="prayer-message">
                    Your prayer request
                  </label>

                  <textarea
                    id="prayer-message"
                    placeholder="Share what's on your heart..."
                    value={form.message}
                    maxLength={3000}
                    rows={7}
                    required
                    disabled={submitting}
                    onChange={(event) =>
                      updateField(
                        'message',
                        event.target.value
                      )
                    }
                  />

                  <span className="prayer-character-count">
                    {form.message.length} / 3000
                  </span>

                </div>

                {/* PRIVACY NOTICE */}

                <div className="prayer-privacy-notice">
                  <LockKeyhole size={16} />

                  <p>
                    Please avoid including unnecessary
                    sensitive information or another
                    person's private details.
                    Anonymous requests may still contain
                    identifying details in the message.
                  </p>
                </div>

                {/* CLOUDFLARE TURNSTILE */}

                {SUBMISSIONS_ENABLED && (
                  <div className="prayer-verification">

                    <div className="prayer-verification-header">
                      <LockKeyhole size={16} />

                      <span>Security verification</span>
                    </div>

                    <Turnstile
                      ref={turnstileRef}
                      siteKey={TURNSTILE_SITE_KEY}
                      options={{
                        theme: 'dark',
                        size: 'flexible',
                        action: 'prayer_request',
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
                          'Security verification failed. Please try again.'
                        )
                      }}
                      onTimeout={() => {
                        setTurnstileToken('')
                        setVerificationError(
                          'Security verification timed out. Please try again.'
                        )
                      }}
                    />

                    {turnstileToken && (
                      <div
                        className="prayer-verification-success"
                        role="status"
                      >
                        <CheckCircle2 size={15} />
                        Security verification complete
                      </div>
                    )}

                    {verificationError && (
                      <div className="prayer-verification-error">

                        <span role="alert">
                          {verificationError}
                        </span>

                        <button
                          type="button"
                          disabled={submitting}
                          onClick={resetVerification}
                        >
                          Retry verification
                        </button>

                      </div>
                    )}

                  </div>
                )}

                {/* SUBMISSION ERROR */}

                {error && (
                  <div
                    className="prayer-form-error"
                    role="alert"
                  >
                    <AlertCircle size={17} />
                    {error}
                  </div>
                )}

                {/* SUBMIT BUTTON */}

                <button
                  type="submit"
                  className="prayer-submit-button"
                  disabled={
                    !SUBMISSIONS_ENABLED ||
                    !form.message.trim() ||
                    !turnstileToken ||
                    submitting
                  }
                >
                  {submitting ? (
                    <>
                      <LoaderCircle
                        size={20}
                        className="prayer-loading-spinner"
                      />

                      Sending Prayer Request...
                    </>
                  ) : (
                    <>
                      <HeartHandshake size={20} />

                      Send Prayer Request

                      <ArrowRight size={17} />
                    </>
                  )}
                </button>

              </motion.form>
            )}

          </AnimatePresence>
        </motion.section>

      </section>

      {/* CONTEXTUAL NAVIGATION */}

      <section className="prayer-next-section">

        <span className="prayer-eyebrow">
          CONTINUE YOUR JOURNEY
        </span>

        <h2>There's a place for you here.</h2>

        <div className="prayer-next-grid">

          <Link
            to="/visit"
            className="prayer-next-card"
          >
            <MapPin size={24} />

            <h3>Plan a Visit</h3>

            <p>Experience worship with us.</p>

            <ArrowRight size={17} />
          </Link>

          <Link
            to="/what-we-believe"
            className="prayer-next-card"
          >
            <BookOpen size={24} />

            <h3>What We Believe</h3>

            <p>Discover the foundation of our faith.</p>

            <ArrowRight size={17} />
          </Link>

          <Link
            to="/watch"
            className="prayer-next-card"
          >
            <Video size={24} />

            <h3>Watch</h3>

            <p>Experience faith beyond the walls.</p>

            <ArrowRight size={17} />
          </Link>

        </div>

      </section>

    </main>
  )
}
