
import { supabase } from '../lib/supabase'

const FLYER_BUCKET = 'event-flyers'
const MAX_FILE_SIZE = 5 * 1024 * 1024

const ALLOWED_IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

const VALID_STATUSES = ['draft', 'published']

const PUBLIC_EVENT_COLUMNS = [
  'id',
  'title',
  'description',
  'category',
  'location',
  'starts_at',
  'ends_at',
  'all_day',
  'image_path',
  'is_featured',
  'status',
  'created_at',
  'updated_at',
].join(',')

// =========================================
// EVENT CATEGORIES
// =========================================

export const eventCategories = [
  { value: 'general', label: 'General' },
  { value: 'worship', label: 'Worship' },
  { value: 'prayer', label: 'Prayer' },
  { value: 'conference', label: 'Conference' },
  { value: 'outreach', label: 'Outreach' },
  { value: 'fellowship', label: 'Fellowship' },
  { value: 'youth', label: 'Youth' },
  { value: 'special', label: 'Special Event' },
]

export function getEventCategoryLabel(value) {
  return (
    eventCategories.find(
      (category) => category.value === value
    )?.label || 'General'
  )
}

// =========================================
// GET PUBLIC UPCOMING EVENTS
// =========================================

export async function getUpcomingEvents({
  limit = 50,
  category = 'all',
} = {}) {
  const now = new Date().toISOString()

  let query = supabase
    .from('events')
    .select(PUBLIC_EVENT_COLUMNS)
    .eq('status', 'published')
    .or(
      `ends_at.gte.${now},and(ends_at.is.null,starts_at.gte.${now})`
    )
    .order('starts_at', { ascending: true })
    .order('id', { ascending: true })
    .limit(limit)

  if (category !== 'all') {
    query = query.eq('category', category)
  }

  const { data, error } = await query

  if (error) {
    throw error
  }

  return data ?? []
}

// =========================================
// GET FEATURED EVENTS
// =========================================

export async function getFeaturedEvents() {
  const now = new Date().toISOString()

  const { data, error } = await supabase
    .from('events')
    .select(PUBLIC_EVENT_COLUMNS)
    .eq('status', 'published')
    .eq('is_featured', true)
    .or(
      `ends_at.gte.${now},and(ends_at.is.null,starts_at.gte.${now})`
    )
    .order('starts_at', { ascending: true })
    .limit(5)

  if (error) {
    throw error
  }

  return data ?? []
}

// =========================================
// GET SINGLE PUBLIC EVENT
// =========================================

export async function getPublicEvent(id) {
  const { data, error } = await supabase
    .from('events')
    .select(PUBLIC_EVENT_COLUMNS)
    .eq('id', id)
    .eq('status', 'published')
    .maybeSingle()

  if (error) {
    throw error
  }

  return data
}

// =========================================
// ADMIN: GET ALL EVENTS
// =========================================

export async function getAdminEvents({
  page = 0,
  pageSize = 25,
  status = 'all',
  category = 'all',
  search = '',
  timeframe = 'all',
} = {}) {
  const now = new Date().toISOString()

  let query = supabase
    .from('events')
    .select('*', { count: 'exact' })
    .order('starts_at', { ascending: false })
    .order('id', { ascending: false })

  if (status !== 'all') {
    query = query.eq('status', status)
  }

  if (category !== 'all') {
    query = query.eq('category', category)
  }

  if (timeframe === 'upcoming') {
    query = query.or(
      `ends_at.gte.${now},and(ends_at.is.null,starts_at.gte.${now})`
    )
  }

  if (timeframe === 'past') {
    query = query.or(
      `ends_at.lt.${now},and(ends_at.is.null,starts_at.lt.${now})`
    )
  }

  const searchTerm = search
    .trim()
    .slice(0, 100)
    .replace(/[^\p{L}\p{N}\s@.+-]/gu, '')

  if (searchTerm) {
    query = query.or(
      [
        `title.ilike.%${searchTerm}%`,
        `description.ilike.%${searchTerm}%`,
        `location.ilike.%${searchTerm}%`,
      ].join(',')
    )
  }

  const from = page * pageSize
  const to = from + pageSize - 1

  const { data, error, count } =
    await query.range(from, to)

  if (error) {
    throw error
  }

  return {
    events: data ?? [],
    count: count ?? 0,
  }
}

// =========================================
// ADMIN: EVENT STATISTICS
// =========================================

export async function getEventCounts() {
  const now = new Date().toISOString()

  const results = await Promise.all([
    supabase
      .from('events')
      .select('id', {
        count: 'exact',
        head: true,
      }),

    supabase
      .from('events')
      .select('id', {
        count: 'exact',
        head: true,
      })
      .eq('status', 'draft'),

    supabase
      .from('events')
      .select('id', {
        count: 'exact',
        head: true,
      })
      .eq('status', 'published'),

    supabase
      .from('events')
      .select('id', {
        count: 'exact',
        head: true,
      })
      .eq('status', 'published')
      .or(
        `ends_at.gte.${now},and(ends_at.is.null,starts_at.gte.${now})`
      ),

    supabase
      .from('events')
      .select('id', {
        count: 'exact',
        head: true,
      })
      .eq('status', 'published')
      .eq('is_featured', true)
      .or(
        `ends_at.gte.${now},and(ends_at.is.null,starts_at.gte.${now})`
      ),
  ])

  for (const result of results) {
    if (result.error) {
      throw result.error
    }
  }

  return {
    total: results[0].count ?? 0,
    draft: results[1].count ?? 0,
    published: results[2].count ?? 0,
    upcoming: results[3].count ?? 0,
    featured: results[4].count ?? 0,
  }
}

// =========================================
// VALIDATE AND NORMALIZE EVENT DATA
// =========================================

function normalizeEvent(form) {
  const title = String(form.title ?? '').trim()

  const description = String(
    form.description ?? ''
  ).trim()

  const location = String(
    form.location ?? ''
  ).trim()

  const category = form.category || 'general'
  const status = form.status || 'draft'

  if (!title || title.length > 150) {
    throw new Error(
      'Enter an event title between 1 and 150 characters.'
    )
  }

  if (description.length > 10000) {
    throw new Error(
      'Event descriptions cannot exceed 10000 characters.'
    )
  }

  if (location.length > 300) {
    throw new Error(
      'Event locations cannot exceed 300 characters.'
    )
  }

  if (
    !eventCategories.some(
      (item) => item.value === category
    )
  ) {
    throw new Error('Invalid event category.')
  }

  if (!VALID_STATUSES.includes(status)) {
    throw new Error('Invalid event status.')
  }

  if (!form.starts_at) {
    throw new Error(
      'Please select an event start date.'
    )
  }

  const startDate = new Date(form.starts_at)

  if (Number.isNaN(startDate.getTime())) {
    throw new Error('Invalid event start date.')
  }

  let endDate = null

  if (form.ends_at) {
    endDate = new Date(form.ends_at)

    if (Number.isNaN(endDate.getTime())) {
      throw new Error('Invalid event end date.')
    }

    if (endDate <= startDate) {
      throw new Error(
        'The end date must be after the start date.'
      )
    }
  }

  if (form.all_day && !endDate) {
    throw new Error(
      'All-day events require an end date.'
    )
  }

  const imagePath = form.image_path || null

  if (
    imagePath &&
    (
      typeof imagePath !== 'string' ||
      imagePath.length > 500 ||
      !/^flyers\/[a-f0-9-]+\.(jpg|png|webp)$/.test(
        imagePath
      )
    )
  ) {
    throw new Error('Invalid event flyer path.')
  }

  return {
    title,
    description: description || null,
    category,
    location: location || null,
    starts_at: startDate.toISOString(),
    ends_at: endDate
      ? endDate.toISOString()
      : null,
    all_day: Boolean(form.all_day),
    image_path: imagePath,
    is_featured: Boolean(form.is_featured),
    status,
  }
}

// =========================================
// ADMIN: CREATE EVENT
// =========================================

export async function createEvent(form) {
  const event = normalizeEvent(form)

  const { data, error } = await supabase
    .from('events')
    .insert(event)
    .select()
    .single()

  if (error) {
    throw error
  }

  return data
}

// =========================================
// ADMIN: UPDATE EVENT
// =========================================

export async function updateEvent(id, form) {
  const event = normalizeEvent(form)

  const { data, error } = await supabase
    .from('events')
    .update(event)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw error
  }

  return data
}

// =========================================
// ADMIN: PUBLISH OR UNPUBLISH EVENT
// =========================================

export async function updateEventStatus(
  id,
  status
) {
  if (!VALID_STATUSES.includes(status)) {
    throw new Error('Invalid event status.')
  }

  const { data, error } = await supabase
    .from('events')
    .update({ status })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw error
  }

  return data
}

// =========================================
// ADMIN: TOGGLE FEATURED EVENT
// =========================================

export async function updateEventFeatured(
  id,
  isFeatured
) {
  const { data, error } = await supabase
    .from('events')
    .update({
      is_featured: Boolean(isFeatured),
    })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw error
  }

  return data
}

// =========================================
// ADMIN: UPLOAD EVENT FLYER
// =========================================

export async function uploadEventFlyer(file) {
  if (!file || !(file instanceof File)) {
    throw new Error(
      'Please select an event flyer.'
    )
  }

  const extension = ALLOWED_IMAGE_TYPES[file.type]

  if (!extension) {
    throw new Error(
      'Please upload a JPEG, PNG, or WebP image.'
    )
  }

  if (file.size === 0) {
    throw new Error('The selected image is empty.')
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error(
      'Event flyers cannot exceed 5 MB.'
    )
  }

  const path =
    `flyers/${crypto.randomUUID()}.${extension}`

  const { data, error } = await supabase.storage
    .from(FLYER_BUCKET)
    .upload(path, file, {
      cacheControl: '3600',
      contentType: file.type,
      upsert: false,
    })

  if (error) {
    throw error
  }

  return data.path
}

// =========================================
// GET PUBLIC FLYER URL
// =========================================

export function getEventFlyerUrl(path) {
  if (!path) {
    return null
  }

  const { data } = supabase.storage
    .from(FLYER_BUCKET)
    .getPublicUrl(path)

  return data.publicUrl
}

// =========================================
// ADMIN: DELETE EVENT FLYER
// =========================================

export async function deleteEventFlyer(path) {
  if (!path) {
    return
  }

  // Avoid deleting flyers still used by an event.

  const { count, error: referenceError } =
    await supabase
      .from('events')
      .select('id', {
        count: 'exact',
        head: true,
      })
      .eq('image_path', path)

  if (referenceError) {
    throw referenceError
  }

  if (count > 0) {
    throw new Error(
      'This flyer is still attached to an event.'
    )
  }

  const { error } = await supabase.storage
    .from(FLYER_BUCKET)
    .remove([path])

  if (error) {
    throw error
  }
}

// =========================================
// ADMIN: DELETE EVENT
// =========================================

export async function deleteEvent(id) {
  const { data, error } = await supabase
    .from('events')
    .delete()
    .eq('id', id)
    .select('id, image_path')
    .single()

  if (error) {
    throw error
  }

  let flyerCleanupWarning = null

  if (data.image_path) {
    try {
      await deleteEventFlyer(data.image_path)
    } catch {
      flyerCleanupWarning =
        'The event was deleted, but its flyer could not be removed automatically.'
    }
  }

  return {
    id: data.id,
    flyerCleanupWarning,
  }
}
