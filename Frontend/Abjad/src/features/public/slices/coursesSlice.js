import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { getPublicCourses } from '../publicApi'

export const loadHomeCourses = createAsyncThunk('courses/loadHomeCourses', getPublicCourses, {
  condition: (_, { getState }) => getState().courses.status !== 'loading',
})

const coursesSlice = createSlice({
  name: 'courses',
  initialState: { items: [], status: 'idle' },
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
  },
})

export default coursesSlice.reducer
