import { motion } from "framer-motion";
import {
    ShieldCheck,
    User,
    Mail,
    Phone,
    Lock,
    Briefcase
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { registerUser } from "../services/authService";
import toast from "react-hot-toast";

function Register() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone: "",
        password: "",
        role: ""
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));

        if (error) {
            setError("");
        }
    };

    const validateForm = () => {
        if (!formData.name.trim()) {
            return "Please enter your full name";
        }

        if (!formData.email.trim()) {
            return "Please enter your email address";
        }

        if (!formData.phone.trim()) {
            return "Please enter your phone number";
        }

        if (!formData.password) {
            return "Please enter your password";
        }

        if (formData.password.length < 6) {
            return "Password must be at least 6 characters";
        }

        if (!formData.role) {
            return "Please select your role";
        }

        const validRoles = [
            "user",
            "police",
            "hospital",
            "lawyer",
            "admin"
        ];

        if (!validRoles.includes(formData.role)) {
            return "Invalid role selected";
        }

        return "";
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
            toast.error(validationError);
            return;
        }

        setLoading(true);

        console.log("SENDING REGISTER DATA:", formData);

        try {
            const response = await registerUser(formData);

            console.log("REGISTER RESPONSE:", response);

            setSuccess(
                "Registration successful! Redirecting to login..."
            );

            toast.success("Registration successful 🎉");

            setTimeout(() => {
                navigate("/login");
            }, 1500);
        } catch (err) {
            console.error("REGISTER ERROR:", err);

            console.error(
                "SERVER ERROR:",
                err?.response?.data
            );

            const message =
                err?.response?.data?.message ||
                "Registration failed. Please try again.";

            setError(message);

            toast.error(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className="
                min-h-screen
                bg-[#020617]
                flex
                items-center
                justify-center
                px-5
                py-10
                relative
                overflow-hidden
            "
        >
            <div
                className="
                    absolute
                    top-10
                    right-10
                    w-72
                    h-72
                    bg-red-500/20
                    blur-[120px]
                "
            />

            <div
                className="
                    absolute
                    bottom-10
                    left-10
                    w-72
                    h-72
                    bg-red-500/10
                    blur-[120px]
                "
            />

            <motion.div
                initial={{
                    opacity: 0,
                    y: 40
                }}
                animate={{
                    opacity: 1,
                    y: 0
                }}
                transition={{
                    duration: 0.6
                }}
                className="
                    relative
                    w-full
                    max-w-md
                    bg-white/5
                    backdrop-blur-xl
                    border
                    border-white/10
                    rounded-3xl
                    p-8
                "
            >
                {/* LOGO */}

                <div
                    className="
                        flex
                        justify-center
                        items-center
                        gap-2
                        mb-7
                    "
                >
                    <ShieldCheck
                        size={38}
                        className="text-red-500"
                    />

                    <h1
                        className="
                            text-3xl
                            font-bold
                            text-white
                        "
                    >
                        Secure
                        <span className="text-red-500">
                            Circle
                        </span>
                    </h1>
                </div>

                {/* TITLE */}

                <h2
                    className="
                        text-2xl
                        font-bold
                        text-white
                        text-center
                    "
                >
                    Create Account
                </h2>

                <p
                    className="
                        text-gray-400
                        text-center
                        mt-2
                        mb-7
                    "
                >
                    Join SecureCircle safety network
                </p>

                {/* FORM */}

                <form onSubmit={handleSubmit}>

                    <InputBox
                        Icon={User}
                        placeholder="Full Name"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                    />

                    <InputBox
                        Icon={Mail}
                        placeholder="Email Address"
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                    />

                    <InputBox
                        Icon={Phone}
                        placeholder="Phone Number"
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                    />

                    <InputBox
                        Icon={Lock}
                        placeholder="Password"
                        type="password"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                    />

                    {/* ROLE */}

                    <div
                        className="
                            flex
                            items-center
                            gap-3
                            bg-white/5
                            border
                            border-white/10
                            rounded-xl
                            px-4
                            mt-4
                            focus-within:border-red-500/50
                            transition
                        "
                    >
                        <Briefcase
                            size={20}
                            className="text-red-500 shrink-0"
                        />

                        <select
                            name="role"
                            value={formData.role}
                            onChange={handleChange}
                            required
                            className="
                                bg-transparent
                                text-gray-300
                                w-full
                                py-3
                                outline-none
                                cursor-pointer
                            "
                        >
                            <option
                                value=""
                                className="bg-slate-900"
                            >
                                Select Role
                            </option>

                            <option
                                value="user"
                                className="bg-slate-900"
                            >
                                User
                            </option>

                            <option
                                value="police"
                                className="bg-slate-900"
                            >
                                Police
                            </option>

                            <option
                                value="hospital"
                                className="bg-slate-900"
                            >
                                Hospital
                            </option>

                            <option
                                value="lawyer"
                                className="bg-slate-900"
                            >
                                Lawyer
                            </option>

                            <option
                                value="admin"
                                className="bg-slate-900"
                            >
                                Admin
                            </option>
                        </select>
                    </div>

                    {/* ADMIN INFO */}

                    {formData.role === "admin" && (
                        <motion.div
                            initial={{
                                opacity: 0,
                                y: -8
                            }}
                            animate={{
                                opacity: 1,
                                y: 0
                            }}
                            className="
                                mt-3
                                bg-red-500/10
                                border
                                border-red-500/20
                                rounded-xl
                                px-4
                                py-3
                            "
                        >
                            <p className="text-red-400 text-xs">
                                Admin account selected. You will get
                                access to the Admin Dashboard.
                            </p>
                        </motion.div>
                    )}

                    {/* ERROR */}

                    {error && (
                        <motion.p
                            initial={{
                                opacity: 0,
                                y: -10
                            }}
                            animate={{
                                opacity: 1,
                                y: 0
                            }}
                            className="
                                text-red-500
                                text-sm
                                text-center
                                mt-4
                            "
                        >
                            {error}
                        </motion.p>
                    )}

                    {/* SUCCESS */}

                    {success && (
                        <motion.div
                            initial={{
                                opacity: 0,
                                scale: 0.8
                            }}
                            animate={{
                                opacity: 1,
                                scale: 1
                            }}
                            className="
                                mt-4
                                bg-green-500/10
                                border
                                border-green-500/30
                                text-green-400
                                rounded-xl
                                p-3
                                text-center
                                text-sm
                            "
                        >
                            ✓ {success}
                        </motion.div>
                    )}

                    {/* BUTTON */}

                    <button
                        type="submit"
                        disabled={loading}
                        className="
                            w-full
                            mt-6
                            py-3
                            rounded-xl
                            bg-red-500
                            hover:bg-red-600
                            text-white
                            font-semibold
                            transition
                            disabled:opacity-50
                            disabled:cursor-not-allowed
                        "
                    >
                        {loading
                            ? "Creating..."
                            : "Create Account"}
                    </button>

                </form>

                {/* LOGIN */}

                <p
                    className="
                        text-gray-400
                        text-center
                        mt-6
                    "
                >
                    Already have an account?

                    <Link
                        to="/login"
                        className="
                            text-red-500
                            ml-2
                            hover:text-red-400
                        "
                    >
                        Login
                    </Link>
                </p>

            </motion.div>
        </div>
    );
}


// ==========================================
// INPUT BOX COMPONENT
// ==========================================

function InputBox({
    Icon,
    placeholder,
    type = "text",
    name,
    value,
    onChange
}) {
    return (
        <div
            className="
                flex
                items-center
                gap-3
                bg-white/5
                border
                border-white/10
                rounded-xl
                px-4
                mt-4
                focus-within:border-red-500/50
                transition
            "
        >
            <Icon
                size={20}
                className="text-red-500 shrink-0"
            />

            <input
                type={type}
                name={name}
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                required
                className="
                    bg-transparent
                    outline-none
                    text-white
                    w-full
                    py-3
                    placeholder:text-gray-500
                "
            />
        </div>
    );
}

export default Register;