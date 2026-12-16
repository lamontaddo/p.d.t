
import { useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Turnstile } from '@marsidev/react-turnstile'

import {
  ArrowRight,
  HeartHandshake,
  UserRound,
  Mail,
  Phone,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
} from 'lucide-react'

import { submitMinistryInterest } from '../../services/ministryService'

import '../../styles/ministry-registration.css'

const TURNSTILE_SITE_KEY =
  import.meta.env.VITE_TURNSTILE_SITE_KEY

const initialForm = {
  full_name: '',
  email: '',
  phone: '',
  church_connection: 'new',
  message: '',
  contact_consent: false,
}

const connectionOptions = [
  {
    value: 'new',
    label: "I'm new to P.D.T.",
  },
  {
    value: 'visitor',
    label: "I've visited before",
  },
  {
    value: 'member',
    label: "I'm a member",
  },
]

export default function MinistryRegistration({
  selectedMinistries = [],
}) {
  const [form, setForm] = useState(initialForm)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(null)
  const [error, setError] = useState('')
  const [turnstileToken, setTurnstileToken] = useState('')
  const [verificationError, setVerificationError] =
    useState('')

  const turnstileRef = useRef(null)
  const submissionLock = useRef(false)

  const enabled = Boolean(TURNSTILE_SITE_KEY)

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
    setForm(initialForm)
    setSubmitted(null)
    setError('')
    setTurnstileToken('')
    setVerificationError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (submissionLock.current) return

    setError('')

    if (!enabled) {
      setError(
        'Registration is temporarily unavailable.'
      )
      return
    }

    if (!selectedMinistries.length) {
      setError('Please select at least one ministry.')
      return
    }

    if (!form.full_name.trim()) {
      setError('Please enter your full name.')
      return
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        form.email.trim()
      )
    ) {
      setError('Please enter a valid email address.')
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
        setError('Please enter a valid phone number.')
        return
      }
    }

    if (form.message.trim().length > 2000) {
      setError(
        'Your message must be 2000 characters or fewer.'
      )
      return
    }

    if (!form.contact_consent) {
      setError(
        'Please agree to be contacted about your ministry interests.'
      )
      return
    }

    if (!turnstileToken) {
      setError('Please complete security verification.')
      return
    }

    // Preserve the selections at the moment of submission.

    const ministrySnapshot = selectedMinistries.map(
      (ministry) => ({
        id: ministry.id,
        name: ministry.name,
      })
    )

    submissionLock.current = true
    setSubmitting(true)

    try {
      await submitMinistryInterest(
        form,
        ministrySnapshot.map((ministry) => ministry.id),
        turnstileToken
      )

      setSubmitted({
        name: form.full_name.trim(),
        ministries: ministrySnapshot,
      })

      setForm(initialForm)
      setTurnstileToken('')
      setVerificationError('')

    } catch (submissionError) {
      setError(
        submissionError.message ||
          'Unable to submit your registration. Please try again.'
      )

      resetVerification()

    } finally {
      submissionLock.current = false
      setSubmitting(false)
    }
  }

  return (
    <div className="ministry-registration">

      <AnimatePresence mode="wait" initial={false}>

        {submitted ? (

          <motion.div
            key="success"
            className="ministry-registration-success"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            role="status"
          >
            <div className="ministry-success-icon">
              <CheckCircle2 size={42} />
            </div>

            <span className="ministry-registration-eyebrow">
              YOU TOOK THE NEXT STEP
            </span>

            <h2>Welcome to the journey.</h2>

            <p>
              Thank you, {submitted.name}. Your ministry
              interests have been received. Our team can
              now connect with you about your next steps.
            </p>

            <div className="ministry-submitted-list">

              {submitted.ministries.map((ministry) => (
                <span key={ministry.id}>
                  <CheckCircle2 size={16} />
                  {ministry.name}
                </span>
              ))}

            </div>

            <button
              type="button"
              className="ministry-registration-reset"
              onClick={resetForm}
            >
              Submit Another Registration
              <ArrowRight size={17} />
            </button>

          </motion.div>

        ) : (

          <motion.div
            key="registration"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >

            {/* FORM HEADER */}

            <div className="ministry-registration-header">

              <div className="ministry-registration-icon">
                <HeartHandshake size={28} />
              </div>

              <span className="ministry-registration-eyebrow">
                TAKE THE NEXT STEP
              </span>

              <h2>Let's get connected.</h2>

              <p>
                Every gift has a purpose. Tell us a little
                about yourself, and let us help you find
                your place at P.D.T.
              </p>

            </div>

            {/* SELECTED MINISTRIES */}

            <div className="ministry-registration-summary">

              <span>
                YOUR SELECTED MINISTRIES
              </span>

              <div className="ministry-registration-chips">

                {selectedMinistries.map((ministry) => (
                  <div
                    key={ministry.id}
                    className="ministry-registration-chip"
                  >
                    <CheckCircle2 size={15} />
                    {ministry.name}
                  </div>
                ))}

                {!selectedMinistries.length && (
                  <p>No ministries selected yet.</p>
                )}

              </div>

            </div>

            <form
              className="ministry-registration-form"
              onSubmit={handleSubmit}
            >

              <fieldset
                className="ministry-registration-fields"
                disabled={submitting}
              >

                {/* CONTACT INFORMATION */}

                <div className="ministry-registration-field">

                  <label htmlFor="ministry-full-name">
                    Full name <span>*</span>
                  </label>

                  <div className="ministry-input-wrapper">

                    <UserRound size={18} />

                    <input
                      id="ministry-full-name"
                      type="text"
                      autoComplete="name"
                      placeholder="Your full name"
                      maxLength={100}
                      value={form.full_name}
                      onChange={(event) =>
                        updateField(
                          'full_name',
                          event.target.value
                        )
                      }
                      required
                    />

                  </div>

                </div>

                <div className="ministry-registration-grid">

                  <div className="ministry-registration-field">

                    <label htmlFor="ministry-email">
                      Email address <span>*</span>
                    </label>

                    <div className="ministry-input-wrapper">

                      <Mail size={18} />

                      <input
                        id="ministry-email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        maxLength={254}
                        value={form.email}
                        onChange={(event) =>
                          updateField(
                            'email',
                            event.target.value
                          )
                        }
                        required
                      />

                    </div>

                  </div>

                  <div className="ministry-registration-field">

                    <label htmlFor="ministry-phone">
                      Phone number
                      <small>Optional</small>
                    </label>

                    <div className="ministry-input-wrapper">

                      <Phone size={18} />

                      <input
                        id="ministry-phone"
                        type="tel"
                        autoComplete="tel"
                        placeholder="(000) 000-0000"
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

                  </div>

                </div>

                {/* CHURCH CONNECTION */}

                <fieldset className="ministry-connection-fieldset">

                  <legend>
                    What's your connection to P.D.T.?
                  </legend>

                  <div className="ministry-connection-options">

                    {connectionOptions.map((option) => (

                      <label
                        key={option.value}
                        className={`ministry-connection-option ${
                          form.church_connection === option.value
                            ? 'selected'
                            : ''
                        }`}
                      >

                        <input
                          type="radio"
                          name="church_connection"
                          value={option.value}
                          checked={
                            form.church_connection === option.value
                          }
                          onChange={() =>
                            updateField(
                              'church_connection',
                              option.value
                            )
                          }
                        />

                        <span>{option.label}</span>

                      </label>

                    ))}

                  </div>

                </fieldset>

                {/* ADDITIONAL INFORMATION */}

                <div className="ministry-registration-field">

                  <label htmlFor="ministry-message">
                    Anything you'd like us to know?
                    <small>Optional</small>
                  </label>

                  <textarea
                    id="ministry-message"
                    rows={5}
                    maxLength={2000}
                    placeholder="Tell us about your interests, gifts, or how you'd like to serve..."
                    value={form.message}
                    onChange={(event) =>
                      updateField(
                        'message',
                        event.target.value
                      )
                    }
                  />

                  <div className="ministry-character-count">
                    {form.message.length} / 2000
                  </div>

                </div>

                {/* PRIVACY NOTICE */}

                <div className="ministry-privacy-notice">

                  <ShieldCheck size={22} />

                  <div>
                    <strong>Your information matters.</strong>

                    <p>
                      Your registration is available to
                      authorized church administrators for
                      ministry follow-up. Please do not include
                      sensitive personal or medical information.
                    </p>

                    <p>
                      For children's or youth ministries,
                      please provide the adult parent or
                      guardian's contact information.
                    </p>
                  </div>

                </div>

                {/* CONTACT CONSENT */}

                <label className="ministry-consent">

                  <input
                    type="checkbox"
                    checked={form.contact_consent}
                    onChange={(event) =>
                      updateField(
                        'contact_consent',
                        event.target.checked
                      )
                    }
                    required
                  />

                  <span>
                    I agree to be contacted by P.D.T.
                    regarding my selected ministry interests.
                  </span>

                </label>

              </fieldset>

              {/* SECURITY VERIFICATION */}

              {enabled ? (

                <div className="ministry-verification">

                  <div className="ministry-verification-header">
                    <ShieldCheck size={18} />
                    <span>Security verification</span>
                  </div>

                  <Turnstile
                    ref={turnstileRef}
                    siteKey={TURNSTILE_SITE_KEY}
                    options={{
                      theme: 'dark',
                      size: 'flexible',
                      action: 'ministry_interest',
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
                        'Security verification timed out.'
                      )
                    }}
                  />

                  {turnstileToken && (
                    <div className="ministry-verification-success">
                      <CheckCircle2 size={16} />
                      Security verification complete
                    </div>
                  )}

                  {verificationError && (
                    <div
                      className="ministry-verification-error"
                      role="alert"
                    >
                      <AlertCircle size={17} />

                      <span>{verificationError}</span>

                      <button
                        type="button"
                        disabled={submitting}
                        onClick={resetVerification}
                      >
                        Retry
                      </button>
                    </div>
                  )}

                </div>

              ) : (

                <div className="ministry-registration-error">
                  <AlertCircle size={18} />
                  Registration is temporarily unavailable.
                </div>

              )}

              {/* SUBMISSION ERROR */}

              {error && (
                <div
                  className="ministry-registration-error"
                  role="alert"
                >
                  <AlertCircle size={18} />
                  <span>{error}</span>
                </div>
              )}

              {/* SUBMIT BUTTON */}

              <button
                type="submit"
                className="ministry-registration-submit"
                disabled={
                  !enabled ||
                  submitting ||
                  !turnstileToken ||
                  !form.contact_consent ||
                  !form.full_name.trim() ||
                  !form.email.trim() ||
                  !selectedMinistries.length
                }
              >

                {submitting ? (
                  <>
                    <LoaderCircle
                      size={20}
                      className="ministry-registration-spinner"
                    />
                    Submitting Your Interests...
                  </>
                ) : (
                  <>
                    Submit My Interests
                    <ArrowRight size={20} />
                  </>
                )}

              </button>

              <p className="ministry-registration-footer">
                Your next chapter starts with a connection.
              </p>

            </form>

          </motion.div>

        )}

      </AnimatePresence>

    </div>
  )
}
