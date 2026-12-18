import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { clearInstructor, setAuthError, setInstructor } from '../../auth/instructor/instructorAuthSlice'
import { apiError } from '../contentApi'
import { getLesson, getLessons, saveLesson } from './lessonApi'

export const fetchLessonData = createAsyncThunk('instructorLessons/fetch', async (args, { signal, rejectWithValue }) => {
  try {
    return args.lessonId ? await getLesson(args.courseId, args.lessonId, signal) : await getLessons(args.courseId, signal)
  } catch (error) {
    return rejectWithValue(apiError(error))
  }
})

export const mutateLesson = createAsyncThunk('instructorLessons/save', async (args, { getState, requestId, rejectWithValue }) => {
  const isCurrent = () => getState().instructorLessons.mutationId === requestId
  try {
    const result = await saveLesson(args, isCurrent)
    return isCurrent() ? result : rejectWithValue({ cancelled: true })
  } catch (error) {
    return rejectWithValue(isCurrent() ? apiError(error) : { cancelled: true })
  }
}, {
  condition: (args, { getState }) => {
    const state = getState().instructorLessons
    return state.scope === args.scope && state.status === 'succeeded' && state.mutationStatus !== 'loading'
  },
})

const initialState = { scope: null, data: null, status: 'idle', error: null, requestId: null, mutationStatus: 'idle', mutationId: null }
const slice = createSlice({
  name: 'instructorLessons',
  initialState,
  reducers: {
    leaveLessonScope: (state, action) => state.scope === action.payload ? initialState : state,
  },
  extraReducers: builder => {
    builder
      .addCase(fetchLessonData.pending, (state, action) => {
        // Ignore previous course/lesson responses and invalidate their pending writes.
        if (state.scope !== action.meta.arg.scope) {
          state.data = null
          state.mutationId = null
          state.mutationStatus = 'idle'
        }
        state.scope = action.meta.arg.scope
        state.status = 'loading'
        state.error = null
        state.requestId = action.meta.requestId
      })
      .addCase(fetchLessonData.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return
        state.data = action.payload
        state.status = 'succeeded'
      })
      .addCase(fetchLessonData.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return
        state.status = action.meta.aborted ? 'idle' : 'failed'
        state.error = action.meta.aborted ? null : action.payload ?? { status: 0 }
      })
      .addCase(mutateLesson.pending, (state, action) => {
        state.mutationId = action.meta.requestId
        state.mutationStatus = 'loading'
      })
      .addCase(mutateLesson.fulfilled, (state, action) => {
        if (state.mutationId === action.meta.requestId) state.mutationStatus = 'succeeded'
      })
      .addCase(mutateLesson.rejected, (state, action) => {
        if (state.mutationId === action.meta.requestId) state.mutationStatus = 'failed'
      })
      .addCase(clearInstructor, () => initialState)
      .addCase(setAuthError, () => initialState)
      .addCase(setInstructor, () => initialState)
  },
})
export const { leaveLessonScope } = slice.actions
export default slice.reducer
