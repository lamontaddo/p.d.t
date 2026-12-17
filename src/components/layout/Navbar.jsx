
import { useState, useEffect } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { Menu, X, ArrowUpRight } from 'lucide-react'

import { churchNavigation } from '../../data/churchNavigation'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') setOpen(false)
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  return (
    <header className="site-header">
      <nav
        className="navbar glass-panel"
        aria-label="Main navigation"
      >
        {/* Brand */}

        <Link to="/" className="brand">
          <span className="brand-mark">Greater P.D.T.</span>
          <span className="brand-subtitle">
            WELCOME HOME
          </span>
        </Link>

        {/* Desktop Navigation */}

        <div className="desktop-navigation">
          <NavLink to="/visit">
            Plan a Visit
          </NavLink>

          <NavLink to="/leaders">
            Our Leaders
          </NavLink>

          <NavLink to="/what-we-believe">
            What We Believe
          </NavLink>

          <NavLink to="/watch">
            Watch
          </NavLink>

          <NavLink to="/events">
            Events
          </NavLink>
        </div>

        {/* Navigation Actions */}

        <div className="nav-actions">
          <Link to="/give" className="nav-give">
            Give <ArrowUpRight size={15} />
          </Link>

          <button
            type="button"
            className="menu-button"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="expanded-navigation"
            onClick={() => setOpen((previous) => !previous)}
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>

      {/* Expanded Navigation */}

      <AnimatePresence>
        {open && (
          <motion.div
            id="expanded-navigation"
            className="expanded-navigation glass-panel"
            initial={{
              opacity: 0,
              y: -10,
              scale: 0.98,
            }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
            }}
            exit={{
              opacity: 0,
              y: -10,
              scale: 0.98,
            }}
          >
            {churchNavigation.map((item) => {
              const Icon = item.icon

              return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  onClick={() => setOpen(false)}
                >
                  <Icon size={19} />

                  <span>{item.title}</span>

                  <ArrowUpRight size={15} />
                </NavLink>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
