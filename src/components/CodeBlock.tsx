'use client'

import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

type CopyState = 'idle' | 'done' | 'failed'

const KEYWORDS = new Set([
  'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'default',
  'def', 'elif', 'else', 'export', 'extends', 'false', 'finally', 'for', 'from', 'function',
  'if', 'import', 'in', 'interface', 'let', 'new', 'null', 'of', 'return', 'switch', 'throw',
  'true', 'try', 'type', 'typeof', 'undefined', 'var', 'void', 'while', 'with', 'yield',
  'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'UPDATE', 'DELETE', 'CREATE', 'TABLE', 'ALTER',
  'JOIN', 'ON', 'AND', 'OR', 'NOT', 'NULL', 'VALUES', 'SET', 'ORDER', 'BY', 'LIMIT',
])

const TOKEN_RE =
  /(___|\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|--[\w-]+|\b\d+(?:_\d+)*(?:\.\d+)?\b|\b[A-Za-z_]\w*\b)/g

function highlightLine(line: string, lang: string): ReactNode {
  if (lang === 'diff') {
    if (line.startsWith('+') && !line.startsWith('+++')) {
      return <span className="block -mx-4 bg-emerald-500/15 px-4 text-emerald-300">{line}</span>
    }
    if (line.startsWith('-') && !line.startsWith('---')) {
      return <span className="block -mx-4 bg-rose-500/15 px-4 text-rose-300">{line}</span>
    }
  }

  if (lang === 'text' || lang === '') {
    if (!line.includes('___')) return line
    const parts = line.split('___')
    return parts.map((part, i) => (
      <Fragment key={i}>
        {part}
        {i < parts.length - 1 && (
          <mark className="rounded bg-amber-500/25 px-1.5 py-0.5 font-bold text-amber-200 ring-1 ring-amber-400/50">
            ___
          </mark>
        )}
      </Fragment>
    ))
  }

  const nodes: ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null
  TOKEN_RE.lastIndex = 0

  while ((match = TOKEN_RE.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(line.slice(lastIndex, match.index))
    }
    const token = match[0]
    const key = match.index

    if (token === '___') {
      nodes.push(
        <mark
          key={key}
          className="rounded bg-amber-500/25 px-1.5 py-0.5 font-bold text-amber-200 ring-1 ring-amber-400/50"
        >
          ___
        </mark>,
      )
    } else if (token.startsWith('//') || token.startsWith('/*') || (token.startsWith('#') && lang !== 'json')) {
      nodes.push(<span key={key} className="italic text-zinc-400">{token}</span>)
    } else if (token.startsWith('"') || token.startsWith("'") || token.startsWith('`')) {
      const isJsonKey = lang === 'json' && line.slice(TOKEN_RE.lastIndex).trimStart().startsWith(':')
      nodes.push(
        <span key={key} className={isJsonKey ? 'text-sky-300' : 'text-emerald-300'}>
          {token}
        </span>,
      )
    } else if (token.startsWith('--')) {
      nodes.push(<span key={key} className="text-sky-300">{token}</span>)
    } else if (/^\d/.test(token)) {
      nodes.push(<span key={key} className="text-amber-300">{token}</span>)
    } else if (KEYWORDS.has(token)) {
      nodes.push(<span key={key} className="font-medium text-orange-300">{token}</span>)
    } else {
      nodes.push(token)
    }
    lastIndex = TOKEN_RE.lastIndex
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex))
  }
  return nodes.length > 0 ? nodes : line
}

export function CodeBlock({ language, code }: { language: string; code: string }) {
  const [state, setState] = useState<CopyState>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lang = language.toLowerCase()

  const highlighted = useMemo(() => {
    const lines = code.split('\n')
    return lines.map((line, i) => (
      <Fragment key={i}>
        {highlightLine(line, lang)}
        {i < lines.length - 1 ? '\n' : null}
      </Fragment>
    ))
  }, [code, lang])

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const copy = async () => {
    let next: CopyState = 'done'
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      next = 'failed'
    }
    setState(next)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setState('idle'), 2000)
  }

  return (
    <div className="my-4 min-w-0 overflow-hidden rounded-xl border border-line bg-code text-[#F4F4F5]">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-1">
        <span className="font-mono text-xs uppercase tracking-wider text-zinc-400">{language || 'text'}</span>
        <div className="flex items-center gap-2">
          <span
            role="status"
            aria-live="polite"
            className={`text-sm ${state === 'failed' ? 'text-red-300' : 'text-green-300'}`}
          >
            {state === 'done' ? 'Đã chép' : state === 'failed' ? 'Không sao chép được' : ''}
          </span>
          <button
            type="button"
            onClick={copy}
            className="inline-flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-zinc-200 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Sao chép
          </button>
        </div>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-sm leading-6">
        <code>{highlighted}</code>
      </pre>
    </div>
  )
}
