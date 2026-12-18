import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { clearInstructor, setAuthError, setInstructor } from '../../auth/instructor/instructorAuthSlice'
import { apiError } from '../contentApi'
import { getExercises, saveExercise } from './exerciseApi'

export const fetchExerciseData = createAsyncThunk('instructorExercises/fetch', async (args, { signal, rejectWithValue }) => {
  try {
    return await getExercises(args.courseId, args.lessonId, signal)
  } catch (error) {
    return rejectWithValue(apiError(error))
  }
})

export const mutateExercise = createAsyncThunk('instructorExercises/save', async (args, { getState, requestId, rejectWithValue }) => {
  const isCurrent = () => getState().instructorExercises.mutationId === requestId
  try {
    const result = await saveExercise(args, isCurrent)
    return isCurrent() ? result : rejectWithValue({ cancelled: true })
  } catch (error) {
    return rejectWithValue(isCurrent() ? apiError(error) : { cancelled: true })
  }
}, {
  condition: (args, { getState }) => {
    const state = getState().instructorExercises
    return state.scope === args.scope && state.status === 'succeeded' && state.mutationStatus !== 'loading'
  },
})

const initialState = { scope: null, data: null, status: 'idle', error: null, requestId: null, mutationStatus: 'idle', mutationId: null }
const slice = createSlice({
  name: 'instructorExercises',
  initialState,
  reducers: {
    leaveExerciseScope: (state, action) => state.scope === action.payload ? initialState : state,
  },
  extraReducers: builder => {
    builder
      .addCase(fetchExerciseData.pending, (state, action) => {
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
      .addCase(fetchExerciseData.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return
        state.data = action.payload
        state.status = 'succeeded'
      })
      .addCase(fetchExerciseData.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return
        state.status = action.meta.aborted ? 'idle' : 'failed'
        state.error = action.meta.aborted ? null : action.payload ?? { status: 0 }
      })
      .addCase(mutateExercise.pending, (state, action) => {
        state.mutationId = action.meta.requestId
        state.mutationStatus = 'loading'
      })
      .addCase(mutateExercise.fulfilled, (state, action) => {
        if (state.mutationId === action.meta.requestId) state.mutationStatus = 'succeeded'
      })
      .addCase(mutateExercise.rejected, (state, action) => {
        if (state.mutationId === action.meta.requestId) state.mutationStatus = 'failed'
      })
      .addCase(clearInstructor, () => initialState)
      .addCase(setAuthError, () => initialState)
      .addCase(setInstructor, () => initialState)
  },
})
export const { leaveExerciseScope } = slice.actions
export default slice.reducer
