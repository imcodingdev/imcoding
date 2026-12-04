import { loadConcepts } from '../src/lib/concepts/load'

// Truyền thư mục tường minh để không nạp fixture hai lần theo biến môi trường.
// playwright.config.ts bổ sung đúng một bài v2-lesson cho fake backend.
export const E2E_LESSON_COUNT = loadConcepts('content/concepts').length + 1
