import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Settings as SettingsIcon,
  Bell,
  Shield,
  LogOut,
  Save,
} from "lucide-react";

function Settings() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState(true);
  const [emergencyAlerts, setEmergencyAlerts] = useState(true);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    localStorage.setItem(
      "notificationSettings",
      JSON.stringify({
        notifications,
        emergencyAlerts,
      })
    );

    setSaved(true);

    setTimeout(() => {
      setSaved(false);
    }, 2500);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6 md:p-8">

      {/* BACK */}
      <button
        onClick={() => navigate("/dashboard")}
        className="flex items-center gap-2 text-slate-400 hover:text-white transition mb-8"
      >
        <ArrowLeft size={20} />
        Back to Dashboard
      </button>

      {/* HEADER */}
      <div className="mb-8">

        <div className="flex items-center gap-3">

          <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
            <SettingsIcon
              size={25}
              className="text-red-500"
            />
          </div>

          <div>
            <h1 className="text-3xl font-bold">
              Settings
            </h1>

            <p className="text-slate-400 mt-1">
              Manage your SecureCircle preferences
            </p>
          </div>

        </div>

      </div>

      {/* SETTINGS */}
      <div className="max-w-3xl space-y-5">

        {/* NOTIFICATIONS */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">

          <div className="flex items-start justify-between gap-5">

            <div className="flex gap-4">

              <div className="w-11 h-11 rounded-xl bg-red-500/10 flex items-center justify-center shrink-0">
                <Bell
                  size={21}
                  className="text-red-500"
                />
              </div>

              <div>
                <h2 className="font-semibold text-lg">
                  Notifications
                </h2>

                <p className="text-sm text-slate-400 mt-1">
                  Receive updates about your complaints and account.
                </p>
              </div>

            </div>

            <button
              type="button"
              onClick={() =>
                setNotifications(!notifications)
              }
              className={`w-12 h-6 rounded-full transition relative ${
                notifications
                  ? "bg-red-600"
                  : "bg-slate-700"
              }`}
            >
              <span
                className={`absolute top-1 w-4 h-4 bg-white rounded-full transition ${
                  notifications
                    ? "left-7"
                    : "left-1"
                }`}
              />
            </button>

          </div>

        </div>

        {/* EMERGENCY ALERT */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">

          <div className="flex items-start justify-between gap-5">

            <div className="flex gap-4">

              <div className="w-11 h-11 rounded-xl bg-red-500/10 flex items-center justify-center shrink-0">
                <Shield
                  size={21}
                  className="text-red-500"
                />
              </div>

              <div>
                <h2 className="font-semibold text-lg">
                  Emergency Alerts
                </h2>

                <p className="text-sm text-slate-400 mt-1">
                  Receive important emergency and SOS notifications.
                </p>
              </div>

            </div>

            <button
              type="button"
              onClick={() =>
                setEmergencyAlerts(
                  !emergencyAlerts
                )
              }
              className={`w-12 h-6 rounded-full transition relative ${
                emergencyAlerts
                  ? "bg-red-600"
                  : "bg-slate-700"
              }`}
            >
              <span
                className={`absolute top-1 w-4 h-4 bg-white rounded-full transition ${
                  emergencyAlerts
                    ? "left-7"
                    : "left-1"
                }`}
              />
            </button>

          </div>

        </div>

        {/* SAVE */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">

          <button
            onClick={handleSave}
            className="flex items-center gap-2 px-5 py-3 bg-red-600 hover:bg-red-700 rounded-xl font-semibold transition"
          >
            <Save size={18} />

            {saved
              ? "Settings Saved"
              : "Save Settings"}
          </button>

        </div>

        {/* LOGOUT */}
        <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-6">

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">

            <div>
              <h2 className="font-semibold text-lg">
                Sign Out
              </h2>

              <p className="text-sm text-slate-400 mt-1">
                Sign out from your SecureCircle account.
              </p>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/10 transition"
            >
              <LogOut size={18} />
              Logout
            </button>

          </div>

        </div>

      </div>

    </div>
  );
}

export default Settings;