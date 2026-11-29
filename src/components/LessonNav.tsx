import Link from 'next/link'

interface LessonRef {
  id: string
  title: string
}

export function LessonNav({ prev, next }: { prev?: LessonRef; next?: LessonRef }) {
  if (!prev && !next) return null
  return (
    <nav aria-label="Chuyển bài học" className="grid grid-cols-1 gap-3 border-t border-line pt-6 sm:grid-cols-2">
      {prev ? (
        <Link
          href={`/concepts/${prev.id}`}
          className="group flex min-h-[72px] flex-col justify-center rounded-2xl border border-line bg-surface p-4 text-left transition-colors hover:border-accent hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">← Bài trước</span>
          <span className="mt-1 font-display text-base font-bold text-ink group-hover:text-accent">{prev.title}</span>
        </Link>
      ) : (
        <div className="hidden sm:block" />
      )}
      {next && (
        <Link
          href={`/concepts/${next.id}`}
          className="group flex min-h-[72px] flex-col justify-center rounded-2xl border border-line bg-surface p-4 text-right transition-colors hover:border-accent hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Bài tiếp theo →</span>
          <span className="mt-1 font-display text-base font-bold text-ink group-hover:text-accent">{next.title}</span>
        </Link>
      )}
    </nav>
  )
}
