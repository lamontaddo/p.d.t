
import { createClient } from "npm:@supabase/supabase-js@2";
import { isIP } from "node:net";

// =========================================
// CONFIGURATION
// =========================================

const allowedOrigins = new Set([
  "https://p-d-t-web.onrender.com",
  "http://localhost:5173",
]);

const allowedHostnames = new Set([
  "p-d-t-web.onrender.com",
  "localhost",
]);

const allowedCategories = new Set([
  "general",
  "membership",
  "pastoral_care",
  "events",
  "administration",
  "other",
]);

const MAX_BODY_BYTES = 40000;

// =========================================
// RESPONSE UTILITIES
// =========================================

function getCorsHeaders(origin: string | null) {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",

    "Access-Control-Allow-Methods":
      "POST, OPTIONS",

    "Access-Control-Expose-Headers":
      "Retry-After",

    "Vary": "Origin",
    "Cache-Control": "no-store",
  };

  if (origin && allowedOrigins.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }

  return headers;
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  origin: string | null,
  extraHeaders: Record<string, string> = {},
) {
  return new Response(JSON.stringify(body), {
    status,

    headers: {
      ...getCorsHeaders(origin),
      ...extraHeaders,
      "Content-Type": "application/json",
    },
  });
}

// =========================================
// REQUEST SIZE PROTECTION
// =========================================

async function readRequestBody(
  request: Request,
): Promise<unknown> {
  const contentLength =
    request.headers.get("content-length");

  if (
    contentLength &&
    Number(contentLength) > MAX_BODY_BYTES
  ) {
    throw new Error("BODY_TOO_LARGE");
  }

  if (!request.body) {
    throw new Error("INVALID_BODY");
  }

  const reader = request.body.getReader();

  const chunks: Uint8Array[] = [];

  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      totalBytes += value.byteLength;

      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel();

        throw new Error("BODY_TOO_LARGE");
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const combined = new Uint8Array(totalBytes);

  let offset = 0;

  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const decoded = new TextDecoder(
    "utf-8",
    { fatal: true },
  ).decode(combined);

  return JSON.parse(decoded);
}

// =========================================
// IP ADDRESS AND RATE LIMITING
// =========================================

function getClientIp(
  request: Request,
): string | null {
  const ip = request.headers
    .get("cf-connecting-ip")
    ?.trim();

  if (!ip || !isIP(ip)) {
    return null;
  }

  return ip;
}

async function hashClientIp(
  ip: string,
  secret: string,
): Promise<string> {
  const encoder = new TextEncoder();

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    {
      name: "HMAC",
      hash: "SHA-256",
    },
    false,
    ["sign"],
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`contact-message:${ip}`),
  );

  return Array.from(
    new Uint8Array(signature),
  )
    .map((byte) =>
      byte.toString(16).padStart(2, "0")
    )
    .join("");
}

// =========================================
// INPUT VALIDATION
// =========================================

function isValidEmail(email: string): boolean {
  return (
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

function isValidPhone(phone: string): boolean {
  if (!phone) return true;

  if (phone.length > 30) return false;

  if (!/^[+\d\s().-]+$/.test(phone)) {
    return false;
  }

  const digits = phone.replace(/\D/g, "");

  return (
    digits.length >= 7 &&
    digits.length <= 15
  );
}

// =========================================
// TURNSTILE VERIFICATION
// =========================================

async function verifyTurnstile(
  token: string,
  ip: string,
  secret: string,
): Promise<boolean> {
  const body = new URLSearchParams({
    secret,
    response: token,
    remoteip: ip,
  });

  const response = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      headers: {
        "Content-Type":
          "application/x-www-form-urlencoded",
      },
      body,
      signal: AbortSignal.timeout(10000),
    },
  );

  if (!response.ok) {
    throw new Error("TURNSTILE_UNAVAILABLE");
  }

  const result = await response.json();

  return (
    result.success === true &&
    allowedHostnames.has(result.hostname) &&
    result.action === "contact_message"
  );
}

// =========================================
// MAIN EDGE FUNCTION
// =========================================

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin");

  // =======================================
  // ORIGIN PROTECTION
  // =======================================

  if (origin && !allowedOrigins.has(origin)) {
    return jsonResponse(
      {
        success: false,
        error: "Origin not allowed.",
      },
      403,
      origin,
    );
  }

  // =======================================
  // CORS PREFLIGHT
  // =======================================

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: getCorsHeaders(origin),
    });
  }

  // =======================================
  // REQUEST METHOD
  // =======================================

  if (request.method !== "POST") {
    return jsonResponse(
      {
        success: false,
        error: "Method not allowed.",
      },
      405,
      origin,
      {
        "Allow": "POST, OPTIONS",
      },
    );
  }

  const contentType =
    request.headers.get("content-type") || "";

  if (
    contentType
      .split(";")[0]
      .trim()
      .toLowerCase() !== "application/json"
  ) {
    return jsonResponse(
      {
        success: false,
        error: "Invalid content type.",
      },
      415,
      origin,
    );
  }

  // =======================================
  // PARSE REQUEST
  // =======================================

  let rawBody: unknown;

  try {
    rawBody = await readRequestBody(request);
  } catch (error) {
    const tooLarge =
      error instanceof Error &&
      error.message === "BODY_TOO_LARGE";

    return jsonResponse(
      {
        success: false,

        error: tooLarge
          ? "Your submission is too large."
          : "Invalid request body.",
      },
      tooLarge ? 413 : 400,
      origin,
    );
  }

  if (
    !rawBody ||
    typeof rawBody !== "object" ||
    Array.isArray(rawBody)
  ) {
    return jsonResponse(
      {
        success: false,
        error: "Invalid submission.",
      },
      400,
      origin,
    );
  }

  const body = rawBody as Record<string, unknown>;

  // =======================================
  // VALIDATE FIELD TYPES
  // =======================================

  if (
    typeof body.full_name !== "string" ||
    typeof body.email !== "string" ||
    typeof body.category !== "string" ||
    typeof body.subject !== "string" ||
    typeof body.message !== "string" ||
    (
      body.phone !== undefined &&
      body.phone !== null &&
      typeof body.phone !== "string"
    )
  ) {
    return jsonResponse(
      {
        success: false,
        error: "Please complete all required fields.",
      },
      400,
      origin,
    );
  }

  const fullName = body.full_name.trim();

  const email = body.email
    .trim()
    .toLowerCase();

  const phone =
    typeof body.phone === "string"
      ? body.phone.trim()
      : "";

  const category = body.category.trim();

  const subject = body.subject.trim();

  const message = body.message.trim();

  const contactConsent =
    body.contact_consent === true;

  const turnstileToken =
    typeof body.turnstileToken === "string"
      ? body.turnstileToken.trim()
      : "";

  // =======================================
  // VALIDATE FIELD VALUES
  // =======================================

  if (
    fullName.length < 1 ||
    fullName.length > 100
  ) {
    return jsonResponse(
      {
        success: false,
        error: "Please enter a valid name.",
      },
      400,
      origin,
    );
  }

  if (!isValidEmail(email)) {
    return jsonResponse(
      {
        success: false,
        error: "Please enter a valid email address.",
      },
      400,
      origin,
    );
  }

  if (!isValidPhone(phone)) {
    return jsonResponse(
      {
        success: false,
        error: "Please enter a valid phone number.",
      },
      400,
      origin,
    );
  }

  if (!allowedCategories.has(category)) {
    return jsonResponse(
      {
        success: false,
        error: "Please select a valid inquiry category.",
      },
      400,
      origin,
    );
  }

  if (
    subject.length < 1 ||
    subject.length > 150 ||
    /[\r\n]/.test(subject)
  ) {
    return jsonResponse(
      {
        success: false,
        error:
          "Please enter a valid subject of up to 150 characters.",
      },
      400,
      origin,
    );
  }

  if (
    message.length < 1 ||
    message.length > 5000
  ) {
    return jsonResponse(
      {
        success: false,
        error:
          "Please enter a message of up to 5,000 characters.",
      },
      400,
      origin,
    );
  }

  if (!contactConsent) {
    return jsonResponse(
      {
        success: false,
        error:
          "Please confirm that we may contact you regarding your inquiry.",
      },
      400,
      origin,
    );
  }

  if (
    !turnstileToken ||
    turnstileToken.length > 2048
  ) {
    return jsonResponse(
      {
        success: false,
        error: "Please complete the security verification.",
      },
      400,
      origin,
    );
  }

  // =======================================
  // SERVER ENVIRONMENT
  // =======================================

  const turnstileSecret =
    Deno.env.get("TURNSTILE_SECRET_KEY");

  const rateLimitSecret =
    Deno.env.get("PRAYER_RATE_LIMIT_SECRET");

  const supabaseUrl =
    Deno.env.get("SUPABASE_URL");

  const serviceRoleKey =
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (
    !turnstileSecret ||
    !rateLimitSecret ||
    !supabaseUrl ||
    !serviceRoleKey
  ) {
    console.error(
      "Contact function configuration is incomplete.",
    );

    return jsonResponse(
      {
        success: false,
        error:
          "Contact submissions are temporarily unavailable.",
      },
      503,
      origin,
    );
  }

  // =======================================
  // CLIENT IP VERIFICATION
  // =======================================

  const clientIp = getClientIp(request);

  if (!clientIp) {
    console.error(
      "Contact submission missing valid client IP.",
    );

    return jsonResponse(
      {
        success: false,
        error:
          "Security verification is temporarily unavailable.",
      },
      503,
      origin,
    );
  }

  try {
    // =====================================
    // VERIFY TURNSTILE
    // =====================================

    const verified = await verifyTurnstile(
      turnstileToken,
      clientIp,
      turnstileSecret,
    );

    if (!verified) {
      return jsonResponse(
        {
          success: false,
          error:
            "Security verification failed. Please try again.",
        },
        400,
        origin,
      );
    }

    // =====================================
    // INITIALIZE SUPABASE
    // =====================================

    const supabase = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );

    // =====================================
    // CHECK RATE LIMIT
    // =====================================

    const ipHash = await hashClientIp(
      clientIp,
      rateLimitSecret,
    );

    const {
      data: allowed,
      error: rateLimitError,
    } = await supabase.rpc(
      "check_prayer_rate_limit",
      {
        p_ip_hash: ipHash,
      },
    );

    if (
      rateLimitError ||
      typeof allowed !== "boolean"
    ) {
      console.error(
        "Contact rate limit check failed.",
        rateLimitError?.code || "INVALID_RESULT",
      );

      return jsonResponse(
        {
          success: false,
          error:
            "Submissions are temporarily unavailable. Please try again later.",
        },
        503,
        origin,
      );
    }

    if (!allowed) {
      return jsonResponse(
        {
          success: false,
          error:
            "Too many submissions. Please wait 15 minutes before trying again.",
        },
        429,
        origin,
        {
          "Retry-After": "900",
        },
      );
    }

    // =====================================
    // STORE CONTACT MESSAGE
    // =====================================

    const { error: insertError } = await supabase
      .from("contact_messages")
      .insert({
        full_name: fullName,
        email,
        phone: phone || null,
        category,
        subject,
        message,
        contact_consent: true,
        status: "new",
      });

    if (insertError) {
      console.error(
        "Contact message insert failed.",
        insertError.code,
      );

      return jsonResponse(
        {
          success: false,
          error:
            "We could not send your message. Please try again.",
        },
        500,
        origin,
      );
    }

    // =====================================
    // SUCCESS
    // =====================================

    return jsonResponse(
      {
        success: true,
        message:
          "Your message has been received. Thank you for contacting P.D.T.",
      },
      201,
      origin,
    );
  } catch {
    console.error(
      "Unexpected contact submission failure.",
    );

    return jsonResponse(
      {
        success: false,
        error:
          "Something went wrong. Please try again later.",
      },
      503,
      origin,
    );
  }
});
