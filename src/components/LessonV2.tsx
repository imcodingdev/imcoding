import type { ReactNode } from 'react'
import type { ConceptV2, QuizItem } from '@/lib/concepts/types'
import { Markdown } from './Markdown'
import { LessonQuiz } from './LessonQuiz'
import { LessonExercise } from './LessonExercise'
import { LessonSteps, type LessonStepMeta } from './LessonSteps'
import { CheckAnswer } from './CheckAnswer'

function Step({ number, title, minutes, children }: {
  number: number; title: string; minutes: number; children: ReactNode
}) {
  return (
    <section id={`buoc-${number}`} className="scroll-mt-32 space-y-3" aria-labelledby={`step-${number}`}>
      <h2 id={`step-${number}`} className="font-display text-xl font-bold text-ink md:text-2xl">
        <span className="mr-2 font-mono text-base font-medium text-accent">0{number}.</span>
        {title} <span className="text-base font-normal text-ink-muted">· {minutes} phút</span>
      </h2>
      {children}
    </section>
  )
}

function Answer({ source }: { source: string }) {
  return (
    <details className="rounded-xl border border-line bg-surface-muted px-3">
      <summary className="flex min-h-[44px] cursor-pointer items-center rounded-lg font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">Đáp án</summary>
      <div className="pb-3"><Markdown source={source} /></div>
    </details>
  )
}

function Questions({ items, checkConceptId }: { items: QuizItem[]; checkConceptId?: string }) {
  return items.map((item, index) => (
    <div key={index} className="space-y-2">
      <h3 className="font-semibold text-ink">{item.question}</h3>
      {item.body && <Markdown source={item.body} />}
      {checkConceptId ? <CheckAnswer conceptId={checkConceptId}><Markdown source={item.answer} /></CheckAnswer> : <Answer source={item.answer} />}
    </div>
  ))
}

export function LessonV2({ concept }: { concept: ConceptV2 }) {
  const steps: LessonStepMeta[] = []
  const addStep = (title: string, minutes: number) => {
    const number = steps.length + 1
    steps.push({ number, title, minutes })
    return number
  }

  const recallStep = concept.recall.length > 0 ? addStep('Nhắc lại', 3) : null
  const predictStep = addStep('Đoán trước', 2)
  const exampleStep = addStep('Ví dụ mẫu', 5)
  const findStep = addStep('Tìm trong project của bạn', 7)
  const explainStep = addStep('Tự giải thích', 4)
  const quizStep = concept.quiz ? addStep('Trắc nghiệm', 3) : null
  const checkStep = addStep('Kiểm tra không dùng AI', 5)
  const misconceptionStep = addStep('Lỗi suy luận hay gặp', 3)
  const exerciseStep = concept.exercise ? addStep('Bài tập thực hành', 15) : null

  return (
    <LessonSteps key={concept.id} conceptId={concept.id} steps={steps}>
      {recallStep && (
        <Step number={recallStep} title="Nhắc lại" minutes={3}><Questions items={concept.recall} /></Step>
      )}
      <Step number={predictStep} title="Đoán trước" minutes={2}>
        <Markdown source={concept.predict.scenario} />
        <Answer source={concept.predict.answer} />
      </Step>
      <Step number={exampleStep} title="Ví dụ mẫu" minutes={5}>
        <Markdown source={concept.example} />
        {concept.notYet && (
          <section aria-labelledby="not-yet-heading" className="space-y-3 rounded-2xl border border-line border-l-4 border-l-accent bg-accent-soft p-5 text-ink">
            <h3 id="not-yet-heading" className="font-display text-lg font-bold text-accent">Khi nào chưa cần</h3>
            <Markdown source={concept.notYet} />
          </section>
        )}
      </Step>
      <Step number={findStep} title="Tìm trong project của bạn" minutes={7}><Markdown source={concept.findInProject} /></Step>
      <Step number={explainStep} title="Tự giải thích" minutes={4}><Questions items={concept.explain} /></Step>
      {quizStep && concept.quiz && (
        <Step number={quizStep} title="Trắc nghiệm" minutes={3}>
          <LessonQuiz key={concept.id} conceptId={concept.id} items={concept.quiz} />
        </Step>
      )}
      <Step number={checkStep} title="Kiểm tra không dùng AI" minutes={5}>
        <p className="font-semibold text-accent">Làm phần này khi không dùng AI</p>
        <Questions items={[concept.check]} checkConceptId={concept.id} />
      </Step>
      <Step number={misconceptionStep} title="Lỗi suy luận hay gặp" minutes={3}>
        {concept.misconceptions.map((item, index) => (
          <div key={index} className="space-y-2">
            <h3 className="font-semibold text-ink">{item.wrong}</h3>
            <Markdown source={item.correction} />
          </div>
        ))}
      </Step>
      {exerciseStep && concept.exercise && (
        <Step number={exerciseStep} title="Bài tập thực hành" minutes={15}>
          <LessonExercise key={concept.id} conceptId={concept.id} exercise={concept.exercise} />
        </Step>
      )}
    </LessonSteps>
  )
}
