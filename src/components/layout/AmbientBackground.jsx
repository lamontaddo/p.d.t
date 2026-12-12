
import { useReducedMotion } from 'motion/react'

export default function AmbientBackground() {
  const reduceMotion = useReducedMotion()

  return (
    <div className="ambient-background" aria-hidden="true">
      {!reduceMotion && (
        <video
          className="ambient-video"
          src="/videos/clark.MP4"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          disablePictureInPicture
        />
      )}

      <div className="ambient-overlay" />
      <div className="ambient-vignette" />
    </div>
  )
}
