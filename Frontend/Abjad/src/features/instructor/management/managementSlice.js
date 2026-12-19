import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import api from '../../../api/axios'
import { apiError, getAllOptions, queryParams, writeContent } from '../contentApi'
import { clearInstructor, setAuthError, setInstructor } from '../../auth/instructor/instructorAuthSlice'
import { signedOut } from '../../auth/authSlice'

export const fetchResource = createAsyncThunk('instructorManagement/read', async (args, { signal, rejectWithValue }) => {
  try {
    const params = queryParams(args.params ?? {})
    if (args.mode === 'all') return await getAllOptions(args.url, params, signal)
    if (args.mode === 'quizzes') {
      const courses = await getAllOptions('/api/instructor/courses', {}, signal)
      const selected = params.course_id ? courses.filter(course => String(course.id) === params.course_id) : courses
      const groups = await Promise.all(selected.map(async course => {
        const quizzes = await getAllOptions('/api/instructor/courses/' + course.id + '/quizzes', {}, signal)
        return quizzes.filter(quiz => ['lesson', 'course'].includes(quiz.type)).map(quiz => ({ ...quiz, course }))
      }))
      return { courses, quizzes: groups.flat() }
    }
    return (await api.get(args.url, { params, signal })).data.data
  } catch (error) {
    return rejectWithValue(apiError(error))
  }
})

export const writeResource = createAsyncThunk('instructorManagement/write', async (args, { getState, requestId, rejectWithValue }) => {
  const current = () => getState().instructorManagement.mutations[args.key]?.id === requestId
  try {
    const result = await writeContent(args.method, args.url, args.data, current)
    return current() ? result : rejectWithValue({ cancelled: true })
  } catch (error) {
    return rejectWithValue(current() ? apiError(error) : { cancelled: true })
  }
}, { condition: (args, { getState }) => getState().instructorManagement.mutations[args.key]?.status !== 'loading' })

const initialState = { resources: {}, mutations: {} }
const slice = createSlice({
  name: 'instructorManagement',
  initialState,
  reducers: {
    leaveResource(state, action) {
      const { key, scope } = action.payload
      if (state.resources[key]?.scope === scope) {
        delete state.resources[key]
        delete state.mutations[key]
      }
    },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchResource.pending, (state, action) => {
        const { key, scope } = action.meta.arg
        if (state.resources[key]?.scope !== scope) delete state.mutations[key]
        state.resources[key] = { scope, id: action.meta.requestId, status: 'loading', data: null, error: null }
      })
      .addCase(fetchResource.fulfilled, (state, action) => {
        const entry = state.resources[action.meta.arg.key]
        if (entry?.id !== action.meta.requestId) return
        entry.status = 'succeeded'; entry.data = action.payload
      })
      .addCase(fetchResource.rejected, (state, action) => {
        const entry = state.resources[action.meta.arg.key]
        if (entry?.id !== action.meta.requestId) return
        entry.status = action.meta.aborted ? 'idle' : 'failed'
        entry.error = action.meta.aborted ? null : action.payload ?? { status: 0 }
      })
      .addCase(writeResource.pending, (state, action) => {
        state.mutations[action.meta.arg.key] = { id: action.meta.requestId, status: 'loading' }
      })
      .addCase(writeResource.fulfilled, (state, action) => {
        const mutation = state.mutations[action.meta.arg.key]
        if (mutation?.id === action.meta.requestId) mutation.status = 'succeeded'
      })
      .addCase(writeResource.rejected, (state, action) => {
        const mutation = state.mutations[action.meta.arg.key]
        if (mutation?.id === action.meta.requestId) mutation.status = 'failed'
      })
      .addCase(clearInstructor, () => initialState)
      .addCase(setAuthError, () => initialState)
      .addCase(setInstructor, () => initialState)
      .addCase(signedOut, () => initialState)
  },
})
export const { leaveResource } = slice.actions
export default slice.reducer
