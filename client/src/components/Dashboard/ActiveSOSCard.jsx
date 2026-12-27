import { useEffect, useState } from "react";

import {
  ShieldAlert,
  MapPin,
  Navigation,
  XCircle,
  Loader2,
} from "lucide-react";

import toast from "react-hot-toast";

import axios from "axios";


// ==================================================
// API
// ==================================================

const API_URL = "http://localhost:5000/api/sos";


// ==================================================
// ACTIVE SOS CARD
// ==================================================

function ActiveSOSCard() {

  const [sos, setSos] = useState(null);

  const [loading, setLoading] = useState(true);

  const [cancelling, setCancelling] = useState(false);


  // ==================================================
  // GET TOKEN
  // ==================================================

  const getToken = () => {

    return localStorage.getItem("token");

  };


  // ==================================================
  // GET ACTIVE SOS
  // ==================================================

  const fetchActiveSOS = async () => {

    try {

      const token = getToken();

      if (!token) {

        console.log("No authentication token found");

        setSos(null);

        return;

      }


      const response = await axios.get(
        `${API_URL}/active`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );


      console.log(
        "ACTIVE SOS RESPONSE:",
        response.data
      );


      if (
        response.data?.success &&
        response.data?.active &&
        response.data?.sos
      ) {

        setSos(response.data.sos);

      } else {

        setSos(null);

      }

    } catch (error) {

      console.error(
        "ACTIVE SOS ERROR:",
        error.response?.data ||
        error.message
      );


      // 404 means no active SOS
      if (
        error.response?.status === 404
      ) {

        setSos(null);

      }

    } finally {

      setLoading(false);

    }

  };


  // ==================================================
  // CANCEL SOS
  // ==================================================

  const cancelSOS = async () => {

    if (!sos?._id) {

      toast.error(
        "No active SOS found"
      );

      return;

    }


    try {

      setCancelling(true);


      const token = getToken();


      const response = await axios.put(
        `${API_URL}/cancel/${sos._id}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );


      console.log(
        "CANCEL SOS RESPONSE:",
        response.data
      );


      if (response.data?.success) {

        toast.success(
          "SOS cancelled successfully"
        );


        setSos(null);

      }

    } catch (error) {

      console.error(
        "CANCEL SOS ERROR:",
        error.response?.data ||
        error.message
      );


      toast.error(
        error.response?.data?.message ||
        "Failed to cancel SOS"
      );

    } finally {

      setCancelling(false);

    }

  };


  // ==================================================
  // LOAD ACTIVE SOS
  // IMPORTANT: EMPTY DEPENDENCY ARRAY
  // ==================================================

  useEffect(() => {

    fetchActiveSOS();

  }, []);


  // ==================================================
  // LOADING
  // ==================================================

  if (loading) {

    return (

      <div className="
        bg-slate-900
        border
        border-slate-800
        rounded-2xl
        p-6
      ">

        <div className="
          flex
          items-center
          gap-3
        ">

          <Loader2
            size={22}
            className="
              text-red-500
              animate-spin
            "
          />


          <p className="
            text-slate-400
          ">

            Checking active SOS...

          </p>

        </div>

      </div>

    );

  }


  // ==================================================
  // NO ACTIVE SOS
  // ==================================================

  if (!sos) {

    return (

      <div className="
        bg-slate-900
        border
        border-slate-800
        rounded-2xl
        p-6
      ">

        <div className="
          flex
          items-center
          gap-3
        ">

          <div className="
            bg-slate-800
            p-3
            rounded-xl
          ">

            <ShieldAlert
              size={24}
              className="
                text-slate-500
              "
            />

          </div>


          <div>

            <h3 className="
              font-bold
              text-lg
            ">

              Active SOS

            </h3>


            <p className="
              text-sm
              text-slate-400
              mt-1
            ">

              No active SOS

            </p>

          </div>

        </div>

      </div>

    );

  }


  // ==================================================
  // GOOGLE MAP
  // ==================================================

  const latitude =
    sos.location?.latitude;

  const longitude =
    sos.location?.longitude;


  const openGoogleMaps = () => {

    if (
      latitude === undefined ||
      longitude === undefined
    ) {

      toast.error(
        "Location not available"
      );

      return;

    }


    const mapURL =
      `https://www.google.com/maps?q=${latitude},${longitude}`;


    window.open(
      mapURL,
      "_blank"
    );

  };


  // ==================================================
  // ACTIVE SOS UI
  // ==================================================

  return (

    <div className="
      bg-slate-900
      border
      border-red-500/40
      rounded-2xl
      p-6
      shadow-lg
    ">


      {/* ==================================================
          HEADER
      ================================================== */}

      <div className="
        flex
        flex-col
        sm:flex-row
        sm:items-center
        sm:justify-between
        gap-4
      ">

        <div className="
          flex
          items-center
          gap-3
        ">

          <div className="
            bg-red-600
            p-3
            rounded-xl
            animate-pulse
          ">

            <ShieldAlert
              size={26}
              className="text-white"
            />

          </div>


          <div>

            <h3 className="
              text-xl
              font-bold
              text-white
            ">

              Active SOS

            </h3>


            <p className="
              text-red-400
              text-sm
              font-medium
            ">

              Emergency alert is active

            </p>

          </div>

        </div>


        {/* STATUS */}

        <span className="
          w-fit
          bg-red-500/10
          border
          border-red-500/20
          text-red-400
          px-4
          py-2
          rounded-full
          text-xs
          font-bold
          uppercase
        ">

          {sos.status}

        </span>

      </div>


      {/* ==================================================
          MESSAGE
      ================================================== */}

      <div className="
        mt-5
        bg-slate-800
        rounded-xl
        p-4
      ">

        <p className="
          text-xs
          text-slate-500
          uppercase
          font-semibold
        ">

          Message

        </p>


        <p className="
          text-white
          mt-1
        ">

          {sos.message ||
            "Emergency SOS Alert"}

        </p>

      </div>


      {/* ==================================================
          LOCATION
      ================================================== */}

      <div className="
        mt-4
        bg-slate-800
        rounded-xl
        p-4
      ">

        <div className="
          flex
          flex-col
          sm:flex-row
          sm:items-center
          sm:justify-between
          gap-4
        ">

          <div>

            <div className="
              flex
              items-center
              gap-2
              text-slate-300
            ">

              <MapPin
                size={18}
                className="
                  text-red-400
                "
              />

              <span>
                Emergency Location
              </span>

            </div>


            {latitude !== undefined &&
              longitude !== undefined && (

              <p className="
                text-sm
                text-slate-400
                mt-2
              ">

                {latitude}, {longitude}

              </p>

            )}

          </div>


          {/* MAP BUTTON */}

          <button
            onClick={openGoogleMaps}
            className="
              flex
              items-center
              justify-center
              gap-2
              bg-blue-600
              hover:bg-blue-700
              px-4
              py-3
              rounded-xl
              font-semibold
              transition
            "
          >

            <Navigation
              size={18}
            />

            Open Maps

          </button>

        </div>

      </div>


      {/* ==================================================
          ACTIVATED TIME
      ================================================== */}

      <div className="
        mt-4
        text-xs
        text-slate-500
      ">

        Activated:{" "}

        {sos.createdAt
          ? new Date(
              sos.createdAt
            ).toLocaleString(
              "en-IN"
            )
          : "Unknown"}

      </div>


      {/* ==================================================
          CANCEL BUTTON
      ================================================== */}

      <button
        onClick={cancelSOS}
        disabled={cancelling}
        className="
          mt-5
          w-full
          flex
          items-center
          justify-center
          gap-2
          bg-red-600
          hover:bg-red-700
          text-white
          px-5
          py-3
          rounded-xl
          font-semibold
          transition
          disabled:opacity-50
          disabled:cursor-not-allowed
        "
      >

        {cancelling ? (

          <>
            <Loader2
              size={18}
              className="animate-spin"
            />

            Cancelling...

          </>

        ) : (

          <>
            <XCircle
              size={18}
            />

            Cancel SOS

          </>

        )}

      </button>

    </div>

  );

}


export default ActiveSOSCard;