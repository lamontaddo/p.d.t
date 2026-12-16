
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  Sparkles,
  Users,
  Heart,
  Church,
  CalendarDays,
} from 'lucide-react';

import '../styles/beliefs.css';

const exploreOptions = [
  {
    title: 'Our Leaders',
    description: 'Meet the heart behind P.D.T.',
    path: '/leaders',
    icon: Users,
  },
  {
    title: 'Plan a Visit',
    description: 'There is a place for you here.',
    path: '/visit',
    icon: CalendarDays,
  },
  {
    title: 'Our Ministries',
    description: 'Find your place to serve and grow.',
    path: '/ministries',
    icon: Church,
  },
  {
    title: 'Request Prayer',
    description: 'Let us stand in faith with you.',
    path: '/prayer',
    icon: Heart,
  },
];

export default function WhatWeBelieve() {
  return (
    <main className="beliefs-page">
      <Link to="/" className="beliefs-back">
        <ArrowLeft size={16} />
        Back to Home
      </Link>

      <motion.section
        className="beliefs-panel glass-panel"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <header className="beliefs-heading">
          <span className="beliefs-eyebrow">
            THE FOUNDATION OF OUR FAITH
          </span>

          <h1>What We Believe</h1>

          <p>
            United in faith. Grounded in the Word of God.
          </p>
        </header>

        <motion.div
          className="beliefs-video-wrapper"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.15 }}
        >
          <video
  className="beliefs-video"
  src="/videos/what-we-believe-cinematic.mp4"
  controls
  playsInline
  preload="metadata"
  aria-label="P.D.T. Affirmation of Faith"
/>
        </motion.div>

        <div className="beliefs-video-caption">
          <span>P.D.T.</span>
          <h2>Affirmation of Faith</h2>
          <p>Our faith. Our foundation. Our declaration.</p>
        </div>

        <div className="beliefs-divider" />

        <div className="beliefs-guide-heading">
          <Sparkles size={24} />
          <h2>Discover more about P.D.T.</h2>
          <p>Where would you like to go next?</p>
        </div>

        <div className="beliefs-options">
          {exploreOptions.map((option) => {
            const Icon = option.icon;

            return (
              <Link
                key={option.path}
                to={option.path}
                className="belief-option glass-panel"
              >
                <div className="belief-option-icon">
                  <Icon size={22} />
                </div>

                <div className="belief-option-text">
                  <h3>{option.title}</h3>
                  <p>{option.description}</p>
                </div>

                <ArrowUpRight
                  size={18}
                  className="belief-option-arrow"
                />
              </Link>
            );
          })}
        </div>
      </motion.section>

      <footer className="beliefs-footer">
        FAITH · COMMUNITY · PURPOSE
      </footer>
    </main>
  );
}
