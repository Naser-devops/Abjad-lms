// The server decides whether an attempt is still active. Never restore a timer
// from the browser or use cached answers before /start confirms the attempt.
function draftKey(accountId, courseId, quizId) {
  return 'abjad:quiz:' + [accountId, courseId, quizId].join(':')
}

export function saveDraft(accountId, courseId, quiz, index, answers, deadline) {
  if (!accountId || !quiz?.attempt_id || !quiz.questions?.[index]) return
  try {
    sessionStorage.setItem(draftKey(accountId, courseId, quiz.id), JSON.stringify({
      attempt: quiz.attempt_id, question: quiz.questions[index].id, answers, deadline,
    }))
  } catch {
    // Storage may be unavailable or full. The attempt still works in memory.
  }
}

export function clearDraft(accountId, courseId, quiz) {
  if (!accountId || !quiz?.attempt_id) return
  try {
    sessionStorage.removeItem(draftKey(accountId, courseId, quiz.id))
  } catch {
    // Storage can be disabled in private browsing.
  }
}

export function restoreDraft(accountId, courseId, quiz) {
  if (!accountId || !quiz?.attempt_id || !(quiz.seconds_remaining > 0)) return null
  try {
    const draft = JSON.parse(sessionStorage.getItem(draftKey(accountId, courseId, quiz.id)))
    if (!draft) return null
    if (draft.attempt !== quiz.attempt_id || !Number.isFinite(draft.deadline) || draft.deadline <= Date.now()) {
      clearDraft(accountId, courseId, quiz)
      return null
    }
    const answers = {}
    for (const item of quiz.questions) {
      const options = item.question_type === 'true_false' ? ['true', 'false'] : item.options
      const value = draft.answers?.[item.id]
      if (typeof value === 'string' && Array.isArray(options) && options.includes(value)) {
        answers[item.id] = value
      }
    }
    const index = quiz.questions.findIndex(item => item.id === draft.question)
    return { answers, index: Math.max(0, index) }
  } catch {
    clearDraft(accountId, courseId, quiz)
    return null
  }
}
