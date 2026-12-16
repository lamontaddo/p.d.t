
import { supabase } from '../lib/supabase'

import {
  contactCategories,
  contactStatuses,
} from '../data/contactCategories'

// =========================================
// PUBLIC CONTACT SUBMISSION
// =========================================

export async function submitContactMessage(
  form,
  turnstileToken
) {
  if (!turnstileToken) {
    throw new Error(
      'Please complete the security verification.'
    )
  }

  const { data, error } =
    await supabase.functions.invoke(
      'submit-contact-message',
      {
        body: {
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          phone: form.phone?.trim() || null,
          category: form.category,
          subject: form.subject.trim(),
          message: form.message.trim(),
          contact_consent:
            form.contact_consent === true,
          turnstileToken,
        },
      }
    )

  if (error) {
    let errorMessage =
      'Unable to send your message. Please try again.'

    if (error.context instanceof Response) {
      try {
        const response = await error.context.json()

        if (response?.error) {
          errorMessage = response.error
        }
      } catch {
        // Use the default error message.
      }
    }

    throw new Error(errorMessage)
  }

  if (!data?.success) {
    throw new Error(
      data?.error ||
        'Unable to send your message.'
    )
  }

  return data
}

// =========================================
// ADMIN: GET CONTACT MESSAGES
// =========================================

export async function getContactMessages({
  page = 0,
  pageSize = 25,
  status = 'all',
  category = 'all',
  search = '',
} = {}) {
  let query = supabase
    .from('contact_messages')
    .select('*', { count: 'exact' })
    .order('created_at', {
      ascending: false,
    })
    .order('id', {
      ascending: false,
    })

  if (status !== 'all') {
    query = query.eq('status', status)
  }

  if (category !== 'all') {
    query = query.eq('category', category)
  }

  const searchTerm = search
    .trim()
    .slice(0, 100)
    .replace(/[^\p{L}\p{N}\s@.+-]/gu, '')

  if (searchTerm) {
    const pattern = `%${searchTerm}%`

    query = query.or(
      [
        `full_name.ilike.${pattern}`,
        `email.ilike.${pattern}`,
        `phone.ilike.${pattern}`,
        `subject.ilike.${pattern}`,
        `message.ilike.${pattern}`,
      ].join(',')
    )
  }

  const from = page * pageSize
  const to = from + pageSize - 1

  const { data, error, count } =
    await query.range(from, to)

  if (error) {
    throw new Error(
      'Unable to load contact messages.'
    )
  }

  return {
    messages: data || [],
    count: count || 0,
  }
}

// =========================================
// ADMIN: GET MESSAGE COUNTS
// =========================================

export async function getContactCounts() {
  const statuses = [
    'new',
    'reviewed',
    'responded',
  ]

  const results = await Promise.all(
    statuses.map(async (status) => {
      const { count, error } = await supabase
        .from('contact_messages')
        .select('id', {
          count: 'exact',
          head: true,
        })
        .eq('status', status)

      if (error) {
        throw new Error(
          'Unable to load contact message statistics.'
        )
      }

      return [status, count || 0]
    })
  )

  const counts = Object.fromEntries(results)

  return {
    ...counts,

    total:
      counts.new +
      counts.reviewed +
      counts.responded,
  }
}

// =========================================
// ADMIN: UPDATE MESSAGE STATUS
// =========================================

export async function updateContactStatus(
  id,
  status
) {
  const validStatus = contactStatuses.some(
    (item) => item.value === status
  )

  if (!validStatus) {
    throw new Error('Invalid message status.')
  }

  const { data, error } = await supabase
    .from('contact_messages')
    .update({ status })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw new Error(
      'Unable to update message status.'
    )
  }

  return data
}

// =========================================
// ADMIN: UPDATE PRIVATE NOTES
// =========================================

export async function updateContactNotes(
  id,
  notes
) {
  const normalizedNotes = notes.trim()

  if (normalizedNotes.length > 5000) {
    throw new Error(
      'Administrative notes cannot exceed 5,000 characters.'
    )
  }

  const { data, error } = await supabase
    .from('contact_messages')
    .update({
      admin_notes: normalizedNotes || null,
    })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw new Error(
      'Unable to save administrative notes.'
    )
  }

  return data
}

// =========================================
// ADMIN: DELETE MESSAGE
// =========================================

export async function deleteContactMessage(id) {
  const { data, error } = await supabase
    .from('contact_messages')
    .delete()
    .eq('id', id)
    .select('id')
    .single()

  if (error) {
    throw new Error(
      'Unable to delete the contact message.'
    )
  }

  return data
}

// =========================================
// CATEGORY VALIDATION
// =========================================

export function isValidContactCategory(value) {
  return contactCategories.some(
    (category) => category.value === value
  )
}
