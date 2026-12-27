import {
  User,
  Phone,
  FileText,
  Settings,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

function QuickActions() {
  const navigate = useNavigate();

  const handleClick = (path) => {
    navigate(path);
  };

  return (
    <div className="relative z-[9999]">

      <h2 className="text-2xl font-bold mb-5">
        Quick Actions
      </h2>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">

        {/* PROFILE */}
        <button
          type="button"
          onClick={() => handleClick("/profile")}
          className="relative z-[9999] block w-full text-left bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-red-500 transition-all duration-300 cursor-pointer"
        >
          <User
            size={32}
            className="text-red-500"
          />

          <h3 className="mt-5 text-lg font-semibold">
            Profile
          </h3>

          <p className="text-sm text-slate-400 mt-2">
            View and manage your profile
          </p>

          <div className="mt-4 text-sm text-red-500">
            Open →
          </div>
        </button>

        {/* EMERGENCY CONTACTS */}
        <button
          type="button"
          onClick={() => handleClick("/emergency-contacts")}
          className="relative z-[9999] block w-full text-left bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-red-500 transition-all duration-300 cursor-pointer"
        >
          <Phone
            size={32}
            className="text-red-500"
          />

          <h3 className="mt-5 text-lg font-semibold">
            Emergency Contacts
          </h3>

          <p className="text-sm text-slate-400 mt-2">
            Manage your emergency contacts
          </p>

          <div className="mt-4 text-sm text-red-500">
            Open →
          </div>
        </button>

        {/* COMPLAINTS */}
        <button
          type="button"
          onClick={() => handleClick("/my-complaints")}
          className="relative z-[9999] block w-full text-left bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-red-500 transition-all duration-300 cursor-pointer"
        >
          <FileText
            size={32}
            className="text-red-500"
          />

          <h3 className="mt-5 text-lg font-semibold">
            Complaints
          </h3>

          <p className="text-sm text-slate-400 mt-2">
            Report and track your complaint
          </p>

          <div className="mt-4 text-sm text-red-500">
            Open →
          </div>
        </button>

        {/* SETTINGS */}
        <button
          type="button"
          onClick={() => handleClick("/settings")}
          className="relative z-[9999] block w-full text-left bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-red-500 transition-all duration-300 cursor-pointer"
        >
          <Settings
            size={32}
            className="text-red-500"
          />

          <h3 className="mt-5 text-lg font-semibold">
            Settings
          </h3>

          <p className="text-sm text-slate-400 mt-2">
            Manage your account settings
          </p>

          <div className="mt-4 text-sm text-red-500">
            Open →
          </div>
        </button>

      </div>

    </div>
  );
}

export default QuickActions;