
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

const allowedCategories = new Set([
  'general',
  'healing',
  'family',
  'finances',
  'grief',
  'guidance',
  'spiritual_growth',
  'thanksgiving',
  'other',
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
    encoder.encode(`prayer-request:${ip}`)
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

    if (!contentType.includes('application/json')) {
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

    // VALIDATE FORM DATA

    const {
      name,
      email,
      category,
      message,
      is_anonymous,
      turnstileToken,
    } = body

    if (typeof is_anonymous !== 'boolean') {
      return respond(400, {
        error: 'Invalid anonymous preference.',
      })
    }

    if (
      typeof message !== 'string' ||
      message.trim().length === 0 ||
      message.trim().length > 3000
    ) {
      return respond(400, {
        error:
          'Please enter a prayer request of up to 3000 characters.',
      })
    }

    if (
      typeof category !== 'string' ||
      !allowedCategories.has(category)
    ) {
      return respond(400, {
        error: 'Invalid prayer category.',
      })
    }

    if (
      name != null &&
      (typeof name !== 'string' || name.length > 100)
    ) {
      return respond(400, {
        error: 'Invalid name.',
      })
    }

    if (
      email != null &&
      (typeof email !== 'string' || email.length > 254)
    ) {
      return respond(400, {
        error: 'Invalid email address.',
      })
    }

    const cleanName = is_anonymous
      ? null
      : name?.trim() || null

    const cleanEmail = is_anonymous
      ? null
      : email?.trim() || null

    if (
      cleanEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      return respond(400, {
        error: 'Please enter a valid email address.',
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

    // LOAD SERVER SECRETS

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
      verification.action !== 'prayer_request'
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

    // GENERATE SECURE IP HASH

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
        'Prayer rate limit check failed:',
        rateLimitError.code
      )

      return respond(503, {
        error:
          'Service temporarily unavailable. Please try again.',
      })
    }

    if (rateLimitAllowed === false) {
      console.warn('Prayer submission rate limit reached.')

      return respond(
        429,
        {
          error:
            'You have submitted several prayer requests recently. Please wait 15 minutes before submitting another request.',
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

    // INSERT PRAYER REQUEST

    const { error } = await supabase
      .from('prayer_requests')
      .insert({
        name: cleanName,
        email: cleanEmail,
        category,
        message: message.trim(),
        is_anonymous,
        status: 'new',
      })

    if (error) {
      console.error(
        'Prayer request insert failed:',
        error.code
      )

      return respond(500, {
        error:
          'Unable to submit your prayer request. Please try again.',
      })
    }

    // SUCCESS

    return respond(201, {
      success: true,
      message: 'Your prayer request has been received.',
    })

  } catch {
    console.error('Prayer submission processing failed.')

    return respond(500, {
      error:
        'Something went wrong. Please try again.',
    })
  }
})
