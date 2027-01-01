import type { PhotoPayload } from '../types'

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('Could not read image'))
    reader.readAsDataURL(blob)
  })
}

async function loadBitmap(file: File): Promise<ImageBitmap> {
  return createImageBitmap(file, { imageOrientation: 'from-image' })
}

function drawToCanvas(source: ImageBitmap, maxEdge: number): HTMLCanvasElement {
  const scale = Math.min(1, maxEdge / Math.max(source.width, source.height))
  const width = Math.max(1, Math.round(source.width * scale))
  const height = Math.max(1, Math.round(source.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas is not supported in this browser')
  context.fillStyle = '#F5F2E9'
  context.fillRect(0, 0, width, height)
  context.drawImage(source, 0, 0, width, height)
  return canvas
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not compress image'))),
      'image/jpeg',
      quality,
    )
  })
}

async function compress(
  source: ImageBitmap | HTMLCanvasElement,
  maxEdge: number,
  quality: number,
): Promise<PhotoPayload> {
  const canvas =
    source instanceof HTMLCanvasElement ? source : drawToCanvas(source, maxEdge)
  const blob = await canvasToBlob(canvas, quality)
  const dataUrl = await blobToDataUrl(blob)
  return { blob, dataUrl }
}

export async function fileToPhoto(file: File): Promise<PhotoPayload> {
  if (!file.type.startsWith('image/')) {
    throw new Error('That file is not an image')
  }
  const bitmap = await loadBitmap(file)
  try {
    return await compress(bitmap, 1600, 0.82)
  } finally {
    bitmap.close()
  }
}

export async function fileToAvatar(file: File): Promise<PhotoPayload> {
  if (!file.type.startsWith('image/')) {
    throw new Error('That file is not an image')
  }
  const bitmap = await loadBitmap(file)
  try {
    return await compress(bitmap, 320, 0.8)
  } finally {
    bitmap.close()
  }
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const response = await fetch(dataUrl)
  return response.blob()
}
