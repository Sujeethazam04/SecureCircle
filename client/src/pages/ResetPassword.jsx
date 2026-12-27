
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ShieldCheck, Lock, Eye, EyeOff } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../api/axios";

function ResetPassword() {
    const navigate = useNavigate();
    const location = useLocation();

    const email = location.state?.email;
    const resetToken = location.state?.resetToken;

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        if (!email || !resetToken) {
            navigate("/forgot-password", { replace: true });
        }
    }, [email, resetToken, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");

        if (password.length < 6) {
            setError("Password must contain at least 6 characters.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        try {
            setLoading(true);

            await api.post("/auth/reset-password", {
                email,
                resetToken,
                newPassword: password
            });

            setSuccess(true);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to reset password. Please verify your OTP again."
            );
        } finally {
            setLoading(false);
        }
    };

    if (!email || !resetToken) {
        return null;
    }

    if (success) {
        return (
            <div className="min-h-screen bg-[#020617] flex items-center justify-center px-5 relative overflow-hidden">

                <div className="absolute right-0 top-20 w-72 h-72 bg-green-500/20 blur-[120px]" />

                <motion.div
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="relative w-full max-w-md bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 text-center"
                >
                    <div className="flex justify-center items-center gap-2 mb-8">
                        <ShieldCheck size={38} className="text-red-500" />

                        <h1 className="text-3xl font-bold text-white">
                            Secure
                            <span className="text-red-500">Circle</span>
                        </h1>
                    </div>

                    <div className="text-green-400 text-5xl mb-5">
                        ✓
                    </div>

                    <h2 className="text-2xl text-white font-bold">
                        Password Reset Successful!
                    </h2>

                    <p className="text-gray-400 mt-3 mb-8">
                        Your password has been updated. Please login using your new password.
                    </p>

                    <button
                        type="button"
                        onClick={() => navigate("/login", { replace: true })}
                        className="w-full py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white font-semibold transition"
                    >
                        Go to Login
                    </button>
                </motion.div>

            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#020617] flex items-center justify-center px-5 relative overflow-hidden">

            <div className="absolute left-0 top-20 w-72 h-72 bg-red-500/20 blur-[120px]" />

            <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="relative w-full max-w-md bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8"
            >

                <div className="flex justify-center items-center gap-2 mb-8">
                    <ShieldCheck size={38} className="text-red-500" />

                    <h1 className="text-3xl font-bold text-white">
                        Secure
                        <span className="text-red-500">Circle</span>
                    </h1>
                </div>

                <div className="flex justify-center mb-5">
                    <div className="p-4 rounded-full bg-red-500/10">
                        <Lock size={32} className="text-red-500" />
                    </div>
                </div>

                <h2 className="text-2xl text-white font-bold text-center">
                    Reset Password
                </h2>

                <p className="text-gray-400 text-center mt-3 mb-8">
                    Create a new password for your account.
                </p>

                <form onSubmit={handleSubmit}>

                    <label className="text-gray-300 text-sm mb-2 block">
                        New Password
                    </label>

                    <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4">

                        <Lock size={20} className="text-red-500" />

                        <input
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter new password"
                            autoComplete="new-password"
                            required
                            minLength={6}
                            className="bg-transparent outline-none text-white w-full py-3"
                        />

                        <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            className="text-gray-400"
                            aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                        </button>

                    </div>

                    <label className="text-gray-300 text-sm mt-5 mb-2 block">
                        Confirm Password
                    </label>

                    <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4">

                        <Lock size={20} className="text-red-500" />

                        <input
                            type={showConfirmPassword ? "text" : "password"}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Confirm new password"
                            autoComplete="new-password"
                            required
                            minLength={6}
                            className="bg-transparent outline-none text-white w-full py-3"
                        />

                        <button
                            type="button"
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                            className="text-gray-400"
                            aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                        >
                            {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                        </button>

                    </div>

                    {error && (
                        <p className="text-red-400 text-sm mt-4">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full mt-6 py-3 rounded-xl bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white font-semibold transition"
                    >
                        {loading ? "Updating Password..." : "Reset Password"}
                    </button>

                </form>

                <div className="text-center mt-6 text-gray-400">
                    <Link to="/login" className="text-red-500">
                        Back to Login
                    </Link>
                </div>

            </motion.div>

        </div>
    );
}

export default ResetPassword;
