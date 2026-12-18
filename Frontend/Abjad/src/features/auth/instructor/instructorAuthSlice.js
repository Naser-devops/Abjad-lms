import { createSlice } from "@reduxjs/toolkit";

// Initial authentication state
const initialState = {

    instructor: null,

    status: "idle",

    error: null,

};

const instructorAuthSlice = createSlice({

    name: "instructorAuth",

    initialState,

    reducers: {

        // Start checking the session
        setAuthLoading: (state) => {

            state.status = "loading";

            state.error = null;

        },

        // Save authenticated instructor data
        setInstructor: (state, action) => {

            state.instructor = action.payload;

            state.status = "authenticated";

            state.error = null;

        },

        // Clear instructor data after logout
        clearInstructor: (state) => {

            state.instructor = null;

            state.status = "guest";

            state.error = null;

        },

        // Handle authentication errors
        setAuthError: (state, action) => {

            state.instructor = null;

            state.status = "error";

            state.error = action.payload;

        },

    },

});

// Export actions
export const {
    setAuthLoading,
    setInstructor,
    clearInstructor,
    setAuthError,
} = instructorAuthSlice.actions;

// Export reducer
export default instructorAuthSlice.reducer;