import api from '../../../api/axios'
import { writeContent } from '../contentApi'

const lessonUrl = courseId => '/api/instructor/courses/' + courseId + '/lessons'

export async function getLessons(courseId, signal) {
  const response = await api.get(lessonUrl(courseId), { signal })
  return response.data.data
}

export async function getLesson(courseId, lessonId, signal) {
  const response = await api.get(lessonUrl(courseId) + '/' + lessonId, { signal })
  return response.data.data
}

export function saveLesson({ courseId, lessonId, operation, data }, isCurrent) {
  const url = lessonUrl(courseId)
  if (operation === 'reorder') return writeContent('patch', url + '/reorder', data, isCurrent)
  if (operation === 'delete') return writeContent('delete', url + '/' + lessonId, undefined, isCurrent)
  return writeContent(lessonId ? 'patch' : 'post', lessonId ? url + '/' + lessonId : url, data, isCurrent)
}
