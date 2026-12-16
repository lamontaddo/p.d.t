
import { supabase } from '../lib/supabase'


export async function getPrayerRequests({
    page = 0,
    pageSize = 25,
    status = 'all',
    category = 'all',
    search = '',
  } = {}) {
    const from = page * pageSize
    const to = from + pageSize - 1
  
    let query = supabase
      .from('prayer_requests')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
  
    if (status !== 'all') {
      query = query.eq('status', status)
    }
  
    if (category !== 'all') {
      query = query.eq('category', category)
    }
  
    const term = search.trim().slice(0, 100)
      .replace(/[^a-zA-Z0-9\s@_-]/g, '')
  
    if (term) {
      query = query.or(
        `name.ilike.%${term}%,email.ilike.%${term}%,message.ilike.%${term}%`
      )
    }
  
    const { data, error, count } = await query
      .range(from, to)
  
    if (error) throw error
  
    return {
      requests: data ?? [],
      count: count ?? 0,
    }
  }
  

export async function getPrayerCounts() {
  const statuses = ['new', 'reviewed', 'prayed']

  const results = await Promise.all(
    statuses.map((status) =>
      supabase
        .from('prayer_requests')
        .select('id', {
          count: 'exact',
          head: true,
        })
        .eq('status', status)
    )
  )

  results.forEach(({ error }) => {
    if (error) throw error
  })

  const counts = Object.fromEntries(
    statuses.map((status, index) => [
      status,
      results[index].count ?? 0,
    ])
  )

  return {
    ...counts,
    total: counts.new + counts.reviewed + counts.prayed,
  }
}

export async function updatePrayerStatus(id, status) {
  if (!['new', 'reviewed', 'prayed'].includes(status)) {
    throw new Error('Invalid prayer status')
  }

  const { data, error } = await supabase
    .from('prayer_requests')
    .update({ status })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error

  return data
}

export async function deletePrayerRequest(id) {
  const { data, error } = await supabase
    .from('prayer_requests')
    .delete()
    .eq('id', id)
    .select('id')
    .single()

  if (error) throw error

  return data
}


export async function submitPrayerRequest(form, turnstileToken) {
    const { data, error } = await supabase.functions.invoke(
      'submit-prayer-request',
      {
        body: {
          name: form.is_anonymous
            ? null
            : form.name.trim() || null,
  
          email: form.is_anonymous
            ? null
            : form.email.trim() || null,
  
          category: form.category,
          message: form.message.trim(),
          is_anonymous: form.is_anonymous,
          turnstileToken,
        },
      }
    )
  
    if (error) {
      let message = 'Unable to submit your prayer request. Please try again.'
  
      if (error.context instanceof Response) {
        try {
          const response = await error.context.json()
  
          if (response.error) {
            message = response.error
          }
        } catch {
          // Use the default error message.
        }
      }
  
      throw new Error(message)
    }
  
    if (!data?.success) {
      throw new Error('Unable to confirm your submission.')
    }
  
    return data
  }
  
