import { useEffect, useRef, useState } from 'react'
import { Camera, CameraOff } from 'lucide-react'
import jsQR from 'jsqr'
import Button from '../ui/Button'
import FormAlert from '../ui/FormAlert'

export default function QrScanner({ onDetect }: { onDetect: (text: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const onDetectRef = useRef(onDetect)

  useEffect(() => {
    onDetectRef.current = onDetect
  }, [onDetect])

  useEffect(() => {
    if (!running) return
    let cancelled = false
    let frame = 0
    let stream: MediaStream | null = null

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('This browser cannot use the camera. Enter the code manually instead.')
        setRunning(false)
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
      } catch {
        if (!cancelled) {
          setError('Camera access was blocked. Allow the camera in your browser, or enter the code manually.')
          setRunning(false)
        }
        return
      }
      if (cancelled) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      const video = videoRef.current
      if (!video) return
      video.srcObject = stream
      await video.play().catch(() => undefined)

      const tick = () => {
        const canvas = canvasRef.current
        if (cancelled || !canvas) return
        if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
          const width = video.videoWidth
          const height = video.videoHeight
          canvas.width = width
          canvas.height = height
          const context = canvas.getContext('2d', { willReadFrequently: true })
          if (context) {
            context.drawImage(video, 0, 0, width, height)
            const image = context.getImageData(0, 0, width, height)
            const code = jsQR(image.data, width, height, { inversionAttempts: 'dontInvert' })
            if (code?.data) {
              cancelled = true
              setRunning(false)
              onDetectRef.current(code.data)
              return
            }
          }
        }
        frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }

    void start()

    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [running])

  return (
    <div>
      {error && (
        <div className="mb-4">
          <FormAlert>{error}</FormAlert>
        </div>
      )}
      <div className="relative aspect-square w-full max-w-sm overflow-hidden rounded-3xl border border-champagne bg-charcoal/90">
        <video ref={videoRef} playsInline muted className={`h-full w-full object-cover ${running ? '' : 'hidden'}`} />
        {!running && (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-ivory/80">
            <CameraOff className="h-8 w-8" aria-hidden="true" />
            <p className="text-sm">Camera is off</p>
          </div>
        )}
        {running && <div className="pointer-events-none absolute inset-8 rounded-2xl border-2 border-sage/80" />}
      </div>
      <canvas ref={canvasRef} className="hidden" />
      <Button
        className="mt-4"
        variant={running ? 'secondary' : 'primary'}
        onClick={() => {
          setError(null)
          setRunning((value) => !value)
        }}
      >
        <Camera className="h-4 w-4" aria-hidden="true" />
        {running ? 'Stop camera' : 'Start camera'}
      </Button>
    </div>
  )
}
