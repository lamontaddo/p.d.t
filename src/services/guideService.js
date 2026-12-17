import {
  churchNavigation,
  resolveChurchIntent,
} from '../data/churchNavigation'

import {
  churchInfo,
  churchAddress,
  churchMaps,
} from '../data/churchInfo'

import {
  getScripture,
  searchBibleText,
  parseScriptureReference,
} from './bibleService'

import {
  searchScriptureTopics,
} from './topicService'

function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/\bp\.d\.t\.?/g, 'pdt')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function containsAny(value, phrases) {
  const text = ` ${normalize(value)} `

  return phrases.some((phrase) =>
    text.includes(` ${normalize(phrase)} `)
  )
}

function navigationResult(id) {
  const destination = churchNavigation.find(
    (item) => item.id === id
  )

  if (!destination) return null

  return {
    type: 'navigation',
    destination,
  }
}

const DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]

function formatTime(time) {
  const [hours, minutes] = time.split(':').map(Number)

  const period = hours >= 12 ? 'PM' : 'AM'
  const hour = hours % 12 || 12

  return `${hour}:${String(minutes).padStart(2, '0')} ${period}`
}

function formatSchedule(item) {
  return {
    id: item.id,
    title: item.title,
    day: DAYS[item.day],
    time: formatTime(item.time),
    description: item.description || '',
    recurrence: item.occurrence === 3
      ? 'Every third Sunday'
      : 'Weekly',
  }
}

function scheduleResult(items, title = 'Worship & Service Times') {
  return {
    type: 'church-info',
    id: 'schedule',
    title,
    description: 'All times are Eastern Time.',
    schedule: items.map(formatSchedule),
    actions: [
      {
        label: 'Plan a Visit',
        path: '/visit',
      },
    ],
  }
}

function addressResult() {
  return {
    type: 'church-info',
    id: 'location',
    title: 'Visit Greater P.D.T.',
    description: churchInfo.fullName,
    address: churchAddress,
    actions: [
      {
        label: 'Get Directions',
        url: churchMaps.google,
      },
      {
        label: 'Plan a Visit',
        path: '/visit',
      },
    ],
  }
}

function hasScriptureIntent(query) {
  return containsAny(query, [
    'scripture',
    'scriptures',
    'bible',
    'bible verse',
    'bible verses',
    'verse',
    'verses',
    'what does god say',
    'word of god',
  ])
}

function cleanScriptureQuery(query) {
  return String(query)
    .replace(
      /^(?:please\s+)?(?:show me|give me|find me|find|search for|i need|i want)\s+/i,
      ''
    )
    .replace(
      /^(?:what does (?:the bible|god) say about)\s+/i,
      ''
    )
    .replace(
      /^(?:bible\s+)?(?:scriptures?|verses?)\s*(?:about|on|for|regarding)?\s*/i,
      ''
    )
    .replace(/[?!.]+$/, '')
    .trim()
}

function resolveChurchInformation(query) {
  const normalized = normalize(query)

  if (containsAny(normalized, [
    'where is the church',
    'where are you located',
    'where is pdt',
    'church address',
    'church location',
    'address',
    'location',
    'directions',
    'how do i get there',
  ])) {
    return addressResult()
  }

  if (containsAny(normalized, [
    'choir rehearsal',
    'praise team rehearsal',
    'choir practice',
    'music rehearsal',
  ])) {
    return scheduleResult(
      churchInfo.schedule.filter(
        (item) => item.category === 'music'
      ),
      'Choir & Praise Team Rehearsal'
    )
  }

  if (containsAny(normalized, [
    'sunday school',
  ])) {
    return scheduleResult(
      churchInfo.schedule.filter(
        (item) => item.id === 'sunday-school'
      ),
      'Sunday School'
    )
  }

  if (containsAny(normalized, [
    'noonday prayer',
    'prayer schedule',
    'prayer times',
    'prayer time',
    'intercessory prayer',
  ])) {
    let items = churchInfo.schedule.filter(
      (item) => item.category === 'prayer'
    )

    if (containsAny(normalized, ['noonday prayer'])) {
      items = items.filter(
        (item) => item.title === 'Noonday Prayer'
      )
    }

    if (containsAny(normalized, ['intercessory prayer'])) {
      items = items.filter(
        (item) => item.id === 'intercessory-prayer'
      )
    }

    const day = DAYS.findIndex(
      (name) => containsAny(normalized, [name])
    )

    if (day !== -1) {
      items = items.filter((item) => item.day === day)
    }

    return scheduleResult(items, 'Prayer Schedule')
  }

  if (containsAny(normalized, [
    'table on tuesday',
    'bible study',
    'tuesday service',
  ])) {
    return scheduleResult(
      churchInfo.schedule.filter(
        (item) => item.id === 'table-on-tuesday'
      ),
      'Table on Tuesday'
    )
  }

  if (containsAny(normalized, [
    'service time',
    'service times',
    'service schedule',
    'what time',
    'worship time',
    'worship schedule',
    'church schedule',
    'weekly schedule',
    'sunday service',
    'sunday worship',
    'morning worship',
    'evening worship',
    'when is service',
    'when does church start',
  ])) {
    let items = churchInfo.schedule

    const day = DAYS.findIndex(
      (name) => containsAny(normalized, [name])
    )

    if (day !== -1) {
      items = items.filter(
        (item) => item.day === day
      )
    }

    if (containsAny(normalized, ['morning worship'])) {
      items = items.filter(
        (item) => item.id === 'morning-worship'
      )
    }

    if (containsAny(normalized, ['evening worship'])) {
      items = items.filter(
        (item) => item.id === 'evening-worship'
      )
    }

    return scheduleResult(items)
  }

  return null
}

function resolveExplicitNavigation(query) {
  if (containsAny(query, [
    'request prayer',
    'prayer request',
    'i need prayer',
    'pray for me',
    'pray for us',
    'submit prayer',
    'need someone to pray',
  ])) {
    return navigationResult('prayer')
  }

  if (containsAny(query, [
    'what do you believe',
    'what we believe',
    'what does pdt believe',
    'affirmation of faith',
    'statement of faith',
    'church beliefs',
    'our beliefs',
    'about the church',
    'about pdt',
  ])) {
    return navigationResult('beliefs')
  }

  if (containsAny(query, [
    'join the choir',
    'join choir',
    'join the church',
    'join a ministry',
    'join the ministry',
    'join the praise team',
    'become a member',
    'get connected',
    'volunteer',
    'music ministry',
  ])) {
    return navigationResult('ministries')
  }

  if (containsAny(query, [
    'how do i give',
    'how can i give',
    'i want to give',
    'give online',
    'online giving',
    'cash app',
    'cashapp',
    'cashtag',
    'gpdtcogic',
    'make a donation',
    'donate to the church',
    'pay my tithes',
    'give my offering',
  ])) {
    return navigationResult('give')
  }

  if (containsAny(query, [
    'plan a visit',
    'i want to visit',
    'visit the church',
  ])) {
    return navigationResult('visit')
  }

  if (containsAny(query, [
    'meet our leaders',
    'who is the pastor',
    'who is your pastor',
    'dr clark',
    'co pastor',
    'first lady',
  ])) {
    return navigationResult('leaders')
  }

  if (containsAny(query, [
    'watch a sermon',
    'watch a message',
    'watch service',
    'watch online',
    'live stream',
    'livestream',
  ])) {
    return navigationResult('watch')
  }

  if (containsAny(query, [
    'contact the church',
    'church phone number',
    'church email',
    'contact pdt',
  ])) {
    return navigationResult('contact')
  }

  return null
}

export async function searchGuide(query, options = {}) {
  const cleaned = String(query || '').trim()

  if (!cleaned) {
    return {
      type: 'empty',
      verses: [],
      total: 0,
    }
  }

  const scriptureQuery = cleanScriptureQuery(cleaned)

  // 1. Direct scripture references take priority.
  if (parseScriptureReference(scriptureQuery)) {
    const scripture = await getScripture(scriptureQuery)

    if (scripture) return scripture
  }

  // 2. Explicit scripture searches stay in the Bible.
  if (hasScriptureIntent(cleaned)) {
    const topic = await searchScriptureTopics(cleaned)

    if (topic) return topic

    if (containsAny(scriptureQuery, ['prayer', 'pray'])) {
      const prayer = await searchScriptureTopics(
        'scriptures about prayer'
      )

      if (prayer) return prayer
    }

    return searchBibleText(scriptureQuery, options)
  }

  // 3. Recognize specific church actions.
  const navigation = resolveExplicitNavigation(cleaned)

  if (navigation) return navigation

  // 4. Answer questions using verified church data.
  const information = resolveChurchInformation(cleaned)

  if (information) return information

  // 5. Search curated spiritual topics.
  const topic = await searchScriptureTopics(cleaned)

  if (topic) return topic

  // 6. Preserve existing church navigation.
  const destination = resolveChurchIntent(cleaned)

  if (destination) {
    return {
      type: 'navigation',
      destination,
    }
  }

  // 7. Fall back to a full Bible text search.
  return searchBibleText(cleaned, options)
}
