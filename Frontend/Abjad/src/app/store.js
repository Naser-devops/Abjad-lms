import { configureStore } from "@reduxjs/toolkit";

// Instructor Authentication Reducer
import instructorAuthReducer from "../features/auth/instructor/instructorAuthSlice";

import categoryReducer from "../features/instructor/categories/categorySlice";
import courseReducer from "../features/instructor/courses/courseSlice";

import dashboardReducer from "../features/instructor/dashboard/dashboardSlice";

// Global Redux Store
export const store = configureStore({

    reducer: {

        instructorAuth: instructorAuthReducer,

          dashboard: dashboardReducer,
        categories: categoryReducer,
        courses: courseReducer,

    },

});
