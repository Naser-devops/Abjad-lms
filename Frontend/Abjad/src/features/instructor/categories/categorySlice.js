import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { clearInstructor, setAuthError, setInstructor } from '../../auth/instructor/instructorAuthSlice'
import { getCategories, getCategory, saveCategory } from './categoryApi'
import { apiError } from '../contentApi'

export const fetchCategories = createAsyncThunk('categories/list', async (filters, { rejectWithValue, signal }) => {
  try {
    return await getCategories(filters, signal)
  } catch (error) {
    return rejectWithValue(apiError(error))
  }
})

export const fetchCategory = createAsyncThunk('categories/detail', async (id, { rejectWithValue, signal }) => {
  try {
    return await getCategory(id, signal)
  } catch (error) {
    return rejectWithValue(apiError(error))
  }
})

export const mutateCategory = createAsyncThunk('categories/save', async (args, { rejectWithValue, getState, requestId }) => {
  try {
    const result = await saveCategory(args, () => getState().categories.mutationId === requestId)
    // Ignore results from a session that has ended or changed.
    if (getState().categories.mutationId !== requestId) return rejectWithValue({ cancelled: true })
    return result ?? null
  } catch (error) {
    if (getState().categories.mutationId !== requestId) return rejectWithValue({ cancelled: true })
    return rejectWithValue(apiError(error))
  }
}, { condition: (_, { getState }) => getState().categories.mutationStatus !== 'loading' })

const initialState = {
  items: [], status: 'idle', error: null, pagination: null, requestId: null,
  selected: null, detailStatus: 'idle', detailError: null, detailId: null,
  mutationStatus: 'idle', mutationId: null,
  
}

const slice = createSlice({
  name: 'categories',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchCategories.pending, (state, action) => {
        state.status = 'loading'
        state.error = null
        state.requestId = action.meta.requestId
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return
        const { data, ...pagination } = action.payload
        state.items = data
        state.pagination = pagination
        state.status = 'succeeded'
      })
      .addCase(fetchCategories.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return
        state.status = action.meta.aborted ? 'idle' : 'failed'
        state.error = action.meta.aborted ? null : action.payload ?? { status: 0 }
      })
      .addCase(fetchCategory.pending, (state, action) => {
        state.selected = null
        state.detailStatus = 'loading'
        state.detailError = null
        state.detailId = action.meta.requestId
      })
      .addCase(fetchCategory.fulfilled, (state, action) => {
        if (state.detailId !== action.meta.requestId) return
        state.selected = action.payload
        state.detailStatus = 'succeeded'
      })
      .addCase(fetchCategory.rejected, (state, action) => {
        if (state.detailId !== action.meta.requestId) return
        state.detailStatus = action.meta.aborted ? 'idle' : 'failed'
        state.detailError = action.meta.aborted ? null : action.payload ?? { status: 0 }
      })
      .addCase(mutateCategory.pending, (state, action) => {
        state.mutationStatus = 'loading'
        state.mutationId = action.meta.requestId
      })
      .addCase(mutateCategory.fulfilled, (state, action) => {
        if (state.mutationId !== action.meta.requestId) return
        state.mutationStatus = 'succeeded'
      })
      .addCase(mutateCategory.rejected, (state, action) => {
        if (state.mutationId !== action.meta.requestId) return
        state.mutationStatus = 'failed'
      })
      
      .addCase(clearInstructor, () => initialState)
      .addCase(setAuthError, () => initialState)
      .addCase(setInstructor, () => initialState)
  },
})

export default slice.reducer
