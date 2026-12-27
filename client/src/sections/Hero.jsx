import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ShieldCheck, MapPin, Siren } from "lucide-react";
import Earth from "../three/Earth";

function Hero() {
  return (
    <section
      className="
        relative
        min-h-screen
        overflow-hidden
        flex
        items-center
        pt-28
      "
    >
      {/* Background Glow */}
      <div
        className="
          absolute
          top-20
          left-1/2
          bottom-20
          right-10
          -translate-x-1/2
          w-[300px]
          h-[300px]
          bg-red-500/10
          bg-blue-600/20
          blur-[120px]
          rounded-full
          pointer-events-none
        "
      />

      <div
        className="
          relative
          max-w-7xl
          mx-auto
          px-4
          sm:px-6
          lg:px-8
          w-full
        "
      >
        <div
          className="
            grid
            grid-cols-1
            lg:grid-cols-2
            gap-12
            items-center
          "
        >
          {/* Left Content */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div
              className="
                inline-flex
                items-center
                gap-2
                px-4
                py-2
                rounded-full
                bg-white/5
                border
                border-white/10
                text-sm
                text-gray-300
                mb-6
              "
            >
              <ShieldCheck size={18} className="text-blue-400" />
              Your Safety, Our Commitment
            </div>

            <h1
              className="
                text-4xl
                sm:text-5xl
                lg:text-7xl
                font-bold
                leading-tight
              "
            >
              Your Safety.
              <br />

              <span className="text-blue-500">Connected</span>
              <br />

              Everywhere.
            </h1>

            <p
              className="
                mt-6
                text-gray-400
                max-w-xl
                text-base
                sm:text-lg
                leading-relaxed
              "
            >
              SecureCircle connects you with emergency services,
              police, hospitals and trusted contacts instantly.
              One platform built to protect you when every second matters.
            </p>

            {/* Buttons */}
            <div
              className="
                flex
                flex-col
                sm:flex-row
                gap-4
                mt-8
              "
            >
              {/* Emergency SOS */}
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                animate={{
                  boxShadow: [
                    "0 0 20px rgba(239,68,68,0.4)",
                    "0 0 45px rgba(239,68,68,0.8)",
                    "0 0 20px rgba(239,68,68,0.4)",
                  ],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                }}
                className="rounded-2xl"
              >
                <Link
                  to="/login"
                  className="
                    relative
                    overflow-hidden
                    px-8
                    py-4
                    rounded-2xl
                    bg-red-500
                    hover:bg-red-600
                    font-semibold
                    flex
                    items-center
                    justify-center
                    gap-2
                    transition-colors
                  "
                >
                  <Siren size={20} />
                  Emergency SOS
                </Link>
              </motion.div>

              {/* Explore Platform -> Login */}
              <Link
                to="/login"
                className="
                  px-8
                  py-4
                  rounded-2xl
                  border
                  border-white/20
                  hover:bg-white/10
                  transition
                  font-semibold
                  flex
                  items-center
                  justify-center
                "
              >
                Explore Platform
              </Link>
            </div>
          </motion.div>

          {/* Right Side */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1 }}
            className="
              relative
              flex
              justify-center
              items-center
              lg:justify-end
            "
          >
            <Earth />

            {/* Live Location Card */}
            <motion.div
              animate={{ y: [0, -15, 0] }}
              transition={{
                duration: 4,
                repeat: Infinity,
              }}
              className="
                absolute
                top-5
                left-2
                lg:left-0
                bg-white/5
                shadow-xl
                backdrop-blur-xl
                border
                border-white/20
                rounded-2xl
                p-4
              "
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-red-500/20">
                  <MapPin className="text-red-400" />
                </div>

                <div>
                  <p className="text-sm font-semibold">
                    Live Location
                  </p>

                  <p className="text-xs text-gray-400">
                    Active Now
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Safety Status Card */}
            <motion.div
              animate={{ y: [0, 15, 0] }}
              transition={{
                duration: 5,
                repeat: Infinity,
              }}
              className="
                absolute
                bottom-5
                right-2
                lg:right-0
                bg-white/5
                shadow-xl
                backdrop-blur-xl
                border
                border-white/20
                rounded-2xl
                p-4
              "
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-blue-500/20">
                  <ShieldCheck className="text-blue-400" />
                </div>

                <div>
                  <p className="text-sm font-semibold">
                    Safety Status
                  </p>

                  <p className="text-xs text-gray-400">
                    24/7 Protected
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export default Hero;