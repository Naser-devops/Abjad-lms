import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";

function InstructorGuard() {

    // Get instructor data from Redux
    const instructor = useSelector(
        (state) => state.instructorAuth.instructor
    );

    // Redirect unauthenticated users
    if (!instructor) {

        return (
            <Navigate
                to="/instructor/login"
                replace
            />
        );

    }

    // Check instructor account permissions
    if (
        instructor.status !== "active" ||
        !instructor.can_access_dashboard
    ) {

        return (
            <Navigate
                to="/instructor/application"
                replace
            />
        );

    }

    // Render protected pages
    return <Outlet />;

}

export default InstructorGuard;