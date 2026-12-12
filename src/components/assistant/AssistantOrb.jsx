
import { motion } from 'motion/react'
import { Sparkles } from 'lucide-react'

export default function AssistantOrb({ active = false }) {
  return (
    <div
      className={`assistant-orb ${active ? 'is-active' : ''}`}
      aria-hidden="true"
    >
      <motion.div
        className="orb-halo"
        animate={{
          scale: [1, 1.15, 1],
          opacity: [0.35, 0.7, 0.35],
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      <motion.div
        className="orb-ring orb-ring--outer"
        animate={{ rotate: 360 }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: 'linear',
        }}
      />

      <motion.div
        className="orb-ring orb-ring--inner"
        animate={{ rotate: -360 }}
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: 'linear',
        }}
      />

      <motion.div
        className="orb-core"
        animate={{ scale: active ? 1.12 : 1 }}
        transition={{ type: 'spring', stiffness: 180 }}
      >
        <Sparkles size={30} strokeWidth={1.3} />
      </motion.div>
    </div>
  )
}
