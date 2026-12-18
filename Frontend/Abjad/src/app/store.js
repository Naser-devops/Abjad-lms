import { configureStore } from '@reduxjs/toolkit'
import coursesReducer from '../features/public/slices/coursesSlice'

export const store = configureStore({
  reducer: {
    courses: coursesReducer,
  },
})
