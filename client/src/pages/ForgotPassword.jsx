
import { useState } from "react";
import { motion } from "framer-motion";
import { ShieldCheck, Mail } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";

function ForgotPassword() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setMessage("");

        const normalizedEmail = email.trim().toLowerCase();

        if (!normalizedEmail) {
            setError("Please enter your email address.");
            return;
        }

        try {
            setLoading(true);

            const response = await api.post(
                "/auth/forgot-password",
                { email: normalizedEmail }
            );

            setMessage(response.data.message);

            navigate("/verify-otp", {
                state: {
                    email: normalizedEmail,
                    purpose: "password-reset"
                }
            });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to send OTP. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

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

                <h2 className="text-2xl text-white font-bold text-center">
                    Forgot Password?
                </h2>

                <p className="text-gray-400 text-center mt-3 mb-8">
                    Enter your registered email to receive OTP
                </p>

                <form onSubmit={handleSubmit}>

                    <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4">

                        <Mail size={20} className="text-red-500" />

                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Enter email address"
                            autoComplete="email"
                            required
                            className="bg-transparent outline-none text-white w-full py-3"
                        />

                    </div>

                    {error && (
                        <p className="text-red-400 text-sm mt-3">
                            {error}
                        </p>
                    )}

                    {message && (
                        <p className="text-green-400 text-sm mt-3">
                            {message}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full mt-6 py-3 rounded-xl bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white font-semibold transition"
                    >
                        {loading ? "Sending OTP..." : "Send OTP"}
                    </button>

                </form>

                <div className="text-center mt-6 text-gray-400">
                    Remember password?

                    <Link
                        to="/login"
                        className="text-red-500 ml-2"
                    >
                        Login
                    </Link>
                </div>

            </motion.div>

        </div>
    );
}

export default ForgotPassword;
