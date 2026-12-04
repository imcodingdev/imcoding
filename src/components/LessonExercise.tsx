'use client'

import { useEffect, useState } from 'react'
import type { LessonExercise as Exercise } from '@/lib/concepts/types'
import { Markdown } from './Markdown'

function storageKey(conceptId: string) {
  return `imcoding:exercise:${conceptId}`
}

function readStored(conceptId?: string): Record<number, boolean> {
  if (!conceptId) return {}
  try {
    const raw = window.localStorage.getItem(storageKey(conceptId))
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function LessonExercise({ exercise, conceptId }: { exercise: Exercise; conceptId?: string }) {
  const [completed, setCompleted] = useState<Record<number, boolean>>({})
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setCompleted(readStored(conceptId))
    setHydrated(true)
  }, [conceptId])

  useEffect(() => {
    if (!hydrated || !conceptId) return
    try {
      window.localStorage.setItem(storageKey(conceptId), JSON.stringify(completed))
    } catch {
      // Bỏ qua khi trình duyệt chặn localStorage
    }
  }, [completed, conceptId, hydrated])

  const doneCount = exercise.steps.filter((_, index) => !!completed[index]).length
  const pct = exercise.steps.length > 0 ? Math.round((doneCount / exercise.steps.length) * 100) : 0

  return (
    <div className="space-y-4 rounded-xl border border-line bg-surface p-4 text-ink">
      <Markdown source={exercise.goal} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Việc cần làm</h3>
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-ink-muted">
            Đã xong {doneCount}/{exercise.steps.length} bước
          </span>
          <div className="h-2 w-20 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <div
              className="h-full rounded-full bg-status-mastered-border transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          {doneCount > 0 && (
            <button
              type="button"
              onClick={() => setCompleted({})}
              className="min-h-[44px] rounded px-2 py-1 text-xs font-medium text-ink-muted underline underline-offset-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Bỏ chọn hết
            </button>
          )}
        </div>
      </div>
      <ol className="space-y-2">
        {exercise.steps.map((step, index) => {
          const isDone = !!completed[index]
          return (
            <li key={index} className="flex items-start gap-2">
              <label
                className={`flex min-h-[44px] w-full cursor-pointer items-start gap-3 rounded-lg border px-3 py-2 transition-colors focus-within:ring-2 focus-within:ring-accent ${
                  isDone
                    ? 'border-status-mastered-border/60 bg-status-mastered-bg/40'
                    : 'border-transparent bg-surface-muted'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isDone}
                  onChange={event => setCompleted(previous => ({ ...previous, [index]: event.target.checked }))}
                  className="mt-2 h-4 w-4 shrink-0 accent-accent"
                />
                <span className="pt-0.5 font-mono text-ink-muted" aria-hidden="true">{index + 1}.</span>
                <div className={`min-w-0 flex-1 ${isDone ? 'line-through opacity-75' : ''}`}>
                  <Markdown source={step} />
                </div>
              </label>
            </li>
          )
        })}
      </ol>
      <h3 className="font-semibold">Kết quả đúng</h3>
      <Markdown source={exercise.expectedResult} />
      {exercise.reviewPrompt && <>
        <h3 className="font-semibold">Nhờ AI rà lại</h3>
        <Markdown source={exercise.reviewPrompt} />
      </>}
    </div>
  )
}
