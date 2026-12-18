import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { clearInstructor, setAuthError, setInstructor } from '../../auth/instructor/instructorAuthSlice'
import { getCourses, getCourse, saveCourse, getCourseOptions } from './courseApi'
import { apiError } from '../contentApi'

export const fetchCourses = createAsyncThunk('instructorCourses/list', async (filters, { rejectWithValue, signal }) => {
  try {
    return await getCourses(filters, signal)
  } catch (error) {
    return rejectWithValue(apiError(error))
  }
})

export const fetchCourse = createAsyncThunk('instructorCourses/detail', async (id, { rejectWithValue, signal }) => {
  try {
    return await getCourse(id, signal)
  } catch (error) {
    return rejectWithValue(apiError(error))
  }
})

export const mutateCourse = createAsyncThunk('instructorCourses/save', async (args, { rejectWithValue, getState, requestId }) => {
  try {
    const result = await saveCourse(args, () => getState().instructorCourses.mutationId === requestId)
    // Ignore results from a session that has ended or changed.
    if (getState().instructorCourses.mutationId !== requestId) return rejectWithValue({ cancelled: true })
    return result ?? null
  } catch (error) {
    if (getState().instructorCourses.mutationId !== requestId) return rejectWithValue({ cancelled: true })
    return rejectWithValue(apiError(error))
  }
}, { condition: (_, { getState }) => getState().instructorCourses.mutationStatus !== 'loading' })

export const fetchCourseOptions = createAsyncThunk('instructorCourses/options', async (_, { rejectWithValue, signal }) => {
  try {
    return await getCourseOptions(signal)
  } catch (error) {
    return rejectWithValue(apiError(error))
  }
})

const initialState = {
  items: [], status: 'idle', error: null, pagination: null, requestId: null,
  selected: null, detailStatus: 'idle', detailError: null, detailId: null,
  mutationStatus: 'idle', mutationId: null,
  options: null, optionsStatus: 'idle', optionsError: null, optionsId: null,
}

const slice = createSlice({
  name: 'instructorCourses',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchCourses.pending, (state, action) => {
        state.status = 'loading'
        state.error = null
        state.requestId = action.meta.requestId
      })
      .addCase(fetchCourses.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return
        const { data, ...pagination } = action.payload
        state.items = data
        state.pagination = pagination
        state.status = 'succeeded'
      })
      .addCase(fetchCourses.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return
        state.status = action.meta.aborted ? 'idle' : 'failed'
        state.error = action.meta.aborted ? null : action.payload ?? { status: 0 }
      })
      .addCase(fetchCourse.pending, (state, action) => {
        state.selected = null
        state.detailStatus = 'loading'
        state.detailError = null
        state.detailId = action.meta.requestId
      })
      .addCase(fetchCourse.fulfilled, (state, action) => {
        if (state.detailId !== action.meta.requestId) return
        state.selected = action.payload
        state.detailStatus = 'succeeded'
      })
      .addCase(fetchCourse.rejected, (state, action) => {
        if (state.detailId !== action.meta.requestId) return
        state.detailStatus = action.meta.aborted ? 'idle' : 'failed'
        state.detailError = action.meta.aborted ? null : action.payload ?? { status: 0 }
      })
      .addCase(mutateCourse.pending, (state, action) => {
        state.mutationStatus = 'loading'
        state.mutationId = action.meta.requestId
      })
      .addCase(mutateCourse.fulfilled, (state, action) => {
        if (state.mutationId !== action.meta.requestId) return
        state.mutationStatus = 'succeeded'
      })
      .addCase(mutateCourse.rejected, (state, action) => {
        if (state.mutationId !== action.meta.requestId) return
        state.mutationStatus = 'failed'
      })
      .addCase(fetchCourseOptions.pending, (state, action) => {
        state.options = null
        state.optionsStatus = 'loading'
        state.optionsError = null
        state.optionsId = action.meta.requestId
      })
      .addCase(fetchCourseOptions.fulfilled, (state, action) => {
        if (state.optionsId !== action.meta.requestId) return
        state.options = action.payload
        state.optionsStatus = 'succeeded'
      })
      .addCase(fetchCourseOptions.rejected, (state, action) => {
        if (state.optionsId !== action.meta.requestId) return
        state.optionsStatus = action.meta.aborted ? 'idle' : 'failed'
        state.optionsError = action.meta.aborted ? null : action.payload ?? { status: 0 }
      })
      .addCase(clearInstructor, () => initialState)
      .addCase(setAuthError, () => initialState)
      .addCase(setInstructor, () => initialState)
  },
})

export default slice.reducer
