import { api, getCsrfCookie } from '../../../api/axios'

export async function askTutor(message, history, language, signal) {
  const { data } = await api.post('/api/student/tutor/converse', {
    message,
    language,
    history: history.slice(-20).map(turn => ({ ...turn, text: turn.text.slice(0, 4000) })),
  }, { timeout: 25000, signal })
  return data.data.reply
}

export async function speakTutorReply(text, signal) {
  const { data } = await api.post('/api/student/tutor/speech', { text: text.slice(0, 4000) }, {
    responseType: 'blob',
    timeout: 25000,
    signal,
  })
  return data
}

export async function transcribeTutorRecording(recording, language, signal) {
  const form = new FormData()
  form.append('audio', recording)
  form.append('language', language)
  await getCsrfCookie()
  const { data } = await api.post('/api/student/tutor/transcribe', form, { timeout: 25000, signal })
  return data.data.transcript
}
