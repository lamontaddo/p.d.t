
import { createClient } from 'npm:@supabase/supabase-js@2'
import { isIP } from 'node:net'

const allowedOrigins = new Set([
  'https://p-d-t-web.onrender.com',
  'http://localhost:5173',
])

const allowedHostnames = new Set([
  'p-d-t-web.onrender.com',
  'localhost',
])

const allowedMinistries = new Set([
  'music',
  'women',
  'men',
  'pastoral-care',
  'usher-board',
  'nurses-unit',
  'greeters',
  'children',
  'youth',
  'seniors',
  'singles',
  'married-couples',
])

const allowedConnections = new Set([
  'new',
  'visitor',
  'member',
])

const MAX_BODY_BYTES = 24000

// CLIENT IP

function getClientIp(req: Request): string | null {
  const ip = req.headers
    .get('cf-connecting-ip')
    ?.trim()

  if (!ip || !isIP(ip)) {
    return null
  }

  return ip
}

// SECURE IP HASHING

async function hashClientIp(
  ip: string,
  secret: string
): Promise<string> {
  const encoder = new TextEncoder()

  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    {
      name: 'HMAC',
      hash: 'SHA-256',
    },
    false,
    ['sign']
  )

  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(`ministry-interest:${ip}`)
  )

  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

// MAIN EDGE FUNCTION

Deno.serve(async (req) => {
  const origin = req.headers.get('origin') || ''

  const corsHeaders = {
    'Access-Control-Allow-Origin':
      allowedOrigins.has(origin) ? origin : '',
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Expose-Headers': 'Retry-After',
    'Vary': 'Origin',
    'Cache-Control': 'no-store',
  }

  function respond(
    status: number,
    body: Record<string, unknown>,
    extraHeaders: Record<string, string> = {}
  ) {
    return new Response(JSON.stringify(body), {
      status,
      headers: {
        ...corsHeaders,
        ...extraHeaders,
        'Content-Type': 'application/json',
      },
    })
  }

  // VALIDATE ORIGIN

  if (!allowedOrigins.has(origin)) {
    return respond(403, {
      error: 'Origin not allowed.',
    })
  }

  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    })
  }

  if (req.method !== 'POST') {
    return respond(405, {
      error: 'Method not allowed.',
    })
  }

  try {
    const contentType =
      req.headers.get('content-type') || ''

    if (
      contentType.split(';')[0].trim().toLowerCase()
      !== 'application/json'
    ) {
      return respond(415, {
        error: 'Invalid content type.',
      })
    }

    const contentLength = Number(
      req.headers.get('content-length') || 0
    )

    if (contentLength > MAX_BODY_BYTES) {
      return respond(413, {
        error: 'Request is too large.',
      })
    }

    // READ REQUEST WITH SIZE LIMIT

    const reader = req.body?.getReader()

    if (!reader) {
      return respond(400, {
        error: 'Missing request body.',
      })
    }

    const decoder = new TextDecoder()
    let rawBody = ''
    let totalBytes = 0

    while (true) {
      const { done, value } = await reader.read()

      if (done) break

      totalBytes += value.byteLength

      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel()

        return respond(413, {
          error: 'Request is too large.',
        })
      }

      rawBody += decoder.decode(value, {
        stream: true,
      })
    }

    rawBody += decoder.decode()

    let body

    try {
      body = JSON.parse(rawBody)
    } catch {
      return respond(400, {
        error: 'Invalid request.',
      })
    }

    if (
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body)
    ) {
      return respond(400, {
        error: 'Invalid request.',
      })
    }

    // EXTRACT REGISTRATION DATA

    const {
      full_name,
      email,
      phone,
      ministry_ids,
      church_connection,
      message,
      contact_consent,
      turnstileToken,
    } = body

    // VALIDATE FULL NAME

    if (
      typeof full_name !== 'string' ||
      full_name.trim().length === 0 ||
      full_name.trim().length > 100
    ) {
      return respond(400, {
        error: 'Please enter your full name.',
      })
    }

    const cleanName = full_name.trim()

    // VALIDATE EMAIL

    if (
      typeof email !== 'string' ||
      email.trim().length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return respond(400, {
        error: 'Please enter a valid email address.',
      })
    }

    const cleanEmail = email.trim().toLowerCase()

    // VALIDATE OPTIONAL PHONE

    if (
      phone != null &&
      (
        typeof phone !== 'string' ||
        phone.trim().length > 30
      )
    ) {
      return respond(400, {
        error: 'Invalid phone number.',
      })
    }

    const cleanPhone = phone?.trim() || null

    if (cleanPhone) {
      const digits = cleanPhone.replace(/\D/g, '')

      if (
        !/^[+\d\s().-]+$/.test(cleanPhone) ||
        digits.length < 7 ||
        digits.length > 15
      ) {
        return respond(400, {
          error: 'Please enter a valid phone number.',
        })
      }
    }

    // VALIDATE MINISTRY SELECTIONS

    if (
      !Array.isArray(ministry_ids) ||
      ministry_ids.length === 0 ||
      ministry_ids.length > 12
    ) {
      return respond(400, {
        error: 'Please select at least one ministry.',
      })
    }

    const validMinistries = ministry_ids.every(
      (id: unknown) =>
        typeof id === 'string' &&
        allowedMinistries.has(id)
    )

    if (!validMinistries) {
      return respond(400, {
        error: 'Invalid ministry selection.',
      })
    }

    const cleanMinistryIds = [...new Set(ministry_ids)]

    if (
      cleanMinistryIds.length !== ministry_ids.length
    ) {
      return respond(400, {
        error: 'Duplicate ministry selections are not allowed.',
      })
    }

    // VALIDATE CHURCH CONNECTION

    if (
      typeof church_connection !== 'string' ||
      !allowedConnections.has(church_connection)
    ) {
      return respond(400, {
        error: 'Please select your connection to P.D.T.',
      })
    }

    // VALIDATE OPTIONAL MESSAGE

    if (
      message != null &&
      (
        typeof message !== 'string' ||
        message.trim().length > 2000
      )
    ) {
      return respond(400, {
        error: 'Your message must be 2000 characters or fewer.',
      })
    }

    const cleanMessage = message?.trim() || null

    // VALIDATE CONTACT CONSENT

    if (contact_consent !== true) {
      return respond(400, {
        error:
          'Please agree to be contacted about your ministry interests.',
      })
    }

    // VALIDATE TURNSTILE TOKEN

    if (
      typeof turnstileToken !== 'string' ||
      !turnstileToken.trim() ||
      turnstileToken.length > 2048
    ) {
      return respond(400, {
        error: 'Please complete security verification.',
      })
    }

    // LOAD EXISTING SERVER SECRETS

    const turnstileSecret = Deno.env.get(
      'TURNSTILE_SECRET_KEY'
    )

    const rateLimitSecret = Deno.env.get(
      'PRAYER_RATE_LIMIT_SECRET'
    )

    const supabaseUrl = Deno.env.get(
      'SUPABASE_URL'
    )

    const serviceRoleKey = Deno.env.get(
      'SUPABASE_SERVICE_ROLE_KEY'
    )

    if (
      !turnstileSecret ||
      !rateLimitSecret ||
      !supabaseUrl ||
      !serviceRoleKey
    ) {
      console.error('Missing server configuration.')

      return respond(500, {
        error: 'Service temporarily unavailable.',
      })
    }

    // IDENTIFY CLIENT

    const clientIp = getClientIp(req)

    if (!clientIp) {
      console.warn('Client IP unavailable.')

      return respond(503, {
        error:
          'Unable to verify your connection. Please try again.',
      })
    }

    // VERIFY CLOUDFLARE TURNSTILE

    const verificationResponse = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          secret: turnstileSecret,
          response: turnstileToken,
        }),
        signal: AbortSignal.timeout(10000),
      }
    )

    if (!verificationResponse.ok) {
      return respond(503, {
        error: 'Security verification unavailable.',
      })
    }

    const verification =
      await verificationResponse.json()

    if (
      verification.success !== true ||
      !allowedHostnames.has(verification.hostname) ||
      verification.action !== 'ministry_interest'
    ) {
      return respond(403, {
        error:
          'Security verification failed. Please try again.',
      })
    }

    // CONNECT TO SUPABASE

    const supabase = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    )

    // GENERATE MINISTRY-SPECIFIC IP HASH

    const ipHash = await hashClientIp(
      clientIp,
      rateLimitSecret
    )

    // CHECK RATE LIMIT

    const {
      data: rateLimitAllowed,
      error: rateLimitError,
    } = await supabase.rpc(
      'check_prayer_rate_limit',
      {
        p_ip_hash: ipHash,
      }
    )

    if (rateLimitError) {
      console.error(
        'Ministry rate limit check failed:',
        rateLimitError.code
      )

      return respond(503, {
        error:
          'Service temporarily unavailable. Please try again.',
      })
    }

    if (rateLimitAllowed === false) {
      console.warn(
        'Ministry submission rate limit reached.'
      )

      return respond(
        429,
        {
          error:
            'You have submitted several ministry registrations recently. Please wait 15 minutes before trying again.',
        },
        {
          'Retry-After': '900',
        }
      )
    }

    if (rateLimitAllowed !== true) {
      console.error('Unexpected rate limit response.')

      return respond(503, {
        error: 'Service temporarily unavailable.',
      })
    }

    // INSERT MINISTRY REGISTRATION

    const { error } = await supabase
      .from('ministry_connections')
      .insert({
        full_name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        ministry_ids: cleanMinistryIds,
        church_connection,
        message: cleanMessage,
        contact_consent: true,
        status: 'new',
      })

    if (error) {
      console.error(
        'Ministry registration insert failed:',
        error.code
      )

      return respond(500, {
        error:
          'Unable to submit your ministry interests. Please try again.',
      })
    }

    // SUCCESS

    return respond(201, {
      success: true,
      message:
        'Your ministry interests have been received.',
    })

  } catch {
    console.error(
      'Ministry registration processing failed.'
    )

    return respond(500, {
      error:
        'Something went wrong. Please try again.',
    })
  }
})
