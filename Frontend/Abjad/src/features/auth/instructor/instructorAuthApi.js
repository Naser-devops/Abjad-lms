import api from "../../../api/axios";

// Register a new instructor
export async function registerInstructor(data) {

    await api.get("/sanctum/csrf-cookie");

    const response = await api.post(
        "/api/register/instructor",
        data
    );

    return response.data;

}

// Login instructor
export async function loginInstructor(data) {

    await api.get("/sanctum/csrf-cookie");

    const response = await api.post("/api/login", {

        ...data,

        role: "instructor",

    });

    return response.data;

}

// Get authenticated instructor profile
export async function getInstructor() {

    const response = await api.get("/api/instructor/me");

    return response.data.data;

}

// Logout authenticated instructor
export async function logoutInstructor() {

    await api.get("/sanctum/csrf-cookie");

    await api.post("/api/instructor/logout");

}

// Redirect instructor to Google authentication
export function loginWithGoogle() {

    const googleUrl = api.getUri({

        url: "/api/instructor/google/redirect",

    });

    window.location.assign(googleUrl);

}