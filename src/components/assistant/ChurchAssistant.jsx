
import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { ArrowUp, ArrowUpRight, Sparkles, Search } from 'lucide-react'

import AssistantOrb from './AssistantOrb'
import {
  churchNavigation,
  resolveChurchIntent,
} from '../../data/churchNavigation'

export default function ChurchAssistant() {
  const navigate = useNavigate()
  const timerRef = useRef(null)

  const [input, setInput] = useState('')
  const [response, setResponse] = useState('')
  const [active, setActive] = useState(false)

  useEffect(() => {
    return () => clearTimeout(timerRef.current)
  }, [])

  function navigateWithResponse(destination) {
    clearTimeout(timerRef.current)

    setActive(true)
    setResponse(destination.response)
    setInput('')

    timerRef.current = setTimeout(() => {
      setActive(false)
      navigate(destination.path)
    }, 1000)
  }

  function handleSubmit(event) {
    event.preventDefault()

    if (!input.trim() || active) return

    const destination = resolveChurchIntent(input)

    if (!destination) {
      setResponse(
        'I can help you explore service times, leadership, prayer, ministries, events and more.'
      )
      return
    }

    navigateWithResponse(destination)
  }

  return (
    <motion.section
      className="church-assistant"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8 }}
    >
      <AssistantOrb active={active} />

      <div className="eyebrow">
        <span className="status-dot" />
        WELCOME TO GREATER P.D.T.
      </div>

      <h1>
        There's a place
        <br />
        <span className="gradient-text">for you here.</span>
      </h1>

      <p className="assistant-intro">
        Discover faith. Find community. Grow in purpose.
      </p>

      <form
        className="assistant-input glass-panel"
        onSubmit={handleSubmit}
      >
        <Search size={22} className="input-icon" />

        <input
          type="text"
          aria-label="Ask the P.D.T. guide"
          placeholder="Search scriptures or explore"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          autoComplete="off"
          maxLength={300}
          disabled={active}
        />

        <motion.button
          type="submit"
          className="send-button"
          aria-label="Submit question"
          disabled={!input.trim() || active}
          whileTap={{ scale: 0.9 }}
        >
          <ArrowUp size={22} />
        </motion.button>
      </form>

      <div className="assistant-feedback" aria-live="polite">
        <AnimatePresence mode="wait">
          {response && (
            <motion.div
              key={response}
              className="assistant-response glass-panel"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <Sparkles size={18} />
              <span>{response}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <p className="prompt-label">EXPLORE GREATER P.D.T.</p>

      <div className="prompt-grid">
        {churchNavigation.slice(0, 6).map((item, index) => {
          const Icon = item.icon

          return (
            <motion.button
              key={item.id}
              className="prompt-card glass-panel"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: 0.3 + index * 0.08,
                duration: 0.4,
              }}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.97 }}
              disabled={active}
              onClick={() => navigateWithResponse(item)}
            >
              <Icon size={21} strokeWidth={1.5} />

              <span>{({
      '/visit': 'Plan a Visit',
      '/leaders': 'Our Leaders',
      '/what-we-believe': 'Our Beliefs',
      '/watch': 'Watch',
      '/prayer': 'Prayer',
      '/ministries': 'Ministries',
    })[item.path] || item.title}</span>

              <ArrowUpRight
                size={15}
                className="prompt-arrow"
              />
            </motion.button>
          )
        })}
      </div>
    </motion.section>
  )
}
