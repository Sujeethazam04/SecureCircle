import { useEffect, useState } from "react";

import {
  ShieldAlert,
  Activity,
  MapPin,
  Trash2,
} from "lucide-react";

import axios from "axios";

import toast from "react-hot-toast";

function SOSActivity() {

  const [sosList, setSosList] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [deletingId, setDeletingId] =
    useState(null);

  // ============================
  // FETCH SOS HISTORY
  // ============================

  const fetchSOSHistory = async () => {
    try {

      const token =
        localStorage.getItem("token");

      if (!token) {
        setSosList([]);
        return;
      }

      const response =
        await axios.get(
          "http://localhost:5000/api/sos/history",
          {
            headers: {
              Authorization:
                `Bearer ${token}`,
            },
          }
        );

      console.log(
        "SOS HISTORY RESPONSE:",
        response.data
      );

      setSosList(
        response.data.sos || []
      );

    } catch (error) {

      console.error(
        "SOS HISTORY ERROR:",
        error.response?.data ||
          error.message
      );

      toast.error(
        error.response?.data?.message ||
          "Failed to load SOS history"
      );

      setSosList([]);

    } finally {

      setLoading(false);

    }
  };

  // ============================
  // DELETE SOS
  // ============================

  const deleteSOS = async (id) => {

    if (!id) {
      return;
    }

    const confirmed =
      window.confirm(
        "Are you sure you want to delete this SOS history?"
      );

    if (!confirmed) {
      return;
    }

    try {

      setDeletingId(id);

      const token =
        localStorage.getItem("token");

      await axios.delete(
        `http://localhost:5000/api/sos/${id}`,
        {
          headers: {
            Authorization:
              `Bearer ${token}`,
          },
        }
      );

      toast.success(
        "SOS deleted successfully"
      );

      // Remove immediately from UI
      setSosList((prev) =>
        prev.filter(
          (sos) => sos._id !== id
        )
      );

    } catch (error) {

      console.error(
        "DELETE SOS ERROR:",
        error.response?.data ||
          error.message
      );

      toast.error(
        error.response?.data?.message ||
          "Failed to delete SOS"
      );

    } finally {

      setDeletingId(null);

    }
  };

  // ============================
  // INITIAL LOAD
  // ============================

  useEffect(() => {

    fetchSOSHistory();

  }, []);

  // ============================
  // FORMAT DATE
  // ============================

  const formatDate = (date) => {

    if (!date) {
      return "Unknown time";
    }

    return new Date(
      date
    ).toLocaleString(
      "en-IN",
      {
        dateStyle: "medium",
        timeStyle: "short",
      }
    );
  };

  // ============================
  // LOADING
  // ============================

  if (loading) {

    return (
      <div className="
        bg-slate-900
        border
        border-slate-800
        rounded-2xl
        p-6
      ">

        <h2 className="
          text-2xl
          font-bold
        ">
          🚨 SOS Activity
        </h2>

        <p className="
          text-slate-400
          mt-4
        ">
          Loading activity...
        </p>

      </div>
    );
  }

  // ============================
  // UI
  // ============================

  return (
    <div className="
      bg-slate-900
      border
      border-slate-800
      rounded-2xl
      p-6
    ">

      {/* HEADER */}

      <div className="
        flex
        items-center
        justify-between
        mb-6
      ">

        <div>

          <h2 className="
            text-2xl
            font-bold
          ">
            🚨 SOS Activity
          </h2>

          <p className="
            text-slate-400
            text-sm
            mt-1
          ">
            Your previous SOS alerts
          </p>

        </div>

        <div className="
          bg-red-500/10
          text-red-400
          px-3
          py-1
          rounded-full
          text-sm
          font-semibold
        ">
          {sosList.length} Alerts
        </div>

      </div>


      {/* EMPTY */}

      {sosList.length === 0 ? (

        <div className="
          text-center
          py-10
        ">

          <Activity
            size={45}
            className="
              mx-auto
              text-slate-600
            "
          />

          <p className="
            text-slate-400
            mt-4
          ">
            No SOS activity yet.
          </p>

        </div>

      ) : (

        <div className="
          space-y-5
        ">

          {sosList.map((sos) => (

            <div
              key={sos._id}
              className="
                flex
                gap-4
                items-start
                border-b
                border-slate-800
                pb-5
              "
            >

              {/* ICON */}

              <div className="
                bg-red-600
                p-3
                rounded-full
                text-white
                shrink-0
              ">

                <ShieldAlert
                  size={22}
                />

              </div>


              {/* CONTENT */}

              <div className="
                flex-1
                min-w-0
              ">

                {/* TITLE + STATUS */}

                <div className="
                  flex
                  items-center
                  justify-between
                  gap-3
                ">

                  <h3 className="
                    font-semibold
                  ">
                    Emergency SOS Alert
                  </h3>


                  <span
                    className={`
                      text-xs
                      px-3
                      py-1
                      rounded-full
                      font-semibold
                      shrink-0
                      ${
                        sos.status ===
                        "active"
                          ? "bg-red-500/20 text-red-400"
                          : sos.status ===
                            "cancelled"
                          ? "bg-yellow-500/20 text-yellow-400"
                          : "bg-slate-700 text-slate-300"
                      }
                    `}
                  >
                    {sos.status}
                  </span>

                </div>


                {/* MESSAGE */}

                <p className="
                  text-slate-400
                  text-sm
                  mt-2
                ">

                  {sos.message ||
                    "Emergency SOS was triggered"}

                </p>


                {/* LOCATION */}

                {sos.location && (

                  <p className="
                    text-slate-500
                    text-xs
                    mt-2
                    flex
                    items-center
                    gap-1
                  ">

                    <MapPin
                      size={14}
                    />

                    {sos.location.latitude}
                    {", "}
                    {sos.location.longitude}

                  </p>

                )}


                {/* DATE */}

                <p className="
                  text-xs
                  text-slate-500
                  mt-2
                ">

                  {formatDate(
                    sos.createdAt
                  )}

                </p>


                {/* DELETE */}

                <button
                  onClick={() =>
                    deleteSOS(
                      sos._id
                    )
                  }
                  disabled={
                    deletingId ===
                    sos._id
                  }
                  className="
                    mt-4
                    flex
                    items-center
                    gap-2
                    bg-red-500/10
                    hover:bg-red-500
                    text-red-400
                    hover:text-white
                    px-4
                    py-2
                    rounded-lg
                    text-sm
                    font-semibold
                    transition
                    disabled:opacity-50
                    disabled:cursor-not-allowed
                  "
                >

                  <Trash2
                    size={16}
                  />

                  {deletingId ===
                  sos._id
                    ? "Deleting..."
                    : "Delete"}

                </button>

              </div>

            </div>

          ))}

        </div>

      )}

    </div>
  );
}

export default SOSActivity;