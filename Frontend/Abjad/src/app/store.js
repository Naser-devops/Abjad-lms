import { configureStore } from "@reduxjs/toolkit";

// Instructor Reducers
import instructorAuthReducer from "../features/auth/instructor/instructorAuthSlice";
import categoryReducer from "../features/instructor/categories/categorySlice";
import courseReducer from "../features/instructor/courses/courseSlice";
import lessonReducer from "../features/instructor/lessons/lessonSlice";
import exerciseReducer from "../features/instructor/exercises/exerciseSlice";
import dashboardReducer from "../features/instructor/dashboard/dashboardSlice";

// Public Reducers
import coursesReducer from "../features/public/slices/coursesSlice";

// Global Redux Store
export const store = configureStore({

    reducer: {

        instructorAuth: instructorAuthReducer,

        dashboard: dashboardReducer,

        categories: categoryReducer,

        instructorCourses: courseReducer,
        instructorLessons: lessonReducer,
        instructorExercises: exerciseReducer,

        courses: coursesReducer,

    },

});
