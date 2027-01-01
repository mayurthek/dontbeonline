import type { PhotoPayload } from '../types'

export type CameraErrorReason = 'denied' | 'unavailable' | 'insecure' | 'unknown'

export class CameraError extends Error {
  reason: CameraErrorReason

  constructor(reason: CameraErrorReason, message: string) {
    super(message)
    this.name = 'CameraError'
    this.reason = reason
  }
}

export function isCameraSupported(): boolean {
  return Boolean(window.isSecureContext && navigator.mediaDevices?.getUserMedia)
}

export async function startCamera(): Promise<MediaStream> {
  if (!window.isSecureContext) {
    throw new CameraError(
      'insecure',
      'The camera only works over HTTPS or on localhost.',
    )
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    throw new CameraError('unavailable', 'This browser cannot open a live camera.')
  }

  try {
    return await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1920 },
        height: { ideal: 1440 },
      },
      audio: false,
    })
  } catch (error) {
    const name = error instanceof DOMException ? error.name : ''

    if (name === 'NotAllowedError' || name === 'SecurityError') {
      throw new CameraError('denied', 'Camera permission was denied.')
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      throw new CameraError('unavailable', 'No camera was found on this device.')
    }
    if (name === 'OverconstrainedError') {
      try {
        return await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      } catch {
        throw new CameraError('unavailable', 'This camera could not be started.')
      }
    }
    throw new CameraError('unknown', 'The camera could not be started.')
  }
}

export function stopCamera(stream: MediaStream | null | undefined): void {
  stream?.getTracks().forEach((track) => track.stop())
}

export async function captureVideoFrame(video: HTMLVideoElement): Promise<PhotoPayload> {
  const width = video.videoWidth
  const height = video.videoHeight
  if (!width || !height) {
    throw new Error('The camera is still starting. Try again in a moment.')
  }

  const maxEdge = 1600
  const scale = Math.min(1, maxEdge / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)

  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas is not supported in this browser')

  context.drawImage(video, 0, 0, canvas.width, canvas.height)

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error('Could not capture photo'))),
      'image/jpeg',
      0.82,
    )
  })

  const dataUrl = canvas.toDataURL('image/jpeg', 0.82)
  return { blob, dataUrl }
}
