import { FFmpeg } from '@ffmpeg/ffmpeg'
import { fetchFile } from '@ffmpeg/util'

// =========================================
// CONFIGURATION
// =========================================

export const MAX_SOURCE_VIDEO_SIZE =
  175 * 1024 * 1024

export const MAX_OUTPUT_VIDEO_SIZE =
  50 * 1024 * 1024

const TARGET_OUTPUT_SIZE =
  47 * 1024 * 1024

const ACCEPTED_EXTENSIONS = [
  'mp4',
  'mov',
]

let ffmpeg = null
let converting = false

// =========================================
// VALIDATE SOURCE VIDEO
// =========================================

export function validateSourceVideo(file) {
  if (!(file instanceof File)) {
    throw new Error('Please select a video.')
  }

  const extension = file.name
    .split('.')
    .pop()
    ?.toLowerCase()

  if (!ACCEPTED_EXTENSIONS.includes(extension)) {
    throw new Error(
      'Please select an MP4 or MOV video.'
    )
  }

  if (file.size <= 0) {
    throw new Error('The video file is empty.')
  }

  if (file.size > MAX_SOURCE_VIDEO_SIZE) {
    throw new Error(
      'Source videos cannot exceed 175 MB.'
    )
  }

  return extension
}

// =========================================
// CHECK IF CONVERSION IS REQUIRED
// =========================================

export function needsVideoConversion(file) {
  const extension = validateSourceVideo(file)

  return (
    extension === 'mov' ||
    file.size > MAX_OUTPUT_VIDEO_SIZE
  )
}

// =========================================
// LOAD CONVERSION ENGINE
// =========================================

async function loadConverter() {
  if (ffmpeg?.loaded) {
    return ffmpeg
  }

  const engine = new FFmpeg()

  try {
    const base = new URL(
      `${import.meta.env.BASE_URL}ffmpeg/`,
      window.location.origin
    )

    await engine.load({
      coreURL: new URL(
        'ffmpeg-core.js',
        base
      ).href,

      wasmURL: new URL(
        'ffmpeg-core.wasm',
        base
      ).href,
    })

    ffmpeg = engine

    return engine
  } catch {
    engine.terminate()

    throw new Error(
      'Unable to initialize the video converter.'
    )
  }
}

// =========================================
// CONVERT VIDEO
// =========================================

export async function prepareVideo(
  file,
  {
    onProgress,
    onStage,
    signal,
  } = {}
) {
  const extension = validateSourceVideo(file)

  if (signal?.aborted) {
    throw new DOMException(
      'Conversion cancelled.',
      'AbortError'
    )
  }

  // Keep smaller MP4 files unchanged.

  if (!needsVideoConversion(file)) {
    onProgress?.(100)

    return {
      file,
      converted: false,
      originalSize: file.size,
      finalSize: file.size,
    }
  }

  if (converting) {
    throw new Error(
      'Another video is currently being converted.'
    )
  }

  converting = true

  let engine = null
  let cancelled = false
  let duration = 0
  let attempt = 1

  const inputName = `input.${extension}`
  const outputName = 'output.mp4'

  function cancelConversion() {
    cancelled = true

    if (ffmpeg) {
      ffmpeg.terminate()
      ffmpeg = null
    }
  }

  function checkCancelled() {
    if (cancelled || signal?.aborted) {
      throw new DOMException(
        'Conversion cancelled.',
        'AbortError'
      )
    }
  }

  function handleProgress({ progress }) {
    if (!Number.isFinite(progress)) return

    const percentage = Math.max(
      0,
      Math.min(
        99,
        Math.round(progress * 100)
      )
    )

    onProgress?.(percentage)
  }

  function handleLog({ message }) {
    const match = message.match(
      /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/
    )

    if (match) {
      duration =
        Number(match[1]) * 3600 +
        Number(match[2]) * 60 +
        Number(match[3])
    }
  }

  signal?.addEventListener(
    'abort',
    cancelConversion,
    { once: true }
  )

  try {
    onStage?.('Loading video converter...')
    onProgress?.(0)

    engine = await loadConverter()

    checkCancelled()

    engine.on('progress', handleProgress)
    engine.on('log', handleLog)

    onStage?.('Preparing video...')

    await engine.writeFile(
      inputName,
      await fetchFile(file)
    )

    checkCancelled()

    // First attempt: H.264 / AAC at up to 720p.

    onStage?.('Converting video to MP4...')

    const result = await engine.exec([
      '-y',
      '-i', inputName,

      '-map', '0:v:0',
      '-map', '0:a:0?',

      '-vf',
      "scale=w='min(1280,iw)':h='min(720,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",

      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-crf', '26',
      '-pix_fmt', 'yuv420p',

      '-c:a', 'aac',
      '-b:a', '96k',

      '-movflags', '+faststart',

      outputName,
    ])

    checkCancelled()

    if (result !== 0) {
      throw new Error(
        'The selected video could not be converted.'
      )
    }

    let output = await engine.readFile(outputName)

    // Second attempt: target a smaller file
    // using the detected video duration.

    if (output.byteLength > MAX_OUTPUT_VIDEO_SIZE) {
      attempt = 2

      if (!duration || !Number.isFinite(duration)) {
        throw new Error(
          'Unable to determine video duration for compression.'
        )
      }

      const targetBitrate = Math.floor(
        (TARGET_OUTPUT_SIZE * 8) /
        duration /
        1000
      )

      const videoBitrate = targetBitrate - 80

      if (videoBitrate < 100) {
        throw new Error(
          'This video is too long. Please select a shorter snippet.'
        )
      }

      onStage?.('Compressing video to fit storage limit...')
      onProgress?.(0)

      await engine.deleteFile(outputName)

      const compressedResult = await engine.exec([
        '-y',
        '-i', inputName,

        '-map', '0:v:0',
        '-map', '0:a:0?',

        '-vf',
        "scale=w='min(854,iw)':h='min(480,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",

        '-c:v', 'libx264',
        '-preset', 'ultrafast',

        '-b:v', `${videoBitrate}k`,
        '-maxrate', `${videoBitrate}k`,
        '-bufsize', `${videoBitrate * 2}k`,

        '-pix_fmt', 'yuv420p',

        '-c:a', 'aac',
        '-b:a', '64k',

        '-movflags', '+faststart',

        outputName,
      ])

      checkCancelled()

      if (compressedResult !== 0) {
        throw new Error(
          'Video compression failed.'
        )
      }

      output = await engine.readFile(outputName)
    }

    if (!output.byteLength) {
      throw new Error(
        'The converted video is empty.'
      )
    }

    if (output.byteLength > MAX_OUTPUT_VIDEO_SIZE) {
      throw new Error(
        'The converted video still exceeds 50 MB. Please select a shorter snippet.'
      )
    }

    checkCancelled()

    const outputFile = new File(
      [output],
      file.name.replace(/\.(mov|mp4)$/i, '') +
        '.mp4',
      {
        type: 'video/mp4',
        lastModified: Date.now(),
      }
    )

    onStage?.('Video ready')
    onProgress?.(100)

    return {
      file: outputFile,
      converted: true,
      originalSize: file.size,
      finalSize: outputFile.size,
      attempts: attempt,
    }
  } catch (error) {
    checkCancelled()

    throw error
  } finally {
    signal?.removeEventListener(
      'abort',
      cancelConversion
    )

    if (engine) {
      engine.off('progress', handleProgress)
      engine.off('log', handleLog)

      if (engine.loaded) {
        await engine.deleteFile(inputName)
          .catch(() => {})

        await engine.deleteFile(outputName)
          .catch(() => {})

        engine.terminate()
      }
    }

    ffmpeg = null
    converting = false
  }
}