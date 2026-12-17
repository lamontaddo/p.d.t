let bibleCache = null
let loadingPromise = null
let bookIndex = new Map()
let verseIndex = []

export const BIBLE_TRANSLATION = 'KJV'

const BOOK_ALIASES = [
  'gen ge gn',
  'ex exo exod',
  'lev le lv',
  'num nu nm',
  'deut dt deu',
  'josh jos',
  'judg jdg',
  'ruth ru',
  '1sam 1sa 1sm',
  '2sam 2sa 2sm',
  '1kings 1kgs 1ki',
  '2kings 2kgs 2ki',
  '1chron 1chr 1ch',
  '2chron 2chr 2ch',
  'ezra ezr',
  'neh ne',
  'esth est',
  'job jb',
  'ps psalm psalms psa',
  'prov pr pro',
  'eccl ecc',
  'song sos canticles songofsolomon songofsongs',
  'isa is',
  'jer je',
  'lam la',
  'ezek eze',
  'dan da',
  'hos ho',
  'joel jl',
  'amos am',
  'obad ob',
  'jonah jon',
  'mic mi',
  'nah na',
  'hab hb',
  'zeph zep',
  'hag hg',
  'zech zec',
  'mal ml',
  'matt mt mat',
  'mark mk mr',
  'luke lk lu',
  'john jn joh',
  'acts ac',
  'rom ro',
  '1cor 1co',
  '2cor 2co',
  'gal ga',
  'eph ep',
  'phil php',
  'col co',
  '1thess 1th',
  '2thess 2th',
  '1tim 1ti',
  '2tim 2ti',
  'titus tit',
  'philem phm',
  'heb he',
  'james jas jm',
  '1pet 1pe',
  '2pet 2pe',
  '1john 1jn',
  '2john 2jn',
  '3john 3jn',
  'jude jud',
  'rev re revelation revelations',
]

function normalizeBook(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/^(first|i)\s+/i, '1 ')
    .replace(/^(second|ii)\s+/i, '2 ')
    .replace(/^(third|iii)\s+/i, '3 ')
    .replace(/[^a-z0-9]/g, '')
}

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function createVerse(book, chapter, verse, text) {
  return {
    id: `${book.name}-${chapter}-${verse}`,
    book: book.name,
    chapter,
    verse,
    reference: `${book.name} ${chapter}:${verse}`,
    text: text.trim(),
    translation: BIBLE_TRANSLATION,
  }
}

function buildIndexes(bible) {
  bookIndex = new Map()
  verseIndex = []

  bible.forEach((book, bookNumber) => {
    const aliases = [
      book.name,
      book.abbrev,
      ...(BOOK_ALIASES[bookNumber] || '').split(' '),
    ]

    aliases.forEach((alias) => {
      const key = normalizeBook(alias)

      if (key) {
        bookIndex.set(key, book)
      }
    })

    book.chapters.forEach((chapter, chapterIndex) => {
      chapter.forEach((text, verseIndexNumber) => {
        const verse = createVerse(
          book,
          chapterIndex + 1,
          verseIndexNumber + 1,
          text
        )

        verseIndex.push({
          ...verse,
          searchableText: normalizeText(verse.text),
        })
      })
    })
  })
}

export async function loadBible() {
  if (bibleCache) return bibleCache
  if (loadingPromise) return loadingPromise

  loadingPromise = (async () => {
    const response = await fetch(
      `${import.meta.env.BASE_URL}bible/kjv.json`
    )

    if (!response.ok) {
      throw new Error('Unable to load the Bible.')
    }

    const raw = await response.text()

    const bible = JSON.parse(
      raw.replace(/^\uFEFF/, '')
    )

    if (
      !Array.isArray(bible) ||
      bible.length !== 66 ||
      !bible.every(
        (book) =>
          typeof book.name === 'string' &&
          Array.isArray(book.chapters) &&
          book.chapters.every(
            (chapter) =>
              Array.isArray(chapter) &&
              chapter.every(
                (verse) => typeof verse === 'string'
              )
          )
      )
    ) {
      throw new Error('Invalid Bible dataset.')
    }

    buildIndexes(bible)

    bibleCache = bible

    return bibleCache
  })()

  try {
    return await loadingPromise
  } finally {
    loadingPromise = null
  }
}

export function parseScriptureReference(query) {
  const cleaned = String(query || '')
    .trim()
    .replace(/[–—]/g, '-')

  const match = cleaned.match(
    /^(.+?)\s*(\d+)(?:\s*:\s*(\d+)(?:\s*-\s*(\d+))?)?$/
  )

  if (!match) return null

  return {
    book: match[1].trim(),
    chapter: Number(match[2]),
    startVerse: match[3] ? Number(match[3]) : null,
    endVerse: match[4] ? Number(match[4]) : null,
  }
}

export async function getScripture(query) {
  const reference = parseScriptureReference(query)

  if (!reference) return null

  await loadBible()

  const book = bookIndex.get(
    normalizeBook(reference.book)
  )

  if (!book) return null

  const chapter = book.chapters[reference.chapter - 1]

  if (!chapter) {
    return {
      type: 'error',
      message: `${book.name} has ${book.chapters.length} chapters.`,
      verses: [],
    }
  }

  const start = reference.startVerse ?? 1

  const end =
    reference.endVerse ??
    reference.startVerse ??
    chapter.length

  if (
    start < 1 ||
    end < start ||
    end > chapter.length
  ) {
    return {
      type: 'error',
      message: `${book.name} ${reference.chapter} contains verses 1–${chapter.length}.`,
      verses: [],
    }
  }

  const verses = chapter
    .slice(start - 1, end)
    .map((text, index) =>
      createVerse(
        book,
        reference.chapter,
        start + index,
        text
      )
    )

  const title = !reference.startVerse
    ? `${book.name} ${reference.chapter}`
    : start === end
      ? `${book.name} ${reference.chapter}:${start}`
      : `${book.name} ${reference.chapter}:${start}-${end}`

  return {
    type: 'scripture',
    title,
    translation: BIBLE_TRANSLATION,
    verses,
    total: verses.length,
  }
}

export async function searchBibleText(
  query,
  { limit = 20, offset = 0 } = {}
) {
  const search = normalizeText(query)

  if (!search) {
    return {
      type: 'search',
      title: '',
      verses: [],
      total: 0,
    }
  }

  await loadBible()

  const words = search.split(' ')

  const matches = []

  for (const verse of verseIndex) {
    const text = ` ${verse.searchableText} `

    const exactMatch = text.includes(` ${search} `)

    const allWordsMatch = words.every(
      (word) => text.includes(` ${word} `)
    )

    if (!exactMatch && !allWordsMatch) continue

    matches.push({
      verse,
      score: exactMatch ? 2 : 1,
    })
  }

  matches.sort((a, b) => b.score - a.score)

  const verses = matches
    .slice(offset, offset + limit)
    .map(({ verse }) => {
      const { searchableText, ...result } = verse
      return result
    })

  return {
    type: 'search',
    title: `Scriptures matching "${query.trim()}"`,
    translation: BIBLE_TRANSLATION,
    verses,
    total: matches.length,
    limit,
    offset,
  }
}

export async function searchBible(query, options = {}) {
  const cleaned = String(query || '').trim()

  if (!cleaned) {
    return {
      type: 'empty',
      verses: [],
      total: 0,
    }
  }

  const scripture = await getScripture(cleaned)

  if (scripture) return scripture

  return searchBibleText(cleaned, options)
}
