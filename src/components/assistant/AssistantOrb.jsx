import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Sparkles } from 'lucide-react'

export default function AssistantOrb({ active = false }) {
  const reducedMotion = useReducedMotion()

  const [isMobile, setIsMobile] = useState(() =>
    window.matchMedia('(max-width: 767px)').matches
  )

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 767px)')

    function handleChange(event) {
      setIsMobile(event.matches)
    }

    setIsMobile(mediaQuery.matches)

    mediaQuery.addEventListener('change', handleChange)

    return () => {
      mediaQuery.removeEventListener('change', handleChange)
    }
  }, [])

  if (isMobile) return null

  return (
    <div
      className={`assistant-orb ${active ? 'is-active' : ''}`}
      aria-hidden="true"
    >
      <motion.div
        className="orb-halo"
        animate={
          reducedMotion
            ? { scale: 1, opacity: 0.5 }
            : {
                scale: [1, 1.15, 1],
                opacity: [0.35, 0.7, 0.35],
              }
        }
        transition={{
          duration: reducedMotion ? 0 : 4,
          repeat: reducedMotion ? 0 : Infinity,
          ease: 'easeInOut',
        }}
      />

      <motion.div
        className="orb-ring orb-ring--outer"
        animate={{ rotate: reducedMotion ? 0 : 360 }}
        transition={{
          duration: reducedMotion ? 0 : 18,
          repeat: reducedMotion ? 0 : Infinity,
          ease: 'linear',
        }}
      />

      <motion.div
        className="orb-ring orb-ring--inner"
        animate={{ rotate: reducedMotion ? 0 : -360 }}
        transition={{
          duration: reducedMotion ? 0 : 12,
          repeat: reducedMotion ? 0 : Infinity,
          ease: 'linear',
        }}
      />

      <motion.div
        className="orb-core"
        animate={{
          scale: active && !reducedMotion ? 1.12 : 1,
        }}
        transition={{
          type: 'spring',
          stiffness: 180,
        }}
      >
        <Sparkles size={30} strokeWidth={1.3} />
      </motion.div>
    </div>
  )
}
