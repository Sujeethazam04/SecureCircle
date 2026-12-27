import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({
    children,
    allowedRoles = []
}) {
    const { user, loading } = useAuth();

    // ==========================================
    // CHECK AUTHENTICATION
    // ==========================================

    if (loading) {
        return (
            <div className="min-h-screen bg-[#020617] flex items-center justify-center text-white">
                <div className="text-center">
                    <div className="w-10 h-10 border-4 border-red-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>

                    <p className="text-gray-300">
                        Checking authentication...
                    </p>
                </div>
            </div>
        );
    }

    // ==========================================
    // USER NOT LOGGED IN
    // ==========================================

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // ==========================================
    // ROLE CHECK
    // ==========================================

    if (
        allowedRoles.length > 0 &&
        !allowedRoles.includes(user.role)
    ) {
        // Redirect according to user's role

        if (user.role === "police") {
            return (
                <Navigate
                    to="/police-dashboard"
                    replace
                />
            );
        }

        if (user.role === "admin") {
            return (
                <Navigate
                    to="/admin-dashboard"
                    replace
                />
            );
        }

        return (
            <Navigate
                to="/dashboard"
                replace
            />
        );
    }

    // ==========================================
    // ACCESS GRANTED
    // ==========================================

    return children;
}

export default ProtectedRoute;