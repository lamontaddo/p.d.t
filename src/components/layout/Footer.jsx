import { Link } from 'react-router-dom'

import {
  ArrowUpRight,
  MapPin,
  LockKeyhole,
  Heart,
} from 'lucide-react'

import '../../styles/footer.css'

// =========================================
// FOOTER NAVIGATION
// =========================================

const footerLinks = [
  {
    title: 'Plan a Visit',
    path: '/visit',
  },
  {
    title: 'Our Leaders',
    path: '/leaders',
  },
  {
    title: 'What We Believe',
    path: '/what-we-believe',
  },
  {
    title: 'Watch',
    path: '/watch',
  },
  {
    title: 'Prayer',
    path: '/prayer',
  },
  {
    title: 'Get Connected',
    path: '/ministries',
  },
  {
    title: 'Events',
    path: '/events',
  },
  {
    title: 'Contact',
    path: '/contact',
  },
]

// =========================================
// GLOBAL WEBSITE FOOTER
// =========================================

export default function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="site-footer">

      <div className="site-footer-container">

        {/* DECORATIVE LIGHTING */}

        <div
          className="site-footer-glow"
          aria-hidden="true"
        />

        {/* ===================================
            MAIN FOOTER CONTENT
        =================================== */}

        <div className="site-footer-main">

          {/* CHURCH BRAND */}

          <div className="site-footer-brand-section">

            <Link
              to="/"
              className="site-footer-brand"
            >
              <span className="site-footer-brand-mark">
                P.D.T.
              </span>

              <span className="site-footer-brand-subtitle">
                WELCOME HOME
              </span>
            </Link>

            <h2>
              Greater Praise and Deliverance
              Tabernacle
            </h2>

            <p>
              Church of God in Christ
            </p>

            <div className="site-footer-address">

              <MapPin
                size={19}
                strokeWidth={1.5}
              />

              <address>
                4105 Alton Street
                <br />
                Capitol Heights, MD 20743
              </address>

            </div>

          </div>

          {/* QUICK NAVIGATION */}

          <div className="site-footer-navigation">

            <h3>Explore P.D.T.</h3>

            <nav
              className="site-footer-links"
              aria-label="Footer navigation"
            >
              {footerLinks.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                >
                  {item.title}
                </Link>
              ))}
            </nav>

          </div>

          {/* WORSHIP AND GIVING */}

          <div className="site-footer-connect">

            <h3>There's a place for you here.</h3>

            <span className="site-footer-worship-label">
              SUNDAY MORNING WORSHIP
            </span>

            <div className="site-footer-worship-time">
              11:15 AM
            </div>

            <p>
              Come worship, grow and experience
              the love of Christ with us.
            </p>

            <Link
              to="/give"
              className="site-footer-give"
            >
              <Heart size={17} />

              Give With Purpose

              <ArrowUpRight size={16} />
            </Link>

          </div>

        </div>

        {/* ===================================
            FOOTER DIVIDER
        =================================== */}

        <div
          className="site-footer-divider"
          aria-hidden="true"
        />

        {/* ===================================
            COPYRIGHT AND ADMIN ACCESS
        =================================== */}

        <div className="site-footer-bottom">

          <div className="site-footer-copyright">

            <span>
              © {currentYear} P.D.T.
              All rights reserved.
            </span>

            <span className="site-footer-motto">
              Faith. Love. Community.
            </span>

          </div>

          <Link
            to="/admin/login"
            className="site-footer-admin"
          >
            <LockKeyhole
              size={14}
              strokeWidth={1.7}
            />

            <span>Admin Login</span>

            <ArrowUpRight size={13} />
          </Link>

        </div>

      </div>

    </footer>
  )
}