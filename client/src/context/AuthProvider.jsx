
import {
    useEffect,
    useState
} from "react";

import AuthContext from "./AuthContext";

import {
    connectAuthenticatedSocket,
    disconnectSocket
} from "../services/socket";

function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [loading, setLoading] = useState(true);

    // ==========================================
    // RESTORE AUTH DATA
    // ==========================================

    useEffect(() => {
        try {
            const savedUser = localStorage.getItem("user");
            const savedToken = localStorage.getItem("token");

            if (savedUser && savedToken) {
                const parsedUser = JSON.parse(savedUser);
                const userId = parsedUser?._id || parsedUser?.id;

                if (userId) {
                    setUser(parsedUser);
                    setToken(savedToken);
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

    // ==========================================
    // SOCKET CONNECTION
    // ==========================================

    useEffect(() => {
        if (loading) return;

        const userId = user?._id || user?.id;

        if (userId && token) {
            connectAuthenticatedSocket(token);
        } else {
            disconnectSocket();
        }

        return () => {
            disconnectSocket();
        };
    }, [user?._id, user?.id, token, loading]);

    // ==========================================
    // LOGIN
    // ==========================================

    const login = (userData, authToken) => {
        const userId = userData?._id || userData?.id;

        if (!userId || !authToken) {
            console.error("LOGIN ERROR: User ID or token missing");
            return;
        }

        localStorage.setItem("user", JSON.stringify(userData));
        localStorage.setItem("token", authToken);

        setUser(userData);
        setToken(authToken);
    };

    // ==========================================
    // UPDATE USER
    // ==========================================

    const updateUser = (updatedData) => {
        if (!updatedData || typeof updatedData !== "object") {
            return;
        }

        setUser((previousUser) => {
            const updatedUser = {
                ...(previousUser || {}),
                ...updatedData
            };

            localStorage.setItem(
                "user",
                JSON.stringify(updatedUser)
            );

            return updatedUser;
        });
    };

    // ==========================================
    // LOGOUT
    // ==========================================

    const logout = () => {
        disconnectSocket();

        localStorage.removeItem("user");
        localStorage.removeItem("token");

        setUser(null);
        setToken(null);
    };

    // ==========================================
    // CONTEXT VALUE
    // ==========================================

    const contextValue = {
        user,
        token,
        loading,
        login,
        logout,
        updateUser
    };

    return (
        <AuthContext.Provider value={contextValue}>
            {children}
        </AuthContext.Provider>
    );
}

export default AuthProvider;
