import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import {
  ArrowUp,
  ArrowUpRight,
  Sparkles,
  Search,
  LoaderCircle,
} from 'lucide-react'

import AssistantOrb from './AssistantOrb'
import GuideResults from './GuideResults'

import {
  churchNavigation,
} from '../../data/churchNavigation'

import {
  searchGuide,
} from '../../services/guideService'

import {
  getTopicScriptures,
} from '../../services/topicService'

const PAGE_SIZE = 20

const PROMPT_LABELS = {
  '/visit': 'Plan a Visit',
  '/leaders': 'Our Leaders',
  '/what-we-believe': 'Our Beliefs',
  '/watch': 'Watch',
  '/prayer': 'Prayer',
  '/ministries': 'Ministries',
}

export default function ChurchAssistant() {
  const navigate = useNavigate()

  const timerRef = useRef(null)
  const requestRef = useRef(0)
  const busyRef = useRef(false)
  const inputRef = useRef(null)

  const [input, setInput] = useState('')
  const [response, setResponse] = useState('')
  const [active, setActive] = useState(false)

  const [guideOpen, setGuideOpen] = useState(false)
  const [guideQuery, setGuideQuery] = useState('')
  const [guideResult, setGuideResult] = useState(null)
  const [guideLoading, setGuideLoading] = useState(false)
  const [guideError, setGuideError] = useState('')

  useEffect(() => {
    return () => {
      clearTimeout(timerRef.current)
      requestRef.current += 1
      busyRef.current = false
    }
  }, [])

  function closeGuide(restoreFocus = true) {
    requestRef.current += 1
    busyRef.current = false

    setGuideOpen(false)
    setGuideLoading(false)
    setGuideResult(null)
    setGuideError('')
    setActive(false)

    if (restoreFocus === true) {
      requestAnimationFrame(() => {
        inputRef.current?.focus({ preventScroll: true })
      })
    }
  }

  function navigateWithResponse(destination) {
    clearTimeout(timerRef.current)

    requestRef.current += 1
    busyRef.current = true

    setGuideOpen(false)
    setGuideLoading(false)
    setGuideResult(null)
    setGuideError('')

    setActive(true)
    setResponse(destination.response)
    setInput('')

    timerRef.current = setTimeout(() => {
      busyRef.current = false
      setActive(false)
      navigate(destination.path)
    }, 700)
  }

  async function executeSearch(query, fromGuide = false) {
    const cleaned = String(query || '').trim()

    if (!cleaned || busyRef.current) return

    const requestId = ++requestRef.current

    busyRef.current = true

    setActive(true)
    setResponse('')
    setGuideQuery(cleaned)
    setGuideError('')
    setGuideResult(null)
    setGuideLoading(true)

    if (fromGuide) {
      setGuideOpen(true)
    }

    try {
      const result = await searchGuide(cleaned, {
        limit: PAGE_SIZE,
        offset: 0,
      })

      if (requestId !== requestRef.current) return

      if (result.type === 'navigation') {
        navigateWithResponse(result.destination)
        return
      }

      setGuideResult(result)
      setGuideOpen(true)
      setInput('')

    } catch (error) {
      if (requestId !== requestRef.current) return

      console.error('Guide search failed:', error)

      setGuideError(
        'We were unable to load your results. Please try again.'
      )

      setGuideOpen(true)

    } finally {
      if (requestId === requestRef.current) {
        busyRef.current = false
        setActive(false)
        setGuideLoading(false)
      }
    }
  }

  function handleSubmit(event) {
    event.preventDefault()

    if (!input.trim() || busyRef.current) return

    executeSearch(input)
  }

  async function handleLoadMore() {
    if (
      busyRef.current ||
      guideResult?.type !== 'search' ||
      guideResult.verses.length >= guideResult.total
    ) {
      return
    }

    const requestId = ++requestRef.current
    const offset = guideResult.verses.length

    busyRef.current = true

    setGuideLoading(true)
    setGuideError('')

    try {
      const nextPage = await searchGuide(guideQuery, {
        limit: PAGE_SIZE,
        offset,
      })

      if (requestId !== requestRef.current) return

      if (nextPage.type !== 'search') return

      setGuideResult((previous) => {
        if (!previous || previous.type !== 'search') {
          return previous
        }

        const verses = [
          ...new Map(
            [...previous.verses, ...nextPage.verses]
              .map((verse) => [verse.id, verse])
          ).values()
        ]

        return {
          ...previous,
          verses,
          total: nextPage.total,
        }
      })

    } catch (error) {
      if (requestId !== requestRef.current) return

      console.error('Unable to load more scriptures:', error)

      setGuideError(
        'Unable to load more scriptures. Please try again.'
      )

    } finally {
      if (requestId === requestRef.current) {
        busyRef.current = false
        setGuideLoading(false)
      }
    }
  }

  async function handleTopicSelect(topicId) {
    if (busyRef.current) return

    const requestId = ++requestRef.current

    busyRef.current = true

    setGuideLoading(true)
    setGuideError('')
    setGuideResult(null)

    try {
      const result = await getTopicScriptures(topicId)

      if (requestId !== requestRef.current) return

      if (!result) {
        throw new Error('Topic not found')
      }

      setGuideQuery(result.title)
      setGuideResult(result)

    } catch (error) {
      if (requestId !== requestRef.current) return

      console.error('Unable to load topic:', error)

      setGuideError(
        'Unable to load this scripture collection. Please try again.'
      )

    } finally {
      if (requestId === requestRef.current) {
        busyRef.current = false
        setGuideLoading(false)
      }
    }
  }

  return (
    <>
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
          <span className="gradient-text">
            for you here.
          </span>
        </h1>

        <p className="assistant-intro">
          Discover faith. Find community. Grow in purpose.
        </p>

        <form
          className="assistant-input glass-panel"
          onSubmit={handleSubmit}
          aria-busy={active}
        >
          <Search size={22} className="input-icon" />

          <input
            ref={inputRef}
            type="text"
            aria-label="Search scriptures or explore Greater P.D.T."
            placeholder="Search scriptures or explore"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            autoComplete="off"
            maxLength={300}
            disabled={active}
            enterKeyHint="search"
          />

          <motion.button
            type="submit"
            className="send-button"
            aria-label="Search"
            disabled={!input.trim() || active}
            whileTap={{ scale: 0.9 }}
          >
            {active ? (
              <LoaderCircle
                size={22}
                className="guide-spinner"
              />
            ) : (
              <ArrowUp size={22} />
            )}
          </motion.button>
        </form>

        <div
          className="assistant-feedback"
          aria-live="polite"
        >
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

        <p className="prompt-label">
          EXPLORE GREATER P.D.T.
        </p>

        <div className="prompt-grid">
          {churchNavigation.slice(0, 6).map((item, index) => {
            const Icon = item.icon

            return (
              <motion.button
                key={item.id}
                type="button"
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

                <span>
                  {PROMPT_LABELS[item.path] || item.title}
                </span>

                <ArrowUpRight
                  size={15}
                  className="prompt-arrow"
                />
              </motion.button>
            )
          })}
        </div>
      </motion.section>

      {guideOpen && (
        <GuideResults
          query={guideQuery}
          result={guideResult}
          loading={guideLoading}
          error={guideError}
          onClose={closeGuide}
          onSearch={(query) => executeSearch(query, true)}
          onLoadMore={handleLoadMore}
          onTopicSelect={handleTopicSelect}
        />
      )}
    </>
  )
}
