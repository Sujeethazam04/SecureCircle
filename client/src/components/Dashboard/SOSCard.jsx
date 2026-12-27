import { useState } from "react";
import { ShieldAlert, X } from "lucide-react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import axios from "axios";

function SOSCard() {

  const [showModal, setShowModal] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [loading, setLoading] = useState(false);

  const startCountdown = () => {

    let timerCount = 5;

    setCountdown(timerCount);

    const timer = setInterval(() => {

      timerCount--;

      setCountdown(timerCount);

      if (timerCount === 0) {

        clearInterval(timer);

        setCountdown(null);

        sendSOS();

      }

    }, 1000);

  };


  const cancelCountdown = () => {

    setCountdown(null);

    setShowModal(false);

    toast("SOS cancelled", {
      icon: "❌",
    });

  };


  const sendSOS = () => {

    const token = localStorage.getItem("token");

    if (!token) {

      toast.error("Please login again");

      setShowModal(false);

      return;

    }


    if (!navigator.geolocation) {

      toast.error(
        "Your browser does not support location."
      );

      setShowModal(false);

      return;

    }


    setLoading(true);


    navigator.geolocation.getCurrentPosition(

      async (position) => {

        try {

          const location = {

            latitude: position.coords.latitude,

            longitude: position.coords.longitude,

            accuracy: position.coords.accuracy,

          };


          console.log(
            "CURRENT LOCATION:",
            location
          );


          // ============================
          // SAVE LOCATION
          // ============================

          await axios.put(

            "http://localhost:5000/api/location/update",

            location,

            {

              headers: {

                Authorization:
                  `Bearer ${token}`,

              },

            }

          );


          // ============================
          // CREATE SOS
          // ============================

          const response = await axios.post(

            "http://localhost:5000/api/sos/create",

            {},

            {

              headers: {

                Authorization:
                  `Bearer ${token}`,

              },

            }

          );


          console.log(
            "SOS RESPONSE:",
            response.data
          );


          toast.success(
            "SOS Activated 🚨"
          );


          setShowModal(false);


        } catch (error) {

          console.error(
            "SOS ERROR:",
            error.response?.data ||
            error.message
          );


          toast.error(

            error.response?.data?.message ||
            "SOS activation failed"

          );

        } finally {

          setLoading(false);

        }

      },


      (error) => {

        console.error(
          "LOCATION ERROR:",
          error
        );


        if (error.code === 1) {

          toast.error(
            "Location permission denied. Please allow location access."
          );

        }

        else if (error.code === 2) {

          toast.error(
            "Unable to detect your location."
          );

        }

        else if (error.code === 3) {

          toast.error(
            "Location request timed out. Try again."
          );

        }

        else {

          toast.error(
            "Unable to get your location."
          );

        }


        setLoading(false);

      },


      {

        enableHighAccuracy: false,

        timeout: 30000,

        maximumAge: 60000,

      }

    );

  };


  const closeModal = () => {

    if (loading) {
      return;
    }

    setCountdown(null);

    setShowModal(false);

  };


  return (

    <>

      <div
        className="
          bg-red-600
          rounded-2xl
          p-6
          text-white
          shadow-xl
        "
      >

        <ShieldAlert size={45} />


        <h2
          className="
            text-3xl
            font-bold
            mt-4
          "
        >

          Emergency SOS

        </h2>


        <p
          className="
            text-red-100
            mt-3
          "
        >

          Send your emergency alert with
          your current location.

        </p>


        <motion.button

          whileHover={{
            scale: 1.05,
          }}

          whileTap={{
            scale: 0.95,
          }}

          onClick={() =>
            setShowModal(true)
          }

          className="
            mt-8
            w-full
            bg-white
            text-red-600
            font-bold
            py-4
            rounded-xl
          "

        >

          🚨 ACTIVATE SOS

        </motion.button>

      </div>


      {showModal && (

        <div
          className="
            fixed
            inset-0
            bg-black/60
            flex
            items-center
            justify-center
            z-50
          "
        >

          <motion.div

            initial={{
              scale: 0.8,
              opacity: 0,
            }}

            animate={{
              scale: 1,
              opacity: 1,
            }}

            className="
              bg-slate-900
              text-white
              p-8
              rounded-2xl
              w-[90%]
              max-w-md
            "

          >

            <div
              className="
                flex
                justify-between
                items-center
              "
            >

              <h2
                className="
                  text-2xl
                  font-bold
                "
              >

                🚨 Confirm SOS

              </h2>


              <button
                onClick={closeModal}
                disabled={loading}
              >

                <X />

              </button>

            </div>


            <p
              className="
                text-slate-400
                mt-5
              "
            >

              Your current location will be
              shared with emergency services.

            </p>


            {countdown !== null ? (

              <div
                className="
                  text-center
                  mt-8
                "
              >

                <div
                  className="
                    text-6xl
                    text-red-500
                    font-bold
                  "
                >

                  {countdown}

                </div>


                <p
                  className="
                    text-slate-400
                    mt-3
                  "
                >

                  SOS will be activated...

                </p>


                <button

                  onClick={cancelCountdown}

                  className="
                    mt-6
                    w-full
                    bg-slate-700
                    hover:bg-slate-600
                    text-white
                    py-3
                    rounded-xl
                    font-bold
                  "

                >

                  ❌ CANCEL SOS

                </button>

              </div>

            ) : (

              <button

                onClick={startCountdown}

                disabled={loading}

                className="
                  mt-8
                  w-full
                  bg-red-600
                  hover:bg-red-700
                  py-3
                  rounded-xl
                  font-bold
                  disabled:opacity-50
                "

              >

                {loading
                  ? "Getting Location..."
                  : "Confirm SOS"
                }

              </button>

            )}

          </motion.div>

        </div>

      )}

    </>

  );

}

export default SOSCard;