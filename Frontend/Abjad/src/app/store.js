import { configureStore } from '@reduxjs/toolkit'
import coursesReducer from '../features/public/slices/coursesSlice'
import { registerAdminSessionExpiry } from '../features/admin/login/adminSessionExpiry'
import authReducer from '../features/auth/authSlice'
import { registerStudentSessionExpiry } from '../features/auth/studentSessionExpiry'
import instructorAuthReducer from '../features/auth/instructor/instructorAuthSlice'
import categoryReducer from '../features/instructor/categories/categorySlice'
import courseReducer from '../features/instructor/courses/courseSlice'
import dashboardReducer from '../features/instructor/dashboard/dashboardSlice'

export const store = configureStore({
  reducer: {
    courses: coursesReducer,
    auth: authReducer,
    instructorAuth: instructorAuthReducer,
    categories: categoryReducer,
    instructorCourses: courseReducer,
    dashboard: dashboardReducer,
  },
})

registerStudentSessionExpiry(store)
registerAdminSessionExpiry(store)
