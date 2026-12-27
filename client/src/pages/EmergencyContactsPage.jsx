import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Phone,
} from "lucide-react";

import EmergencyContacts from "../components/Dashboard/EmergencyContacts";

function EmergencyContactsPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6 md:p-8">

      {/* BACK BUTTON */}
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
            <Phone
              size={25}
              className="text-red-500"
            />
          </div>

          <div>
            <h1 className="text-3xl font-bold">
              Emergency Contacts
            </h1>

            <p className="text-slate-400 mt-1">
              Manage the people who should be contacted during an emergency
            </p>
          </div>

        </div>

      </div>

      {/* EXISTING COMPONENT */}
      <div className="max-w-5xl">
        <EmergencyContacts />
      </div>

    </div>
  );
}

export default EmergencyContactsPage;