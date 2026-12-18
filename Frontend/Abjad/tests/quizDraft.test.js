import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { clearDraft, restoreDraft, saveDraft } from '../src/features/student/utils/quizDraft.js'

const quiz = {
  id: 5, attempt_id: 17, seconds_remaining: 20,
  questions: [{ id: 6, question_type: 'mcq', options: ['A', 'B'] }, { id: 8, question_type: 'true_false' }],
}
const answers = { 6: 'B', 8: 'false' }

beforeEach(() => {
  const storage = new Map()
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key),
  } })
  saveDraft(1, 2, quiz, 1, answers, Date.now() + 20000)
})

test('same live attempt restores answers and position without changing the timer', () => {
  assert.deepEqual(restoreDraft(1, 2, { ...quiz, seconds_remaining: 7 }), { answers, index: 1 })
  clearDraft(1, 2, quiz)
  assert.equal(restoreDraft(1, 2, quiz), null)
})

test('another account, course, quiz or attempt cannot reuse a draft', () => {
  assert.equal(restoreDraft(9, 2, quiz), null)
  assert.equal(restoreDraft(1, 9, quiz), null)
  assert.equal(restoreDraft(1, 2, { ...quiz, id: 9 }), null)
  assert.equal(restoreDraft(1, 2, { ...quiz, attempt_id: null }), null)
  assert.equal(restoreDraft(1, 2, { ...quiz, attempt_id: 18 }), null)
  assert.equal(restoreDraft(1, 2, quiz), null)
})

test('server expiry and local expiry both prevent restoration', () => {
  assert.equal(restoreDraft(1, 2, { ...quiz, seconds_remaining: 0 }), null)
  saveDraft(1, 2, quiz, 0, answers, Date.now() - 1)
  assert.equal(restoreDraft(1, 2, quiz), null)
})

test('restores by question ID and drops removed or invalid choices', () => {
  const changed = { ...quiz, questions: [quiz.questions[1], { ...quiz.questions[0], options: ['C'] }] }
  assert.deepEqual(restoreDraft(1, 2, changed), { answers: { 8: 'false' }, index: 0 })
  assert.deepEqual(restoreDraft(1, 2, { ...quiz, questions: [quiz.questions[0]] }), { answers: { 6: 'B' }, index: 0 })
})

test('corrupt or disabled storage does not block a quiz', () => {
  sessionStorage.getItem = () => '{'
  assert.equal(restoreDraft(1, 2, quiz), null)
  Object.defineProperty(globalThis, 'sessionStorage', { get() { throw new Error('disabled') } })
  assert.equal(restoreDraft(1, 2, quiz), null)
  saveDraft(1, 2, quiz, 1, answers, Date.now() + 20000)
  clearDraft(1, 2, quiz)
})
