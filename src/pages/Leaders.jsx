
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from 'motion/react'

import {
  ArrowLeft,
  ArrowUpRight,
  X,
  Sparkles,
} from 'lucide-react'

import { leadershipOptions } from '../data/leadership'

import '../styles/leaders.css'

export default function Leaders() {
  const [selected, setSelected] = useState(null)
  const reduceMotion = useReducedMotion()

  const activeOption = leadershipOptions.find(
    (option) => option.id === selected
  )

  return (
    <main className="leaders-page">
      <Link to="/" className="back-link">
        <ArrowLeft size={18} />
        Back to your guide
      </Link>

      <motion.section
        className="leaders-panel glass-panel"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* PAGE INTRODUCTION */}

        <div className="leaders-heading">
          <span className="eyebrow">
            <span className="status-dot" />
            THE HEART BEHIND P.D.T.
          </span>

          <h1 className="gradient-text">
            Our Leaders
          </h1>

          <p>
            Meet the people who lead, serve and inspire
            our community.
          </p>
        </div>

        
{/* LEADERSHIP VIDEO */}

<motion.div
  className="leaders-video-wrapper"
  initial={{ opacity: 0, scale: 0.98 }}
  animate={{ opacity: 1, scale: 1 }}
  transition={{
    duration: 0.7,
    delay: 0.15,
  }}
>
  {/* Blurred ambient video layer */}

  <video
    className="leaders-video-ambient"
    src="/videos/our-leaders.mp4"
    muted
    loop
    playsInline
    preload="metadata"
    aria-hidden="true"
    tabIndex={-1}
  />

  {/* Ambient shading */}

  <div className="leaders-video-overlay" />

  {/* Main video layer */}

  <video
    className="leaders-video"
    src="/videos/our-leaders.mp4"
    autoPlay={!reduceMotion}
    loop
    muted
    playsInline
    controls
    preload="metadata"
    aria-label="P.D.T. leadership introduction"
    onPlay={(event) => {
      const ambient = event.currentTarget.parentElement
        .querySelector('.leaders-video-ambient')

      if (ambient) {
        ambient.currentTime = event.currentTarget.currentTime
        ambient.play().catch(() => {})
      }
    }}
    onPause={(event) => {
      const ambient = event.currentTarget.parentElement
        .querySelector('.leaders-video-ambient')

      ambient?.pause()
    }}
    onSeeked={(event) => {
      const ambient = event.currentTarget.parentElement
        .querySelector('.leaders-video-ambient')

      if (ambient) {
        ambient.currentTime = event.currentTarget.currentTime
      }
    }}
    onRateChange={(event) => {
      const ambient = event.currentTarget.parentElement
        .querySelector('.leaders-video-ambient')

      if (ambient) {
        ambient.playbackRate = event.currentTarget.playbackRate
      }
    }}
    onTimeUpdate={(event) => {
      const ambient = event.currentTarget.parentElement
        .querySelector('.leaders-video-ambient')

      if (
        ambient &&
        Math.abs(
          ambient.currentTime - event.currentTarget.currentTime
        ) > 0.3
      ) {
        ambient.currentTime = event.currentTarget.currentTime
      }
    }}
  />
</motion.div>


        {/* CONTEXTUAL NAVIGATION */}

        <div className="leaders-guide-heading">
          <Sparkles size={19} />

          <h2>Get to know our leadership.</h2>

          <p>What would you like to explore?</p>
        </div>

        <div className="leaders-options">
          {leadershipOptions.map((option, index) => {
            const Icon = option.icon
            const isActive = selected === option.id

            return (
              <motion.button
                key={option.id}
                type="button"
                className={`leader-option glass-panel ${
                  isActive ? 'leader-option--active' : ''
                }`}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.4,
                  delay: 0.2 + index * 0.08,
                }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                aria-expanded={isActive}
                onClick={() =>
                  setSelected(
                    isActive ? null : option.id
                  )
                }
              >
                <div className="leader-option-icon">
                  <Icon size={24} strokeWidth={1.4} />
                </div>

                <div className="leader-option-text">
                  <h3>{option.title}</h3>
                  <p>{option.description}</p>
                </div>

                <ArrowUpRight
                  size={18}
                  className="leader-option-arrow"
                />
              </motion.button>
            )
          })}
        </div>

        {/* EXPANDABLE CONTENT */}

        <AnimatePresence mode="wait">
          {activeOption && (
            <motion.article
              key={activeOption.id}
              className="leader-detail glass-panel"
              initial={{
                opacity: 0,
                y: 15,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                y: -10,
              }}
              transition={{ duration: 0.3 }}
            >
              <button
                type="button"
                className="leader-detail-close"
                aria-label="Close leadership information"
                onClick={() => setSelected(null)}
              >
                <X size={22} />
              </button>

              <span className="eyebrow">
                {activeOption.eyebrow}
              </span>

              <h2 className="gradient-text">
                {activeOption.title}
              </h2>

              <p>{activeOption.content}</p>
            </motion.article>
          )}
        </AnimatePresence>
      </motion.section>

      <footer className="leaders-footer">
        FAITH. LEADERSHIP. PURPOSE.
      </footer>
    </main>
  )
}
