import { scriptureTopics } from '../data/scriptureTopics'
import { getScripture } from './bibleService'

function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function matchScriptureTopics(query) {
  const normalized = normalize(query)

  if (!normalized) return []

  const searchable = ` ${normalized} `

  return scriptureTopics
    .map((topic) => {
      const score = topic.keywords.reduce(
        (total, keyword) => {
          const term = normalize(keyword)

          if (!searchable.includes(` ${term} `)) {
            return total
          }

          return total + term.split(' ').length * 3
        },
        0
      )

      return { ...topic, score }
    })
    .filter((topic) => topic.score > 0)
    .sort((a, b) => b.score - a.score)
}

export async function getTopicScriptures(topicId) {
  const topic = scriptureTopics.find(
    (item) => item.id === topicId
  )

  if (!topic) return null

  const results = await Promise.all(
    topic.references.map((reference) =>
      getScripture(reference)
    )
  )

  const passages = results.filter(
    (result) => result?.type === 'scripture'
  )

  const verses = [
    ...new Map(
      passages
        .flatMap((passage) => passage.verses)
        .map((verse) => [verse.id, verse])
    ).values()
  ]

  return {
    type: 'topic',
    topicId: topic.id,
    title: topic.title,
    translation: 'KJV',
    passages,
    verses,
    total: verses.length,
  }
}

export async function searchScriptureTopics(query) {
  const matches = matchScriptureTopics(query)

  if (!matches.length) return null

  const result = await getTopicScriptures(matches[0].id)

  if (!result) return null

  return {
    ...result,
    relatedTopics: matches.slice(1, 4).map((topic) => ({
      id: topic.id,
      title: topic.title,
    })),
  }
}
