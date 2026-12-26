'use client'

import { useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'
import { SectionHeading } from '@/components/landing/ui'

const STEPS = [
  {
    id: 'website',
    start: 0,
    end: 2.93,
    title: 'Customer shops the website',
    text: 'They open a product and place the order.',
  },
  {
    id: 'whatsapp',
    start: 2.93,
    end: 8.2,
    title: 'Customer messages on WhatsApp',
    text: 'The AI replies with the product and price.',
  },
  {
    id: 'order',
    start: 8.2,
    end: 22.63,
    title: 'AI books the order',
    text: 'Size, address, UPI payment, and the order land in the app.',
  },
  {
    id: 'instagram',
    start: 22.63,
    end: 36.24,
    title: 'Instagram gets the same reply',
    text: 'A DM gets the product, price, and store link.',
  },
] as const

function stepIndexAt(time: number) {
  const index = STEPS.findIndex((step) => time < step.end)
  return index === -1 ? STEPS.length - 1 : index
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
      <path d="M8.2 5.4c0-.9 1-1.5 1.8-1l9.1 5.6c.8.5.8 1.6 0 2.1l-9.1 5.6c-.8.5-1.8-.1-1.8-1V5.4Z" />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
      <rect x="6.5" y="5" width="3.6" height="14" rx="1.2" />
      <rect x="13.9" y="5" width="3.6" height="14" rx="1.2" />
    </svg>
  )
}

function SoundOnIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4.5 9.2v5.6h3.1L12 18.6V5.4L7.6 9.2H4.5Z" fill="currentColor" stroke="none" />
      <path d="M15.2 9.1a3.4 3.4 0 0 1 0 5.8" />
      <path d="M17.6 6.8a6.4 6.4 0 0 1 0 10.4" />
    </svg>
  )
}

function SoundOffIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4.5 9.2v5.6h3.1L12 18.6V5.4L7.6 9.2H4.5Z" fill="currentColor" stroke="none" />
      <path d="m16 9.2 4.2 5.6" />
      <path d="m20.2 9.2-4.2 5.6" />
    </svg>
  )
}

function FullscreenIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M8 4.5H4.5V8" />
      <path d="M16 4.5h3.5V8" />
      <path d="M8 19.5H4.5V16" />
      <path d="M16 19.5h3.5V16" />
    </svg>
  )
}

function ExitFullscreenIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 4.5V8H5.5" />
      <path d="M15 4.5V8h3.5" />
      <path d="M9 19.5V16H5.5" />
      <path d="M15 19.5V16h3.5" />
    </svg>
  )
}

export default function DemoSale() {
  const reduce = useReducedMotion()
  const sectionRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const inView = useInView(sectionRef, { amount: 0.35 })
  const [step, setStep] = useState(0)
  const [progress, setProgress] = useState(0)
  const [muted, setMuted] = useState(true)
  const [playing, setPlaying] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [overlay, setOverlay] = useState(false)
  const expanded = fullscreen || overlay

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const sync = () => {
      const time = video.currentTime
      const index = stepIndexAt(time)
      const current = STEPS[index]
      const span = current.end - current.start
      setStep(index)
      setProgress(span > 0 ? Math.min(1, Math.max(0, (time - current.start) / span)) : 0)
    }

    let frame = 0
    const tick = () => {
      sync()
      if (!video.paused && !video.ended) frame = window.requestAnimationFrame(tick)
    }

    const onPlay = () => {
      setPlaying(true)
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(tick)
    }
    const onPause = () => {
      setPlaying(false)
      window.cancelAnimationFrame(frame)
      sync()
    }

    video.addEventListener('play', onPlay)
    video.addEventListener('pause', onPause)
    video.addEventListener('seeked', sync)
    video.addEventListener('timeupdate', sync)
    sync()

    return () => {
      window.cancelAnimationFrame(frame)
      video.removeEventListener('play', onPlay)
      video.removeEventListener('pause', onPause)
      video.removeEventListener('seeked', sync)
      video.removeEventListener('timeupdate', sync)
    }
  }, [])

  useEffect(() => {
    const onFullscreen = () => {
      setFullscreen(document.fullscreenElement === playerRef.current)
    }
    document.addEventListener('fullscreenchange', onFullscreen)
    return () => document.removeEventListener('fullscreenchange', onFullscreen)
  }, [])

  useEffect(() => {
    const video = videoRef.current
    if (!video || reduce || expanded) return
    if (inView) {
      void video.play().catch(() => setPlaying(false))
    } else {
      video.pause()
    }
  }, [expanded, inView, reduce])

  useEffect(() => {
    if (!overlay) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOverlay(false)
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [overlay])

  const seekToStep = (index: number) => {
    const video = videoRef.current
    if (!video) return
    video.currentTime = STEPS[index].start + 0.01
    setStep(index)
    setProgress(0)
    if (!reduce) void video.play().catch(() => setPlaying(false))
  }

  const toggleSound = () => {
    const video = videoRef.current
    if (!video) return
    const nextMuted = !video.muted
    video.muted = nextMuted
    setMuted(nextMuted)
    if (video.paused) void video.play().catch(() => setPlaying(false))
  }

  const togglePlay = () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) void video.play().catch(() => setPlaying(false))
    else video.pause()
  }

  const toggleFullscreen = async () => {
    const player = playerRef.current
    const video = videoRef.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null
    if (!player || !video) return

    if (document.fullscreenElement === player) {
      await document.exitFullscreen()
      return
    }
    if (overlay) {
      setOverlay(false)
      return
    }

    if (player.requestFullscreen) {
      try {
        await Promise.race([
          player.requestFullscreen(),
          new Promise<never>((_, reject) => {
            window.setTimeout(() => reject(new Error('fullscreen-timeout')), 500)
          }),
        ])
        if (document.fullscreenElement === player) return
      } catch {
        // Some browsers block element fullscreen, so the page overlay is the fallback.
      }
    }

    if (video.webkitEnterFullscreen) {
      video.webkitEnterFullscreen()
      return
    }

    setOverlay(true)
  }

  const controlClass = expanded
    ? 'flex h-10 w-10 items-center justify-center rounded-full bg-white/12 text-white'
    : 'flex h-10 w-10 items-center justify-center rounded-full bg-[#f6f8fa] text-[#16191e]'

  return (
    <section id="demo" className="bg-[#f6f8fa] py-[72px] md:py-[104px]">
      <div className="mx-auto max-w-[1120px] px-5 md:px-6">
        <SectionHeading
          title="See a sale happen."
          subtitle="From a website order, a WhatsApp chat, and an Instagram message."
        />

        <div
          ref={sectionRef}
          className="mt-9 grid items-center gap-8 rounded-[28px] border border-[#e6e9ee] bg-white p-5 md:mt-[52px] md:grid-cols-[1fr_340px] md:gap-10 md:rounded-[32px] md:p-10"
        >
          <div className="order-2 md:order-1">
            <ol className="grid gap-2">
              {STEPS.map((item, i) => {
                const active = i === step
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => seekToStep(i)}
                      className={`flex w-full items-start gap-4 rounded-[20px] px-4 py-4 text-left transition-colors duration-300 ${
                        active ? 'bg-[#f6f8fa]' : 'hover:bg-[#fafbfc]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                          active ? 'bg-[#16191e] text-white' : 'bg-[#eef1f4] text-[#667080]'
                        }`}
                      >
                        {i + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[17px] font-semibold text-[#16191e]">{item.title}</span>
                        <span className="mt-1 block text-[15px] leading-snug text-[#667080]">{item.text}</span>
                        {active ? (
                          <span className="mt-3 block h-1 overflow-hidden rounded-full bg-[#e6e9ee]">
                            <span
                              className="block h-full origin-left rounded-full bg-[#16191e]"
                              style={{ transform: `scaleX(${progress})` }}
                            />
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>

          <div
            ref={playerRef}
            className={`order-1 flex flex-col items-center gap-3 md:order-2 md:items-end ${
              expanded ? 'fixed inset-0 z-[80] h-screen w-screen items-center justify-center bg-black p-4 md:items-center' : ''
            }`}
          >
            <div
              className={
                expanded
                  ? 'relative h-[min(82vh,920px)] w-[min(92vw,460px)] overflow-hidden rounded-[28px] bg-black'
                  : 'relative h-[520px] w-[292px] overflow-hidden rounded-[28px] bg-[#eef2ef] md:h-[580px] md:w-[326px]'
              }
            >
              <video
                ref={videoRef}
                className={
                  expanded
                    ? 'h-full w-full object-contain'
                    : 'absolute left-1/2 top-1/2 h-[112%] w-auto max-w-none -translate-x-1/2 -translate-y-1/2'
                }
                src="/landing/sale-demo.mp4"
                poster="/landing/sale-demo-poster.jpg"
                playsInline
                muted={muted}
                loop
                preload="metadata"
                aria-label="AiShopy sale demo: website order, WhatsApp chat, and Instagram reply"
              />
            </div>
            <div className={`flex items-center gap-2 ${expanded ? 'w-[min(92vw,460px)] justify-center' : 'w-[292px] justify-between md:w-[326px]'}`}>
              <button type="button" onClick={togglePlay} className={controlClass} aria-label={playing ? 'Pause video' : 'Play video'}>
                {playing ? <PauseIcon /> : <PlayIcon />}
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleSound}
                  className={controlClass}
                  aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
                >
                  {muted ? <SoundOffIcon /> : <SoundOnIcon />}
                </button>
                <button
                  type="button"
                  onClick={() => void toggleFullscreen()}
                  className={controlClass}
                  aria-label={expanded ? 'Exit full screen' : 'Show video in full screen'}
                >
                  {expanded ? <ExitFullscreenIcon /> : <FullscreenIcon />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
