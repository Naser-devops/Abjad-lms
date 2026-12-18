import api from "../../../api/axios";

// Get instructor dashboard statistics from Laravel
export async function getDashboard() {

    const response = await api.get("/api/instructor/dashboard");

    return response.data.data;

}