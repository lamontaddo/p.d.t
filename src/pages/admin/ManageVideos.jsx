import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  ArrowLeft,
  ArrowUpRight,
  Video,
  Plus,
  Search,
  UploadCloud,
  Film,
  Star,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  X,
  LoaderCircle,
  RefreshCw,
  CheckCircle2,
  HardDrive,
} from 'lucide-react'

import {
  videoCategories,
  getVideoCategoryLabel,
  formatVideoFileSize,
  formatVideoDuration,
  getAdminVideos,
  getVideoCounts,
  validateVideoFile,
  validateThumbnailFile,
  getLocalVideoDuration,
  createVideoStoragePath,
  uploadChurchVideo,
  uploadVideoThumbnail,
  getVideoPlaybackUrl,
  getVideoThumbnailUrl,
  createVideo,
  updateVideo,
  updateVideoStatus,
  updateVideoFeatured,
  deleteVideo,
  deleteVideoFile,
  deleteVideoThumbnail,
} from '../../services/videoService'

import '../../styles/videos-admin.css'

// =========================================
// CONFIGURATION
// =========================================

const PAGE_SIZE = 12

const emptyForm = {
  title: '',
  description: '',
  category: 'sermons',
  video_path: '',
  thumbnail_path: null,
  file_size_bytes: 0,
  duration_seconds: null,
  status: 'draft',
  featured: false,
  published_at: null,
}

// =========================================
// LOCAL FILE PREVIEW
// =========================================

function useFilePreview(file) {
  const [url, setUrl] = useState(null)

  useEffect(() => {
    if (!file) {
      setUrl(null)
      return
    }

    const objectUrl = URL.createObjectURL(file)

    setUrl(objectUrl)

    return () => {
      URL.revokeObjectURL(objectUrl)
    }
  }, [file])

  return url
}

// =========================================
// VIDEO CARD
// =========================================

function VideoCard({
  video,
  busy,
  onPreview,
  onEdit,
  onStatus,
  onFeature,
  onDelete,
}) {
  const [thumbnail, setThumbnail] = useState(null)

  useEffect(() => {
    let active = true

    setThumbnail(null)

    if (video.thumbnail_path) {
      getVideoThumbnailUrl(video.thumbnail_path)
        .then((url) => {
          if (active) setThumbnail(url)
        })
        .catch(() => {})
    }

    return () => {
      active = false
    }
  }, [video.thumbnail_path])

  return (
    <article className="va-card">
      <button
        type="button"
        className="va-card-media"
        onClick={() => onPreview(video)}
        disabled={busy}
        aria-label={`Preview ${video.title}`}
      >
        {thumbnail ? (
          <img
            src={thumbnail}
            alt=""
            loading="lazy"
          />
        ) : (
          <Film size={42} />
        )}

        <span className="va-play">
          <Video size={20} />
        </span>

        {video.duration_seconds && (
          <span className="va-duration">
            {formatVideoDuration(
              video.duration_seconds
            )}
          </span>
        )}
      </button>

      <div className="va-card-content">
        <div className="va-badges">
          <span
            className={`va-badge ${video.status}`}
          >
            {video.status === 'published'
              ? 'Published'
              : 'Draft'}
          </span>

          {video.featured && (
            <span className="va-badge featured">
              <Star size={12} />
              Featured
            </span>
          )}
        </div>

        <span className="va-category">
          {getVideoCategoryLabel(video.category)}
        </span>

        <h2>{video.title}</h2>

        <p className="va-description">
          {video.description || 'No description.'}
        </p>

        <div className="va-file-info">
          <HardDrive size={14} />

          {formatVideoFileSize(
            video.file_size_bytes
          )}

          <span>·</span>

          {new Date(
            video.created_at
          ).toLocaleDateString()}
        </div>

        <div className="va-card-actions">
          <button
            type="button"
            className="va-button"
            disabled={busy}
            onClick={() => onEdit(video)}
          >
            <Pencil size={15} />
            Edit
          </button>

          <button
            type="button"
            className="va-button"
            disabled={busy}
            onClick={() => onStatus(video)}
          >
            {video.status === 'published' ? (
              <>
                <EyeOff size={15} />
                Unpublish
              </>
            ) : (
              <>
                <Eye size={15} />
                Publish
              </>
            )}
          </button>

          <button
            type="button"
            className={`va-icon-button ${
              video.featured ? 'selected' : ''
            }`}
            disabled={
              busy || video.status !== 'published'
            }
            onClick={() => onFeature(video)}
            title={
              video.featured
                ? 'Remove featured status'
                : 'Feature video'
            }
            aria-label={
              video.featured
                ? 'Remove featured status'
                : 'Feature video'
            }
            aria-pressed={video.featured}
          >
            <Star
              size={18}
              fill={
                video.featured
                  ? 'currentColor'
                  : 'none'
              }
            />
          </button>

          <button
            type="button"
            className="va-icon-button danger"
            disabled={busy}
            onClick={() => onDelete(video)}
            aria-label={`Delete ${video.title}`}
          >
            <Trash2 size={17} />
          </button>
        </div>
      </div>
    </article>
  )
}

// =========================================
// VIDEO EDITOR
// =========================================


// =========================================
// AUTOMATIC VIDEO THUMBNAIL
// =========================================

function generateVideoThumbnail(file) {
  return new Promise((resolve, reject) => {
    const media = document.createElement('video')
    const url = URL.createObjectURL(file)

    let finished = false
    let capturing = false
    let timeout

    function finish(error, result) {
      if (finished) return

      finished = true
      clearTimeout(timeout)

      media.onloadedmetadata = null
      media.onloadeddata = null
      media.onseeked = null
      media.onerror = null

      media.pause()
      media.removeAttribute('src')
      media.load()

      URL.revokeObjectURL(url)

      if (error) {
        reject(error)
      } else {
        resolve(result)
      }
    }

    function captureFrame() {
      if (
        finished ||
        capturing ||
        media.seeking ||
        media.readyState < 2
      ) return

      capturing = true

      try {
        if (!media.videoWidth || !media.videoHeight) {
          throw new Error('Video dimensions unavailable.')
        }

        const scale = Math.min(
          1280 / media.videoWidth,
          720 / media.videoHeight,
          1
        )

        const canvas = document.createElement('canvas')

        canvas.width = Math.max(
          1,
          Math.round(media.videoWidth * scale)
        )

        canvas.height = Math.max(
          1,
          Math.round(media.videoHeight * scale)
        )

        const context = canvas.getContext('2d')

        if (!context) {
          throw new Error('Canvas unavailable.')
        }

        context.drawImage(
          media,
          0,
          0,
          canvas.width,
          canvas.height
        )

        const duration = Number.isFinite(media.duration)
          ? Math.max(1, Math.round(media.duration))
          : null

        canvas.toBlob(
          (blob) => {
            if (finished) return

            if (!blob) {
              finish(new Error('Thumbnail generation failed.'))
              return
            }

            try {
              const extensions = {
                'image/webp': 'webp',
                'image/jpeg': 'jpg',
                'image/png': 'png',
              }

              const extension = extensions[blob.type]

              if (!extension) {
                throw new Error('Unsupported thumbnail format.')
              }

              const thumbnail = new File(
                [blob],
                `thumbnail.${extension}`,
                { type: blob.type }
              )

              validateThumbnailFile(thumbnail)

              finish(null, { thumbnail, duration })
            } catch (error) {
              finish(error)
            }
          },
          'image/webp',
          0.85
        )
      } catch (error) {
        finish(error)
      }
    }

    media.preload = 'auto'
    media.muted = true
    media.playsInline = true

    media.onloadedmetadata = () => {
      try {
        const target = Number.isFinite(media.duration)
          ? Math.min(1, media.duration / 2)
          : 0

        if (target > 0) {
          media.currentTime = target
        } else {
          captureFrame()
        }
      } catch (error) {
        finish(error)
      }
    }

    media.onloadeddata = captureFrame
    media.onseeked = captureFrame

    media.onerror = () => {
      finish(new Error('Unable to generate thumbnail.'))
    }

    timeout = setTimeout(() => {
      finish(new Error('Thumbnail generation timed out.'))
    }, 12000)

    media.src = url
  })
}

function VideoEditor({
  video,
  onClose,
  onSaved,
}) {
  const dialogRef = useRef(null)
  const controllerRef = useRef(null)
  const savingRef = useRef(false)
  const conversionRef = useRef(null)

  const [converting, setConverting] = useState(false)
  const [conversionProgress, setConversionProgress] = useState(0)
  const [conversionStage, setConversionStage] = useState('')
  const [conversionDetails, setConversionDetails] = useState(null)
  const [selectionFailed, setSelectionFailed] = useState(false)

  const [form, setForm] = useState(
    video ? { ...video } : { ...emptyForm }
  )

  const [videoFile, setVideoFile] = useState(null)
  const [thumbnailFile, setThumbnailFile] =
    useState(null)

  const [existingThumbnail, setExistingThumbnail] =
    useState(null)

  const [removeThumbnail, setRemoveThumbnail] =
    useState(false)

  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [stage, setStage] = useState('')
  const [error, setError] = useState('')

  const [duration, setDuration] = useState(
    video?.duration_seconds ?? null
  )

  const uploadPathRef = useRef(null)
  const thumbnailRequestRef = useRef(0)

  const [generatingThumbnail, setGeneratingThumbnail] =
    useState(false)

  const [thumbnailMessage, setThumbnailMessage] =
    useState('')

  useEffect(() => {
    return () => {
      thumbnailRequestRef.current += 1
    }
  }, [])

  const localVideoUrl = useFilePreview(videoFile)

  const localThumbnailUrl =
    useFilePreview(thumbnailFile)

  // =========================================
  // OPEN NATIVE DIALOG
  // =========================================

  useEffect(() => {
    const dialog = dialogRef.current

    dialog.showModal()

    const previousOverflow =
      document.body.style.overflow

    document.body.style.overflow = 'hidden'

    return () => {
      controllerRef.current?.abort()

      const conversion = conversionRef.current
      conversionRef.current = null
      conversion?.abort()

      document.body.style.overflow =
        previousOverflow

      dialog.close()
    }
  }, [])

  // =========================================
  // EXISTING THUMBNAIL
  // =========================================

  useEffect(() => {
    let active = true

    if (video?.thumbnail_path) {
      getVideoThumbnailUrl(video.thumbnail_path)
        .then((url) => {
          if (active) {
            setExistingThumbnail(url)
          }
        })
        .catch(() => {})
    }

    return () => {
      active = false
    }
  }, [video?.thumbnail_path])

  // =========================================
  // PREVENT ACCIDENTAL PAGE RELOAD
  // =========================================

  useEffect(() => {
    if (!uploading && !converting) return

    function preventUnload(event) {
      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener(
      'beforeunload',
      preventUnload
    )

    return () => {
      window.removeEventListener(
        'beforeunload',
        preventUnload
      )
    }
  }, [uploading, converting])

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }))
  }

  // =========================================
  // SELECT VIDEO
  // =========================================

  async function handleVideoSelection(event) {
    const sourceFile = event.target.files?.[0]

    event.target.value = ''

    if (
      !sourceFile ||
      savingRef.current ||
      conversionRef.current
    ) return

    setError('')
    setSelectionFailed(false)

    const controller = new AbortController()

    conversionRef.current = controller

    setConverting(true)
    setConversionProgress(0)
    setConversionStage('Preparing video...')

    try {
      const { prepareVideo } = await import(
        '../../services/videoConverter'
      )

      const result = await prepareVideo(sourceFile, {
        signal: controller.signal,

        onProgress: (percentage) => {
          if (
            conversionRef.current === controller &&
            !controller.signal.aborted
          ) {
            setConversionProgress(percentage)
          }
        },

        onStage: (message) => {
          if (
            conversionRef.current === controller &&
            !controller.signal.aborted
          ) {
            setConversionStage(message)
          }
        },
      })

      if (
        controller.signal.aborted ||
        conversionRef.current !== controller
      ) {
        throw new DOMException(
          'Conversion cancelled.',
          'AbortError'
        )
      }

      const file = result.file

      // Validate the prepared MP4, not the original MOV.
      validateVideoFile(file)

      setConversionDetails(
        result.converted
          ? {
              originalSize: result.originalSize,
              finalSize: result.finalSize,
            }
          : null
      )

      const requestId = ++thumbnailRequestRef.current

      setVideoFile(file)
      setDuration(null)
      setProgress(0)
      setThumbnailFile(null)
      setRemoveThumbnail(true)
      setGeneratingThumbnail(true)
      setThumbnailMessage('Generating thumbnail...')

      uploadPathRef.current = createVideoStoragePath()

      setForm((previous) => ({
        ...previous,

        title: previous.title.trim()
          ? previous.title
          : sourceFile.name
              .replace(/\.(mov|mp4)$/i, '')
              .replace(/[-_]/g, ' ')
              .slice(0, 150),
      }))

      generateVideoThumbnail(file)
        .then(({ thumbnail, duration }) => {
          if (
            requestId !== thumbnailRequestRef.current
          ) return

          setThumbnailFile(thumbnail)
          setRemoveThumbnail(false)
          setDuration(duration)
          setThumbnailMessage('Automatically generated')
        })
        .catch(() => {
          if (
            requestId !== thumbnailRequestRef.current
          ) return

          setThumbnailMessage(
            'Automatic thumbnail unavailable. You may choose an image.'
          )
        })
        .finally(() => {
          if (
            requestId === thumbnailRequestRef.current
          ) {
            setGeneratingThumbnail(false)
          }
        })

    } catch (selectionError) {
      if (
        conversionRef.current !== controller
      ) return

      setSelectionFailed(true)

      setError(
        controller.signal.aborted
          ? 'Conversion cancelled. Select another video.'
          : selectionError.message ||
            'Unable to prepare video.'
      )
    } finally {
      if (
        conversionRef.current === controller
      ) {
        conversionRef.current = null

        setConverting(false)
        setConversionProgress(0)
        setConversionStage('')
      }
    }
  }

  // =========================================
  // SELECT THUMBNAIL
  // =========================================

  function handleThumbnailSelection(event) {
    const file = event.target.files?.[0]

    if (!file) return

    setError('')

    try {
      validateThumbnailFile(file)

      thumbnailRequestRef.current += 1
      setGeneratingThumbnail(false)
      setThumbnailMessage('Custom thumbnail')
      setThumbnailFile(file)
      setRemoveThumbnail(false)
    } catch (selectionError) {
      event.target.value = ''

      setError(selectionError.message)
    }
  }

  function handleClose() {
    if (savingRef.current || conversionRef.current) return

    onClose()
  }

  // =========================================
  // SAVE VIDEO
  // =========================================

  async function handleSave(event) {
    event.preventDefault()

    if (
      savingRef.current ||
      conversionRef.current ||
      generatingThumbnail ||
      selectionFailed
    ) return

    const status =
      event.nativeEvent.submitter?.value ||
      'draft'

    setError('')

    if (!form.title.trim()) {
      setError('Please enter a video title.')
      return
    }

    if (!video && !videoFile) {
      setError('Please select a video.')
      return
    }

    savingRef.current = true

    setUploading(true)
    setProgress(0)

    const controller = new AbortController()

    controllerRef.current = controller

    let uploadedVideoPath = null
    let uploadedThumbnailPath = null
    let attemptedVideoPath = null
    let saved = false

    const cleanupWarnings = []

    try {
      let payload = {
        ...form,

        status,

        featured:
          status === 'published' &&
          Boolean(form.featured),

        published_at:
          status === 'published'
            ? video?.published_at ||
              new Date().toISOString()
            : null,
      }

      // Read metadata before transferring files.

      if (videoFile) {
        setStage('Checking video...')

        const detectedDuration =
          await getLocalVideoDuration(videoFile)

        setDuration(detectedDuration)

        if (controller.signal.aborted) {
          throw new DOMException(
            'Upload cancelled.',
            'AbortError'
          )
        }

        setStage('Uploading video...')

        attemptedVideoPath =
          uploadPathRef.current ||
          createVideoStoragePath()

        uploadPathRef.current =
          attemptedVideoPath

        const result = await uploadChurchVideo(
          videoFile,
          {
            path: attemptedVideoPath,
            signal: controller.signal,

            onProgress: (percentage) => {
              setProgress(percentage)
            },
          }
        )

        uploadedVideoPath = result.path

        payload = {
          ...payload,

          video_path: result.path,

          file_size_bytes:
            result.fileSizeBytes,

          duration_seconds:
            detectedDuration,
        }
      }

      if (controller.signal.aborted) {
        throw new DOMException(
          'Upload cancelled.',
          'AbortError'
        )
      }

      // Upload optional thumbnail.

      if (thumbnailFile) {
        setStage('Uploading thumbnail...')

        uploadedThumbnailPath =
          await uploadVideoThumbnail(
            thumbnailFile
          )

        payload.thumbnail_path =
          uploadedThumbnailPath
      } else if (removeThumbnail) {
        payload.thumbnail_path = null
      }

      if (controller.signal.aborted) {
        throw new DOMException(
          'Upload cancelled.',
          'AbortError'
        )
      }

      // Commit database record.

      setStage('Saving video...')

      const result = video
        ? await updateVideo(video.id, payload)
        : await createVideo(payload)

      saved = true

      // Remove replaced files only after saving.

      if (
        video?.video_path &&
        video.video_path !== result.video_path
      ) {
        try {
          await deleteVideoFile(
            video.video_path
          )
        } catch {
          cleanupWarnings.push(
            'The previous video file could not be removed.'
          )
        }
      }

      if (
        video?.thumbnail_path &&
        video.thumbnail_path !==
          result.thumbnail_path
      ) {
        try {
          await deleteVideoThumbnail(
            video.thumbnail_path
          )
        } catch {
          cleanupWarnings.push(
            'The previous thumbnail could not be removed.'
          )
        }
      }

      onSaved(result, cleanupWarnings)
    } catch (saveError) {
      const cancelled =
        saveError.name === 'AbortError'

      // Remove completed, unreferenced uploads
      // when the database save did not succeed.

      if (!saved && uploadedVideoPath) {
        try {
          await deleteVideoFile(
            uploadedVideoPath
          )
        } catch {
          cleanupWarnings.push(
            'An unused video file may remain in storage.'
          )
        }

        uploadPathRef.current =
          createVideoStoragePath()
      }

      if (!saved && uploadedThumbnailPath) {
        try {
          await deleteVideoThumbnail(
            uploadedThumbnailPath
          )
        } catch {
          cleanupWarnings.push(
            'An unused thumbnail may remain in storage.'
          )
        }
      }

      setError(
        [
          cancelled
            ? 'Upload cancelled. You can retry when ready.'
            : saveError.message ||
              'Unable to save this video.',

          ...cleanupWarnings,
        ].join(' ')
      )
    } finally {
      controllerRef.current = null
      savingRef.current = false

      setUploading(false)
      setStage('')
    }
  }

  const thumbnailPreview =
    localThumbnailUrl ||
    (!removeThumbnail
      ? existingThumbnail
      : null)

  const canCancelUpload =
    uploading &&
    stage !== 'Saving video...'

  return (
    <dialog
      ref={dialogRef}
      className="va-dialog va-editor-dialog"
      aria-labelledby="va-editor-title"
      onCancel={(event) => {
        event.preventDefault()
        handleClose()
      }}
    >
      <header className="va-dialog-header">
        <div>
          <span className="va-eyebrow">
            CHURCH MEDIA
          </span>

          <h2 id="va-editor-title">
            {video ? 'Edit Video' : 'Upload Video'}
          </h2>

          <p>
            Manage media for the public Watch page.
          </p>
        </div>

        <button
          type="button"
          className="va-icon-button"
          onClick={handleClose}
          disabled={uploading || converting}
          aria-label="Close editor"
        >
          <X size={21} />
        </button>
      </header>

      <form
        className="va-editor-form"
        onSubmit={handleSave}
      >
        <fieldset disabled={uploading || converting}>
          <div className="va-editor-grid">
            <div className="va-media-column">
          <section className="va-editor-section">
            <h3>Video file</h3>

            {localVideoUrl ? (
              <video
                className="va-local-preview"
                src={localVideoUrl}
                controls
                playsInline
                preload="metadata"
              />
            ) : (
              <div className="va-upload-area">
                <UploadCloud size={34} />

                <strong>
                  {video
                    ? 'Replace existing video'
                    : 'Select your video'}
                </strong>

                <span>
                  MP4 or MOV · Up to 175 MB
                </span>
              </div>
            )}

            <label className="va-file-input">
              <span>
                {videoFile
                  ? 'Choose another video'
                  : 'Choose video'}
              </span>

              <input
                type="file"
                
                onChange={handleVideoSelection}
              />
            </label>

            {conversionDetails && (
              <div className="va-conversion-result">
                <CheckCircle2 size={17} />

                <div>
                  <strong>MP4 ready</strong>

                  <span>
                    Original: {
                      formatVideoFileSize(
                        conversionDetails.originalSize
                      )
                    }
                  </span>

                  <span>
                    Converted: {
                      formatVideoFileSize(
                        conversionDetails.finalSize
                      )
                    }
                  </span>
                </div>
              </div>
            )}

            {videoFile && (
              <p className="va-file-details">
                {videoFile.name}

                {' · '}

                {formatVideoFileSize(
                  videoFile.size
                )}

                {duration
                  ? ` · ${formatVideoDuration(
                      duration
                    )}`
                  : ''}
              </p>
            )}

            {!videoFile && video && (
              <p className="va-file-details">
                Current video retained unless
                replaced.
              </p>
            )}
          </section>

          <section className="va-editor-section">
            <h3>Thumbnail</h3>

            <p>
              Generated automatically from your video.
              You can also choose a custom image.
            </p>

            {thumbnailMessage && (
              <p className="va-thumbnail-message" role="status">
                {thumbnailMessage}
              </p>
            )}

            {thumbnailPreview && (
              <img
                className="va-thumbnail-preview"
                src={thumbnailPreview}
                alt="Selected video thumbnail"
              />
            )}

            <label className="va-file-input">
              <span>Choose custom thumbnail</span>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={
                  handleThumbnailSelection
                }
              />
            </label>

            {thumbnailPreview && (
              <button
                type="button"
                className="va-button"
                onClick={() => {
                  thumbnailRequestRef.current += 1
                  setGeneratingThumbnail(false)
                  setThumbnailFile(null)
                  setRemoveThumbnail(true)
                  setThumbnailMessage('Thumbnail removed')
                }}
              >
                <Trash2 size={15} />
                Remove thumbnail
              </button>
            )}

            <p className="va-file-details">
              JPEG, PNG or WebP · Maximum 5 MB
            </p>
          </section>

            </div>
            <div className="va-info-column">
          <section className="va-editor-section">
            <h3>Video information</h3>

            <label className="va-field">
              <span>Video title *</span>

              <input
                required
                maxLength={150}
                value={form.title}
                placeholder="Enter video title"
                onChange={(event) =>
                  updateField(
                    'title',
                    event.target.value
                  )
                }
              />
            </label>

            <label className="va-field">
              <span>Category</span>

              <select
                value={form.category}
                onChange={(event) =>
                  updateField(
                    'category',
                    event.target.value
                  )
                }
              >
                {videoCategories.map((category) => (
                  <option
                    key={category.value}
                    value={category.value}
                  >
                    {category.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="va-field">
              <span>Description</span>

              <textarea
                rows={4}
                maxLength={5000}
                value={form.description}
                placeholder="Tell visitors about this video..."
                onChange={(event) =>
                  updateField(
                    'description',
                    event.target.value
                  )
                }
              />

              <small>
                {form.description.length}/5000
              </small>
            </label>
          </section>

          <label className="va-checkbox">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(event) =>
                updateField(
                  'featured',
                  event.target.checked
                )
              }
            />

            <div>
              <strong>
                Feature on the Watch page
              </strong>

              <span>
                Only one published video can be
                featured at a time.
              </span>
            </div>
          </label>
            </div>
          </div>
        </fieldset>

        {error && (
          <div
            className="va-error"
            role="alert"
          >
            {error}

            {selectionFailed && (videoFile || video) && (
              <button
                type="button"
                className="va-button"
                onClick={() => {
                  setSelectionFailed(false)
                  setError('')
                }}
              >
                Keep previous video
              </button>
            )}
          </div>
        )}

        {converting && (
          <div
            className="va-progress-section"
            aria-live="polite"
          >
            <div className="va-progress-heading">
              <span>
                <LoaderCircle
                  size={17}
                  className="va-spin"
                />

                {conversionStage}
              </span>

              <strong>{conversionProgress}%</strong>
            </div>

            <progress
              max={100}
              value={conversionProgress}
              aria-label="Video conversion progress"
            />

            <small>
              Converting on your device.
              Please keep this window open.
            </small>
          </div>
        )}

        {uploading && (
          <div
            className="va-progress-section"
            aria-live="polite"
          >
            <div className="va-progress-heading">
              <span>
                <LoaderCircle
                  size={17}
                  className="va-spin"
                />

                {stage}
              </span>

              <strong>{progress}%</strong>
            </div>

            <progress
              max={100}
              value={progress}
              aria-label="Video upload progress"
            />

            <small>
              Please keep this window open.
            </small>
          </div>
        )}

        <footer className="va-dialog-footer">
          {converting ? (
            <button
              type="button"
              className="va-button"
              onClick={() => {
                conversionRef.current?.abort()
                setConversionStage('Cancelling...')
              }}
            >
              Cancel Conversion
            </button>
          ) : uploading ? (
            <button
              type="button"
              className="va-button"
              disabled={!canCancelUpload}
              onClick={() =>
                controllerRef.current?.abort()
              }
            >
              Cancel Upload
            </button>
          ) : (
            <>
              <button
                type="button"
                className="va-button"
                onClick={handleClose}
              >
                Cancel
              </button>

              <div className="va-save-actions">
                <button
                  type="submit"
                  value="draft"
                  disabled={generatingThumbnail || converting || selectionFailed}
                  className="va-button"
                >
                  Save Draft
                </button>

                <button
                  type="submit"
                  value="published"
                  disabled={generatingThumbnail || converting || selectionFailed}
                  className="va-primary-button"
                >
                  <CheckCircle2 size={17} />

                  {video?.status === 'published'
                    ? 'Save & Publish'
                    : 'Publish Video'}
                </button>
              </div>
            </>
          )}
        </footer>
      </form>
    </dialog>
  )
}

// =========================================
// VIDEO PREVIEW DIALOG
// =========================================

function VideoPreview({
  video,
  onClose,
}) {
  const dialogRef = useRef(null)

  const [url, setUrl] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current

    dialog.showModal()

    const previousOverflow =
      document.body.style.overflow

    document.body.style.overflow = 'hidden'

    let active = true

    getVideoPlaybackUrl(video.video_path)
      .then((signedUrl) => {
        if (active) {
          setUrl(signedUrl)
        }
      })
      .catch(() => {
        if (active) {
          setError(
            'Unable to load this video.'
          )
        }
      })

    return () => {
      active = false

      document.body.style.overflow =
        previousOverflow

      dialog.close()
    }
  }, [video.video_path])

  return (
    <dialog
      ref={dialogRef}
      className="va-dialog va-preview-dialog"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <header className="va-dialog-header">
        <div>
          <span className="va-eyebrow">
            VIDEO PREVIEW
          </span>

          <h2>{video.title}</h2>
        </div>

        <button
          type="button"
          className="va-icon-button"
          onClick={onClose}
          aria-label="Close preview"
        >
          <X size={21} />
        </button>
      </header>

      <div className="va-preview-content">
        {error ? (
          <div className="va-error">
            {error}
          </div>
        ) : url ? (
          <video
            src={url}
            controls
            playsInline
            preload="metadata"
            onError={() =>
              setError(
                'This video could not be played.'
              )
            }
          />
        ) : (
          <div className="va-empty">
            <LoaderCircle
              className="va-spin"
              size={30}
            />

            Loading video...
          </div>
        )}

        <p>{video.description}</p>
      </div>
    </dialog>
  )
}

// =========================================
// MAIN ADMIN PAGE
// =========================================

export default function ManageVideos() {
  const [videos, setVideos] = useState([])

  const [counts, setCounts] = useState({
    total: 0,
    draft: 0,
    published: 0,
    featured: 0,
  })

  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] =
    useState('')

  const [status, setStatus] = useState('all')
  const [category, setCategory] = useState('all')

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [editor, setEditor] = useState(null)
  const [preview, setPreview] = useState(null)

  const [refreshKey, setRefreshKey] =
    useState(0)

  const actionRef = useRef(false)

  // =========================================
  // SEARCH DEBOUNCE
  // =========================================

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(0)
      setDebouncedSearch(search)
    }, 300)

    return () => clearTimeout(timer)
  }, [search])

  // =========================================
  // LOAD VIDEOS AND COUNTS
  // =========================================

  useEffect(() => {
    let active = true

    async function loadVideos() {
      setLoading(true)
      setError('')

      try {
        const [result, statistics] =
          await Promise.all([
            getAdminVideos({
              page,
              pageSize: PAGE_SIZE,
              status,
              category,
              search: debouncedSearch,
            }),

            getVideoCounts(),
          ])

        if (!active) return

        setVideos(result.videos)
        setTotal(result.count)
        setCounts(statistics)

        if (
          page > 0 &&
          page * PAGE_SIZE >= result.count
        ) {
          setPage(
            Math.max(
              0,
              Math.ceil(
                result.count / PAGE_SIZE
              ) - 1
            )
          )
        }
      } catch (loadError) {
        if (!active) return

        setError(
          loadError.message ||
            'Unable to load videos.'
        )
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadVideos()

    return () => {
      active = false
    }
  }, [
    page,
    status,
    category,
    debouncedSearch,
    refreshKey,
  ])

  function refresh() {
    setRefreshKey((previous) => previous + 1)
  }

  // =========================================
  // SHARED ADMIN ACTION
  // =========================================

  async function runAction(action) {
    if (actionRef.current) return

    actionRef.current = true

    setBusy(true)
    setError('')
    setNotice('')

    try {
      const message = await action()

      setNotice(message)
      refresh()
    } catch (actionError) {
      setError(
        actionError.message ||
          'Unable to complete this action.'
      )
    } finally {
      actionRef.current = false
      setBusy(false)
    }
  }

  // =========================================
  // PUBLISH / UNPUBLISH
  // =========================================

  function handleStatus(video) {
    const nextStatus =
      video.status === 'published'
        ? 'draft'
        : 'published'

    if (
      nextStatus === 'draft' &&
      !window.confirm(
        `Unpublish "${video.title}"? It will be removed from the public Watch page.`
      )
    ) {
      return
    }

    runAction(async () => {
      await updateVideoStatus(
        video.id,
        nextStatus
      )

      return nextStatus === 'published'
        ? 'Video published successfully.'
        : 'Video moved to drafts.'
    })
  }

  // =========================================
  // FEATURE VIDEO
  // =========================================

  function handleFeature(video) {
    runAction(async () => {
      await updateVideoFeatured(
        video.id,
        !video.featured
      )

      return video.featured
        ? 'Featured status removed.'
        : 'Video is now featured.'
    })
  }

  // =========================================
  // DELETE VIDEO
  // =========================================

  function handleDelete(video) {
    const confirmed = window.confirm(
      `Permanently delete "${video.title}"? This will also attempt to remove its media files.`
    )

    if (!confirmed) return

    runAction(async () => {
      const result = await deleteVideo(video.id)

      return [
        'Video deleted successfully.',
        ...result.cleanupWarnings,
      ].join(' ')
    })
  }

  const totalPages = Math.max(
    1,
    Math.ceil(total / PAGE_SIZE)
  )

  return (
    <main className="videos-admin">
      <header className="va-header">
        <nav className="va-navigation">
          <Link
            to="/admin"
            className="va-button"
          >
            <ArrowLeft size={17} />
            Dashboard
          </Link>

          <Link
            to="/watch"
            className="va-button"
          >
            Watch Page
            <ArrowUpRight size={17} />
          </Link>
        </nav>

        <div className="va-heading-row">
          <div>
            <span className="va-eyebrow">
              GREATER P.D.T. ADMINISTRATION
            </span>

            <h1>Manage Videos</h1>

            <p>
              Upload and manage church media,
              worship clips and featured messages.
            </p>
          </div>

          <button
            type="button"
            className="va-primary-button"
            disabled={busy}
            onClick={() =>
              setEditor({ video: null })
            }
          >
            <Plus size={20} />
            Upload Video
          </button>
        </div>
      </header>

      <section
        className="va-stats"
        aria-label="Video statistics"
      >
        {[
          {
            label: 'Total Videos',
            value: counts.total,
            icon: Film,
          },
          {
            label: 'Published',
            value: counts.published,
            icon: Eye,
          },
          {
            label: 'Drafts',
            value: counts.draft,
            icon: EyeOff,
          },
          {
            label: 'Featured',
            value: counts.featured,
            icon: Star,
          },
        ].map((item) => {
          const Icon = item.icon

          return (
            <article
              className="va-stat"
              key={item.label}
            >
              <span>
                <Icon size={18} />
                {item.label}
              </span>

              <strong>{item.value}</strong>
            </article>
          )
        })}
      </section>

      <section className="va-storage-note">
        <HardDrive size={20} />

        <div>
          <strong>
            Short-form church media
          </strong>

          <p>
            Select MOV or MP4 clips up to 175 MB. Final uploads must be 50 MB or smaller.
            Storage and bandwidth are shared
            with the church's Supabase project.
          </p>
        </div>
      </section>

      {error && (
        <div
          className="va-error"
          role="alert"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          className="va-notice"
          role="status"
        >
          <CheckCircle2 size={18} />

          <span>{notice}</span>

          <button
            type="button"
            className="va-icon-button"
            onClick={() => setNotice('')}
            aria-label="Dismiss notification"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <section className="va-toolbar">
        <label className="va-search">
          <Search size={19} />

          <input
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search videos..."
            aria-label="Search videos"
          />
        </label>

        <div className="va-filters">
          <select
            value={status}
            aria-label="Filter by status"
            onChange={(event) => {
              setPage(0)
              setStatus(event.target.value)
            }}
          >
            <option value="all">
              All Statuses
            </option>

            <option value="published">
              Published
            </option>

            <option value="draft">
              Drafts
            </option>
          </select>

          <select
            value={category}
            aria-label="Filter by category"
            onChange={(event) => {
              setPage(0)
              setCategory(event.target.value)
            }}
          >
            <option value="all">
              All Categories
            </option>

            {videoCategories.map((item) => (
              <option
                key={item.value}
                value={item.value}
              >
                {item.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="va-icon-button"
            disabled={loading || busy}
            onClick={refresh}
            aria-label="Refresh videos"
          >
            <RefreshCw
              size={18}
              className={
                loading ? 'va-spin' : ''
              }
            />
          </button>
        </div>
      </section>

      {loading ? (
        <section className="va-empty">
          <LoaderCircle
            size={32}
            className="va-spin"
          />

          <p>Loading videos...</p>
        </section>
      ) : videos.length === 0 ? (
        <section className="va-empty">
          <Film size={45} />

          <h2>
            {counts.total === 0
              ? 'Your video library starts here.'
              : 'No matching videos.'}
          </h2>

          <p>
            {counts.total === 0
              ? 'Upload your first video to share with the Greater P.D.T. community.'
              : 'Try adjusting your search or filters.'}
          </p>

          {counts.total === 0 && (
            <button
              type="button"
              className="va-primary-button"
              onClick={() =>
                setEditor({ video: null })
              }
            >
              <Plus size={18} />
              Upload First Video
            </button>
          )}
        </section>
      ) : (
        <>
          <section className="va-grid">
            {videos.map((video) => (
              <VideoCard
                key={video.id}
                video={video}
                busy={busy}
                onPreview={setPreview}
                onEdit={(item) =>
                  setEditor({ video: item })
                }
                onStatus={handleStatus}
                onFeature={handleFeature}
                onDelete={handleDelete}
              />
            ))}
          </section>

          <nav
            className="va-pagination"
            aria-label="Video pages"
          >
            <button
              type="button"
              className="va-button"
              disabled={page === 0 || busy}
              onClick={() =>
                setPage((previous) =>
                  Math.max(0, previous - 1)
                )
              }
            >
              Previous
            </button>

            <span>
              Page {page + 1} of {totalPages}
            </span>

            <button
              type="button"
              className="va-button"
              disabled={
                page + 1 >= totalPages || busy
              }
              onClick={() =>
                setPage((previous) =>
                  previous + 1
                )
              }
            >
              Next
            </button>
          </nav>
        </>
      )}

      <footer className="va-footer">
        GREATER PRAISE AND DELIVERANCE TABERNACLE
      </footer>

      {editor && (
        <VideoEditor
          video={editor.video}
          onClose={() => setEditor(null)}
          onSaved={(result, warnings) => {
            setEditor(null)

            setNotice(
              [
                result.status === 'published'
                  ? 'Video published successfully.'
                  : 'Video saved as a draft.',

                ...warnings,
              ].join(' ')
            )

            setPage(0)
            refresh()
          }}
        />
      )}

      {preview && (
        <VideoPreview
          video={preview}
          onClose={() => setPreview(null)}
        />
      )}
    </main>
  )
}