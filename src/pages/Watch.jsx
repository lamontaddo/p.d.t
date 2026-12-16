
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'

import {
  ArrowLeft,
  ArrowUpRight,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  RotateCcw,
  CalendarDays,
  MapPin,
  HeartHandshake,
  BookOpen,
  Users,
  Film,
  Share2,
  Check,
} from 'lucide-react'

import '../styles/watch.css'

const featuredVideo = {
  title: 'Experience P.D.T.',
  description:
    'Experience the spirit of worship and discover a place where faith, community and purpose come together.',
  src: '/videos/watch-cinematic.mp4',
  poster: '/images/watch-poster.webp',
}

const exploreOptions = [
  {
    title: 'Plan a Visit',
    description: 'Experience worship with us in person.',
    path: '/visit',
    icon: MapPin,
  },
  {
    title: 'Meet Our Leaders',
    description: 'Discover the heart behind P.D.T.',
    path: '/leaders',
    icon: Users,
  },
  {
    title: 'What We Believe',
    description: 'Explore the foundation of our faith.',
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

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '0:00'

  const minutes = Math.floor(seconds / 60)
  const remaining = Math.floor(seconds % 60)

  return `${minutes}:${String(remaining).padStart(2, '0')}`
}

export default function Watch() {
  const videoRef = useRef(null)
  const playerRef = useRef(null)

  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(false)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(1)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [ended, setEnded] = useState(false)
  const [shared, setShared] = useState(false)
  const [error, setError] = useState('')

  async function togglePlayback() {
    const video = videoRef.current

    if (!video) return

    if (video.paused) {
      try {
        if (video.ended) video.currentTime = 0

        await video.play()
        setError('')
      } catch {
        setError('Unable to play the video. Please try again.')
      }
    } else {
      video.pause()
    }
  }

  function toggleMute() {
    const video = videoRef.current

    if (!video) return

    video.muted = !video.muted
  }

  function changeVolume(event) {
    const video = videoRef.current
    const value = Number(event.target.value)

    if (!video) return

    video.volume = value
    video.muted = value === 0
  }

  function seek(event) {
    const video = videoRef.current

    if (!video || !Number.isFinite(video.duration)) return

    video.currentTime = Number(event.target.value)
    setCurrentTime(video.currentTime)
  }

  function restartVideo() {
    const video = videoRef.current

    if (!video) return

    video.currentTime = 0

    if (video.paused) togglePlayback()
  }

  async function toggleFullscreen() {
    const player = playerRef.current
    const video = videoRef.current

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else if (player?.requestFullscreen) {
        await player.requestFullscreen()
      } else if (video?.webkitEnterFullscreen) {
        video.webkitEnterFullscreen()
      }
    } catch {
      setError('Fullscreen is unavailable on this device.')
    }
  }

  async function shareVideo() {
    const url = window.location.href

    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Experience P.D.T.',
          text: 'Experience worship at P.D.T.',
          url,
        })
      } else {
        await navigator.clipboard.writeText(url)
      }

      setShared(true)
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError('Unable to share this page.')
      }
    }
  }

  const progress = duration
    ? (currentTime / duration) * 100
    : 0

  return (
    <main className="watch-page">

      <Link to="/" className="watch-back">
        <ArrowLeft size={16} />
        Back to Home
      </Link>

      {/* PAGE HEADER */}

      <motion.header
        className="watch-heading"
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <span className="watch-eyebrow">
          <Film size={15} />
          P.D.T. MEDIA EXPERIENCE
        </span>

        <h1>
          Faith beyond
          <span> the walls.</span>
        </h1>

        <p>
          Experience worship and the Word,
          wherever life finds you.
        </p>
      </motion.header>

      {/* FEATURED VIDEO */}

      <motion.section
        className="watch-feature"
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.15 }}
      >
        <div
          className="watch-ambient"
          style={{
            backgroundImage: `url(${featuredVideo.poster})`,
          }}
        />

        <div
          className="watch-player"
          ref={playerRef}
        >
          <div className="watch-video-stage">

            <video
              ref={videoRef}
              src={featuredVideo.src}
              poster={featuredVideo.poster}
              preload="metadata"
              playsInline
              onClick={togglePlayback}
              onPlay={() => {
                setPlaying(true)
                setStarted(true)
                setEnded(false)
              }}
              onPause={() => setPlaying(false)}
              onEnded={() => {
                setPlaying(false)
                setEnded(true)
              }}
              onTimeUpdate={(event) => {
                setCurrentTime(event.currentTarget.currentTime)
              }}
              onLoadedMetadata={(event) => {
                setDuration(event.currentTarget.duration)
              }}
              onDurationChange={(event) => {
                setDuration(event.currentTarget.duration)
              }}
              onVolumeChange={(event) => {
                setMuted(event.currentTarget.muted)
                setVolume(event.currentTarget.volume)
              }}
              onError={() => {
                setError('The video could not be loaded.')
              }}
            />

            {!playing && (
              <div
                className={`watch-play-overlay ${
                  started ? 'has-started' : ''
                }`}
              >
                {!started && (
                  <span className="watch-feature-label">
                    FEATURED EXPERIENCE
                  </span>
                )}

                <motion.button
                  type="button"
                  className="watch-main-play"
                  onClick={togglePlayback}
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.95 }}
                  aria-label={ended ? 'Replay video' : 'Play video'}
                >
                  {ended
                    ? <RotateCcw size={32} />
                    : <Play size={34} fill="currentColor" />}
                </motion.button>

                <span className="watch-play-label">
                  {ended
                    ? 'Watch Again'
                    : started
                      ? 'Resume'
                      : 'Watch Now'}
                </span>
              </div>
            )}
          </div>

          {/* CUSTOM PLAYER CONTROLS */}

          <div className="watch-controls">

            <input
              className="watch-progress"
              type="range"
              min="0"
              max={duration || 0}
              step="0.1"
              value={currentTime}
              onChange={seek}
              disabled={!duration}
              aria-label="Video playback position"
              style={{
                '--watch-progress': `${progress}%`,
              }}
            />

            <div className="watch-control-row">
              <div className="watch-control-group">

                <button
                  type="button"
                  onClick={togglePlayback}
                  aria-label={playing ? 'Pause' : 'Play'}
                >
                  {playing
                    ? <Pause size={21} />
                    : <Play size={21} />}
                </button>

                <button
                  type="button"
                  onClick={restartVideo}
                  aria-label="Restart video"
                  className="watch-restart"
                >
                  <RotateCcw size={18} />
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'Unmute' : 'Mute'}
                >
                  {muted || volume === 0
                    ? <VolumeX size={21} />
                    : <Volume2 size={21} />}
                </button>

                <input
                  type="range"
                  className="watch-volume"
                  min="0"
                  max="1"
                  step="0.05"
                  value={muted ? 0 : volume}
                  onChange={changeVolume}
                  aria-label="Video volume"
                />

                <span className="watch-time">
                  {formatTime(currentTime)}
                  {' / '}
                  {formatTime(duration)}
                </span>
              </div>

              <div className="watch-control-group">

                <span className="watch-quality">
                  HD
                </span>

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label="Toggle fullscreen"
                >
                  <Maximize size={20} />
                </button>

              </div>
            </div>
          </div>

          {error && (
            <p className="watch-error" role="alert">
              {error}
            </p>
          )}
        </div>

        {/* VIDEO INFORMATION */}

        <div className="watch-feature-info">

          <div className="watch-feature-description">
            <span className="watch-eyebrow">
              FEATURED VIDEO
            </span>

            <h2>{featuredVideo.title}</h2>

            <div className="watch-video-meta">
              <span>HD 720p</span>
              <span className="watch-meta-dot" />
              <span>Worship Experience</span>
              <span className="watch-meta-dot" />
              <span>{formatTime(duration || 75)}</span>
            </div>

            <p>{featuredVideo.description}</p>
          </div>

          <button
            type="button"
            className="watch-share"
            onClick={shareVideo}
          >
            {shared
              ? <Check size={18} />
              : <Share2 size={18} />}

            {shared ? 'Shared' : 'Share'}
          </button>

        </div>
      </motion.section>

      {/* INVITATION TO WORSHIP */}

      <section className="watch-invitation">

        <div className="watch-invitation-icon">
          <CalendarDays size={30} />
        </div>

        <div className="watch-invitation-content">
          <span className="watch-eyebrow">
            THERE'S A PLACE FOR YOU HERE
          </span>

          <h2>From your screen to our sanctuary.</h2>

          <p>
            Join us every Sunday at 11:15 AM ET
            for morning worship.
          </p>
        </div>

        <Link
          to="/visit"
          className="watch-primary-button"
        >
          Plan a Visit
          <ArrowUpRight size={18} />
        </Link>

      </section>

      {/* CONTEXTUAL NAVIGATION */}

      <section className="watch-explore">

        <div className="watch-section-heading">
          <span className="watch-eyebrow">
            YOUR JOURNEY CONTINUES
          </span>

          <h2>Stay connected.</h2>

          <p>
            There's more to discover at P.D.T.
          </p>
        </div>

        <div className="watch-explore-grid">
          {exploreOptions.map((option, index) => {
            const Icon = option.icon

            return (
              <motion.div
                key={option.path}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.08 }}
              >
                <Link
                  to={option.path}
                  className="watch-explore-card"
                >
                  <Icon size={26} />

                  <h3>{option.title}</h3>

                  <p>{option.description}</p>

                  <ArrowUpRight
                    size={17}
                    className="watch-explore-arrow"
                  />
                </Link>
              </motion.div>
            )
          })}
        </div>
      </section>

      <footer className="watch-footer">
        FAITH WITHOUT BOUNDARIES
      </footer>

    </main>
  )
}
