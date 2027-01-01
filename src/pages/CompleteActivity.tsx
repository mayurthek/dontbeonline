import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ImagePlus,
  RotateCcw,
  Share2,
  Shield,
  Upload,
  X,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Button, buttonStyles } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { PageLoader, Spinner } from '../components/ui/Spinner'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { categoryMeta } from '../data/meta'
import { api, ApiError } from '../lib/api'
import {
  CameraError,
  captureVideoFrame,
  isCameraSupported,
  startCamera,
  stopCamera,
  type CameraErrorReason,
} from '../lib/camera'
import { siteUrl } from '../lib/config'
import { fileToPhoto } from '../lib/image'
import { formatDate, formatMinutes } from '../lib/format'
import { useActivity, useActivityCompletion } from '../lib/queries'
import { shareLink } from '../lib/share'
import { useDocumentMeta } from '../lib/meta'
import type { Completion, PhotoPayload } from '../types'

type Phase = 'primer' | 'requesting' | 'live' | 'review' | 'submitting' | 'success' | 'error'

interface CameraProblem {
  reason: CameraErrorReason
  message: string
}

const problemCopy: Record<CameraErrorReason, { title: string; body: string }> = {
  denied: {
    title: 'The camera is blocked.',
    body: 'Allow camera access for this site in your browser settings, then try again. On iPhone, check Settings → Safari → Camera.',
  },
  insecure: {
    title: 'The camera needs a secure connection.',
    body: 'Camera access only works over HTTPS or on localhost. You can still use the camera app fallback below.',
  },
  unavailable: {
    title: 'No camera was found.',
    body: 'This device or browser does not expose a camera. Use the camera app fallback below instead.',
  },
  unknown: {
    title: 'The camera would not start.',
    body: 'Something got in the way. Try again, or use the camera app fallback below.',
  },
}

export function CompleteActivity() {
  useDocumentMeta({ title: 'Complete activity', noindex: true })

  const { slug } = useParams()
  const navigate = useNavigate()
  const { user, refresh } = useAuth()
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const { data: activity, isLoading } = useActivity(slug)
  const { data: existing, isLoading: checkingExisting } = useActivityCompletion(
    user?.id,
    activity?.id,
  )

  const [phase, setPhase] = useState<Phase>('primer')
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [photo, setPhoto] = useState<PhotoPayload | null>(null)
  const [problem, setProblem] = useState<CameraProblem | null>(null)
  const [result, setResult] = useState<Completion | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const videoRef = useRef<HTMLVideoElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    return () => stopCamera(stream)
  }, [stream])

  useEffect(() => {
    if (phase === 'live' && videoRef.current && stream) {
      videoRef.current.srcObject = stream
      void videoRef.current.play().catch(() => undefined)
    }
  }, [phase, stream])

  function closeCamera() {
    stopCamera(stream)
    setStream(null)
  }

  async function openCamera() {
    setProblem(null)
    setSubmitError(null)
    setPhase('requesting')

    if (!isCameraSupported()) {
      setPhase('error')
      setProblem({
        reason: window.isSecureContext ? 'unavailable' : 'insecure',
        message: 'Live camera unavailable.',
      })
      return
    }

    try {
      const nextStream = await startCamera()
      setStream(nextStream)
      setPhase('live')
    } catch (error) {
      closeCamera()
      setPhase('error')
      if (error instanceof CameraError) {
        setProblem({ reason: error.reason, message: error.message })
      } else {
        setProblem({ reason: 'unknown', message: 'The camera would not start.' })
      }
    }
  }

  async function capture() {
    if (!videoRef.current) return
    try {
      const captured = await captureVideoFrame(videoRef.current)
      closeCamera()
      setPhoto(captured)
      setPhase('review')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not capture a photo', 'error')
    }
  }

  async function handleFallbackFile(file: File | undefined) {
    if (!file) return
    setProblem(null)
    setSubmitError(null)
    setPhase('requesting')
    try {
      const captured = await fileToPhoto(file)
      setPhoto(captured)
      setPhase('review')
    } catch (error) {
      setPhase('error')
      setProblem({
        reason: 'unknown',
        message: error instanceof Error ? error.message : 'Could not use that image.',
      })
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function submit() {
    if (!photo || !activity) return
    setSubmitError(null)
    setPhase('submitting')
    try {
      const completion = await api.completeActivity(activity.id, photo)
      setResult(completion)
      setPhase('success')
      await refresh()
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['completions'] }),
        queryClient.invalidateQueries({ queryKey: ['completion'] }),
        queryClient.invalidateQueries({ queryKey: ['profile'] }),
      ])
    } catch (error) {
      if (error instanceof ApiError && error.code === 'already_completed') {
        setSubmitError('You have already completed this activity.')
        setPhase('review')
        await queryClient.invalidateQueries({ queryKey: ['completion'] })
        return
      }
      setSubmitError(
        error instanceof Error ? error.message : 'Could not submit your completion.',
      )
      setPhase('review')
    }
  }

  async function share() {
    if (!result || !activity) return
    const outcome = await shareLink({
      title: activity.title,
      text: `I did “${activity.title}” and earned ${result.pointsEarned} points on dontbe.online.`,
      url: `${siteUrl}/c/${result.shareToken}`,
    })
    if (outcome === 'copied') toast('Share link copied.', 'success')
    if (outcome === 'failed') toast('Could not share. Copy the link instead.', 'error')
  }

  if (isLoading || checkingExisting) return <PageLoader />

  if (!activity) {
    return (
      <div className="container-page py-16">
        <EmptyState
          eyebrow="404"
          title="That activity does not exist."
          action={
            <Link to="/explore" className={buttonStyles('primary')}>
              Back to explore
            </Link>
          }
        />
      </div>
    )
  }

  if (existing && phase !== 'success') {
    return (
      <div className="container-page py-12 md:py-16">
        <div className="mx-auto max-w-xl border border-ink/15">
          <div className="bg-moss p-8 text-paper">
            <p className="label text-paper/60">Already done</p>
            <h1 className="mt-3 font-display text-3xl leading-tight">
              You have already completed this one.
            </h1>
          </div>
          <div className="space-y-5 p-8">
            <p className="text-sm leading-6 text-ink/65">
              {activity.title} was completed on {formatDate(existing.completedAt)} and
              earned you {existing.pointsEarned} points. One completion per activity.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to={`/c/${existing.shareToken}`} className={buttonStyles('primary')}>
                <Share2 size={15} aria-hidden="true" />
                View completion
              </Link>
              <Link to="/explore" className={buttonStyles('outline')}>
                Find another
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (phase === 'success' && result) {
    return (
      <div className="container-page py-12 md:py-16">
        <div className="mx-auto max-w-2xl">
          <div className="border border-ink/15">
            <div className="bg-acid p-8 text-center md:p-12">
              <p className="label text-ink/60">Completion recorded</p>
              <p className="mt-4 font-display text-[clamp(4rem,12vw,7rem)] leading-none tracking-[-0.05em]">
                +{result.pointsEarned}
              </p>
              <p className="mt-2 font-mono text-[11px] tracking-[0.16em] text-ink/60 uppercase">
                points earned
              </p>
            </div>
            <div className="p-8 text-center">
              <h1 className="font-display text-3xl leading-tight">That counts.</h1>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-ink/60">
                “{activity.title}” is now on your profile. Go and do something else
                before you start scrolling again.
              </p>

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button onClick={() => void share()} variant="primary">
                  <Share2 size={15} aria-hidden="true" />
                  Share it
                </Button>
                <Link to="/me/activities" className={buttonStyles('outline')}>
                  View my activities
                </Link>
              </div>

              <div className="mt-6 border-t border-ink/10 pt-5">
                <p className="label mb-2 text-ink/40">Your share link</p>
                <p className="truncate font-mono text-[11px] text-ink/55">
                  {siteUrl}/c/{result.shareToken}
                </p>
              </div>

              <Link
                to="/explore"
                className="mt-6 inline-flex items-center gap-1.5 text-[13px] text-ink/55 transition hover:text-ink"
              >
                Find the next thing
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const category = categoryMeta[activity.category]

  return (
    <div className="container-page py-8 md:py-12">
      <Link
        to={`/activities/${activity.slug}`}
        className="inline-flex items-center gap-1.5 text-[13px] text-ink/55 transition hover:text-ink"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        Back to activity
      </Link>

      <div className="mx-auto mt-5 max-w-3xl">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink/15 pb-5">
          <div>
            <p className="label mb-2 text-ink/45">{category.label}</p>
            <h1 className="font-display text-[clamp(1.8rem,4vw,2.8rem)] leading-[1.02] tracking-[-0.03em]">
              {activity.title}
            </h1>
          </div>
          <div className="text-right">
            <p className="font-mono text-[10px] tracking-[0.12em] text-ink/40 uppercase">
              {formatMinutes(activity.estimatedMinutes)}
            </p>
            <p className="font-display text-2xl leading-none">{activity.points} pts</p>
          </div>
        </div>

        {phase === 'primer' ? (
          <div className="mt-8 grid gap-8 md:grid-cols-2">
            <div>
              <p className="label mb-3 text-ink/45">Proof of life</p>
              <h2 className="font-display text-3xl leading-tight">
                Take a photo of the thing you did.
              </h2>
              <p className="mt-3 text-sm leading-6 text-ink/65">
                The photo is your proof. It is stored privately and only appears on
                your profile or a share link you choose to send.
              </p>

              <ul className="mt-6 space-y-3 text-[13px] leading-5 text-ink/70">
                <li className="flex gap-2.5">
                  <Shield size={16} className="mt-0.5 shrink-0 text-moss" aria-hidden="true" />
                  Camera only. No gallery uploads in the live camera flow.
                </li>
                <li className="flex gap-2.5">
                  <Check size={16} className="mt-0.5 shrink-0 text-moss" aria-hidden="true" />
                  One completion per activity. Points are awarded once.
                </li>
                <li className="flex gap-2.5">
                  <Camera size={16} className="mt-0.5 shrink-0 text-moss" aria-hidden="true" />
                  Location data is stripped when the photo is compressed.
                </li>
              </ul>

              <div className="mt-7 flex flex-wrap gap-3">
                <Button onClick={() => void openCamera()} size="lg">
                  <Camera size={17} aria-hidden="true" />
                  Open camera
                </Button>
                <Button variant="ghost" onClick={() => navigate(-1)}>
                  Not now
                </Button>
              </div>
            </div>

            <div className="flex flex-col justify-between border border-ink/15 bg-moss/10 p-6">
              <div>
                <p className="label text-ink/40">What counts</p>
                <p className="mt-3 font-display text-2xl leading-tight">
                  A real photo, taken now.
                </p>
                <p className="mt-2 text-[13px] leading-6 text-ink/60">
                  It does not need to be beautiful. It needs to be yours. Sunlight,
                  messy hands, a view, the evidence that you left the house.
                </p>
              </div>
              <p className="mt-8 font-mono text-[10px] tracking-[0.12em] text-ink/35 uppercase">
                This is not surveillance. It is a receipt.
              </p>
            </div>
          </div>
        ) : null}

        {phase === 'requesting' ? (
          <div className="mt-8 flex min-h-72 flex-col items-center justify-center gap-4 border border-ink/15 bg-ink/[0.03]">
            <Spinner label="Getting the camera ready" />
            <p className="max-w-xs text-center text-xs leading-5 text-ink/45">
              If your browser asks for permission, choose allow.
            </p>
          </div>
        ) : null}

        {phase === 'live' ? (
          <div className="mt-8">
            <div className="relative overflow-hidden border border-ink/15 bg-ink">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="mx-auto max-h-[68vh] w-full object-contain"
              />
              <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 bg-ink/70 px-2 py-1 font-mono text-[10px] tracking-[0.1em] text-paper uppercase">
                <span className="h-1.5 w-1.5 bg-clay" aria-hidden="true" />
                Live
              </span>
            </div>

            <div className="mt-5 flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={() => {
                  closeCamera()
                  setPhase('primer')
                }}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-ink/20 text-ink/60 transition hover:border-ink hover:text-ink"
                aria-label="Close camera"
              >
                <X size={20} />
              </button>

              <button
                type="button"
                onClick={() => void capture()}
                className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-ink bg-acid transition hover:scale-[1.03]"
                aria-label="Take photo"
              >
                <Camera size={26} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-ink/20 text-ink/60 transition hover:border-ink hover:text-ink"
                aria-label="Use camera app instead"
              >
                <ImagePlus size={19} />
              </button>
            </div>
          </div>
        ) : null}

        {phase === 'review' && photo ? (
          <div className="mt-8">
            <div className="border border-ink/15 bg-ink">
              <img
                src={photo.dataUrl}
                alt="The photo you just captured"
                className="mx-auto max-h-[62vh] w-full object-contain"
              />
            </div>

            {submitError ? (
              <div className="mt-4 border border-clay bg-clay/10 px-4 py-3 text-[13px] leading-5 text-ink/75">
                {submitError}
              </div>
            ) : null}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setPhoto(null)
                  setSubmitError(null)
                  void openCamera()
                }}
              >
                <RotateCcw size={15} aria-hidden="true" />
                Retake
              </Button>
              <Button variant="primary" size="lg" onClick={() => void submit()}>
                <Check size={17} aria-hidden="true" />
                Submit and earn {activity.points} pts
              </Button>
            </div>
            <p className="mt-3 text-center text-[11px] text-ink/40">
              By submitting, you confirm you actually did this activity.
            </p>
          </div>
        ) : null}

        {phase === 'submitting' ? (
          <div className="mt-8 flex min-h-72 flex-col items-center justify-center gap-4 border border-ink/15 bg-acid/20">
            <Spinner label="Saving your proof" />
            <p className="text-xs text-ink/45">This should only take a moment.</p>
          </div>
        ) : null}

        {phase === 'error' && problem ? (
          <div className="mt-8 border border-ink/15">
            <div className="bg-clay/15 p-6">
              <p className="label text-ink/45">Camera trouble</p>
              <h2 className="mt-2 font-display text-2xl leading-tight">
                {problemCopy[problem.reason].title}
              </h2>
              <p className="mt-2 max-w-lg text-sm leading-6 text-ink/65">
                {problemCopy[problem.reason].body}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 p-6">
              <Button onClick={() => void openCamera()}>Try the camera again</Button>
              <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                <Upload size={15} aria-hidden="true" />
                Use camera app
              </Button>
            </div>
          </div>
        ) : null}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(event) => void handleFallbackFile(event.target.files?.[0])}
          tabIndex={-1}
        />
      </div>
    </div>
  )
}
