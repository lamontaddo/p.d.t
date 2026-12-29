import * as tus from 'tus-js-client'
import { supabase } from '../lib/supabase'

// =========================================
// CONFIGURATION
// =========================================

const VIDEO_BUCKET = 'church-videos'
const THUMBNAIL_BUCKET = 'church-video-thumbnails'

export const MAX_VIDEO_SIZE = 50 * 1024 * 1024
export const MAX_THUMBNAIL_SIZE = 5 * 1024 * 1024

const SIGNED_URL_EXPIRATION = 3600

const VALID_STATUSES = ['draft', 'published']

const ALLOWED_IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

const VIDEO_COLUMNS = [
  'id',
  'title',
  'description',
  'category',
  'video_path',
  'thumbnail_path',
  'file_size_bytes',
  'duration_seconds',
  'featured',
  'status',
  'published_at',
  'created_at',
  'updated_at',
].join(',')

// =========================================
// VIDEO CATEGORIES
// =========================================

export const videoCategories = [
  { value: 'sermons', label: 'Sermons' },
  { value: 'worship', label: 'Worship' },
  { value: 'bible_study', label: 'Bible Study' },
  { value: 'music', label: 'Music' },
  { value: 'announcements', label: 'Announcements' },
  { value: 'other', label: 'Other' },
]

export function getVideoCategoryLabel(value) {
  return (
    videoCategories.find(
      (category) => category.value === value
    )?.label || 'Other'
  )
}

// =========================================
// FORMAT FILE SIZE
// =========================================

export function formatVideoFileSize(bytes) {
  const size = Number(bytes)

  if (!Number.isFinite(size) || size <= 0) {
    return '0 MB'
  }

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

// =========================================
// FORMAT VIDEO DURATION
// =========================================

export function formatVideoDuration(seconds) {
  if (!Number.isFinite(Number(seconds)) || !seconds) {
    return ''
  }

  const total = Math.floor(Number(seconds))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const remaining = total % 60

  if (hours > 0) {
    return [
      hours,
      String(minutes).padStart(2, '0'),
      String(remaining).padStart(2, '0'),
    ].join(':')
  }

  return `${minutes}:${String(remaining).padStart(2, '0')}`
}

// =========================================
// PUBLIC: GET PUBLISHED VIDEOS
// =========================================

export async function getPublishedVideos({
  limit = 50,
  category = 'all',
} = {}) {
  let query = supabase
    .from('church_videos')
    .select(VIDEO_COLUMNS)
    .eq('status', 'published')
    .lte('published_at', new Date().toISOString())
    .order('published_at', { ascending: false })
    .order('id', { ascending: false })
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
// PUBLIC: GET FEATURED VIDEO
// =========================================

export async function getFeaturedVideo() {
  const { data, error } = await supabase
    .from('church_videos')
    .select(VIDEO_COLUMNS)
    .eq('status', 'published')
    .eq('featured', true)
    .lte('published_at', new Date().toISOString())
    .maybeSingle()

  if (error) {
    throw error
  }

  return data
}

// =========================================
// PUBLIC: GET SINGLE VIDEO
// =========================================

export async function getPublicVideo(id) {
  const { data, error } = await supabase
    .from('church_videos')
    .select(VIDEO_COLUMNS)
    .eq('id', id)
    .eq('status', 'published')
    .lte('published_at', new Date().toISOString())
    .maybeSingle()

  if (error) {
    throw error
  }

  return data
}

// =========================================
// ADMIN: GET ALL VIDEOS
// =========================================

export async function getAdminVideos({
  page = 0,
  pageSize = 25,
  status = 'all',
  category = 'all',
  search = '',
} = {}) {
  let query = supabase
    .from('church_videos')
    .select(VIDEO_COLUMNS, { count: 'exact' })
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })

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
    query = query.or(
      [
        `title.ilike.%${searchTerm}%`,
        `description.ilike.%${searchTerm}%`,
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
    videos: data ?? [],
    count: count ?? 0,
  }
}

// =========================================
// ADMIN: VIDEO STATISTICS
// =========================================

export async function getVideoCounts() {
  const results = await Promise.all([
    supabase
      .from('church_videos')
      .select('id', {
        count: 'exact',
        head: true,
      }),

    supabase
      .from('church_videos')
      .select('id', {
        count: 'exact',
        head: true,
      })
      .eq('status', 'draft'),

    supabase
      .from('church_videos')
      .select('id', {
        count: 'exact',
        head: true,
      })
      .eq('status', 'published'),

    supabase
      .from('church_videos')
      .select('id', {
        count: 'exact',
        head: true,
      })
      .eq('featured', true),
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
    featured: results[3].count ?? 0,
  }
}

// =========================================
// VALIDATE VIDEO FILE
// =========================================

export function validateVideoFile(file) {
  if (!file || !(file instanceof File)) {
    throw new Error('Please select a video.')
  }

  if (
    file.type !== 'video/mp4' &&
    !(file.type === '' && /\.mp4$/i.test(file.name))
  ) {
    throw new Error('Please select an MP4 video.')
  }

  if (file.size === 0) {
    throw new Error('The selected video is empty.')
  }

  if (file.size > MAX_VIDEO_SIZE) {
    throw new Error(
      'Videos cannot exceed 50 MB. Please compress or shorten the video.'
    )
  }

  return true
}

// =========================================
// VALIDATE THUMBNAIL
// =========================================

export function validateThumbnailFile(file) {
  if (!file || !(file instanceof File)) {
    throw new Error('Please select a thumbnail.')
  }

  if (!ALLOWED_IMAGE_TYPES[file.type]) {
    throw new Error(
      'Please select a JPEG, PNG, or WebP image.'
    )
  }

  if (file.size === 0) {
    throw new Error('The selected image is empty.')
  }

  if (file.size > MAX_THUMBNAIL_SIZE) {
    throw new Error(
      'Thumbnails cannot exceed 5 MB.'
    )
  }

  return true
}

// =========================================
// READ LOCAL VIDEO DURATION
// =========================================

export function getLocalVideoDuration(file) {
  validateVideoFile(file)

  return new Promise((resolve, reject) => {
    const video = document.createElement('video')
    const objectUrl = URL.createObjectURL(file)

    let settled = false
    let timeout

    function finish(error, duration = null) {
      if (settled) {
        return
      }

      settled = true

      clearTimeout(timeout)

      video.onloadedmetadata = null
      video.onerror = null

      video.removeAttribute('src')
      video.load()

      URL.revokeObjectURL(objectUrl)

      if (error) {
        reject(error)
      } else {
        resolve(duration)
      }
    }

    video.preload = 'metadata'

    video.onloadedmetadata = () => {
      const duration = Number.isFinite(video.duration)
        ? Math.max(1, Math.round(video.duration))
        : null

      finish(null, duration)
    }

    video.onerror = () => {
      finish(
        new Error(
          'This video could not be read. Please use an MP4 encoded with H.264.'
        )
      )
    }

    timeout = setTimeout(() => {
      finish(
        new Error('Unable to read video metadata.')
      )
    }, 15000)

    video.src = objectUrl
  })
}

// =========================================
// RESUMABLE UPLOAD ENDPOINT
// =========================================

function getResumableUploadEndpoint() {
  const projectUrl = new URL(
    import.meta.env.VITE_SUPABASE_URL
  )

  const projectRef = projectUrl.hostname.replace(
    /\.supabase\.co$/,
    ''
  )

  return (
    `https://${projectRef}.storage.supabase.co` +
    '/storage/v1/upload/resumable'
  )
}

// =========================================
// GENERATE VIDEO STORAGE PATH
// =========================================

export function createVideoStoragePath() {
  return `videos/${crypto.randomUUID()}.mp4`
}

// =========================================
// ADMIN: RESUMABLE VIDEO UPLOAD
// =========================================

export async function uploadChurchVideo(
  file,
  {
    onProgress,
    signal,
    path = createVideoStoragePath(),
  } = {}
) {
  validateVideoFile(file)

  if (!/^videos\/[a-f0-9-]+\.mp4$/.test(path)) {
    throw new Error('Invalid video storage path.')
  }

  if (signal?.aborted) {
    throw new DOMException(
      'Upload cancelled.',
      'AbortError'
    )
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession()

  if (sessionError) {
    throw sessionError
  }

  if (!session?.access_token) {
    throw new Error(
      'Your session has expired. Please sign in again.'
    )
  }

  return new Promise((resolve, reject) => {
    let settled = false

    function finish(error, result) {
      if (settled) {
        return
      }

      settled = true

      signal?.removeEventListener(
        'abort',
        cancelUpload
      )

      if (error) {
        reject(error)
      } else {
        resolve(result)
      }
    }

    const upload = new tus.Upload(file, {
      endpoint: getResumableUploadEndpoint(),

      retryDelays: [
        0,
        3000,
        5000,
        10000,
        20000,
      ],

      headers: {
        'x-upsert': 'false',
      },

      uploadDataDuringCreation: true,

      removeFingerprintOnSuccess: true,

      chunkSize: 6 * 1024 * 1024,

      fingerprint: async () => {
        return [
          'pdt-video',
          session.user.id,
          path,
          file.name,
          file.size,
          file.lastModified,
        ].join('-')
      },

      metadata: {
        bucketName: VIDEO_BUCKET,
        objectName: path,
        contentType: 'video/mp4',
        cacheControl: '3600',
      },

      onBeforeRequest: async (request) => {
        const {
          data: { session: currentSession },
          error,
        } = await supabase.auth.getSession()

        if (
          error ||
          !currentSession?.access_token ||
          currentSession.user.id !== session.user.id
        ) {
          throw new Error(
            'Your session has expired. Please sign in again.'
          )
        }

        request.setHeader(
          'authorization',
          `Bearer ${currentSession.access_token}`
        )
      },

      onError: (error) => {
        finish(error)
      },

      onProgress: (bytesUploaded, bytesTotal) => {
        const percentage = bytesTotal
          ? Math.min(
              100,
              Math.round(
                (bytesUploaded / bytesTotal) * 100
              )
            )
          : 0

        onProgress?.(
          percentage,
          bytesUploaded,
          bytesTotal
        )
      },

      onSuccess: () => {
        finish(null, {
          path,
          fileSizeBytes: file.size,
        })
      },
    })

    function cancelUpload() {
      upload.abort().then(
        () => {
          finish(
            new DOMException(
              'Upload cancelled.',
              'AbortError'
            )
          )
        },
        (error) => finish(error)
      )
    }

    signal?.addEventListener(
      'abort',
      cancelUpload,
      { once: true }
    )

    if (signal?.aborted) {
      cancelUpload()
      return
    }

    upload
      .findPreviousUploads()
      .then((previousUploads) => {
        if (settled || signal?.aborted) {
          return
        }

        if (previousUploads.length > 0) {
          upload.resumeFromPreviousUpload(
            previousUploads[0]
          )
        }

        upload.start()
      })
      .catch((error) => finish(error))
  })
}

// =========================================
// ADMIN: UPLOAD VIDEO THUMBNAIL
// =========================================

export async function uploadVideoThumbnail(file) {
  validateThumbnailFile(file)

  const extension = ALLOWED_IMAGE_TYPES[file.type]

  const path =
    `thumbnails/${crypto.randomUUID()}.${extension}`

  const { data, error } = await supabase.storage
    .from(THUMBNAIL_BUCKET)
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
// SECURE VIDEO PLAYBACK URL
// =========================================

export async function getVideoPlaybackUrl(path) {
  if (!path) {
    return null
  }

  const { data, error } = await supabase.storage
    .from(VIDEO_BUCKET)
    .createSignedUrl(
      path,
      SIGNED_URL_EXPIRATION
    )

  if (error) {
    throw error
  }

  return data.signedUrl
}

// =========================================
// SECURE THUMBNAIL URL
// =========================================

export async function getVideoThumbnailUrl(path) {
  if (!path) {
    return null
  }

  const { data, error } = await supabase.storage
    .from(THUMBNAIL_BUCKET)
    .createSignedUrl(
      path,
      SIGNED_URL_EXPIRATION
    )

  if (error) {
    throw error
  }

  return data.signedUrl
}

// =========================================
// VALIDATE AND NORMALIZE VIDEO DATA
// =========================================

function normalizeVideo(form) {
  const title = String(
    form.title ?? ''
  ).trim()

  const description = String(
    form.description ?? ''
  ).trim()

  const category = form.category || 'other'
  const status = form.status || 'draft'

  if (!title || title.length > 150) {
    throw new Error(
      'Enter a video title between 1 and 150 characters.'
    )
  }

  if (description.length > 5000) {
    throw new Error(
      'Video descriptions cannot exceed 5000 characters.'
    )
  }

  if (
    !videoCategories.some(
      (item) => item.value === category
    )
  ) {
    throw new Error('Invalid video category.')
  }

  if (!VALID_STATUSES.includes(status)) {
    throw new Error('Invalid video status.')
  }

  const videoPath = form.video_path

  if (
    typeof videoPath !== 'string' ||
    !/^videos\/[a-f0-9-]+\.mp4$/.test(videoPath)
  ) {
    throw new Error('A valid video is required.')
  }

  const thumbnailPath =
    form.thumbnail_path || null

  if (
    thumbnailPath &&
    (
      typeof thumbnailPath !== 'string' ||
      !/^thumbnails\/[a-f0-9-]+\.(jpg|png|webp)$/.test(
        thumbnailPath
      )
    )
  ) {
    throw new Error('Invalid thumbnail path.')
  }

  const fileSize = Number(form.file_size_bytes)

  if (
    !Number.isInteger(fileSize) ||
    fileSize <= 0 ||
    fileSize > MAX_VIDEO_SIZE
  ) {
    throw new Error('Invalid video file size.')
  }

  const duration =
    form.duration_seconds == null
      ? null
      : Number(form.duration_seconds)

  if (
    duration !== null &&
    (
      !Number.isInteger(duration) ||
      duration <= 0
    )
  ) {
    throw new Error('Invalid video duration.')
  }

  let publishedAt = null

  if (status === 'published') {
    const date = form.published_at
      ? new Date(form.published_at)
      : new Date()

    if (Number.isNaN(date.getTime())) {
      throw new Error('Invalid publication date.')
    }

    publishedAt = date.toISOString()
  }

  return {
    title,
    description,
    category,
    video_path: videoPath,
    thumbnail_path: thumbnailPath,
    file_size_bytes: fileSize,
    duration_seconds: duration,

    featured:
      status === 'published' &&
      Boolean(form.featured),

    status,
    published_at: publishedAt,
  }
}

// =========================================
// ADMIN: CREATE VIDEO
// =========================================

export async function createVideo(form) {
  const video = normalizeVideo(form)

  const { data, error } = await supabase
    .from('church_videos')
    .insert(video)
    .select(VIDEO_COLUMNS)
    .single()

  if (error) {
    if (error.code === '23505' && video.featured) {
      throw new Error(
        'Another video may already be featured. Remove its featured status before continuing.'
      )
    }

    throw error
  }

  return data
}

// =========================================
// ADMIN: UPDATE VIDEO
// =========================================

export async function updateVideo(id, form) {
  const video = normalizeVideo(form)

  const { data, error } = await supabase
    .from('church_videos')
    .update(video)
    .eq('id', id)
    .select(VIDEO_COLUMNS)
    .single()

  if (error) {
    if (error.code === '23505' && video.featured) {
      throw new Error(
        'Another video may already be featured. Remove its featured status before continuing.'
      )
    }

    throw error
  }

  return data
}

// =========================================
// ADMIN: PUBLISH OR UNPUBLISH VIDEO
// =========================================

export async function updateVideoStatus(
  id,
  status
) {
  if (!VALID_STATUSES.includes(status)) {
    throw new Error('Invalid video status.')
  }

  const updates =
    status === 'published'
      ? {
          status: 'published',
          published_at: new Date().toISOString(),
        }
      : {
          status: 'draft',
          featured: false,
          published_at: null,
        }

  const { data, error } = await supabase
    .from('church_videos')
    .update(updates)
    .eq('id', id)
    .select(VIDEO_COLUMNS)
    .single()

  if (error) {
    throw error
  }

  return data
}

// =========================================
// ADMIN: FEATURE OR UNFEATURE VIDEO
// =========================================

export async function updateVideoFeatured(
  id,
  featured
) {
  let query = supabase
    .from('church_videos')
    .update({
      featured: Boolean(featured),
    })
    .eq('id', id)

  if (featured) {
    query = query.eq('status', 'published')
  }

  const { data, error } = await query
    .select(VIDEO_COLUMNS)
    .single()

  if (error) {
    if (error.code === '23505') {
      throw new Error(
        'Another video is already featured. Remove its featured status first.'
      )
    }

    throw error
  }

  return data
}

// =========================================
// ADMIN: SAFE STORAGE FILE REMOVAL
// =========================================

async function removeUnusedMedia(
  bucket,
  column,
  path
) {
  if (!path) {
    return
  }

  const { count, error: referenceError } =
    await supabase
      .from('church_videos')
      .select('id', {
        count: 'exact',
        head: true,
      })
      .eq(column, path)

  if (referenceError) {
    throw referenceError
  }

  if (count > 0) {
    throw new Error(
      'This file is still attached to a video.'
    )
  }

  const { error } = await supabase.storage
    .from(bucket)
    .remove([path])

  if (error) {
    throw error
  }
}

// =========================================
// ADMIN: DELETE UNUSED VIDEO FILE
// =========================================

export async function deleteVideoFile(path) {
  return removeUnusedMedia(
    VIDEO_BUCKET,
    'video_path',
    path
  )
}

// =========================================
// ADMIN: DELETE UNUSED THUMBNAIL
// =========================================

export async function deleteVideoThumbnail(path) {
  return removeUnusedMedia(
    THUMBNAIL_BUCKET,
    'thumbnail_path',
    path
  )
}

// =========================================
// ADMIN: DELETE VIDEO AND ASSOCIATED MEDIA
// =========================================

export async function deleteVideo(id) {
  const { data, error } = await supabase
    .from('church_videos')
    .delete()
    .eq('id', id)
    .select(
      'id,video_path,thumbnail_path'
    )
    .single()

  if (error) {
    throw error
  }

  const cleanupWarnings = []

  if (data.video_path) {
    try {
      await deleteVideoFile(data.video_path)
    } catch {
      cleanupWarnings.push(
        'The video record was deleted, but the video file could not be removed automatically.'
      )
    }
  }

  if (data.thumbnail_path) {
    try {
      await deleteVideoThumbnail(
        data.thumbnail_path
      )
    } catch {
      cleanupWarnings.push(
        'The thumbnail could not be removed automatically.'
      )
    }
  }

  return {
    id: data.id,
    cleanupWarnings,
  }
}