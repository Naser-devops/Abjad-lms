import api from '../../../api/axios'
import { getAllOptions, writeContent } from '../contentApi'
import { getLesson } from '../lessons/lessonApi'

const quizUrl = courseId => '/api/instructor/courses/' + courseId + '/quizzes'

export async function getExercises(courseId, lessonId, signal) {
  const [lesson, groups] = await Promise.all([
    getLesson(courseId, lessonId, signal),
    getAllOptions(quizUrl(courseId), {}, signal),
  ])
  const matching = groups.filter(group => group.type === 'exercise' && String(group.lesson_id) === String(lessonId))
  const details = await Promise.all(matching.map(async group => {
    const response = await api.get(quizUrl(courseId) + '/' + group.id, { signal })
    return response.data.data
  }))
  return { lesson, groups: details }
}

export function saveExercise({ courseId, quizId, questionId, operation, data }, isCurrent) {
  const base = quizUrl(courseId)
  const quiz = base + '/' + quizId
  const questions = quiz + '/questions'
  switch (operation) {
    case 'create': return writeContent('post', base, data, isCurrent)
    case 'update': return writeContent('patch', quiz, data, isCurrent)
    case 'delete': return writeContent('delete', quiz, undefined, isCurrent)
    case 'addQuestion': return writeContent('post', questions, data, isCurrent)
    case 'editQuestion': return writeContent('patch', questions + '/' + questionId, data, isCurrent)
    case 'deleteQuestion': return writeContent('delete', questions + '/' + questionId, undefined, isCurrent)
    case 'reorder': return writeContent('patch', questions + '/reorder', data, isCurrent)
    default: throw new Error('Invalid exercise operation')
  }
}
