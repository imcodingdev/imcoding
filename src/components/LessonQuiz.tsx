'use client'

import { useId, useState } from 'react'
import type { MultipleChoiceQuestion } from '@/lib/concepts/types'
import { Markdown } from './Markdown'
import { track } from '@/lib/metrics'

const buttonClass = 'min-h-[44px] rounded-lg border border-line px-4 py-2 font-semibold text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50'

export function LessonQuiz({ items, conceptId, trackMetrics = true }: { items: MultipleChoiceQuestion[]; conceptId: string; trackMetrics?: boolean }) {
  const id = useId()
  const [selected, setSelected] = useState<Record<number, number>>({})
  const [checked, setChecked] = useState<Record<number, boolean>>({})
  const score = items.filter((item, index) => checked[index] && selected[index] === item.correctIndex).length
  const answeredCount = Object.values(checked).filter(Boolean).length
  const pct = items.length > 0 ? Math.round((score / items.length) * 100) : 0

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-muted px-4 py-3">
        <p role="status" className="font-semibold text-ink">
          {score}/{items.length} câu đúng
          {answeredCount > 0 && (
            <span className="ml-2 text-sm font-normal text-ink-muted">
              (đã chấm {answeredCount}/{items.length})
            </span>
          )}
        </p>
        <div className="h-2 w-28 overflow-hidden rounded-full bg-line" aria-hidden="true">
          <div
            className="h-full rounded-full bg-status-mastered-border transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {items.map((item, index) => {
        const isChecked = !!checked[index]
        const isCorrect = isChecked && selected[index] === item.correctIndex
        return (
          <fieldset key={index} className="min-w-0 space-y-3 rounded-xl border border-line bg-surface p-4">
            <legend className="px-1 font-semibold text-ink">{index + 1}. {item.question}</legend>
            {item.body && <Markdown source={item.body} />}
            <div className="space-y-2">
              {item.options.map((option, optionIndex) => {
                const isSelected = selected[index] === optionIndex
                const isRightOption = optionIndex === item.correctIndex
                let optionTone = 'border-line bg-surface-muted text-ink'
                let badge: string | null = null
                if (isChecked) {
                  if (isRightOption) {
                    optionTone = 'border-status-mastered-border bg-status-mastered-bg/70 text-status-mastered-text'
                    badge = '✓'
                  } else if (isSelected) {
                    optionTone = 'border-red-500/70 bg-red-500/10 text-ink'
                    badge = '✗'
                  } else {
                    optionTone = 'border-line bg-surface-muted/60 text-ink opacity-70'
                  }
                } else if (isSelected) {
                  optionTone = 'border-accent bg-accent-soft text-ink'
                }

                return (
                  <label
                    key={optionIndex}
                    className={`flex min-h-[44px] cursor-pointer items-start gap-3 rounded-lg border px-3 py-2 transition-colors focus-within:ring-2 focus-within:ring-accent ${optionTone}`}
                  >
                    <input
                      type="radio"
                      name={`${id}-${index}`}
                      value={optionIndex}
                      checked={isSelected}
                      disabled={isChecked}
                      onChange={() => setSelected(previous => ({ ...previous, [index]: optionIndex }))}
                      className="mt-2 h-4 w-4 shrink-0 accent-accent"
                    />
                    <div className="min-w-0 flex-1">
                      <Markdown source={option} />
                    </div>
                    {badge && (
                      <span
                        aria-hidden="true"
                        className={`mt-1 shrink-0 font-mono text-sm font-bold ${isRightOption ? 'text-status-mastered-text' : 'text-red-600 dark:text-red-400'}`}
                      >
                        {badge}
                      </span>
                    )}
                  </label>
                )
              })}
            </div>
            <button
              type="button"
              className={buttonClass}
              disabled={selected[index] === undefined || isChecked}
              onClick={() => {
                setChecked(previous => ({ ...previous, [index]: true }))
                // Mỗi nút chấm một câu, không cộng lại những câu đã chấm trước đó.
                if (trackMetrics) track({ event: 'quiz_done', concept_id: conceptId, score: Number(selected[index] === item.correctIndex), total: 1 })
              }}
            >Kiểm tra</button>
            <div role="status" aria-live="polite">
              {isChecked && (
                <div
                  className={`space-y-2 rounded-lg border p-3 text-ink ${
                    isCorrect
                      ? 'border-status-mastered-border bg-status-mastered-bg/50'
                      : 'border-red-500/60 bg-red-500/10'
                  }`}
                >
                  <p className={`font-bold ${isCorrect ? 'text-status-mastered-text' : 'text-red-700 dark:text-red-300'}`}>
                    {isCorrect ? 'Chính xác' : 'Chưa đúng'}
                  </p>
                  <p className="font-semibold">Giải thích:</p>
                  <Markdown source={item.explanation} />
                </div>
              )}
            </div>
          </fieldset>
        )
      })}
      <button type="button" className={buttonClass} onClick={() => { setSelected({}); setChecked({}) }}>Làm lại</button>
    </div>
  )
}
