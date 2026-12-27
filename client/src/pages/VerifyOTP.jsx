
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ShieldCheck, Mail, KeyRound } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../api/axios";

function VerifyOTP() {
    const navigate = useNavigate();
    const location = useLocation();

    const email = location.state?.email;

    const [otp, setOtp] = useState("");
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    useEffect(() => {
        if (!email) {
            navigate("/forgot-password", { replace: true });
        }
    }, [email, navigate]);

    const handleVerify = async (e) => {
        e.preventDefault();

        setError("");
        setMessage("");

        if (!/^\d{6}$/.test(otp)) {
            setError("Please enter a valid 6-digit OTP.");
            return;
        }

        try {
            setLoading(true);

            const response = await api.post(
                "/auth/verify-forgot-otp",
                {
                    email,
                    otp
                }
            );

            const resetToken = response.data.resetToken;

            if (!resetToken) {
                setError("Reset token was not received. Please try again.");
                return;
            }

            navigate("/reset-password", {
                replace: true,
                state: {
                    email,
                    resetToken
                }
            });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "OTP verification failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        setError("");
        setMessage("");

        try {
            setResending(true);

            const response = await api.post(
                "/auth/forgot-password",
                { email }
            );

            setOtp("");
            setMessage(
                response.data.message ||
                "If your account exists, a new OTP has been sent."
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to resend OTP. Please try again."
            );
        } finally {
            setResending(false);
        }
    };

    if (!email) {
        return null;
    }

    return (
        <div className="min-h-screen bg-[#020617] flex items-center justify-center px-5 relative overflow-hidden">

            <div className="absolute right-0 top-20 w-72 h-72 bg-red-500/20 blur-[120px]" />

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
                        <KeyRound size={32} className="text-red-500" />
                    </div>
                </div>

                <h2 className="text-2xl text-white font-bold text-center">
                    Verify OTP
                </h2>

                <p className="text-gray-400 text-center mt-3 mb-2">
                    Enter the 6-digit OTP sent to
                </p>

                <p className="text-red-400 text-center text-sm mb-8 break-all">
                    {email}
                </p>

                <form onSubmit={handleVerify}>

                    <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4">

                        <Mail size={20} className="text-red-500" />

                        <input
                            type="text"
                            inputMode="numeric"
                            value={otp}
                            onChange={(e) => {
                                const value = e.target.value
                                    .replace(/\D/g, "")
                                    .slice(0, 6);

                                setOtp(value);
                            }}
                            placeholder="Enter 6-digit OTP"
                            autoComplete="one-time-code"
                            maxLength={6}
                            required
                            className="bg-transparent outline-none text-white w-full py-3 tracking-[0.4em]"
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
                        disabled={loading || otp.length !== 6}
                        className="w-full mt-6 py-3 rounded-xl bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white font-semibold transition"
                    >
                        {loading ? "Verifying..." : "Verify OTP"}
                    </button>

                </form>

                <div className="text-center mt-6">
                    <p className="text-gray-400 text-sm">
                        Didn't receive the OTP?
                    </p>

                    <button
                        type="button"
                        onClick={handleResend}
                        disabled={resending || loading}
                        className="text-red-500 mt-2 disabled:opacity-50"
                    >
                        {resending ? "Resending..." : "Resend OTP"}
                    </button>
                </div>

                <div className="text-center mt-6 text-gray-400">
                    <Link
                        to="/forgot-password"
                        className="text-red-500"
                    >
                        Change email
                    </Link>
                </div>

            </motion.div>

        </div>
    );
}

export default VerifyOTP;
