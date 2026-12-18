import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { getCourseCatalog, getPublicCourses } from '../publicApi'

export const loadHomeCourses = createAsyncThunk('courses/loadHomeCourses', getPublicCourses, {
  condition: (_, { getState }) => getState().courses.status !== 'loading',
})

export const loadCourseCatalog = createAsyncThunk(
  'courses/loadCourseCatalog',
  (params, { signal }) => getCourseCatalog(params, signal),
)

const coursesSlice = createSlice({
  name: 'courses',
  initialState: {
    items: [],
    status: 'idle',
    catalog: { result: null, status: 'idle', requestId: null },
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadHomeCourses.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(loadHomeCourses.fulfilled, (state, action) => {
        state.items = action.payload
        state.status = 'success'
      })
      .addCase(loadHomeCourses.rejected, (state) => {
        state.status = 'error'
      })
      .addCase(loadCourseCatalog.pending, (state, action) => {
        state.catalog.status = 'loading'
        state.catalog.requestId = action.meta.requestId
      })
      .addCase(loadCourseCatalog.fulfilled, (state, action) => {
        if (state.catalog.requestId !== action.meta.requestId) return
        state.catalog.result = action.payload
        state.catalog.status = 'success'
      })
      .addCase(loadCourseCatalog.rejected, (state, action) => {
        if (state.catalog.requestId !== action.meta.requestId) return
        state.catalog.status = action.meta.aborted ? 'idle' : 'error'
      })
  },
})

export default coursesSlice.reducer
