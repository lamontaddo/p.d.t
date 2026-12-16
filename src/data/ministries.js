
import {
    Music,
    Flower2,
    Users,
    HeartHandshake,
    HandHelping,
    HeartPulse,
    Handshake,
    Baby,
    Sparkles,
    Heart,
    UserRound,
    Church,
  } from 'lucide-react'
  
  export const ministryCategories = [
    { id: 'all', label: 'All Ministries' },
    { id: 'worship', label: 'Worship' },
    { id: 'service', label: 'Service & Hospitality' },
    { id: 'care', label: 'Care & Support' },
    { id: 'generations', label: 'Generations' },
    { id: 'fellowship', label: 'Fellowship' },
  ]
  
  export const ministries = [
    {
      id: 'music',
      name: 'Music Ministry',
      category: 'worship',
      icon: Music,
      tagline: 'Created to worship.',
      description:
        'Express your faith through music and use your gifts to create an atmosphere of praise and worship.',
      interests: ['music', 'creativity', 'worship', 'serving'],
      image: null,
      leader: null,
      schedule: null,
    },
    {
      id: 'women',
      name: 'Women’s Ministry',
      category: 'fellowship',
      icon: Flower2,
      tagline: 'Stronger together.',
      description:
        'Connect with women of faith through encouragement, fellowship, spiritual growth and meaningful relationships.',
      interests: ['fellowship', 'growth', 'relationships'],
      image: null,
      leader: null,
      schedule: null,
    },
    {
      id: 'men',
      name: 'Men’s Ministry',
      category: 'fellowship',
      icon: Users,
      tagline: 'Men of faith. Men of purpose.',
      description:
        'Build meaningful connections with other men while growing in faith, character, accountability and purpose.',
      interests: ['fellowship', 'growth', 'leadership'],
      image: null,
      leader: null,
      schedule: null,
    },
    {
      id: 'pastoral-care',
      name: 'Pastoral Care',
      category: 'care',
      icon: HeartHandshake,
      tagline: 'Walking alongside you.',
      description:
        'Discover compassionate spiritual support, encouragement and care through the different seasons of life.',
      interests: ['care', 'prayer', 'growth', 'serving'],
      image: null,
      leader: null,
      schedule: null,
    },
    {
      id: 'usher-board',
      name: 'Usher Board',
      category: 'service',
      icon: HandHelping,
      tagline: 'Serving with excellence.',
      description:
        'Help create an orderly, welcoming and comfortable worship experience for every person who enters our doors.',
      interests: ['serving', 'hospitality', 'leadership'],
      image: null,
      leader: null,
      schedule: null,
    },
    {
      id: 'nurses-unit',
      name: 'Nurses Unit',
      category: 'care',
      icon: HeartPulse,
      tagline: 'A heart for care.',
      description:
        'Express compassion through attentive service and support for the well-being of our church community.',
      interests: ['care', 'serving', 'hospitality'],
      image: null,
      leader: null,
      schedule: null,
    },
    {
      id: 'greeters',
      name: 'Greeters',
      category: 'service',
      icon: Handshake,
      tagline: 'Every welcome matters.',
      description:
        'Make every visitor feel seen, valued and welcomed from the moment they arrive at P.D.T.',
      interests: ['hospitality', 'serving', 'fellowship'],
      image: null,
      leader: null,
      schedule: null,
    },
    {
      id: 'children',
      name: 'Children’s Ministry',
      category: 'generations',
      icon: Baby,
      tagline: 'Little hearts. Big faith.',
      description:
        'Help children discover the love of God and develop a foundation of faith that can grow with them throughout life.',
      interests: ['children', 'creativity', 'growth', 'serving'],
      image: null,
      leader: null,
      schedule: null,
    },
    {
      id: 'youth',
      name: 'Youth Ministry',
      category: 'generations',
      icon: Sparkles,
      tagline: 'Faith for the next generation.',
      description:
        'Encourage young people to discover their identity, develop their faith and embrace their God-given purpose.',
      interests: ['youth', 'creativity', 'growth', 'leadership'],
      image: null,
      leader: null,
      schedule: null,
    },
    {
      id: 'seniors',
      name: 'Seniors Ministry',
      category: 'generations',
      icon: Heart,
      tagline: 'Purpose in every season.',
      description:
        'Celebrate wisdom, experience and lasting faith through meaningful connection, encouragement and fellowship.',
      interests: ['seniors', 'fellowship', 'care', 'growth'],
      image: null,
      leader: null,
      schedule: null,
    },
    {
      id: 'singles',
      name: 'Singles Ministry',
      category: 'fellowship',
      icon: UserRound,
      tagline: 'Whole. Purposeful. Connected.',
      description:
        'Build authentic relationships, grow spiritually and embrace a meaningful life of faith and purpose.',
      interests: ['fellowship', 'relationships', 'growth'],
      image: null,
      leader: null,
      schedule: null,
    },
    {
      id: 'married-couples',
      name: 'Married Couples Ministry',
      category: 'fellowship',
      icon: Church,
      tagline: 'Growing together in faith.',
      description:
        'Encourage strong, faith-centered marriages through connection, mutual support and spiritual growth.',
      interests: ['marriage', 'relationships', 'fellowship', 'growth'],
      image: null,
      leader: null,
      schedule: null,
    },
  ]
  
  export const ministryInterests = [
    {
      id: 'music',
      label: 'Music & Singing',
      icon: Music,
    },
    {
      id: 'worship',
      label: 'Praise & Worship',
      icon: Church,
    },
    {
      id: 'serving',
      label: 'Serving Others',
      icon: HandHelping,
    },
    {
      id: 'care',
      label: 'Care & Encouragement',
      icon: HeartHandshake,
    },
    {
      id: 'hospitality',
      label: 'Welcoming People',
      icon: Handshake,
    },
    {
      id: 'children',
      label: 'Working with Children',
      icon: Baby,
    },
    {
      id: 'youth',
      label: 'Empowering Youth',
      icon: Sparkles,
    },
    {
      id: 'seniors',
      label: 'Connecting with Seniors',
      icon: Heart,
    },
    {
      id: 'fellowship',
      label: 'Building Community',
      icon: Users,
    },
    {
      id: 'growth',
      label: 'Spiritual Growth',
      icon: Flower2,
    },
    {
      id: 'relationships',
      label: 'Building Relationships',
      icon: Heart,
    },
    {
      id: 'marriage',
      label: 'Strengthening Marriage',
      icon: HeartHandshake,
    },
    {
      id: 'leadership',
      label: 'Leadership',
      icon: Users,
    },
    {
      id: 'creativity',
      label: 'Creative Expression',
      icon: Sparkles,
    },
    {
      id: 'prayer',
      label: 'Prayer & Spiritual Support',
      icon: Church,
    },
  ]
  
  export function getMinistryById(id) {
    return ministries.find((ministry) => ministry.id === id)
  }
  
  export function getMinistryCategoryLabel(categoryId) {
    return (
      ministryCategories.find(
        (category) => category.id === categoryId
      )?.label || 'Ministry'
    )
  }
  
  export function getRecommendedMinistries(selectedInterests = []) {
    if (!selectedInterests.length) return []
  
    const interests = new Set(selectedInterests)
  
    return ministries
      .map((ministry) => ({
        ...ministry,
        matchScore: ministry.interests.filter((interest) =>
          interests.has(interest)
        ).length,
      }))
      .filter((ministry) => ministry.matchScore > 0)
      .sort((a, b) => b.matchScore - a.matchScore)
  }
  