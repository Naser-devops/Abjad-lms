import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:8000/api',
    headers: {
        Accept: 'application/json',
    },
});

import axios from "axios";

// Default backend URL
const defaultURL = import.meta.env.DEV
    ? "http://localhost:8000"
    : "/";

// Shared Axios instance for Laravel API
const api = axios.create({

    baseURL:
        import.meta.env.VITE_API_URL ||
        import.meta.env.VITE_BACKEND_URL ||
        defaultURL,

    allowAbsoluteUrls: false,

    withCredentials: true,

    withXSRFToken: true,

    headers: {
        Accept: "application/json",
    },

});

// Get CSRF cookie from Laravel
export function getCsrfCookie() {

    return api.get("/sanctum/csrf-cookie");

}

export default api;