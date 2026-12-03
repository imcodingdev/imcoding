import fs from 'node:fs'
import matter from 'gray-matter'
import { describe, expect, it } from 'vitest'
import { parseConcept } from '@/lib/concepts/parse'

const openaiChanges = 'https://developers.openai.com/api/docs/changelog'
const openaiDeprecations = 'https://developers.openai.com/api/docs/deprecations'
const anthropicChanges = 'https://platform.claude.com/docs/en/release-notes/overview'
const geminiChanges = 'https://ai.google.dev/gemini-api/docs/changelog'
const geminiModels = 'https://ai.google.dev/gemini-api/docs/models'

const lessons = [
  { id: 'ai-cost-limits', terms: ['process.env.AI_MODEL', 'phí ghi cache', 'token suy nghĩ', 'trần chặn thật'], urls: [openaiChanges, openaiDeprecations, anthropicChanges, geminiChanges] },
  { id: 'prompt-injection', terms: ['process.env.AI_MODEL', 'danh sách miền được phép', 'web_fetch'], urls: [openaiDeprecations, anthropicChanges] },
  { id: 'ai-task-context', terms: ['tóm tắt hội thoại', 'đối chiếu lại phạm vi'], urls: [anthropicChanges] },
  { id: 'secrets', terms: ['process.env.AI_MODEL', 'ngày hết hạn', 'thay khóa trước hạn', 'quyền tạo khóa'], urls: [openaiChanges, openaiDeprecations, anthropicChanges] },
  { id: 'security-boundaries', terms: ['dự án trả phí mới', 'lưu request mặc định', 'dự án cũ giữ thiết lập', 'store=false'], urls: [geminiChanges] },
  { id: 'environment-variables', terms: ['AI_MODEL', 'lịch ngừng model', 'alias', 'latest'], urls: [openaiDeprecations, geminiModels] },
  { id: 'code-review', terms: ['đổi mỗi tên model', 'thinking', 'tham số cũ'], urls: [geminiChanges, anthropicChanges] },
  { id: 'automated-tests', terms: ['phản hồi giả', 'model mới', 'độ trễ và chi phí'], urls: [openaiDeprecations] },
  { id: 'package-dependencies', terms: ['Nếu AI chưa tra cứu', 'phiên bản API mặc định', 'giữ nguyên tên model'], urls: [anthropicChanges] },
] as const

describe('cập nhật bài học theo ROUND-LLM-1', () => {
  it.each(lessons)('$id giữ ý mới trong thân bài', ({ id, terms }) => {
    const raw = fs.readFileSync(`content/concepts/${id}.md`, 'utf8')
    const body = matter(raw).content
    for (const term of terms) expect(body.includes(term), `${id}: thiếu ý ${term}`).toBe(true)
  })

  it.each(lessons)('$id dẫn nguồn chính thức cho các ý mới', ({ id, urls }) => {
    const raw = fs.readFileSync(`content/concepts/${id}.md`, 'utf8')
    const concept = parseConcept(`${id}.md`, raw)
    if (concept.format !== 2) throw new Error('Cần bài định dạng v2')
    for (const url of urls) {
      const source = concept.sources?.find(item => item.url === url)
      expect(source, `${id}: thiếu nguồn ${url}`).toBeDefined()
      expect(source?.title.trim()).toBeTruthy()
    }
  })

  it.each(lessons)('$id vẫn qua parser v2.2 và giới hạn độ dài', ({ id }) => {
    const raw = fs.readFileSync(`content/concepts/${id}.md`, 'utf8')
    const concept = parseConcept(`${id}.md`, raw)
    expect(concept.id).toBe(id)
    expect(concept.format).toBe(2)
    if (concept.format !== 2) throw new Error('Cần bài định dạng v2')
    expect(concept.quiz).toHaveLength(4)
    expect(concept.exercise?.expectedResult).toBeTruthy()
    const words = matter(raw).content.trim().split(/\s+/).length
    expect(words).toBeGreaterThanOrEqual(900)
    expect(words).toBeLessThanOrEqual(2800)
  })
})
