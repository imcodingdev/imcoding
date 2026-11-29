'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useBackend, useUser } from './BackendProvider'
import { observeSteps } from '@/lib/progress/observeSteps'
import { readResume, writeResume } from '@/lib/progress/resumeStore'
import { track } from '@/lib/metrics'

export interface LessonStepMeta {
  number: number
  title: string
  minutes: number
}

export function LessonSteps({
  conceptId,
  steps = [],
  children,
}: {
  conceptId: string
  steps?: LessonStepMeta[]
  children: ReactNode
}) {
  const root = useRef<HTMLDivElement>(null)
  const opened = useRef(false)
  const reached = useRef(new Set<number>())
  const backend = useBackend()
  const { user, loading } = useUser()
  const userId = user?.id
  const [error, setError] = useState(false)
  const [activeStep, setActiveStep] = useState(1)
  const [maxStep, setMaxStep] = useState(1)
  const [focusMode, setFocusMode] = useState(false)

  useEffect(() => {
    if (!opened.current) {
      opened.current = true
      track({ event: 'lesson_open', concept_id: conceptId })
    }
    // Chạy sau hydrate, kể cả khi nội dung tới sau lần cuộn hash mặc định.
    const match = /^#buoc-(\d+)$/.exec(location.hash)
    if (match) {
      const targetStep = Number(match[1])
      if (targetStep >= 1) {
        setActiveStep(targetStep)
        setMaxStep(prev => Math.max(prev, targetStep))
      }
      const target = root.current?.querySelector(location.hash)
      target?.scrollIntoView?.({ block: 'start' })
    }
  }, [conceptId])

  useEffect(() => {
    if (loading) return
    let alive = true
    let stop = () => {}
    let queue = Promise.resolve()
    const start = async () => {
      const point = userId ? await backend.loadResume().catch(() => null) : readResume()
      if (!alive || !root.current) return
      const initialStep = point?.conceptId === conceptId ? point.step : 0
      if (initialStep > 1) setMaxStep(prev => Math.max(prev, initialStep))
      stop = observeSteps(root.current, initialStep, step => {
        setMaxStep(prev => Math.max(prev, step))
        queue = queue.then(async () => {
          if (!alive) return
          try {
            if (userId) await backend.saveStep(conceptId, step)
            else writeResume({ conceptId, step, at: new Date().toISOString() })
            if (alive) setError(false)
          } catch {
            if (alive) setError(true)
          }
        })
      }, step => {
        setActiveStep(step)
        setMaxStep(prev => Math.max(prev, step))
        if (reached.current.has(step)) return
        reached.current.add(step)
        track({ event: 'step_reached', concept_id: conceptId, step })
      })
    }
    void start()
    return () => { alive = false; stop() }
  }, [backend, conceptId, loading, userId])

  // Chế độ "Từng bước" ẩn các bước khác mà vẫn giữ nguyên cấu trúc DOM bài học
  useEffect(() => {
    if (!root.current) return
    const sections = root.current.querySelectorAll<HTMLElement>('section[id^="buoc-"]')
    sections.forEach(section => {
      const n = Number(section.id.replace('buoc-', ''))
      section.hidden = focusMode && n !== activeStep
    })
  }, [focusMode, activeStep])

  const jumpToStep = (stepNumber: number) => {
    setActiveStep(stepNumber)
    setMaxStep(prev => Math.max(prev, stepNumber))
    if (!focusMode) {
      const target = root.current?.querySelector(`#buoc-${stepNumber}`)
      target?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
    } else {
      root.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
    }
  }

  const total = steps.length
  const current = steps.find(s => s.number === activeStep) ?? steps[0]
  const progressPct = total > 0 ? Math.min(100, Math.round((Math.max(activeStep, maxStep) / total) * 100)) : 0

  return (
    <div ref={root} className="space-y-8">
      {total > 0 && (
        <>
          <div className="fixed inset-x-0 top-0 z-30 h-1 bg-line/40" aria-hidden="true">
            <div
              className="h-full bg-accent transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <nav
            aria-label="Điều hướng bước học"
            className="sticky top-2 z-20 rounded-2xl border border-line bg-canvas/95 p-3 shadow-sm backdrop-blur"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 text-sm font-semibold text-ink">
                <span className="font-mono text-accent">
                  Bước {activeStep}/{total}
                </span>
                {current && (
                  <span className="ml-2 truncate font-medium text-ink-muted">
                    · {current.title}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setFocusMode(v => !v)}
                aria-pressed={focusMode}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1 text-xs font-semibold text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {focusMode ? 'Xem toàn bài' : 'Học từng bước'}
              </button>
            </div>

            <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {steps.map(step => {
                const isActive = step.number === activeStep
                const isVisited = step.number <= maxStep
                return (
                  <button
                    key={step.number}
                    type="button"
                    title={`${step.number}. ${step.title} (${step.minutes} phút)`}
                    onClick={() => jumpToStep(step.number)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border px-2.5 font-mono text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      isActive
                        ? 'border-accent bg-accent text-accent-fg'
                        : isVisited
                          ? 'border-accent/35 bg-accent-soft text-accent hover:border-accent'
                          : 'border-line bg-surface text-ink-muted hover:bg-surface-muted hover:text-ink'
                    }`}
                  >
                    <span>0{step.number}</span>
                    {isActive && <span className="hidden font-sans sm:inline">· {step.title}</span>}
                  </button>
                )
              })}
            </div>
          </nav>
        </>
      )}

      {error && <p role="status" className="text-ink-muted">Chưa lưu được bước học, thử tải lại trang nhé.</p>}

      {children}

      {focusMode && total > 0 && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-3">
          <button
            type="button"
            disabled={activeStep <= 1}
            onClick={() => jumpToStep(Math.max(1, activeStep - 1))}
            className="inline-flex min-h-[44px] items-center rounded-lg border border-line px-4 text-sm font-semibold text-ink hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            ← Bước trước
          </button>
          <span className="font-mono text-xs text-ink-muted">
            {activeStep} / {total}
          </span>
          <button
            type="button"
            disabled={activeStep >= total}
            onClick={() => jumpToStep(Math.min(total, activeStep + 1))}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-fg hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Bước tiếp theo →
          </button>
        </div>
      )}
    </div>
  )
}
