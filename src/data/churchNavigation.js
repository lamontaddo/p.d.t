
import {
    MapPin,
    Users,
    PlayCircle,
    HeartHandshake,
    Church,
    Gift,
    CalendarDays,
    Info,
    Mail,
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
        'pastor', 'bishop', 'leader', 'first lady',
        'leadership', 'minister',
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
      description: 'Support the mission and ministry of P.D.T.',
      response: 'Thank you for your generosity.',
      keywords: [
        'give', 'giving', 'donate', 'donation',
        'tithe', 'tithes', 'offering', 'contribute',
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
      id: 'about',
      title: 'About Us',
      prompt: 'Tell me about P.D.T.',
      path: '/about',
      icon: Info,
      description: 'Discover our identity, mission and vision.',
      response: 'Let me tell you more about P.D.T.',
      keywords: [
        'about', 'history', 'mission', 'vision',
        'beliefs', 'pdt', 'p.d.t.',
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
  
  export function resolveChurchIntent(input) {
    const normalized = input
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .trim()
  
    if (!normalized) return null
  
    const words = normalized.split(/\s+/)
  
    const matches = churchNavigation
      .map((item) => ({
        ...item,
        score: item.keywords.reduce((score, keyword) => {
          const match = keyword.includes(' ')
            ? normalized.includes(keyword)
            : words.includes(keyword)
  
          return score + (match ? 1 : 0)
        }, 0),
      }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
  
    return matches[0] || null
  }
  