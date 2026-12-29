
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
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

import {
  getPublishedVideos,
  getFeaturedVideo,
  getPublicVideo,
  getVideoPlaybackUrl,
  getVideoThumbnailUrl,
  getVideoCategoryLabel,
  videoCategories,
} from '../services/videoService'

import '../styles/watch.css'

const defaultVideo = {
  id: null,
  featured: true,
  category: 'worship',
  duration_seconds: 75,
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

function WatchVideoCard({ video, selected, onSelect }) {
  const [thumbnail, setThumbnail] = useState(null)

  useEffect(() => {
    let active = true

    setThumbnail(null)

    if (video.thumbnail_path) {
      getVideoThumbnailUrl(video.thumbnail_path)
        .then((url) => {
          if (active) setThumbnail(url)
        })
        .catch(() => {})
    }

    return () => {
      active = false
    }
  }, [video.thumbnail_path])

  return (
    <button
      type="button"
      className={`watch-library-card ${selected ? 'selected' : ''}`}
      onClick={() => onSelect(video)}
      aria-pressed={selected}
    >
      <div className="watch-library-media">
        {thumbnail ? (
          <img
            src={thumbnail}
            alt=""
            loading="lazy"
            onError={() => setThumbnail(null)}
          />
        ) : (
          <Film size={34} />
        )}

        <span className="watch-library-play">
          <Play size={20} fill="currentColor" />
        </span>

        {video.duration_seconds && (
          <span className="watch-library-duration">
            {formatTime(video.duration_seconds)}
          </span>
        )}
      </div>

      <div className="watch-library-content">
        <span className="watch-eyebrow">
          {getVideoCategoryLabel(video.category)}
        </span>

        <h3>{video.title}</h3>

        {video.description && (
          <p>{video.description}</p>
        )}

        <span className="watch-library-action">
          {selected ? 'Selected video' : 'Watch video'}
          <ArrowUpRight size={14} />
        </span>
      </div>
    </button>
  )
}

export default function Watch() {
  const videoRef = useRef(null)
  const playerRef = useRef(null)
  const featureRef = useRef(null)
  const [searchParams, setSearchParams] = useSearchParams()

  const requestedVideoId = searchParams.get('video')

  const [featuredVideo, setFeaturedVideo] =
    useState(defaultVideo)

  const [videos, setVideos] = useState([])
  const [category, setCategory] = useState('all')
  const [libraryLoading, setLibraryLoading] = useState(true)
  const [libraryError, setLibraryError] = useState('')
  const [videoLoading, setVideoLoading] = useState(true)
  const [selectionError, setSelectionError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [signedAt, setSignedAt] = useState(0)

  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(false)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(1)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [ended, setEnded] = useState(false)
  const [shared, setShared] = useState(false)
  const [error, setError] = useState('')

  // Load published library videos.
  useEffect(() => {
    let active = true

    setLibraryLoading(true)
    setLibraryError('')

    getPublishedVideos({ limit: 100 })
      .then((result) => {
        if (active) setVideos(result)
      })
      .catch(() => {
        if (active) {
          setLibraryError('Unable to load the video library.')
        }
      })
      .finally(() => {
        if (active) setLibraryLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadKey])

  // Resolve the selected or featured video.
  useEffect(() => {
    let active = true

    videoRef.current?.pause()

    setVideoLoading(true)
    setSelectionError('')
    setPlaying(false)
    setStarted(false)
    setEnded(false)
    setCurrentTime(0)
    setDuration(0)
    setShared(false)
    setError('')

    async function loadVideo() {
      try {
        let selected = null

        if (requestedVideoId) {
          const validId =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
              .test(requestedVideoId)

          if (validId) {
            selected = await getPublicVideo(requestedVideoId)
          }

          if (!selected && active) {
            setSelectionError(
              'This video is unavailable. Showing the featured experience instead.'
            )
          }
        }

        if (!selected) {
          selected = await getFeaturedVideo()
        }

        if (!active) return

        if (!selected) {
          setFeaturedVideo(defaultVideo)
          setSignedAt(0)
          return
        }

        const [src, poster] = await Promise.all([
          getVideoPlaybackUrl(selected.video_path),
          selected.thumbnail_path
            ? getVideoThumbnailUrl(selected.thumbnail_path)
                .catch(() => null)
            : Promise.resolve(null),
        ])

        if (!active) return

        setFeaturedVideo({
          ...selected,
          src,
          poster: poster || undefined,
        })

        setSignedAt(Date.now())
      } catch {
        if (!active) return

        setFeaturedVideo(defaultVideo)
        setSignedAt(0)

        setSelectionError(
          'Unable to load the requested video. Showing Experience P.D.T.'
        )
      } finally {
        if (active) setVideoLoading(false)
      }
    }

    loadVideo()

    return () => {
      active = false
    }
  }, [requestedVideoId, reloadKey])

  // Preserve volume when the video source changes.
  useEffect(() => {
    const media = videoRef.current

    if (media) {
      media.volume = volume
      media.muted = muted
    }
  }, [featuredVideo.src, volume, muted])

  function selectVideo(video) {
    videoRef.current?.pause()

    const next = new URLSearchParams(searchParams)
    next.set('video', video.id)

    if (requestedVideoId === video.id) {
      setReloadKey((value) => value + 1)
    } else {
      setSearchParams(next, { preventScrollReset: true })
    }

    featureRef.current?.scrollIntoView({
      behavior: window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  function returnToFeatured() {
    const next = new URLSearchParams(searchParams)
    next.delete('video')

    setSearchParams(next, { preventScrollReset: true })
  }

  const filteredVideos = videos.filter(
    (video) => category === 'all' ||
      video.category === category
  )

  async function togglePlayback() {
    if (videoLoading) return

    // Refresh an aging signed URL before starting playback.
    if (
      featuredVideo.id &&
      signedAt &&
      Date.now() - signedAt > 50 * 60 * 1000 &&
      videoRef.current?.paused
    ) {
      setReloadKey((value) => value + 1)
      return
    }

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
    const shareUrl = new URL(window.location.href)

    if (featuredVideo.id) {
      shareUrl.searchParams.set('video', featuredVideo.id)
    } else {
      shareUrl.searchParams.delete('video')
    }

    const url = shareUrl.toString()

    try {
      if (navigator.share) {
        await navigator.share({
          title: featuredVideo.title,
          text: 'Watch this video from Greater P.D.T.',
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
        ref={featureRef}
        aria-busy={videoLoading}
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.15 }}
      >
        <div
          className="watch-ambient"
          style={{
            backgroundImage: featuredVideo.poster
              ? `url(${featuredVideo.poster})`
              : 'none',
          }}
        />

        <div
          className="watch-player"
          ref={playerRef}
        >
          <div className="watch-video-stage">

            <video
              key={featuredVideo.src}
              ref={videoRef}
              src={featuredVideo.src}
              poster={featuredVideo.poster}
              preload={featuredVideo.id ? 'none' : 'metadata'}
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
                setPlaying(false)
                setError('The video could not be loaded. Please reload the video.')
              }}
            />

            {videoLoading && (
              <div className="watch-player-loading" role="status">
                Loading video...
              </div>
            )}

            {!playing && !videoLoading && (
              <div
                className={`watch-play-overlay ${
                  started ? 'has-started' : ''
                }`}
              >
                {!started && (
                  <span className="watch-feature-label">
                    {featuredVideo.featured
                      ? 'FEATURED EXPERIENCE'
                      : 'P.D.T. MEDIA'}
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
                  {featuredVideo.id ? 'VIDEO' : 'HD'}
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

              {featuredVideo.id && (
                <button
                  type="button"
                  className="watch-retry-button"
                  onClick={() => setReloadKey((value) => value + 1)}
                >
                  Reload video
                </button>
              )}
            </p>
          )}
        </div>

        {/* VIDEO INFORMATION */}

        <div className="watch-feature-info">

          <div className="watch-feature-description">
            <span className="watch-eyebrow">
              {featuredVideo.featured
                ? 'FEATURED VIDEO'
                : 'NOW WATCHING'}
            </span>

            <h2>{featuredVideo.title}</h2>

            <div className="watch-video-meta">
              <span>
                {featuredVideo.id
                  ? getVideoCategoryLabel(featuredVideo.category)
                  : 'HD 720p'}
              </span>

              <span className="watch-meta-dot" />

              <span>
                {formatTime(
                  duration || featuredVideo.duration_seconds || 0
                )}
              </span>
            </div>

            <p>{featuredVideo.description}</p>
          </div>

          <button
            type="button"
            className="watch-share"
            disabled={videoLoading}
            onClick={shareVideo}
          >
            {shared
              ? <Check size={18} />
              : <Share2 size={18} />}

            {shared ? 'Shared' : 'Share'}
          </button>

        </div>
      </motion.section>

      {selectionError && (
        <p className="watch-library-status" role="status">
          {selectionError}
        </p>
      )}

      {/* PUBLISHED VIDEO LIBRARY */}

      <section className="watch-library">
        <div className="watch-library-heading">
          <div className="watch-section-heading">
            <span className="watch-eyebrow">
              FAITH ON DEMAND
            </span>

            <h2>Explore our media.</h2>

            <p>
              Moments of worship, encouragement and the Word.
            </p>
          </div>

          {requestedVideoId && (
            <button
              type="button"
              className="watch-share"
              onClick={returnToFeatured}
            >
              <Film size={17} />
              Featured video
            </button>
          )}
        </div>

        <div
          className="watch-library-filters"
          aria-label="Filter videos by category"
        >
          {[
            { value: 'all', label: 'All' },
            ...videoCategories,
          ].map((item) => (
            <button
              key={item.value}
              type="button"
              className={`watch-filter ${
                category === item.value ? 'active' : ''
              }`}
              aria-pressed={category === item.value}
              onClick={() => setCategory(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {libraryLoading ? (
          <div className="watch-library-empty" role="status">
            Loading videos...
          </div>
        ) : libraryError ? (
          <div className="watch-library-empty" role="alert">
            <Film size={30} />
            <p>{libraryError}</p>

            <button
              type="button"
              className="watch-share"
              onClick={() => setReloadKey((value) => value + 1)}
            >
              Try again
            </button>
          </div>
        ) : filteredVideos.length ? (
          <div className="watch-library-grid">
            {filteredVideos.map((video) => (
              <WatchVideoCard
                key={video.id}
                video={video}
                selected={featuredVideo.id === video.id}
                onSelect={selectVideo}
              />
            ))}
          </div>
        ) : (
          <div className="watch-library-empty">
            <Film size={32} />

            <h3>
              {category === 'all'
                ? 'More moments are coming.'
                : 'No videos in this category yet.'}
            </h3>

            <p>
              Check back for new videos from P.D.T.
            </p>

            {category !== 'all' && (
              <button
                type="button"
                className="watch-share"
                onClick={() => setCategory('all')}
              >
                View all videos
              </button>
            )}
          </div>
        )}
      </section>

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
