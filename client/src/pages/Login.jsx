import { motion } from "framer-motion";
import { ShieldCheck, Mail, Lock } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import toast from "react-hot-toast";

import {
  loginUser,
  googleLogin,
} from "../services/authService";

import { useAuth } from "../context/AuthContext";

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  // ============================
  // STATE
  // ============================

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");

  // ============================
  // ROLE REDIRECT
  // ============================

  const redirectByRole = (role) => {
    switch (role) {
      case "police":
        navigate("/police-dashboard");
        break;

      case "hospital":
        navigate("/hospital-dashboard");
        break;

      case "admin":
        navigate("/admin-dashboard");
        break;

      case "lawyer":
        navigate("/lawyer-dashboard");
        break;

      default:
        navigate("/dashboard");
        break;
    }
  };

  // ============================
  // INPUT CHANGE
  // ============================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  // ============================
  // EMAIL LOGIN
  // ============================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.email || !formData.password) {
      setError("Email and password are required");
      toast.error("Please enter email and password");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await loginUser(formData);

      console.log("LOGIN RESPONSE:", data);

      if (!data?.success || !data?.token || !data?.user) {
        throw new Error(
          data?.message || "Login failed"
        );
      }

      console.log("USER:", data.user);
      console.log("ROLE:", data.user.role);

      login(data.user, data.token);

      toast.success("Login successful 🚀");

      redirectByRole(data.user.role);
    } catch (err) {
      console.error(
        "LOGIN ERROR:",
        err.response?.data || err.message
      );

      const message =
        err.response?.data?.message ||
        err.message ||
        "Invalid email or password";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  // ============================
  // GOOGLE LOGIN SUCCESS
  // ============================

  const handleGoogleSuccess = async (
    credentialResponse
  ) => {
    try {
      setGoogleLoading(true);
      setError("");

      const idToken = credentialResponse?.credential;

      if (!idToken) {
        throw new Error(
          "Google authentication token was not received"
        );
      }

      console.log(
        "GOOGLE TOKEN RECEIVED"
      );

      const data = await googleLogin({
        idToken: idToken,
      });

      console.log(
        "GOOGLE LOGIN RESPONSE:",
        data
      );

      if (!data?.success || !data?.token || !data?.user) {
        throw new Error(
          data?.message || "Google login failed"
        );
      }

      console.log(
        "GOOGLE USER:",
        data.user
      );

      console.log(
        "GOOGLE ROLE:",
        data.user.role
      );

      login(data.user, data.token);

      toast.success(
        "Google login successful 🚀"
      );

      redirectByRole(data.user.role);
    } catch (err) {
      console.error(
        "GOOGLE LOGIN ERROR:",
        err.response?.data || err.message
      );

      const message =
        err.response?.data?.message ||
        err.message ||
        "Google login failed";

      setError(message);
      toast.error(message);
    } finally {
      setGoogleLoading(false);
    }
  };

  // ============================
  // GOOGLE LOGIN ERROR
  // ============================

  const handleGoogleError = () => {
    console.error(
      "GOOGLE LOGIN FAILED"
    );

    setError(
      "Google login failed. Please try again."
    );

    toast.error(
      "Google login failed"
    );
  };

  // ============================
  // UI
  // ============================

  return (
    <div
      className="
        min-h-screen
        bg-[#020617]
        flex
        items-center
        justify-center
        px-5
        relative
        overflow-hidden
      "
    >
      {/* ============================
          BACKGROUND GLOW
      ============================ */}

      <div
        className="
          absolute
          top-20
          left-10
          w-72
          h-72
          bg-red-500/20
          blur-[120px]
          pointer-events-none
        "
      />

      {/* ============================
          LOGIN CARD
      ============================ */}

      <motion.div
        initial={{
          opacity: 0,
          y: 40,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          duration: 0.6,
        }}
        className="
          relative
          z-10
          w-full
          max-w-md
          bg-white/5
          border
          border-white/10
          backdrop-blur-xl
          rounded-3xl
          p-8
        "
      >
        {/* ============================
            LOGO
        ============================ */}

        <div
          className="
            flex
            justify-center
            items-center
            gap-2
            mb-8
          "
        >
          <ShieldCheck
            className="text-red-500"
            size={38}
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

        {/* ============================
            TITLE
        ============================ */}

        <h2
          className="
            text-2xl
            font-bold
            text-white
            text-center
          "
        >
          Welcome Back
        </h2>

        <p
          className="
            text-gray-400
            text-center
            mt-2
            mb-8
          "
        >
          Login to continue your safety journey
        </p>

        {/* ============================
            LOGIN FORM
        ============================ */}

        <form
          onSubmit={handleSubmit}
          className="w-full"
        >
          {/* EMAIL */}

          <div className="mb-5">
            <label
              htmlFor="email"
              className="
                text-gray-300
                text-sm
              "
            >
              Email
            </label>

            <div
              className="
                flex
                items-center
                gap-3
                mt-2
                bg-white/5
                border
                border-white/10
                rounded-xl
                px-4
              "
            >
              <Mail
                size={20}
                className="text-red-500 shrink-0"
              />

              <input
                id="email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter email"
                autoComplete="email"
                required
                disabled={loading || googleLoading}
                className="
                  bg-transparent
                  outline-none
                  text-white
                  placeholder:text-gray-500
                  w-full
                  py-3
                  disabled:opacity-50
                "
              />
            </div>
          </div>

          {/* PASSWORD */}

          <div className="mb-6">
            <label
              htmlFor="password"
              className="
                text-gray-300
                text-sm
              "
            >
              Password
            </label>

            <div
              className="
                flex
                items-center
                gap-3
                mt-2
                bg-white/5
                border
                border-white/10
                rounded-xl
                px-4
              "
            >
              <Lock
                size={20}
                className="text-red-500 shrink-0"
              />

              <input
                id="password"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter password"
                autoComplete="current-password"
                required
                disabled={loading || googleLoading}
                className="
                  bg-transparent
                  outline-none
                  text-white
                  placeholder:text-gray-500
                  w-full
                  py-3
                  disabled:opacity-50
                "
              />
            </div>

            {/* FORGOT PASSWORD */}

            <Link
              to="/forgot-password"
              className="
                text-red-500
                hover:text-red-400
                text-sm
                block
                text-right
                mt-2
                transition
              "
            >
              Forgot Password?
            </Link>
          </div>

          {/* ERROR */}

          {error && (
            <div
              className="
                text-red-400
                bg-red-500/10
                border
                border-red-500/20
                rounded-xl
                px-4
                py-2
                text-sm
                text-center
                mb-4
              "
            >
              {error}
            </div>
          )}

          {/* LOGIN BUTTON */}

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="
              relative
              z-20
              w-full
              bg-red-600
              hover:bg-red-700
              active:bg-red-800
              text-white
              py-3
              rounded-xl
              font-semibold
              transition
              cursor-pointer
              disabled:opacity-50
              disabled:cursor-not-allowed
            "
          >
            {loading
              ? "Logging in..."
              : "Login"}
          </button>
        </form>

        {/* ============================
            DIVIDER
        ============================ */}

        <div
          className="
            flex
            items-center
            gap-3
            my-5
          "
        >
          <div
            className="
              h-px
              bg-white/10
              flex-1
            "
          />

          <span
            className="
              text-gray-500
              text-sm
            "
          >
            OR
          </span>

          <div
            className="
              h-px
              bg-white/10
              flex-1
            "
          />
        </div>

        {/* ============================
            GOOGLE LOGIN
        ============================ */}

        <div
          className="
            relative
            z-20
            flex
            justify-center
            w-full
            min-h-[44px]
          "
        >
          {googleLoading ? (
            <div
              className="
                w-full
                border
                border-white/10
                text-white
                py-3
                rounded-xl
                text-center
              "
            >
              Signing in with Google...
            </div>
          ) : (
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={handleGoogleError}
              theme="filled_black"
              size="large"
              text="continue_with"
              shape="rectangular"
              width="350"
            />
          )}
        </div>

        {/* ============================
            REGISTER
        ============================ */}

        <div
          className="
            text-center
            mt-6
            text-gray-400
          "
        >
          Don't have an account?

          <Link
            to="/register"
            className="
              text-red-500
              hover:text-red-400
              ml-2
              transition
            "
          >
            Register
          </Link>
        </div>
      </motion.div>
    </div>
  );
}

export default Login;