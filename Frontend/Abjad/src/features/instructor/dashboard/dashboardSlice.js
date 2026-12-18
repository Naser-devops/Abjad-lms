import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

import { getDashboard } from "./dashboardApi";

import {
    clearInstructor,
    setInstructor,
} from "../../auth/instructor/instructorAuthSlice";

// Fetch dashboard data from Laravel
export const fetchDashboard = createAsyncThunk(
    "dashboard/fetchDashboard",

    async (_, { rejectWithValue }) => {

        try {

            return await getDashboard();

        } catch (error) {

            return rejectWithValue(
                error.response?.status ?? 0
            );

        }

    },

    {
        // Prevent duplicate requests while loading
        condition: (_, { getState }) =>
            getState().dashboard.status !== "loading",
    }
);

// Initial dashboard state
const initialState = {

    data: null,
    status: "idle",
    error: null,
    requestId: null,

};

const dashboardSlice = createSlice({

    name: "dashboard",

    initialState,

    reducers: {},

    extraReducers: (builder) => {

        builder

            // Request started
            .addCase(fetchDashboard.pending, (state, action) => {

                state.status = "loading";
                state.error = null;
                state.requestId = action.meta.requestId;

            })

            // Request completed successfully
            .addCase(fetchDashboard.fulfilled, (state, action) => {

                if (state.requestId !== action.meta.requestId) return;

                state.data = action.payload;
                state.status = "succeeded";
                state.requestId = null;

            })

            // Request failed
            .addCase(fetchDashboard.rejected, (state, action) => {

                if (state.requestId !== action.meta.requestId) return;

                state.status = "failed";
                state.error = action.payload ?? 0;
                state.requestId = null;

            })

            // Reset dashboard when authentication changes
            .addCase(clearInstructor, () => initialState)

            .addCase(setInstructor, () => initialState);

    },

});

export default dashboardSlice.reducer;