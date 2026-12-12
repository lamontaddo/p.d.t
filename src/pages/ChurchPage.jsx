
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'

import { churchNavigation } from '../data/churchNavigation'

export default function ChurchPage({ pageId }) {
  const page = churchNavigation.find(
    (item) => item.id === pageId
  )

  if (!page) return null

  const Icon = page.icon

  return (
    <main className="destination-page">
      <Link to="/" className="back-link">
        <ArrowLeft size={18} />
        Back to your guide
      </Link>

      <motion.section
        className="destination-panel glass-panel"
        initial={{ opacity: 0, y: 30, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6 }}
      >
        <div className="destination-icon">
          <Icon size={36} strokeWidth={1.3} />
        </div>

        <span className="eyebrow">DISCOVER P.D.T.</span>

        <h1 className="gradient-text">{page.title}</h1>

        <p>{page.description}</p>

        <div className="destination-divider" />

        <p className="destination-note">
          More information coming soon.
        </p>

        <Link to="/" className="primary-link">
          Explore P.D.T.
          <ArrowUpRight size={18} />
        </Link>
      </motion.section>
    </main>
  )
}
