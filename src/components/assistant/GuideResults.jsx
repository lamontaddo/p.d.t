import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Church,
  X,
  Search,
  Copy,
  Check,
  Share2,
  ArrowUpRight,
  HeartHandshake,
  MapPin,
  CalendarDays,
  Clock,
  LoaderCircle,
} from 'lucide-react'

import '../../styles/guide-results.css'

function PassageCard({ passage }) {
  const [copied, setCopied] = useState(false)
  const [notice, setNotice] = useState('')
  const timerRef = useRef(null)

  useEffect(() => {
    return () => clearTimeout(timerRef.current)
  }, [])

  const text = [
    passage.title,
    ...passage.verses.map(
      (verse) => `${verse.verse}. ${verse.text}`
    ),
    'King James Version (KJV)',
  ].join('\n\n')

  async function copyPassage() {
    try {
      await navigator.clipboard.writeText(text)

      setCopied(true)
      setNotice('')

      clearTimeout(timerRef.current)

      timerRef.current = setTimeout(
        () => setCopied(false),
        2000
      )
    } catch {
      setNotice('Unable to copy. You can select the scripture text manually.')
    }
  }

  async function sharePassage() {
    if (!navigator.share) {
      await copyPassage()
      return
    }

    try {
      await navigator.share({
        title: passage.title,
        text,
      })
    } catch (error) {
      if (error.name !== 'AbortError') {
        setNotice('Sharing is unavailable. Try copying the scripture.')
      }
    }
  }

  return (
    <article className="guide-passage">
      <div className="guide-passage-header">
        <h3>{passage.title}</h3>
        <span>KJV</span>
      </div>

      <div className="guide-verses">
        {passage.verses.map((verse) => (
          <p key={verse.id}>
            <sup>{verse.verse}</sup>
            {verse.text}
          </p>
        ))}
      </div>

      <div className="guide-passage-actions">
        <button
          type="button"
          onClick={copyPassage}
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? 'Copied' : 'Copy'}
        </button>

        <button
          type="button"
          onClick={sharePassage}
        >
          <Share2 size={16} />
          Share
        </button>
      </div>

      <div className="guide-notice" aria-live="polite">
        {notice}
      </div>
    </article>
  )
}

function ChurchInformation({ result, onClose }) {
  return (
    <div className="guide-church-info">
      {result.description && (
        <p className="guide-description">
          {result.description}
        </p>
      )}

      {result.address && (
        <div className="guide-info-card">
          <MapPin size={24} />

          <div>
            <h3>Our Location</h3>
            <p>{result.address}</p>
          </div>
        </div>
      )}

      {result.schedule?.map((item) => (
        <article
          key={item.id}
          className="guide-schedule-card"
        >
          <div className="guide-schedule-icon">
            <CalendarDays size={22} />
          </div>

          <div>
            <h3>{item.title}</h3>

            <p>
              <Clock size={14} />
              {item.day} at {item.time}
            </p>

            {item.description && (
              <p>{item.description}</p>
            )}

            <span>{item.recurrence}</span>
          </div>
        </article>
      ))}

      {result.schedule?.length === 0 && (
        <div className="guide-empty">
          No regular services are listed for that day.
        </div>
      )}

      <div className="guide-info-actions">
        {result.actions?.map((action) =>
          action.url ? (
            <a
              key={action.label}
              href={action.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {action.label}
              <ArrowUpRight size={17} />
            </a>
          ) : (
            <Link
              key={action.label}
              to={action.path}
              onClick={onClose}
            >
              {action.label}
              <ArrowUpRight size={17} />
            </Link>
          )
        )}
      </div>
    </div>
  )
}

export default function GuideResults({
  query = '',
  result = null,
  loading = false,
  error = '',
  onClose,
  onSearch,
  onLoadMore,
  onTopicSelect,
}) {
  const dialogRef = useRef(null)
  const bodyRef = useRef(null)
  const [search, setSearch] = useState(query)

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) return

    const previousOverflow = document.body.style.overflow

    if (!dialog.open) {
      dialog.showModal()
    }

    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow

      if (dialog.open) {
        dialog.close()
      }
    }
  }, [])

  useEffect(() => {
    setSearch(query)
  }, [query])

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 })
  }, [query])

  function handleSubmit(event) {
    event.preventDefault()

    if (!search.trim() || loading) return

    onSearch(search.trim())
  }

  const isChurchInfo = result?.type === 'church-info'

  const passages =
    result?.type === 'topic'
      ? result.passages
      : result?.type === 'scripture'
        ? [result]
        : result?.type === 'search'
          ? result.verses.map((verse) => ({
              title: verse.reference,
              verses: [verse],
            }))
          : []

  const hasMore =
    result?.type === 'search' &&
    result.verses.length < result.total

  return (
    <dialog
      ref={dialogRef}
      className="guide-dialog"
      aria-labelledby="guide-dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <section className="guide-panel">
        <header className="guide-header">
          <div className="guide-brand">
            <div className="guide-brand-icon">
              {isChurchInfo
                ? <Church size={24} />
                : <BookOpen size={24} />}
            </div>

            <div>
              <h2 id="guide-dialog-title">
                {isChurchInfo
                  ? 'Church Guide'
                  : 'Scripture Guide'}
              </h2>

              <p>
                {isChurchInfo
                  ? 'Greater P.D.T.'
                  : 'King James Version'}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="guide-close"
            onClick={onClose}
            aria-label="Close guide"
          >
            <X size={24} />
          </button>
        </header>

        <form
          className="guide-search"
          onSubmit={handleSubmit}
        >
          <Search size={20} />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search scriptures or explore"
            aria-label="Search the church and scripture guide"
            autoComplete="off"
            maxLength={300}
          />

          <button
            type="submit"
            disabled={!search.trim() || loading}
            aria-label="Search"
          >
            {loading
              ? <LoaderCircle size={20} className="guide-spinner" />
              : <ArrowUpRight size={20} />}
          </button>
        </form>

        <div
          className="guide-body"
          ref={bodyRef}
          aria-busy={loading}
        >
          {loading && !result && (
            <div className="guide-loading" role="status">
              <LoaderCircle
                size={32}
                className="guide-spinner"
              />
              <p>Finding your results...</p>
            </div>
          )}

          {error && (
            <div className="guide-error" role="alert">
              {error}
            </div>
          )}

          {result && (
            <>
              <div className="guide-result-heading">
                <span>
                  {isChurchInfo
                    ? 'EXPLORE GREATER P.D.T.'
                    : result.type === 'topic'
                      ? 'SCRIPTURES BY TOPIC'
                      : 'EXPLORE THE WORD'}
                </span>

                <h2>
                  {result.title || 'Search Results'}
                </h2>

                {result.type === 'topic' && (
                  <p>{passages.length} scripture passages</p>
                )}

                {result.type === 'scripture' && (
                  <p>
                    {result.total} {result.total === 1 ? 'verse' : 'verses'}
                  </p>
                )}

                {result.type === 'search' && (
                  <p>
                    Showing {result.verses.length} of {result.total} verses
                  </p>
                )}
              </div>

              {isChurchInfo ? (
                <ChurchInformation
                  result={result}
                  onClose={onClose}
                />
              ) : (
                <>
                  {result.type === 'error' && (
                    <div className="guide-error">
                      {result.message}
                    </div>
                  )}

                  {passages.map((passage) => (
                    <PassageCard
                      key={passage.title}
                      passage={passage}
                    />
                  ))}

                  {!loading &&
                    result.type === 'search' &&
                    passages.length === 0 && (
                      <div className="guide-empty">
                        <BookOpen size={32} />

                        <h3>No matching scriptures</h3>

                        <p>
                          Try a different word, a topic such as
                          faith or healing, or a reference like
                          John 3:16.
                        </p>
                      </div>
                    )}

                  {hasMore && (
                    <button
                      type="button"
                      className="guide-load-more"
                      disabled={loading}
                      onClick={onLoadMore}
                    >
                      {loading ? 'Loading...' : 'Load More Scriptures'}
                    </button>
                  )}

                  {result.relatedTopics?.length > 0 && (
                    <div className="guide-related">
                      <h3>Related Topics</h3>

                      <div>
                        {result.relatedTopics.map((topic) => (
                          <button
                            key={topic.id}
                            type="button"
                            disabled={loading}
                            onClick={() => onTopicSelect(topic.id)}
                          >
                            {topic.title}
                            <ArrowUpRight size={15} />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>

        <footer className="guide-footer">
          <Link to="/prayer" onClick={onClose}>
            <HeartHandshake size={19} />
            Request Prayer
            <ArrowUpRight size={15} />
          </Link>

          <span>Greater P.D.T.</span>
        </footer>
      </section>
    </dialog>
  )
}
