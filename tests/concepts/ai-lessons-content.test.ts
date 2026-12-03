import fs from 'node:fs'
import matter from 'gray-matter'
import { describe, expect, it } from 'vitest'
import { parseConcept } from '@/lib/concepts/parse'

// URL nguyên văn trong bộ nguồn llm-src đã lưu ngày 03/12/2026.
const allowedSources = new Set([
  'https://developers.openai.com/api/docs/deprecations',
  'https://developers.openai.com/api/docs/changelog',
  'https://platform.claude.com/docs/en/about-claude/model-deprecations',
  'https://platform.claude.com/docs/en/release-notes/overview',
  'https://aistudio.google.com/llms.txt',
])

const lessons = [
  {
    id: 'ai-model-evaluation', group: 'systems',
    prerequisites: ['acceptance-criteria', 'automated-tests', 'ai-cost-limits'],
    terms: ['20–50', 'dữ liệu giả', 'ca khó', 'duyệt trước khi chạy', 'phản hồi giả',
      'model thật', 'cấu hình', 'chất lượng', 'độ trễ', 'chi phí', 'trong repo',
      'nền tảng eval', 'ngừng'],
  },
  {
    id: 'ai-data-retention', group: 'auth',
    prerequisites: ['security-boundaries', 'secrets'],
    terms: ['log app', 'request', 'thread', 'dự án trả phí mới', 'dự án cũ',
      'store=false', 'ZDR', 'có điều kiện', 'thông tin cá nhân', 'người duyệt',
      'bằng chứng cấu hình', 'trang quyền riêng tư'],
  },
  {
    id: 'ai-model-lifecycle', group: 'deploy',
    prerequisites: ['environment-variables', 'automated-tests', 'ai-cost-limits'],
    terms: ['AI_MODEL', 'model dự phòng', 'endpoint', 'người theo dõi', 'deprecated',
      'shutdown', 'alias', 'trước hạn tắt', 'tham số', 'môi trường thử',
      'tác vụ đại diện', 'theo dõi sau chuyển', 'model còn được hỗ trợ', 'ai-fallback-control'],
  },
] as const

describe('ba bài AI theo ROUND-LESSONS-AI-1', () => {
  it.each(lessons)('$id có file bài học', ({ id }) => {
    expect(fs.existsSync(`content/concepts/${id}.md`)).toBe(true)
  })

  it.each(lessons)('$id qua parser, đúng chặng, nhóm và bài học trước', ({ id, group, prerequisites }) => {
    const raw = fs.readFileSync(`content/concepts/${id}.md`, 'utf8')
    const concept = parseConcept(`${id}.md`, raw)
    expect(concept).toMatchObject({ id, format: 2, stage: 3, priority: 2, group, prerequisites })
    expect(concept.signals.length).toBeGreaterThan(0)
    for (const signal of concept.signals) expect(signal.length).toBeLessThanOrEqual(40)
  })

  it.each(lessons)('$id giữ ý chính và chỉ dẫn nguồn được phép', ({ id, terms }) => {
    const raw = fs.readFileSync(`content/concepts/${id}.md`, 'utf8')
    const body = matter(raw).content
    for (const term of terms) expect(body, `${id}: ${term}`).toContain(term)
    const concept = parseConcept(`${id}.md`, raw)
    if (concept.format !== 2) throw new Error('Cần bài v2')
    expect(concept.sources?.length).toBeGreaterThan(0)
    for (const source of concept.sources ?? []) {
      expect(allowedSources.has(source.url), source.url).toBe(true)
      expect(source.title.trim()).toBeTruthy()
    }
  })

  it.each(lessons)('$id đủ mục v2.2, bốn câu hỏi và prompt rà an toàn', ({ id }) => {
    const raw = fs.readFileSync(`content/concepts/${id}.md`, 'utf8').replace(/\r\n/g, '\n')
    const concept = parseConcept(`${id}.md`, raw)
    if (concept.format !== 2) throw new Error('Cần bài v2')
    const words = matter(raw).content.trim().split(/\s+/).length
    expect(words).toBeGreaterThanOrEqual(900)
    expect(words).toBeLessThanOrEqual(2800)
    expect(concept.quiz).toHaveLength(4)
    expect(concept.notYet).toBeTruthy()
    expect(concept.notYet).not.toMatch(/```|~~~/)
    expect(concept.exercise?.expectedResult).toBeTruthy()
    const review = raw.split('### Nhờ AI rà lại\n')
    expect(review).toHaveLength(2)
    expect(review[1].trim()).toMatch(/^```text\n(?:(?!```)[\s\S])+\n```$/)
    expect(concept.exercise?.reviewPrompt).toMatch(/chỉ báo cáo, không tự sửa/i)
    expect(concept.exercise?.reviewPrompt).toContain('không gọi API')
  })
})
