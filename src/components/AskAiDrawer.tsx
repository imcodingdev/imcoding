'use client'

import { useEffect, useState } from 'react'
import { AskAi } from './AskAi'
import type { LessonContext } from '@/lib/ai'

export function AskAiDrawer({ lesson }: { lesson: LessonContext }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="ask-ai-drawer"
        className="fixed bottom-5 right-5 z-30 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-fg shadow-lg transition-transform hover:scale-[1.02] hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
      >
        <span aria-hidden="true">✦</span>
        <span>Hỏi AI</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            aria-hidden="true"
            onClick={() => setOpen(false)}
          />
          <aside
            id="ask-ai-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Hỏi AI về bài học này"
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-line bg-canvas shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-3">
              <span className="font-display text-base font-bold text-ink">Hỏi nhanh trong lúc học</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-line bg-surface text-sm font-semibold text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                aria-label="Đóng khung hỏi AI"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <AskAi lesson={lesson} />
            </div>
          </aside>
        </div>
      )}
    </>
  )
}
