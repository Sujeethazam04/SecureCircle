
import {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

import {
    connectAuthenticatedSocket,
    disconnectSocket
} from "../services/socket";

const AuthContext = createContext(null);

// =====================================================
// AUTH PROVIDER
// =====================================================

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [loading, setLoading] = useState(true);

    // =================================================
    // RESTORE AUTH DATA FROM LOCAL STORAGE
    // =================================================

    useEffect(() => {
        try {
            const storedUser = localStorage.getItem("user");
            const storedToken = localStorage.getItem("token");

            if (storedUser && storedToken) {
                const parsedUser = JSON.parse(storedUser);

                if (parsedUser?._id) {
                    setUser(parsedUser);
                    setToken(storedToken);
                } else {
                    localStorage.removeItem("user");
                    localStorage.removeItem("token");
                }
            }
        } catch (error) {
            console.error("AUTH RESTORE ERROR:", error);

            localStorage.removeItem("user");
            localStorage.removeItem("token");

            setUser(null);
            setToken(null);
        } finally {
            setLoading(false);
        }
    }, []);

    // =================================================
    // SOCKET CONNECTION MANAGEMENT
    // =================================================

    useEffect(() => {
        if (loading) return;

        if (token && user?._id) {
            connectAuthenticatedSocket(token);
        } else {
            disconnectSocket();
        }

        return () => {
            disconnectSocket();
        };
    }, [token, user?._id, loading]);

    // =================================================
    // LOGIN
    // =================================================

    const login = (userData, authToken) => {
        if (!userData?._id || !authToken) {
            console.error("LOGIN ERROR: User or token missing");
            return;
        }

        localStorage.setItem("user", JSON.stringify(userData));
        localStorage.setItem("token", authToken);

        setUser(userData);
        setToken(authToken);
    };

    // =================================================
    // UPDATE USER
    // =================================================

    const updateUser = (updatedData) => {
        if (!updatedData || typeof updatedData !== "object") {
            return;
        }

        const updatedUser = {
            ...(user || {}),
            ...updatedData
        };

        localStorage.setItem(
            "user",
            JSON.stringify(updatedUser)
        );

        setUser(updatedUser);
    };

    // =================================================
    // LOGOUT
    // =================================================

    const logout = () => {
        disconnectSocket();

        localStorage.removeItem("user");
        localStorage.removeItem("token");

        setUser(null);
        setToken(null);
    };

    // =================================================
    // CONTEXT VALUE
    // =================================================

    const value = {
        user,
        token,
        loading,
        login,
        logout,
        updateUser
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

// =====================================================
// USE AUTH
// =====================================================

export function useAuth() {
    return useContext(AuthContext);
}

export default AuthContext;
