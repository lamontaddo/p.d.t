
import {
  MapPin,
  Users,
  PlayCircle,
  HeartHandshake,
  Church,
  Gift,
  CalendarDays,
  Mail,
  BookOpen,
} from 'lucide-react'

export const churchNavigation = [
  {
    id: 'visit',
    title: 'Plan a Visit',
    prompt: 'I want to visit',
    path: '/visit',
    icon: MapPin,
    description: 'Discover what to expect when you worship with us.',
    response: 'We would love to welcome you to P.D.T.',
    keywords: [
      'visit', 'service', 'time', 'location',
      'address', 'directions', 'sunday', 'where',
    ],
  },
  {
    id: 'leaders',
    title: 'Our Leaders',
    prompt: 'Meet our leaders',
    path: '/leaders',
    icon: Users,
    description: 'Meet the leadership and heart behind P.D.T.',
    response: 'Let me introduce you to our leadership.',
    keywords: [
      'pastor', 'bishop', 'leader', 'leaders',
      'first lady', 'leadership', 'minister',
      'dr clark',
    ],
  },
  {
    id: 'beliefs',
    title: 'What We Believe',
    prompt: 'What do you believe?',
    path: '/what-we-believe',
    icon: BookOpen,
    description: 'Discover the foundation of our faith.',
    response: 'Let us share our Affirmation of Faith with you.',
    keywords: [
      'believe',
      'belief',
      'beliefs',
      'faith',
      'affirmation',
      'affirmation of faith',
      'statement of faith',
      'what we believe',
      'what do you believe',
      'doctrine',
      'doctrines',
      'core beliefs',
      'christian beliefs',
      'bible',
      'scripture',
      'salvation',
      'trinity',
      'about pdt',
      'about the church',
      'tell me about pdt',
      'tell me about the church',
      'who are you',
      'who we are',
      'what does pdt believe',
    ],
  },
  {
    id: 'watch',
    title: 'Watch',
    prompt: 'Watch a message',
    path: '/watch',
    icon: PlayCircle,
    description: 'Experience worship and explore our messages.',
    response: 'Explore our worship experiences and messages.',
    keywords: [
      'watch', 'sermon', 'message', 'video',
      'stream', 'online', 'live', 'youtube',
    ],
  },
  {
    id: 'prayer',
    title: 'Prayer',
    prompt: 'I need prayer',
    path: '/prayer',
    icon: HeartHandshake,
    description: 'You do not have to walk alone.',
    response: 'We would love to connect with you in prayer.',
    keywords: [
      'pray', 'prayer', 'healing', 'struggling',
      'encouragement', 'support',
    ],
  },
  {
    id: 'ministries',
    title: 'Get Connected',
    prompt: 'Find my community',
    path: '/ministries',
    icon: Church,
    description: 'Discover opportunities to belong, serve and grow.',
    response: 'Let’s explore how you can get connected.',
    keywords: [
      'ministry', 'ministries', 'join', 'member',
      'community', 'serve', 'volunteer', 'connect',
    ],
  },
  {
    id: 'give',
    title: 'Give',
    prompt: 'I want to give',
    path: '/give',
    icon: Gift,
    description:
      'Give with purpose and support the mission and ministry of P.D.T.',
    response:
      'Thank you for your generosity. Let me show you how to give through Cash App.',
    keywords: [
      'give',
      'giving',
      'donate',
      'donation',
      'donations',
      'tithe',
      'tithes',
      'tithing',
      'offering',
      'offerings',
      'contribute',
      'contribution',
      'generosity',
      'cash app',
      'cashapp',
      'cashtag',
      'gpdtcogic',
      'online giving',
      'give online',
      'how can i give',
      'how do i give',
      'sow a seed',
      'financial support',
      'support the church',
      'support the ministry',
      'make a donation',
    ],
  },
  {
    id: 'events',
    title: 'Events',
    prompt: 'What’s happening?',
    path: '/events',
    icon: CalendarDays,
    description: 'Discover upcoming gatherings and experiences.',
    response: 'Let’s see what’s happening at P.D.T.',
    keywords: [
      'event', 'events', 'calendar', 'happening',
      'weekend', 'conference', 'upcoming',
    ],
  },
  {
    id: 'contact',
    title: 'Contact',
    prompt: 'Contact the church',
    path: '/contact',
    icon: Mail,
    description: 'We would love to hear from you.',
    response: 'Let’s help you get in touch.',
    keywords: [
      'contact', 'email', 'phone', 'call',
      'office', 'reach',
    ],
  },
]

/* ========================================
   NORMALIZE ASSISTANT INPUT
======================================== */

function normalizeText(value) {
  return value
    .toLowerCase()
    .replace(/\bp\.d\.t\.?/g, 'pdt')
    .replace(/[’']/g, '')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/* ========================================
   RESOLVE CHURCH INTENT
======================================== */

export function resolveChurchIntent(input) {
  const normalized = normalizeText(input)

  if (!normalized) return null

  const words = normalized.split(/\s+/)

  const matches = churchNavigation
    .map((item) => ({
      ...item,

      score: item.keywords.reduce((score, keyword) => {
        const normalizedKeyword = normalizeText(keyword)
        const isPhrase = normalizedKeyword.includes(' ')

        const match = isPhrase
          ? ` ${normalized} `.includes(
              ` ${normalizedKeyword} `
            )
          : words.includes(normalizedKeyword)

        if (!match) return score

        // Specific phrases carry more weight.
        return score + (isPhrase ? 5 : 1)
      }, 0),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)

  return matches[0] || null
}
