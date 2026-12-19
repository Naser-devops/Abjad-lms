import { configureStore } from "@reduxjs/toolkit";

// Public Reducers
import coursesReducer from "../features/public/slices/coursesSlice";

// Authentication
import authReducer from "../features/auth/authSlice";
import { registerStudentSessionExpiry } from "../features/auth/studentSessionExpiry";
import { registerAdminSessionExpiry } from "../features/admin/login/adminSessionExpiry";

// Instructor Reducers
import instructorAuthReducer from "../features/auth/instructor/instructorAuthSlice";
import dashboardReducer from "../features/instructor/dashboard/dashboardSlice";
import categoryReducer from "../features/instructor/categories/categorySlice";
import courseReducer from "../features/instructor/courses/courseSlice";
import lessonReducer from "../features/instructor/lessons/lessonSlice";
import exerciseReducer from "../features/instructor/exercises/exerciseSlice";

import managementReducer from "../features/instructor/management/managementSlice";

// Global Redux Store
export const store = configureStore({

    reducer: {

        // Public
        courses: coursesReducer,

        // Authentication
        auth: authReducer,

        // Instructor
        instructorAuth: instructorAuthReducer,
        dashboard: dashboardReducer,
        categories: categoryReducer,
        instructorCourses: courseReducer,
        instructorLessons: lessonReducer,
        instructorExercises: exerciseReducer,
        instructorManagement: managementReducer,

    },

});

// Register session expiration handlers
registerStudentSessionExpiry(store);
registerAdminSessionExpiry(store);