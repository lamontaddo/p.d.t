
import { supabase } from '../lib/supabase'

const VALID_STATUSES = [
  'new',
  'contacted',
  'connected',
]

// =========================================
// PUBLIC MINISTRY REGISTRATION
// =========================================

export async function submitMinistryInterest(
  form,
  ministryIds,
  turnstileToken
) {
  const { data, error } = await supabase.functions.invoke(
    'submit-ministry-interest',
    {
      body: {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        ministry_ids: [...new Set(ministryIds)],
        church_connection: form.church_connection,
        message: form.message.trim() || null,
        contact_consent: form.contact_consent,
        turnstileToken,
      },
    }
  )

  if (error) {
    let message =
      'Unable to submit your ministry interests. Please try again.'

    if (error.context instanceof Response) {
      try {
        const response = await error.context.json()

        if (response.error) {
          message = response.error
        }
      } catch {
        // Use fallback error message
      }
    }

    throw new Error(message)
  }

  if (!data?.success) {
    throw new Error(
      'Unable to confirm your registration.'
    )
  }

  return data
}

// =========================================
// GET MINISTRY CONNECTIONS
// =========================================

export async function getMinistryConnections({
  page = 0,
  pageSize = 25,
  status = 'all',
  ministry = 'all',
  connection = 'all',
  search = '',
} = {}) {
  let query = supabase
    .from('ministry_connections')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })

  // Filter by follow-up status

  if (status !== 'all') {
    query = query.eq('status', status)
  }

  // Filter by selected ministry

  if (ministry !== 'all') {
    query = query.contains('ministry_ids', [ministry])
  }

  // Filter by church connection

  if (connection !== 'all') {
    query = query.eq('church_connection', connection)
  }

  // Search registration information

  const searchTerm = search
    .trim()
    .slice(0, 100)
    .replace(/[^\p{L}\p{N}\s@.+-]/gu, '')

  if (searchTerm) {
    query = query.or(
      [
        `full_name.ilike.%${searchTerm}%`,
        `email.ilike.%${searchTerm}%`,
        `phone.ilike.%${searchTerm}%`,
        `message.ilike.%${searchTerm}%`,
      ].join(',')
    )
  }

  // Pagination

  const from = page * pageSize
  const to = from + pageSize - 1

  const { data, error, count } = await query.range(
    from,
    to
  )

  if (error) {
    throw error
  }

  return {
    connections: data ?? [],
    count: count ?? 0,
  }
}

// =========================================
// GET DASHBOARD COUNTS
// =========================================

export async function getMinistryCounts() {
  const results = await Promise.all(
    VALID_STATUSES.map((status) =>
      supabase
        .from('ministry_connections')
        .select('id', {
          count: 'exact',
          head: true,
        })
        .eq('status', status)
    )
  )

  for (const result of results) {
    if (result.error) {
      throw result.error
    }
  }

  const counts = {
    new: results[0].count ?? 0,
    contacted: results[1].count ?? 0,
    connected: results[2].count ?? 0,
  }

  return {
    ...counts,
    total:
      counts.new +
      counts.contacted +
      counts.connected,
  }
}

// =========================================
// UPDATE CONNECTION STATUS
// =========================================

export async function updateMinistryStatus(
  id,
  status
) {
  if (!VALID_STATUSES.includes(status)) {
    throw new Error('Invalid ministry connection status.')
  }

  const { data, error } = await supabase
    .from('ministry_connections')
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
// SAVE PRIVATE ADMIN NOTES
// =========================================

export async function updateMinistryNotes(
  id,
  notes
) {
  if (typeof notes !== 'string') {
    throw new Error('Invalid administrator notes.')
  }

  const cleanNotes = notes.trim()

  if (cleanNotes.length > 5000) {
    throw new Error(
      'Administrator notes cannot exceed 5000 characters.'
    )
  }

  const { data, error } = await supabase
    .from('ministry_connections')
    .update({
      admin_notes: cleanNotes || null,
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
// DELETE MINISTRY CONNECTION
// =========================================

export async function deleteMinistryConnection(id) {
  const { data, error } = await supabase
    .from('ministry_connections')
    .delete()
    .eq('id', id)
    .select('id')
    .single()

  if (error) {
    throw error
  }

  return data
}
